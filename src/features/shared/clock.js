// A time as m:ss, from whole seconds: "2:41", "10:00". The countdown and the Run lines write
// time the same way.
export function clock(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}
