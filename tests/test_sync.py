"""Several apps and one Home Assistant."""

import asyncio
import json
from types import SimpleNamespace as Some

import pytest

from custom_components.kayato.collection import Collection
from custom_components.kayato.favorites import Favorites
from custom_components.kayato.hub import Hub
from custom_components.kayato.shelf import Shelf, Sleeve
from custom_components.kayato.sync import GONE, PAGE, PLAYED, Ids, Ledger, cover_of, own_of

A, B, C = ("A" * 22, "B" * 22, "C" * 22)
COVER = "https://i.scdn.co/image/ab67616d"
UUID = "12345678-1234-1234-1234-123456789abc"


def heart(spotify=A, at=1, **more):
    return {"t": "favorite", "kind": "album", "spotify": spotify, "at": at, "name": f"Album {spotify[:1]}", "artist": "Artist", "year": 1979, "cover": COVER, **more}


def choice(spotify=A, at=1, **more):
    return {"t": "choice", "kind": "album", "spotify": spotify, "at": at, **more}


class Music:
    """Knows library://album/1 as A, and 2 as nothing at Spotify."""

    def __init__(self, ids):
        self.ids, self.spotify, self.up, self.asked = ids, True, True, []
        self.found = []

    def there(self):
        return self.up

    def has_spotify(self):
        return self.spotify

    async def about(self, uri):
        self.asked.append(uri)
        if not self.up:
            raise OSError
        if uri == "library://album/1":
            self.ids.note(uri, A)
        if uri.startswith("library://album/5"):
            self.ids.note_own(uri, own_of("Björk", "Größe"))

    async def search(self, words, limit, kind="album"):
        self.asked.append(words)
        for a in self.found:
            if a["uri"].startswith("library://album/5"):
                self.ids.note_own(a["uri"], own_of(a["artist"], a["name"]))
        return self.found


class House:
    """What the hub sees of the integration."""

    def __init__(self):
        self.ids = Ids()
        self.music = Music(self.ids)
        self.pictures = Some(path=lambda u, form="": u and f"/p/{u}")
        self.favorites = Favorites(self.ids.key, lambda: self.ids.count)
        self.shelf = Shelf(self.music, None, self.pictures, lambda _: self.shelved(), lambda: False)
        self.collection = Collection(None, None, lambda: self.hub.see())
        self.hub = Hub(self, self.ids)
        self.shelf.born = self.hub.born
        self.saves = 0
        self.hub.start(None, set())
        self.hub.ledger = Ledger(self.ids)

    def keep(self):
        self.saves += 1

    def shelved(self):
        self.hub.see()

    def favored(self):
        self.hub.see()

    def love(self, uri, name="Here"):
        self.favorites.add({"uri": uri, "name": name, "artist": "Artist", "year": None, "image": "http://ma:8095/imageproxy"})

    def ask(self, *changes, since=0, store=None):
        out = asyncio.run(self.hub.sync(self.hub.ledger.store if store is None else store, since, list(changes)))
        json.dumps(out)
        return out


def of(out, t):
    return [r for r in out["rows"] if r["t"] == t]


@pytest.fixture
def house():
    return House()


def test_first_contact_loses_nothing(house):
    house.love("library://album/1")
    house.love("library://album/2", "Only here")
    house.shelf.restore({"sleeves": [Sleeve("library://album/1", "Here", "Artist", played=True, dye="Red").as_dict(), Sleeve("library://album/2", "Only here", "Artist", played=True).as_dict()]})
    house.hub.see()
    first = house.ask(store="")
    assert sorted((r["pos"], r["spotify"], r["uri"], r["at"], r["gone"]) for r in of(first, "favorite")) == [(1, A, "library://album/1", 1, False), (2, "", "library://album/2", 1, False)]
    assert sorted((r["name"], r["at"]) for r in of(first, "played")) == [("Here", 1), ("Only here", 2)]
    assert of(first, "choice")[0]["dye"] == "Red" and not any(r["gone"] for r in first["rows"])
    # the address of Music Assistant leads into the house: only the way through Home Assistant is told
    assert all(r["cover"] == "" and r["image"] for r in of(first, "favorite"))
    # the other app has other ones, and another colour for the same album
    out = house.ask(heart(B), heart(A, name="There"), choice(A, dye="Blue"), choice(B, dye="Green"), since=first["rev"])
    assert [r["name"] for r in house.favorites.listed()] == ["Here", "Only here", "Album B"]
    assert house.shelf.sleeves["library://album/1"].dye == "Red"
    got = {(r["t"], r["spotify"]): r for r in out["rows"]}
    assert got["choice", A]["dye"] == "Red" and got["choice", B]["dye"] == "Green" and got["favorite", A]["name"] == "Here" and got["favorite", B]["pos"] == 3
    assert house.ask(since=out["rev"])["rows"] == []


