#include "ui.h"

#include "config.h"

namespace {

constexpr int kW = 320;
constexpr int kH = 240;
constexpr int kPad = 14;
constexpr int kRight = kW - kPad;
constexpr int kCapX = 12;
constexpr int kCapW = kW - 2 * kCapX;
constexpr int kInset = 14;
constexpr int kHeaderY = 15;
constexpr int kListY = 32;
constexpr int kNoteY = 207;
constexpr int kHintY = 227;
constexpr int kPanelY = 200;
constexpr int kStopY = 180;

constexpr int kKeyRows = 4;
constexpr int kKeyPitch = 42;
constexpr int kKeyH = 34;

constexpr int kGaugeRows = 3;
constexpr int kPillY = 88;
constexpr int kPillH = 56;

constexpr int kTileW = 142;
constexpr int kTileX[] = {14, 164};

constexpr uint32_t kBg = 0x000000;
constexpr uint32_t kSurface = 0x24272C;
constexpr uint32_t kSide = 0x121417;
constexpr uint32_t kText = 0xF1F2F4;
constexpr uint32_t kDim = 0xA6ADB7;
constexpr uint32_t kOff = 0x59606A;
constexpr uint32_t kWarn = 0xFFC24B;
constexpr uint32_t kWarnInk = 0x1A1400;
constexpr uint32_t kRed = 0xF4696D;

uint32_t mix(uint32_t from, uint32_t to, int percent) {
    uint32_t out = 0;
    for (int shift = 0; shift <= 16; shift += 8) {
        const int a = (from >> shift) & 0xFF;
        const int b = (to >> shift) & 0xFF;
        out |= static_cast<uint32_t>(a + (b - a) * percent / 100) << shift;
    }
    return out;
}

String formatElapsed(uint32_t ms) {
    const uint32_t totalSec = ms / 1000;
    const uint32_t minutes = totalSec / 60;
    const uint32_t seconds = totalSec % 60;
    char buf[16];
    if (minutes >= 100) {
        snprintf(buf, sizeof(buf), "%luh%02lum", static_cast<unsigned long>(minutes / 60), static_cast<unsigned long>(minutes % 60));
    } else {
        snprintf(buf, sizeof(buf), "%02lu:%02lu", static_cast<unsigned long>(minutes), static_cast<unsigned long>(seconds));
    }
    return String(buf);
}

const char* behaviorLabel(BindBehavior behavior) {
    return behavior == BindBehavior::Normal ? "hold" : Bindings::behaviorName(behavior);
}

bool hasInterval(BindBehavior behavior) {
    return behavior == BindBehavior::Burst || behavior == BindBehavior::ToggleBurst;
}

String buttonLabel(int slot) {
    String label(Bindings::buttonName(slot));
    label.toUpperCase();
    return label;
}

String loopLabel(const MacroStatus& s) {
    if (s.loopDepth == 0) return String();
    String text = "Loop " + String(s.loopIteration);
    if (s.loopCount > 0) text += " of " + String(s.loopCount);
    return text;
}

bool isOpen(const MenuState* s) { return s && s->open; }
bool isOpen(const PresetState* s) { return s && s->open; }
bool isOpen(const BindSetup* s) { return s && s->open; }

}

void Ui::begin() {
    _canvas.setPsram(true);
    _canvas.setColorDepth(16);
    _canvas.createSprite(kW, kH);
    _canvas.setTextWrap(false);
}

int Ui::visibleRows() const {
    return _gauge ? kGaugeRows : kKeyRows;
}

int Ui::rowAt(int x, int y) const {
    (void)x;
    if (y < kListY || y >= kPanelY) return -1;
    if (!_gauge) return _scroll + (y - kListY) / kKeyPitch;
    if (y < kPillY) return _selected - 1;
    return y < kPillY + kPillH ? _selected : _selected + 1;
}

bool Ui::panelAt(int x, int y) const {
    (void)x;
    return y >= kPanelY;
}

bool Ui::stopAt(int x, int y) const {
    (void)x;
    return y >= kStopY;
}

void Ui::ensureVisible(int selected, int count) {
    if (selected < _scroll) _scroll = selected;
    if (selected >= _scroll + kKeyRows) _scroll = selected - kKeyRows + 1;
    if (_scroll > count - kKeyRows) _scroll = count - kKeyRows;
    if (_scroll < 0) _scroll = 0;
}

