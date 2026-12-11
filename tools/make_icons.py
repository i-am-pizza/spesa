"""Draws the Spesa app icons (a basket with a tick) into docs/icons/."""
import sys
from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent.parent / "docs" / "icons"
GREEN, DARK, LIGHT, WHITE = (56, 106, 32), (6, 33, 0), (184, 243, 151), (255, 255, 255)
S = 1024


def basket(d, scale, cx, cy, body, tick):
    k = scale
    # handle
    d.arc([cx - 230 * k, cy - 330 * k, cx + 230 * k, cy + 130 * k], 200, 340, fill=body, width=int(56 * k))
    # rim
    d.rounded_rectangle([cx - 330 * k, cy - 120 * k, cx + 330 * k, cy - 30 * k], radius=int(40 * k), fill=body)
    # body (trapezoid)
    d.polygon([(cx - 290 * k, cy - 40 * k), (cx + 290 * k, cy - 40 * k),
               (cx + 220 * k, cy + 300 * k), (cx - 220 * k, cy + 300 * k)], fill=body)
    d.rounded_rectangle([cx - 222 * k, cy + 240 * k, cx + 222 * k, cy + 310 * k], radius=int(30 * k), fill=body)
    # tick
    d.line([(cx - 120 * k, cy + 120 * k), (cx - 30 * k, cy + 205 * k), (cx + 140 * k, cy + 25 * k)],
           fill=tick, width=int(64 * k), joint="curve")
    for (x, y) in [(cx - 120 * k, cy + 120 * k), (cx + 140 * k, cy + 25 * k)]:
        r = 32 * k
        d.ellipse([x - r, y - r, x + r, y + r], fill=tick)


def make(kind):
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if kind == "any":
        d.rounded_rectangle([40, 40, S - 40, S - 40], radius=230, fill=GREEN)
        basket(d, 1.0, S / 2, S / 2 + 10, LIGHT, DARK)
    elif kind == "maskable":
        d.rectangle([0, 0, S, S], fill=GREEN)
        basket(d, 0.78, S / 2, S / 2 + 10, LIGHT, DARK)
    else:  # monochrome: shape only, Android tints it
        basket(d, 0.78, S / 2, S / 2 + 10, WHITE, (0, 0, 0, 0))
    return img


OUT.mkdir(parents=True, exist_ok=True)
for kind, prefix in [("any", "icon"), ("maskable", "maskable")]:
    big = make(kind)
    for size in (192, 512):
        big.resize((size, size), Image.LANCZOS).save(OUT / f"{prefix}-{size}.png", optimize=True)
make("mono").resize((512, 512), Image.LANCZOS).save(OUT / "monochrome-512.png", optimize=True)
print("icons written to", OUT, file=sys.stderr)
