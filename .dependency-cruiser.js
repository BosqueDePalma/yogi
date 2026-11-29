// The folder rules 5, 6 and 9 (docs/agents/architecture.md) in JS, and dead code (ticket 32),
// checked by `npm run deps`. src/architecture.test.js checks the rest. Chosen over
// eslint-plugin-boundaries in ticket 31.
/** @type {import("dependency-cruiser").IConfiguration} */
export default {
  forbidden: [
    {
      name: "feature-public-api",
      comment:
        "Rule 5: reach another feature only through its public API, its index.js. Export what you need from there and import @features/<name>.",
      severity: "error",
      from: { path: "^src/features/([^/]+)/" },
      to: { path: "^src/features/(?!$1/)[^/]+/", pathNot: "^src/features/[^/]+/index\\.js$" },
    },
    {
      name: "main-public-api",
      comment: "Rule 3 and 5: main.js uses each feature only through its public API, @features/<name>.",
      severity: "error",
      from: { path: "^src/main\\.js$" },
      to: { path: "^src/features/", pathNot: "^src/features/[^/]+/index\\.js$" },
    },
    {
      name: "feature-by-alias",
      comment:
        "Rule 6: import another feature as @features/<name>, never by a relative path out of the feature.",
      severity: "error",
      from: { path: "^src/(?:main\\.js$|features/([^/]+)/)" },
      to: { path: "^src/features/(?!$1/)", dependencyTypesNot: ["aliased-tsconfig-paths"] },
    },
    {
      name: "own-feature-relative",
      comment: "Rule 6: inside a feature, use relative paths (./lotus_dial.js), not its own @features/<name>.",
      severity: "error",
      from: { path: "^src/features/([^/]+)/" },
      to: { path: "^src/features/$1/", dependencyTypes: ["aliased-tsconfig-paths"] },
    },
    {
      name: "shared-uses-no-feature",
      comment: "Rule 9: shared imports no feature. Move what it needs into shared, or the code into that feature.",
      severity: "error",
      from: { path: "^src/features/shared/" },
      to: { path: "^src/features/(?!shared/)" },
    },
    {
      name: "no-feature-cycles",
      comment: "Rule 9: features never import each other in a cycle. Move what they share into one of them, or into shared.",
      severity: "error",
      scope: "folder",
      from: { path: "^src/features/" },
      to: { path: "^src/features/", circular: true },
    },
    {
      name: "unreachable-from-main",
      comment:
        "Dead code: nothing imports this file, directly or through others, from main.js. Delete it, or import it where it's needed. (Not no-orphans: two dead files that import each other aren't orphans.)",
      severity: "error",
      from: { path: "^src/main\\.js$" },
      to: { path: "^src/", pathNot: "\\.test\\.js$", reachable: false },
    },
    {
      name: "not-to-unresolvable",
      comment: "An import that leads nowhere, like @features/<a feature that doesn't exist>. The other rules can't see past it.",
      severity: "error",
      from: {},
      to: { couldNotResolve: true },
    },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    // jsconfig.json says what @features/<name> is, as vite.config.js does for the build.
    tsConfig: { fileName: "jsconfig.json" },
  },
};
