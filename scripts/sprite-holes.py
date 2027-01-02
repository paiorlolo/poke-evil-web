"""Transparenta el fondo blanco que quedó atrapado dentro de un sprite (entre un brazo y la cabeza, un aro…).

    python scripts/sprite-holes.py                      repone los huecos conocidos y avisa de sprites nuevos
    python scripts/sprite-holes.py --borrar RUTA 0 2    borra las zonas 0 y 2 de ese sprite

Un blanco encerrado puede ser un ojo o un diente: nunca se borra solo. Cada sprite nuevo se mira, se borran las
zonas que sean fondo y queda anotado en `sprite-holes.json`. Los originales van a `../sprites_originales/`.
Sin dependencias: lee y escribe el PNG a mano.
"""
import glob, json, os, shutil, struct, sys, zlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SPRITES = os.path.join(ROOT, 'public', 'sprites')
BACKUP = os.path.join(ROOT, '..', 'sprites_originales')
DATA = os.path.join(ROOT, 'scripts', 'sprite-holes.json')
WHITE = (255, 255, 255, 255)
CLEAR = (0, 0, 0, 0)
NEAR = ((1, 0), (-1, 0), (0, 1), (0, -1))

def read(path):
    d = open(path, 'rb').read()
    pos, idat, plte, trns = 8, b'', None, None
    while pos < len(d):
        n = struct.unpack('>I', d[pos:pos+4])[0]; kind = d[pos+4:pos+8]; body = d[pos+8:pos+8+n]; pos += 12 + n
        if kind == b'IHDR': w, h, depth, color, _, _, lace = struct.unpack('>IIBBBBB', body)
        elif kind == b'PLTE': plte = body
        elif kind == b'tRNS': trns = body
        elif kind == b'IDAT': idat += body
    assert lace == 0, 'interlaced'
    channels = {0: 1, 2: 3, 3: 1, 4: 2, 6: 4}[color]
    stride = (w * channels * depth + 7) // 8
    bpp = max(1, channels * depth // 8)
    raw = zlib.decompress(idat); prev = bytearray(stride); out = []
    i = 0
    for _ in range(h):
        f = raw[i]; line = bytearray(raw[i+1:i+1+stride]); i += 1 + stride
        for x in range(stride):
            a = line[x-bpp] if x >= bpp else 0; b = prev[x]; c = prev[x-bpp] if x >= bpp else 0
            if f == 1: line[x] = (line[x] + a) & 255
            elif f == 2: line[x] = (line[x] + b) & 255
            elif f == 3: line[x] = (line[x] + (a + b) // 2) & 255
            elif f == 4:
                p = a + b - c; pa, pb, pc = abs(p-a), abs(p-b), abs(p-c)
                line[x] = (line[x] + (a if pa <= pb and pa <= pc else b if pb <= pc else c)) & 255
        prev = line
        if depth < 8:
            vals = [(line[x*depth//8] >> (8 - depth - x*depth % 8)) & ((1 << depth) - 1) for x in range(w)]
        else:
            step = depth // 8; vals = line[::step]
        row = []
        for x in range(w):
            if color == 3:
                k = vals[x]; row.append(tuple(plte[3*k:3*k+3]) + ((trns[k] if trns and k < len(trns) else 255),))
            elif color == 6: row.append(tuple(vals[4*x:4*x+4]))
            elif color == 2: row.append(tuple(vals[3*x:3*x+3]) + (255,))
            elif color == 4: row.append((vals[2*x],)*3 + (vals[2*x+1],))
            else: row.append((vals[x]*(255//((1 << min(depth,8))-1)),)*3 + (255,))
        out.append(row)
    return w, h, out

def write(path, rows):
    h, w = len(rows), len(rows[0])
    raw = b''.join(b'\0' + bytes(v for p in row for v in p) for row in rows)
    chunk = lambda k, b: struct.pack('>I', len(b)) + k + b + struct.pack('>I', zlib.crc32(k + b))
    open(path, 'wb').write(b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 6, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(raw, 9)) + chunk(b'IEND', b''))


def regions(w, h, px):
    """Zonas de blanco puro de 10 píxeles o más, de mayor a menor."""
    seen, found = set(), []
    for y in range(h):
        for x in range(w):
            if (x, y) in seen or px[y][x] != WHITE:
                continue
            stack, region = [(x, y)], []
            seen.add((x, y))
            while stack:
                cx, cy = stack.pop()
                region.append((cx, cy))
                for a, b in NEAR:
                    nx, ny = cx + a, cy + b
                    if 0 <= nx < w and 0 <= ny < h and (nx, ny) not in seen and px[ny][nx] == WHITE:
                        seen.add((nx, ny))
                        stack.append((nx, ny))
            if len(region) >= 10:
                found.append(region)
    return sorted(found, key=len, reverse=True)


def clear(name, pixels):
    """Borra esos píxeles, guardando antes el original."""
    path = os.path.join(SPRITES, name)
    backup = os.path.join(BACKUP, name)
    if not os.path.exists(backup):
        os.makedirs(os.path.dirname(backup), exist_ok=True)
        shutil.copy2(path, backup)
    w, h, px = read(path)
    if all(px[y][x] == CLEAR for x, y in pixels):
        return False
    for x, y in pixels:
        px[y][x] = CLEAR
    write(path, px)
    return True


def sprites():
    for folder in ('dex', 'formas', 'megas'):
        for path in sorted(glob.glob(os.path.join(SPRITES, folder, '*.png'))):
            yield f'{folder}/{os.path.basename(path)}'


def main(args):
    with open(DATA) as file:
        data = json.load(file)
    if args[:1] == ['--borrar']:
        name, chosen = args[1], {int(i) for i in args[2:]}
        found = regions(*read(os.path.join(SPRITES, name)))
        pixels = [p for i, region in enumerate(found) if i in chosen for p in region]
        clear(name, pixels)
        data['huecos'][name] = data['huecos'].get(name, []) + pixels
        data['revisados'] = sorted({*data['revisados'], name})
        with open(DATA, 'w') as file:
            json.dump(data, file, separators=(',', ':'), sort_keys=True)
        print(f'{name}: {len(pixels)} píxeles borrados')
        return
    present = list(sprites())
    restored = sum(clear(name, pixels) for name, pixels in data['huecos'].items() if name in present)
    print(f'{restored} sprites repuestos')
    for name in sorted(set(present) - set(data['revisados'])):
        found = regions(*read(os.path.join(SPRITES, name)))
        where = ', '.join(f'{i}: {len(r)} px en {min(r)}' for i, r in enumerate(found))
        print(f'SIN REVISAR {name}: {where or "sin zonas blancas"}')


if __name__ == '__main__':
    main(sys.argv[1:])
