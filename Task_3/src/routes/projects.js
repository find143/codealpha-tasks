const express = require('express');
const { getDb } = require('../db/database');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

function ensureMember(db, projectId, userId) {
  return db
    .prepare('SELECT * FROM project_members WHERE project_id = ? AND user_id = ?')
    .get(projectId, userId);
}

function hydrateProjectBoard(db, projectId) {
  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(projectId);
  if (!project) return null;

  const members = db
    .prepare(
      `SELECT u.id, u.name, u.email, u.avatar_color, u.job_title, pm.role
       FROM project_members pm
       JOIN users u ON u.id = pm.user_id
       WHERE pm.project_id = ?
       ORDER BY pm.role DESC, u.name ASC`
    )
    .all(projectId);

  const columns = db
    .prepare('SELECT * FROM columns WHERE project_id = ? ORDER BY position ASC, id ASC')
    .all(projectId);

  const taskRows = db
    .prepare(
      `SELECT t.*,
         a.name as assignee_name, a.avatar_color as assignee_color, a.job_title as assignee_title,
         r.name as reporter_name
       FROM tasks t
       LEFT JOIN users a ON a.id = t.assignee_id
       LEFT JOIN users r ON r.id = t.reporter_id
       WHERE t.project_id = ?
       ORDER BY t.position ASC, t.id ASC`
    )
    .all(projectId);

  const subtaskCounts = db
    .prepare(
      `SELECT s.task_id, COUNT(*) as total, SUM(s.completed) as done
       FROM subtasks s
       JOIN tasks t ON t.id = s.task_id
       WHERE t.project_id = ?
       GROUP BY s.task_id`
    )
    .all(projectId);

  const commentCounts = db
    .prepare(
      `SELECT c.task_id, COUNT(*) as cnt
       FROM comments c
       JOIN tasks t ON t.id = c.task_id
       WHERE t.project_id = ?
       GROUP BY c.task_id`
    )
    .all(projectId);

  const subMap = new Map(subtaskCounts.map((s) => [s.task_id, s]));
  const comMap = new Map(commentCounts.map((c) => [c.task_id, c.cnt]));

  const tasks = taskRows.map((t) => {
    let labels = [];
    try {
      labels = JSON.parse(t.labels || '[]');
    } catch {
      labels = [];
    }
    const sub = subMap.get(t.id) || { total: 0, done: 0 };
    return {
      ...t,
      labels,
      subtask_total: sub.total,
      subtask_done: sub.done || 0,
      comment_count: comMap.get(t.id) || 0,
    };
  });

  const activities = db
    .prepare(
      `SELECT act.*, u.name as actor_name, u.avatar_color as actor_color
       FROM activities act
       LEFT JOIN users u ON u.id = act.actor_id
       WHERE act.project_id = ?
       ORDER BY act.id DESC LIMIT 25`
    )
    .all(projectId);

  return { project, members, columns, tasks, activities };
}

router.get('/', (req, res) => {
  const db = getDb();
  const projects = db
    .prepare(
      `SELECT p.*, pm.role as my_role,
         (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id) as task_count,
         (SELECT COUNT(*) FROM project_members m WHERE m.project_id = p.id) as member_count
       FROM projects p
       JOIN project_members pm ON pm.project_id = p.id
       WHERE pm.user_id = ?
       ORDER BY p.id ASC`
    )
    .all(req.user.id);

  res.json({ projects });
});

router.post('/', (req, res) => {
  const { name, key_prefix, description = '', accent_color = '#6366F1', memberEmails = [] } = req.body || {};
  if (!name || !String(name).trim()) {
    return res.status(400).json({ error: 'Project name is required.' });
  }

  const cleanPrefix =
    String(key_prefix || name)
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 5) || 'PRJ';

  const db = getDb();
  const resIns = db
    .prepare(
      'INSERT INTO projects (name, key_prefix, description, accent_color, owner_id, next_seq) VALUES (?, ?, ?, ?, ?, 101)'
    )
    .run(
      String(name).trim().slice(0, 80),
      cleanPrefix,
      String(description).trim().slice(0, 400),
      String(accent_color).slice(0, 20),
      req.user.id
    );

  const projectId = Number(resIns.lastInsertRowid);
  db.prepare("INSERT INTO project_members (project_id, user_id, role) VALUES (?, ?, 'owner')").run(
    projectId,
    req.user.id
  );

  // Default Kanban Columns
  const insCol = db.prepare('INSERT INTO columns (project_id, name, color, position) VALUES (?, ?, ?, ?)');
  insCol.run(projectId, 'Backlog', '#64748B', 0);
  insCol.run(projectId, 'In Progress', '#6366F1', 1);
  insCol.run(projectId, 'In Review', '#F59E0B', 2);
  insCol.run(projectId, 'Done', '#10B981', 3);

  // Add invited members if provided
  if (Array.isArray(memberEmails)) {
    const findUser = db.prepare('SELECT id FROM users WHERE email = ?');
    const addMem = db.prepare(
      "INSERT OR IGNORE INTO project_members (project_id, user_id, role) VALUES (?, ?, 'member')"
    );
    for (const email of memberEmails) {
      const u = findUser.get(String(email).trim().toLowerCase());
      if (u && u.id !== req.user.id) {
        addMem.run(projectId, u.id);
        req.app.locals.notifyUser?.({
          userId: u.id,
          actorId: req.user.id,
          projectId,
          type: 'invited',
          message: `${req.user.name} added you to project "${String(name).trim()}"`,
        });
      }
    }
  }

  db.prepare(
    "INSERT INTO activities (project_id, actor_id, action, entity_key, details) VALUES (?, ?, 'created', ?, 'initialized project board')"
  ).run(projectId, req.user.id, cleanPrefix);

  res.status(201).json(hydrateProjectBoard(db, projectId));
});

