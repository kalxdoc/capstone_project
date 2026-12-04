import os
import shutil

import cv2
import pytesseract

from services.mrz_correct import pick_pair

# Windows: prefer the official Program Files install even if an older shim is on PATH
if os.name == 'nt':
    _pf_tesseract = 'C:/Program Files/Tesseract-OCR/tesseract.exe'
    _pf_tessdata = 'C:/Program Files/Tesseract-OCR/tessdata'
    if os.path.exists(_pf_tesseract):
        pytesseract.pytesseract.tesseract_cmd = _pf_tesseract
    elif not shutil.which('tesseract'):
        _x86_tesseract = 'C:/Program Files (x86)/Tesseract-OCR/tesseract.exe'
        if os.path.exists(_x86_tesseract):
            pytesseract.pytesseract.tesseract_cmd = _x86_tesseract
    if os.path.exists(f'{_pf_tessdata}/eng.traineddata'):
        os.environ['TESSDATA_PREFIX'] = _pf_tessdata

_TESS_CFG = '--psm 6 -c tessedit_char_whitelist=ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<'


def _normalize_size(crop):
    h, w = crop.shape[:2]
    if w == 0 or h == 0:
        return crop
    if w < 1000:
        scale = 1200.0 / w
        return cv2.resize(crop, None, fx=scale, fy=scale, interpolation=cv2.INTER_CUBIC)
    if w > 2000:
        scale = 1600.0 / w
        return cv2.resize(crop, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)
    return crop


def _extract_lines(binary_img):
    try:
        text = pytesseract.image_to_string(binary_img, config=_TESS_CFG)
    except (pytesseract.TesseractError, OSError) as exc:
        print(f'WARNING: Tesseract failed ({exc}). Photo reading skipped.')
        return None
    cleaned = []
    for raw in text.splitlines():
        line = raw.replace(' ', '').strip()
        if len(line) >= 30:
            cleaned.append(line)
    return cleaned


def _preprocess_variants(crop):
    crop = _normalize_size(crop)
    gray = cv2.cvtColor(crop, cv2.COLOR_BGR2GRAY)
    blur = cv2.GaussianBlur(gray, (3, 3), 0)

    otsu = cv2.threshold(blur, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)[1]
    adaptive = cv2.adaptiveThreshold(
        blur, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY, 31, 12
    )
    return [otsu, adaptive]


def read_candidate_lines(img):
    h, _ = img.shape[:2]
    crops = [
        img[int(h * 0.72):, :],
        img[int(h * 0.55):, :],
        img,
    ]
    all_lines = []
    for crop in crops:
        for variant in _preprocess_variants(crop):
            lines = _extract_lines(variant)
            if lines is None:
                return None
            if pick_pair(lines):
                return lines
            all_lines.extend(lines)
    return all_lines


def read_mrz_lines(img):
    lines = read_candidate_lines(img)
    return pick_pair(lines) if lines else None
    