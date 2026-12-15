"""Screen every high-preset recording frame for blank or missing transitions.

This is a luma sanity check. It cannot certify smooth animation or visual parity.
Requires ffmpeg and numpy. Pass the directory containing video.webm and the PNGs.
"""
import argparse
import json
from pathlib import Path
import subprocess

import numpy as np


def frames(file):
    cmd = [
        'ffmpeg', '-nostdin', '-loglevel', 'error', '-i', str(file),
        '-vf', 'scale=160:90', '-pix_fmt', 'gray', '-f', 'rawvideo', '-'
    ]
    with subprocess.Popen(cmd, stdout=subprocess.PIPE) as decoder:
        while data := decoder.stdout.read(160 * 90):
            yield np.frombuffer(data, dtype=np.uint8).astype(np.float32)
        if decoder.wait():
            raise RuntimeError('Could not decode ' + str(file))


def inspect(directory):
    names = sorted(directory.glob('reference-*.png')) + sorted(directory.glob('s*-*.png'))
    if not names:
        raise FileNotFoundError('No captures in ' + str(directory))
    samples = np.stack([list(frames(file))[0] for file in names])
    timestamps = {}
    closest = np.full(len(samples), np.inf)
    blanks = []
    transitions = []
    previous = None
    count = 0
    for i, frame in enumerate(frames(directory / 'video.webm')):
        count += 1
        if frame.std() < 2 or frame.mean() < 2 or frame.mean() > 253:
            blanks.append(i)
        if previous is None or np.mean(np.abs(frame - previous)) > 4:
            transitions.append(i)
            errors = np.mean(np.abs(samples - frame), axis=1)
            for k in np.where(errors < closest)[0]:
                closest[k] = errors[k]
                timestamps[names[k].name] = {'frame': i, 'meanAbsoluteError': round(float(errors[k]), 2)}
            previous = frame
    if not count:
        raise ValueError('No frames decoded')
    report = dict(frames=count, captures=len(names), transitions=transitions, lowContrastFrames=blanks,
                  closestTransitions=timestamps)
    (directory / 'frame-review.json').write_text(json.dumps(report, indent=2))
    print(f'{count} frames, {len(blanks)} low contrast, {len(transitions)} transitions, {len(names)} captures')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('directory', type=Path)
    inspect(parser.parse_args().directory)
