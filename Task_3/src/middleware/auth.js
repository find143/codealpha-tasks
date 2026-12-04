const { getDb } = require('../db/database');
const { verifyToken, parseCookies } = require('../utils/auth');

function extractToken(headers) {
  const authHeader = headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  const cookies = parseCookies(headers.cookie);
  return cookies.strata_token || null;
}

function getUserFromToken(token) {
  if (!token) return null;
  const decoded = verifyToken(token);
  if (!decoded || !decoded.id) return null;
  const db = getDb();
  return (
    db
      .prepare('SELECT id, name, email, avatar_color, job_title, created_at FROM users WHERE id = ?')
      .get(decoded.id) || null
  );
}

function attachUser(req, _res, next) {
  req.user = getUserFromToken(extractToken(req.headers));
  next();
}

function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }
  next();
}

module.exports = { extractToken, getUserFromToken, attachUser, requireAuth };
