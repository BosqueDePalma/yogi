import { Controller } from "@hotwired/stimulus";
import { appLanguage } from "@features/language";
import { describeVersion } from "./version.js";

// The Settings sheet (the dialog in index.html, opened by the `sheet` controller): its Version
// line, in the app's language, drawn again when the language changes. Its rows belong to their
// own features: the Chime, the Theme and the language.
export default class extends Controller {
  static targets = ["version"];

  connect() {
    this.unsubscribe = appLanguage.subscribe(() => this.render());
    this.render();
  }

  disconnect() {
    this.unsubscribe();
  }

  render() {
    if (!this.hasVersionTarget) return; // the line left out of the page: nothing to write
    const { built, commit } = this.versionTarget.dataset;
    const version = describeVersion(built, commit, appLanguage.text);
    if (version) this.versionTarget.textContent = version;
  }
}
