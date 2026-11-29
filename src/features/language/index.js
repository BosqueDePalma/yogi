// English and Spanish: the catalogue (language.js), the Teacher's choice (app_language.js), the
// EN · ES switch and the Language row.
// The public API: from outside, import only from here (docs/agents/architecture.md).
export { appLanguage } from "./app_language.js";
export { createText, ENGLISH } from "./language.js";
export { default as LanguageController } from "./language_controller.js";
import "./language.css";
