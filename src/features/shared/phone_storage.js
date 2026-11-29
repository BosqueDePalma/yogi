// The phone's localStorage, or undefined when there is none: a test in Node, or a browser
// that blocks site data, where reading `localStorage` itself throws. Whoever uses it already
// treats every read and write as one that can fail (lessons/storage.js, chime.js), so with
// undefined the app carries on from memory instead of failing to start.
export function phoneStorage() {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
}
