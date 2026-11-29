// `npm run health:map`: writes the dependency map from the code as it is now.
//   docs/agents/dependencies.md     the map in words, kept in git; dependency_map.test.js fails
//                                    when it no longer matches the code
//   dist/code_health/index.html     the map drawn, by feature and by file, with the words. The
//                                    Pages workflow runs this after the build, so it's published
//                                    at …/yogi/code_health/. Needs Graphviz (`dot`).
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { cruise, cruiseModules, pageOfFiles, ROOT } from "./cruise.js";
import { describeFeatures, describeFiles, HTML, markdown } from "./dependency_map.js";

const modules = cruiseModules();
writeFileSync(join(ROOT, "docs/agents/dependencies.md"), markdown(modules));

const svg = (dot) => execFileSync("dot", ["-Tsvg"], { input: dot, encoding: "utf8" });
const inline = (text) => text.slice(text.indexOf("<svg"));

const STYLE = `<style>
.read{font:15px/1.5 Helvetica,Arial,sans-serif;padding:8px 16px 16px;max-width:980px;color:#222}
.read li{margin:4px 0}.read code{background:#f2f2f2;border-radius:4px;padding:0 3px;font-size:13px}
.read h2{margin:16px 0 4px}.read h3{margin:18px 0 4px}
.read .how{background:#f6f8fb;border-left:4px solid #1a5fb4;padding:8px 12px}
</style>`;

const byFeature = `<div class="read">
<h1>Yogi Timer: dependencies</h1>
<p>Written by <code>npm run health:map</code> from the code, without <code>main.js</code> (it imports every feature), tests and CSS.</p>
<p class="how"><b>How to read it:</b> an arrow <b>A → B</b> means A imports B. When B changes, A may notice; when A changes, B doesn't. Blue arrows go between features, always into an <code>index.js</code>; grey ones stay inside a feature.</p>
<h2>By feature</h2></div>
${inline(svg(cruise("archi")))}
<div class="read"><ul>${describeFeatures(modules, HTML).map((s) => `<li>${s}</li>`).join("")}</ul>
<h2>By file</h2><p>Hover over a file to see only its arrows.</p></div>`;

const byFile = `<div class="read"><h2>By file, in words</h2>${describeFiles(modules, HTML)
  .map(({ feature, sentences }) => `<h3>${feature}</h3><ul>${sentences.map((s) => `<li>${s}</li>`).join("")}</ul>`)
  .join("")}</div>`;

const page = pageOfFiles(svg(cruise("dot")))
  .replace(/<title>.*?<\/title>/, "<title>Yogi Timer: dependencies</title>")
  .replace("</head>", `${STYLE}</head>`)
  .replace(/(<body[^>]*>)/, `$1${byFeature}`)
  .replace("</body>", `${byFile}</body>`);

const out = join(ROOT, "dist/code_health");
mkdirSync(out, { recursive: true });
writeFileSync(join(out, "index.html"), page);
console.log("Wrote docs/agents/dependencies.md and dist/code_health/index.html");
