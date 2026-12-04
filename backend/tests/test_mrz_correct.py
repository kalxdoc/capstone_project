from services.mrz import validate_visa_mrz
from services.mrz_correct import correct_mrz, pick_pair
from services.visa_pipeline import analyze_lines
from tests.test_mrz import L1, codes, make_line2

L2 = make_line2()


def fix(l1, l2):
    a, b, notes = correct_mrz(l1, l2)
    return a, b, [(n.line, n.position, n.kind, n.before, n.after) for n in notes]


def test_clean_lines_are_not_touched():
    assert fix(L1, L2) == (L1, L2, [])


def test_letter_in_date_becomes_digit_and_check_digit_then_passes():
    bad = L2[:13] + '74O812' + L2[19:]
    l1, l2, notes = fix(L1, bad)
    assert l2 == L2
    assert notes == [(2, 16, 'class', 'O', '0')]
    assert codes(l1, l2) == []


def test_digit_in_name_becomes_letter():
    bad = L1.replace('ERIKSSON', 'ERIKSS0N')
    assert fix(bad, L2)[0] == L1


def test_lone_lookalikes_in_filler_become_filler():
    bad = L1[:25] + '<<<<K<6<<6' + '<' * 9
    assert len(bad) == 44
    l1, _, notes = fix(bad, L2)
    assert l1 == L1
    assert [n[2] for n in notes] == ['filler'] * 3


def test_real_name_letters_are_not_mistaken_for_filler():
    # K and C inside the real name stay, because no < run comes before them
    l1 = ('V<UTO' + 'ERIKSSON<<ANNA<MARIA').ljust(44, '<')
    assert fix(l1, L2)[0] == l1


def test_dropped_filler_character_is_restored():
    short = L1[:-2]
    l1, _, notes = fix(short, L2)
    assert l1 == L1 and notes[0][2] == 'length'


def test_extra_filler_character_is_removed():
    assert fix(L1 + '<<', L2)[0] == L1


def test_missing_digit_is_not_invented():
    broken = L2[:14] + L2[15:]
    _, l2, _ = fix(L1, broken)
    assert len(l2) == 44
    assert codes(L1, l2) != []


def test_edited_date_stays_flagged():
    edited = L2[:13] + '740813' + L2[19:]
    l1, l2, notes = fix(L1, edited)
    assert (l1, l2, notes) == (L1, edited, [])
    assert 'CHECK_DIGIT_DOB' in codes(l1, l2)


def test_edited_visa_number_stays_flagged():
    edited = 'B' + L2[1:]
    _, l2, notes = fix(L1, edited)
    assert l2 == edited and notes == []
    assert 'CHECK_DIGIT_VISA_NO' in codes(L1, l2)


def test_typed_lines_are_never_corrected():
    bad = L2[:13] + '74O812' + L2[19:]
    r = analyze_lines(L1, bad)
    assert r.extracted.corrections == []
    assert any(f.code == 'LETTER_IN_DATE' for f in r.flags)


def test_pick_pair_ignores_noise_lines():
    noise = 'SOME HEADER TEXT 12345 WITH MANY CHARACTERS HERE'
    assert pick_pair([noise, L1, L2]) == (L1, L2)
    assert pick_pair([L1, L2, noise]) == (L1, L2)


def test_pick_pair_needs_two_lines():
    assert pick_pair([L1]) is None
    assert pick_pair([]) is None
