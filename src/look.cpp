#include "look.h"

namespace {

const char* const kThemes[] = {"keys", "gauge"};
const char* const kFonts[] = {"chakra", "rajdhani"};
const look::Accent kAccents[] = {
    {"orange", 0xE8502E, 0xFFFFFF},
    {"pink", 0xFF5D8F, 0x000000},
    {"yellow", 0xFFC83D, 0x000000},
    {"green", 0x3FD47C, 0x000000},
    {"blue", 0x2F6BFF, 0xFFFFFF},
    {"purple", 0xA98BFF, 0x000000},
    {"white", 0xF1F2F4, 0x000000},
};

template <typename T, size_t N>
constexpr int countOf(const T (&)[N]) { return static_cast<int>(N); }

const look::Option kList[look::kOptions] = {
    {"theme", &Look::theme, countOf(kThemes), [](int i) { return kThemes[i]; }},
    {"font", &Look::font, countOf(kFonts), [](int i) { return kFonts[i]; }},
    {"color", &Look::color, countOf(kAccents), [](int i) { return kAccents[i].id; }},
};

}

const look::Option& look::option(int index) {
    return kList[index];
}

String look::label(const Option& option, const Look& look) {
    String text(option.id(look.*option.field));
    text.setCharAt(0, toupper(text[0]));
    return text;
}

bool look::set(const Option& option, Look& look, const char* id) {
    for (int i = 0; i < option.count; ++i) {
        if (strcmp(option.id(i), id) != 0) continue;
        look.*option.field = static_cast<uint8_t>(i);
        return true;
    }
    return false;
}

void look::step(const Option& option, Look& look, int delta) {
    look.*option.field = static_cast<uint8_t>((look.*option.field + delta + option.count) % option.count);
}

const look::Accent& look::accent(const Look& look) {
    return kAccents[look.color];
}
