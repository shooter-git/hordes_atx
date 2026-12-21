"""Material numbers, shared with the game through src/data/finish.json, and
where each piece of lettering sits in the sheet src/fleetSheet.ts draws."""
import json
from pathlib import Path

table = json.loads((Path(__file__).resolve().parents[2] / 'src/data/finish.json').read_text())
globals().update({row[0].upper().replace(' ', '_'): i for i, row in enumerate(table)})


# u0, v0, u1, v1 from the lower left, in the 1024 x 1024 sheet.
def cell(x, y, w, h):
    return (x / 1024, 1 - (y + h) / 1024, (x + w) / 1024, 1 - y / 1024)


PLATE = cell(0, 0, 256, 116)
LETTERS = cell(512, 0, 512, 128)
UNIT = cell(512, 128, 256, 128)
ENGINE = cell(512, 256, 512, 128)
RESCUE = cell(512, 384, 512, 64)
RIVERLINE = cell(512, 448, 384, 64)
NUMBER = cell(896, 448, 128, 64)
DESTINATION = cell(0, 464, 512, 64)
SPEED = cell(0, 528, 256, 256)
HULL = cell(256, 528, 256, 256)
CHART = cell(512, 528, 256, 144)
RADIO = cell(512, 672, 256, 112)
LITTLE = cell(768, 528, 128, 64)
