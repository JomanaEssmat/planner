// Run with: npm test
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';

import { addOldApp, makeCopy, openCopy, readFile } from '../db/backup.ts';
import * as q from '../db/queries.ts';
import { strings } from '../i18n/strings.ts';
import { migrations } from '../db/migrations.ts';
import { quiz, styleFrom } from '../i18n/quiz.ts';
import { templates } from '../i18n/templates.ts';
import { looks } from '../theme/styles.ts';
import { contrast, lighter, textOn } from './colors.ts';
import { addDays, dayKey, fromKey, momentOf, monthGrid, nextRoundHour, readTime } from './dates.ts';
import { MOST_REMINDERS, planReminders } from './reminders.ts';
import { daysBetween, lineToDetour, oneADay, pauseUntil, smallerStep, waitingStops } from './detour.ts';
import { EVERY_DAY, habitWeek, habitsOn } from './habits.ts';
import { MOST_STOPS, helpMessage } from './help.ts';
import { linksIn } from './links.ts';
import { lane, pathAcross, pathDown } from './route.ts';
import { badgeLetter, planToday, stopsOn } from './today.ts';
import { weekOf, weekSummary, weekToReview } from './week.ts';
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
  id: 'x', title: 'x', goalId: null, dueDate: '2027-01-04', remindAt: null, notes: '', completedAt: null, createdAt: '', ...over,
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
  await q.saveTask(db, { id: 't', title: 'Read', goalId: null, dueDate: '2027-01-04', remindAt: null, notes: '' });
  await q.setUpDatabase(db);
  assert.equal((await q.getTasks(db)).length, 1);
});

