// `npm run health:map`: writes the dependency map from the code as it is now.
//   docs/agents/dependencies.md     the map in words, kept in git; dependency_map.test.js fails
//                                    when it no longer matches the code
//   dist/code_health/index.html     the map drawn, by feature and by file, with the words, and
//                                    what npm says of the dependencies (ticket 32). The Pages
//                                    workflow runs this after the build, so it's published at
//                                    …/yogi/code_health/. Needs Graphviz (`dot`) and the network.
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { cruise, cruiseModules, pageOfFiles, ROOT } from "./cruise.js";
import { dependenciesHtml, utcStamp } from "./dependencies_report.js";
import { describeFeatures, describeFiles, HTML, markdown, roles } from "./dependency_map.js";
import { npmReport } from "./npm_checks.js";
import { sourceLinks } from "./source_links.js";

const modules = cruiseModules();
writeFileSync(join(ROOT, "docs/agents/dependencies.md"), markdown(modules));

// How the drawing marks a feature's role: islands get a dashed border, bases a thick one. The
// fill stays the feature's own colour, so a feature looks the same in both views.
const MARKS = {
  island: { border: 'style="rounded,filled,dashed" penwidth="1.6" color="#444444"', cluster: 'style="rounded,dashed" penwidth="1.6"' },
  base: { border: 'penwidth="2.6" color="#333333"', cluster: 'penwidth="2.6"' },
};
const marked = Object.entries(roles(modules)).filter(([, role]) => MARKS[role]);

// By feature, each feature is a node: its border, and its role under its name.
const markFeatures = (dot) =>
  dot.replace(/}\s*$/, `${marked.map(([name, role]) => `  "src/features/${name}" [${MARKS[role].border} label=<${name}<br/><font point-size="9">${role}</font>>]`).join("\n")}\n}\n`);

// By file, each feature is a box around its files: the same border, and its role after its name.
const markFiles = (dot) =>
  marked.reduce((text, [name, role]) => text.replaceAll(`subgraph "cluster_src/features/${name}" {label="${name}"`, `subgraph "cluster_src/features/${name}" {${MARKS[role].cluster} label="${name} (${role})"`), dot);

// Each box opens its code: on GitHub at this commit when the Pages workflow draws it.
const links = sourceLinks(process.env);
const drawnOn = utcStamp(new Date());
const drawnFrom = links.commit
  ? `Drawn from commit <a href="${links.commit.url}"><code>${links.commit.short}</code></a> on ${drawnOn}.`
  : `Drawn from your working copy on ${drawnOn}.`;

const svg = (dot) => execFileSync("dot", ["-Tsvg"], { input: dot, encoding: "utf8" });
const inline = (text) => text.slice(text.indexOf("<svg"));

const STYLE = `<style>
.read{font:15px/1.5 Helvetica,Arial,sans-serif;padding:8px 16px 16px;max-width:980px;color:#222}
.read li{margin:4px 0}.read a{color:#1a5fb4}.read code{background:#f2f2f2;border-radius:4px;padding:0 3px;font-size:13px}
.read h2{margin:16px 0 4px}.read h3{margin:18px 0 4px}
.read table{border-collapse:collapse;margin:6px 0}.read th,.read td{border:1px solid #ddd;padding:3px 8px;text-align:left;font-size:14px}
.read .how{background:#f6f8fb;border-left:4px solid #1a5fb4;padding:8px 12px}
</style>`;

const byFeature = `<div class="read">
<h1>Yogi Timer: dependencies</h1>
<p>Written by <code>npm run health:map</code> from the code, without <code>main.js</code> (it imports every feature), tests and CSS. ${drawnFrom}</p>
<p class="how"><b>How to read it:</b> an arrow <b>A → B</b> means A imports B. When B changes, A may notice; when A changes, B doesn't. Blue arrows go between features, always into an <code>index.js</code>; grey ones stay inside a feature. A dashed border marks an <b>island</b>, a feature that uses none and none uses; a thick one, a <b>base</b>, used by others and using none.</p>
<h2>By feature</h2></div>
${inline(svg(markFeatures(cruise("archi", links.folders))))}
<div class="read"><ul>${describeFeatures(modules, HTML).map((s) => `<li>${s}</li>`).join("")}</ul>
<h2>By file</h2><p>Hover over a file to see only its arrows.</p></div>`;

const byFile = `<div class="read"><h2>By file, in words</h2>${describeFiles(modules, HTML)
  .map(({ feature, sentences }) => `<h3>${feature}</h3><ul>${sentences.map((s) => `<li>${s}</li>`).join("")}</ul>`)
  .join("")}</div>`;

// Only here, not in dependencies.md: it changes with time, not with the code.
const dependencies = `<div class="read">${dependenciesHtml(npmReport())}</div>`;

const page = pageOfFiles(svg(markFiles(cruise("dot", links.files))))
  .replace(/<title>.*?<\/title>/, "<title>Yogi Timer: dependencies</title>")
  .replace("</head>", `${STYLE}</head>`)
  .replace(/(<body[^>]*>)/, `$1${byFeature}`)
  .replace("</body>", `${byFile}${dependencies}</body>`);

const out = join(ROOT, "dist/code_health");
mkdirSync(out, { recursive: true });
writeFileSync(join(out, "index.html"), page);
console.log("Wrote docs/agents/dependencies.md and dist/code_health/index.html");
