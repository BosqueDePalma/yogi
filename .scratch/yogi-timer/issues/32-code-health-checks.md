# Code health: dead code, pre-push, dependencies

Status: resolved
Type: task
Blocked by: None (can start immediately)
Blocks: None

**What to build:** three checks the code-health process lacks after [ticket 31](31-boundary-tools.md), which covers only the folder rules and the dependency map: code nothing uses, a check before pushing rather than after, and dependencies that age or turn vulnerable without anyone noticing. Nothing the Teacher sees changes. Decided in the grilling session of 2026-11-29.

**Why:** the CI runs only on `main`, after the push: a red `npm run health` leaves `main` red and unpublished, but the code is already up. Nothing tells us when a file stops being used, when a dependency falls behind, or when a vulnerability appears in code we haven't touched. GitHub's notices go by mail, which goes unread.

## Decisions

### 1. Dead code

- **One rule in `.dependency-cruiser.js`, `unreachable-from-main`:** every file under `src/` except tests is reachable from `main.js`. Not `no-orphans`: two dead files that import each other aren't orphans, and the trial caught them only with reachability.
- **Limit, accepted:** dependency-cruiser doesn't read CSS, so a `.css` that nothing imports goes unnoticed.
- Unused exports inside a live file need knip: [ticket 33](33-code-health-ratchets.md).

### 2. Before the push

- `.githooks/pre-push` runs `npm run health && npm run build` (about 3.5 s; the CI fails on a broken build too). Not `health:map`: it needs Graphviz, and a stale `dependencies.md` already fails a test.
- `"prepare": "git config core.hooksPath .githooks"` turns it on with every `npm install`, in any clone; in CI it does nothing.
- `AGENTS.md`: never `git push --no-verify`; when the hook fails, fix what it says.

### 3. Dependencies

- **In the Pages workflow, before the build:** `npm audit --omit=dev --audit-level=high`. It stops the deploy only for what reaches the iPhone (today, Stimulus). On 2026-11-29 the full audit has 4 moderate findings, all build tools (`vite-plugin-pwa` → `workbox-build` → `glob`, `minimatch`); npm's "fix" is downgrading `vite-plugin-pwa` to 1.1.0, a step back.
- **No Dependabot:** its PRs would need checks on `pull_request` and merging on GitHub, against the direct pushes to `main` chosen in ticket 31. Updating stays by hand, but visible.
- **The actions move to versions on Node.js 24** (`checkout`, `setup-node`, `upload-pages-artifact`, `deploy-pages`), which ends GitHub's Node.js 20 warning.
- **A "Dependencies" section on the code_health page:** `npm outdated` and the full audit, at every deploy. Only on the page, never in `docs/agents/dependencies.md`: it changes with time, not with the code, and would break that file's freshness test.
- **A weekly check, Thursdays at 15:00 UTC (9:00 in UTC−6):** a `schedule` in `pages.yml`, not a separate workflow. It runs deps, test, build and the audit, writes `npm outdated` and the full audit to the run's summary, and **doesn't publish**: the build date is in `index.html`, so a weekly deploy would update the Teacher's app every Thursday with nothing new.
- **The notice reaches the Mac, not the mail:** a launchd agent, Thursdays at 12:00 (three hours after the run, which GitHub can delay), asks `gh` for the last scheduled run and appends one JSON line to `~/Library/Logs/yogi-timer/code_health.jsonl`, every time, passes included. Console.app shows that folder.
  - A dialog with "Open run" and "Close" only when: the run failed, there was no scheduled run in 8 days, or `gh` couldn't answer.
  - `npm run health:notices` prints the last 8 checks: date, result, notice, link to the run.
  - Installed with `npm run health:notice-install`, removed with `npm run health:notice-uninstall`: script and plist versioned in `tools/code_health/`. Installing changes the Mac, so the user says who runs it.
  - `noticeFor(runs, now)` and `formatNotices(entries)` are pure, tested with literal cases; the `gh`, `osascript` and file parts stay thin.
  - Cloudflare and ntfy were considered: GitHub is already the cron, and the Mac only needs to ask. [Ticket 34](34-code-health-app.md) may bring the notice to the phone.
- **The 60 days:** GitHub turns a public repo's `schedule` off after 60 days without activity, with a mail. The "no run in 8 days" notice catches it; `docs/agents/architecture.md` says to turn it back on in the Actions tab.

## Acceptance criteria

- [x] `npm run deps` fails on a planted dead file, and on two dead files that import each other.
- [x] `git push` runs health and build first, and stops when either fails; `npm install` turns the hook on.
- [x] `AGENTS.md` forbids `--no-verify`.
- [x] The Pages workflow fails on a high vulnerability in a runtime dependency, uses actions on Node.js 24, and runs on Thursdays without deploying.
- [x] The code_health page shows Dependencies: outdated and audit.
- [x] `noticeFor` and `formatNotices` have literal tests: failed, passed, last run 9 days old, no runs.
- [x] The launchd agent, once installed, logs a check and shows the dialog on a simulated failure; `npm run health:notices` lists it.
- [x] `docs/agents/architecture.md` covers the new checks and the 60 days.

