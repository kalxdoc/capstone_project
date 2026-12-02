"""Measure the correction layer: character errors and check-digit passes, before and after.

  python eval_mrz_correction.py              synthetic stickers (truth known)
  python eval_mrz_correction.py photos_dir   real photos (no truth: counts check-digit passes)
"""
import glob
import sys

import cv2
import numpy as np
from rapidfuzz.distance import Levenshtein

from services.mrz import validate_visa_mrz
from services.mrz_correct import correct_mrz, pick_pair
from services.ocr import read_candidate_lines
from tests.test_mrz import L1, make_line2

L2 = make_line2()
W, H = 1065, 750


def sticker():
    img = np.full((H, W, 3), (178, 196, 188), np.uint8)
    cv2.putText(img, 'TEST SAMPLE - NOT A REAL VISA', (40, 90), cv2.FONT_HERSHEY_SIMPLEX, 1.3, (20, 20, 20), 2)
    cv2.putText(img, L1, (20, 615), cv2.FONT_HERSHEY_SIMPLEX, 0.95, (0, 0, 0), 2)
    cv2.putText(img, L2, (20, 690), cv2.FONT_HERSHEY_SIMPLEX, 0.95, (0, 0, 0), 2)
    return img


def degrade(img, seed, blur, noise, scale):
    rng = np.random.default_rng(seed)
    out = cv2.GaussianBlur(img, (0, 0), blur) if blur else img.copy()
    out = np.clip(out + rng.normal(0, noise, out.shape), 0, 255).astype(np.uint8)
    return cv2.resize(out, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)


def synthetic_cases():
    base = sticker()
    for seed in range(4):
        for blur in (0, 0.6, 1.0):
            for noise in (3, 8):
                for scale in (1.0, 0.85):
                    yield f'b{blur}-n{noise}-s{scale}-{seed}', degrade(base, seed, blur, noise, scale)


def errors(pair):
    return Levenshtein.distance(pair[0], L1) + Levenshtein.distance(pair[1], L2)


def fields_right(pair):
    return pair[1][:28] == L2[:28]


def passes(pair):
    return not validate_visa_mrz(*pair)


def old_pair(lines):
    clean = [t.strip().replace(' ', '') for t in lines]
    return (clean[-2], clean[-1]) if len(clean) >= 2 else None


def run_synthetic():
    rows = []
    for name, img in synthetic_cases():
        lines = read_candidate_lines(img)
        before = old_pair(lines) if lines else None
        picked = pick_pair(lines) if lines else None
        if before is None or picked is None:
            continue
        after = correct_mrz(*picked)[:2]
        rows.append((errors(before), errors(after), passes(before), passes(after), before == (L1, L2), after == (L1, L2),
                     fields_right(before), fields_right(after), passes(after) and not fields_right(after)))
    n = len(rows)
    print(f'{n} synthetic images (Hershey font, so only a guide for real OCR-B stickers)')
    print(f'  characters wrong per image : {sum(r[0] for r in rows) / n:5.1f} -> {sum(r[1] for r in rows) / n:5.1f}')
    print(f'  check digits all pass      : {sum(r[2] for r in rows):3d} -> {sum(r[3] for r in rows):3d}')
    print(f'  visa no, birth, expiry right: {sum(r[6] for r in rows):3d} -> {sum(r[7] for r in rows):3d}')
    print(f'  both lines exactly right   : {sum(r[4] for r in rows):3d} -> {sum(r[5] for r in rows):3d}')
    print(f'  passed but a field is wrong: {sum(r[8] for r in rows):3d}  (must stay 0)')


def run_photos(folder):
    files = sorted(glob.glob(folder + '/*.jpg') + glob.glob(folder + '/*.jpeg') + glob.glob(folder + '/*.png'))
    before_ok = after_ok = read = 0
    for f in files:
        lines = read_candidate_lines(cv2.imread(f))
        pair = old_pair(lines) if lines else None
        picked = pick_pair(lines) if lines else None
        if pair is None or picked is None:
            continue
        read += 1
        before_ok += passes(pair)
        after_ok += passes(correct_mrz(*picked)[:2])
    print(f'{len(files)} photos, {read} with two lines read')
    print(f'  check digits all pass: {before_ok} -> {after_ok}')


if __name__ == '__main__':
    run_photos(sys.argv[1]) if len(sys.argv) > 1 else run_synthetic()
