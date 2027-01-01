// A copy of everything, as one text file. It can be opened again on this phone or a new one.
// It can also read a backup from the old "Level Up 2027" web app.

import { addDays, fromKey } from '../logic/dates.ts';
import { migrations } from './migrations.ts';
import { saveSetting, together, type Db, type Value } from './queries.ts';

// Marks a file as ours. It is the app's first name: changing it would stop older copies from opening.
const APP = 'swervo';
const LEAST_COLORS = 5;

// Lines come first, because the other tables point at them.
const TABLES = ['goals', 'milestones', 'tasks', 'habits', 'habit_days', 'reviews', 'settings'] as const;

type Row = Record<string, Value>;
type Copy = { app: string; version: number; savedAt: string; tables: Record<string, Row[]> };
type OldItem = Record<string, any>;
type OldData = { goals: OldItem[]; tasks: OldItem[]; achievements: OldItem[] };

export type Opened = { kind: 'copy'; copy: Copy } | { kind: 'old'; data: OldData };
export type FileProblem = 'unknown' | 'newer';

export async function makeCopy(db: Db): Promise<string> {
  const tables: Record<string, Row[]> = {};
  for (const table of TABLES) tables[table] = await db.getAllAsync<Row>(`SELECT * FROM ${table}`, []);
  const copy: Copy = { app: APP, version: migrations.length, savedAt: new Date().toISOString(), tables };
  return JSON.stringify(copy);
}

const isRow = (row: unknown): row is Row =>
  typeof row === 'object' &&
  row !== null &&
  Object.values(row).every((value) => value === null || typeof value === 'string' || typeof value === 'number');

// Looks at the text of a file and says what it is, without changing anything on the phone.
export function readFile(text: string): Opened | FileProblem {
  let file: any;
  try {
    file = JSON.parse(text);
  } catch {
    return 'unknown';
  }
  if (typeof file !== 'object' || file === null) return 'unknown';

  if (file.app === APP) {
    if (typeof file.version !== 'number' || typeof file.tables !== 'object' || file.tables === null) return 'unknown';
    if (file.version > migrations.length) return 'newer';
    const whole = TABLES.every((table) => {
      const rows = file.tables[table];
      return rows === undefined || (Array.isArray(rows) && rows.every(isRow)); // an older copy has fewer tables
    });
    if (!whole || !Array.isArray(file.tables.goals) || Number.isNaN(Date.parse(file.savedAt))) return 'unknown';
    return { kind: 'copy', copy: file };
  }

  const old = file.data ?? file;
  if (typeof old !== 'object' || old === null) return 'unknown';
  const lists = [old.goals, old.tasks, old.achievements];
  if (!lists.every((list) => Array.isArray(list) && list.every((item) => item && typeof item === 'object'))) return 'unknown';
  return { kind: 'old', data: old };
}

// Replaces everything on the phone with the copy. If one row is wrong, nothing changes.
export function openCopy(db: Db, copy: Copy) {
  return together(db, async () => {
    for (const table of [...TABLES].reverse()) await db.runAsync(`DELETE FROM ${table}`, []);
    for (const table of TABLES) {
      const columns = await db.getAllAsync<{ name: string }>(`PRAGMA table_info(${table})`, []);
      for (const row of copy.tables[table] ?? []) {
        const names = columns.map(({ name }) => name).filter((name) => name in row);
        await db.runAsync(
          `INSERT INTO ${table} (${names.join(', ')}) VALUES (${names.map(() => '?').join(', ')})`,
          names.map((name) => row[name])
        );
      }
    }
    // An older copy may come from before the welcome questions.
    await saveSetting(db, 'welcomed', '1');
  });
}

const words = (value: unknown) => (typeof value === 'string' ? value.trim() : '');
const isDay = (value: unknown): value is string => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
const moment = (value: unknown, other: string) =>
  typeof value === 'string' && !Number.isNaN(Date.parse(value)) ? value : other;

