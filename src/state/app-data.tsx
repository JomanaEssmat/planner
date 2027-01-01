// The app's memory while it is open. It reads everything from the database once,
// and every change goes to the database first, then is read back.
// Any screen can use it with: const { tasks, saveTask } = useApp();

import * as Crypto from 'expo-crypto';
import { getCalendars, getLocales } from 'expo-localization';
import { useSQLiteContext } from 'expo-sqlite';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import * as backup from '@/db/backup';
import * as q from '@/db/queries';
import { strings, type Language, type Strings } from '@/i18n/strings';
import { textOn } from '@/logic/colors';
import { addDays, dayKey, fromKey, readTime } from '@/logic/dates';
import type { Move } from '@/logic/detour';
import { hereOn, planReminders } from '@/logic/reminders';
import { askPermission, readPermission, sendTest, setReminders, type Permission } from '@/reminders/phone';
import { looks, noLineColor, type Look, type StyleName } from '@/theme/styles';

type Daily = { on: boolean; time: string };

type NewStop = { title: string; target: number | null; proof: string };

// The last thing that was deleted, while it can still be brought back.
type Deleted = { table: q.Deletable; id: string; title: string };

type Saved = {
  goals: q.Goal[];
  tasks: q.Task[];
  milestones: q.Milestone[];
  habits: q.Habit[];
  habitDays: q.HabitDay[];
  reviews: q.Review[]; // newest first
  settings: Record<string, string>;
};

type AppData = Omit<Saved, 'settings'> & {
  isNew: boolean; // true until the welcome questions are answered or skipped
  today: string;
  firstWeekday: number;

  language: Language;
  t: Strings; // the words in the chosen language
  rtl: boolean; // true when the app reads from right to left
  styleName: StyleName;
  look: Look; // the colours of the chosen style
  on: (background: string) => string; // text colour that can be read on a background
  goalOf: (task: q.Task) => q.Goal | undefined;
  colorOf: (goal: q.Goal | undefined) => string;
  bigStopsOf: (goalId: string) => q.Milestone[];
  hereOf: (goalId: string | null | undefined) => q.Milestone | undefined; // the big stop a line is at now
  dayName: (key: string) => string;
  timeName: (time: string) => string;

  morning: Daily;
  evening: Daily;
  weekly: Daily;
  permission: Permission; // does the phone let us send reminders?
  allowReminders: () => Promise<Permission>;
  setDaily: (which: 'morning' | 'evening' | 'weekly', daily: Daily) => Promise<void>;
  testReminder: () => Promise<void>;

  saveTask: (task: { id?: string; title: string; goalId: string | null; dueDate: string; remindAt: string | null; notes: string }) => Promise<void>;
  setTaskDone: (id: string, done: boolean) => Promise<void>;
  moveToTomorrow: (id: string) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  saveGoal: (goal: { id?: string; title: string; color: number; why: string }, stops?: NewStop[]) => Promise<string>;
  deleteGoal: (id: string) => Promise<void>;
  saveBigStop: (stop: NewStop & { id?: string; goalId: string; position: number }) => Promise<void>;
  setProgress: (id: string, progress: number) => Promise<void>;
  setBigStopDone: (id: string, done: boolean) => Promise<void>;
  saveProof: (id: string, proof: string) => Promise<void>;
  swapBigStops: (a: q.Milestone, b: q.Milestone) => Promise<void>;
  deleteBigStop: (id: string) => Promise<void>;
  takeDetour: (goalId: string, moves: Move[], pausedUntil: string | null) => Promise<void>;
  saveHabit: (habit: { id?: string; title: string; goalId: string | null; weekdays: string; remindAt: string | null }) => Promise<void>;
  setHabitDay: (id: string, day: string, done: boolean) => Promise<void>;
  deleteHabit: (id: string) => Promise<void>;
  deleted: Deleted | null;
  undoDelete: () => Promise<void>;
  forgetDeleted: () => void;
  saveReview: (review: Omit<q.Review, 'taskId'>, focusDay: string) => Promise<void>;
  setLanguage: (language: Language) => Promise<void>;
  setStyle: (style: StyleName) => Promise<void>;
  finishWelcome: (style?: StyleName) => Promise<void>;
  makeCopy: () => Promise<string>;
  openFile: (file: backup.Opened) => Promise<Awaited<ReturnType<typeof backup.addOldApp>> | null>;
};

