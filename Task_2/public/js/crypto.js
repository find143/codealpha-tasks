// Client-Side End-to-End Encryption (Web Crypto API: AES-256-GCM + SHA-256 Fingerprint)
window.OrbitCrypto = (() => {
  let activeKey = null;
  let activeFingerprint = 'Initializing...';
  let activeMode = 'AES-256-GCM';

  function toBase64(buffer) {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
    }
    return btoa(binary);
  }

  function fromBase64(b64) {
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
  }

  function toBase64Url(buffer) {
    return toBase64(buffer).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function fromBase64Url(str) {
    let b64 = str.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    return fromBase64(b64);
  }

  async function computeFingerprint(rawBuffer) {
    const digest = await crypto.subtle.digest('SHA-256', rawBuffer);
    const hex = Array.from(new Uint8Array(digest).slice(0, 8))
      .map((b) => b.toString(16).padStart(2, '0').toUpperCase())
      .join(':');
    return hex;
  }

  async function generateKeyFragment() {
    const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, [
      'encrypt',
      'decrypt',
    ]);
    const raw = await crypto.subtle.exportKey('raw', key);
    return toBase64Url(raw);
  }

  async function initRoomKey(roomCode, hashFragmentKey = '') {
    let rawBuffer;
    if (hashFragmentKey) {
      rawBuffer = fromBase64Url(hashFragmentKey);
      activeKey = await crypto.subtle.importKey('raw', rawBuffer, { name: 'AES-GCM' }, true, [
        'encrypt',
        'decrypt',
      ]);
      activeMode = 'AES-256-GCM (Private URL Fragment Key)';
    } else {
      // Deterministic PBKDF2 room key when joining directly by code from lobby
      const enc = new TextEncoder();
      const baseKey = await crypto.subtle.importKey(
        'raw',
        enc.encode(`ORBIT-E2EE-${roomCode}`),
        'PBKDF2',
        false,
        ['deriveBits', 'deriveKey']
      );
      activeKey = await crypto.subtle.deriveKey(
        {
          name: 'PBKDF2',
          salt: enc.encode('orbit-room-e2ee-v1'),
          iterations: 50000,
          hash: 'SHA-256',
        },
        baseKey,
        { name: 'AES-GCM', length: 256 },
        true,
        ['encrypt', 'decrypt']
      );
      rawBuffer = await crypto.subtle.exportKey('raw', activeKey);
      activeMode = 'AES-256-GCM (Room Key)';
    }
    activeFingerprint = await computeFingerprint(rawBuffer);
    return { fingerprint: activeFingerprint, mode: activeMode };
  }

  async function encryptJson(obj) {
    if (!activeKey) throw new Error('E2EE key not initialized');
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const encoded = new TextEncoder().encode(JSON.stringify(obj));
    const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, activeKey, encoded);
    return {
      v: 1,
      alg: 'AES-256-GCM',
      iv: toBase64(iv),
      ct: toBase64(ciphertext),
    };
  }

  async function decryptJson(packet) {
    if (!activeKey || !packet || !packet.iv || !packet.ct) return null;
    try {
      const iv = new Uint8Array(fromBase64(packet.iv));
      const ct = fromBase64(packet.ct);
      const plainBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, activeKey, ct);
      return JSON.parse(new TextDecoder().decode(plainBuf));
    } catch {
      return null;
    }
  }

  async function encryptBytes(arrayBuffer, meta = {}) {
    if (!activeKey) throw new Error('E2EE key not initialized');
    const metaCipher = await encryptJson(meta);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, activeKey, arrayBuffer);
    return {
      v: 1,
      alg: 'AES-256-GCM',
      metaCipher,
      iv: toBase64(iv),
      ct: toBase64(ciphertext),
    };
  }

  async function decryptBytes(packet) {
    if (!activeKey || !packet) return null;
    try {
      const meta = await decryptJson(packet.metaCipher);
      const iv = new Uint8Array(fromBase64(packet.iv));
      const ct = fromBase64(packet.ct);
      const plainBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, activeKey, ct);
      return { meta, buffer: plainBuf };
    } catch {
      return null;
    }
  }

  return {
    initRoomKey,
    generateKeyFragment,
    encryptJson,
    decryptJson,
    encryptBytes,
    decryptBytes,
    getInfo: () => ({ fingerprint: activeFingerprint, mode: activeMode }),
  };
})();
