# Architecture: folders by feature

Where code goes in `src/`, and the rules for it. `npm run health` checks most of them: dependency-cruiser and `src/architecture.test.js`. Decided in [ticket 30](../../.scratch/yogi-timer/issues/30-folders-by-feature.md).

## Where things live

```
src/
├── main.js               the only entry point: registers each feature's controllers, nothing else
├── architecture.test.js  checks the rules below that the tools don't
└── features/
    ├── lessons/          Lessons and Runs: their rules, the Lesson Gap, what's saved, their text
    ├── timer/            the Timer tab: Presets, Selected Preset, Adjust, Pause, Replace, the Lotus dial
    ├── history/          the History tab
    ├── chime/            the Teacher's Chime: choice, preview, the Chime at zero, the sounds
    ├── theme/            Glow, Bead and Auto, and every colour (theme.css)
    ├── language/         English and Spanish: the catalogue, the choice, the EN · ES switch
    ├── install_guide/    the guide to add Yogi Timer to the Home Screen
    ├── settings/         the Settings sheet: its rows' layout, the gear, the Version line
    └── shared/           no one feature's: the bottom sheet, the tabs, the page and its tokens, m:ss, the phone's storage
```

A feature's controller, its DOM-free logic, its tests and its CSS sit together in its folder. Its **markup** is the exception: it stays in `index.html`, so the page draws before the JS loads; the feature's `index.js` says where.

Dependencies go one way: `timer`, `history` and `chime` → `lessons` → `language`; `settings` → `language`; everyone → `shared`.

## The rules

1. **The structure says the domain, not the technology:** one folder per concept, `features/<name>/`, named with the words in `GLOSSARY.md`.
2. **What's shared is one more feature:** `features/shared/`, never loose at the root.
3. **The entry point is thin:** `main.js` imports each feature's public API and registers its controllers. No logic.
4. **No folders by technical kind** (`components/`, `helpers/`, `services/`, `utils/`, `types/`) at the root or as features. A feature may have them inside, past about 10 files.
5. **Each feature has a public API, its `index.js`,** with named exports only: what `main.js` and other features use, each listed by name (no `export *`), so nothing becomes public by accident. From outside, import only that. Everything else is internal.
6. **Import another feature as `@features/<name>`,** never by a relative path out of the feature. Inside a feature, use relative paths (`./lotus_dial.js`).
7. **Names are lowercase `snake_case`,** files and folders. macOS ignores case and Linux (the Pages build) doesn't, so `CountDown.js` and `countdown.js` are one file here and two there.
8. **What changes together lives together:** code, tests and styles in the feature. Move something to `shared` only when a second feature needs it.
9. **One way only:** `shared` imports no feature, and features never import each other in a cycle.

Two checks share the rules, chosen in [ticket 31](../../.scratch/yogi-timer/issues/31-boundary-tools.md) after comparing dependency-cruiser, eslint-plugin-boundaries and the test. `npm run health` runs both, `git push` runs it first (with the build, `.githooks/pre-push`), and the Pages workflow runs each before the build. Each failure says what to do.

| Check | Command | Config | What it checks |
|---|---|---|---|
| dependency-cruiser | `npm run deps` | `.dependency-cruiser.js` | 5, 6, `shared` → no feature, and no cycles between features (9), in JS, imports that lead nowhere, and dead code: every file but the tests reachable from `main.js` (a `.css` nothing imports goes unnoticed) |
| `src/architecture.test.js` | `npm test` | | 2, 4, 7, every feature has an `index.js` (5), 5 and 6 in CSS (`@import`), and the order of the features in `main.js` (the cascade, below) |

Nothing checks `export *` in an `index.js` (rule 5): watch for it in review. Rules 1, 3 and 8 are otherwise judgement: apply them when you add or move code. Files the system leaves, whose names start with a dot (`.DS_Store`), are not checked.

## The dependency map

`npm run health:map` (in `tools/code_health/`) writes, from the imports as they are, [dependencies.md](dependencies.md): which feature uses which and what each file imports, in words. It also draws the map, by feature and by file, in `dist/code_health/index.html` (it needs Graphviz, `brew install graphviz`). The Pages workflow publishes the drawing at `…/yogi/code_health/`, out of the app's precache. Each box links to its code: on GitHub at the commit the map was drawn from when the workflow draws it, to your working copy when you do. `npm test` fails when `dependencies.md` no longer matches the imports: run `npm run health:map` and commit it with the change.

## Dependencies and the weekly check

All the code-health checks, with what each catches and how to remove it: [CODE_HEALTH.md](../../CODE_HEALTH.md).

Decided in [ticket 32](../../.scratch/yogi-timer/issues/32-code-health-checks.md).

- **What ships:** the Pages workflow runs `npm audit --omit=dev --audit-level=high` before the build, and stops at a high vulnerability in what reaches the iPhone. The build tools' vulnerabilities, and what's behind (`npm outdated`), go to each run's summary and to the code_health page; `npm run health:deps` prints them. Updating is by hand.
- **In every session:** `npm run health:status` reads that log in a fraction of a second, and a SessionStart hook in `.claude/settings.json` puts its lines at the start of each Claude Code session (`AGENTS.md` says what to do with them).
- **In every commit:** `.githooks/pre-commit` writes `dependencies.md` again (`npm run health:words`) and adds it, so it never falls behind the imports.
- **On Thursdays at 9:00 CST** (15:00 UTC, the cron's clock) the workflow runs again without a push, and doesn't publish: the build date is in `index.html`, so the Teacher's app would update for nothing. GitHub turns that schedule off after 60 days without a push; turn it back on in the repo's Actions tab.
- **The Mac reads the result,** Thursdays at 12:00 CST: a launchd agent asks `gh` about the last weekly run, appends a line to `~/Library/Logs/yogi-timer/code_health.jsonl`, and opens a dialog when the run failed, when there was none in 8 days, or when `gh` couldn't answer. `npm run health:notices` lists the last 8 checks. The agent also logs what npm says, as counts. `npm run health:notice-install` and `npm run health:notice-uninstall` add and remove the agent; it names this checkout and this Node binary, so install again after moving either.


- **A file:** put it in the feature it serves. If another feature needs it, export it from that feature's `index.js`. If it serves no feature, or two features need it and neither owns it, it goes to `shared`.
- **A feature:** a new folder with an `index.js`. Import it in `main.js` where its CSS should come, add it at the same place in the order `architecture.test.js` expects, and register its controller.
- **CSS:** the feature's `index.js` imports its own CSS, after its exports, so a feature's CSS comes after the CSS of the features it uses. `main.js` imports `shared` first and `theme` last, and that order is the cascade's: sorting those imports would change which rule wins, so the test holds them to it.
- **Code that runs on import:** other features' tests load a feature's `index.js` in Node, where there is no `document`, `window` or `localStorage`. Keep module-level code free of them. For storage, use `phoneStorage()` from `@features/shared`, as `lessons/app_store.js` does: undefined in Node, and in a browser that blocks site data, where reading `localStorage` itself throws.
