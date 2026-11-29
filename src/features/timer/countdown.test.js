import { describe, expect, it } from "vitest";
import { formatCountdown } from "./countdown.js";

describe("the countdown", () => {
  it("shows the full Preset when a Run starts", () => {
    expect(formatCountdown(3 * 60_000)).toBe("3:00");
    expect(formatCountdown(10 * 60_000)).toBe("10:00");
  });

  it("rounds part-seconds up, so it reads 0:01 until it really is zero", () => {
    expect(formatCountdown(179_001)).toBe("3:00");
    expect(formatCountdown(179_000)).toBe("2:59");
    expect(formatCountdown(1)).toBe("0:01");
    expect(formatCountdown(0)).toBe("0:00");
  });
});
