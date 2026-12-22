"""blender -b --factory-startup -P pipeline/arsenal/build.py -- <raw directory> [module or item...]

Runs the models of every module (or those named) and writes one .npz each.
"""
import importlib
import sys
from pathlib import Path

here = Path(__file__).parent
sys.path.insert(0, str(here))
import kit  # noqa: E402

out, *only = sys.argv[sys.argv.index('--') + 1:]
helpers = ('kit', 'craft', 'build')
for path in sorted(here.glob('*.py')):
    if path.stem in helpers:
        continue
    items = getattr(importlib.import_module(path.stem), 'items', {})
    for name, model in items.items():
        if not only or name in only or path.stem in only:
            kit.build(name, model, out)
