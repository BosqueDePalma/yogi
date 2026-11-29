// The app: each feature's controllers, registered with Stimulus under the names index.html uses.
// A feature's index.js brings its CSS with it, so the order here is the cascade's: shared first,
// then the features that build on it, and the Theme, which colours everything, last.
import { Application } from "@hotwired/stimulus";
import { SheetController, TabsController } from "@features/shared";
import { LanguageController } from "@features/language";
import { TimerController } from "@features/timer";
import { ChimeController } from "@features/chime";
import { HistoryController } from "@features/history";
import { SettingsController } from "@features/settings";
import { InstallController } from "@features/install_guide";
import { ThemeController } from "@features/theme";

const application = Application.start();
application.register("language", LanguageController);
application.register("tabs", TabsController);
application.register("timer", TimerController);
application.register("chime", ChimeController);
application.register("history", HistoryController);
application.register("theme", ThemeController);
application.register("sheet", SheetController);
application.register("settings", SettingsController);
// The install guide's sheet: the same sheet as Settings, under its own name.
application.register("guide", SheetController);
application.register("install", InstallController);
