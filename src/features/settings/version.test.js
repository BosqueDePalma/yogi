import { describe, expect, it } from "vitest";
import { describeVersion } from "./version.js";
import { createText } from "../language/language.js";

describe("the version line", () => {
  it("dates the build in the app's language, on its own calendar day", () => {
    expect(describeVersion("2026-11-24", "304be28", createText("es", { phoneLocale: "es-MX", timeZone: "America/Mexico_City" }))).toBe("Versión 24 nov 2026 · 304be28");
    expect(describeVersion("2026-11-24", "", createText("en", { phoneLocale: "en-GB" }))).toBe("Version 24 Nov 2026");
    expect(describeVersion("%VITE_APP_BUILT%", "", createText("en"))).toBeNull();
  });
});
