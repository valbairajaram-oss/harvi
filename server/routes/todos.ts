import { Router } from 'express';
import crypto from 'node:crypto';
import { pool } from '../db.js';
import { authenticate, AuthRequest } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

let todosTableEnsured = false;

async function ensureTodosTable() {
  if (todosTableEnsured) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS admin_todos (
      id CHAR(36) PRIMARY KEY,
      user_id CHAR(36) NOT NULL,
      title VARCHAR(255) NOT NULL,
      notes TEXT NULL,
      priority ENUM('low', 'medium', 'high') NOT NULL DEFAULT 'medium',
      due_date DATE NULL,
      is_done BOOLEAN NOT NULL DEFAULT FALSE,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_todos_user_done (user_id, is_done, created_at DESC)
    )
  `);
  todosTableEnsured = true;
}

function normalizeTodo(row: any) {
  return {
    ...row,
    is_done: Boolean(row.is_done),
    due_date: row.due_date ? String(row.due_date).slice(0, 10) : null,
  };
}

// List todos
router.get('/', async (req: AuthRequest, res) => {
  await ensureTodosTable();
  const [rows] = await pool.query<any[]>(
    `SELECT * FROM admin_todos
     WHERE user_id = ?
     ORDER BY is_done ASC, FIELD(priority, 'high', 'medium', 'low'), due_date IS NULL, due_date ASC, created_at DESC`,
    [req.user!.id]
  );
  res.json({ todos: rows.map(normalizeTodo) });
});

// Insert todo
router.post('/', async (req: AuthRequest, res) => {
  await ensureTodosTable();
  const { title, notes, priority, due_date } = req.body;
  if (!title || !String(title).trim()) {
    res.status(400).json({ error: 'Title is required' });
    return;
  }

  const validPriority =
    priority === 'high' || priority === 'low' ? priority : 'medium';
  const id = crypto.randomUUID();

  await pool.query(
    `INSERT INTO admin_todos (id, user_id, title, notes, priority, due_date, is_done)
     VALUES (?, ?, ?, ?, ?, ?, FALSE)`,
    [
      id,
      req.user!.id,
      String(title).trim(),
      notes ? String(notes).trim() : null,
      validPriority,
      due_date ? String(due_date).slice(0, 10) : null,
    ]
  );

  const [rows] = await pool.query<any[]>(`SELECT * FROM admin_todos WHERE id = ?`, [id]);
  res.status(201).json({ todo: normalizeTodo(rows[0]) });
});

// Update todo
router.put('/:id', async (req: AuthRequest, res) => {
  await ensureTodosTable();
  const [existing] = await pool.query<any[]>(
    `SELECT * FROM admin_todos WHERE id = ? AND user_id = ? LIMIT 1`,
    [req.params.id, req.user!.id]
  );
  if (existing.length === 0) {
    res.status(404).json({ error: 'To-Do item not found' });
    return;
  }

  const cur = existing[0];
  const { title, notes, priority, due_date, is_done } = req.body;

  const nextPriority =
    priority === 'high' || priority === 'medium' || priority === 'low'
      ? priority
      : cur.priority;

  await pool.query(
    `UPDATE admin_todos
     SET title = ?, notes = ?, priority = ?, due_date = ?, is_done = ?
     WHERE id = ? AND user_id = ?`,
    [
      title !== undefined && String(title).trim() ? String(title).trim() : cur.title,
      notes !== undefined ? (notes ? String(notes).trim() : null) : cur.notes,
      nextPriority,
      due_date !== undefined ? (due_date ? String(due_date).slice(0, 10) : null) : cur.due_date,
      is_done !== undefined ? Boolean(is_done) : Boolean(cur.is_done),
      req.params.id,
      req.user!.id,
    ]
  );

  const [rows] = await pool.query<any[]>(`SELECT * FROM admin_todos WHERE id = ?`, [req.params.id]);
  res.json({ todo: normalizeTodo(rows[0]) });
});

// Delete todo
router.delete('/:id', async (req: AuthRequest, res) => {
  await ensureTodosTable();
  const [result] = await pool.query<any>(
    `DELETE FROM admin_todos WHERE id = ? AND user_id = ?`,
    [req.params.id, req.user!.id]
  );
  if (result.affectedRows === 0) {
    res.status(404).json({ error: 'To-Do item not found' });
    return;
  }
  res.json({ ok: true });
});

export default router;
