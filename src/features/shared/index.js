// What no one feature owns: the bottom sheet, the tabs, the page and its tokens (base.css), m:ss,
// the phone's storage, and a fake storage for tests. It uses no feature.
// The public API: from outside, import only from here (docs/agents/architecture.md).
export { clock } from "./clock.js";
export { fakeStorage } from "./fake_storage.js";
export { phoneStorage } from "./phone_storage.js";
export { default as SheetController } from "./sheet_controller.js";
export { default as TabsController } from "./tabs_controller.js";
import "./sheet.css";
import "./base.css";
