// E2EE Collaborative HTML5 Canvas Whiteboard
window.OrbitWhiteboard = (() => {
  let canvas = null;
  let ctx = null;
  let socket = null;
  let tool = 'pen';
  let color = '#1E293B';
  let lineWidth = 3;
  let isDrawing = false;
  let currentPoints = [];
  let shapeStart = null;
  let strokes = []; // { id, tool, color, width, points, start, end, text }
  const remoteCursors = new Map();

  function init(canvasEl, socketInstance, initialHistory = []) {
    canvas = canvasEl;
    ctx = canvas.getContext('2d');
    socket = socketInstance;
    strokes = [];

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    canvas.onpointerdown = onPointerDown;
    canvas.onpointermove = onPointerMove;
    canvas.onpointerup = onPointerUp;
    canvas.onpointerleave = onPointerUp;

    loadEncryptedHistory(initialHistory);
  }

  function destroy() {
    window.removeEventListener('resize', resizeCanvas);
    if (canvas) {
      canvas.onpointerdown = null;
      canvas.onpointermove = null;
      canvas.onpointerup = null;
      canvas.onpointerleave = null;
    }
  }

  function resizeCanvas() {
    if (!canvas || !canvas.parentElement) return;
    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    redraw();
  }

  function normPos(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
    };
  }

  function drawStroke(s) {
    if (!ctx || !canvas) return;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (s.tool === 'eraser') {
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = (s.width || 3) * 5;
    } else if (s.tool === 'highlighter') {
      ctx.strokeStyle = s.color;
      ctx.globalAlpha = 0.28;
      ctx.lineWidth = (s.width || 3) * 4;
    } else {
      ctx.strokeStyle = s.color;
      ctx.fillStyle = s.color;
      ctx.lineWidth = s.width || 3;
    }

    if (s.tool === 'pen' || s.tool === 'highlighter' || s.tool === 'eraser') {
      const pts = s.points || [];
      if (pts.length === 1) {
        ctx.beginPath();
        ctx.arc(pts[0].x * w, pts[0].y * h, ctx.lineWidth / 2, 0, Math.PI * 2);
        ctx.fillStyle = s.tool === 'eraser' ? '#FFFFFF' : s.color;
        ctx.fill();
      } else if (pts.length > 1) {
        ctx.beginPath();
        ctx.moveTo(pts[0].x * w, pts[0].y * h);
        for (let i = 1; i < pts.length; i++) {
          ctx.lineTo(pts[i].x * w, pts[i].y * h);
        }
        ctx.stroke();
      }
    } else if (s.tool === 'line' && s.start && s.end) {
      ctx.beginPath();
      ctx.moveTo(s.start.x * w, s.start.y * h);
      ctx.lineTo(s.end.x * w, s.end.y * h);
      ctx.stroke();
    } else if (s.tool === 'rect' && s.start && s.end) {
      ctx.strokeRect(
        s.start.x * w,
        s.start.y * h,
        (s.end.x - s.start.x) * w,
        (s.end.y - s.start.y) * h
      );
    } else if (s.tool === 'circle' && s.start && s.end) {
      const dx = (s.end.x - s.start.x) * w;
      const dy = (s.end.y - s.start.y) * h;
      const radius = Math.sqrt(dx * dx + dy * dy);
      ctx.beginPath();
      ctx.arc(s.start.x * w, s.start.y * h, radius, 0, Math.PI * 2);
      ctx.stroke();
    } else if (s.tool === 'text' && s.start && s.text) {
      ctx.font = `600 ${Math.max(14, (s.width || 3) * 4)}px Plus Jakarta Sans, sans-serif`;
      ctx.fillText(s.text, s.start.x * w, s.start.y * h);
    }

    ctx.restore();
  }

  function redraw(previewStroke = null) {
    if (!ctx || !canvas) return;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.clientWidth, canvas.clientHeight);
    for (const s of strokes) drawStroke(s);
    if (previewStroke) drawStroke(previewStroke);
  }

  async function emitStroke(strokeObj) {
    strokes.push(strokeObj);
    redraw();
    if (!socket) return;
    const encryptedStroke = await OrbitCrypto.encryptJson(strokeObj);
    socket.emit('wb:stroke', { strokeId: strokeObj.id, encryptedStroke });
  }

  function onPointerDown(e) {
    const pos = normPos(e);
    if (tool === 'text') {
      const text = prompt('Enter text to place on whiteboard:');
      if (text && text.trim()) {
        emitStroke({
          id: `st-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          tool: 'text',
          color,
          width: lineWidth,
          start: pos,
          text: text.trim().slice(0, 120),
        });
      }
      return;
    }

    isDrawing = true;
    canvas.setPointerCapture?.(e.pointerId);
    if (tool === 'pen' || tool === 'highlighter' || tool === 'eraser') {
      currentPoints = [pos];
    } else {
      shapeStart = pos;
    }
  }

  function onPointerMove(e) {
    const pos = normPos(e);
    socket?.emit('wb:cursor', pos);
    if (!isDrawing) return;

    if (tool === 'pen' || tool === 'highlighter' || tool === 'eraser') {
      currentPoints.push(pos);
      redraw({ tool, color, width: lineWidth, points: currentPoints });
    } else if (shapeStart) {
      redraw({ tool, color, width: lineWidth, start: shapeStart, end: pos });
    }
  }

  function onPointerUp(e) {
    if (!isDrawing) return;
    isDrawing = false;
    const pos = normPos(e);
    const id = `st-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    if (tool === 'pen' || tool === 'highlighter' || tool === 'eraser') {
      if (currentPoints.length > 0) {
        emitStroke({ id, tool, color, width: lineWidth, points: currentPoints });
      }
      currentPoints = [];
    } else if (shapeStart) {
      emitStroke({ id, tool, color, width: lineWidth, start: shapeStart, end: pos });
      shapeStart = null;
    }
  }

  async function addRemoteEncryptedStroke(entry) {
    const stroke = await OrbitCrypto.decryptJson(entry.encryptedStroke);
    if (!stroke) return;
    strokes.push(stroke);
    redraw();
  }

  async function loadEncryptedHistory(history = []) {
    const decrypted = [];
    for (const item of history) {
      const s = await OrbitCrypto.decryptJson(item.encryptedStroke);
      if (s) decrypted.push(s);
    }
    strokes = decrypted;
    redraw();
  }

  function clearLocal() {
    strokes = [];
    redraw();
  }

  function updateRemoteCursor(layerEl, { socketId, name, color: c, x, y }) {
    if (!layerEl) return;
    let cursorEl = remoteCursors.get(socketId);
    if (!cursorEl) {
      cursorEl = document.createElement('div');
      cursorEl.className = 'wb-remote-cursor';
      layerEl.appendChild(cursorEl);
      remoteCursors.set(socketId, cursorEl);
    }
    cursorEl.style.background = c || '#6366F1';
    cursorEl.textContent = name;
    cursorEl.style.left = `${x * 100}%`;
    cursorEl.style.top = `${y * 100}%`;
    clearTimeout(cursorEl._fadeTimer);
    cursorEl.style.opacity = '1';
    cursorEl._fadeTimer = setTimeout(() => {
      cursorEl.style.opacity = '0';
    }, 2500);
  }

  function exportPng() {
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `orbit-whiteboard-${Date.now()}.png`;
    a.click();
  }

  return {
    init,
    destroy,
    setTool: (t) => (tool = t),
    setColor: (c) => (color = c),
    setWidth: (w) => (lineWidth = Number(w) || 3),
    undo: () => socket?.emit('wb:undo', {}),
    clear: () => {
      clearLocal();
      socket?.emit('wb:clear');
    },
    addRemoteEncryptedStroke,
    loadEncryptedHistory,
    clearLocal,
    updateRemoteCursor,
    exportPng,
  };
})();