int Ui::textWidth(const String& text, const Face& face) {
    _canvas.setFont(face.font);
    return _canvas.textWidth(text);
}

String Ui::fitText(const String& text, const Face& face, int maxWidth) {
    if (textWidth(text, face) <= maxWidth) return text;
    String out = text;
    while (out.length() > 1 && textWidth(out + "..", face) > maxWidth) out.remove(out.length() - 1);
    return out + "..";
}

std::vector<String> Ui::wrapText(const String& text, const Face& face, int maxWidth) {
    std::vector<String> lines;
    String rest = text;
    while (rest.length()) {
        int end = rest.length();
        while (end > 1 && textWidth(rest.substring(0, end), face) > maxWidth) --end;
        if (end < static_cast<int>(rest.length())) {
            const int space = rest.lastIndexOf(' ', end);
            if (space > 0) end = space;
        }
        lines.push_back(rest.substring(0, end));
        rest = rest.substring(end);
        rest.trim();
    }
    return lines;
}

int Ui::drawText(const String& text, int x, int cy, const Face& face, uint32_t color, int maxWidth) {
    const String shown = maxWidth > 0 ? fitText(text, face, maxWidth) : text;
    _canvas.setFont(face.font);
    _canvas.setTextDatum(textdatum_t::baseline_left);
    _canvas.setTextColor(color);
    _canvas.drawString(shown, x, cy + face.cap / 2);
    return x + _canvas.textWidth(shown);
}

int Ui::drawTextRight(const String& text, int right, int cy, const Face& face, uint32_t color, int maxWidth) {
    const String shown = maxWidth > 0 ? fitText(text, face, maxWidth) : text;
    const int x = right - textWidth(shown, face);
    drawText(shown, x, cy, face, color);
    return x;
}

void Ui::drawTextCenter(const String& text, int cx, int cy, const Face& face, uint32_t color, int maxWidth) {
    const String shown = maxWidth > 0 ? fitText(text, face, maxWidth) : text;
    drawText(shown, cx - textWidth(shown, face) / 2, cy, face, color);
}

void Ui::drawCap(int x, int y, int width, int height, int radius, bool on, int depth) {
    const uint32_t top = on ? _accent.color : kSurface;
    _canvas.fillSmoothRoundRect(x, y + depth, width, height, radius, on ? mix(top, kBg, 35) : kSide);
    _canvas.fillSmoothRoundRect(x, y, width, height, radius, top);
}

void Ui::drawTile(int x, int y, int width, int height, bool on) {
    _canvas.fillSmoothRoundRect(x, y, width, height, 11, on ? _accent.color : kSurface);
}

void Ui::drawRow(int y, int height, bool selected, const String& label, const String& value, bool stepper) {
    const int cy = y + height / 2;
    int right = kCapX + kCapW - kInset;
    if (!_gauge) drawCap(kCapX, y, kCapW, height, height > 30 ? 8 : 6, selected, height > 30 ? 3 : 2);
    else if (selected) _canvas.fillSmoothRoundRect(kCapX, y, kCapW, height, height / 2, _accent.color);
    const uint32_t labelColor = selected ? _accent.ink : (_gauge ? kDim : kText);
    const uint32_t valueColor = selected ? _accent.ink : (_gauge ? kText : kDim);
    const Face& face = selected ? _font.strong : _font.text;
    const int x = kCapX + kInset;
    if (!value.length()) {
        drawText(label, x, cy, face, labelColor, right - x);
        return;
    }
    const int labelEnd = drawText(label, x, cy, face, labelColor, stepper ? 0 : 200);
    if (!selected || !stepper) {
        drawTextRight(value, right, cy, face, valueColor, right - labelEnd - 12);
        return;
    }
    _canvas.fillTriangle(right - 6, cy - 5, right - 6, cy + 5, right, cy, valueColor);
    const int left = drawTextRight(value, right - 14, cy, face, valueColor, right - labelEnd - 40) - 8;
    _canvas.fillTriangle(left, cy - 5, left, cy + 5, left - 6, cy, valueColor);
}

void Ui::drawNote(const char* lead, uint32_t leadColor, const String& text, int cy) {
    String shown = fitText(text, _font.small, kRight - kPad - (lead[0] ? textWidth(lead, _font.small) + 6 : 0));
    int x = kPad;
    if (_gauge) x = (kW - textWidth(shown, _font.small) - (lead[0] ? textWidth(lead, _font.small) + 6 : 0)) / 2;
    if (lead[0]) x = drawText(lead, x, cy, _font.small, leadColor) + 6;
    drawText(shown, x, cy, _font.small, kText);
}

