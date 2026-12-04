const express = require('express');
const { getDb } = require('../db/database');
const { requireAuth } = require('../middleware/auth');
const { ensureMember } = require('./projects');

const router = express.Router();
router.use(requireAuth);

function hydrateTask(db, taskId) {
  const row = db
    .prepare(
      `SELECT t.*,
         a.name as assignee_name, a.avatar_color as assignee_color, a.job_title as assignee_title,
         r.name as reporter_name
       FROM tasks t
       LEFT JOIN users a ON a.id = t.assignee_id
       LEFT JOIN users r ON r.id = t.reporter_id
       WHERE t.id = ?`
    )
    .get(taskId);

  if (!row) return null;
  let labels = [];
  try {
    labels = JSON.parse(row.labels || '[]');
  } catch {
    labels = [];
  }
  const subtasks = db
    .prepare('SELECT * FROM subtasks WHERE task_id = ? ORDER BY position ASC, id ASC')
    .all(taskId);
  const comments = db
    .prepare(
      `SELECT c.*, u.name as author_name, u.avatar_color as author_color, u.job_title as author_title
       FROM comments c
       JOIN users u ON u.id = c.user_id
       WHERE c.task_id = ?
       ORDER BY c.id ASC`
    )
    .all(taskId);

  return {
    ...row,
    labels,
    subtasks,
    comments,
    subtask_total: subtasks.length,
    subtask_done: subtasks.filter((s) => s.completed).length,
    comment_count: comments.length,
  };
}

router.get('/:id', (req, res) => {
  const db = getDb();
  const task = hydrateTask(db, Number(req.params.id));
  if (!task) return res.status(404).json({ error: 'Task not found.' });
  if (!ensureMember(db, task.project_id, req.user.id)) {
    return res.status(403).json({ error: 'Access denied.' });
  }
  res.json({ task });
});

