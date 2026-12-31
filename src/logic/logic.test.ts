// Run with: npm test
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';

import * as q from '../db/queries.ts';
import { strings } from '../i18n/strings.ts';
import { migrations } from '../db/migrations.ts';
import { templates } from '../i18n/templates.ts';
import { looks } from '../theme/styles.ts';
import { contrast, lighter, textOn } from './colors.ts';
import { addDays, dayKey, fromKey, momentOf, monthGrid, nextRoundHour, readTime } from './dates.ts';
import { MOST_REMINDERS, planReminders } from './reminders.ts';
import { daysBetween, lineToDetour, oneADay, pauseUntil, smallerStep, waitingStops } from './detour.ts';
import { lane, pathAcross, pathDown } from './route.ts';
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
  id: 'x', title: 'x', goalId: null, dueDate: '2027-01-04', remindAt: null, completedAt: null, createdAt: '', ...over,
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
  await q.saveTask(db, { id: 't', title: 'Read', goalId: null, dueDate: '2027-01-04', remindAt: null });
  await q.setUpDatabase(db);
  assert.equal((await q.getTasks(db)).length, 1);
});

test('a task can be added, edited, moved, finished, reopened and deleted', async () => {
  const db = await readyDb();
  await q.saveGoal(db, { id: 'g', title: 'First job', color: 0, why: '' });
  await q.saveTask(db, { id: 't', title: 'Send 3', goalId: 'g', dueDate: '2027-01-04', remindAt: null });
  await q.setTaskDone(db, 't', true);
  await q.saveTask(db, { id: 't', title: "Send 5 'today'", goalId: 'g', dueDate: '2027-01-04', remindAt: null });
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
  await q.saveGoal(db, { id: 'g', title: 'Read', color: 3, why: '' });
  await q.saveTask(db, { id: 't', title: 'Page 1', goalId: 'g', dueDate: '2027-01-04', remindAt: null });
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

test('adding reminders to the database keeps what was already on the phone', async () => {
  const db = memoryDb();
  await db.execAsync(`${migrations[0]} PRAGMA user_version = 1;
    INSERT INTO goals VALUES ('g', 'First job', 0, 'x', 'x', NULL);
    INSERT INTO tasks VALUES ('t', 'Send 3', 'g', '2027-01-04', NULL, 'x', 'x', NULL);`);
  await q.setUpDatabase(db);
  assert.equal((await q.getGoals(db))[0].why, '');
  assert.equal((await q.getTasks(db))[0].remindAt, null);
  assert.equal((await q.getTasks(db))[0].title, 'Send 3');

  await q.saveGoal(db, { id: 'g', title: 'First job', color: 0, why: 'To support myself' });
  await q.saveTask(db, { id: 't', title: 'Send 3', goalId: 'g', dueDate: '2027-01-04', remindAt: '19:00' });
  assert.equal((await q.getGoals(db))[0].why, 'To support myself');
  await q.moveTask(db, 't', '2027-01-05');
  assert.equal((await q.getTasks(db))[0].remindAt, '19:00', 'moving a stop keeps its time');
});

test('times', () => {
  assert.equal(readTime('19:05', 'AM', 'PM', false), '7:05 PM');
  assert.equal(readTime('00:30', 'AM', 'PM', false), '12:30 AM');
  assert.equal(readTime('12:00', 'AM', 'PM', false), '12:00 PM');
  assert.equal(readTime('19:05', 'AM', 'PM', true), '19:05');
  assert.equal(nextRoundHour(momentOf('2027-01-04', '18:20')), '19:00');
  assert.equal(nextRoundHour(momentOf('2027-01-04', '18:40')), '20:00');
  assert.equal(nextRoundHour(momentOf('2027-01-04', '23:10')), '09:00');
});

const goal: q.Goal = { id: 'g', title: 'First job', color: 0, why: 'To support myself', pausedUntil: null };
const plan = (over: Partial<Parameters<typeof planReminders>[0]>) =>
  planReminders({
    tasks: [], goals: [goal], milestones: [], t: strings.en, styleName: 'calm',
    morning: null, evening: null, now: momentOf('2027-01-04', '12:00'), ...over,
  });

test('a stop reminds you at its time, and says why', () => {
  const [one, ...rest] = plan({ tasks: [task({ id: 'a', title: 'Send 3', goalId: 'g', remindAt: '19:00' })] });
  assert.equal(rest.length, 0);
  assert.deepEqual(one.at, momentOf('2027-01-04', '19:00'));
  assert.equal(one.title, 'Send 3');
  assert.equal(one.body, 'Your why: To support myself\nNo rush. Whenever you are ready.');
});

test('no reminder when a stop is done, has no time, or its time has passed', () => {
  assert.deepEqual(plan({ tasks: [
    task({ id: 'done', remindAt: '19:00', completedAt: '2027-01-04T10:00:00Z' }),
    task({ id: 'no-time' }),
    task({ id: 'passed', remindAt: '09:00' }),
  ] }), []);
});

test('a stop that came along from another day reminds you today', () => {
  const [one] = plan({ tasks: [task({ dueDate: '2027-01-01', remindAt: '19:00' })] });
  assert.deepEqual(one.at, momentOf('2027-01-04', '19:00'));
});

test('the evening check-in is quiet when nothing is left, and the morning one is not', () => {
  const quiet = plan({ morning: '08:30', evening: '21:00' });
  assert.ok(quiet.length > 0 && quiet.every((r) => r.id.startsWith('morning')));
  assert.equal(quiet[0].id, 'morning-2027-01-05', "today's morning has passed");

  const busy = plan({ tasks: [task({}), task({ id: 'y', dueDate: '2027-01-05' })], evening: '21:00' });
  assert.match(busy[0].body, /^1 stop is/);
  assert.match(busy[1].body, /^2 stops are/);
});

test('never more reminders than an iPhone keeps, soonest first', () => {
  const tasks = Array.from({ length: 90 }, (_, i) =>
    task({ id: String(i), dueDate: addDays('2027-01-05', i), remindAt: '10:00' }));
  const all = plan({ tasks, morning: '08:30', evening: '21:00' });
  assert.equal(all.length, MOST_REMINDERS);
  assert.ok(MOST_REMINDERS < 64);
  assert.ok(all.every((r, i) => i === 0 || all[i - 1].at <= r.at));
  assert.equal(new Set(all.map((r) => r.id)).size, all.length);
});

test('stops with a time are listed by time, before the others', () => {
  const { left } = planToday([
    task({ id: 'any' }), task({ id: 'late', remindAt: '21:00' }), task({ id: 'soon', remindAt: '09:00' }),
  ], '2027-01-04');
  assert.deepEqual(left.map((t) => t.id), ['soon', 'late', 'any']);
});

const stop = (over: Partial<q.Milestone>): q.Milestone => ({
  id: 'm', goalId: 'g', title: 'x', position: 0, target: null, progress: 0, proof: '', completedAt: null, ...over,
});

test('a reminder says how far you are when the big stop is counted', () => {
  const [one] = plan({
    tasks: [task({ goalId: 'g', remindAt: '19:00' })],
    milestones: [stop({ id: 'done', completedAt: 'x', target: 5, progress: 5 }), stop({ target: 50, progress: 18 })],
  });
  assert.match(one.body, /You're at 18 of 50\./);
});

test('version 2 phones get the goal map without losing anything', async () => {
  const db = memoryDb();
  await db.execAsync(`${migrations[0]} ${migrations[1]} PRAGMA user_version = 2;
    INSERT INTO goals VALUES ('g', 'First job', 0, 'x', 'x', NULL, 'my why');
    INSERT INTO tasks VALUES ('t', 'Send 3', 'g', '2027-01-04', NULL, 'x', 'x', NULL, '19:00');`);
  await q.setUpDatabase(db);
  const [saved] = await q.getGoals(db);
  assert.equal(saved.why, 'my why');
  assert.equal(saved.pausedUntil, null);
  assert.equal((await q.getTasks(db))[0].remindAt, '19:00');
  assert.deepEqual(await q.getMilestones(db), []);
});

test('big stops: made with the line, counted, reached, swapped and deleted', async () => {
  const db = await readyDb();
  const one = { id: 'a', goalId: 'g', title: 'CV', position: 0, target: null, proof: '' };
  const two = { id: 'b', goalId: 'g', title: 'Apply', position: 1, target: 50, proof: 'Applied.' };
  await q.saveNewLine(db, { id: 'g', title: 'First job', color: 0, why: '' }, [one, two]);
  await q.setProgress(db, 'b', 18);
  await q.setMilestoneDone(db, 'a', true);
  await q.saveMilestone(db, { ...two, title: 'Apply to 50' });
  let all = await q.getMilestones(db);
  assert.deepEqual(all.map((m) => m.id), ['a', 'b']);
  assert.ok(all[0].completedAt);
  assert.equal(all[1].title, 'Apply to 50');
  assert.equal(all[1].progress, 18, 'editing must not lose the count');

  await q.swapMilestones(db, all[0], all[1]);
  all = await q.getMilestones(db);
  assert.deepEqual(all.map((m) => m.id), ['b', 'a']);
  await q.deleteMilestone(db, 'b');
  assert.equal((await q.getMilestones(db)).length, 1);
});

test('a line that cannot be saved whole is not saved at all', async () => {
  const db = await readyDb();
  const bad = { id: 'a', goalId: 'g', title: null as unknown as string, position: 0, target: null, proof: '' };
  await assert.rejects(q.saveNewLine(db, { id: 'g', title: 'x', color: 0, why: '' }, [bad]));
  assert.deepEqual(await q.getGoals(db), []);
});

test('a detour is offered after two days, for the line waiting longest', () => {
  const other = { ...goal, id: 'h' };
  const today = '2027-01-10';
  const waiting = (goalId: string, dueDate: string) => task({ id: goalId + dueDate, goalId, dueDate });
  assert.equal(lineToDetour([goal], [waiting('g', '2027-01-09')], today), null);
  const found = lineToDetour([goal, other], [waiting('g', '2027-01-08'), waiting('h', '2027-01-06')], today);
  assert.equal(found?.goal.id, 'h');
  assert.equal(found?.days, 4);
  assert.equal(daysBetween('2027-03-20', '2027-04-30'), 41);
});

test('the three detours give new days, and nothing stays behind', async () => {
  const today = '2027-01-10';
  const tasks = [
    task({ id: 'b', goalId: 'g', dueDate: '2027-01-08' }),
    task({ id: 'a', goalId: 'g', dueDate: '2027-01-06' }),
    task({ id: 'later', goalId: 'g', dueDate: '2027-01-12' }),
    task({ id: 'done', goalId: 'g', dueDate: '2027-01-05', completedAt: 'x' }),
    task({ id: 'other', goalId: null, dueDate: '2027-01-05' }),
  ];
  const waiting = waitingStops(tasks, 'g', today);
  assert.deepEqual(waiting.map((t) => t.id), ['a', 'b']);
  assert.deepEqual(oneADay(waiting, today), [{ id: 'a', dueDate: '2027-01-11' }, { id: 'b', dueDate: '2027-01-12' }]);
  assert.equal(smallerStep(waiting, today, 'Just 1')[0].title, 'Just 1');
  assert.equal(smallerStep(waiting, today, 'Just 1')[1].title, undefined);
  assert.deepEqual(pauseUntil(tasks, 'g', '2027-01-17').map((m) => m.id).sort(), ['a', 'b', 'later']);

  const db = await readyDb();
  await q.saveGoal(db, { id: 'g', title: 'x', color: 0, why: '' });
  for (const t of tasks.slice(0, 2)) await q.saveTask(db, t);
  await q.takeDetour(db, 'g', smallerStep(waiting, today, 'Just 1'), '2027-01-17');
  const saved = await q.getTasks(db);
  assert.deepEqual(saved.map((t) => [t.title, t.dueDate]), [['Just 1', '2027-01-11'], ['x', '2027-01-12']]);
  assert.equal((await q.getGoals(db))[0].pausedUntil, '2027-01-17');
});

test('lines are drawn through their stops', () => {
  assert.equal(pathDown([{ x: 0, y: 0 }, { x: 0, y: 50 }]), 'M0 0 L0 50');
  assert.equal(pathDown([{ x: 0, y: 0 }, { x: 40, y: 100 }]), 'M0 0 L0 30 L40 70 L40 100');
  assert.equal(pathAcross([{ x: 0, y: 0 }, { x: 100, y: 40 }]), 'M0 0 L30 0 L70 40 L100 40');
  const [first, second] = [lane(0, 2, 40, 300), lane(1, 2, 40, 300)];
  assert.equal(first.stops(3).at(-1)!.y, second.startY, 'a pair of lines changes places');
  assert.equal(lane(2, 3, 40, 300).stops(3).at(-1)!.y, lane(2, 3, 40, 300).startY, 'a line alone stays straight');
  assert.equal(first.stops(5).at(-1)!.x, 300);
});

test('every ready-made route exists in both languages with the same stops', () => {
  assert.equal(templates.en.length, templates.ar.length);
  templates.en.forEach((route, i) => {
    const arabic = templates.ar[i];
    assert.equal(arabic.key, route.key);
    assert.deepEqual(arabic.stops.map((s) => s.target), route.stops.map((s) => s.target), route.key);
    for (const { title, why, stops } of [route, arabic]) {
      assert.ok(title.length <= 40 && why && stops.length >= 3, route.key);
      assert.ok(stops.every((s) => s.title && s.title.length <= 60 && s.proof), route.key);
    }
  });
});
