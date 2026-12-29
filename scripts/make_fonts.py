"""Rebuild assets/fonts/*.vlw from TTF files. Needs Pillow.

Usage: python scripts/make_fonts.py <folder with the TTF files>
"""
import pathlib
import struct
import sys

from PIL import Image, ImageDraw, ImageFont

FONTS = {
    "chakra": ("ChakraPetch-Medium.ttf", "ChakraPetch-SemiBold.ttf", 12, 15, 25),
    "rajdhani": ("Rajdhani-Medium.ttf", "Rajdhani-SemiBold.ttf", 14, 17, 30),
}


def vlw(path, size):
    font = ImageFont.truetype(str(path), size)
    glyphs, pixels = b"", b""
    for code in range(33, 127):
        char = chr(code)
        left, top, right, bottom = font.getbbox(char, anchor="ls")
        width, height = right - left, bottom - top
        image = Image.new("L", (width, height), 0)
        ImageDraw.Draw(image).text((-left, -top), char, font=font, fill=255, anchor="ls")
        glyphs += struct.pack(">7i", code, height, width, round(font.getlength(char)), -top, left, 0)
        pixels += image.tobytes()
    space = round(font.getlength(" "))
    cap = -font.getbbox("H", anchor="ls")[1]
    # The unused fourth header field carries the width of a space.
    return struct.pack(">6i", 94, 11, size, space, cap, font.getmetrics()[1]) + glyphs + pixels


source = pathlib.Path(sys.argv[1])
target = pathlib.Path(__file__).resolve().parent.parent / "assets" / "fonts"
for name, (medium, strong, small, text, large) in FONTS.items():
    faces = {"small": (medium, small), "text": (medium, text), "strong": (strong, text), "large": (strong, large)}
    for role, (ttf, size) in faces.items():
        data = vlw(source / ttf, size)
        (target / f"{name}_{role}.vlw").write_bytes(data)
        print(f"{name}_{role}.vlw", len(data))
