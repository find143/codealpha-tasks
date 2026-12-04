const { getDb } = require('../db/database');
const { extractToken, getUserFromToken } = require('../middleware/auth');

function attachRealtime(io, app) {
  // projectId -> Map<socketId, userSummary>
  const projectPresence = new Map();

  function broadcastPresence(projectId) {
    const map = projectPresence.get(String(projectId));
    const uniqueUsers = [];
    const seen = new Set();
    if (map) {
      for (const u of map.values()) {
        if (!seen.has(u.id)) {
          seen.add(u.id);
          uniqueUsers.push(u);
        }
      }
    }
    io.to(`project:${projectId}`).emit('project:presence', {
      projectId: Number(projectId),
      onlineUsers: uniqueUsers,
    });
  }

  io.use((socket, next) => {
    const authToken = socket.handshake.auth?.token;
    const token = authToken || extractToken(socket.handshake.headers || {});
    const user = getUserFromToken(token);
    if (!user) {
      return next(new Error('Unauthorized: Please sign in.'));
    }
    socket.user = user;
    next();
  });

  io.on('connection', (socket) => {
    // Personal notification room
    socket.join(`user:${socket.user.id}`);
    let currentProjectId = null;

    function leaveProjectRoom() {
      if (!currentProjectId) return;
      socket.leave(`project:${currentProjectId}`);
      const map = projectPresence.get(String(currentProjectId));
      if (map) {
        map.delete(socket.id);
        broadcastPresence(currentProjectId);
      }
      currentProjectId = null;
    }

    socket.on('project:join', ({ projectId }) => {
      const pid = Number(projectId);
      if (!pid) return;
      const db = getDb();
      const member = db
        .prepare('SELECT 1 FROM project_members WHERE project_id = ? AND user_id = ?')
        .get(pid, socket.user.id);
      if (!member) return;

      if (currentProjectId && currentProjectId !== pid) {
        leaveProjectRoom();
      }
      currentProjectId = pid;
      socket.join(`project:${pid}`);

      if (!projectPresence.has(String(pid))) {
        projectPresence.set(String(pid), new Map());
      }
      projectPresence.get(String(pid)).set(socket.id, {
        id: socket.user.id,
        name: socket.user.name,
        avatar_color: socket.user.avatar_color,
      });
      broadcastPresence(pid);
    });

    socket.on('task:typing', ({ taskId, isTyping }) => {
      if (!currentProjectId || !taskId) return;
      socket.to(`project:${currentProjectId}`).emit('task:typing', {
        taskId,
        userId: socket.user.id,
        userName: socket.user.name,
        isTyping: Boolean(isTyping),
      });
    });

    socket.on('disconnect', () => {
      leaveProjectRoom();
    });
  });

  // Expose helpers for REST routes
  app.locals.emitProjectEvent = (projectId, eventName, payload) => {
    io.to(`project:${projectId}`).emit(eventName, payload);
  };

  app.locals.notifyUser = ({ userId, actorId, projectId, taskId = null, type, message }) => {
    const db = getDb();
    const res = db
      .prepare(
        `INSERT INTO notifications (user_id, actor_id, project_id, task_id, type, message, is_read)
         VALUES (?, ?, ?, ?, ?, ?, 0)`
      )
      .run(userId, actorId, projectId, taskId, type, message);

    const notif = db
      .prepare(
        `SELECT n.*, u.name as actor_name, u.avatar_color as actor_color
         FROM notifications n
         LEFT JOIN users u ON u.id = n.actor_id
         WHERE n.id = ?`
      )
      .get(Number(res.lastInsertRowid));

    io.to(`user:${userId}`).emit('notification:new', { notification: notif });
    return notif;
  };
}

module.exports = { attachRealtime };
