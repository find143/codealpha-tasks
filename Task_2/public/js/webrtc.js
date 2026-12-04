// WebRTC Mesh Media Manager (Multi-User Video/Audio, Screen Share, Virtual Camera Fallback, Active Speaker)
window.OrbitRTC = (() => {
  const ICE_CONFIG = {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
    ],
  };

  let socket = null;
  let localStream = null;
  let cameraVideoTrack = null;
  let screenStream = null;
  let isVirtualStream = false;
  let audioCtx = null;

  const peers = new Map(); // socketId -> { pc, stream, pendingCandidates, analyserTimer }
  let callbacks = {
    onRemoteStream: () => {},
    onRemoteRemoved: () => {},
    onSpeaking: () => {},
    onScreenShareState: () => {},
  };

  function createVirtualStudioStream(userName = 'Participant', color = '#6366F1') {
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 360;
    const ctx = canvas.getContext('2d');
    let phase = 0;

    function drawFrame() {
      if (!canvas.isConnected && !localStream) return;
      phase += 0.03;
      const grad = ctx.createLinearGradient(0, 0, 640, 360);
      grad.addColorStop(0, '#111625');
      grad.addColorStop(1, '#1E2438');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 640, 360);

      // Animated subtle pulse ring
      ctx.beginPath();
      ctx.arc(320, 165, 58 + Math.sin(phase) * 5, 0, Math.PI * 2);
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.globalAlpha = 0.45;
      ctx.stroke();
      ctx.globalAlpha = 1;

      ctx.beginPath();
      ctx.arc(320, 165, 48, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();

      const initials = userName
        .split(' ')
        .map((w) => w[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 32px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(initials || 'OR', 320, 167);

      ctx.fillStyle = '#9CA3AF';
      ctx.font = '500 14px sans-serif';
      ctx.fillText('Virtual Studio Feed (No Hardware Camera)', 320, 255);

      requestAnimationFrame(drawFrame);
    }

    const stream = canvas.captureStream(15);
    requestAnimationFrame(drawFrame);
    return stream;
  }

  function monitorAudioLevel(stream, id) {
    try {
      const audioTracks = stream.getAudioTracks();
      if (!audioTracks.length) return null;
      if (!audioCtx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return null;
        audioCtx = new Ctx();
      }
      const src = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      let lastSpeaking = false;

      const timer = setInterval(() => {
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) sum += data[i];
        const avg = sum / data.length;
        const speaking = avg > 16;
        if (speaking !== lastSpeaking) {
          lastSpeaking = speaking;
          callbacks.onSpeaking(id, speaking);
        }
      }, 220);

      return timer;
    } catch {
      return null;
    }
  }

  async function acquireLocalMedia({ audio = true, video = true, userName = 'User', color = '#6366F1' } = {}) {
    stopLocalMedia();
    try {
      localStream = await navigator.mediaDevices.getUserMedia({
        audio: audio ? { echoCancellation: true, noiseSuppression: true } : false,
        video: video ? { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' } : false,
      });
      isVirtualStream = false;
    } catch {
      // Try audio-only + virtual canvas video fallback
      let audioStream = null;
      try {
        audioStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      } catch {
        audioStream = null;
      }
      const virtualStream = createVirtualStudioStream(userName, color);
      const tracks = [...virtualStream.getVideoTracks()];
      if (audioStream) tracks.push(...audioStream.getAudioTracks());
      localStream = new MediaStream(tracks);
      isVirtualStream = true;
    }

    cameraVideoTrack = localStream.getVideoTracks()[0] || null;
    monitorAudioLevel(localStream, 'local');
    return { stream: localStream, isVirtual: isVirtualStream };
  }

  function stopLocalMedia() {
    if (screenStream) {
      screenStream.getTracks().forEach((t) => t.stop());
      screenStream = null;
    }
    if (localStream) {
      localStream.getTracks().forEach((t) => t.stop());
      localStream = null;
    }
    cameraVideoTrack = null;
  }

  function setAudioEnabled(enabled) {
    if (!localStream) return false;
    localStream.getAudioTracks().forEach((t) => (t.enabled = enabled));
    return enabled;
  }

  function setVideoEnabled(enabled) {
    if (!localStream) return false;
    localStream.getVideoTracks().forEach((t) => (t.enabled = enabled));
    return enabled;
  }

  function createPeerConnection(remoteSocketId) {
    if (peers.has(remoteSocketId)) return peers.get(remoteSocketId);

    const pc = new RTCPeerConnection(ICE_CONFIG);
    const entry = {
      pc,
      stream: new MediaStream(),
      pendingCandidates: [],
      analyserTimer: null,
    };
    peers.set(remoteSocketId, entry);

    // Attach local tracks (or screen track if currently sharing)
    if (localStream) {
      const activeVideoTrack =
        screenStream?.getVideoTracks()[0] || localStream.getVideoTracks()[0];
      localStream.getAudioTracks().forEach((t) => pc.addTrack(t, localStream));
      if (activeVideoTrack) {
        pc.addTrack(activeVideoTrack, screenStream || localStream);
      }
    }

    pc.onicecandidate = (event) => {
      if (event.candidate && socket) {
        socket.emit('webrtc:ice-candidate', {
          to: remoteSocketId,
          candidate: event.candidate,
        });
      }
    };

    pc.ontrack = (event) => {
      const [remoteStream] = event.streams;
      if (remoteStream) {
        entry.stream = remoteStream;
      } else {
        entry.stream.addTrack(event.track);
      }
      if (event.track.kind === 'audio' && !entry.analyserTimer) {
        entry.analyserTimer = monitorAudioLevel(entry.stream, remoteSocketId);
      }
      callbacks.onRemoteStream(remoteSocketId, entry.stream);
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
        closePeer(remoteSocketId);
      }
    };

    return entry;
  }

  async function initiateOffer(remoteSocketId) {
    const entry = createPeerConnection(remoteSocketId);
    const offer = await entry.pc.createOffer();
    await entry.pc.setLocalDescription(offer);
    socket.emit('webrtc:offer', { to: remoteSocketId, offer: entry.pc.localDescription });
  }

  async function handleOffer(fromSocketId, offer) {
    const entry = createPeerConnection(fromSocketId);
    await entry.pc.setRemoteDescription(new RTCSessionDescription(offer));
    for (const cand of entry.pendingCandidates) {
      await entry.pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
    }
    entry.pendingCandidates = [];
    const answer = await entry.pc.createAnswer();
    await entry.pc.setLocalDescription(answer);
    socket.emit('webrtc:answer', { to: fromSocketId, answer: entry.pc.localDescription });
  }

  async function handleAnswer(fromSocketId, answer) {
    const entry = peers.get(fromSocketId);
    if (!entry) return;
    await entry.pc.setRemoteDescription(new RTCSessionDescription(answer));
    for (const cand of entry.pendingCandidates) {
      await entry.pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
    }
    entry.pendingCandidates = [];
  }

  async function handleIceCandidate(fromSocketId, candidate) {
    const entry = peers.get(fromSocketId);
    if (!entry) return;
    if (entry.pc.remoteDescription && entry.pc.remoteDescription.type) {
      await entry.pc.addIceCandidate(new RTCIceCandidate(candidate)).catch(() => {});
    } else {
      entry.pendingCandidates.push(candidate);
    }
  }

  function closePeer(remoteSocketId) {
    const entry = peers.get(remoteSocketId);
    if (!entry) return;
    if (entry.analyserTimer) clearInterval(entry.analyserTimer);
    try {
      entry.pc.close();
    } catch {
      // ignore
    }
    peers.delete(remoteSocketId);
    callbacks.onRemoteRemoved(remoteSocketId);
  }

  function closeAllPeers() {
    for (const id of Array.from(peers.keys())) {
      closePeer(id);
    }
  }

  async function replaceVideoTrackAcrossPeers(newTrack) {
    for (const entry of peers.values()) {
      const sender = entry.pc.getSenders().find((s) => s.track && s.track.kind === 'video');
      if (sender && newTrack) {
        await sender.replaceTrack(newTrack);
      }
    }
  }

  async function startScreenShare() {
    screenStream = await navigator.mediaDevices.getDisplayMedia({
      video: { cursor: 'always' },
      audio: false,
    });
    const screenTrack = screenStream.getVideoTracks()[0];
    await replaceVideoTrackAcrossPeers(screenTrack);
    screenTrack.onended = () => {
      stopScreenShare();
    };
    callbacks.onScreenShareState(true, screenStream);
    return screenStream;
  }

  async function stopScreenShare() {
    if (!screenStream) return;
    screenStream.getTracks().forEach((t) => t.stop());
    screenStream = null;
    if (cameraVideoTrack) {
      await replaceVideoTrackAcrossPeers(cameraVideoTrack);
    }
    callbacks.onScreenShareState(false, localStream);
  }

  function bindSocket(sock, cbs) {
    socket = sock;
    callbacks = { ...callbacks, ...cbs };
  }

  return {
    acquireLocalMedia,
    stopLocalMedia,
    setAudioEnabled,
    setVideoEnabled,
    bindSocket,
    initiateOffer,
    handleOffer,
    handleAnswer,
    handleIceCandidate,
    closePeer,
    closeAllPeers,
    startScreenShare,
    stopScreenShare,
    getLocalStream: () => screenStream || localStream,
    getCameraStream: () => localStream,
    isScreenSharing: () => Boolean(screenStream),
    isVirtual: () => isVirtualStream,
  };
})();
