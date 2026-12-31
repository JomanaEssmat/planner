# The database

It is a small file on the phone (SQLite), so the app works without internet.

```mermaid
erDiagram
  goals ||--o{ tasks : "has"
  goals {
    text id PK
    text title
    integer color "0 to 4, its place in the style's colours"
  }
  tasks {
    text id PK
    text title
    text goal_id FK "empty when it is on no line"
    text due_date "the day, like 2027-01-04"
    text completed_at "empty until it is done"
  }
  settings {
    text key PK
    text value
  }
```

`goals` and `tasks` also have `created_at`, `updated_at` and `deleted_at`.
The app says "line" for a goal and "stop" for a task.

## Why it is made this way

- **One goal has many tasks.** The task remembers its goal, so the name is written once.
- **The colour is a number.** When the style changes, every line takes its new colour.
- **Deleting only fills `deleted_at`.** A mistake can be undone, and syncing two phones is possible later.
- **A day and a moment are different.** `due_date` is only a day. `completed_at` is an exact time.

## How to change it

Add a new step at the end of the list in `src/db/migrations.ts`. Never edit an old step.
The phone runs only the new steps and keeps its data.

## Coming later

| Version | What is added |
| --- | --- |
| Reminders | `tasks.remind_at`, `goals.why` |
| Goal map | `milestones`: the big stops of a goal |
| Habits | `habits`, `habit_days` |
| Proof | `tasks.proof`: the CV line for something you finished |
