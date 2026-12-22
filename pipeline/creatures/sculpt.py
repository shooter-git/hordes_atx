"""python3 sculpt.py <spire|howler> <out dir> [part...]   sample a creature's clay (several cores, no Blender)"""
import importlib.util
import os
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from clay import fire  # noqa: E402

name, out, *only = sys.argv[1:]
spec = importlib.util.spec_from_file_location('form', f'{HERE}/{name}/form.py')
form = importlib.util.module_from_spec(spec)
spec.loader.exec_module(form)
os.makedirs(out, exist_ok=True)
for k, (clay, h, *_) in form.parts().items():
    if only and k not in only:
        continue
    t = time.time()
    n = fire(clay, h, f'{out}/{name}-{k}.npz')
    print(name, k, 'tiles', n, round(time.time() - t, 1), 's', flush=True)
