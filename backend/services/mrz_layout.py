"""Fixed facts about a two-line visa code (MRV-A, 44 characters per line).

Class codes: V fixed letter V, A letter, D digit, N letter/digit/filler,
F letter or filler (<), S sex (M, F or <).
"""

LINE_LEN = 44

LAYOUT_1 = 'V' + 'F' + 'AAA' + 'F' * 39
LAYOUT_2 = 'N' * 9 + 'D' + 'AAA' + 'D' * 6 + 'D' + 'S' + 'D' * 6 + 'D' + 'N' * 16

# Where the free part of each line starts: the name, and the optional data.
FREE_START = {1: 5, 2: 28}

# OCR mixes up shapes that look alike. These are the only swaps we ever make,
# and only where the position's class makes the read character impossible.
TO_DIGIT = {'O': '0', 'Q': '0', 'D': '0', 'I': '1', 'L': '1', 'Z': '2', 'S': '5', 'G': '6', 'B': '8'}
TO_LETTER = {'0': 'O', '1': 'I', '2': 'Z', '5': 'S', '6': 'G', '8': 'B'}

# Characters OCR often reads in place of a lone < inside the filler.
FILLER_LOOKALIKES = frozenset('KCLRX64')
FILLER_RUN = 4  # a run of this many < marks where the filler starts
TRAILING_RUN = 3  # shortest run we dare to lengthen or shorten


def fits(ch: str, cls: str) -> bool:
    if cls == 'V':
        return ch == 'V'
    if cls == 'A':
        return 'A' <= ch <= 'Z'
    if cls == 'D':
        return ch.isdigit()
    if cls == 'F':
        return 'A' <= ch <= 'Z' or ch == '<'
    if cls == 'S':
        return ch in 'MF<'
    return ch.isdigit() or 'A' <= ch <= 'Z' or ch == '<'
