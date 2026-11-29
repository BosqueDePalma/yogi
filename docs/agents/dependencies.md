# Dependencies, in words

<!-- Written by `npm run health:map` from dependency-cruiser: don't edit by hand. `npm run health` fails when it no longer matches the code. -->

How the features of `src/` use each other, read from their imports, without `main.js` (it imports every feature), tests and CSS. The drawing is at `…/yogi/code_health/` once published, or `dist/code_health/index.html` after `npm run health:map`. The rules are in [architecture.md](architecture.md).

**How to read it:** *A uses B* means A imports B. When B changes, A may notice; when A changes, B doesn't. Between features, a file always imports the other feature's `index.js`.

## By feature

- **chime** uses **lessons** and **shared** (lessons from `chime_controller.js`; shared from `chime_controller.js`). No feature uses it, only `main.js`.
- **history** uses **lessons** and **language** (lessons from `history_controller.js` and `history_screen.js`; language from `history_controller.js` and `history_screen.js`). No feature uses it, only `main.js`.
- **settings** uses **language** (language from `settings_controller.js` and `version.js`). No feature uses it, only `main.js`.
- **timer** uses **lessons**, **language** and **shared** (lessons from `timer_controller.js` and `timer_screen.js`; language from `timer_controller.js` and `timer_screen.js`; shared from `countdown.js`). No feature uses it, only `main.js`.
- **lessons** uses **language** and **shared** (language from `lesson_text.js`; shared from `app_store.js` and `lesson_text.js`). Used by **chime**, **history** and **timer**.
- **install_guide** uses no other feature and none uses it: an island, only `main.js` imports it.
- **theme** uses no other feature and none uses it: an island, only `main.js` imports it.
- **language** uses no other feature: a base. Used by **history**, **lessons**, **settings** and **timer**.
- **shared** uses no other feature: a base. Used by **chime**, **lessons** and **timer**.

## By file

### chime

- `index.js` is the public API: it exports `chime_controller.js`. Imported by `main.js`.
- `chime_controller.js` uses `chime.js` and `player.js`, and from other features, **lessons** (`index.js`) and **shared** (`index.js`). Used by `index.js`.
- `chime.js` imports nothing. Used by `chime_controller.js`.
- `player.js` uses `sounds.js`. Used by `chime_controller.js`.
- `sounds.js` imports nothing. Used by `player.js`.

### history

- `index.js` is the public API: it exports `history_controller.js`. Imported by `main.js`.
- `history_controller.js` uses `history_screen.js`, and from other features, **language** (`index.js`) and **lessons** (`index.js`). Used by `index.js`.
- `history_screen.js` uses, from other features, **language** (`index.js`) and **lessons** (`index.js`). Used by `history_controller.js`.

### settings

- `index.js` is the public API: it exports `settings_controller.js`. Imported by `main.js`.
- `settings_controller.js` uses `version.js`, and from other features, **language** (`index.js`). Used by `index.js`.
- `version.js` uses, from other features, **language** (`index.js`). Used by `settings_controller.js`.

### timer

- `index.js` is the public API: it exports `timer_controller.js`. Imported by `main.js`.
- `countdown.js` uses, from other features, **shared** (`index.js`). Used by `timer_screen.js`.
- `lotus_dial.js` imports nothing. Used by `timer_controller.js`.
- `timer_controller.js` uses `lotus_dial.js` and `timer_screen.js`, and from other features, **language** (`index.js`) and **lessons** (`index.js`). Used by `index.js`.
- `timer_screen.js` uses `countdown.js`, and from other features, **language** (`index.js`) and **lessons** (`index.js`). Used by `timer_controller.js`.

### lessons

- `index.js` is the public API: it exports `app_store.js`, `lesson_text.js`, `lessons.js`, `storage.js` and `store.js`. Used by `chime_controller.js` of **chime**, `history_controller.js` of **history**, `history_screen.js` of **history**, `timer_controller.js` of **timer** and `timer_screen.js` of **timer**.
- `app_store.js` uses `store.js`, and from other features, **shared** (`index.js`). Used by `index.js`.
- `lesson_text.js` uses `lessons.js`, and from other features, **language** (`index.js`) and **shared** (`index.js`). Used by `index.js`.
- `lessons.js` imports nothing. Used by `index.js` and `lesson_text.js`.
- `storage.js` imports nothing. Used by `index.js` and `store.js`.
- `store.js` uses `storage.js`. Used by `index.js` and `app_store.js`.

### install_guide

- `index.js` is the public API: it exports `install_controller.js`. Imported by `main.js`.
- `install_controller.js` uses `install_guide.js`. Used by `index.js`.
- `install_guide.js` imports nothing. Used by `install_controller.js`.

### theme

- `index.js` is the public API: it exports `theme_controller.js`. Imported by `main.js`.
- `theme_clock.js` imports nothing. Used by `theme_controller.js`.
- `theme_controller.js` uses `theme_clock.js`. Used by `index.js`.

### language

- `index.js` is the public API: it exports `app_language.js`, `language_controller.js` and `language.js`. Used by `lesson_text.js` of **lessons**, `history_controller.js` of **history**, `history_screen.js` of **history**, `settings_controller.js` of **settings**, `version.js` of **settings**, `timer_controller.js` of **timer** and `timer_screen.js` of **timer**.
- `app_language.js` uses `language.js`. Used by `index.js` and `language_controller.js`.
- `language_controller.js` uses `app_language.js`. Used by `index.js`.
- `language.js` imports nothing. Used by `index.js` and `app_language.js`.

### shared

- `index.js` is the public API: it exports `clock.js`, `fake_storage.js`, `phone_storage.js`, `sheet_controller.js` and `tabs_controller.js`. Used by `chime_controller.js` of **chime**, `app_store.js` of **lessons**, `lesson_text.js` of **lessons** and `countdown.js` of **timer**.
- `clock.js` imports nothing. Used by `index.js`.
- `fake_storage.js` imports nothing. Used by `index.js`.
- `phone_storage.js` imports nothing. Used by `index.js`.
- `sheet_controller.js` uses `swipe.js`. Used by `index.js`.
- `swipe.js` imports nothing. Used by `sheet_controller.js`.
- `tabs_controller.js` imports nothing. Used by `index.js`.
