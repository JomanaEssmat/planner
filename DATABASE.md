# The database

It is a small file on the phone (SQLite), so the app works without internet.

```mermaid
erDiagram
  goals ||--o{ tasks : "has"
  goals ||--o{ milestones : "has"
  goals ||--o{ habits : "has"
  habits ||--o{ habit_days : "is done on"
  tasks |o--o| reviews : "next week's one thing"
  goals {
    text id PK
    text title
    integer color "0 to 4, its place in the style's colours"
    text why "the reason, shown in reminders"
    text paused_until "the day a paused line starts again, or empty"
  }
  milestones {
    text id PK
    text goal_id FK
    text title
    integer position "its place on the line"
    integer target "a number to count to, like 50, or empty"
    integer progress "how far the count is"
    text proof "the CV line"
    text completed_at "empty until it is reached"
  }
  tasks {
    text id PK
    text title
    text goal_id FK "empty when it is on no line"
    text due_date "the day, like 2027-01-04"
    text remind_at "the time, like 19:00, or empty"
    text notes "a link or details, or empty"
    text completed_at "empty until it is done"
  }
  habits {
    text id PK
    text title
    text goal_id FK "empty when it is on no line"
    text weekdays "the days it is on"
    text remind_at "the time, like 21:00, or empty"
  }
  habit_days {
    text habit_id PK "together with day"
    text day PK "a day it was done"
  }
  reviews {
    text week_start PK "the first day of the week"
    text went_well
    text was_hard
    text focus "one thing for next week"
    text task_id FK "the stop made from it"
  }
  settings {
    text key PK
    text value
  }
```

`goals`, `milestones`, `tasks` and `habits` also have `created_at`, `updated_at` and `deleted_at`.
The app says "line" for a goal, "big stop" for a milestone and "stop" for a task.
A habit is a loop line: it comes back to the same place every week.

## Why it is made this way

- **One goal has many tasks.** The task remembers its goal, so the name is written once.
- **The colour is a number.** When the style changes, every line takes its new colour.
- **Deleting only fills `deleted_at`.** The undo bar takes the mark off again, and syncing two phones is possible later.
- **A habit has one row for each day it was done.** Its key is two columns together, the habit and the day, so one day can't be counted twice.
- **A day and a moment are different.** `due_date` is only a day. `completed_at` is an exact time.

## How to change it

Add a new step at the end of the list in `src/db/migrations.ts`. Never edit an old step.
The phone runs only the new steps and keeps its data.

Real examples: step 2 added `remind_at` and `why` to tables that already existed. Step 3 added a whole new table, `milestones`. Step 4 added `habits`, `habit_days` and `reviews`. Step 5 added `notes` to `tasks`.

## Copies

"Save a copy" in Me writes every table into one file. "Open a copy" checks the file first, then replaces everything in one go: if anything is wrong, nothing changes.
A backup from the old "Level Up 2027" app is added next to what is already there. Opening it twice adds nothing the second time.
The code is in `src/db/backup.ts`.
