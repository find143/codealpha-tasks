const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { io: ioClient } = require('socket.io-client');
const { createServerApp } = require('../src/server');
const { closeDb } = require('../src/db/database');
const { encryptAtRest, decryptAtRest } = require('../src/utils/crypto');

describe('ORBIT Real-Time Communication & Collaboration Integration Tests', () => {
  let server;
  let baseUrl;

  before(async () => {
    const appObj = createServerApp({ dbPath: ':memory:', seed: true });
    server = appObj.server;
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;
  });

  after(async () => {
    server.closeAllConnections?.();
    await new Promise((resolve) => server.close(resolve));
    closeDb();
  });

  async function api(path, options = {}) {
    const res = await fetch(`${baseUrl}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    });
    const data = await res.json().catch(() => ({}));
    return { status: res.status, data };
  }

  function connectSocket(token) {
    return new Promise((resolve, reject) => {
      const sock = ioClient(baseUrl, {
        auth: { token },
        transports: ['websocket'],
      });
      sock.on('connect', () => resolve(sock));
      sock.on('connect_error', (err) => reject(err));
    });
  }

  it('verifies health endpoint, AES-256-GCM utility, and auth guards', async () => {
    const health = await api('/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.data.status, 'ok');

    const packed = encryptAtRest('Zero-knowledge room secret');
    assert.notEqual(packed, 'Zero-knowledge room secret');
    assert.equal(decryptAtRest(packed), 'Zero-knowledge room secret');

    const unauthRooms = await api('/api/rooms');
    assert.equal(unauthRooms.status, 401);
  });

  it('registers users, creates rooms, and rejects unauthenticated Socket.IO connections', async () => {
    await assert.rejects(() => connectSocket('invalid-token'), /Unauthorized/);

    const reg = await api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Samira Chen',
        email: 'samira@orbit.test',
        password: 'Password123',
        title: 'Security Lead',
      }),
    });
    assert.equal(reg.status, 201);
    assert.ok(reg.data.token);

    const roomRes = await api('/api/rooms', {
      method: 'POST',
      headers: { Authorization: `Bearer ${reg.data.token}` },
      body: JSON.stringify({ title: 'E2EE Security Review' }),
    });
    assert.equal(roomRes.status, 201);
    assert.match(roomRes.data.room.code, /^ORB-/);
  });

  it('connects two authenticated peers over Socket.IO for WebRTC signaling, E2EE chat/files, whiteboard, polls & room lock', async () => {
    const loginA = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'alex@orbit.meet', password: 'Demo123!' }),
    });
    const loginB = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'priya@orbit.meet', password: 'Demo123!' }),
    });
    assert.equal(loginA.status, 200);
    assert.equal(loginB.status, 200);

    const sockA = await connectSocket(loginA.data.token);
    const sockB = await connectSocket(loginB.data.token);

    const roomCode = 'ORBIT-STUDIO';

    const joinA = await new Promise((resolve) =>
      sockA.emit('room:join', { roomCode, mediaState: { audioEnabled: true, videoEnabled: true } }, resolve)
    );
    assert.equal(joinA.ok, true);
    assert.equal(joinA.self.isHost, true);

    const peerJoinedPromise = new Promise((resolve) => sockA.once('room:peer-joined', resolve));
    const joinB = await new Promise((resolve) =>
      sockB.emit('room:join', { roomCode, mediaState: { audioEnabled: true, videoEnabled: false } }, resolve)
    );
    assert.equal(joinB.ok, true);
    assert.equal(joinB.peers.length, 1);

    const joinedEvent = await peerJoinedPromise;
    assert.equal(joinedEvent.peer.name, 'Priya Sharma');

    // WebRTC Offer / Answer Relay
    const offerPromise = new Promise((resolve) => sockB.once('webrtc:offer', resolve));
    sockA.emit('webrtc:offer', { to: sockB.id, offer: { type: 'offer', sdp: 'v=0-mock-sdp' } });
    const receivedOffer = await offerPromise;
    assert.equal(receivedOffer.from, sockA.id);
    assert.equal(receivedOffer.offer.type, 'offer');

    // E2EE Chat Relay (ciphertext preserved untouched)
    const chatPromise = new Promise((resolve) => sockB.once('chat:message', resolve));
    const mockCipher = {
      v: 1,
      alg: 'AES-256-GCM',
      iv: crypto.randomBytes(12).toString('base64'),
      ct: crypto.randomBytes(24).toString('base64'),
    };
    sockA.emit('chat:message', { encryptedPayload: mockCipher, ts: Date.now() });
    const receivedChat = await chatPromise;
    assert.deepEqual(receivedChat.encryptedPayload, mockCipher);

    // E2EE Whiteboard Stroke Relay
    const wbPromise = new Promise((resolve) => sockB.once('wb:stroke', resolve));
    sockA.emit('wb:stroke', { strokeId: 'st-1', encryptedStroke: mockCipher });
    const receivedStroke = await wbPromise;
    assert.equal(receivedStroke.id, 'st-1');

    // Live Poll Creation & Voting
    const pollPromise = new Promise((resolve) => sockA.once('poll:updated', resolve));
    sockA.emit('poll:create', { question: 'Deploy v2?', options: ['Ship it', 'Hold'] });
    const pollCreated = await pollPromise;
    assert.equal(pollCreated.polls.length, 1);

    const votePromise = new Promise((resolve) => sockA.once('poll:updated', resolve));
    sockB.emit('poll:vote', { pollId: pollCreated.polls[0].id, optionIndex: 0 });
    const voted = await votePromise;
    assert.equal(voted.polls[0].options[0].votes.length, 1);

    // Host Room Lock blocks third user
    const lockPromise = new Promise((resolve) => sockB.once('room:lock-changed', resolve));
    sockA.emit('host:toggle-lock');
    const lockEv = await lockPromise;
    assert.equal(lockEv.locked, true);

    const loginC = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'samira@orbit.test', password: 'Password123' }),
    });
    const sockC = await connectSocket(loginC.data.token);
    const joinC = await new Promise((resolve) => sockC.emit('room:join', { roomCode }, resolve));
    assert.equal(joinC.ok, false);
    assert.match(joinC.error, /locked/);

    sockA.disconnect();
    sockB.disconnect();
    sockC.disconnect();
  });
});
