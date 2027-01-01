"""The user's records at Discogs, with answers in the shape of Discogs' own."""

import asyncio
import io
import time

from PIL import Image

from custom_components.kayato import archive as ar
from custom_components.kayato import collection as co
from custom_components.kayato import look, pictures
from custom_components.kayato.finder import Barred, Finder, Gone

from . import fake
from .test_shelf import Session


def owned(id_="1", name="Kind of Blue", artist="Miles Davis", year=1959):
    return ar.Owned(id_, name, artist, year)


def album(uri, name, artist, year=None):
    return {"uri": uri, "name": name, "artist": artist, "year": year, "image": None}


class Source:
    """A finder with a list or a failure."""

    def __init__(self, found=(), fails=None):
        self.found, self.fails, self.times, self.opened = list(found), fails, 0, []

    async def seen(self, id_):
        self.opened.append(id_)
        return ["large-front", "back", "inside"]

    async def scans(self, id_):
        self.opened.append(f"scans {id_}")
        return (["scan-front", "scan-back"], True) if id_ == "1" else ([], False)

    async def owned(self, _user, part=None):
        self.times += 1
        if part:
            part(self.found[:1])
        if self.fails:
            raise self.fails
        return self.found


def make(found=(), albums=(), fails=None):
    asked = []

    async def search(words):
        asked.append(words)
        return list(albums(words) if callable(albums) else albums)

    c = co.Collection(Source(found, fails), search, lambda: None)
    c.asked = asked
    c.setup(True, "")
    return c


async def read(c, now=False):
    c.tend(now)
    if c._job:
        await asyncio.gather(c._job, return_exceptions=True)


def test_only_vinyl_is_read_with_colour_and_size():
    rows = [fake.owned(i) for i in range(30)]
    found = ar.read_owned({"releases": rows})
    assert len(found) == 29 and "10022" not in {o.id for o in found}
    one = {o.id: o for o in found}
    assert one["10002"].note == "Red Translucent" and one["10004"].size == 17 and one["10003"].size == 30
    # the number that tells people of one name apart is no part of the name
    assert not one["10001"].artist.endswith(")")
    assert ar.read_owned(None) == ar.read_owned({"releases": [{}, None, {"id": 1}]}) == []


def test_all_pages_are_read_once_and_shown_as_they_come(monkeypatch):
    async def run():
        async def quick(_):
            pass
        monkeypatch.setattr("custom_components.kayato.finder.asyncio.sleep", quick)
        f = Finder(Session(), None, lambda: "key")
        parts = []
        found = await f.owned("", lambda p: parts.append(len(p)))
        assert len(found) == len({o.id for o in found}) > 900 and len(parts) == 9 and parts == sorted(parts) and parts[0] < 101
    asyncio.run(run())


def test_how_well_an_album_fits():
    o = owned()
    assert co.rate(o, album("a", "Kind of Blue (Legacy Edition)", "Miles Davis")) == 3
    assert co.rate(o, album("a", "Kind Of Blue", "Someone Else")) == 1
    assert co.rate(o, album("a", "Kind of Blue Sessions", "Miles Davis")) == 2
    assert co.rate(o, album("a", "Bitches Brew", "Miles Davis")) == 0
    assert co.rate(owned(name="", artist=""), album("a", "", "")) == 0


def test_a_sure_match_is_kept_and_the_nearest_year_wins():
    async def run():
        c = make([owned()], [album("far", "Kind of Blue", "Miles Davis", 2015), album("near", "Kind of Blue", "Miles Davis", 1960)])
        await read(c)
        assert await c.look("1") == ("near", []) and c.match("1") == "near"
        again = make([owned()])
        again.restore(c.saved())
        await read(again)
        assert await again.look("1") == ("near", []) and not again.asked
    asyncio.run(run())


def test_the_title_alone_is_tried_too():
    async def run():
        c = make([owned()], lambda words: [album("a", "Kind of Blue", "Miles Davis")] if words == "Kind of Blue" else [])
        await read(c)
        assert await c.look("1") == ("a", []) and c.asked == ["Miles Davis Kind of Blue", "Kind of Blue"]
    asyncio.run(run())


