// The launchd agent's job, Thursdays at 12:00 (ticket 32): asks gh about the last weekly run of
// the Pages workflow and npm about the dependencies, logs what it finds, and opens a dialog when
// the run needs a look.
// Installed by `npm run health:notice-install`.
import { execFileSync } from "node:child_process";
import { dependencyCounts } from "./dependencies_report.js";
import { appendEntry } from "./notice_log.js";
import { noticeFor, noticeForError } from "./notices.js";
import { npmReport } from "./npm_checks.js";

const REPO = "BosqueDePalma/yogi"; // where the Pages workflow runs

function lastRuns() {
  const args = ["run", "list", "-R", REPO, "--workflow", "pages.yml", "--event", "schedule", "-L", "3", "--json", "databaseId,status,conclusion,createdAt,url"];
  return JSON.parse(execFileSync("gh", args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }));
}

function entryNow(now) {
  try {
    return noticeFor(lastRuns(), now);
  } catch (error) {
    return noticeForError(String(error.stderr || error.message).trim().split("\n")[0], now);
  }
}

// A dialog in the middle of the screen: notices are rare, and a banner is easy to miss.
// AppleScript gets the texts as arguments, never inside its source.
function dialog(notice, url) {
  const buttons = url ? '{"Close", "Open run"}' : '{"Close"}';
  const script = `on run argv
  set answer to display dialog (item 1 of argv) with title "Yogi Timer: code health" buttons ${buttons} default button ${url ? '"Open run"' : '"Close"'} with icon caution
  if button returned of answer is "Open run" then open location (item 2 of argv)
end run`;
  execFileSync("osascript", ["-e", script, notice, url ?? ""]);
}

// What npm says here, for the session's health status: counts only, never a dialog.
function dependenciesNow() {
  try {
    return dependencyCounts(npmReport());
  } catch {
    return null;
  }
}

const entry = { ...entryNow(new Date()), dependencies: dependenciesNow() };
appendEntry(entry);
if (entry.notice) dialog(entry.notice, entry.run?.url);
