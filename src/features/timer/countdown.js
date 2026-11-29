// The countdown on the Lotus dial. No DOM here, so it can be tested directly.
import { clock } from "../shared/clock.js";

// m:ss, with part-seconds rounded up: a Run reads 0:01 until it really is zero.
export function formatCountdown(ms) {
  return clock(Math.ceil(ms / 1000));
}
