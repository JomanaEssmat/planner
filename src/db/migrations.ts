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
];
