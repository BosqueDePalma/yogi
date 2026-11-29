// Lessons and Runs (see GLOSSARY.md): their rules and the Lesson Gap (lessons.js), what's saved
// on the phone (store.js, storage.js, app_store.js), and their text (lesson_text.js).
// The public API: from outside, import only from here (docs/agents/architecture.md). Each name
// is listed, so nothing in lessons.js becomes public until another feature needs it.
export {
  adjust,
  adjustStepSeconds,
  check,
  currentLesson,
  deleteLesson,
  durationMs,
  isPaused,
  lessonSummaries,
  pause,
  remaining,
  resume,
  runDurationMs,
  start,
  stop,
  summarizeLesson,
} from "./lessons.js";
export { describeLesson, describeRuns } from "./lesson_text.js";
export { store } from "./app_store.js";
export { createStore } from "./store.js";
export { saveState } from "./storage.js";
import "./lessons.css";
