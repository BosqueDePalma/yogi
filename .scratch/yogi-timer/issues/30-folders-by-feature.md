# Folders by feature

Status: ready-for-agent
Type: refactor
Blocked by: None (can start immediately)
Blocks: None

**What to build:** `src/` rearranged so its folders say what the app is about (Lessons, the Timer tab, History, the Chime, the Theme, the language, the install guide, Settings), not what it's made with. Nothing the Teacher sees or does changes. Decided in the grilling session of 2026-11-28.

**Why:** the code was split two ways at once, part by layer (`controllers/`, `domain/`, `styles/`) and part by feature (`sheet/`, `audio/`), with 13 files loose at the root of `src/`. Every change of the last 30 commits touched one feature, but that feature's files sat in 3 or 4 folders, and `base.css` (1,240 lines) in almost all of them. Pause, for example, touched `controllers/timer_controller.js`, `timer_screen.js`, `lotus_dial.js`, `domain/teaching.js`, `format.js` and `styles/base.css`.

## The rules

1. **The structure says the domain, not the technology:** one folder per concept, `features/<name>/`.
2. **What's shared is one more feature:** what belongs to no concept (basic visual pieces, technical helpers) goes in `features/shared/`, never loose at the root.
3. **The entry point is apart and thin:** `src/main.js` only puts the features together, with no logic of its own. Reading it shows everything the app has.
4. **No global folders by technical kind** (`components/`, `helpers/`, `services/`, `utils/`, `types/`). A feature may have them inside.
5. **Each feature has a public API:** its `index.js`. From outside, a feature is imported only from there. Everything else is internal and can change without breaking anything.
6. **Imports use a stable name:** `@features/<name>`, never a relative path that leaves the feature (`../../other/...`).
7. **Names are lowercase `snake_case`,** everywhere, so a change of case can't break the build on a case-sensitive file system.
8. **What changes together lives together:** the code, its tests and its styles in the same folder. Something moves up to `shared` only when two or more features use it.
9. **Dependencies go one way:** `main.js` uses features. Features use `shared` and the public API of other features, with no cycles. `shared` uses no feature.

## Decisions

- **Scope: only `src/`.** `index.html` stays whole at the root, where Vite expects it, so the page draws before the JS loads. It is the one exception to rule 8: a widget's markup stays there, and its feature's comment points to it. `public/`, the config files, `docs/` and `.scratch/` don't move.
- **The tree.** Each feature is one flat folder; a subfolder is only worth it past about 10 files.

  ```
  src/
  ├── main.js                 ← registers each feature's controllers with Stimulus, nothing else
  ├── architecture.test.js    ← checks the rules
  └── features/
      ├── lessons/            ← Lessons and Runs: their rules, the Lesson Gap, what's saved, and their text
      │   ├── index.js
      │   ├── lessons.js (+ test)       was domain/teaching.js
      │   ├── store.js (+ test), app_store.js, storage.js (+ test)
      │   ├── lesson_text.js (+ test)   describeRun, describeRuns, describeLesson, from format.js
      │   └── lessons.css               the Run lines, as both tabs show them
      ├── timer/              ← the Timer tab: Presets, Selected Preset, Adjust, Pause, Replace, the Lotus dial
      │   ├── index.js, timer_controller.js, timer_screen.js (+ test), lotus_dial.js
      │   ├── countdown.js (+ test)     formatCountdown, from format.js
      │   └── timer.css
      ├── history/            ← the History tab
      │   └── index.js, history_controller.js, history_screen.js (+ test), history.css
      ├── chime/              ← the Teacher's Chime: choice, preview, the Chime at zero, the sounds
      │   └── index.js, chime_controller.js, chime.js (+ test), player.js, sounds.js
      ├── theme/              ← Glow, Bead and Auto
      │   └── index.js, theme_controller.js, theme_clock.js (+ test), theme.css
      ├── language/           ← English and Spanish: the catalogue, the choice, the EN · ES switch
      │   └── index.js, language_controller.js, language.js (+ test), app_language.js, language.css
      ├── install_guide/      ← the guide to add Yogi Timer to the Home Screen
      │   └── index.js, install_controller.js, install_guide.js (+ test), install_guide.css
      ├── settings/           ← the Settings sheet: its rows' layout, the gear and the Version line
      │   └── index.js, settings_controller.js, version.js (+ test), settings.css
      └── shared/             ← the bottom sheet, the tabs, the segmented control, the page, fake storage
          └── index.js, sheet_controller.js, swipe.js (+ test), tabs_controller.js, fake_storage.js, sheet.css, base.css
  ```

  - `timer/` is the tab the Teacher sees as "Timer", not a Run (the glossary avoids "timer" for a Run).
  - `lessons/` rather than `teaching/`: a Lesson holds every Run, and what's saved is the Lessons and the Run going.