const Context = createContext<AppData | null>(null);

export function useApp() {
  const data = useContext(Context);
  if (!data) throw new Error('useApp must be used inside AppProvider');
  return data;
}

async function readAll(db: q.Db): Promise<Saved> {
  return {
    goals: await q.getGoals(db),
    tasks: await q.getTasks(db),
    milestones: await q.getMilestones(db),
    habits: await q.getHabits(db),
    habitDays: await q.getHabitDays(db),
    reviews: await q.getReviews(db),
    settings: await q.getSettings(db),
  };
}

// Turns the saved settings into choices, with a sensible answer when nothing was chosen yet.
function readChoices(settings: Record<string, string>) {
  const phoneLanguage: Language = getLocales()[0]?.languageCode === 'ar' ? 'ar' : 'en';
  const language: Language =
    settings.language === 'ar' || settings.language === 'en' ? settings.language : phoneLanguage;
  const styleName: StyleName =
    settings.style && settings.style in looks ? (settings.style as StyleName) : 'energetic';
  const morning: Daily = { on: settings.morning_on === '1', time: settings.morning ?? '08:30' };
  const evening: Daily = { on: settings.evening_on === '1', time: settings.evening ?? '21:00' };
  const weekly: Daily = { on: settings.weekly_on === '1', time: settings.weekly ?? '18:00' };
  return { language, styleName, morning, evening, weekly };
}

