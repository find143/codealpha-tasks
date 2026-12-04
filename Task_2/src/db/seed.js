const { initDatabase, getDb } = require('./database');
const { hashPassword } = require('../utils/crypto');

function seedIfEmpty() {
  const db = getDb();
  const count = db.prepare('SELECT COUNT(*) as c FROM users').get().c;
  if (count > 0) return;

  const insertUser = db.prepare(
    'INSERT INTO users (name, email, password_hash, avatar_color, title) VALUES (?, ?, ?, ?, ?)'
  );

  const u1 = insertUser.run('Alex Rivera', 'alex@orbit.meet', hashPassword('Demo123!'), '#6366F1', 'Product Architect');
  insertUser.run('Priya Sharma', 'priya@orbit.meet', hashPassword('Demo123!'), '#EC4899', 'Staff Engineer');

  db.prepare(
    'INSERT INTO rooms (code, title, host_id, is_locked, e2ee_enabled) VALUES (?, ?, ?, 0, 1)'
  ).run('ORBIT-STUDIO', 'Architecture & Design Sync', Number(u1.lastInsertRowid));
}

if (require.main === module) {
  initDatabase();
  seedIfEmpty();
  console.log('ORBIT database seeded successfully.');
}

module.exports = { seedIfEmpty };
