# Code health: dead code, pre-push, dependencies

Status: ready-for-agent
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

- [ ] `npm run deps` fails on a planted dead file, and on two dead files that import each other.
- [ ] `git push` runs health and build first, and stops when either fails; `npm install` turns the hook on.
- [ ] `AGENTS.md` forbids `--no-verify`.
- [ ] The Pages workflow fails on a high vulnerability in a runtime dependency, uses actions on Node.js 24, and runs on Thursdays without deploying.
- [ ] The code_health page shows Dependencies: outdated and audit.
- [ ] `noticeFor` and `formatNotices` have literal tests: failed, passed, last run 9 days old, no runs.
- [ ] The launchd agent, once installed, logs a check and shows the dialog on a simulated failure; `npm run health:notices` lists it.
- [ ] `docs/agents/architecture.md` covers the new checks and the 60 days.

## Comments
