"""Deterministic SVG geometry for the portfolio and sculpture dial."""

import math
import random


ICONS = (
    "finding-bridge",
    "prevalence-kit",
    "ts-sentry",
    "switchyard",
    "delivery-engine",
    "opskit",
    "analystkit",
    "ts-sentry-case-study",
    "delivery-engine-fde",
)


def icon(project_id):
    n = ICONS.index(project_id) if project_id in ICONS else len(ICONS)
    # Nine individual line studies, for visual navigation only.
    marks = []
    for j in range(15):
        u = j / 14
        if n == 0:
            shape = f'<rect x="{-17 + u * 7:.1f}" y="{-18 + u * 9:.1f}" width="27" height="27" rx="3" transform="rotate({u * 84:.1f})"/>'
        elif n == 1:
            shape = f'<ellipse cx="0" cy="0" rx="22" ry="{3 + 16 * u:.1f}" transform="rotate({u * 118:.1f})"/>'
        elif n == 2:
            shape = f'<path d="M-16 0 L0 {-21 + u * 10:.1f} 16 0 0 {10 + u * 11:.1f}Z" transform="rotate({u * 120:.1f})"/>'
        elif n == 3:
            shape = f'<path d="M-21 {u * 23 - 7:.1f} Q-4 {-38 + u * 40:.1f} 4 {u * 28 - 12:.1f} T21 {u * 25 - 18:.1f}" />'
        elif n == 4:
            shape = f'<ellipse cy="{u * 27 - 13:.1f}" rx="{16 - 7 * math.sin(u * math.pi):.1f}" ry="7" transform="rotate(-32)"/>'
        elif n == 5:
            shape = f'<rect x="-15" y="-14" width="30" height="28" rx="10" transform="rotate({u * 130:.1f}) translate({5 * u:.1f})"/>'
        elif n == 6:
            shape = f'<path d="M-18 {-14 + u * 18:.1f} L0 {-20 + u * 25:.1f} 18 {-4 + u * 18:.1f} 0 {3 + u * 16:.1f}Z"/>'
        elif n == 7:
            shape = (
                f'<ellipse cx="0" cy="-9" rx="9" ry="13" transform="rotate({j * 24})"/>'
            )
        else:
            shape = f'<circle cx="8" cy="0" r="14" transform="rotate({j * 24})"/>'
        marks.append(shape)
    return (
        '<svg viewBox="-26 -26 52 52" class="etch" aria-hidden="true" fill="none" stroke="currentColor" stroke-width=".55">'
        + "".join(marks)
        + "</svg>"
    )


def instrument():
    """Twelve identical sectors with the original tick lengths and angles."""
    marks = []
    for j in range(12):
        length = 10 if j % 12 == 0 else 6 if j % 3 == 0 else 3
        marks.append(
            f'<path d="M300 {29 - length}v{length}" transform="rotate({2.5 * j} 300 300)" stroke-opacity="{0.86 if j % 12 == 0 else 0.36}"/>'
        )
    return (
        '<defs><g id="dial-sector">' + "".join(marks) + '</g></defs>'
        + "".join(f'<use href="#dial-sector" transform="rotate({30 * k} 300 300)"/>'
                  for k in range(12))
    )


# Distant points are decorative. Fixed seed for deterministic rendering.
def stars():
    r = random.Random(47)
    return "".join(
        f'<circle cx="{r.randrange(820)}" cy="{r.randrange(660)}" r="{r.choice([0.35, 0.45, 0.55, 0.6, 0.75, 1.15])}" fill-opacity="{r.uniform(0.11, 0.68):.2f}"/>'
        for _ in range(217)
    )
