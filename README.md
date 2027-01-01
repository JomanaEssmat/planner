# Next (نكست)

A personal planner for iPhone. Every goal is a metro line, and every task is a stop on it.
English and Arabic, four colour styles, and everything is saved only on the phone.

## Open it on your iPhone

**The first time**

1. On the iPhone, install **Expo Go** from the App Store.
2. Make a free account at https://expo.dev/signup.
3. In the terminal here, run `npx expo login` and sign in.
4. In Expo Go, tap the account icon and sign in with the **same account**.

**Every time**

1. The iPhone and the laptop are on the same Wi-Fi.
2. Run `npm start` in the terminal. A QR code appears.
3. Point the iPhone's Camera at the code and tap the link.

Keep the terminal open while you use the app. To stop it, press `Ctrl` + `C`.

**If it doesn't open**

- Expo Go asks for the local network: tap **Allow**. (Settings > Apps > Expo Go > Local Network.)
- It stays on loading: stop it, then run `npx expo start --tunnel`. It works on any Wi-Fi, but it is slower.
- Strange error after a change: run `npx expo start --clear`.
- Reminders don't arrive: Settings > Notifications > Expo Go > Allow Notifications. Check that Focus is off too.

Your data lives inside Expo Go for now. **Deleting Expo Go deletes it.**
So save a copy now and then: **Me > Your data > Save a copy**, and keep it in Files or iCloud. **Open a copy** brings it back.
The copy is not locked with a password: anyone who gets the file can read it.

In `app.json`, `slug` is still `planner`, and the database file is still `planner.db`. Nobody sees these names.
Changing one makes the app open an empty database, so leave them.
The word `swervo` in `src/db/backup.ts` is the app's first name. It marks the copy files, so older copies still open.

## What is where

| Folder | What it does |
| --- | --- |
| `src/app/` | The screens. Each file is one screen. |
| `src/app/(tabs)/` | The four main screens: `index` (Today), `plan`, `wins`, `me` |
| `src/app/task.tsx`, `line.tsx`, `big-stop.tsx`, `habit.tsx` | The pages that slide up to add or edit |
| `src/app/goal.tsx` | The map of one goal |
| `src/app/templates.tsx` | The ready-made routes. Their words are in `src/i18n/templates.ts` |
| `src/app/detour.tsx` | Another way when a line has waited two days |
| `src/app/arrived.tsx` | Turns a big stop you reached into a CV line or a LinkedIn post |
| `src/app/welcome.tsx` | The first page: the language, and three questions that choose the style. Their words are in `src/i18n/quiz.ts` |
| `src/app/review.tsx` | Looking back on a week |
| `src/app/week.tsx` | The week side by side, and what is on each day |
| `src/app/chat.tsx` | The chat button: writes a message about your goals to paste into any chat app. Its text comes from `src/logic/help.ts` |
| `src/components/` | Pieces the screens are built from: buttons, the line map, the calendar |
| `src/components/undo-bar.tsx` | The bar that brings back what was just deleted |
| `src/components/logo.tsx`, `assets/images/` | The logo, and the same logo as pictures for the phone |
| `src/theme/styles.ts` | The colours of the four styles |
| `src/i18n/strings.ts` | Every word, in English and Arabic |
| `src/db/` | The database. See [DATABASE.md](DATABASE.md) |
| `src/state/app-data.tsx` | What the app remembers while it is open |
| `src/logic/` | Dates and small rules, with their tests. `reminders.ts` decides what each reminder says, `detour.ts` when to offer a detour, `route.ts` draws the maps, `habits.ts` and `week.ts` count habits and weeks, `links.ts` finds the links in notes |
| `src/reminders/phone.ts` | Hands the reminders to the iPhone |
| `src/backup/` | Saves the copy as a file, and opens one. What goes in it is in `src/db/backup.ts` |

The plan is in [PLAN.md](PLAN.md).

## Commands

| Command | What it does |
| --- | --- |
| `npm start` | Run the app |
| `npm test` | Run the tests |
| `npm run typecheck` | Find mistakes in the code without running it |
| `npm run lint` | Find untidy or risky code |
| `npx expo install <name>` | Add a package that fits this Expo version |

npm may suggest `npm audit fix --force`. Don't run it: it can install versions that break the app.

## The old app

The "Level Up 2027" web app is still in this project's history, at commit
[`6abdff3`](https://github.com/JomanaEssmat/planner/tree/6abdff3).

To bring its data here:

1. On the phone or laptop where you used it, open https://jomanaessmat.github.io/planner/, go to **Me > Backup** and tap **Export**. You get a `levelup-backup-….json` file.
2. Put the file in Files or iCloud on the iPhone.
3. In Next: **Me > Your data > Open a copy**, and choose the file.
