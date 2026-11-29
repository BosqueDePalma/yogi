import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { cruiseModules, ROOT } from "./cruise.js";
import { describeFeatures, describeFiles, markdown, MARKDOWN, roles } from "./dependency_map.js";

// A small src/: timer uses lessons, lessons uses shared, theme is on its own.
const imports = (source, ...resolved) => ({ source, dependencies: resolved.map((path) => ({ resolved: path })) });
const MODULES = [
  imports("src/features/timer/index.js", "src/features/timer/timer_controller.js"),
  imports("src/features/timer/timer_controller.js", "src/features/timer/lotus_dial.js", "src/features/lessons/index.js"),
  imports("src/features/timer/lotus_dial.js"),
  imports("src/features/lessons/index.js", "src/features/lessons/lessons.js"),
  imports("src/features/lessons/lessons.js", "src/features/shared/index.js"),
  imports("src/features/shared/index.js", "src/features/shared/clock.js"),
  imports("src/features/shared/clock.js"),
  imports("src/features/theme/index.js"),
];

describe("the dependency map in words", () => {
  it("gives each feature its role, in the order the map reads", () => {
    expect(roles(MODULES)).toEqual({ timer: "top", lessons: "middle", theme: "island", shared: "base" });
  });

  it("says what each feature uses and who uses it, from the features no one uses to the base", () => {
    expect(describeFeatures(MODULES, MARKDOWN)).toEqual([
      "**timer** uses **lessons** (lessons from `timer_controller.js`). No feature uses it, only `main.js`.",
      "**lessons** uses **shared** (shared from `lessons.js`). Used by **timer**.",
      "**theme** uses no other feature and none uses it: an island, only `main.js` imports it.",
      "**shared** uses no other feature: a base. Used by **lessons**.",
    ]);
  });

  it("says what each file imports and who imports it, index.js first", () => {
    expect(describeFiles(MODULES, MARKDOWN)).toEqual([
      {
        feature: "timer",
        sentences: [
          "`index.js` is the public API: it exports `timer_controller.js`. Imported by `main.js`.",
          "`lotus_dial.js` imports nothing. Used by `timer_controller.js`.",
          "`timer_controller.js` uses `lotus_dial.js`, and from other features, **lessons** (`index.js`). Used by `index.js`.",
        ],
      },
      {
        feature: "lessons",
        sentences: [
          "`index.js` is the public API: it exports `lessons.js`. Used by `timer_controller.js` of **timer**.",
          "`lessons.js` uses, from other features, **shared** (`index.js`). Used by `index.js`.",
        ],
      },
      { feature: "theme", sentences: ["`index.js` is the public API. Imported by `main.js`."] },
      {
        feature: "shared",
        sentences: [
          "`index.js` is the public API: it exports `clock.js`. Used by `lessons.js` of **lessons**.",
          "`clock.js` imports nothing. Used by `index.js`.",
        ],
      },
    ]);
  });

  it("is up to date in docs/agents/dependencies.md", () => {
    const written = readFileSync(join(ROOT, "docs/agents/dependencies.md"), "utf8");
    expect(written, "docs/agents/dependencies.md no longer matches the imports: run `npm run health:map` and commit it").toBe(markdown(cruiseModules()));
  });
});
