// The text of Lessons and Runs, as both tabs show it. No DOM here, so it can be tested directly.
import { ranMs, runDurationMs } from "./lessons.js";
import { ENGLISH } from "../language/language.js";
import { clock } from "../shared/clock.js";

// "3 min · completed" or "5 min · stopped 2:41" (the whole seconds it counted, pauses left out).
// An Adjusted Run shows its own time: "1:30 · completed", or "2 min" when it is whole minutes.
// Each takes `text`, the language to write in (createText() in language.js); English when not given.
export function describeRun(run, { t } = ENGLISH) {
  const seconds = Math.round(runDurationMs(run) / 1000);
  const time = seconds % 60 === 0 ? t("minutes", { n: seconds / 60 }) : clock(seconds);
  if (run.outcome === "completed") return t("completed", { time });
  return t("stopped", { time, ran: clock(Math.floor(ranMs(run) / 1000)) });
}

// A Lesson's Runs as lines ready to draw: [{ text, outcome }]. Used by both tabs.
export function describeRuns(runs, text = ENGLISH) {
  return runs.map((run) => ({ text: describeRun(run, text), outcome: run.outcome }));
}

// A Lesson summed up by summarizeLesson(): a row in History, and the Timer tab's
// "This lesson" heading. Dates follow the text's locale, and its time zone (the phone's when
// it gives none).
export function describeLesson(summary, { t, locale, timeZone } = ENGLISH) {
  const started = new Date(summary.startedAt);
  const minutes = Math.round(summary.totalMs / 60_000);
  return {
    date: started.toLocaleDateString(locale, { timeZone, weekday: "short", day: "numeric", month: "short" }),
    time: started.toLocaleTimeString(locale, { timeZone, hour: "numeric", minute: "2-digit" }),
    runs: t("runs", { n: summary.runCount }),
    total: minutes === 0 ? t("underAMinute") : t("minutes", { n: minutes }),
  };
}