void Ui::drawHints(std::initializer_list<const char*> hints) {
    constexpr int gap = 14;
    int x = kPad;
    if (_gauge) {
        int total = -gap;
        for (const char* hint : hints) total += textWidth(hint, _font.small) + gap;
        x = (kW - total) / 2;
    }
    for (const char* hint : hints) x = drawText(hint, x, kHintY, _font.small, kDim) + gap;
}

void Ui::render(const UiModel& model, uint32_t now) {
    _font = fontSet(model.look.font);
    _accent = look::accent(model.look);
    _tint = mix(_accent.color, 0xFFFFFF, 30);
    _gauge = model.look.theme == look::kGauge;
    _selected = model.selected;
    ensureVisible(model.selected, model.scripts ? static_cast<int>(model.scripts->size()) : 0);

    _canvas.fillScreen(kBg);
    if (model.status.state == MacroState::Running) {
        drawActive(model, now);
    } else {
        drawHeader(model);
        if (isOpen(model.menu)) drawMenu(model);
        else if (isOpen(model.presets)) drawPresets(model);
        else if (model.bindMode && isOpen(model.setup) && model.setup->editing) drawSetupEdit(model);
        else if (model.bindMode) drawBinds(model);
        else drawList(model);
    }
    _canvas.pushSprite(&M5.Display, 0, 0);
}

void Ui::drawHeader(const UiModel& model) {
    const int scripts = model.scripts ? static_cast<int>(model.scripts->size()) : 0;
    String title = "Macros";
    String place;
    if (model.status.state == MacroState::Running) {
        title = "Active";
    } else if (isOpen(model.menu)) {
        title = "Menu";
    } else if (isOpen(model.presets)) {
        title = "Presets";
    } else if (model.bindMode && isOpen(model.setup)) {
        title = model.setup->editing ? "Edit " + buttonLabel(model.setup->row) : String("Bind setup");
    } else if (model.bindMode) {
        title = "Bind";
    } else if (scripts > 0) {
        place = String(model.selected + 1) + "/" + String(scripts);
    }
    const int x = drawText(title, kPad, kHeaderY, _font.strong, kText);
    drawText(place, x + 8, kHeaderY, _font.small, kDim);

    const bool linked = model.ble ? model.outputReady : model.usb;
    int right = drawTextRight("Pad", kRight, kHeaderY, _font.small, model.gamepad ? kDim : kRed);
    if (model.host) right = drawTextRight("Web", right - 9, kHeaderY, _font.small, kDim);
    drawTextRight(model.ble ? "BLE" : "USB", right - 9, kHeaderY, _font.small, linked ? kDim : kRed);
}

void Ui::drawList(const UiModel& model) {
    const int count = model.scripts ? static_cast<int>(model.scripts->size()) : 0;
    if (!model.storageOk || count == 0) {
        drawTextCenter(model.storageOk ? "No macros yet" : "Storage failed", kW / 2, 96, _font.large, model.storageOk ? kText : kRed);
        drawTextCenter(model.storageOk ? "Write one in the web manager" : "Flash the firmware again", kW / 2, 126, _font.text, kDim);
    } else if (_gauge) {
        drawListGauge(*model.scripts, model.selected);
    } else {
        drawListKeys(*model.scripts, model.selected);
    }
    drawListFooter(model);
}

void Ui::drawListKeys(const std::vector<ScriptInfo>& scripts, int selected) {
    for (int i = 0; i < kKeyRows && _scroll + i < static_cast<int>(scripts.size()); ++i) {
        const int index = _scroll + i;
        drawRow(kListY + i * kKeyPitch, kKeyH, index == selected, scripts[index].name, "", false);
    }
}

