// The app's one store, on the phone's localStorage. Every controller uses this copy.
// globalThis, so a test in Node can load this feature: with no localStorage there, the store
// keeps its state in memory only (storage.js never throws).
import { createStore } from "./store.js";

export const store = createStore(globalThis.localStorage);
