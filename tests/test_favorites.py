import json

from custom_components.kayato.favorites import MOST, Favorites, kind_of


def row(uri, name, artist=""):
    return {"uri": uri, "name": name, "artist": artist, "year": None, "image": None}


def names(f, kind=None):
    return [r["name"] for r in f.listed(kind)]


def test_kinds():
    assert [kind_of(u) for u in ("library://album/3", "spotify--x1://track/ab", "library://playlist/9", "library://artist/2", "odd")] == ["album", "track", "playlist", "album", "album"]


def test_kinds_apart_by_hand_and_by_the_alphabet():
    f = Favorites()
    for uri, name in (("l://album/1", "Zebra"), ("l://playlist/9", "Mix"), ("l://album/2", "Äther"), ("l://track/5", "Song"), ("l://album/3", "beta")):
        assert f.add(row(uri, name))
    assert f.add(row("l://album/1", "again")) and names(f, "album") == ["Zebra", "Äther", "beta"]
    f.move("l://album/2", -1)
    assert names(f, "album") == ["Äther", "Zebra", "beta"] and names(f, "playlist") == ["Mix"]
    f.move("l://album/2", -1)
    f.move("l://album/3", 1)
    f.move("l://album/77", 1)
    assert names(f) == ["Äther", "Mix", "Zebra", "Song", "beta"]
    f.by = "up"
    f.move("l://album/3", -1)
    assert names(f, "album") == ["Äther", "beta", "Zebra"]
    f.by = "down"
    assert names(f, "album") == ["Zebra", "beta", "Äther"]
    f.drop("l://album/1")
    assert "l://album/1" not in f and "l://album/3" in f
    again = Favorites()
    again.restore(json.loads(json.dumps(f.saved())))
    assert names(again) == names(f) and again.by == "down" and "l://album/3" in again and "l://album/1" not in again


def test_there_is_an_end():
    f = Favorites()
    assert all(f.add(row(f"l://track/{i}", str(i))) for i in range(MOST)) and not f.add(row("l://track/x", "x")) and "l://track/x" not in f
