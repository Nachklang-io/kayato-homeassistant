"""The words of the catalogues, as in KAYATO."""

import io

import pytest
from PIL import Image

from custom_components.kayato import look, vinyl


def told(text, strict=False):
    d = vinyl.read(text, strict)
    if not d:
        return "-"
    return " ".join([d.look + (f" on {d.base} {d.under}" if d.base > 1 else ""), *(",".join(str(int(x + 0.001)) for x in i.c) + ("" if i.thick >= 0.99 else "*" if i.thick < 0.3 else "~") for i in d.inks)])


@pytest.mark.parametrize(("text", "want"), [
    ("", "-"), ("180 Gram, Gatefold", "-"), ("Black", "-"), ("Red Labels", "-"), ("White Label", "-"), ("Gold stamped sleeve", "-"), ("Blue Note", "-"),
    ("Red", "plain 198,22,28"), ("Red, 180 Gram", "plain 198,22,28"), ("Red Translucent", "plain 198,22,28~"), ("Translucent Red", "plain 198,22,28~"), ("Blue [Translucent Blue]", "plain 28,84,190~"),
    ("Clear", "plain 226,232,234*"), ("Coke Bottle Clear", "plain 128,176,160~"), ("Clear Red", "plain 198,22,28~"), ("Smoke", "plain 70,72,76~"),
    ("Clear With Red Splatter", "splatter 226,232,234* 198,22,28"), ("Clear Red Splatter", "splatter 226,232,234* 198,22,28"), ("Red Splatter On White", "splatter 238,238,234 198,22,28"),
    ("Orange/Black Splatter", "splatter 240,112,20 12,12,13"), ("Red Translucent With White Splatter", "splatter 198,22,28~ 238,238,234"), ("Splatter", "-"),
    ("Oxblood And Orange Swirl w/ Mustard Splatter", "splatter on 2 marble 112,18,34 240,112,20 190,128,26"), ("White Splatter On Red / Black Marbled", "splatter on 2 marble 198,22,28 12,12,13 238,238,234"),
    ("Red / Blue With White Splatter", "splatter on 2 marble 198,22,28 28,84,190 238,238,234"), ("Red In Clear With Black Splatter", "splatter on 2 rings 226,232,234* 198,22,28 12,12,13"),
    ("Red Translucent With Orange & Black Splatter", "splatter 198,22,28~ 240,112,20 12,12,13"),
    ("Pink Marbled", "marble 244,132,176 161,100,127"), ("Red / Black", "marble 198,22,28 12,12,13"), ("Half Red/Half White", "halves 198,22,28 238,238,234"),
    ("Red In Clear", "rings 226,232,234* 198,22,28"), ("Black / White Starburst", "rays 12,12,13 238,238,234"), ("Picture Disc", "picture"), ("Light Blue", "plain 130,160,219"),
])
def test_words(text, want):
    assert told(text) == want


def test_about_a_whole_release():
    assert told("red cover", True) == "-" and told("blue", True) == "-"
    assert told("translucent red vinyl", True) == "plain 198,22,28~"


def test_two_records_of_two_colours():
    assert vinyl.share("Red / Blue", 2) == ["Red", "Blue"]
    assert vinyl.share("Red / Blue Marbled", 2) == ["Red / Blue Marbled"] * 2
    assert vinyl.share("White", 2) == ["White", "White"] and vinyl.share("180 Gram", 2) == []


def test_what_the_card_puts_together_is_understood():
    for pattern in vinyl.LOOKS[1:]:
        for a in vinyl.COLOURS:
            for b in vinyl.COLOURS:
                for through in (False, True):
                    if a != b:
                        d = vinyl.read(vinyl.say(pattern, a, b, through))
                        assert d and d.look == pattern and len(d.inks) == 2 and d.inks[1].thick == (vinyl.BARE.thick if b == "Clear" else 1.0)
    assert vinyl.read(vinyl.say("plain", "Black", "", False)) is None and vinyl.read(vinyl.say("plain", "Blue", "", True))


def test_backdrop():
    def made(form, size):
        out = io.BytesIO()
        Image.new("RGB", size).save(out, form)
        return out.getvalue()

    assert look.is_backdrop(made("JPEG", (2048, 900)))
    assert not look.is_backdrop(made("PNG", (100, 100)))
    assert not look.is_backdrop(made("JPEG", (3000, 100)))
    assert not look.is_backdrop(made("JPEG", (200, 200))[:400])
