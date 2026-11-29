// Asks npm what's behind and what's vulnerable, for dependencies_report.js (ticket 32). Needs the
// network. npm exits with 1 when it finds something, so its JSON is read either way.
import { execFileSync } from "node:child_process";
import { ROOT } from "./cruise.js";
import { dependencyReport } from "./dependencies_report.js";

function npmJson(...args) {
  try {
    return JSON.parse(execFileSync("npm", [...args, "--json"], { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }) || "{}");
  } catch (error) {
    if (error.stdout) return JSON.parse(error.stdout);
    throw error;
  }
}

export const npmReport = () =>
  dependencyReport({
    checkedAt: new Date(),
    outdatedJson: npmJson("outdated"),
    auditJson: npmJson("audit"),
    shippedAuditJson: npmJson("audit", "--omit=dev"),
  });
