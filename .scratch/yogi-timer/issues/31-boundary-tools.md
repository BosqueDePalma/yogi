# Try dependency-cruiser and eslint-plugin-boundaries for the folder rules

Status: resolved
Type: research
Blocked by: None (can start immediately)
Blocks: None

**What to build:** the folder rules of [ticket 30](30-folders-by-feature.md) (5, 6 and 9) checked by two off-the-shelf tools, [dependency-cruiser](https://github.com/sverweij/dependency-cruiser) and [eslint-plugin-boundaries](https://github.com/javierbrea/eslint-plugin-boundaries), so we can compare them with `src/architecture.test.js` and decide what to keep. Nothing the Teacher sees changes. Decided in the grilling session of 2026-11-29.

**Why:** `architecture.test.js` reads imports with a regex. A real parser can't be fooled by an unusual import, and each tool brings things of its own (a dependency graph, a warning in the editor). We want to see what each one catches before choosing.

## Decisions

- **Both tools, the same rules.** Each checks rules 5 and 6 (another feature only through its `index.js`, as `@features/<name>`) and rule 9 (`shared` imports no feature). dependency-cruiser also checks cycles, which boundaries can't. ESLint runs only the boundaries plugin, no other rules, so the comparison isn't noisy.
- **The tests a tool covers fully are skipped, not deleted:** `it.skip`, with a comment above naming the tool and its rule, so Vitest shows them as skipped and turning one back on is removing `.skip`.
  - The imports test is split in two. Its JS half is skipped; its CSS half (`@import`) stays, since neither tool reads CSS.
  - Skipped: imports in JS (5, 6), `shared` free of features (9), no cycles (9).
  - Kept: the folders (2, 4, only partly covered), `snake_case` (7), every feature has an `index.js` (5), the order of `main.js`.
- **Scripts:** `npm run lint` (ESLint), `npm run deps` (dependency-cruiser), `npm run health` (all three; was `check`). `npm test` stays Vitest only.
- **CI: only `pages.yml`, on `main`.** It runs lint, deps and test as separate steps before the build, so the log says which one failed.
- **The comparison runs in a throwaway copy** in the scratchpad, never in the repo: one planted violation per case, every tool run on each, and a table of who catches what, plus their messages, their time and the size of their config.
- `docs/agents/architecture.md` says which tool checks which rule.

## Acceptance criteria

- [x] `npm run lint`, `npm run deps` and `npm test` pass on the current code.
- [x] Each tool fails on a planted violation of each rule it covers.
- [x] `architecture.test.js` shows the covered tests as skipped, each with a comment naming what covers it.
- [x] `pages.yml` runs the three checks before the build.
- [x] `docs/agents/architecture.md` updated.
- [x] The comparison table, in the comments below.

## Comments

### 2026-11-29: the comparison

22 cases, each in a throwaway copy of the repo with one planted change, run through ESLint with boundaries, dependency-cruiser and `architecture.test.js` with its skipped tests turned back on (the script: `scratchpad/bin/compare.sh` of this session, not kept). ✅ caught, — let through, ⚠️ a false alarm on code that breaks no rule.

| Case | boundaries | dependency-cruiser | the test |
|---|---|---|---|
| The current code | passes | passes | passes |
| `@features/lessons/lessons.js` (past the API by the alias) | ✅ | ✅ | ✅ |
| `../language/index.js` (relative, into the API) | ✅ | ✅ | ✅ |
| `../lessons/lessons.js` (relative, past the API) | ✅ | ✅ | ✅ |
| `main.js` → `./features/timer/timer_controller.js` | ✅ | ✅ | ✅ |
| `timer` imports `@features/timer` | ✅ | ✅ | ✅ |
| `shared` imports `@features/language` | ✅ | ✅ | ✅ |
| A cycle: `language` → `timer` → `lessons` → `language` | — | ✅ | ✅ |
| An import over several lines | ✅ | ✅ | ✅ |
| `export { … } from "../lessons/lessons.js"` in an `index.js` | ✅ | ✅ | ✅ |
| `import("../lessons/lessons.js")` | ✅ | ✅ | ✅ |
| ``import(`../lessons/lessons.js`)`` (template, no `${}`) | ✅ | ✅ | — |
| ``import(`../lessons/${name}.js`)`` | — | — | — |
| The import in a `//` comment | passes | passes | passes |
| The import in a `/* */` comment, on a line not starting with `*` | passes | passes | ⚠️ |
| The import inside a string | passes | passes | ⚠️ |
| `@import "../lessons/lessons.css"` in `timer.css` | — | — | ✅ |
| `export *` in an `index.js` | — | — | — |
| `CountDownTwo.js` (not snake_case) | — | — | ✅ |
| `src/utils.js` (loose at the root) | — | — | ✅ |
| `features/breathing/` with no `index.js` | — | — | ✅ |
| `@features/nothing` (no such feature) | — | ✅ | ✅ |

**Two fixes the comparison asked for, made:**
- `jsconfig.json` mapped `@features/*` to `src/features/*/index.js`, so the tools couldn't resolve `@features/lessons/lessons.js` and let it through. Vite's alias maps to the folder, so it builds. `jsconfig.json` now maps to the folder, as Vite does, and both tools catch it.
- dependency-cruiser ignored an import that leads nowhere. Its rule `not-to-unresolvable` now fails on it. boundaries still lets it through (it would need eslint-plugin-import's `no-unresolved`), but the Vite build fails on it anyway.

**What the cases say:**
- On the rules they share (5, 6, `shared` → no feature), the three agree, in every form of import that has a fixed path.
- The tools parse the code, so a comment or a string can't fool them. The test's regex raises a false alarm on an import in a string or in a `/* */` comment, and misses a template-literal `import()`.
- Only dependency-cruiser and the test see cycles between features.
- Only the test sees CSS, file names, the folders, the missing `index.js` and the order of `main.js`. Neither tool replaces it, so the test stays whichever tool we keep.
- Nobody checks `export *` in an `index.js` (rule 5 forbids it). Nobody can check an `import()` with a computed path.

**The costs:**

| | boundaries | dependency-cruiser | the test |
|---|---|---|---|
| Its config | `eslint.config.js`, 75 lines | `.dependency-cruiser.js`, 72 lines | 164 lines, all the rules |
| Dependencies | eslint, eslint-plugin-boundaries, eslint-import-resolver-typescript (~12 MB) | dependency-cruiser, typescript to read `jsconfig.json` (~26 MB) | none |
| Time on `src/` (warm) | 0.3 s | 0.5 s | 0.3 s |
| A failure says | the file, line and column, and the fix | the two files and the rule; with `--output-type err-long` (as `npm run deps` runs it), the fix | the file and the fix |
| In the editor | yes, with the ESLint extension | no | no |

The lock file went from 460 packages to 599.

**Notes on each:**
- **boundaries v7:** its `entry-point` rule is deprecated; everything goes in `boundaries/dependencies`. A source pattern like `../**` can't tell relative imports from the alias (micromatch drops a leading `./`), so the policies say "anything but `@features/**`". It warns if an element pattern is a file, so `main.js` is a file descriptor.
- **dependency-cruiser:** without TypeScript installed it can't read `jsconfig.json`'s paths properly (it warns, and types each alias import as "undetermined"). `scope: "folder"` turns its cycle check into one between features.

### 2026-11-29: the dependency map

Decided in the same grilling session, after seeing dependency-cruiser's graph:

- **`tools/code_health/`** holds what checks the code's health and isn't the app: `write_map.js` (`npm run health:map`), the words in `dependency_map.js` (with its test), and the drawing's view in `map_config.js`. `npm run check` is now `npm run health`.
- **The words are kept in git,** in `docs/agents/dependencies.md`, written from dependency-cruiser's JSON: which feature uses which, and what each file imports and who imports it. `npm test` fails when they no longer match the imports.
- **The drawing isn't kept:** `npm run health:map` writes it to `dist/code_health/index.html` (by feature, then by file with a file's arrows lit on hover, and the words). It needs Graphviz. The Pages workflow installs it and runs the map after the build, so it's published at `…/yogi/code_health/`. The repo is public, so this shows nothing new.
- **The app never downloads it:** `code_health/**` is out of the service worker's precache, and out of its navigation fallback, so opening the map on a phone with the app installed reaches the server instead of the app.
- Readability: left to right (`rankdir: LR`), a colour per feature, blue arrows between features (always into an `index.js`) and grey ones inside, no `main.js`, tests or CSS.
- **Roles, by border:** an island (uses no feature, none uses it) has a dashed border, a base (used, uses none) a thick one, in both views, with the role written by its name. The fill stays the feature's colour. `roles()` in `dependency_map.js` works the role out from the imports, so the drawing and the words never disagree.

### 2026-11-29: the decision — dependency-cruiser and the test

**Kept:** dependency-cruiser (`npm run deps`) for rules 5, 6 and 9 in JS, and `architecture.test.js` for the rest. **Removed:** ESLint with eslint-plugin-boundaries (`eslint.config.js`, `npm run lint`, its Pages step, and eslint, the plugin and its resolver from the dev dependencies).

**Why:** on the 22 cases, dependency-cruiser caught everything boundaries did, plus the cycles between features, the imports that lead nowhere, and every rule an import breaks, not only the last one that matches. boundaries' one advantage was the warning in the editor, which wasn't worth ESLint, the plugin, a resolver (~12 MB) and a second config saying what `.dependency-cruiser.js` says. The test stays for what neither tool sees: CSS, names, folders, the missing `index.js` and the order of `main.js`.

**The skipped tests are deleted,** not kept as `it.skip`: imports in JS, `shared` free of features, and the cycles. Git has them. The imports test now checks only stylesheets (`wrongCssImport`). `npm run health` is `deps`, then `test`.

Still unchecked by anything: `export *` in an `index.js`, and an `import()` with a computed path. `docs/agents/architecture.md` says to watch for the first in review.

### 2026-11-29: published

Pushed to `main` (`ac7edb7..182502f`, with ticket 30), with the BosqueDePalma account. The Pages run passed every step, Graphviz and `npm run health:map` included. Checked live:
- https://bosquedepalma.github.io/yogi/ answers 200 and its Version line names `182502f`. The service worker (scope `/yogi/`) caches 12 files, none under `code_health/`.
- https://bosquedepalma.github.io/yogi/code_health/ answers 200 and shows the map, with `install_guide` and `theme` as islands, also from a page the service worker controls, so the navigation fallback lets it through. Hovering a file lights its arrows. No console errors.
- GitHub warns that `actions/checkout@v4`, `actions/setup-node@v4`, `actions/upload-pages-artifact@v3` and `actions/deploy-pages@v4` target Node.js 20, which is deprecated; they still run, forced onto Node.js 24.

### 2026-11-29: the map's links open the code

On Pages, a box of the map led to a 404 (`…/yogi/code_health/src/features/settings/index.js`): dependency-cruiser links each box to its path under `src/`, relative to the page. Now `npm run health:map` gives it a `--prefix`, from `sourceLinks()` in `tools/code_health/source_links.js`:
- In the Pages workflow (GitHub Actions sets `GITHUB_SERVER_URL`, `GITHUB_REPOSITORY`, `GITHUB_SHA`), the code on GitHub at the commit the map was drawn from, not `main`, so the code always matches the drawing. A feature (a folder) under `tree/`, a file under `blob/`: GitHub won't open a folder under `blob/`.
- On your machine, `../../`: the working copy, from `dist/code_health/`.
- Under the title, "Drawn from commit `<sha>`", linked to the commit; locally, "Drawn from your working copy".

The sentences stay without links, for now. `source_links.test.js` checks both cases. Checked in the browser that `tree/<sha>/src/features/chime` and `blob/<sha>/src/features/settings/index.js` open on GitHub.
