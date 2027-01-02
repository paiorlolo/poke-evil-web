"""
Calcula el encuadre de cada ilustración de `public/sprites/cartas/` dentro del hexágono de la carta y lo escribe
en `src/ui/artFit.json`. Correr desde la raíz cuando cambien las imágenes: `python scripts/fit-art.py` (usa Pillow).

Cada entrada es [lado, u, v]: el lado de la imagen en anchos de hexágono y el centro del dibujo, en fracción de la
imagen. Se toma el tamaño más grande que deja fuera del hexágono a lo sumo `LOST` del dibujo.
"""
import json
import math
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageStat

LOST = 0.02
MAX_SIDE = 1.15
MASK_SIDE = 400
"""Ancho del hexágono en la máscara."""
HEX = 200

# Hexágono de punta arriba, algo metido hacia adentro por las puntas redondeadas y el borde.
radius = HEX / math.sqrt(3) * 0.97
center = MASK_SIDE / 2
outside = Image.new('L', (MASK_SIDE, MASK_SIDE), 255)
ImageDraw.Draw(outside).polygon(
    [(center + radius * math.cos(math.radians(a)), center + radius * math.sin(math.radians(a))) for a in range(-90, 270, 60)],
    fill=0,
)


def lost(art, side, u, v):
    """Fracción de la silueta que queda fuera del hexágono con la imagen de ese lado."""
    pixels = round(side * HEX)
    scaled = art.resize((pixels, pixels))
    total = ImageStat.Stat(scaled).sum[0]
    placed = Image.new('L', (MASK_SIDE, MASK_SIDE), 0)
    placed.paste(scaled, (round(center - u * pixels), round(center - v * pixels)))
    inside = ImageStat.Stat(ImageChops.subtract(placed, outside)).sum[0]
    return 1 - inside / total


fits = {}
for path in sorted(Path('public/sprites/cartas').glob('*.png')):
    art = Image.open(path).convert('RGBA').getchannel('A')
    left, top, right, bottom = art.getbbox()
    u, v = (left + right) / 2 / art.width, (top + bottom) / 2 / art.height
    low, high = 0.5, MAX_SIDE
    for _ in range(9):
        middle = (low + high) / 2
        low, high = (middle, high) if lost(art, middle, u, v) <= LOST else (low, middle)
    fits[int(path.stem)] = [round(low, 2), round(u, 3), round(v, 3)]

Path('src/ui/artFit.json').write_text(json.dumps(fits, separators=(',', ':')) + '\n', encoding='utf-8')
print(len(fits), 'ilustraciones')
for dex in (6, 23, 39, 129, 222):
    print(dex, fits[dex])
