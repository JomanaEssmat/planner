// Everything the app asks the database to do. Screens never write SQL themselves.

import type { Move } from '../logic/detour.ts';
import { migrations } from './migrations.ts';

export type Goal = {
  id: string;
  title: string;
  color: number;
  why: string; // the reason it matters, shown in reminders. Empty if there is none
  pausedUntil: string | null; // the day a paused line starts again
};

export type Milestone = {
  id: string;
  goalId: string;
  title: string;
  position: number; // its place on the line: 0 is the first
  target: number | null; // for something you count, like 50 companies
  progress: number; // how many so far
  proof: string; // the line for your CV
  completedAt: string | null;
};

export type Task = {
  id: string;
  title: string;
  goalId: string | null;
  dueDate: string; // the day, like "2027-01-04"
  remindAt: string | null; // the time of the reminder, like "19:00"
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

// Runs several changes as one: either all of them are saved or none.
async function together(db: Db, work: () => Promise<void>) {
  await db.execAsync('BEGIN');
  try {
    await work();
    await db.execAsync('COMMIT');
  } catch (error) {
    await db.execAsync('ROLLBACK').catch(() => {});
    throw error;
  }
}

// ---- Goals (the app calls them "lines") ----

export function getGoals(db: Db) {
  return db.getAllAsync<Goal>(
    'SELECT id, title, color, why, paused_until AS pausedUntil FROM goals WHERE deleted_at IS NULL ORDER BY created_at, id',
    []
  );
}

export async function saveGoal(db: Db, goal: Omit<Goal, 'pausedUntil'>) {
  const at = now();
  await db.runAsync(
    `INSERT INTO goals (id, title, color, why, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT (id) DO UPDATE SET
       title = excluded.title, color = excluded.color, why = excluded.why, updated_at = excluded.updated_at`,
    [goal.id, goal.title, goal.color, goal.why, at, at]
  );
}

// Deleting only marks the row, so a mistake can be undone later. Its tasks stay.
export async function deleteGoal(db: Db, id: string) {
  await db.runAsync('UPDATE goals SET deleted_at = ?, updated_at = ? WHERE id = ?', [now(), now(), id]);
}

// ---- Milestones (the app calls them "big stops") ----

export function getMilestones(db: Db) {
  return db.getAllAsync<Milestone>(
    `SELECT id, goal_id AS goalId, title, position, target, progress, proof, completed_at AS completedAt
     FROM milestones WHERE deleted_at IS NULL ORDER BY goal_id, position, created_at, id`,
    []
  );
}

export async function saveMilestone(db: Db, stop: Omit<Milestone, 'progress' | 'completedAt'>) {
  const at = now();
  await db.runAsync(
    `INSERT INTO milestones (id, goal_id, title, position, target, proof, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (id) DO UPDATE SET
       title = excluded.title, position = excluded.position, target = excluded.target,
       proof = excluded.proof, updated_at = excluded.updated_at`,
    [stop.id, stop.goalId, stop.title, stop.position, stop.target, stop.proof, at, at]
  );
}

// A new line with all its big stops, for example from a template.
export function saveNewLine(
  db: Db,
  goal: Omit<Goal, 'pausedUntil'>,
  stops: Omit<Milestone, 'progress' | 'completedAt'>[]
) {
  return together(db, async () => {
    await saveGoal(db, goal);
    for (const stop of stops) await saveMilestone(db, stop);
  });
}

export async function setProgress(db: Db, id: string, progress: number) {
  await db.runAsync('UPDATE milestones SET progress = ?, updated_at = ? WHERE id = ?', [progress, now(), id]);
}

export async function setMilestoneDone(db: Db, id: string, done: boolean) {
  await db.runAsync('UPDATE milestones SET completed_at = ?, updated_at = ? WHERE id = ?', [
    done ? now() : null,
    now(),
    id,
  ]);
}

export async function saveProof(db: Db, id: string, proof: string) {
  await db.runAsync('UPDATE milestones SET proof = ?, updated_at = ? WHERE id = ?', [proof, now(), id]);
}

// Two big stops change places.
export function swapMilestones(db: Db, a: Milestone, b: Milestone) {
  return together(db, async () => {
    for (const [stop, position] of [[a, b.position], [b, a.position]] as const) {
      await db.runAsync('UPDATE milestones SET position = ?, updated_at = ? WHERE id = ?', [position, now(), stop.id]);
    }
  });
}

export async function deleteMilestone(db: Db, id: string) {
  await db.runAsync('UPDATE milestones SET deleted_at = ?, updated_at = ? WHERE id = ?', [now(), now(), id]);
}

// ---- Detours: new days for some stops, and maybe a pause for the line ----

export function takeDetour(db: Db, goalId: string, moves: Move[], pausedUntil: string | null) {
  return together(db, async () => {
    for (const { id, dueDate, title } of moves) {
      await db.runAsync('UPDATE tasks SET due_date = ?, title = COALESCE(?, title), updated_at = ? WHERE id = ?', [
        dueDate,
        title ?? null,
        now(),
        id,
      ]);
    }
    await db.runAsync('UPDATE goals SET paused_until = ?, updated_at = ? WHERE id = ?', [pausedUntil, now(), goalId]);
  });
}

// ---- Tasks (the app calls them "stops") ----

export function getTasks(db: Db) {
  return db.getAllAsync<Task>(
    `SELECT id, title, goal_id AS goalId, due_date AS dueDate, remind_at AS remindAt,
            completed_at AS completedAt, created_at AS createdAt
     FROM tasks WHERE deleted_at IS NULL ORDER BY due_date, created_at, id`,
    []
  );
}

export async function saveTask(db: Db, task: Pick<Task, 'id' | 'title' | 'goalId' | 'dueDate' | 'remindAt'>) {
  const at = now();
  await db.runAsync(
    `INSERT INTO tasks (id, title, goal_id, due_date, remind_at, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (id) DO UPDATE SET
       title = excluded.title, goal_id = excluded.goal_id,
       due_date = excluded.due_date, remind_at = excluded.remind_at, updated_at = excluded.updated_at`,
    [task.id, task.title, task.goalId, task.dueDate, task.remindAt, at, at]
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