void Ui::drawListGauge(const std::vector<ScriptInfo>& scripts, int selected) {
    constexpr int width = 280;
    constexpr int cx = kW / 2;
    const String& name = scripts[selected].name;
    _canvas.fillSmoothRoundRect(cx - width / 2, kPillY, width, kPillH, kPillH / 2, _accent.color);
    const Face& face = textWidth(name, _font.large) <= width - 32 ? _font.large : _font.strong;
    drawTextCenter(name, cx, kPillY + kPillH / 2, face, _accent.ink, width - 32);
    if (selected > 0) drawTextCenter(scripts[selected - 1].name, cx, 62, _font.text, kDim, width);
    if (selected + 1 < static_cast<int>(scripts.size())) drawTextCenter(scripts[selected + 1].name, cx, 170, _font.text, kDim, width);
}

void Ui::drawListFooter(const UiModel& model) {
    const MacroStatus& s = model.status;
    if (s.state == MacroState::Finished) drawNote("Done", _tint, s.script + " " + formatElapsed(s.finishedMs - s.startedMs), kNoteY);
    else if (s.state == MacroState::Stopped) drawNote("Stopped", _tint, s.script + " at line " + String(s.line), kNoteY);
    else if (s.state == MacroState::Error) drawNote("Error", kRed, s.line > 0 ? "line " + String(s.line) + ": " + s.error : s.error, kNoteY);
    else if (model.ble && !model.outputReady) drawNote("", kText, "Pair with Core Macro over Bluetooth", kNoteY);
    else if (!model.ble && !model.usb) drawNote("", kText, "Plug USB into a computer", kNoteY);

    if (!model.gamepad) drawNote("No gamepad.", kRed, "Tap a macro twice to run it", kHintY);
    else drawHints({"A: run", "Select: bind", "Hold Select: menu"});
}

void Ui::drawName(const String& name, int x, int cy, int width, uint32_t color) {
    constexpr int maxLines = 2;
    const bool large = static_cast<int>(wrapText(name, _font.large, width).size()) <= maxLines;
    const Face& face = large ? _font.large : _font.strong;
    const std::vector<String> lines = wrapText(name, face, width);
    const int pitch = face.cap + (large ? 11 : 9);
    int y = cy - pitch * (static_cast<int>(lines.size()) - 1) / 2;
    for (const String& line : lines) {
        drawText(line, x, y, face, color);
        y += pitch;
    }
}

void Ui::drawActive(const UiModel& model, uint32_t now) {
    const String elapsed = formatElapsed(now - model.status.startedMs);
    if (_gauge) drawActiveGauge(model, elapsed);
    else drawActiveKeys(model);
    drawStop(model, _gauge ? String() : elapsed);
}

void Ui::drawActiveKeys(const UiModel& model) {
    const MacroStatus& s = model.status;
    const int total = s.totalLines > 0 ? s.totalLines : 1;
    const uint32_t soft = mix(_accent.color, _accent.ink, 80);
    drawHeader(model);
    _canvas.fillSmoothRoundRect(12, 34, 296, 112, 14, kSide);
    _canvas.fillSmoothRoundRect(16, 42, 288, 100, 11, _accent.color);
    drawName(s.script, 32, 79, 256, _accent.ink);
    drawText("Line " + String(s.line) + " of " + String(s.totalLines), 32, 124, _font.text, soft);
    drawTextRight(loopLabel(s), 288, 124, _font.text, soft);
    constexpr int width = 288;
    const int done = s.line < total ? s.line : total;
    _canvas.fillRect(16, 158, width, 6, kSurface);
    _canvas.fillRect(16, 158, width * done / total, 6, _accent.color);
}

void Ui::drawActiveGauge(const UiModel& model, const String& elapsed) {
    constexpr int cx = 74;
    constexpr int cy = 92;
    constexpr int textX = 150;
    const MacroStatus& s = model.status;
    const int total = s.totalLines > 0 ? s.totalLines : 1;
    const int done = s.line < total ? s.line : total;
    _canvas.fillArc(cx, cy, 56, 46, 0, 360, kSurface);
    if (done > 0) _canvas.fillArc(cx, cy, 56, 46, 270, 270 + 360 * done / total, _accent.color);
    drawTextCenter(String(s.line), cx, cy - 6, _font.large, kText);
    drawTextCenter("of " + String(s.totalLines), cx, cy + 18, _font.small, kDim);
    drawText("Active", textX, 42, _font.small, _tint);
    drawName(s.script, textX, 88, kRight - textX, kText);
    const int x = drawText(elapsed, textX, 136, _font.small, kDim);
    drawText(loopLabel(s), x + 12, 136, _font.small, kDim, kRight - x - 12);
}