def test_what_is_unsure_is_asked_once():
    async def run():
        c = make([owned()], [album("x", "Kind of Blue", "Someone Else"), album("y", "Kind of Blue Sessions", "Miles Davis")])
        await read(c)
        uri, ask = await c.look("1")
        assert uri == "" and [a["uri"] for a in ask] == ["y", "x"] and c.match("1") is None
        c.set("1", "x")
        assert await c.look("1") == ("x", []) and not c.unsure
    asyncio.run(run())


def test_what_is_missing_is_looked_for_again_after_a_week():
    async def run():
        c = make([owned()])
        await read(c)
        assert await c.look("1") == ("", []) and c.match("1") == ""
        c.matches["1"]["at"] = time.time() - co.NONE - 1
        assert c.match("1") is None
        # but not when a hand has said so
        c.set("1", "")
        c.matches["1"]["at"] = 0
        assert c.match("1") == ""
    asyncio.run(run())


def test_nothing_old_is_shown_and_nothing_of_it_is_kept():
    async def run():
        c = make([owned(), owned("2")])
        await read(c)
        assert len(c.listed()) == 2 and c.state()["at"]
        c._finder.fails = Gone("away")
        c._came -= co.FRESH + 1
        c._tried -= co.AGAIN + 1
        await read(c)
        # it may still be shown for a while when Discogs is away, but no longer than allowed
        assert c.trouble == "collection_away" and len(c.records) == 2
        c._came -= co.OLD - co.FRESH
        assert c.listed() == [] and c.state()["at"] is None
        assert "Kind of Blue" not in str(c.saved())
    asyncio.run(run())


def test_a_reading_that_breaks_off_is_done_again_soon():
    async def run():
        c = make([owned(), owned("2")], fails=Gone("away"))
        await read(c)
        assert len(c.records) == 1 and c.trouble
        c._finder.fails = None
        await read(c)
        assert c._finder.times == 1
        c._tried -= co.AGAIN + 1
        await read(c)
        assert len(c.records) == 2 and not c.trouble
    asyncio.run(run())


def test_what_went_wrong_is_said():
    async def run():
        for fails, says in ((LookupError("no"), "collection_name"), (Barred("401"), "collection_key"), (ValueError("odd"), "collection_away")):
            c = make([owned()], fails=fails)
            await read(c)
            assert c.trouble == says and c.state()["busy"] is False
    asyncio.run(run())


def test_switched_off_nothing_is_asked():
    async def run():
        c = make([owned()])
        c.setup(False, "")
        await read(c, now=True)
        assert c._finder.times == 0 and c.listed() == [] and c.state()["on"] is False
    asyncio.run(run())


def test_the_pictures_of_a_record_come_when_it_is_looked_at_and_stay_six_hours_at_most():
    async def run():
        c = make([ar.Owned("1", "A", "B", 1970, "front"), owned("2")])
        await read(c)
        assert await c.open("1") == ["front", "back", "inside"] == await c.open("1") and c._finder.opened == ["1"]
        assert (await c.open("2"))[0] == "large-front"
        c._tried -= co.AGAIN + 1
        await read(c, now=True)
        assert len(c.pages("1")) == 3
        c._pages["1"] = c._pages["1"][0] - co.OLD, c._pages["1"][1]
        assert c.pages("1") == []
        c.setup(False, "")
        try:
            await c.open("1")
        except LookupError:
            return
        raise AssertionError
    asyncio.run(run())


def test_a_release_shows_its_primary_picture_first():
    async def run():
        assert await Finder(Session(), None, lambda: "key").seen("502") == [f"{fake.IMG}/502-{k}.jpg?{i}" for i, k in enumerate(["front", "back", "label", "label"])]
        assert await Finder(Session(), None, lambda: "key").seen("../x") == []
    asyncio.run(run())


def test_scans_come_before_the_pictures_of_discogs():
    async def run():
        c = make([ar.Owned("1", "A", "B", 1970, "front"), owned("2")])
        await read(c)
        assert await c.scans("1") == ["scan-front", "scan-back", "inside"] == await c.scans("1") == await c.open("1")
        assert await c.scans("2") == ["large-front", "back", "inside"] == await c.scans("2")
        assert c._finder.opened == ["1", "scans 1", "2", "scans 2"]
    asyncio.run(run())


