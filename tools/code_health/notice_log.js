// Where the Mac keeps its weekly checks (ticket 32): one JSON line each, in ~/Library/Logs, which
// Console.app shows. Ticket 34's app would read the same file.
import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

export const LOG_DIR = join(homedir(), "Library/Logs/yogi-timer");
const LOG = join(LOG_DIR, "code_health.jsonl");

export function appendEntry(entry) {
  mkdirSync(LOG_DIR, { recursive: true });
  appendFileSync(LOG, `${JSON.stringify(entry)}\n`);
}

export const readEntries = () =>
  existsSync(LOG) ? readFileSync(LOG, "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line)) : [];
