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
// A snake_case name, then any lowercase extensions: lotus_dial.js, countdown.test.js, bowl.mp3.
const FILE = /^[a-z0-9]+(_[a-z0-9]+)*(\.[a-z0-9]+)+$/;
// A line that is a comment, or inside a /* */ comment: its imports are examples, not imports.
const COMMENT_LINE = /^\s*(?:\/\/|\/?\*)/;
// import … from "x", import "x", export … from "x" and import("x"), every one on the line.
const JS_IMPORT = /(?<![\w$.])(?:from|import)\s*\(?\s*["']([^"']+)["']/g;
// @import "x" and @import url("x") in a stylesheet, outside /* */ comments.
const CSS_IMPORT = /@import\s+(?:url\(\s*)?["']([^"']+)["']/g;

// What the system leaves in folders (.DS_Store from Finder, editors' swap files): not code.
const hidden = (name) => name.startsWith(".");
const list = (dir) => readdirSync(dir).filter((name) => !hidden(name));

// Every file under src/, as "features/timer/timer_screen.js".
function walk(dir = SRC) {
  return list(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [relative(SRC, path).split(sep).join("/")];
  });
}

// What a file imports: its specifiers, in order.
function importsOf(file) {
  const text = readFileSync(join(SRC, file), "utf8");
  if (file.endsWith(".css")) return [...text.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(CSS_IMPORT)].map(([, spec]) => spec);
  return text
    .split("\n")
    .filter((line) => !COMMENT_LINE.test(line))
    .flatMap((line) => [...line.matchAll(JS_IMPORT)].map(([, spec]) => spec));
}

const files = walk();
const features = list(join(SRC, "features")).filter((name) => statSync(join(SRC, "features", name)).isDirectory());
const featureOf = (file) => file.match(/^features\/([^/]+)\//)?.[1] ?? null;
const imports = files
  .filter((file) => file.endsWith(".js") || file.endsWith(".css"))
  .flatMap((file) => importsOf(file).map((spec) => ({ file, spec })));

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

// What's wrong with one import, by rules 5 and 6, or null when nothing is.
function wrongImport({ file, spec }) {
  const own = featureOf(file);
  const feature = spec.match(/^@features\/([^/]+)/)?.[1];
  if (spec.startsWith(".")) {
    const other = featureOf(posix.normalize(posix.join(posix.dirname(file), spec)));
    if (!own) return `src/${file} imports "${spec}": main.js uses features only through @features/<name>`;
    if (other !== own && file.endsWith(".css")) return `src/${file} imports "${spec}", inside another feature: a feature's CSS comes in with its own index.js; put the rule in the feature it styles`;
    if (other !== own) return `src/${file} imports "${spec}", inside another feature: import it from @features/${other ?? "<name>"}`;
  } else if (spec.startsWith("@features/")) {
    if (spec !== `@features/${feature}`) return `src/${file} imports "${spec}": import @features/${feature}, its public API; anything it doesn't export is internal`;
    if (feature === own) return `src/${file} imports "${spec}", its own feature: use a relative path, like ./${feature}.js`;
    if (!features.includes(feature)) return `src/${file} imports "${spec}": there is no feature ${feature}`;
  }
  return null;
}

describe("the folders", () => {
  it("hold only main.js, this test and features/ at the root of src/ (rules 2, 3 and 4)", () => {
    const strays = list(SRC).filter((name) => !ROOT.includes(name));
    expect(strays.map((name) => `src/${name}: only main.js, architecture.test.js and features/ belong here; move it into its feature, or features/shared when two features use it`)).toEqual([]);
  });

  it("hold only feature folders in features/ (rules 2 and 4)", () => {
    const loose = list(join(SRC, "features")).filter((name) => !features.includes(name));
    expect(loose.map((name) => `src/features/${name}: only feature folders belong here; move it into the feature it serves, or features/shared when two features use it`)).toEqual([]);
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
  // Ticket 31: dependency-cruiser (feature-public-api, main-public-api, feature-by-alias,
  // own-feature-relative) and eslint-plugin-boundaries (boundaries/dependencies) check this in JS.
  it.skip("reach another feature only through its public API, as @features/<name>, in JS (rules 5 and 6)", () => {
    const js = imports.filter(({ file }) => file.endsWith(".js"));
    expect(js.map(wrongImport).filter(Boolean)).toEqual([]);
  });

  // Neither tool reads CSS, so this one stays.
  it("reach another feature only through its public API, in CSS (rules 5 and 6)", () => {
    const css = imports.filter(({ file }) => file.endsWith(".css"));
    expect(css.map(wrongImport).filter(Boolean)).toEqual([]);
  });

  // Each feature's index.js brings its CSS, so the order of these imports is the cascade's: the
  // order ticket 30 checked state by state. Sorting them (an editor's "organize imports") would
  // change which rule wins. A new feature goes where its CSS should come: after what it builds
  // on, before theme, which colours everything.
  it("bring the features into main.js in the cascade's order, shared first and theme last (rule 3)", () => {
    const order = imports.filter(({ file, spec }) => file === "main.js" && spec.startsWith("@features/")).map(({ spec }) => spec);
    expect(order).toEqual([
      "@features/shared",
      "@features/language",
      "@features/timer",
      "@features/chime",
      "@features/history",
      "@features/settings",
      "@features/install_guide",
      "@features/theme",
    ]);
  });

  // Ticket 31: dependency-cruiser (shared-uses-no-feature) and eslint-plugin-boundaries
  // (boundaries/dependencies) check this in JS. In CSS the test above already bars every
  // import into another feature, so CSS can make neither this mistake nor a cycle.
  it.skip("keep shared free of every feature (rule 9)", () => {
    const used = [...featureGraph().get("shared") ?? []];
    expect(used.map((name) => `features/shared imports @features/${name}: shared uses no feature; move what it needs into shared, or the code into ${name}`)).toEqual([]);
  });

  // Ticket 31: dependency-cruiser (no-feature-cycles) checks this; eslint-plugin-boundaries can't.
  it.skip("go one way between features, with no cycle (rule 9)", () => {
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
