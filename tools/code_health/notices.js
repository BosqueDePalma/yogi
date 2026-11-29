// What the Mac makes of the weekly run (ticket 32): one log entry per check, with a notice for
// the dialog when something needs a look, and the lines `npm run health:notices` prints. Pure:
// weekly_notice.js asks gh and writes the log.

const DAY = 24 * 60 * 60 * 1000;
const STALE = 8 * DAY; // a week, and a day for GitHub's delays
const REVIEW = 90 * DAY; // how often CODE_HEALTH.md asks for its practices to be weighed again

const entry = (now, result, run, notice) => ({
  checkedAt: now.toISOString(),
  result,
  run: run && { id: run.databaseId, url: run.url, createdAt: run.createdAt },
  notice,
});

// From `gh run list --event schedule --json databaseId,status,conclusion,createdAt,url`, newest
// first.
export function noticeFor(runs, now) {
  const [last] = runs;
  if (!last) return entry(now, "missing", null, "No weekly run at all: is the schedule in .github/workflows/pages.yml?");
  if (now - new Date(last.createdAt) > STALE) {
    return entry(now, "missing", last, "No weekly run in 8 days: GitHub may have turned the schedule off. Turn it back on in the Actions tab.");
  }
  if (last.status !== "completed") return entry(now, "running", last, "The weekly run hasn't finished: open it later.");
  if (last.conclusion === "success") return entry(now, "success", last, null);
  return entry(now, "failure", last, `The weekly check ended in ${last.conclusion}: open the run to see which step.`);
}

// When gh couldn't answer: no session, no network.
export const noticeForError = (message, now) => entry(now, "unchecked", null, `Couldn't ask GitHub about the weekly run: ${message}`);

// The last 8 entries of the log, newest first, one line each.
export function formatNotices(entries) {
  if (!entries.length) return "No checks yet. Is the agent installed? npm run health:notice-install\n";
  const lines = entries
    .slice(-8)
    .reverse()
    .map(({ checkedAt, result, run, notice }) => [checkedAt.slice(0, 10), result.padEnd(9), notice, run?.url].filter(Boolean).join("  ").trimEnd());
  return `${lines.join("\n")}\n`;
}

// `npm run health:status`: what a session hears first (a SessionStart hook prints it into the
// agent's context, and AGENTS.md says to tell the user). The Mac's last weekly check, and what npm
// said then; the install, when the agent is missing; and a review of the practices themselves
// when CODE_HEALTH.md's "Last reviewed:" date is more than 90 days old.
export function healthStatus({ entries, agentInstalled, now, reviewedOn }) {
  const last = entries.at(-1);
  const day = last?.checkedAt.slice(0, 10);
  const lines = [];
  if (!agentInstalled) lines.push("the weekly notice agent isn't installed on this Mac. Offer to run `npm run health:notice-install`.");
  if (!last) {
    if (agentInstalled) lines.push("no weekly check logged yet; the agent runs on Thursdays at 12:00.");
  } else if (now - new Date(last.checkedAt) > STALE) {
    lines.push(`the Mac last checked on ${day}, more than 8 days ago. See ~/Library/Logs/yogi-timer/notice_agent.err.log.`);
  } else if (last.notice) {
    lines.push(`the weekly check of ${day} needs a look: ${[last.notice, last.run?.url].filter(Boolean).join(" ")}`);
  } else {
    lines.push(`the weekly check passed on ${day}.`);
  }
  const counts = last?.dependencies;
  if (counts) {
    lines.push(`dependencies on ${counts.checkedAt}: ${counts.behind} behind, ${counts.shipped} vulnerabilities in what ships, ${counts.all} with the build tools.`);
  }
  if (now - new Date(reviewedOn) > REVIEW) {
    lines.push(`the practices in CODE_HEALTH.md were last reviewed on ${reviewedOn}, more than 90 days ago. Ask the user whether each is still worth it.`);
  }
  return lines.map((line) => `Code health: ${line}\n`).join("");
}
