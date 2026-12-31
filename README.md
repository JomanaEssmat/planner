# Planner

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

Your data lives inside Expo Go for now. **Deleting Expo Go deletes it.**

## What is where

| Folder | What it does |
| --- | --- |
| `src/app/` | The screens. Each file is one screen. |
| `src/app/(tabs)/` | The four main screens: `index` (Today), `plan`, `wins`, `me` |
| `src/app/task.tsx`, `line.tsx` | The pages that slide up to add or edit |
| `src/components/` | Pieces the screens are built from: buttons, the line map, the calendar |
| `src/theme/styles.ts` | The colours of the four styles |
| `src/i18n/strings.ts` | Every word, in English and Arabic |
| `src/db/` | The database. See [DATABASE.md](DATABASE.md) |
| `src/state/app-data.tsx` | What the app remembers while it is open |
| `src/logic/` | Dates and small rules, with their tests |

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