def test_the_newer_one_wins_and_what_is_gone_stays_gone(house):
    house.hub.see()
    out = house.ask(heart(at=1000))
    assert "spotify://album/" + A in house.favorites and out["rows"][-1]["uri"] == "spotify://album/" + A
    house.favorites.drop("spotify://album/" + A)
    house.favored()
    (gone,) = of(house.ask(since=out["rev"]), "favorite")
    assert gone["gone"] and gone["at"] > 10**12
    late = house.ask(heart(at=2000))
    assert of(late, "favorite")[0]["gone"] and "spotify://album/" + A not in house.favorites
    # the same in the other direction; the future counts as now
    now = gone["at"] + 1
    while house.hub._now() < now:
        pass
    house.ask(heart(at=now + 10**9))
    assert "spotify://album/" + A in house.favorites and of(house.ask(), "favorite")[0]["at"] <= gone["at"] + 60_000
    at = of(house.ask(), "favorite")[0]["at"]
    while house.hub._now() <= at:
        pass
    house.ask({"t": "favorite", "kind": "album", "spotify": A, "at": at + 1, "gone": True})
    assert not house.favorites.rows


def test_two_addresses_are_one_album(house):
    house.love("library://album/1")
    house.hub.see()
    house.ask()
    assert f"spotify--x1://album/{A}" in house.favorites and f"spotify://album/{A}" in house.favorites and f"spotify://track/{A}" not in house.favorites
    house.shelf.lay("library://album/1", "N", "A", None, None, 5)
    house.shelf.lay(f"spotify://album/{A}", "N", "A", None, None, 6)
    house.ask(choice(at=7, dye="Red"))
    assert {s.dye for s in house.shelf.sleeves.values()} == {"Red"}
    house.shelf.sleeves["library://album/1"].dye = ""
    house.shelved()
    assert {s.dye for s in house.shelf.sleeves.values()} == {""} and of(house.ask(), "choice")[0]["gone"]
    rev = house.hub.ledger.rev
    house.hub.see()
    assert house.hub.ledger.rev == rev


def test_choices(house):
    house.hub.see()
    house.shelf.lay(f"spotify://album/{A}", "N", "A", None, None, 5)
    s = house.shelf.sleeves[f"spotify://album/{A}"]
    label = f"https://coverartarchive.org/release/{UUID}/123-1200.jpg"
    house.ask(choice(at=10, pick="77", front=True, prints={"0": "77/2", "1": label}, wholes={"0": True}))
    assert (s.pick, s.front, s.prints, s.wholes) == ("77", True, {"0": "77/2", "1": label}, {"0": True})
    # an app that knows only the colour leaves the rest as it is
    house.ask(choice(at=11, dye="Translucent Red With White Splatter"))
    assert s.pick == "77" and s.prints and s.dye.startswith("Translucent")
    # another pressing has other labels
    house.ask(choice(at=12, pick="88"))
    assert (s.pick, s.front, s.prints, s.wholes) == ("88", False, {}, {}) and s.dye
    house.ask(choice(at=13, gone=True))
    assert s.pick == s.dye == ""
    # for an album that is not here yet it waits
    house.ask(choice(B, at=14, pick="own"))
    house.shelf.lay(f"spotify://album/{B}", "N", "A", None, None, 15)
    assert house.shelf.sleeves[f"spotify://album/{B}"].pick == "own"


def test_bad_rows_do_not_stop_the_others(house):
    house.hub.see()
    bad = [
        "x", {"t": "what", "at": 1}, heart("short"), heart(""), heart(at="1"), heart(at=True), heart(kind="artist"), heart(uri="http://ma/album/1"), heart(uri="library://track/1"), heart(pos="1"), heart(name=""),
        choice(pick="../x"), choice(prints={"0": "https://evil.example/x.jpg"}), choice(prints={"64": "cover"}), choice(prints={"0": ""}), choice(wholes={"0": 1}), choice(dye="<b>"), choice(dye="x" * 200),
        {"t": "order", "at": 1, "by": "x"}, {"t": "match", "release": "a", "kind": "album", "spotify": A, "at": 1}, {"t": "match", "release": "1", "kind": "album", "at": 1},
    ]
    out = house.ask(*bad, heart(B, at=5, new_field=1))
    assert [r["i"] for r in out["refused"]] == list(range(len(bad))) and len(house.favorites.rows) == 1
    assert "new_field" not in of(out, "favorite")[0]