// One line for the CV from an old achievement, written the way the old app wrote it.
function oldProof({ type, title, fields }: OldItem): string {
  const f = (key: string) => words(fields?.[key]);
  const some = (before: string, key: string, after = '') => (f(key) ? `${before}${f(key)}${after}` : '');
  const name = words(title);
  const lines: Record<string, string> = {
    project: `Built ${name}${some(' using ', 'stack')}${some(': ', 'problem')}`,
    certificate: `Earned ${name}${some(' from ', 'issuer')}`,
    'problem-solving': f('solved') ? `Solved ${f('solved')}+ problems${some(' on ', 'platform')}` : name,
    hackathon: `${f('result') ? `${f('result')} at` : 'Competed in'} ${name}${some(', building ', 'project')}`,
    'open-source': `Contributed to ${f('repo') || 'open source'}: ${name}`,
    experience: `${name}${some(' at ', 'company')}${some(' (', 'duration', ')')}${some(': ', 'highlights')}`,
    content: `Published "${name}"${some(' (', 'platform', ')')}`,
    skill: `${name}${some(' (', 'level', ')')}${some(': ', 'proof')}`,
  };
  const line = lines[type] ?? name;
  return line.endsWith('.') ? line : `${line}.`;
}

// Adds the old app's goals, tasks and achievements next to what is already here.
// Every row keeps its old id, so opening the same file twice adds nothing the second time.
export async function addOldApp(db: Db, data: OldData, today: string, winsLine: string) {
  const at = new Date().toISOString();
  const count = { lines: 0, stops: 0, wins: 0 };
  const known = async (table: string, id: string) =>
    (await db.getFirstAsync(`SELECT id FROM ${table} WHERE id = ?`, [id])) !== null;

  await together(db, async () => {
    const [{ n }] = await db.getAllAsync<{ n: number }>('SELECT COUNT(*) AS n FROM goals WHERE deleted_at IS NULL', []);

    async function addLine(id: string, title: string, why: string, createdAt: string) {
      if (await known('goals', id)) return;
      await db.runAsync(
        'INSERT INTO goals (id, title, color, why, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
        [id, title, (n + count.lines) % LEAST_COLORS, why, createdAt, at]
      );
      count.lines++;
    }

    async function addBigStop(id: string, goalId: string, title: string, place: number, proof: string, done: string | null) {
      if (await known('milestones', id)) return;
      await db.runAsync(
        `INSERT INTO milestones (id, goal_id, title, position, proof, completed_at, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, goalId, title, place, proof, done, at, at]
      );
      if (done) count.wins++;
    }

    const lines = new Set<string>();
    for (const goal of data.goals) {
      if (!words(goal.title) || !words(goal.id)) continue;
      lines.add(goal.id);
      await addLine(`old-${goal.id}`, words(goal.title), words(goal.why), moment(goal.createdAt, at));
      const stops: OldItem[] = Array.isArray(goal.milestones) ? goal.milestones : [];
      for (const [i, stop] of stops.entries()) {
        if (!words(stop?.title) || !words(stop.id)) continue;
        const done = stop.done ? moment(stop.doneAt, at) : null;
        await addBigStop(`old-${stop.id}`, `old-${goal.id}`, words(stop.title), i, '', done);
      }
    }

    for (const task of data.tasks) {
      const id = `old-${task.id}`;
      if (!words(task.title) || !words(task.id) || (await known('tasks', id))) continue;
      // "Someday" has no day in the new app, so it gets one a week from now.
      const day = isDay(task.date) ? task.date : addDays(today, 7);
      await db.runAsync(
        'INSERT INTO tasks (id, title, goal_id, due_date, completed_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [
          id,
          words(task.title),
          lines.has(task.goalId) ? `old-${task.goalId}` : null,
          day,
          task.done ? moment(task.doneAt, at) : null,
          moment(task.createdAt, at),
          at,
        ]
      );
      count.stops++;
    }

    const wins = data.achievements
      .filter((win) => words(win.title) && words(win.id))
      .sort((a, b) => words(a.date).localeCompare(words(b.date)));
    if (wins.length > 0) await addLine('old-wins', winsLine, '', at);
    for (const [i, win] of wins.entries()) {
      const done = isDay(win.date) ? fromKey(win.date).toISOString() : at;
      await addBigStop(`old-${win.id}`, 'old-wins', words(win.title), i, oldProof(win), done);
    }
  });
  return count;
}