void Ui::drawStop(const UiModel& model, const String& elapsed) {
    constexpr int cy = 206;
    String key;
    if (model.gamepad) {
        if (!model.bindMode) key = "B";
        for (int i = 0; model.bindMode && model.binds && i < Bindings::kSlots; ++i) {
            if (model.binds->slot(i).script == model.status.script) {
                key = buttonLabel(i);
                break;
            }
        }
    }
    const uint32_t ink = model.nudge ? kWarnInk : kText;
    if (model.nudge) _canvas.fillSmoothRoundRect(kCapX, 182, kCapW, 48, _gauge ? 24 : 10, kWarn);
    else if (_gauge) _canvas.fillSmoothRoundRect(kCapX, 184, kCapW, 44, 22, kSurface);

    int x = kCapX + kInset;
    if (key.length()) {
        x = kCapX + 7;
        int width = textWidth(key, _font.strong) + 20;
        if (width < 32) width = 32;
        const int textX = x + (width - textWidth(key, _font.strong)) / 2;
        if (_gauge) {
            _canvas.fillSmoothRoundRect(x, cy - 16, width, 32, 16, model.nudge ? kWarnInk : _accent.color);
            drawText(key, textX, cy, _font.strong, model.nudge ? kWarn : _accent.ink);
        } else {
            drawCap(x, cy - 17, width, 32, 7, false, 3);
            drawText(key, textX, cy - 1, _font.strong, kText);
        }
        x += width + 12;
    }
    drawText(model.nudge ? "Stop this one first" : (key.length() ? "Stop" : "Tap here to stop"), x, cy, _font.strong, ink);
    drawTextRight(elapsed, kCapX + kCapW - 10, cy, _font.text, model.nudge ? kWarnInk : kDim);
}

void Ui::drawBinds(const UiModel& model) {
    const bool setup = isOpen(model.setup);
    for (int i = 0; i < Bindings::kSlots && model.binds; ++i) {
        const uint8_t bit = Bindings::buttonMask(i);
        const bool selected = setup && model.setup->row == i;
        const bool pressed = !setup && (model.padPressed & bit) != 0;
        const bool toggled = !setup && (model.padToggled & bit) != 0;
        const bool lit = selected || pressed;

        const Binding& b = model.binds->slot(i);
        const bool macro = b.script.length() > 0;
        const bool bound = macro || b.codeCount > 0;
        const String keys = !bound ? String("unbound") : (macro ? b.script : b.keys);
        String tag;
        if (bound) {
            tag = macro ? "macro" : behaviorLabel(b.behavior);
            if (setup && !macro && hasInterval(b.behavior)) tag += " " + String(b.intervalMs);
            if (toggled) tag = "on";
        }

        if (_gauge) {
            constexpr int height = 53;
            const int x = kTileX[i / 3];
            const int y = 34 + (i % 3) * 60;
            const int right = x + kTileW - 12;
            drawTile(x, y, kTileW, height, lit);
            drawText(buttonLabel(i), x + 12, y + 17, _font.strong, lit ? _accent.ink : kText);
            drawTextRight(tag, right, y + 17, _font.small, lit ? _accent.ink : (toggled ? _tint : kDim));
            drawText(keys, x + 12, y + 37, _font.text, lit ? _accent.ink : (bound ? kText : kOff), kTileW - 24);
            continue;
        }
        const int down = pressed ? 2 : 0;
        const int y = kListY + i * 30;
        const int cy = y + 12;
        drawCap(kCapX, y + down, 62, 23, 6, lit, pressed ? 1 : 3);
        drawTextCenter(buttonLabel(i), kCapX + 31, cy + down, _font.small, lit ? _accent.ink : kText);
        const int right = drawTextRight(tag, kRight, cy, _font.small, lit || toggled ? _tint : kDim);
        drawText(keys, 88, cy, _font.text, lit ? _tint : (bound ? kText : kOff), right - 96);
    }
    if (setup) drawHints({"A: edit", "B: back", "Up/Down: pick"});
    else if (!model.gamepad) drawNote("No gamepad found", kRed, "", kHintY);
    else drawHints({"Start: setup", "Hold: presets", "Select: macros"});
}

