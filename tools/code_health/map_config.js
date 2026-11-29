// The dependency map's view of src/: the rules of .dependency-cruiser.js, without main.js (it
// imports every feature), tests and CSS, so the map shows only how the features' code connects.
// Each feature has its colour; the arrows between features, always into an index.js, are blue.
import base from "../../.dependency-cruiser.js";

const COLORS = {
  shared: "#e8e8e8",
  language: "#cfe8ff",
  lessons: "#d6f5d6",
  timer: "#ffe0b3",
  history: "#f3d9ff",
  chime: "#fff3b0",
  settings: "#ffd6e0",
  theme: "#d9f2f2",
  install_guide: "#e6e0ff",
};

const theme = {
  graph: { rankdir: "LR", splines: "true", fontname: "Helvetica", fontsize: "13", nodesep: "0.25", ranksep: "0.9" },
  node: { fontname: "Helvetica", fontsize: "12", shape: "box", style: "rounded,filled", height: "0.3", fillcolor: "#ffffff" },
  edge: { color: "#00000040", arrowsize: "0.6" },
  modules: Object.entries(COLORS).map(([name, color]) => ({
    criteria: { source: `^src/features/${name}(/|$)` },
    attributes: { fillcolor: color, color: "#00000055" },
  })),
  dependencies: [
    { criteria: { resolved: "^src/features/[^/]+/index\\.js$" }, attributes: { color: "#1a5fb4", penwidth: "1.8", arrowsize: "0.8" } },
  ],
};

export default {
  ...base,
  // Without main.js every file looks unreachable: `npm run deps` checks that rule on all of src/.
  forbidden: base.forbidden.filter(({ name }) => name !== "unreachable-from-main"),
  options: {
    ...base.options,
    includeOnly: "^src",
    exclude: { path: ["\\.test\\.js$", "\\.css$", "^src/main\\.js$"] },
    reporterOptions: {
      archi: { collapsePattern: "^src/features/[^/]+", theme },
      dot: { theme },
    },
  },
};
