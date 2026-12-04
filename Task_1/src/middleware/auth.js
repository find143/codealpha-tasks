const { getDb } = require('../db/database');
const { verifyToken, parseCookies } = require('../utils/auth');

function extractToken(req) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  const cookies = parseCookies(req.headers.cookie);
  return cookies.velora_token || null;
}

function attachUser(req, _res, next) {
  const token = extractToken(req);
  if (!token) {
    req.user = null;
    return next();
  }

  const decoded = verifyToken(token);
  if (!decoded || !decoded.id) {
    req.user = null;
    return next();
  }

  const db = getDb();
  const user = db
    .prepare('SELECT id, name, email, role, phone, created_at FROM users WHERE id = ?')
    .get(decoded.id);

  req.user = user || null;
  next();
}

function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin privileges required.' });
  }
  next();
}

module.exports = {
  attachUser,
  requireAuth,
  requireAdmin,
};
