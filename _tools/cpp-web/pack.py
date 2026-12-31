#!/usr/bin/env python3
"""Packs the data of a native game for its browser version: pack.py DATA_DIR OUT_DIR FONTS
game.bin holds the pictures (WebP), sound.bin effects, English voices, samples and the notes of the music, fonts/ the fonts (WOFF2).
FONTS: Display=file,Sans=file:500,... as in build.sh. A pack is: length of the list (4 bytes), the list as JSON {name: [offset, length]}, the files."""
import glob, io, json, os, struct, sys
from fontTools.ttLib import TTFont
from PIL import Image
data, out, fonts = sys.argv[1:4]
os.makedirs(out + '/data', exist_ok=True); os.makedirs(out + '/fonts', exist_ok=True)

def pack(path, files):
    at, index = 0, {}
    for n, b in files.items(): index[n] = [at, len(b)]; at += len(b)
    head = json.dumps(index, separators=(',', ':')).encode(); head += b' ' * (-len(head) % 4)
    with open(path, 'wb') as f: f.write(struct.pack('<I', len(head)) + head); [f.write(b) for b in files.values()]
    print(path, len(files), 'files', os.path.getsize(path) // 1024, 'KB')

def webp(im, q):
    o = io.BytesIO(); im.save(o, 'WEBP', quality=q, alpha_quality=100, method=6, exact=False); return o.getvalue()

pics, used = {}, set()
names = sorted(os.listdir(data + '/img'))
for n in names:                                       # shape and colours in two files become one picture; _f: the near part of a figure with the same colours
    if n.endswith('_a.png'):
        s = n[:-6]; col = s[:-2] if s.endswith('_f') else s
        im = Image.open(f'{data}/img/{col}.jpg').convert('RGB'); im.putalpha(Image.open(f'{data}/img/{n}').convert('RGB').getchannel('B')); pics[f'img/{s}.png'] = webp(im, 88); used |= {n, col + '.jpg'}
for n in names:
    if n in used: continue
    im = Image.open(f'{data}/img/{n}'); pics['img/' + n] = webp(im.convert('RGBA'), 88) if n.endswith('.png') else webp(im.convert('RGB'), 82)
pack(out + '/data/game.bin', pics)

sound = {}
for d in ('sfx', 'voice/en', 'banks', 'music'):
    for p in sorted(glob.glob(f'{data}/{d}/**/*', recursive=True)):
        if os.path.isfile(p):
            b = open(p, 'rb').read()
            if p.endswith('.orc'): b = b'\n'.join(l for l in b.split(b'\n') if l and l[:1] != b';') + b'\n'
            sound[os.path.relpath(p, data)] = b
pack(out + '/data/sound.bin', sound)

for f in fonts.split(','):
    name, src = f.split('='); t = TTFont(f'{data}/fonts/{src}.ttf'); t.flavor = 'woff2'; t.save(f'{out}/fonts/{name}.woff2')
for p in glob.glob(data + '/fonts/*.txt'): open(f'{out}/fonts/{os.path.basename(p)}', 'w').write(open(p).read())
Image.open(data + '/img/title.jpg').convert('RGB').resize((1600, 900), Image.LANCZOS).save(out + '/title.webp', 'WEBP', quality=78, method=6)
