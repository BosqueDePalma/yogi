// The app's one store, on the phone's localStorage. Every controller uses this copy.
// phoneStorage() never throws: with no localStorage (a test in Node, a browser that blocks
// site data) the store keeps its state in memory only.
import { phoneStorage } from "@features/shared";
import { createStore } from "./store.js";

export const store = createStore(phoneStorage());