## Comments

### 2026-11-29: built, not pushed

One commit per part, on `master`:
- **Dead code:** `unreachable-from-main` in `.dependency-cruiser.js`. Three planted files (two importing each other, one alone) gave three errors. `tools/code_health/map_config.js` drops the rule, since the map leaves `main.js` out.
- **Pre-push:** `.githooks/pre-push`, turned on by `"prepare"`. Pushing to a local bare repo with a failing test planted: stopped, with Vitest's output; without it: pushed. About 4 s.
- **Workflow:** `npm audit --omit=dev --audit-level=high` before the checks; `checkout@v7`, `setup-node@v7`, `upload-pages-artifact@v5`, `deploy-pages@v5` (each on Node.js 24, checked in its `action.yml`), which ends the warning noted in ticket 31; `schedule` Thursdays at 15:00 UTC, skipping the map, the upload and the deploy; `npm run health:deps` into the run's summary. Not run on GitHub yet.
- **Dependencies:** `dependencies_report.js` (pure, literal tests) and `npm_checks.js` (runs npm). The page shows it after the words by file: today 3 behind (typescript 7, vite, vitest), 0 vulnerabilities in what ships, 4 moderate with the build tools.
- **The notice:** `notices.js` (pure: `noticeFor`, `noticeForError`, `formatNotices`, literal tests), `notice_log.js`, `weekly_notice.js`, `print_notices.js`, `notice_agent.js`. Run with a fake `gh` and a fake `osascript` in a scratch `HOME`: success logs without a dialog; failure and a `gh` without a session log and call the dialog with the notice and the run's link. Both dialog variants compile (`osacompile`), and the plist passes `plutil -lint`. Its `node` is asdf's binary, so a Node upgrade means installing again.

Left: the push (and the first push and Thursday runs on GitHub), and installing the agent on the Mac.


### 2026-11-29: inside the development workflow, nothing to remember

Asked: code health should run while we work, without a manual trigger. Decided in the same session:
- **The date:** the code_health page ("Drawn from … on 29 Nov 2026, 23:24 UTC") and the run's summary ("Asked npm on …") say when they were made, from the clock at that moment.
- **Each commit** writes `docs/agents/dependencies.md` again and adds it (`.githooks/pre-commit`, `npm run health:words`, no Graphviz). Tried with a new import staged: the hook added the regenerated file to the commit.
- **Each Claude Code session** opens with `npm run health:status` (a SessionStart hook in `.claude/settings.json`, 0.15 s, local only): the last weekly check, whether the Mac stopped checking, what npm said, and whether the agent is installed. `AGENTS.md` says to tell the user first. `healthStatus` has literal tests. The hook can only fire in a new session.
- **The agent isn't installed by `npm install`:** the status line reminds each session until it is, and the install runs only on the user's yes.
- **The weekly agent also logs npm's counts** (behind, vulnerable in what ships, with the build tools). In launchd its `PATH` starts with the Node binary's folder, where npm lives (asdf's shims aren't on launchd's `PATH`). Tried in a scratch `HOME`: `"dependencies":{"behind":3,"shipped":0,"all":4}`.

### 2026-11-29: the agent installed

Installed on the user's Mac with `npm run health:notice-install` (the plist passes `plutil -lint`; launchd loaded it), and run once with `launchctl kickstart`. With the real `gh`, before any Thursday run, it logged `missing` ("No weekly run at all"), npm's counts (3 behind, 0 in what ships, 4 with the build tools, at 17:41 CST), nothing in `notice_agent.err.log`, and opened the dialog with only "Close". `npm run health:status` and `npm run health:notices` show the same entry.

### 2026-11-29: published

Pushed to `main` (`e1d1a5b..ff71136`) with the BosqueDePalma account; the pre-push hook ran health and the build first. The Pages run passed every step, on `checkout@v7`, `setup-node@v7`, `upload-pages-artifact@v5` and `deploy-pages@v5`, with **no annotations**: GitHub's Node.js 20 warning is gone. Checked live:
- The app's version line says `29 Nov 2026 · ff71136`.
- https://bosquedepalma.github.io/yogi/code_health/ says "Drawn from commit ff71136 on 29 Nov 2026, 17:58 CST", links 48 boxes to the code at `ff71136`, and shows Dependencies: 3 behind, 0 vulnerabilities in what ships, 4 with the build tools.
- The `Pages` workflow is active, so its schedule is on. The first Thursday run is on 3 Dec 2026 at 9:00 CST, and the Mac checks it at 12:00 CST; until then `health:status` says "No weekly run at all".

