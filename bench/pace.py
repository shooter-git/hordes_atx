#!/usr/bin/env python3
"""Draws runs measured by bench/pace.mjs: how hard-pressed the player was.

python3 bench/pace.py <out.jpg> "Before=a.json,b.json" "After=c.json,d.json"
Each group is a block of rows under its own heading, one row a run.
"""
import json
import sys

from PIL import Image, ImageDraw, ImageFont

INK, SOFT, LINE, BLUE, WASH, BAND = '#191919', '#666666', '#e6e6e6', '#257de0', '#d3e5fa', '#fde6d9'
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf'
def font(size, bold=False):
    return ImageFont.truetype(FONT % ('-Bold' if bold else ''), size)

NAMES = {'mob': 'Crowd', 'doors': 'Doors give', 'rare': 'Creature', 'breach': 'Breach', 'noise': 'Own noise'}

def figures(run):
    log = run['log']
    near = [r['near'][2] for r in log]
    longest = gap = 0
    for n in near:
        gap = gap + 1 if n == 0 else 0
        longest = max(longest, gap)
    # A peak: from under 0.2 to over 0.5.
    peaks, low = 0, True
    for r in log:
        if r['heat'] < 0.2:
            low = True
        elif r['heat'] > 0.5 and low:
            peaks, low = peaks + 1, False
    after = [r['heat'] for r in log[120:]]
    flat = sum(1 for h in after if h < 0.1) / max(1, len(after))
    hot = sum(1 for h in after if h > 0.9) / max(1, len(after))
    return {'peaks': peaks, 'longest': longest, 'flat': round(100 * flat), 'hot': round(100 * hot), 'kills': log[-1]['kills'], 'damage': log[-1]['dmg'], 'downs': run['deaths'], 'minutes': round(len(log) / 60, 1)}

def clock(s):
    return f'{s // 60} min {s % 60:02d} s' if s >= 60 else f'{s} s'

def main(out, groups):
    width, row, head, top = 1600, 176, 84, 128
    groups = [(t, [json.load(open(p)) for p in ps.split(',')]) for t, ps in (g.split('=', 1) for g in groups)]
    height = top + sum(head + row * len(runs) for _, runs in groups) + 76
    im = Image.new('RGB', (width, height), '#ffffff')
    d = ImageDraw.Draw(im)
    d.text((40, 24), 'How hard-pressed the player is, over 15 minutes', font=font(40, True), fill=INK)
    d.text((40, 78), 'Test runs by the same computer player. The line rises with wounds and kills, and falls in peace.', font=font(25), fill=SOFT)
    x0, x1 = 40, width - 40
    seconds = max(len(r['log']) for _, runs in groups for r in runs)
    at = lambda t: x0 + (x1 - x0) * t / seconds
    y = top
    for title, runs in groups:
        name, _, note = title.partition('|')
        d.text((40, y + 16), name, font=font(36, True), fill=INK)
        d.text((40 + d.textlength(name, font=font(36, True)) + 22, y + 26), note, font=font(25), fill=SOFT)
        y += head
        for i, run in enumerate(runs):
            log, f = run['log'], figures(run)
            print(name, run['role'], run.get('seed'), f)
            base, high = y + row - 34, y + 34
            up = lambda h: base - (base - high) * min(1.4, h) / 1.4
            # Where a crowd was sent, and what it was.
            start = None
            # A fight already going on counts as the peak: nobody is sent then.
            none = {int(m['t']) + k for m in run.get('mobs', []) if m['plan'] == 'mob' and not m['size'] for k in (-1, 0, 1, 2)}
            for t, r in enumerate(log + [{'phase': None}]):
                if r.get('phase') == 'peak' and start is None:
                    start = t
                elif r.get('phase') != 'peak' and start is not None:
                    if start not in none:
                        d.rectangle((at(start), high - 6, at(t), base), fill=BAND)
                    start = None
            d.line((x0, base, x1, base), fill='#bdbdbd', width=2)
            pts = [(at(t), up(sum(q['heat'] for q in log[max(0, t - 2):t + 3]) / len(log[max(0, t - 2):t + 3]))) for t in range(0, len(log), 2)]
            d.polygon([(pts[0][0], base)] + pts + [(pts[-1][0], base)], fill=WASH)
            d.line(pts, fill=BLUE, width=4, joint='curve')
            last = -999
            for m in run.get('mobs', []):
                if log and any(q.get('phase') for q in log) and m['t'] < seconds:
                    text, x = NAMES.get(m['plan'], ''), at(m['t']) + 4
                    if m['plan'] == 'mob' and not m['size']:
                        text = ''
                    x = min(x, x1 - d.textlength(text, font=font(21)))
                    if text and x > last + 12:
                        d.text((x, high - 36), text, font=font(21), fill=INK)
                        last = x + d.textlength(text, font=font(21))
            y += row
        for m in range(0, seconds // 60 + 1, 5):
            text = f'{m} min'
            d.text((min(at(m * 60), x1 - d.textlength(text, font=font(22))), y - 28), text, font=font(22), fill=SOFT)
    d.rectangle((40, height - 52, 74, height - 26), fill=BAND)
    d.text((86, height - 54), 'A crowd or a creature has been sent for them', font=font(24), fill=INK)
    im.save(out, quality=92)

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2:])
