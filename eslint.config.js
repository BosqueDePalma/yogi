// The folder rules 5, 6 and 9 (docs/agents/architecture.md), checked by `npm run lint`: only
// the boundaries plugin, no other rules. .dependency-cruiser.js checks 5, 6 and 9 too, and
// src/architecture.test.js the rest: ticket 31 tries the tools side by side.
import boundaries from "eslint-plugin-boundaries";

// Any path but the alias: micromatch drops a leading "./" from a pattern, so "../**" can't be told apart from "**".
const NOT_ALIAS = "!@features/**";

export default [
  {
    files: ["src/**/*.js"],
    plugins: { boundaries },
    settings: {
      "boundaries/include": ["src/**/*.js"],
      "boundaries/elements": [
        { type: "feature", pattern: "src/features/*", capture: ["name"] },
      ],
      "boundaries/files": [{ pattern: "src/main.js", category: "main" }],
      // jsconfig.json says what @features/<name> is, as vite.config.js does for the build.
      "import/resolver": { typescript: { project: "./jsconfig.json" } },
    },
    rules: {
      "boundaries/dependencies": [
        "error",
        {
          default: "allow",
          // Also look inside a feature, so it can't import itself as @features/<name>.
          checkInternals: true,
          policies: [
            {
              from: { element: { type: "feature" } },
              disallow: {
                to: { element: { type: "feature", captured: { name: "!{{ from.element.captured.name }}" }, fileInternalPath: "!index.js" } },
              },
              message:
                "Rule 5: reach {{ to.element.captured.name }} only through its public API, its index.js. Export what you need from there and import @features/{{ to.element.captured.name }}.",
            },
            {
              from: { element: { type: "feature" } },
              disallow: {
                to: { element: { type: "feature", captured: { name: "!{{ from.element.captured.name }}" } } },
                dependency: { source: NOT_ALIAS },
              },
              message: "Rule 6: import another feature as @features/{{ to.element.captured.name }}, never by a relative path out of the feature.",
            },
            {
              from: { element: { type: "feature" } },
              disallow: {
                to: { element: { type: "feature", captured: { name: "{{ from.element.captured.name }}" } } },
                dependency: { source: "@features/**" },
              },
              message: "Rule 6: inside a feature, use relative paths (./lotus_dial.js), not its own @features/{{ to.element.captured.name }}.",
            },
            {
              from: { element: { type: "feature", captured: { name: "shared" } } },
              disallow: { to: { element: { type: "feature", captured: { name: "!shared" } } } },
              message:
                "Rule 9: shared imports no feature. Move what it needs into shared, or the code into {{ to.element.captured.name }}.",
            },
            {
              from: { file: { categories: "main" } },
              disallow: { to: { element: { type: "feature", fileInternalPath: "!index.js" } } },
              message: "Rules 3 and 5: main.js uses {{ to.element.captured.name }} only through its public API, @features/{{ to.element.captured.name }}.",
            },
            {
              from: { file: { categories: "main" } },
              disallow: { to: { element: { type: "feature" } }, dependency: { source: NOT_ALIAS } },
              message: "Rule 6: main.js imports features as @features/{{ to.element.captured.name }}, never by a relative path.",
            },
          ],
        },
      ],
    },
  },
];