router.get('/:id', (req, res) => {
  const projectId = Number(req.params.id);
  const db = getDb();
  if (!ensureMember(db, projectId, req.user.id)) {
    return res.status(403).json({ error: 'You do not have access to this project.' });
  }
  const board = hydrateProjectBoard(db, projectId);
  if (!board) return res.status(404).json({ error: 'Project not found.' });
  res.json(board);
});

router.post('/:id/members', (req, res) => {
  const projectId = Number(req.params.id);
  const email = String(req.body?.email || '').trim().toLowerCase();
  const db = getDb();

  if (!ensureMember(db, projectId, req.user.id)) {
    return res.status(403).json({ error: 'Access denied.' });
  }
  const userToAdd = db.prepare('SELECT id, name, email, avatar_color, job_title FROM users WHERE email = ?').get(email);
  if (!userToAdd) {
    return res.status(404).json({ error: `No registered user found with email ${email}.` });
  }

  db.prepare("INSERT OR IGNORE INTO project_members (project_id, user_id, role) VALUES (?, ?, 'member')").run(
    projectId,
    userToAdd.id
  );

  const project = db.prepare('SELECT name, key_prefix FROM projects WHERE id = ?').get(projectId);
  db.prepare(
    "INSERT INTO activities (project_id, actor_id, action, entity_key, details) VALUES (?, ?, 'invited', ?, ?)"
  ).run(projectId, req.user.id, project.key_prefix, `added ${userToAdd.name} to the team`);

  req.app.locals.notifyUser?.({
    userId: userToAdd.id,
    actorId: req.user.id,
    projectId,
    type: 'invited',
    message: `${req.user.name} invited you to "${project.name}"`,
  });

  req.app.locals.emitProjectEvent?.(projectId, 'project:board-sync', { projectId });
  res.status(201).json({ member: { ...userToAdd, role: 'member' } });
});

router.post('/:id/columns', (req, res) => {
  const projectId = Number(req.params.id);
  const { name, color = '#6366F1', wip_limit = null } = req.body || {};
  const db = getDb();
  if (!ensureMember(db, projectId, req.user.id)) {
    return res.status(403).json({ error: 'Access denied.' });
  }
  if (!name || !String(name).trim()) {
    return res.status(400).json({ error: 'Column name is required.' });
  }

  const maxPos = db
    .prepare('SELECT COALESCE(MAX(position), -1) as mp FROM columns WHERE project_id = ?')
    .get(projectId).mp;

  const ins = db
    .prepare('INSERT INTO columns (project_id, name, color, position, wip_limit) VALUES (?, ?, ?, ?, ?)')
    .run(projectId, String(name).trim().slice(0, 40), String(color), maxPos + 1, wip_limit ? Number(wip_limit) : null);

  const column = db.prepare('SELECT * FROM columns WHERE id = ?').get(Number(ins.lastInsertRowid));
  req.app.locals.emitProjectEvent?.(projectId, 'project:board-sync', { projectId });
  res.status(201).json({ column });
});

router.delete('/:id/columns/:colId', (req, res) => {
  const projectId = Number(req.params.id);
  const colId = Number(req.params.colId);
  const db = getDb();
  if (!ensureMember(db, projectId, req.user.id)) {
    return res.status(403).json({ error: 'Access denied.' });
  }
  const countTasks = db.prepare('SELECT COUNT(*) as c FROM tasks WHERE column_id = ?').get(colId).c;
  if (countTasks > 0) {
    return res.status(400).json({ error: 'Move or delete tasks in this column before removing it.' });
  }
  db.prepare('DELETE FROM columns WHERE id = ? AND project_id = ?').run(colId, projectId);
  req.app.locals.emitProjectEvent?.(projectId, 'project:board-sync', { projectId });
  res.json({ ok: true });
});

module.exports = { router, ensureMember, hydrateProjectBoard };
