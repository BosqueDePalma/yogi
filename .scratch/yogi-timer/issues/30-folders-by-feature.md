# Folders by feature

Status: resolved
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

- [x] `src/` holds only `main.js`, `architecture.test.js` and `features/`, with the features in the tree above.
- [x] `main.js` only imports the features' public APIs and registers their controllers.
- [x] Every feature has an `index.js`, and from outside it is imported only as `@features/<name>`.
- [x] `src/architecture.test.js` passes, and fails with a clear message when one of rules 2, 4, 5, 6, 7 or 9 is broken (tried on purpose for each, then undone).
- [x] `docs/agents/architecture.md` has the rules, and `AGENTS.md` links to it.
- [x] After step 1, `dist/` is byte-for-byte the same as before.
- [x] The 176 tests still pass (some now in other files), plus the architecture test.
- [x] The golden matches in every state after steps 2, 3 and 4 (checked once, after the last step, which holds them all; see the done comment).
- [x] `npm run build` works, and the dev server works at the root, where the Simulator's Home Screen app points.
- [x] **In the iOS Simulator as the Home Screen app,** opened from its icon, with real taps: a Run started, paused, resumed and run to 0:00 with the Chime; History; Settings, changing the Chime, the Theme and the language; landscape. The done comment has screenshots from before and after for the same states.

## Testing

- `src/architecture.test.js` is the only new test. Tests that move keep testing the same thing through the same interface.
- The golden and the Simulator, as above.
- Nothing for the real iPhone ([issue 20](20-real-iphone-acceptance-test.md)): nothing the Teacher sees changes.

## Comments

### 2026-11-28, done.

One commit per step: `478fc4b` the moves, `551b55c` `format.js` split and the Settings controller, `f40b3d0` the public APIs, the alias and the architecture test, `add0bb8` the CSS split.

**Changed from the plan:**
- **Steps 2 and 3 swapped.** The architecture test couldn't pass while `language` and `lessons` needed each other through `format.js`, so `format.js` was split first.
- **`shared/clock.js`** (m:ss) is new: the countdown (`timer`) and the Run lines (`lessons`) write time the same way, so it went to `shared`.
- **`.chime-heading` became `.settings-heading`** too, beside `.segmented` and `.segmented-option`: the three rows' headings belong to Settings.
- **`lessons/app_store.js` reads `globalThis.localStorage`,** so another feature's test can load `@features/lessons` in Node, where there is none; the store then keeps its state in memory. `docs/agents/architecture.md` says so.
- **Landscape rules for the corner items stay with their feature:** the Install pill's `top` and the banner's `--above-lotus` in `install_guide.css`, the EN · ES switch's `top` in `language.css`, each beside its portrait rule. In `timer.css` they came before those portrait rules in the cascade and lost to them (found by reading for the pill, and by the cascade check below for `--above-lotus`).
- The CSS now comes in this order: `shared` (sheet, base), `language`, `lessons`, `timer`, `history`, `settings`, `install_guide`, `theme`.

**How it was proved:**
- **Step 1:** `dist/` byte-for-byte the same as before.
- **Tests:** 183 pass, the 176 from before plus 7 in `src/architecture.test.js`. Each rule was broken on purpose and the test failed with its message: a file loose in `src/`, a `utils` feature, a feature with no `index.js`, a deep import, a `../` into another feature, `lotusDial2.js`, `shared` importing `lessons`, and `language` importing `lessons` (a cycle). On macOS `CountDown.js` and `countdown.js` are one file, which is why rule 7 exists.
- **Cascade check** (a script comparing the built CSS from before and after): all 748 declarations kept, in the same `@media`, on the same selectors (the renamed classes mapped). Of the 627 pairs of same-specificity rules for one property whose order changed, 30 have selectors that could meet on one element; in the page none of them do, in any state. The one real conflict (`--above-lotus` in landscape with the banner) is fixed above.
- **Golden** (computed style, attributes and text of every element, `::before`/`::after`/`::backdrop` included, animations brought to their end, the clock held still), before against after, after the CSS split, which covers every step:
  - **108 states, each in light and in dark mode:**
    - at 402 × 874, 375 × 667 and 874 × 402;
    - in Glow, Bead and Auto, in English and Spanish;
    - Ready, Selected, counting, paused, "Tap again", 0:00, Settings, History empty and with a Lesson open, and the install banner, the guide and the pill.
  - **Light: all 108 identical.** 100 matched on the first pass. 8 matched when run again in the front tab. They had run while their tab was in the background, where the browser doesn't paint, so the `ResizeObserver` never cleared the hidden "This lesson" list's `data-overflows`.
  - **Dark: 107 identical.** The browser pane follows the app's dark theme, so this was the first run; both builds ran alike in it. 101 matched at once, and 6 more when their scenario was run again: the first pass had caught the Lotus dial's layers, the Settings sheet's `data-closing` or the list's `data-overflows` at another moment, as two runs of the "before" build also did.
  - **The one left: History in landscape with the install banner, in dark mode.**
    - On every pass, the hidden Timer tab's "This lesson" list keeps `data-overflows` before and loses it after.
    - Reproduced by hand, both builds behave the same: the attribute is set on the Timer tab and removed on going to History.
    - The same state matched in light mode, and the next states, back on the Timer tab and on History again, match. It is the same timing on an element nobody can see, not a change.
