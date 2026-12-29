#include "ui_fonts.h"

#define EMBEDDED_FONT(name)                                                               \
    extern const uint8_t name##_start[] asm("_binary_assets_fonts_" #name "_vlw_start"); \
    extern const uint8_t name##_end[] asm("_binary_assets_fonts_" #name "_vlw_end")

EMBEDDED_FONT(chakra_small);
EMBEDDED_FONT(chakra_text);
EMBEDDED_FONT(chakra_strong);
EMBEDDED_FONT(chakra_large);
EMBEDDED_FONT(rajdhani_small);
EMBEDDED_FONT(rajdhani_text);
EMBEDDED_FONT(rajdhani_strong);
EMBEDDED_FONT(rajdhani_large);

#define LOAD_FACE(name) loadFace(name##_start, name##_end)

namespace {

// The fourth big-endian header word holds the space width, see scripts/make_fonts.py.
constexpr int kSpaceWidthOffset = 15;

Face loadFace(const uint8_t* start, const uint8_t* end) {
    auto* data = new lgfx::PointerWrapper(start, static_cast<uint32_t>(end - start));
    auto* font = new lgfx::VLWfont();
    if (!font->loadFont(data)) return {&fonts::FreeSans9pt7b, 12};
    font->spaceWidth = start[kSpaceWidthOffset];
    return {font, font->ascent};
}

}

const FontSet& fontSet(int index) {
    static const FontSet sets[] = {
        {LOAD_FACE(chakra_small), LOAD_FACE(chakra_text), LOAD_FACE(chakra_strong), LOAD_FACE(chakra_large)},
        {LOAD_FACE(rajdhani_small), LOAD_FACE(rajdhani_text), LOAD_FACE(rajdhani_strong), LOAD_FACE(rajdhani_large)},
    };
    return sets[index];
}