export function AppProvider({ children, onReady }: { children: ReactNode; onReady: () => void }) {
  const db = useSQLiteContext();
  const today = useToday();
  const [saved, setSaved] = useState<Saved | null>(null);
  const [problem, setProblem] = useState<unknown>(null);
  const [deleted, setDeleted] = useState<Deleted | null>(null);
  const [permission, setPermission] = usePermission();

  useEffect(() => {
    readAll(db).then(setSaved, setProblem);
  }, [db]);

  const ready = saved !== null;
  useEffect(() => {
    if (ready) onReady();
  }, [ready, onReady]);

  // Whenever something changes, and every new day, give the phone a fresh list of reminders.
  useEffect(() => {
    if (!saved || permission !== 'yes') return;
    const { language, styleName, morning, evening, weekly } = readChoices(saved.settings);
    const list = planReminders({
      ...saved,
      firstWeekday: readFirstWeekday(),
      t: strings[language],
      styleName,
      morning: morning.on ? morning.time : null,
      evening: evening.on ? evening.time : null,
      weekly: weekly.on ? weekly.time : null,
      now: new Date(),
    });
    setReminders(list).catch((error) => console.warn('Could not set the reminders:', error));
  }, [saved, today, permission]);

  if (problem) throw problem;
  if (!saved) return null;

  // Runs a change, then reads the database again so the screens show the truth.
  async function change<T>(work: Promise<T>): Promise<T> {
    const result = await work;
    setSaved(await readAll(db));
    return result;
  }

  // Deletes something, and remembers it so the undo bar can bring it back.
  async function remove(table: q.Deletable, id: string, list: { id: string; title: string }[], work: Promise<void>) {
    await change(work);
    setDeleted({ table, id, title: list.find((item) => item.id === id)?.title ?? '' });
  }

  const { settings, ...lists } = saved;
  const { goals, tasks, milestones, habits } = lists;
  const { language, styleName, morning, evening, weekly } = readChoices(settings);
  const look = looks[styleName];
  const t = strings[language];

  const data: AppData = {
    ...lists,
    isNew: !settings.welcomed && !settings.style && goals.length + tasks.length + habits.length === 0,
    today,
    firstWeekday: readFirstWeekday(),

    language,
    t,
    rtl: language === 'ar',
    styleName,
    look,
    on: (background) => textOn(background, look.ink),
    goalOf: (task) => goals.find((goal) => goal.id === task.goalId),
    colorOf: (goal) => (goal ? look.lines[goal.color % look.lines.length] : noLineColor),
    bigStopsOf: (goalId) => milestones.filter((stop) => stop.goalId === goalId),
    hereOf: (goalId) => hereOn(milestones, goalId),
    dayName: (key) => {
      if (key === today) return t.today;
      if (key === addDays(today, 1)) return t.tomorrow;
      const date = fromKey(key);
      return t.date(t.weekdays[date.getDay()], date.getDate(), t.months[date.getMonth()]);
    },

    timeName: (time) => readTime(time, t.am, t.pm, getCalendars()[0]?.uses24hourClock ?? false),

    morning,
    evening,
    weekly,
    permission,
    allowReminders: async () => {
      const answer = await askPermission();
      setPermission(answer);
      return answer;
    },
    setDaily: (which, { on, time }) =>
      change(q.saveSetting(db, which, time).then(() => q.saveSetting(db, `${which}_on`, on ? '1' : '0'))),
    testReminder: () => sendTest(t.testTitle, t.testBody),

    saveTask: ({ id = Crypto.randomUUID(), ...task }) => change(q.saveTask(db, { id, ...task })),
    setTaskDone: (id, done) => change(q.setTaskDone(db, id, done)),
    moveToTomorrow: (id) => change(q.moveTask(db, id, addDays(today, 1))),
    deleteTask: (id) => remove('tasks', id, tasks, q.deleteTask(db, id)),
    saveGoal: ({ id = Crypto.randomUUID(), ...goal }, stops = []) => {
      const bigStops = stops.map((stop, position) => ({ id: Crypto.randomUUID(), goalId: id, position, ...stop }));
      return change(q.saveNewLine(db, { id, ...goal }, bigStops).then(() => id));
    },
    deleteGoal: (id) => remove('goals', id, goals, q.deleteGoal(db, id)),
    saveBigStop: ({ id = Crypto.randomUUID(), ...stop }) => change(q.saveMilestone(db, { id, ...stop })),
    setProgress: (id, progress) => change(q.setProgress(db, id, progress)),
    setBigStopDone: (id, done) => change(q.setMilestoneDone(db, id, done)),
    saveProof: (id, proof) => change(q.saveProof(db, id, proof)),
    swapBigStops: (a, b) => change(q.swapMilestones(db, a, b)),
    deleteBigStop: (id) => remove('milestones', id, milestones, q.deleteMilestone(db, id)),
    takeDetour: (goalId, moves, pausedUntil) => change(q.takeDetour(db, goalId, moves, pausedUntil)),
    setLanguage: (value) => change(q.saveSetting(db, 'language', value)),
    setStyle: (value) => change(q.saveSetting(db, 'style', value)),
    saveHabit: ({ id = Crypto.randomUUID(), ...habit }) => change(q.saveHabit(db, { id, ...habit })),
    setHabitDay: (id, day, done) => change(q.setHabitDay(db, id, day, done)),
    deleteHabit: (id) => remove('habits', id, habits, q.deleteHabit(db, id)),
    deleted,
    undoDelete: async () => {
      if (!deleted) return;
      setDeleted(null);
      await change(q.restore(db, deleted.table, deleted.id));
    },
    forgetDeleted: () => setDeleted(null),
    saveReview: (review, dueDate) => change(q.saveReview(db, review, { newId: Crypto.randomUUID(), dueDate })),
    finishWelcome: async (style) => {
      if (style) await q.saveSetting(db, 'style', style);
      await change(q.saveSetting(db, 'welcomed', '1'));
    },
    makeCopy: () => backup.makeCopy(db),
    openFile: (file) => {
      setDeleted(null);
      return file.kind === 'old'
        ? change(backup.addOldApp(db, file.data, today, t.oldWinsLine))
        : change(backup.openCopy(db, file.copy).then(() => null));
    },
  };

  return <Context.Provider value={data}>{children}</Context.Provider>;
}

// The phone's first day of the week. 0 is Sunday, 6 is Saturday.
const readFirstWeekday = () => (getCalendars()[0]?.firstWeekday ?? 1) - 1;

// Reads the phone's permission when the app opens, and again after a visit to Settings.
function usePermission() {
  const state = useState<Permission>('unasked');
  const setPermission = state[1];

  useEffect(() => {
    const check = () => {
      readPermission().then(setPermission, (error) => console.warn('Could not read the permission:', error));
    };
    check();
    const opened = AppState.addEventListener('change', (now) => {
      if (now === 'active') check();
    });
    return () => opened.remove();
  }, [setPermission]);

  return state;
}

// The current day. It changes at midnight, and when the app is opened again.
function useToday() {
  const [today, setToday] = useState(() => dayKey(new Date()));

  useEffect(() => {
    const check = () => setToday(dayKey(new Date()));
    const timer = setInterval(check, 30_000);
    const opened = AppState.addEventListener('change', check);
    return () => {
      clearInterval(timer);
      opened.remove();
    };
  }, []);

  return today;
}
