#!/usr/bin/env python3
"""Makes the small copy of each big MRI, public/mri/<scan>/preview.webp, which the site shows while the sharp one loads.

Every side of the scan longer than LONG voxels is averaged down by FACTOR, and all slices go on one sheet.
Each scan's meta files say how to read it ("preview"). Scans under SMALL bytes load fast enough without one.

Usage: python3 scripts/make_mri_previews.py     (needs numpy and Pillow; run again after changing a scan)
"""
import glob
import json
import math
import os
import re

import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'mri')
LONG, SMALL, QUALITY = 100, 800_000, 60
FACTOR = 2
# The biggest scans are averaged further, so that their small copy stays small too
FACTOR_BIG, BIG = 3, 30_000_000


def read_scan(folder, meta):
    nx, ny, nz = meta['size']
    out = np.zeros((nz, ny, nx), np.uint8)
    per = meta['cols'] * meta['rows']
    for sheet in range(meta['sheets']):
        image = np.asarray(Image.open(f'{folder}/mri-{sheet}.webp').convert('RGB'))[:, :, 0]
        for i in range(min(per, nz - sheet * per)):
            top, left = i // meta['cols'] * ny, i % meta['cols'] * nx
            out[sheet * per + i] = image[top:top + ny, left:left + nx]
    return out


def main():
    for folder in sorted(glob.glob(f'{ROOT}/*/')):
        folder = folder.rstrip('/')
        metas = glob.glob(f'{folder}/meta-*.json')
        target = f'{folder}/preview.webp'
        meta = json.load(open(metas[0]))
        big = sum(os.path.getsize(f) for f in glob.glob(f'{folder}/mri-*.webp'))
        entry = ''
        if big >= SMALL:
            most = FACTOR_BIG if math.prod(meta['size']) > BIG else FACTOR
            factor = [most if n > LONG else 1 for n in meta['size']]
            fx, fy, fz = factor
            scan = read_scan(folder, meta)
            nz, ny, nx = scan.shape
            pad = [(0, -n % f) for n, f in ((nz, fz), (ny, fy), (nx, fx))]
            scan = np.pad(scan, pad, mode='edge').astype(np.float32)
            z, y, x = (n // f for n, f in zip(scan.shape, (fz, fy, fx)))
            small = scan.reshape(z, fz, y, fy, x, fx).mean((1, 3, 5)).round().astype(np.uint8)
            cols = max(1, round(math.sqrt(z * y / x)))
            rows = math.ceil(z / cols)
            sheet = np.zeros((rows * y, cols * x), np.uint8)
            for i in range(z):
                top, left = i // cols * y, i % cols * x
                sheet[top:top + y, left:left + x] = small[i]
            Image.fromarray(sheet).convert('RGB').save(target, quality=QUALITY, method=6)
            entry = f'"preview":{{"factor":{json.dumps(factor, separators=(",", ":"))},"cols":{cols},"rows":{rows}}},'
            print(f'{os.path.basename(folder):30} {factor} {sheet.shape} {os.path.getsize(target) / 1e6:.2f} of {big / 1e6:.2f} MB')
        elif os.path.exists(target):
            os.remove(target)
        for path in metas:
            text = re.sub(r'"preview":\{.*?\},', '', open(path).read(), count=1)
            text, found = re.subn(r'"labels":', entry + '"labels":', text, count=1)
            assert found, path
            open(path, 'w').write(text)
            json.loads(text)


if __name__ == '__main__':
    main()
