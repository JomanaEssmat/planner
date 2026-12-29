# ⚡ Level Up 2027

My personal 2027 planner and achievements tracker, built for one user (me). It runs as a website and installs on my iPhone as an app (PWA).

## Features

- **Today**: countdown to 2027 (then year progress), today's quests, quote of the day (English + Arabic), goal progress, GitHub-style activity heatmap
- **Plan**: 2027 vision + word of the year, goals by quarter with milestones, 8 ready-made goal ideas for a CS graduate, tasks with dates linked to goals
- **Wins**: 8 achievement templates (Project, Certificate, Problem Solving, Hackathon, Open Source, Experience, Content, New Skill)
  - one-tap **LinkedIn post** and **CV line** for each win
  - export everything as a **Brag Document** (Markdown) or **CV bullets**
- **Gamification**: XP, levels from Intern 🐣 to Legend 👑, day streaks, confetti, level-up screen
- **Me**: name, appearance (light/dark/auto, accent colour, 4 fonts, text size), notifications, sync, custom motivation lines, JSON backup / restore
- **+ button** on every screen to add a task, win or goal in two taps

### Phase 2
- **Sync** between iPhone and laptop through a private GitHub repo: free, and only you can see it
- **Real iPhone app** (Capacitor), built for free on GitHub's macOS runners
- **Notifications** in Arabic, English or both: morning quests + quote, evening streak saver, weekly review, New Year kick-off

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
npm test             # check the data, sync and streak logic
npm run build        # type-check + production build into dist/
npm run preview      # serve the production build
```

**Try it on the iPhone before deploying:** run `npm run dev:phone`, then open the `Network:` address it prints in Safari (same Wi-Fi). Over plain HTTP the app works, but offline mode only works once it's deployed to HTTPS.

## Deploy to GitHub Pages (free)

1. Create a repo on GitHub (for example `PlanningApp`) and push this folder to the `main` branch.
2. On GitHub, open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Every push to `main` runs [.github/workflows/deploy.yml](.github/workflows/deploy.yml), which runs the tests and publishes the app to
   `https://<your-username>.github.io/<repo-name>/`

## Install on the iPhone

1. Open the GitHub Pages link in **Safari**
2. Tap **Share**, then **Add to Home Screen**
3. Open it from the home screen: full screen, its own icon, works offline

> The home-screen app keeps its **own data, separate from Safari**. Use the installed app every day. To share data between devices, turn on **Sync** (below).

## Sync (iPhone ↔ laptop)

1. Create a **private** repo on GitHub, e.g. `planner-data` (it can stay empty).
2. Make a token: [GitHub → Settings → Fine-grained tokens](https://github.com/settings/personal-access-tokens/new)
   - Repository access: **Only select repositories** → `planner-data`
   - Permissions → Repository → **Contents: Read and write**
3. In the app: **Me → Sync**, enter `your-username/planner-data` and the token, then tap **Connect & sync**. Do this on every device.

The app syncs on open, when you come back to it, and a few seconds after each change. Each device merges its data with the file `levelup-data.json` in that repo: the newest edit wins, ticks made on different devices are all kept, deletes carry over, and XP is never counted twice. **Reset everything** clears one device and turns sync off there; the repo and your other devices keep their data. The token is stored only on the device, never in the synced file or in backups.

## iPhone app (free, no Mac)

Every push to `main` that changes the app runs [.github/workflows/ios.yml](.github/workflows/ios.yml) on a macOS runner and uploads `LevelUp.ipa` to the [**ios-latest** release](https://github.com/JomanaEssmat/planner/releases/tag/ios-latest). You can also run it by hand from the **Actions** tab.

**Install with Sideloadly (Windows):**
1. Install [iTunes and iCloud from apple.com](https://support.apple.com/en-us/106372) (the website versions, not the Microsoft Store ones), then [Sideloadly](https://sideloadly.io).
2. Download `LevelUp.ipa` from the release.
3. Connect the iPhone with a cable and tap **Trust**.
4. Drag the `.ipa` into Sideloadly, enter your Apple ID, then click **Start**.
5. On the iPhone:
   - **Settings → Privacy & Security → Developer Mode → On** (the phone restarts)
   - **Settings → General → VPN & Device Management** → trust your Apple ID
6. Open **Level Up**, then **Me → Notifications → turn on**, and send a test notification.

With a free Apple ID the app must be **re-signed every 7 days**. Sideloadly's auto-refresh does it over Wi-Fi while the PC is on, or you can use [SideStore](https://sidestore.io) to refresh from the phone itself. Your data stays when you re-sign.

> The iPhone app, the home-screen web app and the laptop each have their own storage. Turn on **Sync** on each one to keep them together.

## Your data

Everything is stored on the device (`localStorage`), plus your private sync repo if you turn sync on. Your goals and wins are **not** in this repo, so this repo can be public. Download a backup from **Me → Backup** now and then.

## Roadmap

- [x] **Phase 1**: goals, tasks, achievement templates, XP & levels, PWA install
- [x] **Phase 2**: new look (themes, fonts), sync between phone and laptop, native iPhone app via Capacitor + sideloading, notifications (Arabic + English)
- [ ] **Phase 3**: badges, boss battles, weekly review
- [ ] **Phase 4**: GitHub integration, job applications tracker, letter to future self, *2027 Wrapped*, AI coach

## Tech

React 19 · TypeScript · Vite · Tailwind CSS 4 · Zustand (persisted state) · vite-plugin-pwa (offline + install) · Capacitor 9 (iOS app, local notifications, haptics) · Fontsource (Rubik, Readex Pro, Nunito, Plus Jakarta Sans, Noto Sans Arabic) · canvas-confetti · lucide icons

```
src/
  pages/        Today, Plan, Wins, Me
  components/   XpCard, Heatmap, tasks, GoalForm, WinForm, QuickAdd, Nav, Celebrations, ui
  lib/          dates, xp (levels/streaks), templates (achievement types), goals (ideas),
                quotes, export (brag doc / CV / backup), fx (confetti),
                sync + merge (GitHub sync), schedule (what to notify, when), native (iPhone-only)
  store.ts      all data + actions, saved to localStorage
  prefs.ts      per-device look & notification settings
ios/            Capacitor Xcode project (built in CI)
```

To change the icon, edit `public/logo.svg` and run `npm run icons` (updates the web and iPhone icons).

> On Windows, `npx cap sync ios` stops at a symlink step (Windows needs extra permission for symlinks). That's harmless: the iOS build on GitHub runs `cap sync` on macOS.
