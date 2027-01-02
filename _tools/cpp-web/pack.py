#!/usr/bin/env python3
"""Packs the data of a native game for its browser version: pack.py DATA_DIR OUT_DIR FONTS
game.bin holds the pictures (WebP), sound.bin effects, English voices, samples and the notes of the music, fonts/ the fonts (WOFF2).
FONTS: Display=file,Sans=file:500,... as in build.sh. A pack is: length of the list (4 bytes), the list as JSON {name: [offset, length]}, the files.
From the environment: WIDE=1920 makes wider pictures without transparency that wide; SMALL="0.75 REGEX" makes the matching ones smaller, the game goes on
reckoning with the old size (it is in the list: [offset, length, width, height]); QUALITY="82 88" for pictures without and with transparency;
EFFORT=4 packs much quicker and a little larger; TUNES=1 puts the notes into music.json, which the server sends compressed."""
import glob, io, json, os, re, struct, sys
from multiprocessing.pool import ThreadPool
from fontTools.ttLib import TTFont
from PIL import Image
data, out, fonts = sys.argv[1:4]
os.makedirs(out + '/data', exist_ok=True); os.makedirs(out + '/fonts', exist_ok=True)

WIDE = int(os.environ.get("WIDE", 0)); SMALL, WHICH = (os.environ.get("SMALL", "") + " ").split(" ", 1) if os.environ.get("SMALL") else ("1", "$^"); Q = [int(v) for v in os.environ.get("QUALITY", "82 88").split()]; sizes = {}
def smaller(n, im):
    k = WIDE / im.width if WIDE and im.mode == 'RGB' and im.width > WIDE else float(SMALL) if re.search(WHICH.strip(), n) else 1
    if k < 1: sizes['img/' + n] = im.size; im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)   # Pillow multiplies by the alpha while it does that
    return im

def pack(path, files):
    at, index = 0, {}
    for n, b in files.items(): index[n] = [at, len(b), *sizes.get(n, ())]; at += len(b)
    head = json.dumps(index, separators=(',', ':')).encode(); head += b' ' * (-len(head) % 4)
    with open(path, 'wb') as f: f.write(struct.pack('<I', len(head)) + head); [f.write(b) for b in files.values()]
    print(path, len(files), 'files', os.path.getsize(path) // 1024, 'KB')

def webp(im, q):
    o = io.BytesIO(); im.save(o, 'WEBP', quality=q, alpha_quality=100, method=int(os.environ.get('EFFORT', 6)), exact=False); return o.getvalue()

pics, used, todo = {}, set(), []
names = sorted(os.listdir(data + '/img'))
for n in names:                                       # shape and colours in two files become one picture; _f: the near part of a figure with the same colours
    if n.endswith('_a.png') and os.path.exists(f'{data}/img/{n[:-8] if n[:-6].endswith("_f") else n[:-6]}.jpg'):
        s = n[:-6]; col = s[:-2] if s.endswith('_f') else s
        im = Image.open(f'{data}/img/{col}.jpg').convert('RGB'); im.putalpha(Image.open(f'{data}/img/{n}').convert('RGB').getchannel('B')); todo.append((f'{s}.png', im)); used |= {n, col + '.jpg'}
with ThreadPool() as pool: pics.update(zip(['img/' + n for n, _ in todo], pool.map(lambda a: webp(smaller(*a), 88), todo, 1)))
def plain(n):
    im = Image.open(f'{data}/img/{n}'); return webp(smaller(n, im.convert('RGBA')), Q[1]) if n.endswith('.png') else webp(smaller(n, im.convert('RGB')), Q[0])
rest = [n for n in names if n not in used]
with ThreadPool() as pool: pics.update(zip(['img/' + n for n in rest], pool.map(plain, rest, 1)))   # Pillow lets other threads run while it packs
pack(out + '/data/game.bin', pics)

sound = {}
for d in ('sfx', 'voice/en', 'banks', 'music'):
    for p in sorted(glob.glob(f'{data}/{d}/**/*', recursive=True)):
        if os.path.isfile(p):
            b = open(p, 'rb').read()
            if p.endswith('.orc'): b = b'\n'.join(l for l in b.split(b'\n') if l and l[:1] != b';') + b'\n'
            sound[os.path.relpath(p, data)] = b
if os.path.exists(data + '/voice/times.txt'): sound['voice/times.txt'] = '\n'.join(l for l in open(data + '/voice/times.txt').read().split('\n') if l.startswith('en/')).encode()
if os.environ.get('TUNES'):
    json.dump({n: sound.pop(n).decode() for n in list(sound) if n.startswith('music/')}, open(out + '/data/music.json', 'w'), separators=(',', ':'), ensure_ascii=False)
pack(out + '/data/sound.bin', sound)

for f in fonts.split(','):
    name, src = f.split('='); t = TTFont(f'{data}/fonts/{src}.ttf'); t.flavor = 'woff2'; t.save(f'{out}/fonts/{name}.woff2')
for p in glob.glob(data + '/fonts/*.txt'): open(f'{out}/fonts/{os.path.basename(p)}', 'w').write(open(p).read())
if os.path.exists(data + '/img/title.jpg'): Image.open(data + '/img/title.jpg').convert('RGB').resize((1600, 900), Image.LANCZOS).save(out + '/title.webp', 'WEBP', quality=78, method=6)
