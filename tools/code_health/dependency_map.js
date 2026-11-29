// The dependency map in words: which feature uses which, and what each file imports and who
// imports it, written from dependency-cruiser's modules (its JSON output's `modules`), so the
// words change when the imports do. No I/O here; write_map.js runs the tools and writes files.
//
//   describeFeatures(modules, style)  one sentence per feature, in the order the map reads
//   describeFiles(modules, style)     [{ feature, sentences }], one sentence per file
//   roles(modules)                    { feature: "top" | "middle" | "island" | "base" }
//   markdown(modules)                 docs/agents/dependencies.md
//
// `style` says how to mark a feature's name and a file's name: MARKDOWN or HTML.

export const MARKDOWN = { feature: (name) => `**${name}**`, file: (name) => `\`${name}\`` };
export const HTML = { feature: (name) => `<b>${name}</b>`, file: (name) => `<code>${name}</code>` };

const featureOf = (path) => path.match(/^src\/features\/([^/]+)\//)?.[1];
const fileOf = (path) => path.split("/").at(-1);
const list = (items) => (items.length <= 1 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`);

// A feature's role, in the order the map reads, left to right: "top" uses others and no other
// uses it, "middle" both, "island" neither, and "base" is used and uses none.
const ROLES = ["top", "middle", "island", "base"];

// Which features each feature uses, and from which of its files.
function featureGraph(modules) {
  const features = [...new Set(modules.map((m) => featureOf(m.source)).filter(Boolean))].sort();
  const uses = new Map(features.map((name) => [name, new Map()]));
  for (const m of modules) {
    const from = featureOf(m.source);
    for (const d of m.dependencies) {
      const to = featureOf(d.resolved);
      if (from && to && to !== from) uses.get(from).set(to, new Set([...(uses.get(from).get(to) ?? []), fileOf(m.source)]));
    }
  }
  const usedBy = (name) => features.filter((other) => uses.get(other).has(name));
  const role = (name) => (uses.get(name).size ? (usedBy(name).length ? "middle" : "top") : usedBy(name).length ? "base" : "island");
  const ordered = [...features].sort((a, b) => ROLES.indexOf(role(a)) - ROLES.indexOf(role(b)) || a.localeCompare(b));
  return { ordered, uses, usedBy, role };
}

// Each feature's role, as { timer: "top", …, shared: "base" }, in the order the map reads.
export function roles(modules) {
  const { ordered, role } = featureGraph(modules);
  return Object.fromEntries(ordered.map((name) => [name, role(name)]));
}

export function describeFeatures(modules, style) {
  const { ordered, uses, usedBy } = featureGraph(modules);
  return ordered.map((name) => {
    const used = [...uses.get(name).keys()].sort((a, b) => ordered.indexOf(a) - ordered.indexOf(b));
    const users = usedBy(name);
    if (!used.length && !users.length) return `${style.feature(name)} uses no other feature and none uses it: an island, only ${style.file("main.js")} imports it.`;
    const from = used.map((other) => `${other} from ${list([...uses.get(name).get(other)].sort().map(style.file))}`);
    const usesText = used.length ? `${style.feature(name)} uses ${list(used.map(style.feature))} (${from.join("; ")}).` : `${style.feature(name)} uses no other feature: a base.`;
    const usedByText = users.length ? `Used by ${list(users.map(style.feature))}.` : `No feature uses it, only ${style.file("main.js")}.`;
    return `${usesText} ${usedByText}`;
  });
}

export function describeFiles(modules, style) {
  const { ordered } = featureGraph(modules);
  const importers = new Map();
  for (const m of modules) for (const d of m.dependencies) importers.set(d.resolved, [...(importers.get(d.resolved) ?? []), m.source]);
  // index.js first, the public API; then the rest by name.
  const isIndex = (m) => fileOf(m.source) === "index.js";
  const byName = (a, b) => isIndex(b) - isIndex(a) || a.source.localeCompare(b.source);

  return ordered.map((feature) => {
    const sentences = modules
      .filter((m) => featureOf(m.source) === feature)
      .sort(byName)
      .map((m) => {
        const file = fileOf(m.source);
        const own = m.dependencies.filter((d) => featureOf(d.resolved) === feature).map((d) => style.file(fileOf(d.resolved)));
        const other = m.dependencies.filter((d) => featureOf(d.resolved) !== feature).map((d) => `${style.feature(featureOf(d.resolved))} (${style.file(fileOf(d.resolved))})`);
        let does;
        if (file === "index.js") does = own.length ? `is the public API: it exports ${list(own)}` : "is the public API";
        else if (own.length && other.length) does = `uses ${list(own)}, and from other features, ${list(other)}`;
        else if (own.length) does = `uses ${list(own)}`;
        else if (other.length) does = `uses, from other features, ${list(other)}`;
        else does = "imports nothing";
        const by = (importers.get(m.source) ?? []).map((path) => (featureOf(path) === feature ? style.file(fileOf(path)) : `${style.file(fileOf(path))} of ${style.feature(featureOf(path))}`));
        const usedBy = by.length ? ` Used by ${list(by)}.` : file === "index.js" ? ` Imported by ${style.file("main.js")}.` : "";
        return `${style.file(file)} ${does}.${usedBy}`;
      });
    return { feature, sentences };
  });
}

export function markdown(modules) {
  const files = describeFiles(modules, MARKDOWN).flatMap(({ feature, sentences }) => [`### ${feature}`, "", ...sentences.map((s) => `- ${s}`), ""]);
  return [
    "# Dependencies, in words",
    "",
    "<!-- Written by `npm run health:map` from dependency-cruiser: don't edit by hand. `npm run health` fails when it no longer matches the code. -->",
    "",
    "How the features of `src/` use each other, read from their imports, without `main.js` (it imports every feature), tests and CSS. The drawing is at `…/yogi/code_health/` once published, or `dist/code_health/index.html` after `npm run health:map`. The rules are in [architecture.md](architecture.md).",
    "",
    "**How to read it:** *A uses B* means A imports B. When B changes, A may notice; when A changes, B doesn't. Between features, a file always imports the other feature's `index.js`.",
    "",
    "## By feature",
    "",
    ...describeFeatures(modules, MARKDOWN).map((s) => `- ${s}`),
    "",
    "## By file",
    "",
    ...files,
  ].join("\n");
}
