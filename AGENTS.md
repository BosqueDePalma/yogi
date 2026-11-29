# AGENTS.md

## Agent skills

### Issue tracker

Issues live as local markdown files under `.scratch/<feature>/`. See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`, recorded as `Status:` lines in issue files. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.

### Architecture

`src/` is folders by feature, each with a public API (`index.js`) imported as `@features/<name>`. Read `docs/agents/architecture.md` before adding or moving code; `npm run health` checks the rules (dependency-cruiser and `src/architecture.test.js`); `docs/agents/dependencies.md` says, in words, which feature uses which.

## Code health at the start of a session

[CODE_HEALTH.md](CODE_HEALTH.md) lists every check, when it runs, and how to remove it; read it before adding one. A SessionStart hook (`.claude/settings.json`) runs `npm run health:status`, whose `Code health:` lines open each session. Before anything else, tell the user any line that isn't a passed check: a failed or missing weekly check, the Mac not checking, dependencies behind or vulnerable, the weekly agent not installed (offer `npm run health:notice-install`, and run it only on their yes), or a review of the practices past due.

## Pushing

`git push` first runs `npm run health` and `npm run build` (`.githooks/pre-push`, turned on by `npm install`). Never skip it with `--no-verify`: when it fails, fix what it says.

## Tests

- In `expect`, compare against a complete object or array literal (`toEqual({ ... })`) that shows the expected values as they are: names, hex codes, percentages, sizes.
- Don't build the expected value with code (`slice`, `map`, `every`, `filter`, shared constants). Whoever reads the test should see the result without running anything.

## Code

- Avoid flag arguments: functions that take a boolean that changes what they do (`build_csv(images, true)`). At the call site, you can't tell what `true` means. Write two functions with their own names and let the caller pick one. If they share code, they can call an internal function that takes the actual data, not a boolean.