def test_covers_come_only_from_where_they_may():
    assert cover_of(COVER) and cover_of(f"https://coverartarchive.org/release/{UUID}/1-500.jpg") and cover_of("https://image-cdn-ak.spotifycdn.com/image/ab")
    for u in (None, "", "http://i.scdn.co/image/a", "https://i.scdn.co.evil.example/a", "https://i.scdn.co@evil.example/a", "http://192.168.1.1/a", "https://i.discogs.com/a.jpg", "https://evil.example/.spotifycdn.com/a"):
        assert cover_of(u) == ""


def test_order_and_places(house):
    house.hub.see()
    house.ask(heart(A, 1), heart(B, 2), heart(C, 3))
    rev = house.hub.ledger.rev
    house.favorites.move(f"spotify://album/{C}", -1)
    house.favored()
    assert {(r["spotify"], r["pos"]) for r in of(house.ask(since=rev), "favorite")} == {(C, 2), (B, 3)}
    now = house.hub._now()
    house.ask({"t": "favorite", "kind": "album", "spotify": C, "at": now, "pos": 0.5}, {"t": "order", "by": "up", "at": now})
    assert [r["name"][-1] for r in house.favorites.rows] in (list("CAB"), list("ACB")) and house.favorites.by == "up"


def test_played_elsewhere(house):
    house.hub.see()
    house.ask({**heart(A, 20), "t": "played"}, {**heart(B, 10), "t": "played"})
    assert [s.name for s in house.shelf.row()] == ["Album A", "Album B"] and house.shelf.row()[0].image == COVER
    out = house.ask({**heart(B, 30), "t": "played"})
    house.ask({**heart(C, 40, secs=200), "t": "played", "kind": "track"})
    assert [(s.name, s.secs, s.size) for s in house.shelf.row()] == [("Album C", 200, 17), ("Album B", 0, 30), ("Album A", 0, 30)] and of(out, "played")[-1]["at"] == 30


def test_matches(house):
    house.hub.see()
    house.collection.set("7", "", hand=False)
    house.ask({"t": "match", "release": "7", "kind": "album", "spotify": A, "at": 5})
    assert house.collection.match("7") == f"spotify://album/{A}"
    house.collection.set("7", "")
    assert of(house.ask(), "match")[0]["gone"]


def test_without_spotify_in_music_assistant(house):
    house.music.spotify = False
    house.music.found = [{"uri": "library://album/9", "name": "Album A", "artist": "Artist", "year": 1979}]
    house.hub.see()

    async def go():
        out = await house.hub.sync("", 0, [heart(A, 5), heart(B, 6)])
        assert not house.favorites.rows and [r["uri"] for r in of(out, "favorite")] == ["", ""]
        await house.hub._job
        return await house.hub.sync(out["store"], out["rev"], [])
    out = asyncio.run(go())
    assert [r["uri"] for r in house.favorites.rows] == ["library://album/9"] and [r["spotify"] for r in of(out, "favorite")] == [A]
    # what is nowhere here stays for the other apps
    assert not any(r["gone"] for r in of(house.ask(), "favorite")) and len(of(house.ask(), "favorite")) == 2


def test_a_number_that_is_found_later(house):
    house.music.up = False
    house.love("library://album/1")
    house.hub.see()
    assert of(house.ask(), "favorite")[0]["spotify"] == ""
    house.music.up = True
    rows = of(house.ask(), "favorite")
    assert {(r["spotify"], r["gone"], r["at"] == 1) for r in rows} == {("", True, False), (A, False, True)}
    assert len(house.favorites.rows) == 1
    # or an app has found it
    house.love("library://album/2")
    house.favored()
    house.ask(heart(B, house.hub._now(), uri="library://album/2"))
    assert f"spotify://album/{B}" in house.favorites and len(house.favorites.rows) == 2


