# Code health

Last reviewed: 2026-11-29

Every check that keeps Yogi Timer's code healthy: when each runs, what it catches, what we dropped, and how to take each one apart.

## Read this first

**Most of this is more than Yogi Timer needs.** It's a small app (about 2,200 lines of JavaScript), with one developer and one user, the Teacher. Hooks, a weekly CI run, a launchd agent, a dependency map: for an app this size, that's over-engineering, and it's deliberate. **This app is our lab:** small and real enough to try code-health practices on, and see what each one is worth before using it somewhere bigger.

So the rule is the opposite of "more is safer":

- **A practice stays only while it catches more than it gets in the way.** If it annoys you and has caught nothing, take it out ([below](#how-to-take-it-apart) says how) and leave a line in its ticket saying why.
- **Every 90 days, weigh each one again.** Ask of each: did it catch something since the last review? Did it get in the way? Keep, change or drop it, then update the "Last reviewed" date above. You don't have to remember: past 90 days, each Claude Code session opens by asking.
- **Don't add a practice without a reason in a ticket.** "Best practice" isn't one; "it would have caught X" is.

## When each check runs

Nothing here depends on remembering to run it.

| When | What runs | Where it lives |
|---|---|---|
| Every commit | `docs/agents/dependencies.md` is written again from the imports and added to the commit | `.githooks/pre-commit` (`npm run health:words`) |
| Every push | `npm run health` (dependency-cruiser, then every test) and `npm run build`; the push stops if one fails | `.githooks/pre-push` |
| Every push to `main` | The audit of what ships, dependency-cruiser, the tests, the build, the dependency report in the run's summary, the map; then the deploy | `.github/workflows/pages.yml` |
| Thursdays, 9:00 CST | The same checks, without the map or the deploy | `pages.yml`, `schedule` |
| Thursdays, 12:00 CST | The Mac asks GitHub about that run and npm about the dependencies, logs both, and opens a dialog if the run needs a look | launchd agent, `tools/code_health/weekly_notice.js` |
| Each Claude Code session | A few `Code health:` lines open the session; `AGENTS.md` tells the agent to bring up anything not fine | `.claude/settings.json` (SessionStart), `npm run health:status` |
| When you want | The map drawn (`health:map`), the dependency report (`health:deps`), the last 8 weekly checks (`health:notices`) | `tools/code_health/` |

`npm install` turns the hooks on (the `prepare` script). The launchd agent is installed once, by hand: `npm run health:notice-install`.

## The practices

| Practice | Catches | Doesn't catch | Cost | Ticket |
|---|---|---|---|---|
| **Folders by feature,** each with a public API (`index.js`), imported as `@features/<name>` | Where code goes; what a feature exposes | Whether a feature is well cut: that's judgement | The rules in [docs/agents/architecture.md](docs/agents/architecture.md) | [30](.scratch/yogi-timer/issues/30-folders-by-feature.md) |
| **dependency-cruiser** (`npm run deps`) | Reaching into another feature, relative imports between features, `shared` importing a feature, cycles between features, imports that lead nowhere, dead files (unreachable from `main.js`) | CSS imports, `export *` in an `index.js`, a computed `import()`, a `.css` nothing imports | ~26 MB of dev dependencies (with TypeScript), 0.5 s | [31](.scratch/yogi-timer/issues/31-boundary-tools.md), [32](.scratch/yogi-timer/issues/32-code-health-checks.md) |
| **`src/architecture.test.js`** | What dependency-cruiser doesn't see: CSS imports between features, file and folder names, stray folders, a feature without `index.js`, the order of `main.js` | Anything it can't read with a regex | One test file | [30](.scratch/yogi-timer/issues/30-folders-by-feature.md), [31](.scratch/yogi-timer/issues/31-boundary-tools.md) |
| **`.editorconfig`:** UTF-8, LF, a final newline, 2 spaces, no trailing spaces | A new editor bringing tabs, CRLF or stray spaces | Anything already written: it applies as you type, and nothing checks the repo against it (Claude doesn't read it either) | One file | — |
| **Readable tests:** expected values written as literals, no flag arguments | Tests that pass by recomputing the answer; calls you can't read | Nothing on their own: they're rules in [AGENTS.md](AGENTS.md), followed in review | None | — |
| **The dependency map,** in words ([dependencies.md](docs/agents/dependencies.md)) and drawn (…/yogi/code_health/), each box linked to its code on GitHub | How the features depend on each other, and when that changes; islands and bases | Whether a dependency is a good idea | Graphviz in CI; the words are rewritten on each commit | [31](.scratch/yogi-timer/issues/31-boundary-tools.md) |
| **Hooks before commit and push** | A red `main`; a stale `dependencies.md` | A push with `--no-verify`, which `AGENTS.md` forbids | ~4 s per push | [32](.scratch/yogi-timer/issues/32-code-health-checks.md) |
| **Dependencies:** `npm audit --omit=dev --audit-level=high` stops the deploy; outdated and every vulnerability shown on the page, in the run's summary and in each session | A serious vulnerability in what reaches the iPhone; dependencies falling behind | Updating them: that's by hand | A network call per run | [32](.scratch/yogi-timer/issues/32-code-health-checks.md) |
| **The weekly check,** in CI and on the Mac, with a log in `~/Library/Logs/yogi-timer/code_health.jsonl` | A vulnerability that appears without a push; a schedule GitHub switched off; a Mac that stopped checking | Anything on a Thursday the Mac is switched off | A launchd agent; a dialog when something fails | [32](.scratch/yogi-timer/issues/32-code-health-checks.md) |
| **The session status** (`npm run health:status`) | Everything above you'd otherwise have to go and look at; a review of these practices past due | — | 0.15 s per session, no network | [32](.scratch/yogi-timer/issues/32-code-health-checks.md) |

## Tried and dropped, or not yet

**Dropped, with the reason:**

- **eslint-plugin-boundaries:** dependency-cruiser caught all it did, plus cycles and imports that lead nowhere. Its one edge, the warning in the editor, wasn't worth ESLint, a plugin, a resolver and a second config. ([31](.scratch/yogi-timer/issues/31-boundary-tools.md))
- **dependency-cruiser's `no-orphans`:** two dead files that import each other aren't orphans. Reachability from `main.js` catches them. ([32](.scratch/yogi-timer/issues/32-code-health-checks.md))
- **Dependabot:** its pull requests need checks on PRs and merging on GitHub, against pushing straight to `main`. ([32](.scratch/yogi-timer/issues/32-code-health-checks.md))
- **Notices by mail, ntfy or Cloudflare:** mail goes unread; GitHub is already the cron, and the Mac only needs to ask it. ([32](.scratch/yogi-timer/issues/32-code-health-checks.md))
- **A coverage percentage:** it invites tests written to raise a number. ([33](.scratch/yogi-timer/issues/33-code-health-ratchets.md))
- **Prettier:** one diff rewriting the whole repo, for code that's already consistent. ([33](.scratch/yogi-timer/issues/33-code-health-ratchets.md))

**Not yet:**

- **Ratchets** for types (530 errors on 2026-11-29), a **smoke test in WebKit** (the app in Safari's engine: the CSS order, the service worker, `main.js` mounting the controllers) and **knip** (exports nothing uses). ([33](.scratch/yogi-timer/issues/33-code-health-ratchets.md))
- **The weight of what ships:** the build's and the precache's size on the code_health page, to see it grow. ([33](.scratch/yogi-timer/issues/33-code-health-ratchets.md))
- **Accessibility:** inside the WebKit smoke test, once it exists, not as a tool of its own.
- **A line width of 80 for JS:** maybe good, not yet. 899 JS lines are longer today (2026-11-29); it would come as a ratchet, not a rewrap. ([33](.scratch/yogi-timer/issues/33-code-health-ratchets.md))
- **A review before each push:** `/code-review` exists; it stays a choice, not a rule. For one developer, making it a rule would be the over-engineering this file warns about.
- **An app for the notices,** on the Mac and the phone. ([34](.scratch/yogi-timer/issues/34-code-health-app.md))

**Not planned:** secret scanning (the repo holds no secrets) and complexity metrics (too little code to need them).

## What we learned

What the lab has taught so far, which is the point of it:

- **A regex isn't a parser.** The first architecture test flagged imports inside strings and comments, and missed an `import()` with a template literal. dependency-cruiser reads the code. ([31](.scratch/yogi-timer/issues/31-boundary-tools.md))
- **Two configs must agree.** With `jsconfig.json` and Vite resolving `@features/*` differently, deep alias imports went unresolved, and nothing complained until a rule for "imports that lead nowhere" existed. ([31](.scratch/yogi-timer/issues/31-boundary-tools.md))
- **Plant the violation before trusting the rule.** Each rule here was tried on files planted to break it; that's how `no-orphans` showed its gap. ([31](.scratch/yogi-timer/issues/31-boundary-tools.md), [32](.scratch/yogi-timer/issues/32-code-health-checks.md))
- **GitHub opens a folder under `tree/` and a file under `blob/`.** A link prefix for one breaks the other. ([31](.scratch/yogi-timer/issues/31-boundary-tools.md))
- **A scheduled deploy isn't free:** the build date in `index.html` would update the Teacher's app every week for nothing. The weekly run checks without publishing. ([32](.scratch/yogi-timer/issues/32-code-health-checks.md))
- **`npm audit fix` can be a downgrade,** and most findings sit in build tools that never reach the phone. Audit what ships separately. ([32](.scratch/yogi-timer/issues/32-code-health-checks.md))
- **GitHub switches a public repo's schedule off after 60 days without a push,** and says so only by mail. ([32](.scratch/yogi-timer/issues/32-code-health-checks.md))
- **launchd doesn't see asdf's shims.** The agent's `PATH` starts with the Node binary's own folder. ([32](.scratch/yogi-timer/issues/32-code-health-checks.md))
- **A check that fails quietly passes.** The first look at tabs for `.editorconfig` used `grep -P`, which macOS's grep doesn't have; with its errors sent to `/dev/null`, "no tabs" was an error message nobody saw. Make a check fail loudly, or plant a violation first.
- **What isn't automatic gets forgotten.** Every check here runs on an event (a commit, a push, a Thursday, a session), not on memory.

## How to take it apart

Each piece comes off on its own:

| Piece | To remove it |
|---|---|
| `.editorconfig` | Delete the file |
| The launchd agent | `npm run health:notice-uninstall` (the log stays in `~/Library/Logs/yogi-timer/`) |
| The session status | The `SessionStart` hook in `.claude/settings.json`, and its section in `AGENTS.md` |
| The hooks | `git config --unset core.hooksPath`, the `prepare` script, and `.githooks/` |
| The weekly run | The `schedule` block in `pages.yml` (the `if: github.event_name != 'schedule'` lines can stay) |
| The audit and the dependency report | The `npm audit` and `health:deps` steps in `pages.yml`, and `dependencies` in `write_map.js` |
| The map | The Graphviz and `health:map` steps in `pages.yml`; `dependency_map.test.js` checks `dependencies.md`, so remove both |
| dependency-cruiser | The `deps` script, `.dependency-cruiser.js`, its step in `pages.yml`, and `dependency-cruiser` and `typescript` from the dev dependencies; the map needs it too |
