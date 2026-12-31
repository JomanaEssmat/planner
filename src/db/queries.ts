// Everything the app asks the database to do. Screens never write SQL themselves.

import { migrations } from './migrations.ts';

export type Goal = { id: string; title: string; color: number };

export type Task = {
  id: string;
  title: string;
  goalId: string | null;
  dueDate: string; // the day, like "2027-01-04"
  completedAt: string | null; // the exact moment it was finished
  createdAt: string;
};

type Value = string | number | null;

// The few database commands we use. The phone's database has them all, and so does
// the small one the tests use.
export type Db = {
  execAsync(sql: string): Promise<void>;
  runAsync(sql: string, params: Value[]): Promise<unknown>;
  getAllAsync<Row>(sql: string, params: Value[]): Promise<Row[]>;
  getFirstAsync<Row>(sql: string, params: Value[]): Promise<Row | null>;
};

export async function setUpDatabase(db: Db) {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version', []);
  const done = row?.user_version ?? 0;

  for (let step = done; step < migrations.length; step++) {
    // BEGIN and COMMIT: either the whole step happens or none of it does.
    try {
      await db.execAsync(`BEGIN; ${migrations[step]} PRAGMA user_version = ${step + 1}; COMMIT;`);
    } catch (error) {
      await db.execAsync('ROLLBACK').catch(() => {});
      throw error;
    }
  }
}

const now = () => new Date().toISOString();

// ---- Goals (the app calls them "lines") ----

export function getGoals(db: Db) {
  return db.getAllAsync<Goal>(
    'SELECT id, title, color FROM goals WHERE deleted_at IS NULL ORDER BY created_at, id',
    []
  );
}

export async function saveGoal(db: Db, goal: Goal) {
  const at = now();
  await db.runAsync(
    `INSERT INTO goals (id, title, color, created_at, updated_at) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT (id) DO UPDATE SET
       title = excluded.title, color = excluded.color, updated_at = excluded.updated_at`,
    [goal.id, goal.title, goal.color, at, at]
  );
}

// Deleting only marks the row, so a mistake can be undone later. Its tasks stay.
export async function deleteGoal(db: Db, id: string) {
  await db.runAsync('UPDATE goals SET deleted_at = ?, updated_at = ? WHERE id = ?', [now(), now(), id]);
}

// ---- Tasks (the app calls them "stops") ----

export function getTasks(db: Db) {
  return db.getAllAsync<Task>(
    `SELECT id, title, goal_id AS goalId, due_date AS dueDate,
            completed_at AS completedAt, created_at AS createdAt
     FROM tasks WHERE deleted_at IS NULL ORDER BY due_date, created_at, id`,
    []
  );
}

export async function saveTask(db: Db, task: Pick<Task, 'id' | 'title' | 'goalId' | 'dueDate'>) {
  const at = now();
  await db.runAsync(
    `INSERT INTO tasks (id, title, goal_id, due_date, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT (id) DO UPDATE SET
       title = excluded.title, goal_id = excluded.goal_id,
       due_date = excluded.due_date, updated_at = excluded.updated_at`,
    [task.id, task.title, task.goalId, task.dueDate, at, at]
  );
}

export async function setTaskDone(db: Db, id: string, done: boolean) {
  await db.runAsync('UPDATE tasks SET completed_at = ?, updated_at = ? WHERE id = ?', [
    done ? now() : null,
    now(),
    id,
  ]);
}

export async function moveTask(db: Db, id: string, dueDate: string) {
  await db.runAsync('UPDATE tasks SET due_date = ?, updated_at = ? WHERE id = ?', [dueDate, now(), id]);
}

export async function deleteTask(db: Db, id: string) {
  await db.runAsync('UPDATE tasks SET deleted_at = ?, updated_at = ? WHERE id = ?', [now(), now(), id]);
}

// ---- Settings ----

export async function getSettings(db: Db): Promise<Record<string, string>> {
  const rows = await db.getAllAsync<{ key: string; value: string }>('SELECT key, value FROM settings', []);
  return Object.fromEntries(rows.map((row) => [row.key, row.value]));
}

export async function saveSetting(db: Db, key: string, value: string) {
  await db.runAsync(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value',
    [key, value]
  );
}
