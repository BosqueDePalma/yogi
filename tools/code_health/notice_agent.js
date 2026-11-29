// The launchd agent that runs weekly_notice.js on Thursdays at 12:00 (ticket 32): its plist in
// ~/Library/LaunchAgents, loaded for this user. Both change the Mac, outside the repo.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { ROOT } from "./cruise.js";
import { LOG_DIR } from "./notice_log.js";

const LABEL = "com.yogi-timer.code-health";
const PLIST = join(homedir(), "Library/LaunchAgents", `${LABEL}.plist`);
const DOMAIN = `gui/${process.getuid()}`;

// It names this Node binary (its folder has npm, for weekly_notice.js) and this checkout: after moving either, or changing Node with asdf,
// install again.
export const agentPlist = () => `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>${LABEL}</string>
  <key>ProgramArguments</key>
  <array><string>${process.execPath}</string><string>${join(ROOT, "tools/code_health/weekly_notice.js")}</string></array>
  <key>WorkingDirectory</key><string>${ROOT}</string>
  <key>EnvironmentVariables</key>
  <dict><key>PATH</key><string>${dirname(process.execPath)}:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin</string></dict>
  <key>StartCalendarInterval</key>
  <dict><key>Weekday</key><integer>4</integer><key>Hour</key><integer>12</integer><key>Minute</key><integer>0</integer></dict>
  <key>StandardErrorPath</key><string>${join(LOG_DIR, "notice_agent.err.log")}</string>
</dict>
</plist>
`;

const loaded = () => {
  try {
    execFileSync("launchctl", ["print", `${DOMAIN}/${LABEL}`], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
};

export function install() {
  if (loaded()) execFileSync("launchctl", ["bootout", `${DOMAIN}/${LABEL}`]);
  mkdirSync(LOG_DIR, { recursive: true });
  writeFileSync(PLIST, agentPlist());
  execFileSync("launchctl", ["bootstrap", DOMAIN, PLIST]);
  console.log(`Installed ${PLIST}: Thursdays at 12:00. Run it now with: launchctl kickstart ${DOMAIN}/${LABEL}`);
}

export function uninstall() {
  if (loaded()) execFileSync("launchctl", ["bootout", `${DOMAIN}/${LABEL}`]);
  if (existsSync(PLIST)) rmSync(PLIST);
  console.log(`Removed ${PLIST}. The log stays in ${LOG_DIR}.`);
}

export const agentInstalled = () => existsSync(PLIST);
