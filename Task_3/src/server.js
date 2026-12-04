const http = require('node:http');
const path = require('node:path');
const express = require('express');
const { Server } = require('socket.io');

const { initDatabase } = require('./db/database');
const { seedIfEmpty } = require('./db/seed');
const { attachUser } = require('./middleware/auth');
const authRoutes = require('./routes/auth');
const { router: projectRoutes } = require('./routes/projects');
const taskRoutes = require('./routes/tasks');
const notificationRoutes = require('./routes/notifications');
const { attachRealtime } = require('./socket/realtime');

function createServerApp(options = {}) {
  initDatabase(options.dbPath);
  if (options.seed !== false) {
    seedIfEmpty();
  }

  const app = express();
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(attachUser);

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'strata-pm', timestamp: new Date().toISOString() });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/projects', projectRoutes);
  app.use('/api/tasks', taskRoutes);
  app.use('/api/notifications', notificationRoutes);

  const publicDir = path.resolve(__dirname, '..', 'public');
  app.use(express.static(publicDir));

  app.get(['/', '/project/:id'], (_req, res) => {
    res.sendFile(path.join(publicDir, 'index.html'));
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  const server = http.createServer(app);
  const io = new Server(server, { cors: { origin: true, credentials: true } });
  attachRealtime(io, app);

  return { app, server, io };
}

if (require.main === module) {
  const PORT = Number(process.env.PORT) || 3000;
  const { server } = createServerApp();
  server.listen(PORT, () => {
    console.log(`STRATA Project Management server running at http://localhost:${PORT}`);
  });
}

module.exports = { createServerApp };
