# Code health, ratchets: types, WebKit smoke test, knip

Status: needs-triage
Type: task
Blocked by: 32

**What to build:** the checks that already have debt, or cost more, brought into the CI with a **ratchet**: today's number is frozen in the repo, the CI fails when it goes up, and it comes down little by little. Not "later": each one is automated from its first day. Noted in the grilling session of 2026-11-29.

## Candidates

- **Types.** TypeScript is already installed (dependency-cruiser needs it). A trial on 2026-11-29 (`checkJs`, from a scratch config) gave **530 errors**, mostly implicit `any` (TS7006, TS7031, TS7005), Node types missing in the tests and tools (TS2591), and properties unknown to the checker (TS2339, Stimulus targets among them). `jsconfig.json` also uses `baseUrl`, deprecated in TypeScript 7.
- **A smoke test in WebKit** (Playwright, Safari's engine): open the built app, start a Run, see it in History. The unit tests run in Node and never load the app, so the CSS order, the service worker and `main.js` mounting the controllers are unchecked; today the Simulator and [ticket 20](20-real-iphone-acceptance-test.md) cover them by hand. About 100 MB of browser in CI.
- **knip,** for exports nothing imports inside files that are alive (ticket 32's rule only finds dead files), and for unused dependencies.

- **The weight of what ships:** the build's size and the service worker's precache, in KB, on the code_health page, to see them grow. Noted on 2026-11-29 with `CODE_HEALTH.md`.
- **Accessibility,** inside the WebKit smoke test once it exists, not as a tool of its own.
- **A line width of 80 for JS,** maybe, not yet. On 2026-11-29, 899 of the 4,991 JS lines are longer than 80, in 74 of 77 files (371 in `src/` outside the tests); the longest is the SVG path in `lotus_dial.js`, at 981. `.editorconfig` sets no width for now. If it comes, it comes as a ratchet (the count of long lines can only go down), not one diff rewrapping everything, and `max_line_length = 80` under `[*.js]` in `.editorconfig`.

## Discarded, with the reason

- **A coverage percentage:** it invites tests that raise the number, against `AGENTS.md`'s literal, readable tests.
- **Prettier:** it would rewrite the whole repo in one diff; the code is already consistent.

## Comments
