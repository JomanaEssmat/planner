# ⚡ Level Up 2027

My personal 2027 planner and achievements tracker, built for one user (me). It runs as a website and installs on my iPhone as an app (PWA).

## Features (Phase 1)

- **Today**: countdown to 2027 (then year progress), today's quests, quote of the day (English + Arabic), goal progress, GitHub-style activity heatmap
- **Plan**: 2027 vision + word of the year, goals by quarter with milestones, 8 ready-made goal ideas for a CS graduate, tasks with dates linked to goals
- **Wins**: 8 achievement templates (Project, Certificate, Problem Solving, Hackathon, Open Source, Experience, Content, New Skill)
  - one-tap **LinkedIn post** and **CV line** for each win
  - export everything as a **Brag Document** (Markdown) or **CV bullets**
- **Gamification**: XP, levels from Intern 🐣 to Legend 👑, day streaks, confetti, level-up screen
- **Me**: name, custom motivation lines, JSON backup / restore, reset

### XP rules

| Action | XP |
|---|---|
| Finish a task | +10 |
| Reach a milestone | +25 |
| Complete a goal (all milestones) | +100 bonus |
| Log a win | +40 to +150, depending on the type |

Undoing something (unticking it or deleting it) takes its XP back.

## Run it

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # type-check + production build into dist/
npm run preview      # serve the production build
```

**Try it on the iPhone before deploying:** run `npm run dev:phone`, then open the `Network:` address it prints in Safari (same Wi-Fi). Over plain HTTP the app works, but offline mode only works once it's deployed to HTTPS.

## Deploy to GitHub Pages (free)

1. Create a repo on GitHub (for example `PlanningApp`) and push this folder to the `main` branch.
2. On GitHub, open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Every push to `main` runs [.github/workflows/deploy.yml](.github/workflows/deploy.yml) and publishes the app to
   `https://<your-username>.github.io/<repo-name>/`

## Install on the iPhone

1. Open the GitHub Pages link in **Safari**
2. Tap **Share**, then **Add to Home Screen**
3. Open it from the home screen: full screen, its own icon, works offline

> The home-screen app keeps its **own data, separate from Safari**. Use the installed app every day. To move data between devices (e.g. laptop → phone), use **Me → Backup → Export** on one and **Import** on the other. Sync arrives in Phase 2.

## Your data

Everything is stored locally on the device (`localStorage`); there's no server and no account. Your goals and wins are **not** in this repo, so the repo can be public. Download a backup from **Me → Backup** now and then.

## Roadmap

- [x] **Phase 1**: goals, tasks, achievement templates, XP & levels, PWA install
- [ ] **Phase 2**: notifications (Arabic + English), sync between phone and laptop, native iPhone app via Capacitor + sideloading
- [ ] **Phase 3**: badges, boss battles, weekly review
- [ ] **Phase 4**: GitHub integration, job applications tracker, letter to future self, *2027 Wrapped*, AI coach

## Tech

React 19 · TypeScript · Vite · Tailwind CSS 4 · Zustand (persisted state) · vite-plugin-pwa (offline + install) · canvas-confetti · lucide icons

```
src/
  pages/        Today, Plan, Wins, Me
  components/   XpCard, Heatmap, TaskRow, Nav, Celebrations, ui (Modal, ProgressBar…)
  lib/          dates, xp (levels/streaks), templates (achievement types), goals (ideas),
                quotes, export (brag doc / CV / backup), fx (confetti)
  store.ts      all data + actions, saved to localStorage
```

To change the icon, edit `public/logo.svg` and run `npm run icons`.
