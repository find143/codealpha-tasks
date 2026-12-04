const http = require('node:http');
const path = require('node:path');
const express = require('express');
const { Server } = require('socket.io');

const { initDatabase } = require('./db/database');
const { seedIfEmpty } = require('./db/seed');
const { attachUser } = require('./middleware/auth');
const authRoutes = require('./routes/auth');
const roomRoutes = require('./routes/rooms');
const { attachSignaling } = require('./socket/signaling');

function createServerApp(options = {}) {
  initDatabase(options.dbPath);
  if (options.seed !== false) {
    seedIfEmpty();
  }

  const app = express();
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(attachUser);

  // Basic security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'orbit-rtc', timestamp: new Date().toISOString() });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/rooms', roomRoutes);

  const publicDir = path.resolve(__dirname, '..', 'public');
  app.use(express.static(publicDir));

  app.get(['/', '/room/:code'], (_req, res) => {
    res.sendFile(path.join(publicDir, 'index.html'));
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  const server = http.createServer(app);
  const io = new Server(server, {
    maxHttpBufferSize: 8 * 1024 * 1024, // 8MB for E2EE encrypted file relays
    cors: { origin: true, credentials: true },
  });

  const { getRoomLiveStats } = attachSignaling(io);
  app.locals.getRoomLiveStats = getRoomLiveStats;

  return { app, server, io };
}

if (require.main === module) {
  const PORT = Number(process.env.PORT) || 3000;
  const { server } = createServerApp();
  server.listen(PORT, () => {
    console.log(`ORBIT Real-Time Communication server running at http://localhost:${PORT}`);
  });
}

module.exports = { createServerApp };
