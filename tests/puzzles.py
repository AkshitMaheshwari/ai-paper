"""Runs every Bug Hunt snippet in real Python and compares the printed answer."""
import json, subprocess, sys, io, contextlib
from pathlib import Path
root = Path(__file__).resolve().parent.parent
js = "const {create}=require('./tools/gas.cjs');process.stdout.write(create({http:()=>({code:500})}).run('JSON.stringify(PUZZLES)'))"
items = json.loads(subprocess.run(['node', '-e', js], cwd=root, capture_output=True, encoding='utf8', check=True).stdout)
bad = 0
for p in items:
    out = io.StringIO()
    with contextlib.redirect_stdout(out): exec(p['code'], {})
    if out.getvalue().strip() != p['a']: bad += 1; print('WRONG', p['id'], repr(out.getvalue()), 'expected', repr(p['a']))
print(f'{len(items)-bad}/{len(items)} puzzle answers verified'); sys.exit(bool(bad))
