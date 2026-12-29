#pragma once

#include <Arduino.h>

struct Look {
    uint8_t theme = 0;
    uint8_t font = 0;
    uint8_t color = 0;
};

namespace look {

enum Theme : uint8_t { kKeys, kGauge };

struct Accent {
    const char* id;
    uint32_t color;
    uint32_t ink;
};

struct Option {
    const char* key;
    uint8_t Look::*field;
    int count;
    const char* (*id)(int index);
};

constexpr int kOptions = 3;
const Option& option(int index);
String label(const Option& option, const Look& look);
bool set(const Option& option, Look& look, const char* id);
void step(const Option& option, Look& look, int delta);
const Accent& accent(const Look& look);

}
