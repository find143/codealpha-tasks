const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { io: ioClient } = require('socket.io-client');
const { createServerApp } = require('../src/server');
const { closeDb } = require('../src/db/database');

describe('STRATA Project Management Full-Stack & Real-Time Tests', () => {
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
      const sock = ioClient(baseUrl, { auth: { token }, transports: ['websocket'] });
      sock.on('connect', () => resolve(sock));
      sock.on('connect_error', reject);
    });
  }

  it('requires authentication and loads seeded group projects', async () => {
    const unauth = await api('/api/projects');
    assert.equal(unauth.status, 401);

    const login = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'elena@strata.app', password: 'Demo123!' }),
    });
    assert.equal(login.status, 200);

    const projs = await api('/api/projects', {
      headers: { Authorization: `Bearer ${login.data.token}` },
    });
    assert.equal(projs.status, 200);
    assert.equal(projs.data.projects.length, 2);
  });

  it('creates group project, invites teammate, creates/moves task, adds subtasks/comments & delivers real-time WebSocket notifications', async () => {
    const elenaLogin = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'elena@strata.app', password: 'Demo123!' }),
    });
    const marcusLogin = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'marcus@strata.app', password: 'Demo123!' }),
    });

    const elenaHeaders = { Authorization: `Bearer ${elenaLogin.data.token}` };
    const marcusHeaders = { Authorization: `Bearer ${marcusLogin.data.token}` };

    const sockElena = await connectSocket(elenaLogin.data.token);
    const sockMarcus = await connectSocket(marcusLogin.data.token);

    // Marcus waits for project invitation notification
    const inviteNotifPromise = new Promise((resolve) => sockMarcus.once('notification:new', resolve));

    const newProj = await api('/api/projects', {
      method: 'POST',
      headers: elenaHeaders,
      body: JSON.stringify({
        name: 'Realtime QA Suite',
        key_prefix: 'RQA',
        memberEmails: ['marcus@strata.app'],
      }),
    });
    assert.equal(newProj.status, 201);
    const projId = newProj.data.project.id;
    const backlogCol = newProj.data.columns[0];
    const progressCol = newProj.data.columns[1];

    const inviteNotif = await inviteNotifPromise;
    assert.equal(inviteNotif.notification.type, 'invited');

    // Join project Socket.IO room from both clients
    sockElena.emit('project:join', { projectId: projId });
    sockMarcus.emit('project:join', { projectId: projId });
    await new Promise((r) => setTimeout(r, 80));

    // Elena creates a task assigned to Marcus -> Marcus gets task:created + notification:new
    const taskCreatedPromise = new Promise((resolve) => sockMarcus.once('task:created', resolve));
    const assignNotifPromise = new Promise((resolve) => sockMarcus.once('notification:new', resolve));

    const createdTask = await api('/api/tasks', {
      method: 'POST',
      headers: elenaHeaders,
      body: JSON.stringify({
        project_id: projId,
        column_id: backlogCol.id,
        title: 'Verify WebSocket drag-drop sync',
        priority: 'Urgent',
        assignee_id: marcusLogin.data.user.id,
        labels: ['Realtime', 'QA'],
      }),
    });
    assert.equal(createdTask.status, 201);
    const taskId = createdTask.data.task.id;
    assert.equal(createdTask.data.task.task_key, 'RQA-101');

    const [rtTask, rtAssignNotif] = await Promise.all([taskCreatedPromise, assignNotifPromise]);
    assert.equal(rtTask.task.id, taskId);
    assert.equal(rtAssignNotif.notification.type, 'assigned');

    // Move task to In Progress -> broadcasts board sync
    const moveSyncPromise = new Promise((resolve) => sockElena.once('project:board-sync', resolve));
    const moveRes = await api(`/api/tasks/${taskId}/move`, {
      method: 'PATCH',
      headers: marcusHeaders,
      body: JSON.stringify({ column_id: progressCol.id, position: 0 }),
    });
    assert.equal(moveRes.status, 200);
    assert.equal(moveRes.data.task.column_id, progressCol.id);
    await moveSyncPromise;

    // Add subtask & toggle
    const subRes = await api(`/api/tasks/${taskId}/subtasks`, {
      method: 'POST',
      headers: marcusHeaders,
      body: JSON.stringify({ title: 'Run end-to-end socket assertion' }),
    });
    assert.equal(subRes.status, 201);
    assert.equal(subRes.data.task.subtasks.length, 1);

    // Comment with @Elena mention -> Elena receives comment:created + notification:new
    const commentSocketPromise = new Promise((resolve) => sockElena.once('comment:created', resolve));
    const mentionNotifPromise = new Promise((resolve) => sockElena.once('notification:new', resolve));

    const comRes = await api(`/api/tasks/${taskId}/comments`, {
      method: 'POST',
      headers: marcusHeaders,
      body: JSON.stringify({ body: 'Ready for review @Elena!' }),
    });
    assert.equal(comRes.status, 201);

    const [rtComment, rtMention] = await Promise.all([commentSocketPromise, mentionNotifPromise]);
    assert.equal(rtComment.comment.body, 'Ready for review @Elena!');
    assert.equal(rtMention.notification.type, 'mentioned');

    // Notifications persisted in SQLite
    const marcusNotifs = await api('/api/notifications', { headers: marcusHeaders });
    assert.equal(marcusNotifs.status, 200);
    assert.ok(marcusNotifs.data.unreadCount >= 2);

    sockElena.disconnect();
    sockMarcus.disconnect();
  });
});
