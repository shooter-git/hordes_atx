"""Material numbers, shared with the game through src/data/finish.json, and
where each piece of lettering sits in the sheet src/fleetSheet.ts draws."""
import json
from pathlib import Path

table = json.loads((Path(__file__).resolve().parents[2] / 'src/data/finish.json').read_text())
globals().update({row[0].upper().replace(' ', '_'): i for i, row in enumerate(table)})


# u0, v0, u1, v1 from the lower left, in the 2048 x 1024 sheet. Corners are
# kept in bytes, so x comes in steps of 8 pixels and y of 4.
def cell(x, y, w, h):
    return (x / 2048, 1 - (y + h) / 1024, (x + w) / 2048, 1 - y / 1024)


PLATE = cell(0, 0, 256, 116)
POLICE = cell(512, 0, 512, 128)
ENGINE = cell(512, 256, 256, 64)
ONE = cell(768, 256, 128, 128)
RIVERLINE = cell(512, 448, 384, 64)
NUMBER = cell(896, 448, 128, 64)
DESTINATION = cell(0, 464, 512, 64)
SPEED = cell(0, 528, 256, 256)
HULL = cell(256, 528, 256, 256)
CHART = cell(512, 528, 256, 144)
RADIO = cell(512, 672, 256, 112)
LITTLE = cell(768, 528, 128, 64)
PRESSURE = cell(768, 672, 112, 112)
BADGE = cell(1824, 776, 192, 240)
UNIT = cell(1152, 0, 128, 64)
# POLICE, and the car's number beside it.
BOOT = cell(1152, 128, 256, 64)
CROSS = cell(1664, 0, 128, 128)
CHEVRONS = cell(1792, 0, 128, 128)
CHEVRONS_WHITE = cell(1920, 0, 128, 128)
FIRE = cell(1024, 192, 1024, 64)
TROOPER = cell(1024, 256, 512, 64)
TESLA = cell(1536, 256, 256, 64)
TEE = cell(1792, 256, 64, 64)
WAYMARK = cell(1856, 256, 64, 64)
ZOOX = cell(1920, 256, 64, 64)
# The troopers' badge on the door, and the line under it.
STAR = cell(1024, 320, 256, 192)
UNDERLINE = cell(1280, 320, 384, 64)
WAYMO = cell(1664, 328, 256, 48)
FIRERADIO = cell(1664, 384, 256, 112)
PAUSED = cell(1536, 512, 512, 64)
MAPSCREEN = cell(1024, 576, 512, 320)
OVERRIDE = cell(1536, 576, 256, 192)
RIDER = cell(1792, 576, 256, 192)
STATERADIO = cell(1024, 896, 256, 112)
BUSRADIO = cell(1280, 896, 256, 112)
STATUS = cell(1536, 768, 256, 80)
# Laid over HANDS ON in a car with nothing to put them on.
HANDS_OFF = cell(1536, 864, 184, 36)
