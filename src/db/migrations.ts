// The shape of the database, one step at a time.
//
// RULE: never edit a step that is already on your phone. To change the database,
// add a new step at the end. The phone remembers which steps it has done
// (in PRAGMA user_version) and runs only the new ones, so your data is kept.

export const migrations: string[] = [
  // Step 1: lines (goals), stops (tasks) and settings.
  `
  CREATE TABLE goals (
    id         TEXT PRIMARY KEY NOT NULL,
    title      TEXT NOT NULL,
    color      INTEGER NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    deleted_at TEXT
  );

  CREATE TABLE tasks (
    id           TEXT PRIMARY KEY NOT NULL,
    title        TEXT NOT NULL,
    goal_id      TEXT REFERENCES goals(id),
    due_date     TEXT NOT NULL,
    completed_at TEXT,
    created_at   TEXT NOT NULL,
    updated_at   TEXT NOT NULL,
    deleted_at   TEXT
  );

  CREATE INDEX tasks_by_date ON tasks (due_date);
  CREATE INDEX tasks_by_goal ON tasks (goal_id);

  CREATE TABLE settings (
    key   TEXT PRIMARY KEY NOT NULL,
    value TEXT NOT NULL
  );
  `,

  // Step 2: reminders. A stop can have a time, and a line can have a reason.
  `
  ALTER TABLE tasks ADD COLUMN remind_at TEXT;
  ALTER TABLE goals ADD COLUMN why TEXT NOT NULL DEFAULT '';
  `,

  // Step 3: the goal map. Each line has big stops (milestones), and a line can be paused.
  `
  CREATE TABLE milestones (
    id           TEXT PRIMARY KEY NOT NULL,
    goal_id      TEXT NOT NULL REFERENCES goals(id),
    title        TEXT NOT NULL,
    position     INTEGER NOT NULL,
    target       INTEGER,
    progress     INTEGER NOT NULL DEFAULT 0,
    proof        TEXT NOT NULL DEFAULT '',
    completed_at TEXT,
    created_at   TEXT NOT NULL,
    updated_at   TEXT NOT NULL,
    deleted_at   TEXT
  );

  CREATE INDEX milestones_by_goal ON milestones (goal_id);

  ALTER TABLE goals ADD COLUMN paused_until TEXT;
  `,

  // Step 4: habits, the days they were done, and the weekly review.
  `
  CREATE TABLE habits (
    id         TEXT PRIMARY KEY NOT NULL,
    title      TEXT NOT NULL,
    goal_id    TEXT REFERENCES goals(id),
    weekdays   TEXT NOT NULL,
    remind_at  TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    deleted_at TEXT
  );

  CREATE TABLE habit_days (
    habit_id TEXT NOT NULL REFERENCES habits(id),
    day      TEXT NOT NULL,
    PRIMARY KEY (habit_id, day)
  );

  CREATE TABLE reviews (
    week_start TEXT PRIMARY KEY NOT NULL,
    went_well  TEXT NOT NULL,
    was_hard   TEXT NOT NULL,
    focus      TEXT NOT NULL,
    task_id    TEXT REFERENCES tasks(id),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  `,

  // Step 5: notes on a stop.
  `
  ALTER TABLE tasks ADD COLUMN notes TEXT NOT NULL DEFAULT '';
  `,
];