def test_a_lost_file_takes_nothing_from_the_others(house):
    house.love("library://album/1")
    house.favored()
    house.shelf.lay("library://album/1", "N", "A", None, None, 5)
    house.ask(choice(at=house.hub._now(), dye="Red"))
    kept = json.loads(json.dumps(house.hub.ledger.saved()))
    new = House()
    new.hub.start(kept, {"favorite"})
    assert [r["name"] for r in new.favorites.rows] == ["Here"] and not any(r["gone"] for r in of(new.ask(), "favorite"))
    # where the file is there and empty a hand was it
    new = House()
    new.hub.start(kept, set())
    assert of(new.ask(), "favorite")[0]["gone"]


def test_the_name_of_files():
    assert own_of("The Testers", "Don’t Stop! (2. Mix)") == own_of("the testers", "Don't stop 2 mix") == "thetesters|dontstop2mix"
    assert own_of("BJÖRK", "Gro\u0308ße") == "björk|größe" and own_of("", "X") == "|x" and own_of("A", " - ") == ""


def test_files_have_a_name_that_all_know(house):
    own = "björk|größe"
    mine = {"t": "favorite", "kind": "album", "own": own, "name": "Größe", "artist": "Björk"}
    house.hub.see()
    # another app has files that are not in Music Assistant: they stay for the others
    out = house.ask({**mine, "at": 5})
    assert not house.favorites.rows and of(out, "favorite")[0]["own"] == own and not out["refused"]
    # now they are there too
    house.music.found = [{"uri": "library://album/50", "name": "Größe", "artist": "Björk", "year": None}]
    house.hub._none.clear()

    async def go():
        await house.hub.sync("", 0, [])
        await house.hub._job
    asyncio.run(go())
    assert [r["uri"] for r in house.favorites.rows] == ["library://album/50"]
    house.favorites.drop("library://album/50")
    house.favored()
    (gone,) = of(house.ask(), "favorite")
    assert gone["gone"] and gone["own"] == own
    # one app knows that it is at Spotify as well
    now = gone["at"] + 1
    while house.hub._now() <= now:
        pass
    house.ask({**mine, "at": now, "spotify": C})
    house.ask(choice("", now, own=own, dye="Red"))
    rows = {(r["t"], r["spotify"], r["own"]): r["gone"] for r in house.ask()["rows"] if r["t"] != "order"}
    assert rows["choice", C, own] is False and rows["favorite", C, own] is False
    bad = house.ask({**mine, "at": now, "own": "Björk|Größe"}, {**mine, "at": now, "own": "x"}, {**mine, "at": now, "own": "", "uri": "file://album/1"})
    assert [r["i"] for r in bad["refused"]] == [0, 1, 2]


def test_files_that_had_only_an_address(house):
    house.music.up = False
    house.love("library://album/51")
    house.hub.see()
    first = house.ask()
    house.music.up = True
    rows = of(house.ask(since=first["rev"]), "favorite")
    assert sorted((r["own"], r["gone"], r["at"] == 1) for r in rows) == [("", True, False), ("björk|größe", False, True)]
    kept = json.loads(json.dumps(house.hub.ledger.saved()))
    for r in kept["rows"]:
        if r["gone"]:
            r.pop("own", None)
    again = Ledger(Ids())
    again.restore(kept)
    assert again.ids.key("library://album/51") == "album:björk|größe"


def test_pages_and_a_new_beginning(house):
    house.hub.see()
    ids = [f"{i:022d}" for i in range(PAGE + 20)]
    house.ask(*[heart(i, 5) for i in ids[:PAGE]])
    house.ask(*[heart(i, 5) for i in ids[PAGE:]])
    one = house.ask(store="another", since=10**6)
    two = house.ask(since=one["rev"])
    assert one["more"] and len(one["rows"]) == PAGE and not two["more"] and len(one["rows"]) + len(two["rows"]) == PAGE + 21


def test_kept_and_not_endless():
    ids = Ids()
    a = Ledger(ids)
    a.see([{"t": "played", "kind": "album", "spotify": f"{i:022d}", "own": "", "uri": "", "at": i + 1, "name": "x", "artist": "", "year": None, "cover": "", "secs": 0} for i in range(PLAYED + 9)], 99999)
    assert len(a.rows) == PLAYED and min(r["at"] for r in a.rows.values()) == 10
    for i in range(GONE + 5):
        a.take({"t": "favorite", "kind": "album", "spotify": f"{i:022d}", "at": 5, "gone": True}, 99999)
    a.see([], 99999)
    assert len(a.rows) == GONE
    b = Ledger(Ids())
    b.restore(json.loads(json.dumps(a.saved())))
    assert b.rows == a.rows and (b.store, b.rev, b.began) == (a.store, a.rev, True)
