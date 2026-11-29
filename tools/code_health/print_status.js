// `npm run health:status`: a few lines on code health, from the Mac's weekly log. Local and quick
// (no network), so the SessionStart hook in .claude/settings.json runs it at the start of every
// Claude Code session (ticket 32).
import { agentInstalled } from "./notice_agent.js";
import { readEntries } from "./notice_log.js";
import { healthStatus } from "./notices.js";

process.stdout.write(healthStatus({ entries: readEntries(), agentInstalled: agentInstalled(), now: new Date() }));