test('a task can be added, edited, moved, finished, reopened and deleted', async () => {
  const db = await readyDb();
  await q.saveGoal(db, { id: 'g', title: 'First job', color: 0, why: '' });
  await q.saveTask(db, { id: 't', title: 'Send 3', goalId: 'g', dueDate: '2027-01-04', remindAt: null, notes: '' });
  await q.setTaskDone(db, 't', true);
  await q.saveTask(db, { id: 't', title: "Send 5 'today'", goalId: 'g', dueDate: '2027-01-04', remindAt: null, notes: '' });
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
  await q.saveTask(db, { id: 't', title: 'Page 1', goalId: 'g', dueDate: '2027-01-04', remindAt: null, notes: '' });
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
  await q.saveTask(db, { id: 't', title: 'Send 3', goalId: 'g', dueDate: '2027-01-04', remindAt: '19:00', notes: '' });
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
    tasks: [], goals: [goal], milestones: [], habits: [], habitDays: [], reviews: [], firstWeekday: 6,
    t: strings.en, styleName: 'calm', morning: null, evening: null, weekly: null, now: momentOf('2027-01-04', '12:00'), ...over,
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

const habit = (over: Partial<q.Habit>): q.Habit => ({
  id: 'h', title: 'Read', goalId: null, weekdays: EVERY_DAY, remindAt: null, createdAt: fromKey('2026-12-01').toISOString(), ...over,
});
const week = weekOf('2027-01-04', 6); // Saturday 2 January to Friday 8 January

test('a week starts on the day the phone says', () => {
  assert.deepEqual([week[0], week[6]], ['2027-01-02', '2027-01-08']);
  assert.equal(weekOf('2027-01-04', 0)[0], '2027-01-03');
  assert.equal(weekOf('2027-01-04', 1)[0], '2027-01-04');
  assert.equal(weekOf('2027-01-02', 6)[0], '2027-01-02');
  assert.equal(weekOf('2027-01-01', 6)[0], '2026-12-26', 'a week can cross the year');
});

test('a habit shows on its days, and rests when its line is paused', () => {
  const monday = habit({ weekdays: '1', goalId: 'g' });
  assert.equal(habitsOn([monday], [goal], '2027-01-04').length, 1);
  assert.equal(habitsOn([monday], [goal], '2027-01-05').length, 0);
  assert.equal(habitsOn([monday], [{ ...goal, pausedUntil: '2027-01-11' }], '2027-01-04').length, 0);
  assert.equal(habitsOn([monday], [{ ...goal, pausedUntil: '2027-01-11' }], '2027-01-11').length, 1);
});

test('a new habit is not counted for the days before it was made', () => {
  const made = habit({ createdAt: fromKey('2027-01-06').toISOString() });
  assert.equal(habitWeek(made, week, []).length, 3);
  const early = habitWeek(made, week, [{ habitId: 'h', day: '2027-01-05' }, { habitId: 'other', day: '2027-01-06' }]);
  assert.deepEqual(early.map((d) => d.done), [true, false, false, false]);
});

test('habit reminders ring on their days until the habit is done', () => {
  const list = plan({ habits: [habit({ weekdays: '15', remindAt: '19:00', goalId: 'g' })], habitDays: [{ habitId: 'h', day: '2027-01-04' }] });
  assert.deepEqual(list.map((r) => dayKey(r.at)), ['2027-01-08', '2027-01-11', '2027-01-15']);
  assert.match(list[0].body, /To support myself/);
});

test('the weekly review rings on the last day of the week, unless it is written', () => {
  const list = plan({ weekly: '18:00' });
  assert.deepEqual(list.map((r) => dayKey(r.at)), ['2027-01-08', '2027-01-15']);
  const written = { weekStart: '2027-01-02', wentWell: 'x', wasHard: '', focus: '', taskId: null };
  assert.deepEqual(plan({ weekly: '18:00', reviews: [written] }).map((r) => dayKey(r.at)), ['2027-01-15']);
});

test('the week is counted, and offered only around its end', () => {
  const done = fromKey('2027-01-05').toISOString();
  const saved = {
    goals: [goal],
    tasks: [task({ id: 'a', goalId: 'g', completedAt: done }), task({ id: 'b', completedAt: fromKey('2027-01-09').toISOString() }), task({ id: 'c' })],
    milestones: [stop({ completedAt: done })],
    habits: [habit({})],
    habitDays: [{ habitId: 'h', day: '2027-01-03' }],
  };
  const sum = weekSummary(saved, week);
  assert.deepEqual([sum.stops, sum.bigStops.length, sum.habitsDone, sum.habitsAll], [1, 1, 1, 7]);
  assert.deepEqual(sum.lines.map((line) => line.stops), [2]);

  const offer = (today: string, reviews: q.Review[] = []) => weekToReview(saved, reviews, today, 6);
  assert.equal(offer('2027-01-07'), null);
  assert.equal(offer('2027-01-08'), '2027-01-02');
  assert.equal(offer('2027-01-10'), '2027-01-02');
  assert.equal(offer('2027-01-11'), null);
  assert.equal(offer('2027-01-08', [{ weekStart: '2027-01-02', wentWell: 'x', wasHard: '', focus: '', taskId: null }]), null);
  assert.equal(weekToReview({ ...saved, tasks: [], milestones: [], habitDays: [] }, [], '2027-01-08', 6), null, 'nothing to look back on');
});

test('the one thing for next week becomes one stop, however often it is saved', async () => {
  const db = await readyDb();
  const answers = { weekStart: '2027-01-02', wentWell: 'x', wasHard: '', focus: 'Call' };
  await q.saveReview(db, answers, { newId: 't1', dueDate: '2027-01-09' });
  await q.saveReview(db, { ...answers, focus: 'Call Sara' }, { newId: 't2', dueDate: '2027-01-09' });
  assert.deepEqual((await q.getTasks(db)).map((t) => [t.id, t.title, t.dueDate]), [['t1', 'Call Sara', '2027-01-09']]);
  await q.saveReview(db, { ...answers, focus: '' }, { newId: 't3', dueDate: '2027-01-09' });
  assert.equal((await q.getTasks(db)).length, 0);
  assert.equal((await q.getReviews(db)).length, 1);
  await q.saveReview(db, answers, { newId: 't4', dueDate: '2027-01-09' });
  await q.setTaskDone(db, 't4', true);
  await q.saveReview(db, { ...answers, focus: '' }, { newId: 't5', dueDate: '2027-01-09' });
  assert.equal((await q.getTasks(db)).length, 1, 'a stop that was reached stays');
});

test('the questions lead to a style', () => {
  assert.equal(styleFrom(['calm', 'focused', 'calm']), 'calm');
  assert.equal(styleFrom(['calm', 'playful', 'playful']), 'playful');
  assert.equal(styleFrom(['calm', 'focused', 'energetic']), 'focused');
  quiz.en.forEach((question, i) => {
    assert.equal(new Set(question.answers.map((a) => a.style)).size, 4);
    assert.deepEqual(quiz.ar[i].answers.map((a) => a.style), question.answers.map((a) => a.style));
  });
  assert.equal(quiz.ar.length, quiz.en.length);
});

async function fullDb() {
  const db = await readyDb();
  await q.saveNewLine(db, { id: 'g', title: 'أول شغل', color: 1, why: "it's mine" }, [{ id: 'm', goalId: 'g', title: 'CV', position: 0, target: 5, proof: 'p' }]);
  await q.setProgress(db, 'm', 3);
  await q.saveTask(db, { id: 't', title: 'Send', goalId: 'g', dueDate: '2027-01-04', remindAt: '19:00', notes: '' });
  await q.saveHabit(db, { id: 'h', title: 'Read', goalId: 'g', weekdays: '135', remindAt: null });
  await q.setHabitDay(db, 'h', '2027-01-04', true);
  await q.setHabitDay(db, 'h', '2027-01-04', true);
  await q.saveReview(db, { weekStart: '2027-01-02', wentWell: 'x', wasHard: '', focus: 'Call' }, { newId: 'f', dueDate: '2027-01-09' });
  await q.saveSetting(db, 'welcomed', '1');
  return db;
}
const everything = async (db: q.Db) => [
  await q.getGoals(db), await q.getMilestones(db), await q.getTasks(db), await q.getHabits(db),
  await q.getHabitDays(db), await q.getReviews(db), await q.getSettings(db),
];

test('a saved copy opens on another phone exactly as it was', async () => {
  const first = await fullDb();
  const file = readFile(await makeCopy(first));
  assert.ok(typeof file === 'object' && file.kind === 'copy');
  const second = await readyDb();
  await q.saveTask(second, { id: 'z', title: 'Other', goalId: null, dueDate: '2027-01-04', remindAt: null, notes: '' });
  await openCopy(second, file.copy);
  assert.deepEqual(await everything(second), await everything(first));
});

test('a broken copy changes nothing', async () => {
  const db = await fullDb();
  const before = await everything(db);
  const file = readFile(await makeCopy(db));
  assert.ok(typeof file === 'object' && file.kind === 'copy');
  file.copy.tables.tasks[0].title = null;
  await assert.rejects(openCopy(db, file.copy));
  assert.deepEqual(await everything(db), before);
});

test('other files are refused', async () => {
  for (const text of ['', 'hello', '[]', 'null', '{}', '{"app":"swervo"}', '{"app":"swervo","version":4,"tables":{"goals":[{"id":{}}]}}', '{"goals":[1],"tasks":[],"achievements":[]}']) {
    assert.equal(readFile(text), 'unknown', text);
  }
  const copy = JSON.parse(await makeCopy(await readyDb()));
  assert.equal(readFile(JSON.stringify({ ...copy, version: 99 })), 'newer');
});

test('a copy from version 3 of the database opens too', async () => {
  const copy = JSON.parse(await makeCopy(await fullDb()));
  for (const table of ['habits', 'habit_days', 'reviews']) delete copy.tables[table];
  const file = readFile(JSON.stringify({ ...copy, version: 3 }));
  assert.ok(typeof file === 'object' && file.kind === 'copy');
  const db = await readyDb();
  await openCopy(db, file.copy);
  assert.equal((await q.getGoals(db)).length, 1);
});

test('the old app comes in once, next to what is already here', async () => {
  const at = '2026-11-05T10:00:00.000Z';
  const text = JSON.stringify({ app: 'level-up-2027', exportedAt: at, data: {
    goals: [{ id: 'g1', title: 'Get a job', why: 'Freedom', emoji: 'x', createdAt: at, milestones: [{ id: 'm1', title: 'CV', done: true, doneAt: at }, { id: 'm2', title: 'Apply', done: false }] }],
    tasks: [
      { id: 't1', title: 'Write', date: '2026-11-06', goalId: 'g1', done: true, doneAt: at, createdAt: at },
      { id: 't2', title: 'Someday', date: null, goalId: 'gone', done: false, createdAt: at },
      { id: 't3', title: '  ', date: null, goalId: null, done: false, createdAt: at },
    ],
    achievements: [{ id: 'a1', type: 'project', title: 'Planner', date: '2026-10-01', fields: { stack: 'React', problem: 'keeps goals alive' } }],
    xpEvents: [], vision: {}, settings: {}, deleted: {},
  } });
  const file = readFile(text);
  assert.ok(typeof file === 'object' && file.kind === 'old');
  const db = await fullDb();
  assert.deepEqual(await addOldApp(db, file.data, '2027-01-04', 'Before'), { lines: 2, stops: 2, wins: 2 });
  assert.deepEqual(await addOldApp(db, file.data, '2027-01-04', 'Before'), { lines: 0, stops: 0, wins: 0 });
  const tasks = await q.getTasks(db);
  assert.equal(tasks.find((t) => t.id === 'old-t2')!.dueDate, '2027-01-11');
  assert.equal(tasks.find((t) => t.id === 'old-t2')!.goalId, null);
  assert.equal(tasks.find((t) => t.id === 'old-t1')!.completedAt, at);
  const stops = await q.getMilestones(db);
  assert.equal(stops.find((m) => m.id === 'old-a1')!.proof, 'Built Planner using React: keeps goals alive.');
  assert.equal(dayKey(new Date(stops.find((m) => m.id === 'old-a1')!.completedAt!)), '2026-10-01');
  assert.equal((await q.getGoals(db)).length, 3);
});

test('version 3 phones get habits without losing anything', async () => {
  const db = memoryDb();
  await db.execAsync(`${migrations.slice(0, 3).join('')} PRAGMA user_version = 3;
    INSERT INTO goals VALUES ('g', 'First job', 0, 'x', 'x', NULL, 'why', '2027-01-09');
    INSERT INTO milestones VALUES ('m', 'g', 'CV', 0, 5, 3, 'proof', NULL, 'x', 'x', NULL);`);
  await q.setUpDatabase(db);
  assert.equal((await q.getGoals(db))[0].pausedUntil, '2027-01-09');
  assert.equal((await q.getMilestones(db))[0].progress, 3);
  assert.deepEqual(await q.getHabits(db), []);
});

test('the chat message says what is planned, and leaves out what is finished', () => {
  const goals = [{ id: 'g', title: 'First job', color: 0, why: 'My own flat', pausedUntil: null }];
  const stop = { goalId: 'g', target: null, progress: 0, proof: 'secret proof' };
  const milestones = [
    { ...stop, id: 'm1', title: 'CV', position: 0, completedAt: '2027-01-01T10:00:00.000Z' },
    { ...stop, id: 'm2', title: 'Interviews', position: 1, completedAt: null },
  ];
  const tasks = [
    task({ id: 'a', title: 'Send one', goalId: 'g', notes: 'private note' }),
    task({ id: 'b', title: 'Finished thing', completedAt: '2027-01-04T10:00:00.000Z' }),
    ...Array.from({ length: 12 }, (_, i) => task({ id: `l${i}`, title: `Later ${i}`, dueDate: '2027-01-05' })),
  ];
  const saved = { goals, milestones, tasks, habits: [], habitDays: [] };
  const words = { t: strings.en, dayName: (day: string) => day };
  const message = helpMessage(saved, 'Where do I start?', '2027-01-04', weekOf('2027-01-04', 0), words);

  assert.ok(message.startsWith('Where do I start?'));
  for (const part of ['First job', 'My own flat', 'now: Interviews', 'Send one (First job)']) assert.ok(message.includes(part), part);
  assert.ok(!message.includes('Finished thing') && !message.includes('secret proof') && !message.includes('private note') && !message.includes('My habits'));
  assert.equal(message.match(/Later/g)?.length, MOST_STOPS);
});

test('the chat message works before anything is added, in both languages', () => {
  const nothing = { goals: [], milestones: [], tasks: [], habits: [], habitDays: [] };
  for (const t of [strings.en, strings.ar]) {
    for (const { ask } of t.help.questions) {
      assert.equal(helpMessage(nothing, ask, '2027-01-04', [], { t, dayName: String }), `${ask}\n\n${t.help.end}`);
    }
  }
});

test('version 4 phones get notes without losing anything', async () => {
  const db = memoryDb();
  await db.execAsync(`${migrations.slice(0, 4).join('')} PRAGMA user_version = 4;
    INSERT INTO tasks VALUES ('t', 'Send 3', NULL, '2027-01-04', NULL, 'x', 'x', NULL, '19:00');
    INSERT INTO habits VALUES ('h', 'Read', NULL, '0123456', NULL, 'x', 'x', NULL);`);
  await q.setUpDatabase(db);
  const [saved] = await q.getTasks(db);
  assert.equal(saved.notes, '');
  assert.equal(saved.remindAt, '19:00');
  assert.equal((await q.getHabits(db)).length, 1);

  await q.saveTask(db, { ...saved, notes: 'https://expo.dev' });
  await q.moveTask(db, 't', '2027-01-05');
  assert.equal((await q.getTasks(db))[0].notes, 'https://expo.dev', 'moving a stop keeps its notes');
});

test('a copy from before notes still opens, and a new one keeps them', async () => {
  const first = await readyDb();
  await q.saveTask(first, { id: 't', title: 'Send', goalId: null, dueDate: '2027-01-04', remindAt: null, notes: 'Ask for Mona' });
  const text = await makeCopy(first);
  const old = JSON.parse(text);
  old.version = 4;
  for (const row of old.tables.tasks) delete row.notes;

  for (const [file, notes] of [[text, 'Ask for Mona'], [JSON.stringify(old), '']]) {
    const db = await readyDb();
    const opened = readFile(file);
    assert.ok(typeof opened === 'object' && opened.kind === 'copy');
    await openCopy(db, opened.copy);
    assert.equal((await q.getTasks(db))[0].notes, notes);
  }
});

test('anything deleted can come back as it was', async () => {
  const db = await readyDb();
  await q.saveNewLine(db, { id: 'g', title: 'First job', color: 2, why: 'My own flat' }, [
    { id: 'm', goalId: 'g', title: 'CV', position: 0, target: 5, proof: 'Wrote it.' },
  ]);
  await q.setProgress(db, 'm', 3);
  await q.saveTask(db, { id: 't', title: 'Send', goalId: 'g', dueDate: '2027-01-04', remindAt: '19:00', notes: 'Ask for Mona' });
  await q.saveHabit(db, { id: 'h', title: 'Read', goalId: 'g', weekdays: EVERY_DAY, remindAt: null });
  await q.setHabitDay(db, 'h', '2027-01-03', true);

  const all = async () => [await q.getGoals(db), await q.getMilestones(db), await q.getTasks(db), await q.getHabits(db), await q.getHabitDays(db)];
  const before = await all();
  await q.deleteTask(db, 't');
  await q.deleteMilestone(db, 'm');
  await q.deleteHabit(db, 'h');
  await q.deleteGoal(db, 'g');
  assert.deepEqual((await all()).slice(0, 4), [[], [], [], []]);

  for (const [table, id] of [['tasks', 't'], ['milestones', 'm'], ['habits', 'h'], ['goals', 'g']] as const) await q.restore(db, table, id);
  assert.deepEqual(await all(), before);
});

test('each day of the week shows its own stops', () => {
  const tasks = [
    task({ id: 'late', dueDate: '2027-01-02' }),
    task({ id: 'now', dueDate: '2027-01-04' }),
    task({ id: 'noon', dueDate: '2027-01-06', remindAt: '12:00' }),
    task({ id: 'any', dueDate: '2027-01-06' }),
    task({ id: 'early', dueDate: '2027-01-06', completedAt: fromKey('2027-01-03').toISOString() }),
  ];
  const on = (day: string) => stopsOn(tasks, day, '2027-01-04').map(({ id }) => id);
  assert.deepEqual(on('2027-01-02'), [], 'what was not done is not left behind on its old day');
  assert.deepEqual(on('2027-01-03'), ['early']);
  assert.deepEqual(on('2027-01-04'), ['late', 'now']);
  assert.deepEqual(on('2027-01-05'), []);
  assert.deepEqual(on('2027-01-06'), ['noon', 'any']);
});

test('links in notes', () => {
  const names = (text: string) => linksIn(text).map(({ name }) => name);
  assert.deepEqual(linksIn('See https://www.Expo.dev/docs?a=1#b.'), [{ url: 'https://www.Expo.dev/docs?a=1#b', name: 'Expo.dev' }]);
  assert.deepEqual(linksIn('www.example.com/cv'), [{ url: 'https://www.example.com/cv', name: 'example.com' }]);
  assert.deepEqual(names('الفورم هنا (https://a.com/x)، وكمان http://b.com؟'), ['a.com', 'b.com']);
  assert.deepEqual(names('https://a.com https://a.com'), ['a.com'], 'the same link shows once');
  assert.deepEqual(names('tel:0100 javascript:alert(1) file:///x mona@example.com plain words'), []);
});