- **The dependencies** end up one way: `timer`, `history` and `chime` → `lessons` → `language`; `settings` → `language`; every feature's CSS uses `shared`'s tokens. `shared`, `theme`, `install_guide` and `language` use no feature.
- **Public API:** each `index.js` has named exports only: the controllers `main.js` registers, and what other features use (for example `lessons` exports the store, the rules, the Lesson text, and `createStore` and `saveState` for other features' tests; `language` exports `appLanguage` and `createText`). A feature's own tests import its files directly; another feature's tests go through `index.js`.
- **Each `index.js` imports its own CSS, after its exports,** so a feature's CSS comes after the CSS of the features it uses. `main.js` imports `shared` first and `theme` last.
- **The alias:** `@features` → `src/features`, in `vite.config.js` (dev, build and Vitest), and in a `jsconfig.json` so the editor can jump to a definition. Inside a feature, imports stay relative.
- **Names:** `snake_case`, as today. Files keep their names (`timer_controller.js`, not `controller.js`), so they stay easy to search and to read in an error. The one rename is `domain/teaching.js` → `lessons/lessons.js`, and its test.
- **`format.js` is split by owner:** `formatCountdown` to `timer/countdown.js`, the Lesson and Run text to `lessons/lesson_text.js`, `describeVersion` to `settings/version.js`. The functions' bodies don't change; their tests split with them.
- **A small `settings_controller.js` draws the Version line** and redraws it when the language changes, as `language_controller.js` does today. Otherwise `language` would need `settings` and `settings` would need `language`, a cycle.
- **Where each piece of CSS goes:**

  | Today | Goes to |
  |---|---|
  | `sheet/sheet.css` | `shared/sheet.css` |
  | `base.css`: page, tab bar, icons, non-colour tokens | `shared/base.css` |
  | `base.css`: Glow's colours, light and dark; all of `themes.css` (Bead, the modes, the eased change) | `theme/theme.css`, so a Theme's whole look lives in one folder |
  | `base.css`: the segmented control `.chime-options` | `shared/base.css`, renamed `.segmented`: the Chime, Theme and Language rows all use it |
  | `base.css`: the gear, the Settings rows, the Version line, "by phau" | `settings/settings.css` |
  | `base.css`: the Timer tab, its "This lesson" list included | `timer/timer.css` |
  | `base.css`: the Run lines (`.runs li`, completed and stopped) | `lessons/lessons.css` |
  | `base.css`: the History tab | `history/history.css` |
  | `base.css`: the banner, the Install pill, the guide's steps | `install_guide/install_guide.css` |
  | `base.css`: the page hidden until translated, the EN · ES switch | `language/language.css` |
  | `base.css`: Landscape ([issue 29](29-landscape-fallback.md)) | each feature gets its own landscape block beside its portrait rules; the shared variables (`--landscape-column` and the others) go to `shared/base.css` |
  | `themes.css`: `.theme .chime-options`, `.language .chime-options` | `theme/theme.css` and `language/language.css`, as their rows' tweaks |

- **The rules are checked by `src/architecture.test.js`,** in Vitest with no new dependency. It reads every `import` in `src/` and fails, saying what to do, when:
  - another feature is imported any way but `@features/<name>`, with nothing after the name (rule 5);
  - a relative path leaves its feature (rule 6);
  - `shared` imports a feature, or the features' imports form a cycle (rule 9);
  - a file or folder name isn't lowercase `snake_case` (rule 7);
  - `src/` holds anything but `main.js`, `architecture.test.js` and `features/`, or a feature has no `index.js` (rules 2, 4 and 5).

  It runs with `npm test`, so the Pages workflow, which tests before it builds, never publishes a broken rule.
- **The rules for agents:** `docs/agents/architecture.md`, linked from `AGENTS.md` beside the other docs: the 9 rules, the tree, and which rules the test checks.
- **Resolved tickets keep their old paths,** as the record of what was true when they were written. Only live pointers change: the "keep in step with …" comments in `index.html`, `vite.config.js` and the code.

## How it's done, and how each step is proved

One commit per step on this branch. Nothing is pushed.

1. **Move the files only** (`git mv`, with the imports and the comments that cite paths), so `git log --follow` keeps each file's history. `format.js` waits in `lessons/` and the two style sheets in `shared/` and `theme/` until their own steps. **Proof: `dist/` is byte-for-byte the same as before** (the minifier drops comments, and the asset names are hashes of their content). If a byte changes, stop and look.
2. **The public APIs, the alias, the architecture test and the rules for agents.** The bundler may order the modules differently, so the bytes may change but the behaviour can't: the only code that runs on import is the store and the language each reading `localStorage`, which don't depend on each other. **Proof:** the 176 tests, the architecture test, and the golden below.
3. **Split `format.js`, and add the `settings` controller.** **Proof:** the tests split with their functions, and the golden (the Version line's text included).
4. **Split the CSS.** CSS order breaks ties, so this is where the real risk is. **Proof: the golden.**
5. **The Simulator,** as the Home Screen app.

**The golden** is a one-off check for this refactor, kept outside the repo. The build from before step 1 and the build of each step are served side by side. In each state the same script records, for every element of the page, hidden ones included: its attributes, its text, and the final value of every CSS property, its `::before` and `::after` too, with animations frozen and the clock held still. The two must match exactly. Pixels would fail at random, since the Lotus dial changes over time. The states:

- **Timer:** Ready, a Selected Preset Adjusted, counting, paused with "This lesson", "Tap again", and at 0:00.
- **History:** empty, and with Lessons, one open.
- **Settings,** and the install banner with the guide open.
- In English and Spanish; Glow and Bead, light and dark, and Auto; at 402 × 874 and 375 × 667, and in landscape at 874 × 402.

Permanent visual tests (Playwright, a browser in CI, goldens to update with every change to the look) are not part of this; they could be a ticket of their own.

## Acceptance criteria

- [ ] `src/` holds only `main.js`, `architecture.test.js` and `features/`, with the features in the tree above.
- [ ] `main.js` only imports the features' public APIs and registers their controllers.
- [ ] Every feature has an `index.js`, and from outside it is imported only as `@features/<name>`.
- [ ] `src/architecture.test.js` passes, and fails with a clear message when one of rules 2, 4, 5, 6, 7 or 9 is broken (tried on purpose for each, then undone).
- [ ] `docs/agents/architecture.md` has the rules, and `AGENTS.md` links to it.
- [ ] After step 1, `dist/` is byte-for-byte the same as before.
- [ ] The 176 tests still pass (some now in other files), plus the architecture test.
- [ ] The golden matches in every state after steps 2, 3 and 4.
- [ ] `npm run build` works, and the dev server works at the root, where the Simulator's Home Screen app points.
- [ ] **In the iOS Simulator as the Home Screen app,** opened from its icon, with real taps: a Run started, paused, resumed and run to 0:00 with the Chime; History; Settings, changing the Chime, the Theme and the language; landscape. The done comment has screenshots from before and after for the same states.

## Testing

- `src/architecture.test.js` is the only new test. Tests that move keep testing the same thing through the same interface.
- The golden and the Simulator, as above.
- Nothing for the real iPhone ([issue 20](20-real-iphone-acceptance-test.md)): nothing the Teacher sees changes.
