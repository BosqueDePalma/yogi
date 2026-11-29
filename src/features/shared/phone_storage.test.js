import { afterEach, describe, expect, it } from "vitest";
import { phoneStorage } from "./phone_storage.js";

// A browser that blocks site data throws as soon as `localStorage` is read.
function blockStorage() {
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    get() {
      throw new DOMException("The operation is insecure.", "SecurityError");
    },
  });
}

describe("the phone's storage", () => {
  afterEach(() => {
    delete globalThis.localStorage;
  });

  it("is the phone's localStorage when there is one", () => {
    const storage = { getItem: () => null, setItem: () => {} };
    Object.defineProperty(globalThis, "localStorage", { configurable: true, value: storage });
    expect(phoneStorage()).toBe(storage);
  });

  it("is undefined, not an error, when the browser blocks site data", () => {
    blockStorage();
    expect(phoneStorage()).toBeUndefined();
  });
});
