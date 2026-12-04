// ORBIT Real-Time Video Conferencing & Collaboration Studio Controller
(() => {
  const appRoot = document.getElementById('appRoot');
  const modalBackdrop = document.getElementById('modalBackdrop');
  const modalContent = document.getElementById('modalContent');

  const ICONS = {
    orbit: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="4"/><ellipse cx="12" cy="12" rx="10" ry="4.5" transform="rotate(-25 12 12)"/></svg>`,
    shield: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
    lock: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`,
    mic: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>`,
    micOff: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="1" y1="1" x2="23" y2="23"/><path d="M9 9v3a3 3 0 0 0 5.12 2.12M15 9.34V4a3 3 0 0 0-5.94-.6"/><path d="M17 16.95A7 7 0 0 1 5 12v-2m14 0v2a7 7 0 0 1-.11 1.23"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>`,
    cam: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg>`,
    camOff: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 16v1a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2m5.66 0H14a2 2 0 0 1 2 2v3.34l1 1L23 7v10"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`,
    screen: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>`,
    board: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/><path d="M2 2l7.586 7.586"/></svg>`,
    hand: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 11V6a2 2 0 0 0-4 0v4"/><path d="M14 10V4a2 2 0 0 0-4 0v6"/><path d="M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/></svg>`,
    smile: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/></svg>`,
    record: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.5" fill="currentColor"/></svg>`,
    chat: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`,
    phoneOff: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M10.68 13.31a16 16 0 0 0 3.41 2.6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7 2 2 0 0 1 1.72 2v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.42 19.42 0 0 1-3.33-2.67m-2.67-3.34a19.79 19.79 0 0 1-3.07-8.63A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91"/><line x1="23" y1="1" x2="1" y2="23"/></svg>`,
    pin: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/></svg>`,
    copy: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`,
    upload: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>`,
    sun: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>`,
  };

  const state = {
    user: null,
    rooms: [],
    currentRoom: null,
    selfPeer: null,
    socket: null,
    peers: new Map(),
    remoteStreams: new Map(),
    speakingIds: new Set(),
    pinnedId: null,
    audioEnabled: true,
    videoEnabled: true,
    screenSharing: false,
    handRaised: false,
    whiteboardOpen: false,
    sidebarOpen: true,
    sidebarTab: 'chat',
    messages: [],
    polls: [],
    notesText: '',
    callSeconds: 0,
    callTimer: null,
    mediaRecorder: null,
    recordedChunks: [],
    lastEncryptedPacketSample: null,
  };

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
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
  }

  document.getElementById('modalCloseBtn').addEventListener('click', closeModal);
  modalBackdrop.addEventListener('click', (e) => {
    if (e.target === modalBackdrop) closeModal();
  });

  function toggleTheme() {
    const cur = document.documentElement.getAttribute('data-theme') || 'dark';
    const next = cur === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('orbit_theme', next);
  }

  function initTheme() {
    const saved = localStorage.getItem('orbit_theme') || 'dark';
    document.documentElement.setAttribute('data-theme', saved);
  }

  function formatDuration(sec) {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  }

  function initials(name) {
    return (name || 'U')
      .split(' ')
      .map((w) => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
  }

  function getInviteUrl(roomCode, keyFragment = '') {
    const hash = keyFragment ? `#key=${keyFragment}` : window.location.hash || '';
    return `${window.location.origin}/room/${encodeURIComponent(roomCode)}${hash}`;
  }

  // ==================== AUTH & LOBBY VIEW ====================

  async function renderLobby() {
    if (state.user) {
      try {
        const roomsRes = await api('/api/rooms');
        state.rooms = roomsRes.rooms || [];
      } catch {
        state.rooms = [];
      }
    }

    let authMode = 'login';

    function drawLobby() {
      appRoot.innerHTML = `
        <div class="lobby-page">
          <header class="lobby-header">
            <div class="brand-row">
              <div class="brand-orb">${ICONS.orbit}</div>
              <span>ORBIT STUDIO</span>
            </div>
            <div style="display:flex;align-items:center;gap:10px;">
              <button class="icon-btn" id="lobbyThemeBtn" title="Toggle Theme">${ICONS.sun}</button>
              ${
                state.user
                  ? `<div style="display:flex;align-items:center;gap:10px;padding:4px 12px 4px 6px;border-radius:999px;background:var(--bg-elevated);border:1px solid var(--border);">
                      <div class="avatar-circle" style="width:28px;height:28px;font-size:11px;background:${esc(state.user.avatar_color)}">${initials(state.user.name)}</div>
                      <span class="small" style="font-weight:600;">${esc(state.user.name)}</span>
                     </div>
                     <button class="btn btn-outline btn-sm" id="lobbyLogoutBtn">Sign Out</button>`
                  : `<span class="small muted">Zero-Knowledge Studio v2.0</span>`
              }
            </div>
          </header>

          <main class="lobby-container">
            <div>
              <div class="hero-badge"><span class="pulse-dot"></span> WebRTC DTLS-SRTP + Client AES-256-GCM E2EE</div>
              <h1 class="lobby-title">
                Collaborate in <span class="serif-italic">total privacy</span>, at zero latency.
              </h1>
              <p class="muted" style="font-size:15.5px;max-width:560px;margin:0;">
                Multi-user HD WebRTC video rooms with live screen sharing, encrypted file drops, a synchronized vector whiteboard, live polls, and zero-knowledge AES-256-GCM messaging.
              </p>

              <div class="bento-showcase">
                <div class="bento-stat-card">
                  <span class="mono small" style="color:var(--emerald);">● DTLS-SRTP</span>
                  <strong>Mesh Video</strong>
                  <span>Multi-peer HD + Screen Share</span>
                </div>
                <div class="bento-stat-card">
                  <span class="mono small" style="color:var(--accent);">● AES-256-GCM</span>
                  <strong>Web Crypto E2EE</strong>
                  <span>Client-encrypted chat &amp; files</span>
                </div>
                <div class="bento-stat-card">
                  <span class="mono small" style="color:var(--accent-2);">● REALTIME</span>
                  <strong>Studio Canvas</strong>
                  <span>Whiteboard, polls &amp; notes</span>
                </div>
              </div>

              ${
                state.user
                  ? `<div class="glass-card">
                      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
                        <h3 style="margin:0;">Active &amp; Recent Studio Rooms</h3>
                        <span class="mono small muted">${state.rooms.length} rooms</span>
                      </div>
                      ${
                        state.rooms.length === 0
                          ? `<p class="muted small" style="margin:0;">No rooms yet. Launch an encrypted room on the right!</p>`
                          : state.rooms
                              .slice(0, 5)
                              .map(
                                (r) => `
                            <div class="room-list-item">
                              <div>
                                <div style="font-weight:600;">${esc(r.title)}</div>
                                <div class="small muted mono" style="display:flex;align-items:center;gap:8px;">
                                  <span>${esc(r.code)}</span>
                                  <span>&bull;</span>
                                  <span style="color:var(--emerald);display:inline-flex;align-items:center;gap:5px;"><span class="pulse-dot" style="width:6px;height:6px;"></span> ${r.active_participants} online</span>
                                </div>
                              </div>
                              <button class="btn btn-primary btn-sm" data-join-code="${esc(r.code)}">Enter Room &rarr;</button>
                            </div>`
                              )
                              .join('')
                      }
                    </div>`
                  : `<div class="studio-preview-mock">
                      <div class="mock-topbar">
                        <span class="mono"><strong>ORBIT-STUDIO</strong> &bull; 04:18</span>
                        <span class="e2ee-pill" style="padding:3px 9px;font-size:11px;">${ICONS.shield} AES-256-GCM Verified</span>
                      </div>
                      <div class="mock-grid">
                        <div class="mock-tile active-spk">
                          <span class="tile-badge" style="align-self:flex-start;">Alex Rivera</span>
                          <div style="display:flex;justify-content:space-between;align-items:center;">
                            <span class="small muted">Speaking</span>
                            <div class="signal-bars"><span></span><span></span><span></span></div>
                          </div>
                        </div>
                        <div class="mock-tile">
                          <span class="tile-badge" style="align-self:flex-start;">Priya Sharma</span>
                          <span class="small muted">Presenting Screen</span>
                        </div>
                        <div class="mock-mini-wb">
                          <span>Live Board</span>
                          <svg viewBox="0 0 100 50" style="width:100%;height:46px;">
                            <path d="M8 38 Q 28 8, 52 28 T 92 14" fill="none" stroke="#6366F1" stroke-width="3" stroke-linecap="round"/>
                            <rect x="60" y="24" width="24" height="16" rx="3" fill="none" stroke="#10B981" stroke-width="2.2"/>
                          </svg>
                          <span style="color:#64748B;font-size:10px;">E2EE Synced</span>
                        </div>
                      </div>
                    </div>`
              }
            </div>

            <div>
              ${
                !state.user
                  ? `<div class="glass-card">
                      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:20px;background:rgba(6,8,15,0.35);padding:5px;border-radius:12px;border:1px solid var(--border);">
                        <button class="btn btn-sm ${authMode === 'login' ? 'btn-primary' : ''}" style="${authMode !== 'login' ? 'background:transparent;' : ''}" id="tabLoginBtn">Sign In</button>
                        <button class="btn btn-sm ${authMode === 'register' ? 'btn-primary' : ''}" style="${authMode !== 'register' ? 'background:transparent;' : ''}" id="tabRegBtn">Create Account</button>
                      </div>

                      ${
                        authMode === 'login'
                          ? `<form id="loginForm">
                              <div class="form-field"><label>Email Address</label><input class="input" type="email" id="loginEmail" required placeholder="alex@orbit.meet" /></div>
                              <div class="form-field"><label>Password</label><input class="input" type="password" id="loginPass" required placeholder="••••••••" /></div>
                              <button type="submit" class="btn btn-primary btn-block">Sign In to ORBIT</button>
                            </form>
                            <div style="margin-top:20px;padding-top:16px;border-top:1px solid var(--border);">
                              <div class="small muted" style="margin-bottom:10px;text-align:center;">Instant 1-Click Demo Identities (test in 2 tabs!)</div>
                              <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
                                <button class="btn btn-outline btn-sm" id="demoAlexBtn">Alex Rivera</button>
                                <button class="btn btn-outline btn-sm" id="demoPriyaBtn">Priya Sharma</button>
                              </div>
                            </div>`
                          : `<form id="registerForm">
                              <div class="form-field"><label>Full Name</label><input class="input" type="text" id="regName" required placeholder="Jordan Lee" /></div>
                              <div class="form-field"><label>Role / Title</label><input class="input" type="text" id="regTitle" placeholder="Systems Engineer" /></div>
                              <div class="form-field"><label>Email Address</label><input class="input" type="email" id="regEmail" required placeholder="jordan@example.com" /></div>
                              <div class="form-field"><label>Password (6+ chars)</label><input class="input" type="password" id="regPass" minlength="6" required /></div>
                              <button type="submit" class="btn btn-emerald btn-block">Create Account &amp; Enter</button>
                            </form>`
                      }
                    </div>`
                  : `<div class="glass-card">
                      <h2 style="margin:0 0 6px;">Start or Join a Session</h2>
                      <p class="small muted" style="margin:0 0 20px;">Spin up an encrypted room with unique URL fragment keys.</p>
                      <form id="createRoomForm" style="margin-bottom:22px;padding-bottom:20px;border-bottom:1px solid var(--border);">
                        <div class="form-field">
                          <label>Meeting Title</label>
                          <input class="input" type="text" id="newRoomTitle" value="Architecture &amp; Design Sync" required />
                        </div>
                        <label style="display:flex;align-items:center;gap:8px;font-size:13px;margin-bottom:14px;cursor:pointer;">
                          <input type="checkbox" id="privateKeyLinkCheck" checked />
                          Generate private 256-bit E2EE invite key in URL <code>#fragment</code>
                        </label>
                        <button type="submit" class="btn btn-primary btn-block">+ Launch Encrypted Meeting</button>
                      </form>

                      <form id="joinRoomForm">
                        <div class="form-field" style="margin-bottom:0;">
                          <label>Join Existing Room Code</label>
                          <div style="display:flex;gap:8px;">
                            <input class="input mono" type="text" id="joinRoomCode" placeholder="ORBIT-STUDIO" required />
                            <button type="submit" class="btn btn-emerald">Join</button>
                          </div>
                        </div>
                      </form>
                    </div>`
              }
            </div>
          </main>
        </div>
      `;

      document.getElementById('lobbyThemeBtn').addEventListener('click', toggleTheme);
      document.getElementById('lobbyLogoutBtn')?.addEventListener('click', async () => {
        await api('/api/auth/logout', { method: 'POST' });
        state.user = null;
        renderLobby();
      });

      document.getElementById('tabLoginBtn')?.addEventListener('click', () => {
        authMode = 'login';
        drawLobby();
      });
      document.getElementById('tabRegBtn')?.addEventListener('click', () => {
        authMode = 'register';
        drawLobby();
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
          toast(`Welcome back, ${state.user.name}!`, 'success');
          checkInitialRoomOrLobby();
        } catch (err) {
          toast(err.message, 'error');
        }
      });

      document.getElementById('demoAlexBtn')?.addEventListener('click', async () => {
        const res = await api('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email: 'alex@orbit.meet', password: 'Demo123!' }),
        });
        state.user = res.user;
        toast('Signed in as Alex Rivera', 'success');
        checkInitialRoomOrLobby();
      });

      document.getElementById('demoPriyaBtn')?.addEventListener('click', async () => {
        const res = await api('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email: 'priya@orbit.meet', password: 'Demo123!' }),
        });
        state.user = res.user;
        toast('Signed in as Priya Sharma', 'success');
        checkInitialRoomOrLobby();
      });

      document.getElementById('registerForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          const res = await api('/api/auth/register', {
            method: 'POST',
            body: JSON.stringify({
              name: document.getElementById('regName').value,
              title: document.getElementById('regTitle').value,
              email: document.getElementById('regEmail').value,
              password: document.getElementById('regPass').value,
            }),
          });
          state.user = res.user;
          toast('Account created!', 'success');
          checkInitialRoomOrLobby();
        } catch (err) {
          toast(err.message, 'error');
        }
      });

      document.getElementById('createRoomForm')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          const res = await api('/api/rooms', {
            method: 'POST',
            body: JSON.stringify({ title: document.getElementById('newRoomTitle').value }),
          });
          let keyFrag = '';
          if (document.getElementById('privateKeyLinkCheck').checked) {
            keyFrag = await OrbitCrypto.generateKeyFragment();
          }
          enterGreenRoom(res.room.code, keyFrag);
        } catch (err) {
          toast(err.message, 'error');
        }
      });

      document.getElementById('joinRoomForm')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const code = document.getElementById('joinRoomCode').value.trim().toUpperCase();
        if (code) enterGreenRoom(code);
      });

      document.querySelectorAll('[data-join-code]').forEach((btn) => {
        btn.addEventListener('click', () => enterGreenRoom(btn.dataset.joinCode));
      });
    }

    drawLobby();
  }

  // ==================== PRE-JOIN GREEN ROOM ====================

  async function enterGreenRoom(roomCode, keyFragment = '') {
    const cleanCode = roomCode.trim().toUpperCase();
    const existingHashKey =
      keyFragment ||
      (window.location.hash.startsWith('#key=') ? window.location.hash.slice(5) : '');

    const targetPath = `/room/${encodeURIComponent(cleanCode)}${existingHashKey ? `#key=${existingHashKey}` : ''}`;
    history.pushState({}, '', targetPath);

    const [roomRes, cryptoInfo] = await Promise.all([
      api(`/api/rooms/${encodeURIComponent(cleanCode)}`),
      OrbitCrypto.initRoomKey(cleanCode, existingHashKey),
    ]);

    state.currentRoom = roomRes.room;
    state.audioEnabled = true;
    state.videoEnabled = true;

    const media = await OrbitRTC.acquireLocalMedia({
      audio: true,
      video: true,
      userName: state.user.name,
      color: state.user.avatar_color,
    });

    appRoot.innerHTML = `
      <div class="lobby-page">
        <header class="lobby-header">
          <div class="brand-row">
            <div class="brand-orb">${ICONS.orbit}</div>
            <span>GREEN ROOM &bull; ${esc(cleanCode)}</span>
          </div>
          <button class="btn btn-outline btn-sm" id="greenBackBtn">&larr; Back to Lobby</button>
        </header>

        <main class="lobby-container">
          <div class="glass-card">
            <div style="position:relative;border-radius:16px;overflow:hidden;background:#080A11;aspect-ratio:16/9;border:1px solid var(--border-strong);">
              <video id="greenPreviewVideo" autoplay muted playsinline style="width:100%;height:100%;object-fit:cover;transform:scaleX(-1);"></video>
              <div style="position:absolute;top:12px;right:12px;">
                <div class="tile-badge">
                  <div class="eq-meter" id="greenEqMeter">
                    <span class="eq-bar"></span><span class="eq-bar"></span><span class="eq-bar"></span><span class="eq-bar"></span>
                  </div>
                  <span>Audio Check</span>
                </div>
              </div>
              <div style="position:absolute;bottom:12px;left:12px;right:12px;display:flex;justify-content:space-between;align-items:center;">
                <span class="tile-badge">${esc(state.user.name)} ${media.isVirtual ? '(Virtual Studio)' : ''}</span>
                <div style="display:flex;gap:8px;">
                  <button class="btn btn-sm btn-outline" style="background:rgba(9,12,20,0.82);color:#fff;" id="greenMicBtn">${ICONS.mic} Mic On</button>
                  <button class="btn btn-sm btn-outline" style="background:rgba(9,12,20,0.82);color:#fff;" id="greenCamBtn">${ICONS.cam} Cam On</button>
                </div>
              </div>
            </div>
            ${
              media.isVirtual
                ? `<p class="small muted" style="margin:12px 0 0;">No physical camera detected — streaming a live <strong>Virtual Studio Card</strong> over WebRTC.</p>`
                : ''
            }
          </div>

          <div class="glass-card">
            <div class="hero-badge">${ICONS.shield} ${esc(cryptoInfo.mode)}</div>
            <h2 style="margin:0 0 6px;">${esc(state.currentRoom.title)}</h2>
            <p class="small mono" style="margin:0 0 18px;color:var(--emerald);">Key Fingerprint: ${esc(cryptoInfo.fingerprint)}</p>

            <div style="padding:14px;background:rgba(6,8,15,0.35);border:1px solid var(--border);border-radius:12px;margin-bottom:20px;">
              <div class="small muted" style="margin-bottom:6px;">Encrypted Invite Link (Fragment never leaves browser)</div>
              <div style="display:flex;gap:8px;">
                <input class="input mono small" id="inviteLinkInput" readonly value="${esc(getInviteUrl(cleanCode, existingHashKey))}" />
                <button class="btn btn-outline btn-sm" id="copyInviteBtn">${ICONS.copy} Copy</button>
              </div>
            </div>

            <button class="btn btn-emerald btn-block" id="joinStudioBtn">Enter Encrypted Studio &rarr;</button>
          </div>
        </main>
      </div>
    `;

    const videoEl = document.getElementById('greenPreviewVideo');
    videoEl.srcObject = media.stream;

    // Animate Green Room EQ meter
    const eqTimer = setInterval(() => {
      const bars = document.querySelectorAll('#greenEqMeter .eq-bar');
      if (!bars.length) return clearInterval(eqTimer);
      bars.forEach((b) => {
        const h = state.audioEnabled ? 4 + Math.floor(Math.random() * 14) : 3;
        b.style.height = `${h}px`;
      });
    }, 140);

    document.getElementById('greenMicBtn').addEventListener('click', (e) => {
      state.audioEnabled = !state.audioEnabled;
      OrbitRTC.setAudioEnabled(state.audioEnabled);
      e.currentTarget.innerHTML = `${state.audioEnabled ? ICONS.mic : ICONS.micOff} ${state.audioEnabled ? 'Mic On' : 'Muted'}`;
    });

    document.getElementById('greenCamBtn').addEventListener('click', (e) => {
      state.videoEnabled = !state.videoEnabled;
      OrbitRTC.setVideoEnabled(state.videoEnabled);
      e.currentTarget.innerHTML = `${state.videoEnabled ? ICONS.cam : ICONS.camOff} ${state.videoEnabled ? 'Cam On' : 'Cam Off'}`;
    });

    document.getElementById('copyInviteBtn').addEventListener('click', () => {
      const url = document.getElementById('inviteLinkInput').value;
      navigator.clipboard?.writeText(url).catch(() => {});
      toast('Encrypted invite link copied!', 'success');
    });

    document.getElementById('greenBackBtn').addEventListener('click', () => {
      clearInterval(eqTimer);
      OrbitRTC.stopLocalMedia();
      history.pushState({}, '', '/');
      renderLobby();
    });

    document.getElementById('joinStudioBtn').addEventListener('click', () => {
      clearInterval(eqTimer);
      connectAndEnterStudio(cleanCode);
    });
  }

  // ==================== LIVE MEETING STUDIO ====================

  function connectAndEnterStudio(roomCode) {
    if (state.socket) {
      state.socket.disconnect();
    }

    const socket = io({ withCredentials: true });
    state.socket = socket;
    state.peers.clear();
    state.remoteStreams.clear();
    state.messages = [];
    state.polls = [];
    state.notesText = '';
    state.callSeconds = 0;

    OrbitRTC.bindSocket(socket, {
      onRemoteStream: (socketId, stream) => {
        state.remoteStreams.set(socketId, stream);
        const video = document.querySelector(`video[data-peer-video="${socketId}"]`);
        if (video) video.srcObject = stream;
      },
      onRemoteRemoved: (socketId) => {
        state.remoteStreams.delete(socketId);
        renderVideoGrid();
      },
      onSpeaking: (id, isSpeaking) => {
        if (isSpeaking) state.speakingIds.add(id);
        else state.speakingIds.delete(id);
        const tileId = id === 'local' ? 'local' : id;
        const tile = document.querySelector(`[data-tile-id="${tileId}"]`);
        if (tile) tile.classList.toggle('speaking', isSpeaking);
      },
      onScreenShareState: (sharing) => {
        state.screenSharing = sharing;
        socket.emit('media:state', { screenSharing: sharing });
        const localVideo = document.querySelector('video[data-peer-video="local"]');
        if (localVideo) localVideo.srcObject = OrbitRTC.getLocalStream();
        renderDockState();
      },
    });

    socket.on('connect', () => {
      socket.emit(
        'room:join',
        {
          roomCode,
          mediaState: {
            audioEnabled: state.audioEnabled,
            videoEnabled: state.videoEnabled,
            screenSharing: false,
          },
        },
        async (res) => {
          if (!res || !res.ok) {
            toast(res?.error || 'Could not join room', 'error');
            leaveStudio();
            return;
          }

          state.currentRoom = res.room;
          state.selfPeer = res.self;
          state.polls = res.polls || [];
          res.peers.forEach((p) => state.peers.set(p.socketId, p));

          for (const h of res.encryptedChatHistory || []) {
            try {
              const pkt = JSON.parse(h.encrypted_payload);
              const plain = await OrbitCrypto.decryptJson(pkt);
              if (plain) {
                state.messages.push({
                  senderName: h.sender_name,
                  text: plain.text,
                  ts: plain.ts || Date.now(),
                  mine: h.sender_name === state.user.name,
                });
              }
            } catch {
              // ignore
            }
          }

          if (res.sharedNotes) {
            const decNotes = await OrbitCrypto.decryptJson(res.sharedNotes);
            if (decNotes) state.notesText = decNotes.text || '';
          }

          renderStudioShell(res.whiteboardHistory || []);

          for (const p of res.peers) {
            OrbitRTC.initiateOffer(p.socketId).catch(() => {});
          }
        }
      );
    });

    socket.on('connect_error', (err) => {
      toast(err.message, 'error');
      leaveStudio();
    });

    socket.on('room:peer-joined', ({ peer }) => {
      state.peers.set(peer.socketId, peer);
      toast(`${peer.name} joined the studio`);
      renderVideoGrid();
      if (state.sidebarTab === 'people') renderSidebarBody();
    });

    socket.on('room:peer-updated', ({ peer }) => {
      if (peer.socketId === socket.id) state.selfPeer = peer;
      else state.peers.set(peer.socketId, peer);
      renderVideoGrid();
      if (state.sidebarTab === 'people') renderSidebarBody();
    });

    socket.on('room:peer-left', ({ socketId, name }) => {
      state.peers.delete(socketId);
      OrbitRTC.closePeer(socketId);
      if (state.pinnedId === socketId) state.pinnedId = null;
      if (name) toast(`${name} left the room`);
      renderVideoGrid();
      if (state.sidebarTab === 'people') renderSidebarBody();
    });

    socket.on('webrtc:offer', async ({ from, offer, peer }) => {
      if (peer) state.peers.set(from, peer);
      await OrbitRTC.handleOffer(from, offer);
      renderVideoGrid();
    });

    socket.on('webrtc:answer', async ({ from, answer }) => {
      await OrbitRTC.handleAnswer(from, answer);
    });

    socket.on('webrtc:ice-candidate', async ({ from, candidate }) => {
      await OrbitRTC.handleIceCandidate(from, candidate);
    });

    socket.on('chat:message', async (packet) => {
      state.lastEncryptedPacketSample = packet.encryptedPayload;
      const plain = await OrbitCrypto.decryptJson(packet.encryptedPayload);
      if (!plain) return;
      state.messages.push({
        id: packet.id,
        senderName: packet.senderName,
        text: plain.text,
        ts: packet.ts,
        mine: packet.senderSocketId === socket.id,
      });
      if (state.sidebarTab === 'chat') renderSidebarBody();
    });

    socket.on('file:share', async (packet) => {
      state.lastEncryptedPacketSample = packet.encryptedPayload?.metaCipher || packet.encryptedPayload;
      const dec = await OrbitCrypto.decryptBytes(packet.encryptedPayload);
      if (!dec || !dec.meta) return;
      const blob = new Blob([dec.buffer], { type: dec.meta.type || 'application/octet-stream' });
      const url = URL.createObjectURL(blob);
      state.messages.push({
        id: packet.id,
        senderName: packet.senderName,
        file: {
          name: dec.meta.name,
          type: dec.meta.type,
          size: dec.meta.size,
          url,
        },
        ts: packet.ts,
        mine: packet.senderSocketId === socket.id,
      });
      toast(`Encrypted file received: ${dec.meta.name}`, 'success');
      if (state.sidebarTab === 'chat') renderSidebarBody();
    });

    socket.on('wb:stroke', (entry) => {
      OrbitWhiteboard.addRemoteEncryptedStroke(entry);
    });
    socket.on('wb:sync', ({ whiteboardHistory }) => {
      OrbitWhiteboard.loadEncryptedHistory(whiteboardHistory);
    });
    socket.on('wb:clear', ({ clearedBy }) => {
      OrbitWhiteboard.clearLocal();
      toast(`Whiteboard cleared by ${clearedBy}`);
    });
    socket.on('wb:cursor', (cursor) => {
      const layer = document.getElementById('wbCursorLayer');
      OrbitWhiteboard.updateRemoteCursor(layer, cursor);
    });

    socket.on('room:reaction', ({ socketId, emoji }) => {
      const tileId = socketId === socket.id ? 'local' : socketId;
      const tile = document.querySelector(`[data-tile-id="${tileId}"]`);
      if (!tile) return;
      const el = document.createElement('div');
      el.className = 'reaction-burst';
      el.textContent = emoji;
      tile.appendChild(el);
      setTimeout(() => el.remove(), 2000);
    });

    socket.on('poll:updated', ({ polls }) => {
      state.polls = polls;
      if (state.sidebarTab === 'polls') renderSidebarBody();
    });

    socket.on('notes:update', async ({ encryptedNotes }) => {
      const dec = await OrbitCrypto.decryptJson(encryptedNotes);
      if (!dec) return;
      state.notesText = dec.text || '';
      const area = document.getElementById('sharedNotesTextarea');
      if (area && document.activeElement !== area) {
        area.value = state.notesText;
      }
    });

    socket.on('room:lock-changed', ({ locked }) => {
      state.currentRoom.locked = locked;
      toast(locked ? 'Room locked by host' : 'Room unlocked');
      updateTopbarStatus();
    });

    socket.on('room:force-mute', ({ by }) => {
      state.audioEnabled = false;
      OrbitRTC.setAudioEnabled(false);
      socket.emit('media:state', { audioEnabled: false });
      toast(`Host (${by}) muted all microphones`);
      renderDockState();
      renderVideoGrid();
    });

    socket.on('room:removed', ({ by }) => {
      toast(`You were removed from the room by ${by}`, 'error');
      leaveStudio();
    });
  }

  function renderStudioShell(wbHistory) {
    appRoot.innerHTML = `
      <div class="studio-shell">
        <header class="studio-topbar">
          <div style="display:flex;align-items:center;gap:14px;">
            <div class="brand-row">
              <div class="brand-orb" style="width:28px;height:28px;">${ICONS.orbit}</div>
              <span>${esc(state.currentRoom.title)}</span>
            </div>
            <span class="mono small muted">${esc(state.currentRoom.code)}</span>
            <button class="e2ee-pill" id="e2eeInspectBtn" title="Click to inspect E2EE">
              ${ICONS.shield} E2EE Verified
            </button>
            <span id="recIndicator" class="rec-pill hidden">● REC</span>
            <span id="lockBadge" class="small muted ${state.currentRoom.locked ? '' : 'hidden'}">${ICONS.lock} Locked</span>
          </div>

          <div style="display:flex;align-items:center;gap:10px;">
            <span class="mono small" id="callTimerLabel" style="padding:4px 10px;border-radius:8px;background:var(--bg-elevated);border:1px solid var(--border);">00:00</span>
            <button class="btn btn-outline btn-sm" id="copyStudioInviteBtn">${ICONS.copy} Invite</button>
            <button class="icon-btn" id="studioThemeBtn" title="Toggle Theme">${ICONS.sun}</button>
          </div>
        </header>

        <div class="studio-main">
          <div class="stage-area">
            <div class="video-grid" id="videoGrid"></div>

            <div class="whiteboard-stage hidden" id="whiteboardStage">
              <div class="wb-toolbar">
                <div class="wb-tool-group">
                  ${[
                    ['pen', 'Pen'],
                    ['highlighter', 'Highlighter'],
                    ['line', 'Line'],
                    ['rect', 'Rectangle'],
                    ['circle', 'Circle'],
                    ['text', 'Text'],
                    ['eraser', 'Eraser'],
                  ]
                    .map(
                      ([id, lbl]) =>
                        `<button class="wb-btn ${id === 'pen' ? 'active' : ''}" data-wb-tool="${id}">${lbl}</button>`
                    )
                    .join('')}
                </div>
                <div class="wb-tool-group">
                  ${['#0F172A', '#6366F1', '#EF4444', '#10B981', '#F59E0B', '#06B6D4']
                    .map(
                      (c, i) =>
                        `<button class="wb-color-dot ${i === 0 ? 'active' : ''}" style="background:${c}" data-wb-color="${c}"></button>`
                    )
                    .join('')}
                  <input type="range" id="wbWidthSlider" min="1" max="12" value="3" title="Stroke Width" style="width:74px;" />
                </div>
                <div class="wb-tool-group">
                  <button class="wb-btn" id="wbUndoBtn">Undo</button>
                  <button class="wb-btn" id="wbClearBtn">Clear</button>
                  <button class="wb-btn" id="wbExportBtn">Export PNG</button>
                </div>
              </div>
              <div class="wb-canvas-wrap" id="wbCursorLayer">
                <canvas id="whiteboardCanvas"></canvas>
              </div>
            </div>
          </div>

          <aside class="collab-sidebar" id="collabSidebar">
            <div class="sidebar-tabs">
              <button class="sidebar-tab active" data-stab="chat">Chat</button>
              <button class="sidebar-tab" data-stab="people">People</button>
              <button class="sidebar-tab" data-stab="polls">Polls</button>
              <button class="sidebar-tab" data-stab="notes">Notes</button>
            </div>
            <div class="sidebar-body" id="sidebarBody"></div>
            <div class="sidebar-footer" id="sidebarFooter"></div>
          </aside>
        </div>

        <div class="studio-dock-wrap">
          <footer class="studio-dock">
            <div class="dock-group">
              <button class="dock-btn" id="dockMicBtn"></button>
              <button class="dock-btn" id="dockCamBtn"></button>
              <button class="dock-btn" id="dockScreenBtn">${ICONS.screen}<span>Share</span></button>
              <button class="dock-btn" id="dockWbBtn">${ICONS.board}<span>Board</span></button>
            </div>
            <div class="dock-divider"></div>
            <div class="dock-group">
              <button class="dock-btn" id="dockHandBtn">${ICONS.hand}<span>Hand</span></button>
              <button class="dock-btn" id="dockReactBtn">${ICONS.smile}<span>React</span></button>
              <div class="reaction-popover hidden" id="reactionPopover">
                ${['👏', '🔥', '❤️', '🎉', '👍']
                  .map((em) => `<button data-send-react="${em}">${em}</button>`)
                  .join('')}
              </div>
              <button class="dock-btn" id="dockRecordBtn"></button>
              <button class="dock-btn active" id="dockSidebarBtn">${ICONS.chat}<span>Panel</span></button>
            </div>
            <div class="dock-divider"></div>
            <div class="dock-group">
              <button class="dock-btn leave" id="dockLeaveBtn">${ICONS.phoneOff}<span>Leave</span></button>
            </div>
          </footer>
        </div>
      </div>
    `;

    clearInterval(state.callTimer);
    state.callTimer = setInterval(() => {
      state.callSeconds += 1;
      const el = document.getElementById('callTimerLabel');
      if (el) el.textContent = formatDuration(state.callSeconds);
    }, 1000);

    const wbCanvas = document.getElementById('whiteboardCanvas');
    OrbitWhiteboard.init(wbCanvas, state.socket, wbHistory);

    document.getElementById('studioThemeBtn').addEventListener('click', toggleTheme);
    document.getElementById('copyStudioInviteBtn').addEventListener('click', () => {
      navigator.clipboard?.writeText(window.location.href).catch(() => {});
      toast('Invite link copied to clipboard!', 'success');
    });
    document.getElementById('e2eeInspectBtn').addEventListener('click', () => {
      const info = OrbitCrypto.getInfo();
      openModal(`
        <h2 style="margin-top:0;">End-to-End Encryption Inspector</h2>
        <p class="muted small">All chat messages, shared files, whiteboard strokes, and notes are encrypted client-side with Web Crypto API before leaving your browser.</p>
        <div class="glass-card" style="padding:16px;margin-bottom:14px;">
          <div class="small muted">Cipher Suite</div>
          <div class="mono" style="font-weight:700;margin-bottom:10px;">${esc(info.mode)}</div>
          <div class="small muted">Room Key SHA-256 Fingerprint</div>
          <div class="mono" style="color:var(--emerald);font-weight:700;">${esc(info.fingerprint)}</div>
        </div>
        <div class="glass-card" style="padding:16px;">
          <div class="small muted" style="margin-bottom:6px;">Latest Server-Relayed Ciphertext Packet</div>
          <pre class="mono small" style="white-space:pre-wrap;word-break:break-all;margin:0;color:var(--text-secondary);">${esc(
            state.lastEncryptedPacketSample
              ? JSON.stringify(state.lastEncryptedPacketSample, null, 2)
              : 'Send a chat message, file, or whiteboard stroke to inspect live AES-256-GCM ciphertext.'
          )}</pre>
        </div>
      `);
    });

    document.querySelectorAll('[data-wb-tool]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-wb-tool]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        OrbitWhiteboard.setTool(btn.dataset.wbTool);
      });
    });
    document.querySelectorAll('[data-wb-color]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-wb-color]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        OrbitWhiteboard.setColor(btn.dataset.wbColor);
      });
    });
    document.getElementById('wbWidthSlider').addEventListener('input', (e) => {
      OrbitWhiteboard.setWidth(e.target.value);
    });
    document.getElementById('wbUndoBtn').addEventListener('click', () => OrbitWhiteboard.undo());
    document.getElementById('wbClearBtn').addEventListener('click', () => OrbitWhiteboard.clear());
    document.getElementById('wbExportBtn').addEventListener('click', () => OrbitWhiteboard.exportPng());

    document.querySelectorAll('.sidebar-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.sidebar-tab').forEach((t) => t.classList.remove('active'));
        tab.classList.add('active');
        state.sidebarTab = tab.dataset.stab;
        renderSidebarBody();
      });
    });

    document.getElementById('dockMicBtn').addEventListener('click', () => {
      state.audioEnabled = !state.audioEnabled;
      OrbitRTC.setAudioEnabled(state.audioEnabled);
      state.socket.emit('media:state', { audioEnabled: state.audioEnabled });
      renderDockState();
      renderVideoGrid();
    });

    document.getElementById('dockCamBtn').addEventListener('click', () => {
      state.videoEnabled = !state.videoEnabled;
      OrbitRTC.setVideoEnabled(state.videoEnabled);
      state.socket.emit('media:state', { videoEnabled: state.videoEnabled });
      renderDockState();
      renderVideoGrid();
    });

    document.getElementById('dockScreenBtn').addEventListener('click', async () => {
      try {
        if (OrbitRTC.isScreenSharing()) await OrbitRTC.stopScreenShare();
        else await OrbitRTC.startScreenShare();
      } catch {
        toast('Screen share cancelled or unavailable', 'error');
      }
    });

    document.getElementById('dockWbBtn').addEventListener('click', () => {
      state.whiteboardOpen = !state.whiteboardOpen;
      document.getElementById('whiteboardStage').classList.toggle('hidden', !state.whiteboardOpen);
      document.getElementById('videoGrid').style.maxHeight = state.whiteboardOpen ? '190px' : '';
      window.dispatchEvent(new Event('resize'));
      renderDockState();
    });

    document.getElementById('dockHandBtn').addEventListener('click', () => {
      state.handRaised = !state.handRaised;
      state.socket.emit('media:state', { handRaised: state.handRaised });
      renderDockState();
      renderVideoGrid();
    });

    const reactPop = document.getElementById('reactionPopover');
    document.getElementById('dockReactBtn').addEventListener('click', () => {
      reactPop.classList.toggle('hidden');
    });
    reactPop.querySelectorAll('[data-send-react]').forEach((b) => {
      b.addEventListener('click', () => {
        state.socket.emit('room:reaction', { emoji: b.dataset.sendReact });
        reactPop.classList.add('hidden');
      });
    });

    document.getElementById('dockRecordBtn').addEventListener('click', toggleRecording);

    document.getElementById('dockSidebarBtn').addEventListener('click', () => {
      state.sidebarOpen = !state.sidebarOpen;
      document.getElementById('collabSidebar').classList.toggle('hidden', !state.sidebarOpen);
      window.dispatchEvent(new Event('resize'));
      renderDockState();
    });

    document.getElementById('dockLeaveBtn').addEventListener('click', leaveStudio);

    renderDockState();
    renderVideoGrid();
    renderSidebarBody();
  }

  function updateTopbarStatus() {
    const lockEl = document.getElementById('lockBadge');
    if (lockEl) lockEl.classList.toggle('hidden', !state.currentRoom?.locked);
  }

  function renderDockState() {
    const micBtn = document.getElementById('dockMicBtn');
    const camBtn = document.getElementById('dockCamBtn');
    const scrBtn = document.getElementById('dockScreenBtn');
    const wbBtn = document.getElementById('dockWbBtn');
    const handBtn = document.getElementById('dockHandBtn');
    const recBtn = document.getElementById('dockRecordBtn');
    const sideBtn = document.getElementById('dockSidebarBtn');
    const recInd = document.getElementById('recIndicator');
    if (!micBtn) return;

    micBtn.className = `dock-btn ${state.audioEnabled ? '' : 'off'}`;
    micBtn.innerHTML = `${state.audioEnabled ? ICONS.mic : ICONS.micOff}<span>${state.audioEnabled ? 'Mute' : 'Muted'}</span>`;

    camBtn.className = `dock-btn ${state.videoEnabled ? '' : 'off'}`;
    camBtn.innerHTML = `${state.videoEnabled ? ICONS.cam : ICONS.camOff}<span>${state.videoEnabled ? 'Video' : 'Cam Off'}</span>`;

    scrBtn.className = `dock-btn ${state.screenSharing ? 'active' : ''}`;
    wbBtn.className = `dock-btn ${state.whiteboardOpen ? 'active' : ''}`;
    handBtn.className = `dock-btn ${state.handRaised ? 'active' : ''}`;
    recBtn.className = `dock-btn ${state.mediaRecorder ? 'off' : ''}`;
    recBtn.innerHTML = `${ICONS.record}<span>${state.mediaRecorder ? 'Stop' : 'Record'}</span>`;
    if (recInd) recInd.classList.toggle('hidden', !state.mediaRecorder);
    sideBtn.className = `dock-btn ${state.sidebarOpen ? 'active' : ''}`;
  }

  function renderVideoGrid() {
    const grid = document.getElementById('videoGrid');
    if (!grid) return;

    const tiles = [
      {
        id: 'local',
        name: `${state.user.name} (You)`,
        color: state.user.avatar_color,
        stream: OrbitRTC.getLocalStream(),
        audioEnabled: state.audioEnabled,
        videoEnabled: state.videoEnabled || state.screenSharing,
        screenSharing: state.screenSharing,
        handRaised: state.handRaised,
        isLocal: true,
      },
      ...Array.from(state.peers.values()).map((p) => ({
        id: p.socketId,
        name: p.name,
        color: p.avatarColor,
        stream: state.remoteStreams.get(p.socketId) || null,
        audioEnabled: p.audioEnabled,
        videoEnabled: p.videoEnabled || p.screenSharing,
        screenSharing: p.screenSharing,
        handRaised: p.handRaised,
        isLocal: false,
      })),
    ];

    function buildTileHtml(t) {
      const speaking = state.speakingIds.has(t.id);
      const mirrorClass = t.isLocal && !t.screenSharing ? 'local-mirror' : '';
      return `
        <div class="video-tile ${mirrorClass} ${speaking ? 'speaking' : ''}" data-tile-id="${esc(t.id)}">
          <video
            data-peer-video="${esc(t.id)}"
            class="${t.videoEnabled && t.stream ? 'camera-feed' : 'hidden'}"
            autoplay
            playsinline
            ${t.isLocal ? 'muted' : ''}
          ></video>
          <div class="tile-avatar-fallback ${t.videoEnabled && t.stream ? 'hidden' : ''}">
            <div class="avatar-circle" style="background:${esc(t.color || '#6366F1')}">${initials(t.name)}</div>
            <span class="small muted">${esc(t.name)}</span>
          </div>
          <div class="tile-overlay-top">
            <div style="display:flex;gap:6px;">
              ${t.handRaised ? `<span class="tile-badge" style="background:var(--amber);color:#111;">${ICONS.hand} Hand Raised</span>` : ''}
              ${t.screenSharing ? `<span class="tile-badge" style="background:var(--accent);">${ICONS.screen} Presenting</span>` : ''}
            </div>
            <button class="tile-badge" data-pin-tile="${esc(t.id)}" title="Spotlight / Pin">
              ${ICONS.pin} ${state.pinnedId === t.id ? 'Unpin' : ''}
            </button>
          </div>
          <div class="tile-overlay-bottom">
            <span class="tile-badge">
              <span class="signal-bars"><span></span><span></span><span></span></span>
              ${esc(t.name)}
            </span>
            <span class="tile-badge">${t.audioEnabled ? ICONS.mic : ICONS.micOff}</span>
          </div>
        </div>
      `;
    }

    if (state.pinnedId && tiles.some((t) => t.id === state.pinnedId) && tiles.length > 1) {
      grid.classList.add('has-spotlight');
      const mainTile = tiles.find((t) => t.id === state.pinnedId);
      const others = tiles.filter((t) => t.id !== state.pinnedId);
      grid.innerHTML = `
        ${buildTileHtml(mainTile)}
        <div class="spotlight-strip">${others.map(buildTileHtml).join('')}</div>
      `;
    } else {
      grid.classList.remove('has-spotlight');
      grid.innerHTML = tiles.map(buildTileHtml).join('');
    }

    for (const t of tiles) {
      const videoEl = grid.querySelector(`video[data-peer-video="${t.id}"]`);
      if (videoEl && t.stream && videoEl.srcObject !== t.stream) {
        videoEl.srcObject = t.stream;
      }
    }

    grid.querySelectorAll('[data-pin-tile]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tid = btn.dataset.pinTile;
        state.pinnedId = state.pinnedId === tid ? null : tid;
        renderVideoGrid();
      });
    });
  }

  function renderSidebarBody() {
    const body = document.getElementById('sidebarBody');
    const footer = document.getElementById('sidebarFooter');
    if (!body || !footer) return;

    if (state.sidebarTab === 'chat') {
      body.innerHTML =
        state.messages.length === 0
          ? `<div style="text-align:center;margin-top:32px;padding:0 12px;">
              <div style="color:var(--emerald);margin-bottom:8px;">${ICONS.shield}</div>
              <p class="muted small" style="margin:0;">Messages and files shared here are encrypted end-to-end inside your browser with <strong>AES-256-GCM</strong>.</p>
            </div>`
          : state.messages
              .map((m) => {
                if (m.file) {
                  const isImage = m.file.type && m.file.type.startsWith('image/');
                  return `
                    <div class="chat-msg ${m.mine ? 'mine' : ''}">
                      <div style="display:flex;justify-content:space-between;font-size:11.5px;margin-bottom:4px;">
                        <strong>${esc(m.senderName)}</strong>
                        <span class="muted" style="color:var(--emerald);">AES-256-GCM</span>
                      </div>
                      ${isImage ? `<img src="${m.file.url}" style="max-height:160px;border-radius:8px;margin:6px 0;" />` : ''}
                      <div class="file-card">
                        <div style="min-width:0;">
                          <div style="font-weight:600;font-size:12.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(m.file.name)}</div>
                          <div class="muted small">${Math.round((m.file.size || 0) / 1024)} KB</div>
                        </div>
                        <a href="${m.file.url}" download="${esc(m.file.name)}" class="btn btn-primary btn-sm">Download</a>
                      </div>
                    </div>`;
                }
                return `
                  <div class="chat-msg ${m.mine ? 'mine' : ''}">
                    <div style="display:flex;justify-content:space-between;font-size:11.5px;margin-bottom:3px;">
                      <strong>${esc(m.senderName)}</strong>
                      <span class="muted">${new Date(m.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                    <div>${esc(m.text)}</div>
                  </div>`;
              })
              .join('');

      body.scrollTop = body.scrollHeight;

      footer.innerHTML = `
        <div class="file-dropzone" id="fileDropZone">
          ${ICONS.upload}
          <span>Drop or click to share encrypted file (max 5MB)</span>
          <input type="file" id="e2eeFileInput" class="hidden" />
        </div>
        <form id="chatSendForm" style="display:flex;gap:8px;">
          <input class="input" type="text" id="chatTextInput" placeholder="Encrypted message..." autocomplete="off" />
          <button type="submit" class="btn btn-primary btn-sm">Send</button>
        </form>
      `;

      const fileInput = document.getElementById('e2eeFileInput');
      const dropZone = document.getElementById('fileDropZone');
      dropZone.addEventListener('click', () => fileInput.click());
      dropZone.addEventListener('dragover', (e) => e.preventDefault());
      dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        if (e.dataTransfer.files[0]) sendEncryptedFile(e.dataTransfer.files[0]);
      });
      fileInput.addEventListener('change', (e) => {
        if (e.target.files[0]) sendEncryptedFile(e.target.files[0]);
      });

      document.getElementById('chatSendForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const inp = document.getElementById('chatTextInput');
        const text = inp.value.trim();
        if (!text) return;
        inp.value = '';
        const encryptedPayload = await OrbitCrypto.encryptJson({ text, ts: Date.now() });
        state.lastEncryptedPacketSample = encryptedPayload;
        state.socket.emit('chat:message', { encryptedPayload, ts: Date.now() });
      });
    } else if (state.sidebarTab === 'people') {
      const isHost = state.selfPeer?.isHost;
      const list = [state.selfPeer, ...Array.from(state.peers.values())].filter(Boolean);
      body.innerHTML = list
        .map(
          (p) => `
        <div class="room-list-item">
          <div style="display:flex;align-items:center;gap:10px;">
            <div class="avatar-circle" style="width:36px;height:36px;font-size:13px;background:${esc(p.avatarColor || '#6366F1')}">${initials(p.name)}</div>
            <div>
              <div style="font-weight:600;font-size:13.5px;">${esc(p.name)} ${p.isHost ? '<span class="small" style="color:var(--emerald);">(Host)</span>' : ''}</div>
              <div class="small muted">${esc(p.title || 'Collaborator')} &bull; ${p.audioEnabled ? 'Mic On' : 'Muted'}</div>
            </div>
          </div>
          ${
            isHost && p.socketId !== state.socket.id
              ? `<button class="btn btn-outline btn-sm" data-kick-peer="${esc(p.socketId)}">Remove</button>`
              : ''
          }
        </div>`
        )
        .join('');

      footer.innerHTML = isHost
        ? `<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <button class="btn btn-outline btn-sm" id="hostLockBtn">${state.currentRoom.locked ? 'Unlock Room' : 'Lock Room'}</button>
            <button class="btn btn-outline btn-sm" id="hostMuteAllBtn">Mute All</button>
          </div>`
        : `<p class="small muted" style="margin:0;text-align:center;">${list.length} active participant(s)</p>`;

      body.querySelectorAll('[data-kick-peer]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.socket.emit('host:remove-peer', { targetSocketId: btn.dataset.kickPeer });
        });
      });
      document.getElementById('hostLockBtn')?.addEventListener('click', () => {
        state.socket.emit('host:toggle-lock');
      });
      document.getElementById('hostMuteAllBtn')?.addEventListener('click', () => {
        state.socket.emit('host:mute-all');
      });
    } else if (state.sidebarTab === 'polls') {
      body.innerHTML =
        state.polls.length === 0
          ? `<p class="muted small" style="text-align:center;margin-top:24px;">No active polls yet. Create one below!</p>`
          : state.polls
              .map((poll) => {
                const totalVotes = poll.options.reduce((s, o) => s + o.votes.length, 0);
                return `
                  <div class="poll-card">
                    <div style="font-weight:600;margin-bottom:4px;">${esc(poll.question)}</div>
                    <div class="small muted" style="margin-bottom:8px;">By ${esc(poll.createdBy)} &bull; ${totalVotes} votes</div>
                    ${poll.options
                      .map((opt, idx) => {
                        const pct = totalVotes ? Math.round((opt.votes.length / totalVotes) * 100) : 0;
                        const voted = opt.votes.includes(state.user.id);
                        return `
                          <button class="poll-opt-btn" data-poll-id="${esc(poll.id)}" data-opt-idx="${idx}">
                            <div class="poll-opt-bar" style="width:${pct}%"></div>
                            <div class="poll-opt-text">
                              <span>${voted ? '✓ ' : ''}${esc(opt.text)}</span>
                              <span class="mono">${pct}%</span>
                            </div>
                          </button>`;
                      })
                      .join('')}
                  </div>`;
              })
              .join('');

      body.querySelectorAll('[data-poll-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.socket.emit('poll:vote', {
            pollId: btn.dataset.pollId,
            optionIndex: Number(btn.dataset.optIdx),
          });
        });
      });

      footer.innerHTML = `
        <form id="createPollForm" style="display:flex;flex-direction:column;gap:8px;">
          <input class="input small" type="text" id="pollQuestion" placeholder="Ask the room a question..." required />
          <input class="input small" type="text" id="pollOptions" placeholder="Options comma-separated (Yes, No, Maybe)" required />
          <button type="submit" class="btn btn-primary btn-sm">Launch Live Poll</button>
        </form>
      `;

      document.getElementById('createPollForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const question = document.getElementById('pollQuestion').value.trim();
        const options = document
          .getElementById('pollOptions')
          .value.split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        if (options.length < 2) {
          toast('Provide at least 2 comma-separated options.', 'error');
          return;
        }
        state.socket.emit('poll:create', { question, options });
        e.target.reset();
      });
    } else if (state.sidebarTab === 'notes') {
      body.innerHTML = `
        <div class="small muted">Shared Encrypted Notes (auto-synced with peers)</div>
        <textarea class="input" id="sharedNotesTextarea" style="flex:1;min-height:280px;resize:none;" placeholder="Type meeting agenda, action items, or decisions...">${esc(state.notesText)}</textarea>
      `;
      footer.innerHTML = `
        <button class="btn btn-outline btn-sm btn-block" id="exportNotesBtn">Export Meeting Notes (.md)</button>
      `;

      let noteTimer = null;
      document.getElementById('sharedNotesTextarea').addEventListener('input', (e) => {
        state.notesText = e.target.value;
        clearTimeout(noteTimer);
        noteTimer = setTimeout(async () => {
          const encryptedNotes = await OrbitCrypto.encryptJson({ text: state.notesText });
          state.socket.emit('notes:update', { encryptedNotes });
        }, 260);
      });

      document.getElementById('exportNotesBtn').addEventListener('click', () => {
        const blob = new Blob([`# ${state.currentRoom.title} (${state.currentRoom.code})\n\n${state.notesText}`], {
          type: 'text/markdown',
        });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `orbit-notes-${state.currentRoom.code}.md`;
        a.click();
      });
    }
  }

  async function sendEncryptedFile(file) {
    if (file.size > 5 * 1024 * 1024) {
      toast('Max E2EE file transfer size is 5MB.', 'error');
      return;
    }
    const buf = await file.arrayBuffer();
    const encryptedPayload = await OrbitCrypto.encryptBytes(buf, {
      name: file.name,
      type: file.type,
      size: file.size,
    });
    state.lastEncryptedPacketSample = encryptedPayload.metaCipher;
    state.socket.emit('file:share', { encryptedPayload, sizeBytes: file.size, ts: Date.now() }, (ack) => {
      if (ack?.ok) toast(`Encrypted & sent ${file.name}`, 'success');
      else toast(ack?.error || 'File share failed', 'error');
    });
  }

  function toggleRecording() {
    if (state.mediaRecorder) {
      state.mediaRecorder.stop();
      return;
    }
    const stream = OrbitRTC.getLocalStream();
    if (!stream) {
      toast('No active media stream to record', 'error');
      return;
    }
    try {
      state.recordedChunks = [];
      const rec = new MediaRecorder(stream);
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) state.recordedChunks.push(e.data);
      };
      rec.onstop = () => {
        const blob = new Blob(state.recordedChunks, { type: 'video/webm' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `orbit-recording-${state.currentRoom.code}.webm`;
        a.click();
        state.mediaRecorder = null;
        renderDockState();
        toast('Meeting recording downloaded (.webm)', 'success');
      };
      rec.start();
      state.mediaRecorder = rec;
      renderDockState();
      toast('Local recording started', 'success');
    } catch {
      toast('MediaRecorder unavailable for this stream', 'error');
    }
  }

  function leaveStudio() {
    clearInterval(state.callTimer);
    if (state.mediaRecorder) {
      try {
        state.mediaRecorder.stop();
      } catch {
        // ignore
      }
    }
    OrbitWhiteboard.destroy();
    OrbitRTC.closeAllPeers();
    OrbitRTC.stopLocalMedia();
    if (state.socket) {
      state.socket.emit('room:leave');
      state.socket.disconnect();
      state.socket = null;
    }
    history.pushState({}, '', '/');
    renderLobby();
  }

  function checkInitialRoomOrLobby() {
    const match = window.location.pathname.match(/^\/room\/([^/]+)/);
    if (match && state.user) {
      enterGreenRoom(decodeURIComponent(match[1]));
    } else {
      renderLobby();
    }
  }

  (async function boot() {
    initTheme();
    try {
      const res = await api('/api/auth/me');
      state.user = res.user;
    } catch {
      state.user = null;
    }
    checkInitialRoomOrLobby();
  })();
})();
