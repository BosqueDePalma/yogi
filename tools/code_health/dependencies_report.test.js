import { describe, expect, it } from "vitest";
import { dependenciesHtml, dependenciesMarkdown, dependencyCounts, dependencyReport } from "./dependencies_report.js";

// What npm said on 2026-11-29, trimmed to the fields the report reads.
const NPM = {
  checkedAt: new Date("2026-11-29T22:10:31Z"),
  outdatedJson: {
    typescript: { current: "6.0.3", wanted: "6.0.3", latest: "7.0.2", dependent: "yogi-timer" },
    vite: { current: "8.3.8", wanted: "8.4.0", latest: "8.4.0", dependent: "yogi-timer" },
  },
  auditJson: {
    vulnerabilities: {
      glob: {
        name: "glob",
        severity: "moderate",
        via: [{ title: "Glob: AbortSignal cancellation bypass", url: "https://github.com/advisories/GHSA-3g3m-2fjr-6pw4" }, "minimatch"],
      },
      "vite-plugin-pwa": { name: "vite-plugin-pwa", severity: "moderate", via: ["workbox-build"] },
    },
    metadata: { vulnerabilities: { total: 2 } },
  },
  shippedAuditJson: { vulnerabilities: {}, metadata: { vulnerabilities: { total: 0 } } },
};

const NOTHING = {
  checkedAt: new Date("2026-12-03T15:04:00Z"),
  outdatedJson: {},
  auditJson: { vulnerabilities: {}, metadata: { vulnerabilities: { total: 0 } } },
  shippedAuditJson: { vulnerabilities: {}, metadata: { vulnerabilities: { total: 0 } } },
};

describe("the dependencies, in words", () => {
  it("reads what's behind and what's vulnerable from npm", () => {
    expect(dependencyReport(NPM)).toEqual({
      checkedAt: "29 Nov 2026, 22:10 UTC",
      outdated: [
        { name: "typescript", current: "6.0.3", wanted: "6.0.3", latest: "7.0.2" },
        { name: "vite", current: "8.3.8", wanted: "8.4.0", latest: "8.4.0" },
      ],
      shipped: 0,
      vulnerabilities: [
        {
          name: "glob",
          severity: "moderate",
          advisories: [{ title: "Glob: AbortSignal cancellation bypass", url: "https://github.com/advisories/GHSA-3g3m-2fjr-6pw4" }],
          from: ["minimatch"],
        },
        { name: "vite-plugin-pwa", severity: "moderate", advisories: [], from: ["workbox-build"] },
      ],
    });
  });

  it("writes Markdown for the weekly run's summary", () => {
    expect(dependenciesMarkdown(dependencyReport(NPM))).toBe(`## Dependencies

Asked npm on 29 Nov 2026, 22:10 UTC.

**Outdated** (\`npm outdated\`): 2 behind.

| Package | Current | Wanted | Latest |
|---|---|---|---|
| typescript | 6.0.3 | 6.0.3 | 7.0.2 |
| vite | 8.3.8 | 8.4.0 | 8.4.0 |

**Vulnerabilities** (\`npm audit\`): 0 in what reaches the iPhone, 2 with the build tools.

| Package | Severity | Why |
|---|---|---|
| glob | moderate | [Glob: AbortSignal cancellation bypass](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4); from minimatch |
| vite-plugin-pwa | moderate | from workbox-build |
`);
  });

  it("writes HTML for the code_health page", () => {
    expect(dependenciesHtml(dependencyReport(NPM))).toBe(`<h2>Dependencies</h2>
<p>Asked npm on 29 Nov 2026, 22:10 UTC.</p>
<p><b>Outdated</b> (<code>npm outdated</code>): 2 behind.</p>
<table><tr><th>Package</th><th>Current</th><th>Wanted</th><th>Latest</th></tr><tr><td>typescript</td><td>6.0.3</td><td>6.0.3</td><td>7.0.2</td></tr><tr><td>vite</td><td>8.3.8</td><td>8.4.0</td><td>8.4.0</td></tr></table>
<p><b>Vulnerabilities</b> (<code>npm audit</code>): 0 in what reaches the iPhone, 2 with the build tools.</p>
<table><tr><th>Package</th><th>Severity</th><th>Why</th></tr><tr><td>glob</td><td>moderate</td><td><a href="https://github.com/advisories/GHSA-3g3m-2fjr-6pw4">Glob: AbortSignal cancellation bypass</a>; from minimatch</td></tr><tr><td>vite-plugin-pwa</td><td>moderate</td><td>from workbox-build</td></tr></table>`);
  });

  it("says so, without tables, when nothing is behind or vulnerable", () => {
    expect(dependenciesMarkdown(dependencyReport(NOTHING))).toBe(`## Dependencies

Asked npm on 3 Dec 2026, 15:04 UTC.

**Outdated** (\`npm outdated\`): none behind.

**Vulnerabilities** (\`npm audit\`): 0 in what reaches the iPhone, 0 with the build tools.
`);
  });

  it("counts them for the Mac's weekly log", () => {
    expect(dependencyCounts(dependencyReport(NPM))).toEqual({ checkedAt: "29 Nov 2026, 22:10 UTC", behind: 2, shipped: 0, all: 2 });
  });
});
