// The Settings sheet's Version line. No DOM here, so it can be tested directly.
import { ENGLISH } from "../language/language.js";

// The version line: "Version 24 Nov 2026 · 304be28", from the build's date ("2026-11-24", a
// calendar day, so read in UTC) and short commit (empty when not built from git). Null when
// the build left no date (the dev server's placeholders).
export function describeVersion(built, commit, { t, locale } = ENGLISH) {
  const day = new Date(built);
  if (Number.isNaN(day.getTime())) return null;
  const date = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(day);
  return commit ? t("version", { date, commit }) : t("versionDateOnly", { date });
}
