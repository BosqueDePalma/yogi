// Runs dependency-cruiser on src/ with the map's view (map_config.js), from the repo's root.
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

export const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const bin = (name) => fileURLToPath(new URL(`../../node_modules/.bin/${name}`, import.meta.url));

// Its output as text: "json", "dot" (by file) or "archi" (by feature). A drawing's links are the
// paths under src/, after linkPrefix (source_links.js).
export function cruise(outputType, linkPrefix = "") {
  const args = ["src", "--config", "tools/code_health/map_config.js", "--output-type", outputType];
  return execFileSync(bin("depcruise"), linkPrefix ? [...args, "--prefix", linkPrefix] : args, { cwd: ROOT, encoding: "utf8" });
}

// The modules of its JSON output: each file with what it imports.
export const cruiseModules = () => JSON.parse(cruise("json")).modules;

// An SVG of the map, by file inside its own page that highlights a file's arrows on hover.
export const pageOfFiles = (svg) => execFileSync(bin("depcruise-wrap-stream-in-html"), { input: svg, encoding: "utf8" });
