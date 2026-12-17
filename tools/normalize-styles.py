"""Ramène les styles des composants à la palette commune (src/styles/_palette.scss).

- chaque couleur hexadécimale devient la variable de palette la plus proche
  (même famille de teinte, même niveau de clarté) ;
- les tailles de police à demi-pixel sont arrondies (11.5px → 12px) ;
- les rayons d'angle sont ramenés à 4 / 6 / 8 / 10 px (les pilules 999px restent).

Les teintes hors palette (violet, sarcelle, rose…) servent souvent à distinguer
des séries de graphiques : elles sont laissées telles quelles.

Usage : python3 tools/normalize-styles.py  (depuis suivie_front, idempotent)
"""

import colorsys
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent / 'src'
SKIP = {'_palette.scss', '_colors.scss'}

# Couleurs déjà nommées par un jeton sémantique : on garde ce jeton.
EXACT = {
    '#12284a': 'var(--binov-institutional)',
}

HEX = re.compile(r'#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b')


def rgb(hex_value: str) -> tuple[int, int, int]:
    h = hex_value.lstrip('#')
    if len(h) == 3:
        h = ''.join(c * 2 for c in h)
    return int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)


def bucket(lightness: float, steps: list[tuple[float, str]]) -> str:
    """Premier palier dont le seuil de clarté est atteint."""
    for threshold, name in steps:
        if lightness >= threshold:
            return name
    return steps[-1][1]


GRAY = [(0.995, ''), (0.975, 'gray-25'), (0.95, 'gray-50'), (0.915, 'gray-100'),
        (0.86, 'gray-200'), (0.75, 'gray-300'), (0.55, 'gray-400'), (0.40, 'gray-600'),
        (0.31, 'gray-700'), (0.22, 'gray-800'), (0.0, 'gray-900')]
BLUE = [(0.955, 'blue-50'), (0.9, 'blue-100'), (0.75, 'blue-200'), (0.38, 'blue-600'),
        (0.22, 'blue-800'), (0.0, 'gray-900')]
RED = [(0.95, 'red-50'), (0.92, 'red-100'), (0.75, 'red-200'), (0.47, 'red-600'),
       (0.38, 'red-700'), (0.0, 'red-800')]
GREEN = [(0.95, 'green-50'), (0.9, 'green-100'), (0.75, 'green-200'), (0.33, 'green-600'),
         (0.265, 'green-700'), (0.0, 'green-800')]
AMBER = [(0.95, 'amber-50'), (0.86, 'amber-100'), (0.75, 'amber-200'), (0.48, 'amber-500'),
         (0.41, 'amber-600'), (0.34, 'amber-700'), (0.0, 'amber-800')]


def token(hex_value: str) -> str | None:
    if hex_value.lower() in EXACT:
        return EXACT[hex_value.lower()]
    r, g, b = rgb(hex_value)
    hue, light, sat = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
    hue *= 360
    chroma = max(r, g, b) - min(r, g, b)

    # Gris : peu de chroma (les teintes très claires se jugent à la saturation).
    tinted_light = light > 0.9 and sat > 0.45 and chroma >= 12
    slate = sat < 0.45 and chroma <= 80 and 190 <= hue <= 240  # gris bleutés
    if not tinted_light and (chroma <= 45 or (light <= 0.9 and slate)):
        name = bucket(light, GRAY)
    elif 190 <= hue <= 250:
        name = bucket(light, BLUE)
    elif hue >= 345 or hue < 15:
        name = bucket(light, RED)
    elif 90 <= hue < 170:
        name = bucket(light, GREEN)
    elif 15 <= hue < 60:
        name = bucket(light, AMBER)
    else:
        return None  # teinte d'accent (graphiques) : inchangée
    return f'var(--binov-{name})' if name else None


def radius(match: re.Match) -> str:
    value = float(match.group(2))
    if value >= 100 or value <= 2:
        return match.group(0)
    snapped = 4 if value <= 5 else 6 if value <= 7 else 8 if value <= 9 else 10
    return f'{match.group(1)}{snapped}px'


def normalize(text: str) -> str:
    text = HEX.sub(lambda m: token(m.group(0)) or m.group(0), text)
    text = re.sub(r'(font-size:\s*)(\d+)\.5px',
                  lambda m: f'{m.group(1)}{int(m.group(2)) + (1 if int(m.group(2)) < 12 else 0)}px', text)
    text = re.sub(r'(border-radius:\s*)(\d+(?:\.\d+)?)px(?=\s*[;}])', radius, text)
    return text


def main() -> None:
    changed = 0
    for path in sorted(ROOT.rglob('*.scss')):
        if path.name in SKIP:
            continue
        before = path.read_text()
        after = normalize(before)
        if after != before:
            path.write_text(after)
            changed += 1
    print(f'{changed} fichier(s) normalisé(s)', file=sys.stderr)


if __name__ == '__main__':
    main()
