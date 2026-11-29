// `npm run health:deps`: what's behind and what's vulnerable, in Markdown. The Pages workflow
// adds it to each run's summary, the weekly one included (ticket 32).
import { dependenciesMarkdown } from "./dependencies_report.js";
import { npmReport } from "./npm_checks.js";

process.stdout.write(dependenciesMarkdown(npmReport()));
