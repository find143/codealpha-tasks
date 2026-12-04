# ORBIT — Real-Time Video Conferencing & Collaboration Platform

A full-stack real-time video conferencing and collaboration studio built with **WebRTC**, **Socket.IO**, **Express.js**, **SQLite (`node:sqlite`)**, and **Web Crypto API (AES-256-GCM)** end-to-end encryption.

---

## Core & Bonus Features

- **Multi-User Video Calling (WebRTC Mesh):**
  - Adaptive gallery layout + Spotlight pinning
  - Active speaker audio-level detection via Web Audio API `AnalyserNode`
  - Pre-join **Green Room** with live camera/mic check and automatic **Virtual Studio Canvas Feed** fallback when no physical webcam is attached
- **Screen Sharing:**
  - 1-click `getDisplayMedia` sharing that replaces active video tracks across all peers seamlessly and auto-restores camera on stop
- **End-to-End Data Encryption (Web Crypto API + DTLS-SRTP):**
  - Media streams encrypted via WebRTC DTLS-SRTP
  - Chat messages, shared files, whiteboard strokes, and shared notes encrypted client-side with **AES-256-GCM** using either a private 256-bit key in the URL `#key=` fragment or room-derived PBKDF2 keys
  - Built-in **E2EE Inspector** modal displaying the SHA-256 key fingerprint and live server-relayed ciphertext
- **Encrypted File Sharing:**
  - Drag-and-drop or file picker up to 5 MB; files are encrypted client-side before Socket.IO relay and decrypted in-browser with inline image previews and download links
- **Real-Time Collaborative Whiteboard:**
  - Pen, Highlighter, Line, Rectangle, Circle, Text, Eraser, color palette, stroke width slider, Undo, Clear, remote live cursors, and **Export PNG**
- **User Authentication & Host Controls:**
  - Salted `crypto.scryptSync` password hashing, HMAC-SHA256 signed HTTP-only JWT cookies, and Socket.IO handshake authentication
  - Host controls to **Lock/Unlock Room**, **Mute All**, and **Remove Participant**
- **Collaboration Extras:**
  - Live floating emoji reactions (`👏 🔥 ❤️ 🎉 👍`), Raise Hand queue, Real-Time Polls with live tally bars, E2EE Shared Meeting Notes (`.md` export), and **Local Meeting Recording** (`.webm` via `MediaRecorder`)

---

## Tech Stack

- **Frontend:** HTML5, CSS3 (Dark/Light studio theme), Vanilla JS, WebRTC, Web Crypto API
- **Realtime Signaling & Sync:** Socket.IO (`^4.8.1`)
- **Backend & Database:** Node.js (`v24+`), Express.js (`^5.1.0`), `node:sqlite` (`DatabaseSync`)
- **Tests:** Node built-in test runner (`node --test`) + `socket.io-client`

---

## Quick Start

```bash
npm install
npm start
# Open http://localhost:3000
```

### Run Integration Tests
```bash
npm test
```

### Demo Accounts (Seeded Automatically)
| User | Email | Password |
| :--- | :--- | :--- |
| **Alex Rivera** | `alex@orbit.meet` | `Demo123!` |
| **Priya Sharma** | `priya@orbit.meet` | `Demo123!` |

*(Open two browser tabs, sign in as Alex in Tab 1 and Priya in Tab 2, and join `ORBIT-STUDIO` or create a new room to test multi-user WebRTC, whiteboard, encrypted chat, file sharing, and live polls.)*
