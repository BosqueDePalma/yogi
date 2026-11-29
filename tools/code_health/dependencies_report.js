// What `npm outdated` and `npm audit` say, in words: for the weekly run's summary (Markdown) and
// the code_health page (HTML). Pure: npm_checks.js runs npm and hands its JSON over (ticket 32).

// `npm outdated --json`: each package behind, with the version we have, the one package.json
// allows and the newest.
export const outdated = (json) =>
  Object.entries(json).map(([name, { current, wanted, latest }]) => ({ name, current, wanted, latest }));

// `npm audit --json`: each vulnerable package, its severity, and why: its own advisories, or
// the vulnerable packages it brings in.
export const vulnerabilities = (json) =>
  Object.values(json.vulnerabilities).map(({ name, severity, via }) => ({
    name,
    severity,
    advisories: via.filter((v) => typeof v === "object").map(({ title, url }) => ({ title, url })),
    from: via.filter((v) => typeof v === "string"),
  }));

// A moment as the page and the summary write it, in CST (UTC−6, all year), whatever the clock of
// the machine that writes it, the workflow's included: "29 Nov 2026, 16:10 CST".
export const cstStamp = (date) =>
  `${new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Etc/GMT+6" }).format(date)} CST`;

// The report: when npm was asked, what's behind, how many vulnerabilities reach the iPhone (`npm audit --omit=dev`),
// and every vulnerability, build tools included (`npm audit`).
export const dependencyReport = ({ checkedAt, outdatedJson, auditJson, shippedAuditJson }) => ({
  checkedAt: cstStamp(checkedAt),
  outdated: outdated(outdatedJson),
  shipped: shippedAuditJson.metadata.vulnerabilities.total,
  vulnerabilities: vulnerabilities(auditJson),
});

// Just the numbers, for the Mac's weekly log and the session's health status.
export const dependencyCounts = ({ checkedAt, outdated, shipped, vulnerabilities }) => ({
  checkedAt,
  behind: outdated.length,
  shipped,
  all: vulnerabilities.length,
});

const why = ({ advisories, from }, link) =>
  [...advisories.map(link), ...(from.length ? [`from ${from.join(", ")}`] : [])].join("; ");

const summary = ({ outdated, shipped, vulnerabilities }) => ({
  outdated: outdated.length ? `${outdated.length} behind` : "none behind",
  shipped: `${shipped} in what reaches the iPhone`,
  all: `${vulnerabilities.length} with the build tools`,
});

export function dependenciesMarkdown(report) {
  const words = summary(report);
  const lines = ["## Dependencies", "", `Asked npm on ${report.checkedAt}.`, "", `**Outdated** (\`npm outdated\`): ${words.outdated}.`];
  if (report.outdated.length) {
    lines.push("", "| Package | Current | Wanted | Latest |", "|---|---|---|---|");
    lines.push(...report.outdated.map(({ name, current, wanted, latest }) => `| ${name} | ${current} | ${wanted} | ${latest} |`));
  }
  lines.push("", `**Vulnerabilities** (\`npm audit\`): ${words.shipped}, ${words.all}.`);
  if (report.vulnerabilities.length) {
    lines.push("", "| Package | Severity | Why |", "|---|---|---|");
    lines.push(...report.vulnerabilities.map((v) => `| ${v.name} | ${v.severity} | ${why(v, ({ title, url }) => `[${title}](${url})`)} |`));
  }
  return `${lines.join("\n")}\n`;
}

const escape = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const table = (head, rows) =>
  `<table><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr>${rows.map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join("")}</tr>`).join("")}</table>`;

export function dependenciesHtml(report) {
  const words = summary(report);
  const parts = ["<h2>Dependencies</h2>", `<p>Asked npm on ${report.checkedAt}.</p>`, `<p><b>Outdated</b> (<code>npm outdated</code>): ${words.outdated}.</p>`];
  if (report.outdated.length) {
    parts.push(table(["Package", "Current", "Wanted", "Latest"], report.outdated.map(({ name, current, wanted, latest }) => [name, current, wanted, latest].map(escape))));
  }
  parts.push(`<p><b>Vulnerabilities</b> (<code>npm audit</code>): ${words.shipped}, ${words.all}.</p>`);
  if (report.vulnerabilities.length) {
    const link = ({ title, url }) => `<a href="${escape(url)}">${escape(title)}</a>`;
    parts.push(table(["Package", "Severity", "Why"], report.vulnerabilities.map((v) => [escape(v.name), v.severity, why({ ...v, from: v.from.map(escape) }, link)])));
  }
  return parts.join("\n");
}
