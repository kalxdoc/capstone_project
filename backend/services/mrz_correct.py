"""Repair OCR mistakes in the two code lines, using what we know about their layout.

Only swaps that the layout makes certain are done. We never try to make a failed
check digit pass by guessing: a check digit matches by chance 1 time in 10, so a
guess could hide a real edit. Wrong dates and numbers stay flagged.
"""
import re

from schemas import Correction
from services.mrz_layout import (
    FILLER_LOOKALIKES, FILLER_RUN, FREE_START, LAYOUT_1, LAYOUT_2, LINE_LEN,
    TO_DIGIT, TO_LETTER, TRAILING_RUN, fits,
)

LAYOUTS = {1: LAYOUT_1, 2: LAYOUT_2}


def _clean(line: str) -> str:
    return line.strip().upper().replace(' ', '')


def _fit_count(line: str, layout: str) -> int:
    return sum(fits(c, k) for c, k in zip(line, layout))


def pick_pair(candidates: list[str]) -> tuple[str, str] | None:
    """Choose the two neighbouring lines that look most like a visa code."""
    lines = [_clean(c) for c in candidates]
    best, best_score = None, None
    for a, b in zip(lines, lines[1:]):
        score = _fit_count(a, LAYOUT_1) + _fit_count(b, LAYOUT_2)
        score -= abs(len(a) - LINE_LEN) + abs(len(b) - LINE_LEN)
        if best_score is None or score >= best_score:
            best, best_score = (a, b), score
    return best


def _boxed(chars: list[str], i: int) -> bool:
    left = chars[i - 1] == '<'
    right = i == len(chars) - 1 or chars[i + 1] == '<'
    return left and right


def _fix_filler(line: str, n: int) -> tuple[str, list[Correction]]:
    """Turn lone look-alike characters inside the < filler back into <."""
    start = FREE_START[n]
    run = re.search('<{%d,}' % FILLER_RUN, line[start:])
    if not run:
        return line, []
    chars, fixes = list(line), []
    for i in range(start + run.end(), len(chars)):
        if chars[i] in FILLER_LOOKALIKES and _boxed(chars, i):
            fixes.append(Correction(line=n, position=i + 1, kind='filler', before=chars[i], after='<'))
            chars[i] = '<'
    return ''.join(chars), fixes


def _fix_length(line: str, n: int) -> tuple[str, list[Correction]]:
    """OCR often drops or adds a < in the long filler at the end of the line."""
    diff = LINE_LEN - len(line)
    run = re.search('<{%d,}$' % TRAILING_RUN, line)
    if diff == 0 or not run:
        return line, []
    run_len = len(run.group())
    if diff < 0 and run_len + diff < 1:
        return line, []
    fixed = line + '<' * diff if diff > 0 else line[:diff]
    return fixed, [Correction(line=n, kind='length', before=str(len(line)), after=str(len(fixed)))]


def _fix_classes(line: str, n: int) -> tuple[str, list[Correction]]:
    """Letter in a digit-only place, or digit in a letter-only place."""
    chars, fixes = list(line), []
    for i, (ch, cls) in enumerate(zip(chars, LAYOUTS[n])):
        if fits(ch, cls):
            continue
        table = TO_DIGIT if cls == 'D' else TO_LETTER if cls in 'AF' else {}
        new = table.get(ch)
        if new and fits(new, cls):
            fixes.append(Correction(line=n, position=i + 1, kind='class', before=ch, after=new))
            chars[i] = new
    return ''.join(chars), fixes


def _correct_line(line: str, n: int) -> tuple[str, list[Correction]]:
    line = _clean(line)
    fixes: list[Correction] = []
    for step in (_fix_filler, _fix_length, _fix_classes):
        line, new = step(line, n)
        fixes += new
    return line, fixes


def correct_mrz(line1: str, line2: str) -> tuple[str, str, list[Correction]]:
    """Return both lines repaired, plus a record of every change made."""
    l1, fixes1 = _correct_line(line1, 1)
    l2, fixes2 = _correct_line(line2, 2)
    return l1, l2, fixes1 + fixes2