router.post('/', (req, res) => {
  const {
    project_id,
    column_id,
    title,
    description = '',
    priority = 'Medium',
    labels = [],
    assignee_id = null,
    due_date = '',
    estimate_points = 2,
  } = req.body || {};

  const projectId = Number(project_id);
  const columnId = Number(column_id);
  if (!projectId || !columnId || !title || !String(title).trim()) {
    return res.status(400).json({ error: 'project_id, column_id, and title are required.' });
  }

  const db = getDb();
  if (!ensureMember(db, projectId, req.user.id)) {
    return res.status(403).json({ error: 'Access denied.' });
  }

  const project = db.prepare('SELECT key_prefix, next_seq FROM projects WHERE id = ?').get(projectId);
  const taskKey = `${project.key_prefix}-${project.next_seq}`;
  db.prepare('UPDATE projects SET next_seq = next_seq + 1 WHERE id = ?').run(projectId);

  const maxPos = db
    .prepare('SELECT COALESCE(MAX(position), -1) as mp FROM tasks WHERE column_id = ?')
    .get(columnId).mp;

  const ins = db
    .prepare(
      `INSERT INTO tasks
       (project_id, column_id, task_key, title, description, priority, labels, assignee_id, reporter_id, due_date, estimate_points, position)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      projectId,
      columnId,
      taskKey,
      String(title).trim().slice(0, 180),
      String(description).trim().slice(0, 2000),
      ['Urgent', 'High', 'Medium', 'Low'].includes(priority) ? priority : 'Medium',
      JSON.stringify(Array.isArray(labels) ? labels : []),
      assignee_id ? Number(assignee_id) : null,
      req.user.id,
      String(due_date || ''),
      Number(estimate_points) || 2,
      maxPos + 1
    );

  const taskId = Number(ins.lastInsertRowid);
  const task = hydrateTask(db, taskId);

  db.prepare(
    "INSERT INTO activities (project_id, actor_id, action, entity_key, details) VALUES (?, ?, 'created', ?, ?)"
  ).run(projectId, req.user.id, taskKey, task.title);

  if (task.assignee_id && task.assignee_id !== req.user.id) {
    req.app.locals.notifyUser?.({
      userId: task.assignee_id,
      actorId: req.user.id,
      projectId,
      taskId,
      type: 'assigned',
      message: `${req.user.name} assigned you to ${taskKey}: ${task.title}`,
    });
  }

  req.app.locals.emitProjectEvent?.(projectId, 'task:created', { task });
  res.status(201).json({ task });
});

router.patch('/:id', (req, res) => {
  const taskId = Number(req.params.id);
  const db = getDb();
  const existing = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId);
  if (!existing) return res.status(404).json({ error: 'Task not found.' });
  if (!ensureMember(db, existing.project_id, req.user.id)) {
    return res.status(403).json({ error: 'Access denied.' });
  }

  const {
    title = existing.title,
    description = existing.description,
    priority = existing.priority,
    labels,
    assignee_id = existing.assignee_id,
    due_date = existing.due_date,
    estimate_points = existing.estimate_points,
    column_id = existing.column_id,
  } = req.body || {};

  const nextLabels =
    labels !== undefined ? JSON.stringify(Array.isArray(labels) ? labels : []) : existing.labels;
  const nextAssignee = assignee_id === null || assignee_id === '' ? null : Number(assignee_id);

  db.prepare(
    `UPDATE tasks SET
       title = ?, description = ?, priority = ?, labels = ?, assignee_id = ?,
       due_date = ?, estimate_points = ?, column_id = ?, updated_at = CURRENT_TIMESTAMP
     WHERE id = ?`
  ).run(
    String(title).trim().slice(0, 180),
    String(description).trim().slice(0, 2000),
    ['Urgent', 'High', 'Medium', 'Low'].includes(priority) ? priority : existing.priority,
    nextLabels,
    nextAssignee,
    String(due_date || ''),
    Number(estimate_points) || 2,
    Number(column_id),
    taskId
  );

  const task = hydrateTask(db, taskId);

  if (nextAssignee && nextAssignee !== existing.assignee_id && nextAssignee !== req.user.id) {
    req.app.locals.notifyUser?.({
      userId: nextAssignee,
      actorId: req.user.id,
      projectId: existing.project_id,
      taskId,
      type: 'assigned',
      message: `${req.user.name} assigned you to ${existing.task_key}: ${task.title}`,
    });
  }

  db.prepare(
    "INSERT INTO activities (project_id, actor_id, action, entity_key, details) VALUES (?, ?, 'updated', ?, 'modified task details')"
  ).run(existing.project_id, req.user.id, existing.task_key);

  req.app.locals.emitProjectEvent?.(existing.project_id, 'task:updated', { task });
  res.json({ task });
});

router.patch('/:id/move', (req, res) => {
  const taskId = Number(req.params.id);
  const { column_id, position = 0 } = req.body || {};
  const targetColId = Number(column_id);
  const db = getDb();

  const existing = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId);
  if (!existing) return res.status(404).json({ error: 'Task not found.' });
  if (!ensureMember(db, existing.project_id, req.user.id)) {
    return res.status(403).json({ error: 'Access denied.' });
  }

  const targetCol = db
    .prepare('SELECT id, name FROM columns WHERE id = ? AND project_id = ?')
    .get(targetColId, existing.project_id);
  if (!targetCol) return res.status(404).json({ error: 'Target column not found.' });

  db.exec('BEGIN IMMEDIATE');
  try {
    // Reorder tasks in target column
    const siblings = db
      .prepare('SELECT id FROM tasks WHERE column_id = ? AND id != ? ORDER BY position ASC, id ASC')
      .all(targetColId, taskId);

    const clampedIdx = Math.max(0, Math.min(siblings.length, Number(position) || 0));
    siblings.splice(clampedIdx, 0, { id: taskId });

    const updPos = db.prepare('UPDATE tasks SET position = ? WHERE id = ?');
    siblings.forEach((s, idx) => updPos.run(idx, s.id));

    db.prepare('UPDATE tasks SET column_id = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(
      targetColId,
      taskId
    );
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    return res.status(500).json({ error: 'Move failed: ' + err.message });
  }

  const task = hydrateTask(db, taskId);

  if (existing.column_id !== targetColId) {
    db.prepare(
      "INSERT INTO activities (project_id, actor_id, action, entity_key, details) VALUES (?, ?, 'moved', ?, ?)"
    ).run(existing.project_id, req.user.id, existing.task_key, `to ${targetCol.name}`);

    if (existing.assignee_id && existing.assignee_id !== req.user.id) {
      req.app.locals.notifyUser?.({
        userId: existing.assignee_id,
        actorId: req.user.id,
        projectId: existing.project_id,
        taskId,
        type: 'moved',
        message: `${req.user.name} moved ${existing.task_key} to ${targetCol.name}`,
      });
    }
  }

  req.app.locals.emitProjectEvent?.(existing.project_id, 'project:board-sync', {
    projectId: existing.project_id,
  });
  res.json({ task });
});

router.delete('/:id', (req, res) => {
  const taskId = Number(req.params.id);
  const db = getDb();
  const existing = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId);
  if (!existing) return res.status(404).json({ error: 'Task not found.' });
  if (!ensureMember(db, existing.project_id, req.user.id)) {
    return res.status(403).json({ error: 'Access denied.' });
  }
  db.prepare('DELETE FROM tasks WHERE id = ?').run(taskId);
  db.prepare(
    "INSERT INTO activities (project_id, actor_id, action, entity_key, details) VALUES (?, ?, 'deleted', ?, ?)"
  ).run(existing.project_id, req.user.id, existing.task_key, existing.title);

  req.app.locals.emitProjectEvent?.(existing.project_id, 'task:deleted', {
    taskId,
    projectId: existing.project_id,
  });
  res.json({ ok: true });
});

// Subtasks
router.post('/:id/subtasks', (req, res) => {
  const taskId = Number(req.params.id);
  const title = String(req.body?.title || '').trim();
  if (!title) return res.status(400).json({ error: 'Subtask title is required.' });
  const db = getDb();
  const task = db.prepare('SELECT project_id FROM tasks WHERE id = ?').get(taskId);
  if (!task || !ensureMember(db, task.project_id, req.user.id)) {
    return res.status(403).json({ error: 'Access denied.' });
  }
  const maxPos = db
    .prepare('SELECT COALESCE(MAX(position), -1) as mp FROM subtasks WHERE task_id = ?')
    .get(taskId).mp;
  db.prepare('INSERT INTO subtasks (task_id, title, completed, position) VALUES (?, ?, 0, ?)').run(
    taskId,
    title.slice(0, 160),
    maxPos + 1
  );
  const updated = hydrateTask(db, taskId);
  req.app.locals.emitProjectEvent?.(task.project_id, 'task:updated', { task: updated });
  res.status(201).json({ task: updated });
});

router.patch('/:id/subtasks/:subId', (req, res) => {
  const taskId = Number(req.params.id);
  const subId = Number(req.params.subId);
  const db = getDb();
  const task = db.prepare('SELECT project_id FROM tasks WHERE id = ?').get(taskId);
  if (!task || !ensureMember(db, task.project_id, req.user.id)) {
    return res.status(403).json({ error: 'Access denied.' });
  }
  const sub = db.prepare('SELECT completed FROM subtasks WHERE id = ? AND task_id = ?').get(subId, taskId);
  if (!sub) return res.status(404).json({ error: 'Subtask not found.' });
  const nextDone = req.body?.completed !== undefined ? (req.body.completed ? 1 : 0) : sub.completed ? 0 : 1;
  db.prepare('UPDATE subtasks SET completed = ? WHERE id = ?').run(nextDone, subId);

  const updated = hydrateTask(db, taskId);
  req.app.locals.emitProjectEvent?.(task.project_id, 'task:updated', { task: updated });
  res.json({ task: updated });
});

// Comments & @Mention Real-Time Notifications
router.post('/:id/comments', (req, res) => {
  const taskId = Number(req.params.id);
  const body = String(req.body?.body || '').trim();
  if (!body) return res.status(400).json({ error: 'Comment text cannot be empty.' });

  const db = getDb();
  const existing = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId);
  if (!existing) return res.status(404).json({ error: 'Task not found.' });
  if (!ensureMember(db, existing.project_id, req.user.id)) {
    return res.status(403).json({ error: 'Access denied.' });
  }

  const ins = db
    .prepare('INSERT INTO comments (task_id, user_id, body) VALUES (?, ?, ?)')
    .run(taskId, req.user.id, body.slice(0, 1500));

  const comment = db
    .prepare(
      `SELECT c.*, u.name as author_name, u.avatar_color as author_color, u.job_title as author_title
       FROM comments c JOIN users u ON u.id = c.user_id WHERE c.id = ?`
    )
    .get(Number(ins.lastInsertRowid));

  db.prepare(
    "INSERT INTO activities (project_id, actor_id, action, entity_key, details) VALUES (?, ?, 'commented', ?, ?)"
  ).run(existing.project_id, req.user.id, existing.task_key, body.slice(0, 80));

  // Notify assignee and any @mentioned project members
  const notifiedIds = new Set();
  if (existing.assignee_id && existing.assignee_id !== req.user.id) {
    notifiedIds.add(existing.assignee_id);
    req.app.locals.notifyUser?.({
      userId: existing.assignee_id,
      actorId: req.user.id,
      projectId: existing.project_id,
      taskId,
      type: 'commented',
      message: `${req.user.name} commented on ${existing.task_key}: "${body.slice(0, 60)}"`,
    });
  }

  const members = db
    .prepare(
      `SELECT u.id, u.name FROM project_members pm JOIN users u ON u.id = pm.user_id WHERE pm.project_id = ?`
    )
    .all(existing.project_id);

  for (const m of members) {
    const firstName = m.name.split(' ')[0].toLowerCase();
    if (
      m.id !== req.user.id &&
      !notifiedIds.has(m.id) &&
      (body.toLowerCase().includes(`@${firstName}`) || body.toLowerCase().includes(`@${m.name.toLowerCase()}`))
    ) {
      notifiedIds.add(m.id);
      req.app.locals.notifyUser?.({
        userId: m.id,
        actorId: req.user.id,
        projectId: existing.project_id,
        taskId,
        type: 'mentioned',
        message: `${req.user.name} mentioned you in ${existing.task_key}`,
      });
    }
  }

  const updated = hydrateTask(db, taskId);
  req.app.locals.emitProjectEvent?.(existing.project_id, 'comment:created', {
    taskId,
    projectId: existing.project_id,
    comment,
    task: updated,
  });

  res.status(201).json({ comment, task: updated });
});

module.exports = router;
