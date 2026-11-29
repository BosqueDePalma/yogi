import "./features/shared/sheet.css";
import "./features/shared/base.css";
import "./features/theme/theme.css";
import { Application } from "@hotwired/stimulus";
import ChimeController from "./features/chime/chime_controller.js";
import HistoryController from "./features/history/history_controller.js";
import LanguageController from "./features/language/language_controller.js";
import InstallController from "./features/install_guide/install_controller.js";
import SettingsController from "./features/settings/settings_controller.js";
import SheetController from "./features/shared/sheet_controller.js";
import TabsController from "./features/shared/tabs_controller.js";
import ThemeController from "./features/theme/theme_controller.js";
import TimerController from "./features/timer/timer_controller.js";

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