void Ui::drawSetupEdit(const UiModel& model) {
    const BindSetup& s = *model.setup;
    struct Field {
        const char* label;
        String value;
        bool enabled;
    };
    const char* keyName = Bindings::groupKey(s.group, s.keyIndex);
    const char* modName = Bindings::modifierName(s.modIndex);
    const bool hasGroup = s.group != 0;
    const bool macro = s.group == Bindings::kMacroGroup;
    const String glyph = Bindings::keyPreview(keyName);
    const String keyLabel = glyph.length() ? glyph + "  " + keyName : String(keyName);
    const int scriptCount = model.scripts ? static_cast<int>(model.scripts->size()) : 0;
    const String scriptName = scriptCount == 0 ? String("no macros") : (*model.scripts)[s.keyIndex < scriptCount ? s.keyIndex : 0].name;
    const Field fields[Bindings::kSetupFields] = {
        {"Group", String(Bindings::groupName(s.group)), true},
        {macro ? "Macro" : "Key", macro ? scriptName : (hasGroup ? keyLabel : String("-")), hasGroup},
        {"Modifier", macro ? String("-") : (modName[0] ? String(modName) : String("none")), !macro},
        {"Behavior", macro ? String("toggle") : String(behaviorLabel(s.behavior)), !macro},
        {"Interval", !macro && hasInterval(s.behavior) ? String(s.interval) + " ms" : String("-"), !macro && hasInterval(s.behavior)},
    };
    for (int i = 0; i < Bindings::kSetupFields; ++i) {
        drawRow(kListY + i * 33, 27, s.field == i && fields[i].enabled, fields[i].label, fields[i].value, true);
    }

    const String combo = macro ? scriptName : Bindings::compose(s.group, s.keyIndex, s.modIndex);
    drawNote(macro ? "Runs" : "Sends", _tint, combo.length() ? combo : String("nothing"), kNoteY);
    drawHints({"A: save", "B: back", "Left/Right: change"});
}

void Ui::drawMenu(const UiModel& model) {
    struct Item {
        const char* label;
        String value;
    };
    const Item items[MenuState::kRows] = {
        {"Mode", model.bindMode ? "Bind" : "Macros"},
        {"Output", model.ble ? "Bluetooth" : "USB"},
        {"Theme", look::label(look::option(0), model.look)},
        {"Font", look::label(look::option(1), model.look)},
        {"Color", look::label(look::option(2), model.look)},
        {"Screen off", model.screenTimeoutSec == 0 ? String("never") : String(model.screenTimeoutSec) + " s"},
        {"Brightness", String((model.brightness * 100 + 127) / 255) + "%"},
    };
    constexpr int perColumn = (MenuState::kRows + 1) / 2;
    for (int i = 0; i < MenuState::kRows; ++i) {
        const bool selected = model.menu->row == i;
        if (!_gauge) {
            drawRow(kListY + i * 26, 22, selected, items[i].label, items[i].value, true);
            continue;
        }
        const int x = kTileX[i / perColumn];
        const int y = kListY + (i % perColumn) * 46;
        drawTile(x, y, kTileW, 41, selected);
        drawText(items[i].label, x + 12, y + 12, _font.small, selected ? _accent.ink : kDim);
        drawText(items[i].value, x + 12, y + 29, _font.strong, selected ? _accent.ink : kText, kTileW - 24);
    }
    drawHints({"Left/Right: change", "B: close"});
}

void Ui::drawPresets(const UiModel& model) {
    constexpr int visible = 5;
    const PresetState& ps = *model.presets;
    const int rows = (model.presetNames ? static_cast<int>(model.presetNames->size()) : 0) + 1;
    const int scroll = ps.row >= visible ? ps.row - visible + 1 : 0;
    for (int i = 0; i < visible && scroll + i < rows; ++i) {
        const int r = scroll + i;
        const String name = r == 0 ? String("+ Save as new") : (*model.presetNames)[r - 1];
        const bool active = r > 0 && name == model.activePreset;
        drawRow(kListY + i * 33, 27, ps.row == r, name, active ? "in use" : "", false);
    }

    const bool confirming = ps.confirm != 0 && ps.confirmRow == ps.row;
    if (confirming && ps.confirm == 1) drawNote("Delete?", kRed, "Press Left again", kNoteY);
    else if (confirming) drawNote("Overwrite?", kWarn, "Press Right again", kNoteY);
    else if (ps.row > 0) drawNote("", kText, "Left: delete   Right: overwrite", kNoteY);
    drawHints({ps.row == 0 ? "A: save" : "A: load", "B: back"});
}
