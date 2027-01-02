"""Album in, record out: with catalogues that answer as the real ones do."""

import asyncio
import json
from collections import Counter

import pytest

from custom_components.kayato import archive as ar
from custom_components.kayato import finder, look, pictures, shelf
from custom_components.kayato.finder import Ask, Finder
from custom_components.kayato.music import Album
from custom_components.kayato.record import Track
from custom_components.kayato.sync import Ids

from . import fake

URI = "library://album/1"


class Answer:
    def __init__(self, body, status=200):
        self.body, self.status = body, status
        self.content_type = "image/jpeg" if isinstance(body, bytes) else "application/json"
        self.content = self

    async def __aenter__(self):
        return self

    async def __aexit__(self, *_):
        pass

    async def iter_chunked(self, _):
        yield self.body if isinstance(self.body, bytes) else json.dumps(self.body).encode()


class Session:
    def __init__(self):
        self.asked, self.down, self.heads = [], set(), {}

    def get(self, url, headers=None):
        host = url.split("/")[2]
        self.asked.append(url)
        self.heads[host] = headers
        if host in self.down:
            return Answer({}, 503)
        got = fake.answer(url)
        return Answer({}, 404) if got is None else Answer(got)

    def hosts(self):
        return Counter(u.split("/")[2] for u in self.asked)


class Music:
    ids = Ids()

    songs = [Track(f"library://track/{i}", f"Track {i} - Remaster", 60.0) for i in range(1, 9)]

    async def album(self, uri):
        return Album(uri, 1979, "http://ma/cover", Ask(fake.NAME, fake.ARTIST, self.songs))


@pytest.fixture
def world(monkeypatch):
    monkeypatch.setattr(finder, "PAUSE", 0)
    monkeypatch.setattr(finder, "TRIES", 1)
    monkeypatch.setattr(shelf, "AGAIN", 0.05)

    class World:
        def __init__(self, key=""):
            self.session, self.key, self.on, self.news = Session(), key, True, []
            self.pictures = pictures.Pictures(self.session)
            self.shelf = shelf.Shelf(Music(), Finder(self.session, self.pictures, lambda: self.key), self.pictures, self.news.append, lambda: self.on)

        async def quiet(self):
            while self.shelf._jobs:
                await asyncio.gather(*self.shelf._jobs.values(), return_exceptions=True)
                await asyncio.sleep(0)

        def behind(self, path):
            return self.pictures.known(path.rsplit("/", 1)[1])
    return World


def order(record):
    return [[int(c.uri.rsplit("/", 1)[1]) for c in s.cuts] for s in record.sides]


def test_the_real_record_is_found(world):
    async def go():
        w = world()
        first = await w.shelf.record(URI)
        assert order(first) == [[1, 2, 3, 4], [5, 6, 7, 8]] and w.shelf.worn(URI, 0, 30)["labels"] == [None, None]
        await w.quiet()
        assert order(await w.shelf.again(URI)) == [fake.ORDER[:4], fake.ORDER[4:]]
        worn = w.shelf.worn(URI, 0, 30)
        assert [w.behind(x)[0].rsplit("/", 1)[1] for x in worn["labels"]] == ["labelA-1200.jpg", "labelB-1200.jpg"]
        assert worn["ink"] is None and len(worn["pages"]) == 3 and w.session.hosts()["api.discogs.com"] == 0
        assert "github.com/Nachklang-io" in w.session.heads["musicbrainz.org"]["User-Agent"]
        # nothing is missing: nobody is asked again, also after a restart
        n = len(w.session.asked)
        again = world()
        again.shelf.restore(json.loads(json.dumps(w.shelf.saved())))
        await again.shelf.record(URI)
        await again.quiet()
        assert not again.session.asked and len(w.session.asked) == n and order(await again.shelf.again(URI))[0] == fake.ORDER[:4]
        # the picture that comes out is the label alone
        kind, data = await w.pictures.get(*w.behind(worn["labels"][0]))
        img = look._open(data)
        assert kind == "image/jpeg" and img.size == (look.LABEL_PX,) * 2 and img.getpixel((320, 6))[0] > 150 and img.getpixel((6, 6))[0] < 40
    asyncio.run(go())


