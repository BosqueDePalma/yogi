// `npm run health:words`: writes docs/agents/dependencies.md, the map in words, from the imports
// as they are. No Graphviz needed, so the pre-commit hook runs it and adds the file to every
// commit (ticket 32). `npm run health:map` writes it too, with the drawing.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { cruiseModules, ROOT } from "./cruise.js";
import { markdown } from "./dependency_map.js";

writeFileSync(join(ROOT, "docs/agents/dependencies.md"), markdown(cruiseModules()));
