// The app's memory while it is open. It reads everything from the database once,
// and every change goes to the database first, then is read back.
// Any screen can use it with: const { tasks, saveTask } = useApp();

import * as Crypto from 'expo-crypto';
import { getCalendars, getLocales } from 'expo-localization';
import { useSQLiteContext } from 'expo-sqlite';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import * as q from '@/db/queries';
import { strings, type Language, type Strings } from '@/i18n/strings';
import { textOn } from '@/logic/colors';
import { addDays, dayKey, fromKey } from '@/logic/dates';
import { looks, noLineColor, type Look, type StyleName } from '@/theme/styles';

type Saved = { goals: q.Goal[]; tasks: q.Task[]; settings: Record<string, string> };

type AppData = {
  goals: q.Goal[];
  tasks: q.Task[];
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
  dayName: (key: string) => string;

  saveTask: (task: { id?: string; title: string; goalId: string | null; dueDate: string }) => Promise<void>;
  setTaskDone: (id: string, done: boolean) => Promise<void>;
  moveToTomorrow: (id: string) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  saveGoal: (goal: { id?: string; title: string; color: number }) => Promise<string>;
  deleteGoal: (id: string) => Promise<void>;
  setLanguage: (language: Language) => Promise<void>;
  setStyle: (style: StyleName) => Promise<void>;
};

const Context = createContext<AppData | null>(null);

export function useApp() {
  const data = useContext(Context);
  if (!data) throw new Error('useApp must be used inside AppProvider');
  return data;
}

async function readAll(db: q.Db): Promise<Saved> {
  return { goals: await q.getGoals(db), tasks: await q.getTasks(db), settings: await q.getSettings(db) };
}

export function AppProvider({ children, onReady }: { children: ReactNode; onReady: () => void }) {
  const db = useSQLiteContext();
  const today = useToday();
  const [saved, setSaved] = useState<Saved | null>(null);
  const [problem, setProblem] = useState<unknown>(null);

  useEffect(() => {
    readAll(db).then(setSaved, setProblem);
  }, [db]);

  const ready = saved !== null;
  useEffect(() => {
    if (ready) onReady();
  }, [ready, onReady]);

  if (problem) throw problem;
  if (!saved) return null;

  // Runs a change, then reads the database again so the screens show the truth.
  async function change<T>(work: Promise<T>): Promise<T> {
    const result = await work;
    setSaved(await readAll(db));
    return result;
  }

  const { goals, tasks, settings } = saved;
  const phoneLanguage: Language = getLocales()[0]?.languageCode === 'ar' ? 'ar' : 'en';
  const language: Language =
    settings.language === 'ar' || settings.language === 'en' ? settings.language : phoneLanguage;
  const styleName: StyleName =
    settings.style && settings.style in looks ? (settings.style as StyleName) : 'energetic';
  const look = looks[styleName];
  const t = strings[language];

  const data: AppData = {
    goals,
    tasks,
    today,
    firstWeekday: (getCalendars()[0]?.firstWeekday ?? 1) - 1,

    language,
    t,
    rtl: language === 'ar',
    styleName,
    look,
    on: (background) => textOn(background, look.ink),
    goalOf: (task) => goals.find((goal) => goal.id === task.goalId),
    colorOf: (goal) => (goal ? look.lines[goal.color % look.lines.length] : noLineColor),
    dayName: (key) => {
      if (key === today) return t.today;
      if (key === addDays(today, 1)) return t.tomorrow;
      const date = fromKey(key);
      return t.date(t.weekdays[date.getDay()], date.getDate(), t.months[date.getMonth()]);
    },

    saveTask: ({ id = Crypto.randomUUID(), ...task }) => change(q.saveTask(db, { id, ...task })),
    setTaskDone: (id, done) => change(q.setTaskDone(db, id, done)),
    moveToTomorrow: (id) => change(q.moveTask(db, id, addDays(today, 1))),
    deleteTask: (id) => change(q.deleteTask(db, id)),
    saveGoal: ({ id = Crypto.randomUUID(), ...goal }) => change(q.saveGoal(db, { id, ...goal }).then(() => id)),
    deleteGoal: (id) => change(q.deleteGoal(db, id)),
    setLanguage: (value) => change(q.saveSetting(db, 'language', value)),
    setStyle: (value) => change(q.saveSetting(db, 'style', value)),
  };

  return <Context.Provider value={data}>{children}</Context.Provider>;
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
