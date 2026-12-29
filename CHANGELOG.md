# Changelog

Each `## [x.y.z]` section becomes the release notes when `kFirmwareVersion` in `src/config.h` is bumped to that version and pushed to `main`.

## [1.3.0]

### New

- **The active macro takes over the screen.** While a macro runs, the screen shows its name, the current line, the loop count and how to stop it.
- **Stop before you switch.** Picking or running another macro, changing mode and opening the menu are locked until the active macro is stopped. Any other button shows "Stop this one first". In Bind mode the other keys keep working, and only buttons bound to a different macro are ignored.
- **Redesigned screen with two themes.** Keys draws macros and buttons as keycaps. Gauge shows a ring that fills with the running line, and a tile per button.
- **Choose the font and color.** Chakra Petch or Rajdhani, in orange, pink, yellow, green, blue, purple or white. Set theme, font and color in the device menu (hold Select) or under Look in the web manager's settings.
- **Install and update from the browser.** The web manager has an Install tab that flashes the latest release from Chrome or Edge.
- **New script editor in the web manager.** Autocomplete, syntax coloring and live error checking.

### Changes

- The `run` and `select` serial commands are refused while a macro is active.

## [1.2.2]

### Fixes

- **Mouse clicks register in games.** `CLICK` now holds the button for 30 ms before releasing it, over both USB and Bluetooth. Before, a USB click pressed and released the button at once, so games that read the mouse once per frame often missed it.

## [1.2.1]

### Fixes

- **Complete symbol set.** Every symbol on a US keyboard can now be bound and used in scripts, including `~ ! @ # $ % ^ & * ( ) _ + { } | : " < > ?`. Type the character itself (for example `KEY ctrl+~`) or its name (`tilde`, `exclaim`, `at`, `hash`, `lbrace`, `pipe`, `question` and so on); Shift is pressed for you. Use `plus` for `+`, since `+` joins keys in a combo.
- **One Symbols list on the device.** The bind editor's Symbols group now holds all 32 symbols in keyboard order, each shown with its character. The separate "shifted" group is gone; bindings saved from it still open on the right symbol.

### Changes

- `tilde` now sends a real `~`. The plain key left of `1` is `grave`, also available as `backtick`.
- Releases now ship a single file, `core-macro-v<version>.bin`, flashed at address 0x0.

## [1.2.0]

### Highlights

- **Bluetooth LE output.** Keys, mouse and media keys can now go over Bluetooth instead of the USB cable. The device shows up as "Core Macro"; pair it like any Bluetooth keyboard. Your choice is remembered across reboots, and the web page keeps working over USB either way.
- **Device menu.** Hold Select for about a second to change mode, output (USB or Bluetooth), screen-off time and brightness right on the device.
- **Bind presets.** Save whole sets of bindings and switch between them. On the device, hold Start in Bind mode to save, load, overwrite or delete presets. On the web page, presets can be loaded, renamed, deleted and edited directly without loading them first.

### Improvements

- The bind editor on the device shows the actual character next to symbol keys (for example `-  minus`), and a new "shifted" group offers `! @ # $ % ^ & * ( ) _ + { } | : " ~ < > ?`.
- The web page has a "Keys go out over" setting and its device mirror shows whether USB or Bluetooth is in use.
- Each version bump publishes a GitHub release with a ready-to-flash image and these notes.

### Changes

- Hold Start no longer switches the output; use the Select menu or the web page instead. A short Start press still opens bind setup in Bind mode.

## [1.1.0]

- New binding behaviors: toggle burst (one press starts repeating the key, the next press stops it) and run macro (one press runs a saved macro, the next press stops it).
- The device always starts in Macro mode, and no binding fires on its own after boot or after switching modes.
- Keyboard output is safe when a macro and a binding send keys at the same time.

## [1.0.0]

- First release: USB macro pad firmware for the M5Stack CoreS3 with the Faces Gamepad3, a script language with nested and endless loops, a Web Serial manager, Bind mode with hold, burst and toggle bindings, and on-device binding setup.
