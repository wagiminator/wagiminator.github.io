#!/bin/sh
# Writes music/orchestra.js: the sound generator (WebAssembly), its samples and the pieces of haven.py.
# build.sh LIBRARY   LIBRARY: folder of the sound generators ("Soundgeneratoren"), needs python3, clang with wasi-libc (see its web/build.sh)
set -e
L=$(cd "$1" && pwd); D=$(cd "$(dirname "$0")/.." && pwd); T=$(mktemp -d)
"$L/web/build.sh" "$T/engine.wasm"
PYTHONPATH="$L/tools" PYTHONDONTWRITEBYTECODE=1 python3 "$D/source/haven.py" "$T"
python3 - "$L" "$T" "$D/music/orchestra.js" <<'P'
import sys,os,json,base64,re
lib,tmp,out=sys.argv[1:]; b64=lambda p: base64.b64encode(open(p,'rb').read()).decode(); f={}
for b in ('orchestra','film'): f[b+'.bank']=open(f'{lib}/banks/{b}.bank').read(); f[b+'.ogg']=b64(f'{lib}/banks/{b}.ogg')
for p in sorted(os.listdir(tmp)):
    if p.endswith('.orc'): f[p]='\n'.join(l for l in open(f'{tmp}/{p}').read().split('\n') if l and l[0]!=';')+'\n'
with open(out,'w') as o: o.write('/* DINO HAVEN: orchestra and pieces, written by source/build.sh. Samples: Versilian Studios Chamber Orchestra 2 Community Edition and Versilian Community Sample Library (CC0) */\n(window.XA = window.XA || {}).ORCHESTRA = '+json.dumps(dict(wasm=b64(tmp+'/engine.wasm'),files=f),separators=(',',':'))+';\n')
print(out,os.path.getsize(out)//1024,'KB')
P
rm -r "$T"