def test_a_coloured_pressing_of_discogs(world):
    async def go():
        w = world("secret")
        await w.shelf.record(URI)
        await w.quiet()
        lists = [x async for x in w.shelf.versions(URI)]
        assert not lists[0]["end"] and len(lists[0]["list"]) == 3
        last = lists[-1]
        assert last["end"] and not last["short"] and [v["id"] for v in last["list"]] == [fake.LP, fake.TWIN, fake.CD, "501", "502", "503"]
        assert [v["fits"] for v in last["list"]] == [True, True, False, True, True, True] and [bool(v["dye"]) for v in last["list"]] == [False, True, False, False, True, True]
        assert w.session.heads["api.discogs.com"]["Authorization"] == "Discogs token=secret"
        await w.shelf.choose(URI, "502")
        assert w.shelf.worn(URI, 0, 30)["pick"] == "502" and w.shelf.worn(URI, 0, 30)["ink"] is None
        await w.quiet()
        worn = w.shelf.worn(URI, 0, 30)
        assert worn["ink"]["look"] == "splatter" and worn["ink"]["clear"] and all(w.behind(x)[0].startswith(fake.IMG) and w.behind(x)[1] == "label:0.342" for x in worn["labels"])
        assert order(await w.shelf.again(URI)) == [[1, 2, 3, 4], [5, 6, 7, 8]] and "Authorization" not in w.session.heads["i.discogs.com"]
        # nothing of Discogs' pictures is written down, and after a restart they are asked for again without another look at each
        assert "i.discogs" not in json.dumps(w.shelf.saved())
        again = world("secret")
        again.shelf.restore(json.loads(json.dumps(w.shelf.saved())))
        assert again.shelf.worn(URI, 0, 30)["labels"] == [None, None] and again.shelf.worn(URI, 0, 30)["ink"]
        again.shelf.tend(URI)
        await again.quiet()
        assert again.shelf.worn(URI, 0, 30)["labels"] != [None, None] and again.session.hosts() == {"api.discogs.com": 1}
        # its own colour, and back to what was found by itself
        await w.shelf.stain(URI, "Blue")
        assert w.shelf.worn(URI, 0, 30)["dye"] == "Blue" and w.shelf.worn(URI, 0, 30)["own_dye"]
        await w.shelf.stain(URI, "")
        await w.shelf.choose(URI, "")
        assert w.shelf.worn(URI, 0, 30)["ink"] is None and order(await w.shelf.again(URI))[0] == fake.ORDER[:4]
    asyncio.run(go())


def test_other_choices(world):
    async def go():
        w = world("secret")
        await w.shelf.record(URI)
        await w.shelf.choose(URI, "503")
        await w.quiet()
        ink = w.shelf.worn(URI, 0, 30)["ink"]
        assert ink["look"] == "picture" and [w.behind(x)[1] for x in ink["faces"]] == ["disc", "disc"]
        async for _ in w.shelf.versions(URI):
            pass
        await w.shelf.choose(URI, fake.CD)
        await w.quiet()
        assert w.shelf.worn(URI, 0, 30)["labels"] == [None, None] and len(w.shelf.worn(URI, 0, 30)["pages"]) == 1
        # MusicBrainz names the pressing, Discogs its colour
        await w.shelf.choose(URI, fake.TWIN)
        await w.quiet()
        assert w.shelf.worn(URI, 0, 30)["dye"] == "translucent red vinyl"
        await w.shelf.choose(URI, ar.OWN)
        assert w.behind(w.shelf.pages(w.shelf.sleeves[URI])[0])[0] == "http://ma/cover"
        w.on = False
        assert w.shelf.worn(URI, 0, 30)["labels"] == [None, None] and [x["list"] async for x in shelf.Shelf(Music(), None, w.pictures, print, lambda: False).versions(URI)] == [[]]
    asyncio.run(go())


def test_who_does_not_answer_is_asked_again(world):
    async def go():
        w = world()
        w.session.down = {"musicbrainz.org"}
        await w.shelf.record(URI)
        await w.quiet()
        assert not w.shelf.sleeves[URI].auto.asked
        w.session.down = set()
        await asyncio.sleep(0.1)
        await w.quiet()
        assert w.shelf.sleeves[URI].auto.pages and w.shelf.sleeves[URI].auto.sides
    asyncio.run(go())


def test_looks():
    seen = {k: look.is_round(fake.picture(k)) for k in ("front", "back", "label", "disc")}
    assert seen == {"front": False, "back": False, "label": True, "disc": True}
    img = look._open(look.disc(fake.picture("disc")))
    assert img.getpixel((512, 4))[1] < 200 and img.getpixel((4, 4)) == pytest.approx((255, 255, 255), abs=6)
    assert not look.is_round(b"no picture")
    with pytest.raises((OSError, ValueError)):
        look.label(b"no picture", 0)


def test_a_new_key_is_used_at_once(world):
    async def go():
        w = world()
        await w.shelf.record(URI)
        await w.quiet()
        assert len([x async for x in w.shelf.versions(URI)][-1]["list"]) == 3
        w.key = "secret"
        w.shelf.forget()
        assert len([x async for x in w.shelf.versions(URI)][-1]["list"]) == 6
    asyncio.run(go())


