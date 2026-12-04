const { initDatabase, getDb } = require('../db/database');
const { hashPassword } = require('../utils/auth');

function seedIfEmpty() {
  const db = getDb();
  const count = db.prepare('SELECT COUNT(*) as c FROM users').get().c;
  if (count > 0) return;

  const insUser = db.prepare(
    'INSERT INTO users (name, email, password_hash, avatar_color, job_title) VALUES (?, ?, ?, ?, ?)'
  );
  const elenaId = Number(
    insUser.run('Elena Rostova', 'elena@strata.app', hashPassword('Demo123!'), '#6366F1', 'Lead Product Designer').lastInsertRowid
  );
  const marcusId = Number(
    insUser.run('Marcus Vance', 'marcus@strata.app', hashPassword('Demo123!'), '#10B981', 'Staff Backend Engineer').lastInsertRowid
  );
  const aishaId = Number(
    insUser.run('Aisha Patel', 'aisha@strata.app', hashPassword('Demo123!'), '#F59E0B', 'Engineering Manager').lastInsertRowid
  );

  // Project 1: Strata v2.0 Launch
  const p1Id = Number(
    db
      .prepare(
        'INSERT INTO projects (name, key_prefix, description, accent_color, owner_id, next_seq) VALUES (?, ?, ?, ?, ?, ?)'
      )
      .run(
        'Strata v2.0 Launch',
        'STR',
        'Core workspace launch: real-time Kanban boards, WebSocket notifications, design tokens, and security audit.',
        '#6366F1',
        elenaId,
        107
      ).lastInsertRowid
  );

  const insMem = db.prepare('INSERT INTO project_members (project_id, user_id, role) VALUES (?, ?, ?)');
  insMem.run(p1Id, elenaId, 'owner');
  insMem.run(p1Id, marcusId, 'member');
  insMem.run(p1Id, aishaId, 'member');

  const insCol = db.prepare(
    'INSERT INTO columns (project_id, name, color, position, wip_limit) VALUES (?, ?, ?, ?, ?)'
  );
  const colBacklog = Number(insCol.run(p1Id, 'Backlog', '#64748B', 0, null).lastInsertRowid);
  const colProgress = Number(insCol.run(p1Id, 'In Progress', '#6366F1', 1, 4).lastInsertRowid);
  const colReview = Number(insCol.run(p1Id, 'In Review', '#F59E0B', 2, 3).lastInsertRowid);
  const colDone = Number(insCol.run(p1Id, 'Done', '#10B981', 3, null).lastInsertRowid);

  const insTask = db.prepare(
    `INSERT INTO tasks (project_id, column_id, task_key, title, description, priority, labels, assignee_id, reporter_id, due_date, estimate_points, position)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  const t1 = Number(
    insTask.run(
      p1Id,
      colProgress,
      'STR-101',
      'Design glassmorphic Kanban board & card tokens',
      'Craft light/dark design tokens, smooth drag-and-drop ghost states, and priority chips for all board views.',
      'High',
      JSON.stringify(['Design', 'UX']),
      elenaId,
      aishaId,
      '2026-12-10',
      5,
      0
    ).lastInsertRowid
  );

  const t2 = Number(
    insTask.run(
      p1Id,
      colProgress,
      'STR-102',
      'Implement Socket.IO real-time board & notification bus',
      'Broadcast card moves, comment threads, @mentions, and live member presence across project rooms.',
      'Urgent',
      JSON.stringify(['API', 'Realtime']),
      marcusId,
      aishaId,
      '2026-12-08',
      8,
      1
    ).lastInsertRowid
  );

  const t3 = Number(
    insTask.run(
      p1Id,
      colReview,
      'STR-103',
      'Role-based project invites & JWT cookie session guard',
      'Verify project membership checks on every task, subtask, and comment endpoint.',
      'High',
      JSON.stringify(['Security', 'API']),
      marcusId,
      elenaId,
      '2026-12-07',
      3,
      0
    ).lastInsertRowid
  );

  insTask.run(
    p1Id,
    colBacklog,
    'STR-104',
    'Build workload analytics & velocity breakdown charts',
    'Display per-column distribution, overdue alerts, and story point load per teammate.',
    'Medium',
    JSON.stringify(['Feature', 'UX']),
    aishaId,
    elenaId,
    '2026-12-14',
    5,
    0
  );

  insTask.run(
    p1Id,
    colBacklog,
    'STR-105',
    'Keyboard shortcuts & command search filter bar',
    'Support / to focus task search, Esc to close modals, and quick Assigned-to-Me filter pills.',
    'Low',
    JSON.stringify(['Feature']),
    elenaId,
    marcusId,
    '2026-12-18',
    2,
    1
  );

  insTask.run(
    p1Id,
    colDone,
    'STR-106',
    'Initialize SQLite schema with WAL mode & foreign keys',
    'Normalized schema for users, group projects, columns, tasks, subtasks, comments, and notifications.',
    'High',
    JSON.stringify(['API', 'Database']),
    marcusId,
    aishaId,
    '2026-12-03',
    3,
    0
  );

  // Subtasks
  const insSub = db.prepare('INSERT INTO subtasks (task_id, title, completed, position) VALUES (?, ?, ?, ?)');
  insSub.run(t1, 'Define dark & light CSS surface variables', 1, 0);
  insSub.run(t1, 'Add drag-and-drop dropzone highlight animation', 1, 1);
  insSub.run(t1, 'Polish task detail modal split layout', 0, 2);
  insSub.run(t2, 'Wire room join & presence indicator', 1, 0);
  insSub.run(t2, 'Emit live @mention notifications', 0, 1);
  insSub.run(t3, 'Add scrypt password hashing', 1, 0);
  insSub.run(t3, 'Write integration tests for unauthorized access', 1, 1);

  // Comments
  const insComment = db.prepare('INSERT INTO comments (task_id, user_id, body) VALUES (?, ?, ?)');
  insComment.run(t1, aishaId, 'Love the subtle priority color strips on the cards—ready for QA once the modal subtasks land!');
  insComment.run(t1, elenaId, 'Thanks @Aisha! Finishing the subtask progress bar today.');
  insComment.run(t2, marcusId, 'Socket.IO rooms are broadcasting card drags in under 15ms locally.');

  // Activity Log
  const insAct = db.prepare(
    'INSERT INTO activities (project_id, actor_id, action, entity_key, details) VALUES (?, ?, ?, ?, ?)'
  );
  insAct.run(p1Id, marcusId, 'completed', 'STR-106', 'moved to Done');
  insAct.run(p1Id, elenaId, 'updated', 'STR-101', 'added 3 subtasks');
  insAct.run(p1Id, marcusId, 'commented', 'STR-102', 'posted a status update');

  // Notifications
  const insNotif = db.prepare(
    'INSERT INTO notifications (user_id, actor_id, project_id, task_id, type, message, is_read) VALUES (?, ?, ?, ?, ?, ?, 0)'
  );
  insNotif.run(elenaId, aishaId, p1Id, t1, 'commented', 'Aisha Patel commented on STR-101: "Love the subtle priority color strips..."');
  insNotif.run(marcusId, aishaId, p1Id, t2, 'assigned', 'Aisha Patel assigned you to STR-102: Implement Socket.IO real-time bus');

  // Project 2: Mobile Companion App
  const p2Id = Number(
    db
      .prepare(
        'INSERT INTO projects (name, key_prefix, description, accent_color, owner_id, next_seq) VALUES (?, ?, ?, ?, ?, ?)'
      )
      .run(
        'Mobile Companion App',
        'MOB',
        'iOS & Android push notifications, offline task cache, and quick comment replies.',
        '#10B981',
        aishaId,
        203
      ).lastInsertRowid
  );
  insMem.run(p2Id, aishaId, 'owner');
  insMem.run(p2Id, elenaId, 'member');
  insMem.run(p2Id, marcusId, 'member');

  const mCol1 = Number(insCol.run(p2Id, 'To Do', '#64748B', 0, null).lastInsertRowid);
  const mCol2 = Number(insCol.run(p2Id, 'Building', '#10B981', 1, 3).lastInsertRowid);
  insCol.run(p2Id, 'Shipped', '#06B6D4', 2, null);

  insTask.run(
    p2Id,
    mCol1,
    'MOB-201',
    'Push notification deep-linking to task threads',
    'Tapping a mention alert opens the exact task detail sheet.',
    'High',
    JSON.stringify(['Feature', 'Mobile']),
    marcusId,
    aishaId,
    '2026-12-15',
    5,
    0
  );
  insTask.run(
    p2Id,
    mCol2,
    'MOB-202',
    'Swipe gestures for quick column transitions',
    'Allow mobile users to swipe right to advance task status.',
    'Medium',
    JSON.stringify(['UX', 'Mobile']),
    elenaId,
    aishaId,
    '2026-12-12',
    3,
    0
  );
}

if (require.main === module) {
  initDatabase();
  seedIfEmpty();
  console.log('STRATA database seeded successfully.');
}

module.exports = { seedIfEmpty };
