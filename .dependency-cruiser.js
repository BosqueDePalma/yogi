// The folder rules 5, 6 and 9 (docs/agents/architecture.md), checked by `npm run deps`.
// eslint.config.js checks 5, 6 and 9 too, and src/architecture.test.js the rest: ticket 31
// tries the tools side by side.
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