def test_the_picture_on_each_side_is_chosen_and_kept(world):
    async def go():
        w = world("secret")
        await w.shelf.record(URI)
        await w.quiet()
        def labels(x=w):
            return [p and x.behind(p)[0].rsplit("/", 1)[1] for p in x.shelf.worn(URI, 0, 30)["labels"]]
        await w.shelf.choose(URI, "502")
        await w.quiet()
        got = await w.shelf.prints(URI)
        ids = [x["id"] for x in got["list"]]
        assert ids == [ar.PRINTED, "502/2", "502/3", "502/0", "502/1", ar.COVER, ar.BACK] and not got["short"] and got["whole"] == [False] and len(got["sides"]) == 2
        assert labels() == ["502-label.jpg?2", "502-label.jpg?3"]
        await w.shelf.imprint(URI, 0, "502/3")
        assert labels() == ["502-label.jpg?3", "502-label.jpg?3"] and (await w.shelf.prints(URI))["sides"][0]["pick"] == "502/3"
        # kept after a restart, but nothing of Discogs itself
        kept = json.dumps(w.shelf.saved())
        assert "i.discogs" not in kept and "502/3" in kept
        again = world("secret")
        again.shelf.restore(json.loads(kept))
        again.shelf.tend(URI)
        await again.quiet()
        assert labels(again) == ["502-label.jpg?3", "502-label.jpg?3"] and not again.shelf._wants(again.shelf.sleeves[URI])
        await w.shelf.imprint(URI, 1, ar.PRINTED)
        assert labels() == ["502-label.jpg?3", None]
        await w.shelf.imprint(URI, 0, "")
        assert labels() == ["502-label.jpg?2", None]
        # another pressing has other labels; those of the archive need no asking
        await w.shelf.choose(URI, "")
        await w.quiet()
        assert labels() == ["labelA-1200.jpg", "labelB-1200.jpg"]
        other = next(x["id"] for x in (await w.shelf.prints(URI))["list"] if "labelB" in x["id"])
        await w.shelf.imprint(URI, 0, other)
        assert labels() == ["labelB-1200.jpg"] * 2 and ar.is_print(other)
        # a picture disc may show its sleeve
        await w.shelf.choose(URI, "503")
        await w.quiet()
        got = await w.shelf.prints(URI)
        assert got["whole"] == [True] and [x["id"] for x in got["list"]][-1] == ar.COVER and w.behind(got["list"][1]["disc"])[1] == "disc"
        await w.shelf.imprint(URI, 1, ar.COVER)
        assert w.behind(w.shelf.worn(URI, 0, 30)["ink"]["faces"][1])[1] == "disc"
        # without the archives the cover of the music service is left
        w.on = False
        assert w.shelf.worn(URI, 0, 30)["labels"][0] is None and w.behind(w.shelf.worn(URI, 0, 30)["labels"][1])[0] == "http://ma/cover"
    asyncio.run(go())


def test_only_what_stands_for_a_picture_can_be_chosen():
    assert all(map(ar.is_print, ("502/3", ar.COVER, ar.BACK, f"{fake.CAA}/release/{fake.LP}/123-1200.jpg")))
    assert not any(map(ar.is_print, ("", "502", "502/../3", "http://elsewhere/1.jpg", f"{fake.CAA}/release/{fake.LP}/../x.jpg", f"{fake.IMG}/502.jpg")))


def test_the_picture_covers_the_whole_record_or_its_middle(world):
    async def go():
        w = world("secret")
        await w.shelf.record(URI)
        await w.quiet()
        def faces(x=w):
            ink = x.shelf.worn(URI, 0, 30)["ink"]
            return ink and ink["look"] == "picture" and [x.behind(p)[0].rsplit("/", 1)[1] for p in ink["faces"]]
        assert not faces()
        await w.shelf.spread(URI, 0, True)
        # an ordinary record wears its sleeve, a chosen picture comes first
        assert faces() == ["front-1200.jpg", "back-1200.jpg"] and w.shelf.worn(URI, 0, 30)["dye"] == "Picture Disc"
        await w.shelf.imprint(URI, 1, ar.COVER)
        assert faces() == ["front-1200.jpg"] * 2 and not w.shelf.worn(URI, 1, 30)["ink"]
        again = world("secret")
        again.shelf.restore(json.loads(json.dumps(w.shelf.saved())))
        assert faces(again) == faces()
        # in the middle the same picture is the label; a colour by hand is to be seen
        await w.shelf.spread(URI, 0, False)
        assert not faces() and w.behind(w.shelf.worn(URI, 0, 30)["labels"][1]) == (f"{fake.CAA}/release/{fake.LP}/front-1200.jpg", "label:0") and not w.shelf.sleeves[URI].wholes
        await w.shelf.spread(URI, 0, True)
        await w.shelf.stain(URI, "Blue")
        assert w.shelf.worn(URI, 0, 30)["dye"] == "Blue"
        await w.shelf.spread(URI, 0, True)
        assert faces() and not w.shelf.worn(URI, 0, 30)["own_dye"]
        await w.shelf.stain(URI, "")
        # a picture disc with its picture in the middle only is black
        await w.shelf.choose(URI, "503")
        await w.quiet()
        assert faces() and not w.shelf.sleeves[URI].wholes
        await w.shelf.spread(URI, 0, False)
        assert w.shelf.worn(URI, 0, 30)["ink"] is None and w.shelf.worn(URI, 0, 30)["labels"][0]
        assert (await w.shelf.prints(URI))["whole"] == [False]
        # the keys do not wait for the catalogues
        n = len(w.session.asked)
        quick = await w.shelf.prints(URI, True)
        assert quick["busy"] and quick["whole"] == [False] and [x["id"] for x in quick["list"]][:2] == [ar.PRINTED, ar.COVER] and len(w.session.asked) == n
    asyncio.run(go())
