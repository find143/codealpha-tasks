const { getDb } = require('../db/database');
const { verifyToken, parseCookies } = require('../utils/crypto');

function extractTokenFromHeaders(headers) {
  const authHeader = headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  const cookies = parseCookies(headers.cookie);
  return cookies.orbit_token || null;
}

function getUserFromToken(token) {
  if (!token) return null;
  const decoded = verifyToken(token);
  if (!decoded || !decoded.id) return null;
  const db = getDb();
  return (
    db
      .prepare('SELECT id, name, email, avatar_color, title, created_at FROM users WHERE id = ?')
      .get(decoded.id) || null
  );
}

function attachUser(req, _res, next) {
  const token = extractTokenFromHeaders(req.headers);
  req.user = getUserFromToken(token);
  next();
}

function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }
  next();
}

module.exports = {
  extractTokenFromHeaders,
  getUserFromToken,
  attachUser,
  requireAuth,
};
