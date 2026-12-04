// STRATA Real-Time Project Management Application
(() => {
  const appRoot = document.getElementById('appRoot');
  const modalBackdrop = document.getElementById('modalBackdrop');
  const modalContent = document.getElementById('modalContent');
  const notifDrawer = document.getElementById('notifDrawer');
  const notifBackdrop = document.getElementById('notifBackdrop');
  const notifList = document.getElementById('notifList');

  const ICONS = {
    logo: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><rect x="3" y="3" width="7" height="18" rx="2"/><rect x="14" y="3" width="7" height="11" rx="2"/></svg>`,
    bell: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>`,
    sun: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>`,
    plus: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
    comment: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`,
    check: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>`,
    userPlus: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><line x1="20" y1="8" x2="20" y2="14"/><line x1="23" y1="11" x2="17" y2="11"/></svg>`,
    calendar: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`,
    command: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 3a3 3 0 0 0-3 3v12a3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3H6a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3V6a3 3 0 0 0-3-3 3 3 0 0 0-3 3 3 3 0 0 0 3 3h12a3 3 0 0 0 3-3 3 3 0 0 0-3-3z"/></svg>`,
  };

  const state = {
    user: null,
    projects: [],
    activeBoard: null,
    onlineUsers: [],
    notifications: [],
    unreadCount: 0,
    view: 'board',
    filters: { q: '', mineOnly: false, priority: 'All' },
    openTaskId: null,
    socket: null,
    dragTaskId: null,
  };

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function initials(name) {
    return (name || 'U')
      .split(' ')
      .map((w) => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
  }

  function labelClass(lbl) {
    const known = ['Design', 'UX', 'API', 'Database', 'Security', 'Realtime', 'Feature'];
    return known.includes(lbl) ? `lbl-${lbl}` : 'lbl-default';
  }

  function toast(msg, type = 'default') {
    const container = document.getElementById('toastContainer');
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      setTimeout(() => el.remove(), 220);
    }, 3200);
  }

  async function api(path, options = {}) {
    const res = await fetch(path, {
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
    return data;
  }

  function openModal(html) {
    modalContent.innerHTML = html;
    modalBackdrop.classList.remove('hidden');
  }

  function closeModal() {
    modalBackdrop.classList.add('hidden');
    modalContent.innerHTML = '';
    state.openTaskId = null;
  }

  document.getElementById('modalCloseBtn').addEventListener('click', closeModal);
  modalBackdrop.addEventListener('click', (e) => {
    if (e.target === modalBackdrop) closeModal();
  });

  function openNotifDrawer() {
    renderNotifications();
    notifBackdrop.classList.remove('hidden');
    notifDrawer.classList.remove('hidden');
  }

  function closeNotifDrawer() {
    notifBackdrop.classList.add('hidden');
    notifDrawer.classList.add('hidden');
  }

  document.getElementById('closeNotifDrawer').addEventListener('click', closeNotifDrawer);
  notifBackdrop.addEventListener('click', closeNotifDrawer);
  document.getElementById('markAllReadBtn').addEventListener('click', async () => {
    await api('/api/notifications/read-all', { method: 'POST' });
    state.notifications.forEach((n) => (n.is_read = 1));
    state.unreadCount = 0;
    renderNotifications();
    renderWorkspace();
  });

  function initTheme() {
    const saved = localStorage.getItem('strata_theme') || 'dark';
    document.documentElement.setAttribute('data-theme', saved);
  }

  function toggleTheme() {
    const cur = document.documentElement.getAttribute('data-theme') || 'dark';
    const next = cur === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('strata_theme', next);
  }

  // ==================== SOCKET.IO REAL-TIME ====================

  function connectSocket() {
    if (state.socket) state.socket.disconnect();
    const socket = io({ withCredentials: true });
    state.socket = socket;

    socket.on('connect', () => {
      if (state.activeBoard?.project?.id) {
        socket.emit('project:join', { projectId: state.activeBoard.project.id });
      }
    });

    socket.on('project:presence', ({ projectId, onlineUsers }) => {
      if (state.activeBoard?.project?.id === projectId) {
        state.onlineUsers = onlineUsers || [];
        renderWorkspace();
      }
    });

    const syncBoardIfMatching = async (projectId) => {
      if (state.activeBoard?.project?.id === projectId) {
        await loadProjectBoard(projectId, false);
        if (state.openTaskId) {
          openTaskModal(state.openTaskId);
        }
      }
    };

    socket.on('project:board-sync', ({ projectId }) => syncBoardIfMatching(projectId));
    socket.on('task:created', ({ task }) => syncBoardIfMatching(task.project_id));
    socket.on('task:updated', ({ task }) => syncBoardIfMatching(task.project_id));
    socket.on('task:deleted', ({ projectId, taskId }) => {
      if (state.openTaskId === taskId) closeModal();
      syncBoardIfMatching(projectId);
    });
    socket.on('comment:created', ({ projectId, taskId }) => {
      if (state.activeBoard?.project?.id === projectId) {
        loadProjectBoard(projectId, false);
        if (state.openTaskId === taskId) openTaskModal(taskId);
      }
    });

    socket.on('task:typing', ({ taskId, userId, userName, isTyping }) => {
      if (state.openTaskId === taskId && userId !== state.user?.id) {
        const el = document.getElementById('typingIndicator');
        if (el) el.textContent = isTyping ? `${userName} is typing a comment...` : '';
      }
    });

    socket.on('notification:new', ({ notification }) => {
      if (!notification) return;
      state.notifications.unshift(notification);
      state.unreadCount += 1;
      toast(notification.message, 'success');
      if (!notifDrawer.classList.contains('hidden')) renderNotifications();
      renderWorkspace();
    });
  }

  async function loadInitialWorkspace() {
    const [projRes, notifRes] = await Promise.all([
      api('/api/projects'),
      api('/api/notifications'),
    ]);
    state.projects = projRes.projects || [];
    state.notifications = notifRes.notifications || [];
    state.unreadCount = notifRes.unreadCount || 0;

    connectSocket();

    if (state.projects.length > 0) {
      const targetId = state.activeBoard?.project?.id || state.projects[0].id;
      await loadProjectBoard(targetId, true);
    } else {
      state.activeBoard = null;
      renderWorkspace();
    }
  }

  async function loadProjectBoard(projectId, joinSocket = true) {
    const board = await api(`/api/projects/${projectId}`);
    state.activeBoard = board;
    if (joinSocket && state.socket?.connected) {
      state.socket.emit('project:join', { projectId: board.project.id });
    }
    const projRes = await api('/api/projects');
    state.projects = projRes.projects || [];
    renderWorkspace();
  }

  // ==================== AUTH LANDING VIEW ====================

  function renderAuthView() {
    let mode = 'login';

    function draw() {
      appRoot.innerHTML = `
        <div class="auth-page">
          <div class="auth-shell">
            <div>
              <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
                <div class="brand-row">
                  <div class="brand-mark">${ICONS.logo}</div>
                  <span>STRATA</span>
                </div>
                <button class="icon-btn" id="authThemeBtn" title="Toggle Theme">${ICONS.sun}</button>
              </div>

              <div class="hero-pill"><span class="pulse-dot"></span> Live WebSocket Sync &bull; Real-Time Boards</div>
              <h1 class="hero-title">Ship group projects <span>in real time</span>, together.</h1>
              <p class="muted" style="font-size:15.5px;max-width:540px;">
                Collaborative Kanban boards, task assignments, subtask checklists, @mention threads, workload analytics, and instant Socket.IO notifications.
              </p>

              <div class="landing-mock">
                <div class="landing-mock-head">
                  <div style="display:flex;align-items:center;gap:8px;">
                    <span class="project-dot" style="background:#6366F1;"></span>
                    <strong>Strata v2.0 Launch</strong>
                    <span class="mono muted">STR</span>
                  </div>
                  <div class="avatar-stack">
                    <div class="avatar online-ring" style="width:22px;height:22px;font-size:9px;background:#6366F1;">ER</div>
                    <div class="avatar online-ring" style="width:22px;height:22px;font-size:9px;background:#10B981;">MV</div>
                    <div class="avatar" style="width:22px;height:22px;font-size:9px;background:#F59E0B;">AP</div>
                  </div>
                </div>
                <div class="landing-mock-cols">
                  <div class="mock-col">
                    <div class="small" style="font-weight:700;">Backlog</div>
                    <div class="mock-card" style="border-left-color:#64748B;">
                      <div class="mono muted" style="font-size:10px;">STR-104</div>
                      <strong>Workload Analytics</strong>
                    </div>
                  </div>
                  <div class="mock-col">
                    <div class="small" style="font-weight:700;">In Progress</div>
                    <div class="mock-card" style="border-left-color:#EF4444;">
                      <div class="mono muted" style="font-size:10px;">STR-102 &bull; Urgent</div>
                      <strong>Socket.IO Sync Bus</strong>
                    </div>
                  </div>
                  <div class="mock-col">
                    <div class="small" style="font-weight:700;">Done</div>
                    <div class="mock-card" style="border-left-color:#10B981;">
                      <div class="mono muted" style="font-size:10px;">STR-106 &bull; Done</div>
                      <strong>SQLite WAL Schema</strong>
                    </div>
                  </div>
                </div>
                <div class="mock-toast">
                  <span><strong>Aisha Patel</strong> @mentioned Elena in <code>STR-101</code></span>
                  <span class="mono" style="color:var(--emerald);">LIVE</span>
                </div>
              </div>
            </div>

            <div class="glass-card">
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:20px;background:rgba(6,8,15,0.35);padding:5px;border-radius:12px;border:1px solid var(--border);">
                <button class="btn btn-sm ${mode === 'login' ? 'btn-primary' : ''}" style="${mode !== 'login' ? 'background:transparent;' : ''}" id="authTabLogin">Sign In</button>
                <button class="btn btn-sm ${mode === 'register' ? 'btn-primary' : ''}" style="${mode !== 'register' ? 'background:transparent;' : ''}" id="authTabReg">Create Account</button>
              </div>

              ${
                mode === 'login'
                  ? `<form id="loginForm">
                      <div class="form-field"><label>Email Address</label><input class="input" type="email" id="loginEmail" required placeholder="elena@strata.app" /></div>
                      <div class="form-field"><label>Password</label><input class="input" type="password" id="loginPass" required placeholder="••••••••" /></div>
                      <button type="submit" class="btn btn-primary btn-block">Sign In to Workspace</button>
                    </form>
                    <div style="margin-top:20px;padding-top:16px;border-top:1px solid var(--border);">
                      <div class="small muted" style="text-align:center;margin-bottom:10px;">1-Click Demo Team Identities (test across 2 tabs!)</div>
                      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
                        <button class="btn btn-outline btn-sm" data-demo="elena@strata.app">Elena</button>
                        <button class="btn btn-outline btn-sm" data-demo="marcus@strata.app">Marcus</button>
                        <button class="btn btn-outline btn-sm" data-demo="aisha@strata.app">Aisha</button>
                      </div>
                    </div>`
                  : `<form id="regForm">
                      <div class="form-field"><label>Full Name</label><input class="input" type="text" id="regName" required placeholder="Jordan Lee" /></div>
                      <div class="form-field"><label>Role / Title</label><input class="input" type="text" id="regTitle" placeholder="Frontend Engineer" /></div>
                      <div class="form-field"><label>Email Address</label><input class="input" type="email" id="regEmail" required placeholder="jordan@strata.app" /></div>
                      <div class="form-field"><label>Password (6+ chars)</label><input class="input" type="password" id="regPass" minlength="6" required /></div>
                      <button type="submit" class="btn btn-emerald btn-block">Create Account &amp; Enter</button>
                    </form>`
              }
            </div>
          </div>
        </div>
      `;

      document.getElementById('authThemeBtn').addEventListener('click', toggleTheme);
      document.getElementById('authTabLogin').addEventListener('click', () => {
        mode = 'login';
        draw();
      });
      document.getElementById('authTabReg').addEventListener('click', () => {
        mode = 'register';
        draw();
      });

      document.getElementById('loginForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          const res = await api('/api/auth/login', {
            method: 'POST',
            body: JSON.stringify({
              email: document.getElementById('loginEmail').value,
              password: document.getElementById('loginPass').value,
            }),
          });
          state.user = res.user;
          await loadInitialWorkspace();
        } catch (err) {
          toast(err.message, 'error');
        }
      });

      document.querySelectorAll('[data-demo]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const res = await api('/api/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email: btn.dataset.demo, password: 'Demo123!' }),
          });
          state.user = res.user;
          toast(`Signed in as ${state.user.name}`, 'success');
          await loadInitialWorkspace();
        });
      });

      document.getElementById('regForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          const res = await api('/api/auth/register', {
            method: 'POST',
            body: JSON.stringify({
              name: document.getElementById('regName').value,
              job_title: document.getElementById('regTitle').value,
              email: document.getElementById('regEmail').value,
              password: document.getElementById('regPass').value,
            }),
          });
          state.user = res.user;
          toast(`Welcome to STRATA, ${state.user.name}!`, 'success');
          await loadInitialWorkspace();
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    }

    draw();
  }

  // ==================== WORKSPACE RENDER ====================

  function getFilteredTasks() {
    if (!state.activeBoard) return [];
    const { q, mineOnly, priority } = state.filters;
    return state.activeBoard.tasks.filter((t) => {
      if (mineOnly && t.assignee_id !== state.user.id) return false;
      if (priority !== 'All' && t.priority !== priority) return false;
      if (q.trim()) {
        const s = q.trim().toLowerCase();
        const hit =
          t.title.toLowerCase().includes(s) ||
          t.task_key.toLowerCase().includes(s) ||
          (t.assignee_name || '').toLowerCase().includes(s) ||
          (t.labels || []).some((l) => l.toLowerCase().includes(s));
        if (!hit) return false;
      }
      return true;
    });
  }

  function renderWorkspace() {
    const board = state.activeBoard;
    const tasks = getFilteredTasks();
    const onlineIds = new Set(state.onlineUsers.map((u) => u.id));

    const myAssignedCount = board ? board.tasks.filter((t) => t.assignee_id === state.user.id).length : 0;
    const doneCol = board?.columns.find((c) => /done|ship|complete/i.test(c.name));
    const totalCount = board ? board.tasks.length : 0;
    const doneCount = doneCol && board ? board.tasks.filter((t) => t.column_id === doneCol.id).length : 0;
    const completionPct = totalCount ? Math.round((doneCount / totalCount) * 100) : 0;

    appRoot.innerHTML = `
      <div class="workspace-shell">
        <aside class="sidebar">
          <div class="brand-row" style="padding:4px 8px;">
            <div class="brand-mark">${ICONS.logo}</div>
            <span>STRATA</span>
          </div>

          <div class="sidebar-focus-card">
            <div>
              <div class="small muted">My Focus</div>
              <strong style="font-size:16px;">${myAssignedCount} assigned</strong>
            </div>
            <button class="btn btn-outline btn-sm" id="sidebarMineBtn">${state.filters.mineOnly ? 'Show All' : 'Filter'}</button>
          </div>

          <div class="sidebar-section-label">
            <span>Group Projects</span>
            <button class="icon-btn" style="width:26px;height:26px;border-radius:7px;" id="newProjectBtn" title="Create Group Project">${ICONS.plus}</button>
          </div>

          <div style="flex:1;overflow-y:auto;">
            ${state.projects
              .map(
                (p) => `
              <button class="project-nav-item ${board?.project?.id === p.id ? 'active' : ''}" data-select-proj="${p.id}">
                <div style="display:flex;align-items:center;gap:9px;min-width:0;">
                  <span class="project-dot" style="background:${esc(p.accent_color)}"></span>
                  <span style="font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(p.name)}</span>
                </div>
                <span class="mono small muted">${p.task_count}</span>
              </button>`
              )
              .join('')}
          </div>

          <div class="sidebar-footer">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px;">
              <div style="display:flex;align-items:center;gap:9px;min-width:0;">
                <div class="avatar" style="background:${esc(state.user.avatar_color)}">${initials(state.user.name)}</div>
                <div style="min-width:0;">
                  <div style="font-weight:600;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(state.user.name)}</div>
                  <div class="small muted" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(state.user.job_title)}</div>
                </div>
              </div>
              <button class="btn btn-outline btn-sm" id="logoutBtn">Out</button>
            </div>
          </div>
        </aside>

        <main class="main-area">
          ${
            !board
              ? `<div style="padding:60px;text-align:center;">
                  <h2>No projects yet</h2>
                  <p class="muted">Create your first group project board to start assigning tasks.</p>
                  <button class="btn btn-primary" id="emptyCreateProjBtn">+ Create Group Project</button>
                </div>`
              : `
            <header class="topbar">
              <div>
                <div style="display:flex;flex-wrap:wrap;align-items:center;gap:10px;">
                  <span class="project-dot" style="background:${esc(board.project.accent_color)};width:12px;height:12px;"></span>
                  <h2 style="margin:0;font-size:19px;">${esc(board.project.name)}</h2>
                  <span class="mono small muted" style="padding:2px 8px;border-radius:6px;background:var(--bg-hover);">${esc(board.project.key_prefix)}</span>
                  <div class="project-progress-pill" title="Project completion">
                    <div class="mini-bar"><div class="mini-bar-fill" style="width:${completionPct}%"></div></div>
                    <span class="mono">${completionPct}%</span>
                  </div>
                </div>
                <div class="small muted">${esc(board.project.description || 'Collaborative team board')}</div>
              </div>

              <div style="display:flex;align-items:center;gap:10px;">
                <div class="avatar-stack" title="Team members (green ring = online now)">
                  ${board.members
                    .map(
                      (m) =>
                        `<div class="avatar ${onlineIds.has(m.id) ? 'online-ring' : ''}" style="background:${esc(m.avatar_color)}" title="${esc(m.name)}${onlineIds.has(m.id) ? ' (Online now)' : ''}">${initials(m.name)}</div>`
                    )
                    .join('')}
                </div>
                <button class="btn btn-outline btn-sm" id="cmdPaletteBtn" title="Command Palette (Ctrl+K)">${ICONS.command} Ctrl+K</button>
                <button class="btn btn-outline btn-sm" id="inviteMemberBtn">${ICONS.userPlus} Invite</button>
                <button class="icon-btn" id="notifBellBtn" title="Notifications">
                  ${ICONS.bell}
                  ${state.unreadCount > 0 ? `<span class="notif-badge">${state.unreadCount}</span>` : ''}
                </button>
                <button class="icon-btn" id="themeToggleBtn" title="Toggle Theme">${ICONS.sun}</button>
              </div>
            </header>

            <div class="toolbar-strip">
              <div class="view-tabs">
                ${[
                  ['board', 'Kanban Board'],
                  ['list', 'List View'],
                  ['analytics', 'Analytics'],
                  ['activity', 'Activity'],
                ]
                  .map(
                    ([v, lbl]) =>
                      `<button class="view-tab ${state.view === v ? 'active' : ''}" data-set-view="${v}">${lbl}</button>`
                  )
                  .join('')}
              </div>

              <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;">
                <input class="input" id="boardSearchInput" style="width:210px;padding:6px 11px;font-size:12.5px;" placeholder="Filter tasks, keys, labels... (/)" value="${esc(state.filters.q)}" />
                <button class="filter-pill ${state.filters.mineOnly ? 'active' : ''}" id="mineOnlyBtn">Assigned to Me</button>
                <select class="input" id="prioFilterSelect" style="width:125px;padding:6px 10px;font-size:12.5px;">
                  ${['All', 'Urgent', 'High', 'Medium', 'Low']
                    .map((p) => `<option value="${p}" ${state.filters.priority === p ? 'selected' : ''}>Priority: ${p}</option>`)
                    .join('')}
                </select>
                <button class="btn btn-primary btn-sm" id="quickNewTaskBtn">${ICONS.plus} New Task</button>
              </div>
            </div>

            <div class="board-viewport" id="boardViewport">
              ${
                state.view === 'board'
                  ? renderKanbanView(board, tasks)
                  : state.view === 'list'
                  ? renderListView(board, tasks)
                  : state.view === 'analytics'
                  ? renderAnalyticsView(board)
                  : renderActivityView(board)
              }
            </div>
          `
          }
        </main>
      </div>
    `;

    document.getElementById('newProjectBtn')?.addEventListener('click', openNewProjectModal);
    document.getElementById('emptyCreateProjBtn')?.addEventListener('click', openNewProjectModal);
    document.getElementById('sidebarMineBtn')?.addEventListener('click', () => {
      state.filters.mineOnly = !state.filters.mineOnly;
      renderWorkspace();
    });
    document.querySelectorAll('[data-select-proj]').forEach((btn) => {
      btn.addEventListener('click', () => loadProjectBoard(Number(btn.dataset.selectProj), true));
    });
    document.getElementById('logoutBtn').addEventListener('click', async () => {
      await api('/api/auth/logout', { method: 'POST' });
      state.socket?.disconnect();
      state.user = null;
      renderAuthView();
    });

    document.getElementById('cmdPaletteBtn')?.addEventListener('click', openCommandPalette);
    document.getElementById('inviteMemberBtn')?.addEventListener('click', openInviteModal);
    document.getElementById('notifBellBtn')?.addEventListener('click', openNotifDrawer);
    document.getElementById('themeToggleBtn')?.addEventListener('click', toggleTheme);

    document.querySelectorAll('[data-set-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.view = btn.dataset.setView;
        renderWorkspace();
      });
    });

    const searchEl = document.getElementById('boardSearchInput');
    searchEl?.addEventListener('input', (e) => {
      state.filters.q = e.target.value;
      const pos = e.target.selectionStart;
      renderWorkspace();
      const refocused = document.getElementById('boardSearchInput');
      refocused?.focus();
      refocused?.setSelectionRange(pos, pos);
    });

    document.getElementById('mineOnlyBtn')?.addEventListener('click', () => {
      state.filters.mineOnly = !state.filters.mineOnly;
      renderWorkspace();
    });
    document.getElementById('prioFilterSelect')?.addEventListener('change', (e) => {
      state.filters.priority = e.target.value;
      renderWorkspace();
    });

    document.getElementById('quickNewTaskBtn')?.addEventListener('click', () => {
      if (board.columns[0]) openCreateTaskModal(board.columns[0].id);
    });

    bindBoardInteractions(board);
  }

  function renderKanbanView(board, tasks) {
    return `
      <div class="kanban-board">
        ${board.columns
          .map((col) => {
            const colTasks = tasks.filter((t) => t.column_id === col.id);
            const wipExceeded = col.wip_limit && colTasks.length > col.wip_limit;
            return `
              <section class="kanban-column" data-col-id="${col.id}" style="--col-accent:${esc(col.color)}">
                <div class="col-header">
                  <div class="col-title">
                    <span class="project-dot" style="background:${esc(col.color)};border-radius:50%;"></span>
                    <span>${esc(col.name)}</span>
                  </div>
                  <span class="col-count ${wipExceeded ? 'wip-exceeded' : ''}">
                    ${colTasks.length}${col.wip_limit ? ` / ${col.wip_limit}` : ''}
                  </span>
                </div>
                <div class="col-cards" data-drop-col="${col.id}">
                  ${colTasks.map(renderTaskCard).join('')}
                </div>
                <div class="col-footer">
                  <button class="btn btn-outline btn-sm btn-block" data-add-task-col="${col.id}">${ICONS.plus} Add Task</button>
                </div>
              </section>`;
          })
          .join('')}
        <button class="add-col-btn" id="addColumnBtn">+ Add Column</button>
      </div>
    `;
  }

  function renderTaskCard(t) {
    const overdue = t.due_date && new Date(t.due_date) < new Date(new Date().toDateString());
    const pct = t.subtask_total ? Math.round((t.subtask_done / t.subtask_total) * 100) : 0;
    return `
      <article class="task-card prio-border-${esc(t.priority)}" draggable="true" data-task-id="${t.id}">
        <div class="task-card-top">
          <div style="display:flex;align-items:center;gap:6px;">
            <span class="task-key">${esc(t.task_key)}</span>
            <span class="mono small muted" style="font-size:10.5px;">◆ ${t.estimate_points || 2}</span>
          </div>
          <span class="priority-pill prio-${esc(t.priority)}">${esc(t.priority)}</span>
        </div>
        <div class="task-title">${esc(t.title)}</div>
        ${
          t.labels?.length
            ? `<div class="label-row">${t.labels.map((l) => `<span class="label-chip ${labelClass(l)}">${esc(l)}</span>`).join('')}</div>`
            : ''
        }
        ${
          t.subtask_total > 0
            ? `<div class="subtask-bar" title="${t.subtask_done}/${t.subtask_total} subtasks completed">
                <div class="subtask-bar-fill" style="width:${pct}%"></div>
              </div>`
            : ''
        }
        <div class="task-card-footer">
          <div style="display:flex;align-items:center;gap:10px;">
            ${t.subtask_total > 0 ? `<span style="display:inline-flex;align-items:center;gap:3px;">${ICONS.check} ${t.subtask_done}/${t.subtask_total}</span>` : ''}
            ${t.comment_count > 0 ? `<span style="display:inline-flex;align-items:center;gap:3px;">${ICONS.comment} ${t.comment_count}</span>` : ''}
            ${t.due_date ? `<span style="display:inline-flex;align-items:center;gap:4px;color:${overdue ? 'var(--danger)' : 'inherit'}">${ICONS.calendar} ${esc(t.due_date.slice(5))}</span>` : ''}
          </div>
          ${
            t.assignee_name
              ? `<div class="avatar" style="width:25px;height:25px;font-size:10px;background:${esc(t.assignee_color || '#6366F1')}" title="Assigned to ${esc(t.assignee_name)}">${initials(t.assignee_name)}</div>`
              : `<span class="small muted">Unassigned</span>`
          }
        </div>
      </article>
    `;
  }

  function renderListView(board, tasks) {
    const colMap = new Map(board.columns.map((c) => [c.id, c.name]));
    return `
      <div class="data-table-card">
        <table class="data-table">
          <thead><tr><th>Key</th><th>Title</th><th>Status</th><th>Priority</th><th>Assignee</th><th>Subtasks</th><th>Due Date</th></tr></thead>
          <tbody>
            ${tasks
              .map(
                (t) => `
              <tr style="cursor:pointer;" data-task-id="${t.id}">
                <td class="mono">${esc(t.task_key)}</td>
                <td><strong>${esc(t.title)}</strong></td>
                <td>${esc(colMap.get(t.column_id) || '')}</td>
                <td><span class="priority-pill prio-${esc(t.priority)}">${esc(t.priority)}</span></td>
                <td>${t.assignee_name ? esc(t.assignee_name) : '<span class="muted">Unassigned</span>'}</td>
                <td class="mono">${t.subtask_done}/${t.subtask_total}</td>
                <td class="mono">${esc(t.due_date || '—')}</td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderAnalyticsView(board) {
    const total = board.tasks.length;
    const doneCol = board.columns.find((c) => /done|ship|complete/i.test(c.name));
    const doneCount = doneCol ? board.tasks.filter((t) => t.column_id === doneCol.id).length : 0;
    const pctDone = total ? Math.round((doneCount / total) * 100) : 0;
    const urgentCount = board.tasks.filter((t) => t.priority === 'Urgent' || t.priority === 'High').length;
    const totalPoints = board.tasks.reduce((s, t) => s + (t.estimate_points || 0), 0);
    const radius = 38;
    const circ = 2 * Math.PI * radius;
    const offset = circ - (pctDone / 100) * circ;

    return `
      <div class="kpi-grid">
        <div class="kpi-card" style="display:flex;align-items:center;justify-content:space-between;">
          <div>
            <div class="small muted">Completion Ring</div>
            <div class="kpi-val" style="color:var(--emerald);">${pctDone}%</div>
            <div class="small muted">${doneCount} of ${total} tasks</div>
          </div>
          <svg width="92" height="92" viewBox="0 0 92 92">
            <circle cx="46" cy="46" r="${radius}" fill="none" stroke="var(--border)" stroke-width="8"/>
            <circle cx="46" cy="46" r="${radius}" fill="none" stroke="var(--emerald)" stroke-width="8"
              stroke-dasharray="${circ}" stroke-dashoffset="${offset}" stroke-linecap="round" transform="rotate(-90 46 46)"/>
          </svg>
        </div>
        <div class="kpi-card"><div class="small muted">Total Story Points</div><div class="kpi-val">${totalPoints}</div><div class="small muted">Across ${board.columns.length} stages</div></div>
        <div class="kpi-card"><div class="small muted">High / Urgent Focus</div><div class="kpi-val" style="color:var(--amber);">${urgentCount}</div><div class="small muted">Priority items</div></div>
        <div class="kpi-card"><div class="small muted">Team Collaboration</div><div class="kpi-val">${board.members.length}</div><div class="small muted">${state.onlineUsers.length} active online now</div></div>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px;">
        <div class="glass-card" style="padding:22px;">
          <h3 style="margin-top:0;">Tasks by Stage</h3>
          ${board.columns
            .map((c) => {
              const cnt = board.tasks.filter((t) => t.column_id === c.id).length;
              const pct = total ? Math.round((cnt / total) * 100) : 0;
              return `
                <div style="margin-bottom:13px;">
                  <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:5px;">
                    <strong>${esc(c.name)}</strong>
                    <span class="mono">${cnt} (${pct}%)</span>
                  </div>
                  <div class="subtask-bar" style="height:8px;"><div class="subtask-bar-fill" style="width:${pct}%;background:${esc(c.color)}"></div></div>
                </div>`;
            })
            .join('')}
        </div>

        <div class="glass-card" style="padding:22px;">
          <h3 style="margin-top:0;">Member Workload</h3>
          ${board.members
            .map((m) => {
              const cnt = board.tasks.filter((t) => t.assignee_id === m.id).length;
              const pct = total ? Math.round((cnt / total) * 100) : 0;
              return `
                <div style="margin-bottom:13px;">
                  <div style="display:flex;justify-content:space-between;align-items:center;font-size:13px;margin-bottom:5px;">
                    <span style="display:flex;align-items:center;gap:8px;">
                      <span class="avatar" style="width:22px;height:22px;font-size:9px;background:${esc(m.avatar_color)}">${initials(m.name)}</span>
                      <strong>${esc(m.name)}</strong>
                    </span>
                    <span class="mono">${cnt} tasks</span>
                  </div>
                  <div class="subtask-bar" style="height:8px;"><div class="subtask-bar-fill" style="width:${pct}%;background:${esc(m.avatar_color)}"></div></div>
                </div>`;
            })
            .join('')}
        </div>
      </div>
    `;
  }

  function renderActivityView(board) {
    return `
      <div class="glass-card" style="max-width:780px;">
        <h3 style="margin-top:0;">Real-Time Project Activity Feed</h3>
        ${board.activities
          .map(
            (a) => `
          <div class="comment-item">
            <div class="avatar" style="background:${esc(a.actor_color || '#6366F1')}">${initials(a.actor_name)}</div>
            <div>
              <div><strong>${esc(a.actor_name || 'Teammate')}</strong> ${esc(a.action)} <span class="mono small">${esc(a.entity_key)}</span> — ${esc(a.details)}</div>
              <div class="small muted">${new Date(a.created_at).toLocaleString()}</div>
            </div>
          </div>`
          )
          .join('')}
      </div>
    `;
  }

  function bindBoardInteractions(board) {
    if (!board) return;

    document.querySelectorAll('[data-add-task-col]').forEach((btn) => {
      btn.addEventListener('click', () => openCreateTaskModal(Number(btn.dataset.addTaskCol)));
    });

    document.getElementById('addColumnBtn')?.addEventListener('click', () => {
      openModal(`
        <h2 style="margin-top:0;">Add Board Column</h2>
        <form id="newColForm">
          <div class="form-field"><label>Column Name</label><input class="input" id="colNameInput" required placeholder="QA Testing" /></div>
          <div class="form-field"><label>WIP Limit (Optional)</label><input class="input" type="number" id="colWipInput" placeholder="e.g. 5" /></div>
          <button type="submit" class="btn btn-primary btn-block">Create Column</button>
        </form>
      `);
      document.getElementById('newColForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        await api(`/api/projects/${board.project.id}/columns`, {
          method: 'POST',
          body: JSON.stringify({
            name: document.getElementById('colNameInput').value,
            wip_limit: document.getElementById('colWipInput').value || null,
          }),
        });
        closeModal();
        await loadProjectBoard(board.project.id, false);
      });
    });

    document.querySelectorAll('[data-task-id]').forEach((el) => {
      el.addEventListener('click', () => openTaskModal(Number(el.dataset.taskId)));
    });

    document.querySelectorAll('.task-card[draggable="true"]').forEach((card) => {
      card.addEventListener('dragstart', (e) => {
        state.dragTaskId = Number(card.dataset.taskId);
        card.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
      });
      card.addEventListener('dragend', () => {
        card.classList.remove('dragging');
        document.querySelectorAll('.kanban-column').forEach((c) => c.classList.remove('drag-over'));
      });
    });

    document.querySelectorAll('.kanban-column').forEach((colEl) => {
      colEl.addEventListener('dragover', (e) => {
        e.preventDefault();
        colEl.classList.add('drag-over');
      });
      colEl.addEventListener('dragleave', () => colEl.classList.remove('drag-over'));
      colEl.addEventListener('drop', async (e) => {
        e.preventDefault();
        colEl.classList.remove('drag-over');
        if (!state.dragTaskId) return;
        const targetColId = Number(colEl.dataset.colId);
        const dropZone = colEl.querySelector('[data-drop-col]');
        const position = dropZone ? dropZone.children.length : 0;
        const tid = state.dragTaskId;
        state.dragTaskId = null;

        await api(`/api/tasks/${tid}/move`, {
          method: 'PATCH',
          body: JSON.stringify({ column_id: targetColId, position }),
        });
        await loadProjectBoard(board.project.id, false);
      });
    });
  }

  // ==================== COMMAND PALETTE & MODALS ====================

  function openCommandPalette() {
    const board = state.activeBoard;
    openModal(`
      <div>
        <div class="small muted mono" style="margin-bottom:8px;">QUICK COMMAND PALETTE</div>
        <input class="input" id="cmdSearchInput" placeholder="Jump to task, project, or action..." autofocus />
        <div id="cmdResults" style="margin-top:14px;max-height:340px;overflow-y:auto;"></div>
      </div>
    `);

    const renderResults = (query = '') => {
      const q = query.trim().toLowerCase();
      const items = [];
      if (board) {
        items.push({ label: '+ Create New Task', tag: 'Action', fn: () => openCreateTaskModal(board.columns[0].id) });
        items.push({ label: 'Switch to Kanban Board', tag: 'View', fn: () => { state.view = 'board'; closeModal(); renderWorkspace(); } });
        items.push({ label: 'Switch to Analytics & Rings', tag: 'View', fn: () => { state.view = 'analytics'; closeModal(); renderWorkspace(); } });
        board.tasks.forEach((t) => {
          items.push({ label: `${t.task_key} — ${t.title}`, tag: t.priority, fn: () => openTaskModal(t.id) });
        });
      }
      state.projects.forEach((p) => {
        items.push({ label: `Open Project: ${p.name}`, tag: p.key_prefix, fn: () => { closeModal(); loadProjectBoard(p.id, true); } });
      });

      const filtered = items.filter((i) => !q || i.label.toLowerCase().includes(q)).slice(0, 10);
      const box = document.getElementById('cmdResults');
      box.innerHTML = filtered
        .map((it, idx) => `<button class="cmd-item" data-cmd-idx="${idx}"><span>${esc(it.label)}</span><span class="mono small muted">${esc(it.tag)}</span></button>`)
        .join('');
      box.querySelectorAll('[data-cmd-idx]').forEach((b) => {
        b.addEventListener('click', () => filtered[Number(b.dataset.cmdIdx)].fn());
      });
    };

    renderResults('');
    document.getElementById('cmdSearchInput').addEventListener('input', (e) => renderResults(e.target.value));
  }

  function openNewProjectModal() {
    openModal(`
      <h2 style="margin-top:0;">Create Group Project</h2>
      <form id="createProjForm">
        <div class="form-field"><label>Project Name</label><input class="input" id="cpName" required placeholder="Q1 Design System" /></div>
        <div class="form-field"><label>Key Prefix (3–5 chars)</label><input class="input mono" id="cpKey" placeholder="QDS" maxlength="5" /></div>
        <div class="form-field"><label>Description</label><textarea class="input" id="cpDesc" rows="2" placeholder="Project scope and goals..."></textarea></div>
        <div class="form-field"><label>Invite Teammates (comma-separated emails)</label><input class="input" id="cpMembers" placeholder="marcus@strata.app, aisha@strata.app" /></div>
        <button type="submit" class="btn btn-primary btn-block">Create Project Board</button>
      </form>
    `);

    document.getElementById('createProjForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const emails = document
          .getElementById('cpMembers')
          .value.split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        const res = await api('/api/projects', {
          method: 'POST',
          body: JSON.stringify({
            name: document.getElementById('cpName').value,
            key_prefix: document.getElementById('cpKey').value,
            description: document.getElementById('cpDesc').value,
            memberEmails: emails,
          }),
        });
        closeModal();
        toast(`Project "${res.project.name}" created!`, 'success');
        await loadProjectBoard(res.project.id, true);
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  }

  function openInviteModal() {
    const board = state.activeBoard;
    if (!board) return;
    openModal(`
      <h2 style="margin-top:0;">Invite Team Member to ${esc(board.project.name)}</h2>
      <form id="inviteForm">
        <div class="form-field">
          <label>Teammate Email Address</label>
          <input class="input" type="email" id="invEmail" required placeholder="marcus@strata.app" />
        </div>
        <button type="submit" class="btn btn-primary btn-block">Send Project Invite</button>
      </form>
      <div style="margin-top:18px;">
        <div class="small muted" style="margin-bottom:8px;">Current Project Members (${board.members.length})</div>
        ${board.members
          .map(
            (m) => `
          <div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--border);">
            <div class="avatar" style="background:${esc(m.avatar_color)}">${initials(m.name)}</div>
            <div style="flex:1;"><strong>${esc(m.name)}</strong> <span class="small muted">(${esc(m.email)})</span></div>
            <span class="small mono muted">${esc(m.role)}</span>
          </div>`
          )
          .join('')}
      </div>
    `);
    document.getElementById('inviteForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api(`/api/projects/${board.project.id}/members`, {
          method: 'POST',
          body: JSON.stringify({ email: document.getElementById('invEmail').value }),
        });
        toast('Member added to project!', 'success');
        closeModal();
        await loadProjectBoard(board.project.id, false);
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  }

  function openCreateTaskModal(defaultColId) {
    const board = state.activeBoard;
    openModal(`
      <h2 style="margin-top:0;">Create Task in ${esc(board.project.name)}</h2>
      <form id="createTaskForm">
        <div class="form-field"><label>Task Title</label><input class="input" id="ctTitle" required placeholder="Implement webhook retry queue" /></div>
        <div class="form-field"><label>Description</label><textarea class="input" id="ctDesc" rows="3" placeholder="Acceptance criteria & context..."></textarea></div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
          <div class="form-field">
            <label>Stage / Column</label>
            <select class="input" id="ctCol">
              ${board.columns.map((c) => `<option value="${c.id}" ${c.id === defaultColId ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
            </select>
          </div>
          <div class="form-field">
            <label>Priority</label>
            <select class="input" id="ctPrio">
              <option value="Medium">Medium</option>
              <option value="Urgent">Urgent</option>
              <option value="High">High</option>
              <option value="Low">Low</option>
            </select>
          </div>
          <div class="form-field">
            <label>Assign To</label>
            <select class="input" id="ctAssignee">
              <option value="">Unassigned</option>
              ${board.members.map((m) => `<option value="${m.id}">${esc(m.name)}</option>`).join('')}
            </select>
          </div>
          <div class="form-field">
            <label>Due Date</label>
            <input class="input" type="date" id="ctDue" />
          </div>
        </div>
        <div class="form-field"><label>Labels (comma-separated)</label><input class="input" id="ctLabels" placeholder="Feature, API, Design" /></div>
        <button type="submit" class="btn btn-primary btn-block">Create Task</button>
      </form>
    `);

    document.getElementById('createTaskForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const labels = document
        .getElementById('ctLabels')
        .value.split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      await api('/api/tasks', {
        method: 'POST',
        body: JSON.stringify({
          project_id: board.project.id,
          column_id: Number(document.getElementById('ctCol').value),
          title: document.getElementById('ctTitle').value,
          description: document.getElementById('ctDesc').value,
          priority: document.getElementById('ctPrio').value,
          assignee_id: document.getElementById('ctAssignee').value || null,
          due_date: document.getElementById('ctDue').value,
          labels,
        }),
      });
      closeModal();
      toast('Task created!', 'success');
      await loadProjectBoard(board.project.id, false);
    });
  }

  async function openTaskModal(taskId) {
    state.openTaskId = taskId;
    const { task } = await api(`/api/tasks/${taskId}`);
    const board = state.activeBoard;
    const doneSub = task.subtasks.filter((s) => s.completed).length;

    openModal(`
      <div class="task-modal-grid">
        <div>
          <div class="mono small muted" style="margin-bottom:6px;">${esc(task.task_key)} &bull; Reported by ${esc(task.reporter_name || 'Team')}</div>
          <input class="input" id="tdTitle" value="${esc(task.title)}" style="font-size:18px;font-weight:700;margin-bottom:12px;" />
          <div class="form-field">
            <label>Description</label>
            <textarea class="input" id="tdDesc" rows="3" placeholder="Add details...">${esc(task.description)}</textarea>
          </div>
          <button class="btn btn-outline btn-sm" id="tdSaveMetaBtn" style="margin-bottom:20px;">Save Title &amp; Description</button>

          <div style="margin-bottom:22px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
              <strong>Subtasks (${doneSub}/${task.subtasks.length})</strong>
            </div>
            ${task.subtasks
              .map(
                (s) => `
              <label class="subtask-row ${s.completed ? 'done' : ''}">
                <input type="checkbox" ${s.completed ? 'checked' : ''} data-toggle-sub="${s.id}" />
                <span>${esc(s.title)}</span>
              </label>`
              )
              .join('')}
            <form id="addSubForm" style="display:flex;gap:8px;margin-top:8px;">
              <input class="input" id="newSubTitle" placeholder="+ Add subtask checklist item..." required />
              <button type="submit" class="btn btn-outline btn-sm">Add</button>
            </form>
          </div>

          <div>
            <strong>Comments &amp; Team Discussion (${task.comments.length})</strong>
            <div style="margin:10px 0;">
              ${task.comments
                .map(
                  (c) => `
                <div class="comment-item">
                  <div class="avatar" style="background:${esc(c.author_color)}">${initials(c.author_name)}</div>
                  <div style="flex:1;">
                    <div style="display:flex;justify-content:space-between;font-size:12px;">
                      <strong>${esc(c.author_name)}</strong>
                      <span class="muted">${new Date(c.created_at).toLocaleString()}</span>
                    </div>
                    <div style="margin-top:4px;">${esc(c.body)}</div>
                  </div>
                </div>`
                )
                .join('')}
            </div>

            <div class="small muted" id="typingIndicator" style="min-height:18px;margin-bottom:4px;"></div>
            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;">
              ${board.members
                .map(
                  (m) =>
                    `<button type="button" class="filter-pill" data-mention="${esc(m.name.split(' ')[0])}">@${esc(m.name.split(' ')[0])}</button>`
                )
                .join('')}
            </div>
            <form id="addCommentForm" style="display:flex;gap:8px;">
              <input class="input" id="newCommentBody" placeholder="Write a comment or @mention a teammate..." required />
              <button type="submit" class="btn btn-primary btn-sm">Post</button>
            </form>
          </div>
        </div>

        <div class="glass-card" style="padding:18px;align-self:start;">
          <div class="form-field">
            <label>Column / Status</label>
            <select class="input" id="tdCol">
              ${board.columns.map((c) => `<option value="${c.id}" ${c.id === task.column_id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
            </select>
          </div>
          <div class="form-field">
            <label>Priority</label>
            <select class="input" id="tdPrio">
              ${['Urgent', 'High', 'Medium', 'Low'].map((p) => `<option value="${p}" ${p === task.priority ? 'selected' : ''}>${p}</option>`).join('')}
            </select>
          </div>
          <div class="form-field">
            <label>Assignee</label>
            <select class="input" id="tdAssignee">
              <option value="">Unassigned</option>
              ${board.members.map((m) => `<option value="${m.id}" ${m.id === task.assignee_id ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}
            </select>
          </div>
          <div class="form-field">
            <label>Due Date</label>
            <input class="input" type="date" id="tdDue" value="${esc(task.due_date || '')}" />
          </div>
          <div class="form-field">
            <label>Story Points</label>
            <input class="input" type="number" min="1" max="21" id="tdPoints" value="${task.estimate_points || 2}" />
          </div>
          <button class="btn btn-danger btn-sm btn-block" id="tdDeleteBtn" style="margin-top:16px;">Delete Task</button>
        </div>
      </div>
    `);

    const saveTaskPatch = async (patch) => {
      await api(`/api/tasks/${task.id}`, { method: 'PATCH', body: JSON.stringify(patch) });
      await loadProjectBoard(board.project.id, false);
    };

    document.getElementById('tdSaveMetaBtn').addEventListener('click', async () => {
      await saveTaskPatch({
        title: document.getElementById('tdTitle').value,
        description: document.getElementById('tdDesc').value,
      });
      toast('Task updated', 'success');
    });

    ['tdCol', 'tdPrio', 'tdAssignee', 'tdDue', 'tdPoints'].forEach((id) => {
      document.getElementById(id).addEventListener('change', async () => {
        await saveTaskPatch({
          column_id: Number(document.getElementById('tdCol').value),
          priority: document.getElementById('tdPrio').value,
          assignee_id: document.getElementById('tdAssignee').value || null,
          due_date: document.getElementById('tdDue').value,
          estimate_points: Number(document.getElementById('tdPoints').value),
        });
        toast('Task properties saved', 'success');
      });
    });

    document.getElementById('tdDeleteBtn').addEventListener('click', async () => {
      await api(`/api/tasks/${task.id}`, { method: 'DELETE' });
      closeModal();
      toast('Task deleted');
      await loadProjectBoard(board.project.id, false);
    });

    document.querySelectorAll('[data-toggle-sub]').forEach((cb) => {
      cb.addEventListener('change', async () => {
        await api(`/api/tasks/${task.id}/subtasks/${cb.dataset.toggleSub}`, {
          method: 'PATCH',
          body: JSON.stringify({ completed: cb.checked }),
        });
        await loadProjectBoard(board.project.id, false);
        openTaskModal(task.id);
      });
    });

    document.getElementById('addSubForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      await api(`/api/tasks/${task.id}/subtasks`, {
        method: 'POST',
        body: JSON.stringify({ title: document.getElementById('newSubTitle').value }),
      });
      await loadProjectBoard(board.project.id, false);
      openTaskModal(task.id);
    });

    document.querySelectorAll('[data-mention]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const inp = document.getElementById('newCommentBody');
        inp.value = `${inp.value} @${btn.dataset.mention} `.trimStart();
        inp.focus();
      });
    });

    let typingTimer = null;
    document.getElementById('newCommentBody').addEventListener('input', () => {
      state.socket?.emit('task:typing', { taskId: task.id, isTyping: true });
      clearTimeout(typingTimer);
      typingTimer = setTimeout(() => {
        state.socket?.emit('task:typing', { taskId: task.id, isTyping: false });
      }, 1500);
    });

    document.getElementById('addCommentForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const body = document.getElementById('newCommentBody').value.trim();
      if (!body) return;
      state.socket?.emit('task:typing', { taskId: task.id, isTyping: false });
      await api(`/api/tasks/${task.id}/comments`, {
        method: 'POST',
        body: JSON.stringify({ body }),
      });
      await loadProjectBoard(board.project.id, false);
      openTaskModal(task.id);
    });
  }

  function renderNotifications() {
    if (state.notifications.length === 0) {
      notifList.innerHTML = `<p class="muted small" style="text-align:center;margin-top:30px;">You're all caught up! No notifications yet.</p>`;
      return;
    }
    notifList.innerHTML = state.notifications
      .map(
        (n) => `
      <div class="notif-item ${n.is_read ? '' : 'unread'}" data-notif-id="${n.id}" data-proj-id="${n.project_id || ''}" data-task-id="${n.task_id || ''}">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
          <span class="mono small" style="color:var(--accent);text-transform:uppercase;">${esc(n.type)}</span>
          <span class="small muted">${new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
        </div>
        <div style="font-size:13px;font-weight:${n.is_read ? '400' : '600'};">${esc(n.message)}</div>
      </div>`
      )
      .join('');

    notifList.querySelectorAll('[data-notif-id]').forEach((item) => {
      item.addEventListener('click', async () => {
        const nid = Number(item.dataset.notifId);
        const pid = Number(item.dataset.projId);
        const tid = Number(item.dataset.taskId);
        await api(`/api/notifications/${nid}/read`, { method: 'PATCH' });
        const target = state.notifications.find((x) => x.id === nid);
        if (target && !target.is_read) {
          target.is_read = 1;
          state.unreadCount = Math.max(0, state.unreadCount - 1);
        }
        closeNotifDrawer();
        if (pid) await loadProjectBoard(pid, true);
        if (tid) openTaskModal(tid);
      });
    });
  }

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      if (state.user) {
        e.preventDefault();
        openCommandPalette();
      }
    }
    if (e.key === 'Escape') {
      closeModal();
      closeNotifDrawer();
    }
    if (e.key === '/' && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
      const inp = document.getElementById('boardSearchInput');
      if (inp) {
        e.preventDefault();
        inp.focus();
      }
    }
  });

  (async function boot() {
    initTheme();
    try {
      const me = await api('/api/auth/me');
      state.user = me.user;
    } catch {
      state.user = null;
    }
    if (state.user) await loadInitialWorkspace();
    else renderAuthView();
  })();
})();
