"""Writes the torn-paper shapes of the public buttons.

    python3 scripts/artwork/torn_button.py

SVGs in public/paper, stretched to the button's box at display time:

- torn-round-rim.svg and torn-round-mask.svg: the `paper-round` button, a
  ripped edge that follows round corners. The rim is the light paper with its
  offset shadow; the mask is a slightly smaller outline the paper texture is
  clipped to, so a ragged band of rim shows all the way round.
- torn-rim-green.svg and torn-round-rim-green.svg: the rims in dark green,
  for buttons on green paper (tone-sage in app/tailwind.css).

torn-rim.svg and torn-mask.svg, the square-cornered pair, are drawn by hand
and only read here. Seeded, so re-running gives the same files.
"""

import math
import random
from pathlib import Path

W, H = 240, 58  # a large button with the 3px/5px the edge reaches outside it
RADIUS = 24.0
STEP = 2.6  # units between points along the edge
OUT = Path(__file__).resolve().parents[2] / "public" / "paper"

LIGHT = "rgb(246 240 252)"
SHADOW = "rgb(43 18 56 / 0.2)"
# --green-deep before the hue turn the rims get on the page (--art-hue-shift)
GREEN = "rgb(63 85 48)"


def rounded_box(inset: float):
    """Points along a rounded box, each with its inward normal."""
    r = RADIUS - inset
    x0, y0, x1, y1 = inset, inset, W - inset, H - inset
    legs = [
        ((x0 + r, y0), (x1 - r, y0), (0, 1)),
        ((x1, y0 + r), (x1, y1 - r), (-1, 0)),
        ((x1 - r, y1), (x0 + r, y1), (0, -1)),
        ((x0, y1 - r), (x0, y0 + r), (1, 0)),
    ]
    centres = [(x1 - r, y0 + r), (x1 - r, y1 - r), (x0 + r, y1 - r), (x0 + r, y0 + r)]
    for i, ((ax, ay), (bx, by), normal) in enumerate(legs):
        n = max(1, round(math.dist((ax, ay), (bx, by)) / STEP))
        for k in range(n):
            t = k / n
            yield ax + (bx - ax) * t, ay + (by - ay) * t, *normal
        cx, cy = centres[i]
        n = max(2, round(r * math.pi / 2 / STEP))
        for k in range(n):
            a = math.radians(-90 + 90 * i + 90 * k / n)
            yield cx + r * math.cos(a), cy + r * math.sin(a), -math.cos(a), -math.sin(a)


def torn_outline(rng: random.Random, inset: float, depth: float) -> str:
    """A closed path, each point pushed in by up to `depth` (a random walk,
    with the odd deeper nick)."""
    walk = depth / 2
    coords = []
    for x, y, nx, ny in rounded_box(inset):
        walk += rng.uniform(-depth / 2.4, depth / 2.4)
        walk = min(max(walk, 0.0), depth)
        nick = rng.uniform(depth * 0.3, depth * 0.8) if rng.random() < 0.05 else 0
        d = walk + nick
        coords.append(f"{x + nx * d:.1f} {y + ny * d:.1f}")
    return f"M{' '.join(coords)}Z"


def svg(paths: str) -> str:
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" '
        f'preserveAspectRatio="none">{paths}</svg>\n'
    )


def main() -> None:
    rng = random.Random(20261231)
    # the rim keeps clear of the box edge so its offset shadow fits inside
    rim = torn_outline(rng, inset=1.4, depth=1.9)
    mask = torn_outline(rng, inset=4.4, depth=2.6)

    light = svg(
        f'<path d="{rim}" fill="{SHADOW}" transform="translate(1.2 1.4)"/>'
        f'<path d="{rim}" fill="{LIGHT}"/>'
    )
    (OUT / "torn-round-rim.svg").write_text(light)
    (OUT / "torn-round-rim-green.svg").write_text(light.replace(LIGHT, GREEN))
    (OUT / "torn-round-mask.svg").write_text(svg(f'<path d="{mask}"/>'))

    square = (OUT / "torn-rim.svg").read_text()
    assert LIGHT in square
    (OUT / "torn-rim-green.svg").write_text(square.replace(LIGHT, GREEN))


if __name__ == "__main__":
    main()
