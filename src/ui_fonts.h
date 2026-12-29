#pragma once

#include <M5Unified.h>

struct Face {
    const lgfx::IFont* font = nullptr;
    int cap = 0;
};

struct FontSet {
    Face small;
    Face text;
    Face strong;
    Face large;
};

const FontSet& fontSet(int index);
