#pragma once

#include <M5Unified.h>

#include <vector>

#include "bindings.h"
#include "look.h"
#include "macro.h"
#include "storage.h"
#include "ui_fonts.h"

struct UiModel {
    const std::vector<ScriptInfo>* scripts = nullptr;
    int selected = 0;
    MacroStatus status;
    bool usb = false;
    bool host = false;
    bool gamepad = false;
    bool storageOk = true;
    bool ble = false;
    bool outputReady = false;
    bool bindMode = false;
    const Bindings* binds = nullptr;
    uint8_t padPressed = 0;
    uint8_t padToggled = 0;
    const BindSetup* setup = nullptr;
    const MenuState* menu = nullptr;
    const PresetState* presets = nullptr;
    const std::vector<String>* presetNames = nullptr;
    String activePreset;
    uint32_t screenTimeoutSec = 30;
    uint8_t brightness = 150;
    bool nudge = false;
    Look look;
};

class Ui {
public:
    void begin();
    void render(const UiModel& model, uint32_t now);
    int rowAt(int x, int y) const;
    bool panelAt(int x, int y) const;
    bool stopAt(int x, int y) const;
    int visibleRows() const;

private:
    void ensureVisible(int selected, int count);
    void drawHeader(const UiModel& model);
    void drawList(const UiModel& model);
    void drawListKeys(const std::vector<ScriptInfo>& scripts, int selected);
    void drawListGauge(const std::vector<ScriptInfo>& scripts, int selected);
    void drawListFooter(const UiModel& model);
    void drawActive(const UiModel& model, uint32_t now);
    void drawActiveKeys(const UiModel& model);
    void drawActiveGauge(const UiModel& model, const String& elapsed);
    void drawStop(const UiModel& model, const String& elapsed);
    void drawBinds(const UiModel& model);
    void drawSetupEdit(const UiModel& model);
    void drawMenu(const UiModel& model);
    void drawPresets(const UiModel& model);
    void drawCap(int x, int y, int width, int height, int radius, bool on, int depth);
    void drawRow(int y, int height, bool selected, const String& label, const String& value, bool stepper);
    void drawTile(int x, int y, int width, int height, bool on);
    void drawName(const String& name, int x, int cy, int width, uint32_t color);
    void drawNote(const char* lead, uint32_t leadColor, const String& text, int cy);
    void drawHints(std::initializer_list<const char*> hints);
    int drawText(const String& text, int x, int cy, const Face& face, uint32_t color, int maxWidth = 0);
    int drawTextRight(const String& text, int right, int cy, const Face& face, uint32_t color, int maxWidth = 0);
    void drawTextCenter(const String& text, int cx, int cy, const Face& face, uint32_t color, int maxWidth = 0);
    int textWidth(const String& text, const Face& face);
    String fitText(const String& text, const Face& face, int maxWidth);
    std::vector<String> wrapText(const String& text, const Face& face, int maxWidth);

    M5Canvas _canvas;
    FontSet _font;
    look::Accent _accent{};
    uint32_t _tint = 0;
    bool _gauge = false;
    int _selected = 0;
    int _scroll = 0;
};