- **Simulator** (iPhone 17, iOS 26.5), as a new Home Screen app (`?v=30`, so no older service worker answers), in Spanish with Auto (Bead dark at night). The same sequence before and after: Ready, a Selected Preset, counting, paused, Settings, after Stop, History with the Lesson open, landscape. Ready and Selected are identical to the pixel. The others differ only where the clock shows (the countdown and the lotus's progress, the tassel's sway, the Lesson's time). Screenshots: [before](30-folders-by-feature/before-1-ready.png) and [after](30-folders-by-feature/after-1-ready.png) for each state (`before-*` and `after-*`). After the split, also: a Lesson deleted, a Run paused, resumed and run to 0:00, with the celebration and the Chime's speaker in the Dynamic Island ([0:00](30-folders-by-feature/after-9-zero.png)); and in Settings the Chime set to Tingsha (its preview plays), the Theme to Glow and the language to English, the Version line included ([changed](30-folders-by-feature/after-10-settings-changed.png)), then all three set back.
- **Not checked:** that the Chime is heard at 0:00 (the Simulator plays it, but no one listened), and anything on a real iPhone ([issue 20](20-real-iphone-acceptance-test.md)); nothing the Teacher sees changed.

### 2026-11-28, review fixes.

A code review of the commits above found 8 issues; none changed what the Teacher sees. Fixed:
- **The architecture test failed on files that aren't code:** a `.DS_Store` from Finder, or any file not `.js` or `.css` (a `.svg`, a `.json`), with a message blaming its name. Names starting with a dot are skipped now, and rule 7 checks the name before the extensions.
- **A file loose in `src/features/`,** outside a feature folder, passed every rule. A new check allows only feature folders there.
- **The import scanner read one import per line, and no CSS.** It reads every import on a line now, and `@import` in stylesheets (outside comments).
- **The cascade depended on the order of `main.js`'s imports with nothing to hold it:** "Organize Imports" would have changed which rules win. A new check expects the order of ticket 30's golden check, shared first and theme last.
- **The Settings controller wrote the Version line without checking it was there;** it checks `hasVersionTarget` again, as the language controller did.
- **`timer_screen.js` imported `@features/lessons` twice,** one of them as `teaching`, the old file's name; it is one import, `lessons`, now.
- **`lessons/index.js` re-exported all of `lessons.js` with `export *`;** it lists the names other features use. `PRESETS`, `ranMs` and `describeRun` are internal now.
- **The app didn't start in a browser that blocks site data,** because reading `localStorage` throws there before `storage.js` can catch anything (true before ticket 30 too). `shared/phone_storage.js` returns it or undefined; the store and the Chime use it, and carry on from memory.

Proved: 187 tests pass (2 new in `architecture.test.js`, 2 for `phoneStorage`). Each new check was broken on purpose and failed with its message: a loose `src/features/helpers.js`, a second import into `lessons` on one line, a CSS `@import` of `timer.css` from `history.css`, `main.js` with language before shared. A `.DS_Store`, a `.svg` and a commented-out `@import` pass. The built CSS is byte-for-byte the same as at `6815bcc`. In the browser pane the app starts, writes the Version line and selects a Preset, both as usual and with `localStorage` made to throw.
