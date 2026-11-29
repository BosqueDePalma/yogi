// `npm run health:notices`: the Mac's last 8 weekly checks (ticket 32).
import { readEntries } from "./notice_log.js";
import { formatNotices } from "./notices.js";

process.stdout.write(formatNotices(readEntries()));
