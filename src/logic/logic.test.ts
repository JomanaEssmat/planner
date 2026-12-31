// Run with: npm test
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';

import * as q from '../db/queries.ts';
import { strings } from '../i18n/strings.ts';
import { looks } from '../theme/styles.ts';
import { contrast, lighter, textOn } from './colors.ts';
import { addDays, dayKey, fromKey, monthGrid } from './dates.ts';
import { badgeLetter, planToday } from './today.ts';
import { writingDirection } from './writing.ts';

// A real SQLite database in memory, with the same commands the phone's has.
function memoryDb() {
  const sqlite = new DatabaseSync(':memory:');
  const db: q.Db = {
    execAsync: async (sql) => void sqlite.exec(sql),
    runAsync: async (sql, params) => sqlite.prepare(sql).run(...params),
    getAllAsync: async <Row>(sql: string, params: any[]) => sqlite.prepare(sql).all(...params) as Row[],
    getFirstAsync: async <Row>(sql: string, params: any[]) =>
      (sqlite.prepare(sql).get(...params) as Row) ?? null,
  };
  return db;
}

async function readyDb() {
  const db = memoryDb();
  await q.setUpDatabase(db);
  return db;
}

const task = (over: Partial<q.Task>): q.Task => ({
  id: 'x', title: 'x', goalId: null, dueDate: '2027-01-04', completedAt: null, createdAt: '', ...over,
});

test('days move across months, years and leap days', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(addDays('2027-03-01', -1), '2027-02-28');
  assert.equal(dayKey(fromKey('2027-01-04')), '2027-01-04');
});

test('every day of two years is one day after the last, even when clocks change', () => {
  let day = '2026-01-01';
  const seen = new Set<string>();
  for (let i = 0; i < 730; i++) { seen.add(day); day = addDays(day, 1); }
  assert.equal(seen.size, 730);
  assert.equal(day, '2028-01-01');
});

test('the month calendar starts on the right weekday', () => {
  const sunday = monthGrid(2027, 0, 0); // 1 January 2027 is a Friday
  assert.equal(sunday[0][5], '2027-01-01');
  const saturday = monthGrid(2027, 0, 6);
  assert.equal(saturday[0][6], '2027-01-01');
  assert.equal(sunday.flat().filter(Boolean).length, 31);
  assert.ok(sunday.every((week) => week.length === 7));
});

test('today: unfinished stops come along, finished ones show only on their day', () => {
  const at = (key: string) => fromKey(key).toISOString();
  const plan = planToday([
    task({ id: 'old', dueDate: '2027-01-02' }),
    task({ id: 'now' }),
    task({ id: 'later', dueDate: '2027-01-05' }),
    task({ id: 'done', completedAt: at('2027-01-04') }),
    task({ id: 'early', dueDate: '2027-01-09', completedAt: at('2027-01-04') }),
    task({ id: 'done-before', completedAt: at('2027-01-03') }),
  ], '2027-01-04');
  assert.deepEqual(plan.left.map((t) => t.id), ['old', 'now']);
  assert.deepEqual(plan.later.map((t) => t.id), ['later']);
  assert.deepEqual(plan.done.map((t) => t.id).sort(), ['done', 'early']);
});

test('badge letters', () => {
  assert.equal(badgeLetter('first job'), 'F');
  assert.equal(badgeLetter('الرياضة'), 'ر');
  assert.equal(badgeLetter('الو'), 'ا');
  assert.equal(badgeLetter('🏃 run'), '🏃');
  assert.equal(badgeLetter('  '), '?');
});

test('setting up the database twice keeps the data', async () => {
  const db = await readyDb();
  await q.saveTask(db, { id: 't', title: 'Read', goalId: null, dueDate: '2027-01-04' });
  await q.setUpDatabase(db);
  assert.equal((await q.getTasks(db)).length, 1);
});

test('a task can be added, edited, moved, finished, reopened and deleted', async () => {
  const db = await readyDb();
  await q.saveGoal(db, { id: 'g', title: 'First job', color: 0 });
  await q.saveTask(db, { id: 't', title: 'Send 3', goalId: 'g', dueDate: '2027-01-04' });
  await q.setTaskDone(db, 't', true);
  await q.saveTask(db, { id: 't', title: "Send 5 'today'", goalId: 'g', dueDate: '2027-01-04' });
  let [t] = await q.getTasks(db);
  assert.equal(t.title, "Send 5 'today'");
  assert.equal(t.goalId, 'g');
  assert.ok(t.completedAt, 'editing must not undo "done"');

  await q.setTaskDone(db, 't', false);
  await q.moveTask(db, 't', '2027-01-05');
  [t] = await q.getTasks(db);
  assert.equal(t.completedAt, null);
  assert.equal(t.dueDate, '2027-01-05');

  await q.deleteTask(db, 't');
  assert.deepEqual(await q.getTasks(db), []);
});

test('deleting a line keeps its stops', async () => {
  const db = await readyDb();
  await q.saveGoal(db, { id: 'g', title: 'Read', color: 3 });
  await q.saveTask(db, { id: 't', title: 'Page 1', goalId: 'g', dueDate: '2027-01-04' });
  await q.deleteGoal(db, 'g');
  assert.deepEqual(await q.getGoals(db), []);
  assert.equal((await q.getTasks(db)).length, 1);
});

test('settings are replaced, not repeated', async () => {
  const db = await readyDb();
  await q.saveSetting(db, 'style', 'calm');
  await q.saveSetting(db, 'style', 'playful');
  assert.deepEqual(await q.getSettings(db), { style: 'playful' });
});

test('Arabic numbers read correctly', () => {
  const left = strings.ar.stopsLeft;
  assert.equal(left(1), 'فاضل محطة واحدة النهارده');
  assert.equal(left(2), 'فاضل محطتين النهارده');
  assert.equal(left(3), 'فاضل 3 محطات النهارده');
  assert.equal(left(11), 'فاضل 11 محطة النهارده');
  assert.equal(left(103), 'فاضل 103 محطات النهارده');
});

test('writing direction follows the first letter', () => {
  assert.equal(writingDirection('12 books', 'rtl'), 'ltr');
  assert.equal(writingDirection('12 كتاب PDF', 'ltr'), 'rtl');
  assert.equal(writingDirection('123', 'rtl'), 'rtl');
});

test('text can be read in all four styles', () => {
  for (const [name, look] of Object.entries(looks)) {
    assert.ok(contrast('#FFFFFF', lighter(look.ink, 0.2)) >= 4.5, `${name}: second button`);
    for (const text of [look.ink, look.mute]) {
      assert.ok(contrast(text, look.background) >= 4.5, `${name}: ${text} on the background`);
    }
    for (const color of [...look.lines, look.accent]) {
      assert.ok(contrast(textOn(color, look.ink), color) >= 4.5, `${name}: text on ${color}`);
    }
  }
});
