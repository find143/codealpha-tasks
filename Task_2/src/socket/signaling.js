const { getDb } = require('../db/database');
const { extractTokenFromHeaders, getUserFromToken } = require('../middleware/auth');

function attachSignaling(io) {
  // Active in-memory room state keyed by roomCode
  const activeRooms = new Map();

  function getOrCreateRoomState(roomCode) {
    if (!activeRooms.has(roomCode)) {
      const db = getDb();
      const dbRoom = db.prepare('SELECT is_locked, host_id FROM rooms WHERE code = ?').get(roomCode);
      activeRooms.set(roomCode, {
        code: roomCode,
        locked: dbRoom ? Boolean(dbRoom.is_locked) : false,
        hostUserId: dbRoom ? dbRoom.host_id : null,
        participants: new Map(), // socketId -> participant
        whiteboardHistory: [], // { id, senderId, encryptedStroke }
        polls: [], // { id, question, options: [{ text, votes: [userId] }], createdBy }
        sharedNotes: null, // latest encryptedNotes
      });
    }
    return activeRooms.get(roomCode);
  }

  function getRoomLiveStats() {
    const stats = {};
    for (const [code, room] of activeRooms.entries()) {
      stats[code] = room.participants.size;
    }
    return stats;
  }

  // Authenticate every Socket.IO connection
  io.use((socket, next) => {
    const authToken = socket.handshake.auth?.token;
    const token = authToken || extractTokenFromHeaders(socket.handshake.headers || {});
    const user = getUserFromToken(token);
    if (!user) {
      return next(new Error('Unauthorized: Please sign in before connecting.'));
    }
    socket.user = user;
    next();
  });

  io.on('connection', (socket) => {
    let currentRoomCode = null;

    function leaveCurrentRoom() {
      if (!currentRoomCode) return;
      const room = activeRooms.get(currentRoomCode);
      if (room) {
        room.participants.delete(socket.id);
        socket.to(currentRoomCode).emit('room:peer-left', {
          socketId: socket.id,
          userId: socket.user.id,
          name: socket.user.name,
        });
        if (room.participants.size === 0) {
          // Keep whiteboard/polls briefly or clean up when empty? Keeping whiteboard & polls for room continuity while resetting host lock if needed
        }
      }
      socket.leave(currentRoomCode);
      currentRoomCode = null;
    }

    socket.on('room:join', ({ roomCode, mediaState = {} }, ack) => {
      const cleanCode = String(roomCode || '').trim().toUpperCase();
      if (!cleanCode) {
        return ack?.({ ok: false, error: 'Room code is required.' });
      }

      const db = getDb();
      let dbRoom = db.prepare('SELECT * FROM rooms WHERE code = ?').get(cleanCode);
      if (!dbRoom) {
        const ins = db
          .prepare('INSERT INTO rooms (code, title, host_id, is_locked, e2ee_enabled) VALUES (?, ?, ?, 0, 1)')
          .run(cleanCode, `Room ${cleanCode}`, socket.user.id);
        dbRoom = db.prepare('SELECT * FROM rooms WHERE id = ?').get(Number(ins.lastInsertRowid));
      } else {
        db.prepare('UPDATE rooms SET last_active_at = CURRENT_TIMESTAMP WHERE code = ?').run(cleanCode);
      }

      const room = getOrCreateRoomState(cleanCode);
      if (room.locked && room.hostUserId !== socket.user.id) {
        return ack?.({ ok: false, error: 'This room is currently locked by the host.' });
      }

      if (currentRoomCode && currentRoomCode !== cleanCode) {
        leaveCurrentRoom();
      }

      currentRoomCode = cleanCode;
      socket.join(cleanCode);

      if (!room.hostUserId) {
        room.hostUserId = socket.user.id;
      }

      const participant = {
        socketId: socket.id,
        userId: socket.user.id,
        name: socket.user.name,
        avatarColor: socket.user.avatar_color,
        title: socket.user.title,
        isHost: room.hostUserId === socket.user.id,
        audioEnabled: mediaState.audioEnabled !== false,
        videoEnabled: mediaState.videoEnabled !== false,
        screenSharing: Boolean(mediaState.screenSharing),
        handRaised: false,
      };

      room.participants.set(socket.id, participant);

      // Load recent encrypted chat history from SQLite
      const recentChat = db
        .prepare(
          `SELECT sender_name, encrypted_payload, created_at
           FROM room_events
           WHERE room_code = ? AND event_type = 'chat'
           ORDER BY id DESC LIMIT 40`
        )
        .all(cleanCode)
        .reverse();

      const otherPeers = Array.from(room.participants.values()).filter(
        (p) => p.socketId !== socket.id
      );

      socket.to(cleanCode).emit('room:peer-joined', { peer: participant });

      ack?.({
        ok: true,
        self: participant,
        room: {
          code: cleanCode,
          title: dbRoom.title,
          locked: room.locked,
          hostUserId: room.hostUserId,
        },
        peers: otherPeers,
        whiteboardHistory: room.whiteboardHistory,
        polls: room.polls,
        sharedNotes: room.sharedNotes,
        encryptedChatHistory: recentChat,
      });
    });

    // WebRTC Mesh Signaling
    socket.on('webrtc:offer', ({ to, offer }) => {
      if (!currentRoomCode || !to || !offer) return;
      const room = activeRooms.get(currentRoomCode);
      const sender = room?.participants.get(socket.id);
      io.to(to).emit('webrtc:offer', {
        from: socket.id,
        offer,
        peer: sender,
      });
    });

    socket.on('webrtc:answer', ({ to, answer }) => {
      if (!currentRoomCode || !to || !answer) return;
      io.to(to).emit('webrtc:answer', {
        from: socket.id,
        answer,
      });
    });

    socket.on('webrtc:ice-candidate', ({ to, candidate }) => {
      if (!currentRoomCode || !to || !candidate) return;
      io.to(to).emit('webrtc:ice-candidate', {
        from: socket.id,
        candidate,
      });
    });

    // Media & Presence Updates
    socket.on('media:state', (patch = {}) => {
      if (!currentRoomCode) return;
      const room = activeRooms.get(currentRoomCode);
      const peer = room?.participants.get(socket.id);
      if (!peer) return;

      if (typeof patch.audioEnabled === 'boolean') peer.audioEnabled = patch.audioEnabled;
      if (typeof patch.videoEnabled === 'boolean') peer.videoEnabled = patch.videoEnabled;
      if (typeof patch.screenSharing === 'boolean') peer.screenSharing = patch.screenSharing;
      if (typeof patch.handRaised === 'boolean') peer.handRaised = patch.handRaised;

      io.to(currentRoomCode).emit('room:peer-updated', { peer });
    });

    socket.on('room:reaction', ({ emoji }) => {
      if (!currentRoomCode || !emoji) return;
      io.to(currentRoomCode).emit('room:reaction', {
        socketId: socket.id,
        name: socket.user.name,
        emoji: String(emoji).slice(0, 8),
      });
    });

    // E2EE Chat Relay (server only relays and persists ciphertext)
    socket.on('chat:message', ({ id, encryptedPayload, ts }, ack) => {
      if (!currentRoomCode || !encryptedPayload) return;
      const db = getDb();
      db.prepare(
        `INSERT INTO room_events (room_code, sender_name, event_type, encrypted_payload)
         VALUES (?, ?, 'chat', ?)`
      ).run(currentRoomCode, socket.user.name, JSON.stringify(encryptedPayload));

      const packet = {
        id: id || `${Date.now()}-${socket.id}`,
        senderSocketId: socket.id,
        senderName: socket.user.name,
        avatarColor: socket.user.avatar_color,
        encryptedPayload,
        ts: ts || Date.now(),
      };
      io.to(currentRoomCode).emit('chat:message', packet);
      ack?.({ ok: true });
    });

    // E2EE File Sharing Relay
    socket.on('file:share', ({ id, encryptedPayload, sizeBytes, ts }, ack) => {
      if (!currentRoomCode || !encryptedPayload) {
        return ack?.({ ok: false, error: 'Missing file payload.' });
      }
      if (sizeBytes > 6 * 1024 * 1024) {
        return ack?.({ ok: false, error: 'File exceeds 5MB E2EE relay limit.' });
      }
      const packet = {
        id: id || `file-${Date.now()}`,
        senderSocketId: socket.id,
        senderName: socket.user.name,
        encryptedPayload,
        sizeBytes,
        ts: ts || Date.now(),
      };
      io.to(currentRoomCode).emit('file:share', packet);
      ack?.({ ok: true });
    });

    // Collaborative Whiteboard (E2EE Stroke Sync)
    socket.on('wb:stroke', ({ strokeId, encryptedStroke }) => {
      if (!currentRoomCode || !encryptedStroke) return;
      const room = activeRooms.get(currentRoomCode);
      if (!room) return;
      const entry = {
        id: strokeId || `${Date.now()}-${Math.random()}`,
        senderId: socket.user.id,
        encryptedStroke,
      };
      room.whiteboardHistory.push(entry);
      if (room.whiteboardHistory.length > 2000) {
        room.whiteboardHistory.shift();
      }
      socket.to(currentRoomCode).emit('wb:stroke', entry);
    });

    socket.on('wb:undo', ({ strokeId }) => {
      if (!currentRoomCode) return;
      const room = activeRooms.get(currentRoomCode);
      if (!room) return;
      if (strokeId) {
        room.whiteboardHistory = room.whiteboardHistory.filter((s) => s.id !== strokeId);
      } else {
        for (let i = room.whiteboardHistory.length - 1; i >= 0; i--) {
          if (room.whiteboardHistory[i].senderId === socket.user.id) {
            room.whiteboardHistory.splice(i, 1);
            break;
          }
        }
      }
      io.to(currentRoomCode).emit('wb:sync', { whiteboardHistory: room.whiteboardHistory });
    });

    socket.on('wb:clear', () => {
      if (!currentRoomCode) return;
      const room = activeRooms.get(currentRoomCode);
      if (!room) return;
      room.whiteboardHistory = [];
      io.to(currentRoomCode).emit('wb:clear', { clearedBy: socket.user.name });
    });

    socket.on('wb:cursor', ({ x, y }) => {
      if (!currentRoomCode) return;
      socket.volatile.to(currentRoomCode).emit('wb:cursor', {
        socketId: socket.id,
        name: socket.user.name,
        color: socket.user.avatar_color,
        x,
        y,
      });
    });

    // Live Polls
    socket.on('poll:create', ({ question, options }) => {
      if (!currentRoomCode || !question || !Array.isArray(options) || options.length < 2) return;
      const room = activeRooms.get(currentRoomCode);
      if (!room) return;
      const poll = {
        id: `poll-${Date.now()}`,
        question: String(question).trim().slice(0, 140),
        createdBy: socket.user.name,
        options: options
          .map((o) => String(o).trim().slice(0, 80))
          .filter(Boolean)
          .slice(0, 5)
          .map((text) => ({ text, votes: [] })),
      };
      room.polls.unshift(poll);
      io.to(currentRoomCode).emit('poll:updated', { polls: room.polls });
    });

    socket.on('poll:vote', ({ pollId, optionIndex }) => {
      if (!currentRoomCode) return;
      const room = activeRooms.get(currentRoomCode);
      const poll = room?.polls.find((p) => p.id === pollId);
      if (!poll || !poll.options[optionIndex]) return;

      // Remove user's previous vote in this poll so 1 vote per user
      for (const opt of poll.options) {
        opt.votes = opt.votes.filter((uid) => uid !== socket.user.id);
      }
      poll.options[optionIndex].votes.push(socket.user.id);
      io.to(currentRoomCode).emit('poll:updated', { polls: room.polls });
    });

    // E2EE Shared Notes
    socket.on('notes:update', ({ encryptedNotes }) => {
      if (!currentRoomCode || !encryptedNotes) return;
      const room = activeRooms.get(currentRoomCode);
      if (!room) return;
      room.sharedNotes = encryptedNotes;
      socket.to(currentRoomCode).emit('notes:update', {
        encryptedNotes,
        updatedBy: socket.user.name,
      });
    });

    // Host Controls
    socket.on('host:toggle-lock', () => {
      if (!currentRoomCode) return;
      const room = activeRooms.get(currentRoomCode);
      if (!room || room.hostUserId !== socket.user.id) return;
      room.locked = !room.locked;
      const db = getDb();
      db.prepare('UPDATE rooms SET is_locked = ? WHERE code = ?').run(
        room.locked ? 1 : 0,
        currentRoomCode
      );
      io.to(currentRoomCode).emit('room:lock-changed', { locked: room.locked });
    });

    socket.on('host:mute-all', () => {
      if (!currentRoomCode) return;
      const room = activeRooms.get(currentRoomCode);
      if (!room || room.hostUserId !== socket.user.id) return;
      socket.to(currentRoomCode).emit('room:force-mute', { by: socket.user.name });
    });

    socket.on('host:remove-peer', ({ targetSocketId }) => {
      if (!currentRoomCode || !targetSocketId) return;
      const room = activeRooms.get(currentRoomCode);
      if (!room || room.hostUserId !== socket.user.id) return;
      io.to(targetSocketId).emit('room:removed', { by: socket.user.name });
      const targetSocket = io.sockets.sockets.get(targetSocketId);
      if (targetSocket) targetSocket.leave(currentRoomCode);
      room.participants.delete(targetSocketId);
      io.to(currentRoomCode).emit('room:peer-left', { socketId: targetSocketId });
    });

    socket.on('room:leave', () => {
      leaveCurrentRoom();
    });

    socket.on('disconnect', () => {
      leaveCurrentRoom();
    });
  });

  return { getRoomLiveStats };
}

module.exports = { attachSignaling };