def test_the_pressing_is_found_in_musicbrainz_by_its_number(monkeypatch):
    async def run():
        async def quick(_):
            pass
        monkeypatch.setattr("custom_components.kayato.finder.asyncio.sleep", quick)
        f = Finder(Session(), None, lambda: "key")
        found, back = await f.scans("502")
        at = f"{fake.CAA}/release/{fake.LP}"
        assert back and found[:2] == [f"{at}/front-1200.jpg", f"{at}/back-1200.jpg"] and len(found) == 5
        assert ar.original(found[0]) == f"{at}/front" and ar.original(f"{fake.IMG}/502-1200.jpg") == ar.original(f"{at}/front.jpg") == ""
        assert await f.scans("10003") == await f.scans("../x") == ([], False)
    asyncio.run(run())


def test_a_scan_is_made_small_enough_for_a_tablet():
    def jpeg(n, form="JPEG"):
        out = io.BytesIO()
        Image.new("RGB", (n, n // 2), "#336699").save(out, form)
        return out.getvalue()

    small = jpeg(3000)
    assert look.large(small) is small
    for data in (jpeg(9000), jpeg(4000, "PNG")):
        img = Image.open(io.BytesIO(look.large(data)))
        assert img.format == "JPEG" and img.size == (3600, 1800)


def test_the_cards_see_where_there_is_a_scan():
    p = pictures.Pictures(None)
    at = f"{fake.CAA}/release/x/1-1200.jpg"
    assert p.path(at).endswith("#full") and p.known(p.path(at).split("/")[-1].removesuffix("#full")) == (at, "")
    assert "#" not in p.path(at, "small") + p.path(f"{fake.IMG}/1.jpg")


def test_the_versions_of_front_and_back(monkeypatch):
    async def run():
        async def quick(_):
            pass
        monkeypatch.setattr("custom_components.kayato.finder.asyncio.sleep", quick)
        key = ["key"]
        f = Finder(Session(), None, lambda: key[0])
        pages, _ = await f.scans("502")
        at, main, own = f"{fake.CAA}/release/{fake.LP}", f"{fake.IMG}/502-front.jpg?0", "http://music/1.jpg"
        got = await f.takes(pages, "502", own)
        assert got[0] == [f"{at}/front-1200.jpg", f"{at}/front2-1200.jpg", main, own]
        assert [x[0] for x in got] == pages and all(len(x) == 1 for x in got[1:])
        # Discogs' front is not shown twice, whatever its address in the list is
        assert await f.takes([f"{fake.IMG}/other.jpg", "b"], "502", own) == [[f"{fake.IMG}/other.jpg", own], ["b"]]
        # without a key only the archive is asked, and a cover without a release stays alone
        key[0] = ""
        assert await f.takes(pages[:1], "", None) == [[f"{at}/front-1200.jpg", f"{at}/front2-1200.jpg"]]
        assert await f.takes([own], "", own) == [[own]] and await f.takes([], "", None) == []
    asyncio.run(run())


def test_only_pure_fronts_are_versions_and_rough_ones_come_last():
    pics = [ar.Pic(["Front", "Raw/Unedited"], "", "raw"), ar.Pic(["Front"], "", "a"), ar.Pic(["Front", "Back"], "", "both"), ar.Pic(["Back"], "", "b")]
    assert ar.takes(pics, "Front") == ["a", "raw"] and ar.takes(pics, "Back") == ["b"]


def test_the_size_is_that_of_the_scan_itself(monkeypatch):
    async def run():
        p, at = pictures.Pictures(None), f"{fake.CAA}/release/{fake.LP}/front-1200.jpg"
        there = [True]

        async def fetch(url, *_):
            return ("image/jpeg", fake.answer(url)) if there[0] or "-1200" in url or "music" not in url and "coverart" not in url else None
        monkeypatch.setattr(p, "_fetch", fetch)
        assert await p.measure(at) == {"width": 2400, "height": 2400, "original": True}
        assert await p.measure(f"{fake.IMG}/502-front.jpg") == {"width": 600, "height": 600, "original": True}
        there[0] = False
        assert await p.measure(at.replace("front", "back")) == {"width": 600, "height": 600, "original": False}
    asyncio.run(run())
