// `npm run health:status`: a few lines on code health, from the Mac's weekly log. Local and quick
// (no network), so the SessionStart hook in .claude/settings.json runs it at the start of every
// Claude Code session (ticket 32).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "./cruise.js";
import { agentInstalled } from "./notice_agent.js";
import { readEntries } from "./notice_log.js";
import { healthStatus } from "./notices.js";

// The date in CODE_HEALTH.md's "Last reviewed: 2026-11-29" line.
const reviewedOn = readFileSync(join(ROOT, "CODE_HEALTH.md"), "utf8").match(/^Last reviewed: (\d{4}-\d{2}-\d{2})$/m)[1];

process.stdout.write(healthStatus({ entries: readEntries(), agentInstalled: agentInstalled(), now: new Date(), reviewedOn }));
