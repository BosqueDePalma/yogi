// The folder rules (docs/agents/architecture.md), checked on every `npm test`, so the Pages
// workflow never publishes a build that breaks them. Each failure says what to do instead.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, posix, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const SRC = dirname(fileURLToPath(import.meta.url));
const ROOT = ["architecture.test.js", "features", "main.js"];
const BY_KIND = ["common", "components", "controllers", "helpers", "lib", "services", "styles", "types", "utils"];
const NAME = /^[a-z0-9]+(_[a-z0-9]+)*$/;
const FILE = /^[a-z0-9]+(_[a-z0-9]+)*(\.test)?\.(js|css)$/;
// import … from "x", import "x", export … from "x" and import("x"), outside comments.
const IMPORT = /^(?!\s*(?:\/\/|\/?\*))[^\n]*?\b(?:from|import)\s*\(?\s*["']([^"']+)["']/gm;

// Every file under src/, as "features/timer/timer_screen.js".
function walk(dir = SRC) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [relative(SRC, path).split(sep).join("/")];
  });
}

const files = walk();
const features = readdirSync(join(SRC, "features")).filter((name) => statSync(join(SRC, "features", name)).isDirectory());
const featureOf = (file) => file.match(/^features\/([^/]+)\//)?.[1] ?? null;
const imports = files
  .filter((file) => file.endsWith(".js"))
  .flatMap((file) => [...readFileSync(join(SRC, file), "utf8").matchAll(IMPORT)].map(([, spec]) => ({ file, spec })));

// Which features each feature imports, whichever way it imports them.
function featureGraph() {
  const graph = new Map(features.map((name) => [name, new Set()]));
  for (const { file, spec } of imports) {
    const from = featureOf(file);
    const to = spec.startsWith(".") ? featureOf(posix.normalize(posix.join(posix.dirname(file), spec))) : spec.match(/^@features\/([^/]+)/)?.[1];
    if (from && to && to !== from) graph.get(from).add(to);
  }
  return graph;
}

describe("the folders", () => {
  it("hold only main.js, this test and features/ at the root of src/ (rules 2, 3 and 4)", () => {
    const strays = readdirSync(SRC).filter((name) => !ROOT.includes(name));
    expect(strays.map((name) => `src/${name}: only main.js, architecture.test.js and features/ belong here; move it into its feature, or features/shared when two features use it`)).toEqual([]);
  });

  it("name a feature after what it is for, not a kind of file (rules 1 and 4)", () => {
    const byKind = features.filter((name) => BY_KIND.includes(name));
    expect(byKind.map((name) => `features/${name}: a folder for a kind of file; name the feature after what it does`)).toEqual([]);
  });

  it("give every feature a public API, index.js (rule 5)", () => {
    const missing = features.filter((name) => !files.includes(`features/${name}/index.js`));
    expect(missing.map((name) => `features/${name} has no index.js: add one exporting what main.js and other features use`)).toEqual([]);
  });

  it("use lowercase snake_case names (rule 7)", () => {
    const bad = files.filter((file) => {
      const parts = file.split("/");
      return !FILE.test(parts.at(-1)) || !parts.slice(0, -1).every((part) => NAME.test(part));
    });
    expect(bad.map((file) => `src/${file}: name files and folders in lowercase snake_case, like lotus_dial.js`)).toEqual([]);
  });
});

describe("the imports", () => {
  it("reach another feature only through its public API, as @features/<name> (rules 5 and 6)", () => {
    const wrong = [];
    for (const { file, spec } of imports) {
      const own = featureOf(file);
      const feature = spec.match(/^@features\/([^/]+)/)?.[1];
      if (spec.startsWith(".")) {
        const target = posix.normalize(posix.join(posix.dirname(file), spec));
        const other = featureOf(target);
        if (!own) wrong.push(`src/${file} imports "${spec}": main.js uses features only through @features/<name>`);
        else if (other !== own) wrong.push(`src/${file} imports "${spec}", inside another feature: import it from @features/${other ?? "<name>"}`);
      } else if (spec.startsWith("@features/")) {
        if (spec !== `@features/${feature}`) wrong.push(`src/${file} imports "${spec}": import @features/${feature}, its public API; anything it doesn't export is internal`);
        else if (feature === own) wrong.push(`src/${file} imports "${spec}", its own feature: use a relative path, like ./${feature}.js`);
        else if (!features.includes(feature)) wrong.push(`src/${file} imports "${spec}": there is no feature ${feature}`);
      }
    }
    expect(wrong).toEqual([]);
  });

  it("keep shared free of every feature (rule 9)", () => {
    const used = [...featureGraph().get("shared") ?? []];
    expect(used.map((name) => `features/shared imports @features/${name}: shared uses no feature; move what it needs into shared, or the code into ${name}`)).toEqual([]);
  });

  it("go one way between features, with no cycle (rule 9)", () => {
    const graph = featureGraph();
    const cycles = new Map(); // one entry per set of features in a cycle
    const visit = (name, path) => {
      if (path.includes(name)) {
        const cycle = [...path.slice(path.indexOf(name)), name];
        const members = [...new Set(cycle)].sort().join();
        if (!cycles.has(members)) cycles.set(members, cycle.join(" → "));
        return;
      }
      for (const next of graph.get(name) ?? []) visit(next, [...path, name]);
    };
    for (const name of features) visit(name, []);
    expect([...cycles.values()].map((cycle) => `${cycle}: these features import each other; move what they share into one of them, or into shared`)).toEqual([]);
  });
});
