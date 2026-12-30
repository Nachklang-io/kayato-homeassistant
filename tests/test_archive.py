"""Answers in the shape that MusicBrainz, the Cover Art Archive and Discogs send."""

import pytest

from custom_components.kayato import archive as ar
from custom_components.kayato import vinyl
from custom_components.kayato.record import Track

ID = "b8ee4313-2915-40f1-913d-ac0315b4ba3d"
IMG = "https://i.discogs.com/"


def pic(n, types, comment=""):
    base = f"http://coverartarchive.org/release/x/{n}"
    return {"front": n == 3, "comment": comment, "id": n, "image": f"{base}.jpg", "thumbnails": {"250": f"{base}-250.jpg", "1200": f"{base}-1200.jpg"}, "types": types}


def at(n):
    return f"https://coverartarchive.org/release/x/{n}-1200.jpg"


def song(n, name, secs):
    return Track(f"spotify:track:{n}", name, secs)


def row(id_, form, n, both):
    return {"id": id_, "cover-art-archive": {"front": both, "back": both, "count": n}, "media": [{"format": form, "track-count": 10}]}


def test_the_pictures_of_a_record():
    pics = ar.read_pictures({"images": [
        pic(1, ["Medium"], "Side 2"), pic(2, ["Back"]), pic(3, ["Front"]), pic(4, ["Medium"], "Side 1"), pic(5, ["Medium"]), pic(6, ["Other"], "Gatefold Inside"),
        pic(7, ["Matrix/Runout", "Medium"]), pic(8, []), pic(9, ["Front", "Obi"]),
    ]})
    a = ar.art_of(ID, pics, 2)
    assert a.asked and a.back and a.pages == [at(3), at(2), at(6)] and a.labels == [at(4), at(1)] and a.label(2) == "" and a.worth() >= 200
    t = ar.art_of(ID, pics, front_only=True)
    assert t.pages == [at(3)] and not t.labels


def test_without_a_front_there_is_no_sleeve():
    a = ar.art_of(ID, ar.read_pictures({"images": [pic(1, ["Medium"])]}))
    assert a.asked and not a.pages and a.release == ID and a.worth() == 0


def test_pictures_come_from_the_archive_only():
    assert ar.read_pictures({"images": [{"types": ["Front"], "thumbnails": {"1200": "https://evil.example/coverartarchive.org/1.jpg"}}]}) == []
    assert ar.is_archive(at(1)) and not ar.is_archive("http://coverartarchive.org/x") and not ar.is_archive("https://coverartarchive.org.evil.example/x")
    assert ar.is_id(ID) and not ar.is_id("../../../../etc/passwd/xxxxxxxxxxxxxxx") and not ar.is_id("") and not ar.is_id(ID + "\n")
    assert ar.is_pick(ID) and ar.is_pick("77") and ar.is_pick(ar.OWN) and not ar.is_pick("") and not ar.is_pick("../x")


@pytest.mark.parametrize(("text", "want"), [
    ("Side A", 0), ("B-side", 1), ("Side 2", 1), ("Side one", 0), ("Record 2 side 1", 2), ("Disc 2, Side D", 3), ("", None), ("Side A and side B", None), ("matrix", None),
])
def test_side_of(text, want):
    assert ar.side_of(text) == want


def test_the_likeliest_release_comes_first():
    a, b, c, d = (x * 8 + "-0000-0000-0000-000000000000" for x in "abcd")
    all_, total, came = ar.read_releases({"release-count": 155, "releases": [row(a, "CD", 9, True), row(b, '12" Vinyl', 1, False), row(c, '12" Vinyl', 18, True), row(d, None, 0, False)]})
    assert total == 155 and came == 4 and len(all_) == 4
    assert [r.id for r in ar.rank(all_, 10)] == [c, b] and ar.nearest(all_, 10) == b


def test_the_versions():
    mine = {
        "id": ID, "date": "1980-07-25", "country": "GB", "disambiguation": "red label", "label-info": [{"label": {"name": "Albert"}}],
        "cover-art-archive": {"front": True, "count": 3}, "media": [{"format": '12" Vinyl', "track-count": 5}] * 2,
    }
    disc = "a" + ID[1:]
    all_, _, _ = ar.read_releases({"releases": [row(disc, "CD", 4, True), row("c" + ID[1:], "CD", 0, False), mine]})
    v = ar.versions_of(all_, 10)
    assert [(x.id, x.fits) for x in v] == [(ID, True), (disc, False)] and v[0].note == '1980 · GB · 2×12" Vinyl · Albert · red label'
    assert v[0].at == f"https://coverartarchive.org/release/{ID}/front-250" and v[0].dye == ""


def test_the_songs_lie_on_the_sides_of_the_real_record():
    def track(no, name, ms):
        return {"number": no, "title": name, "length": ms}
    places = ar.read_places({"media": [{"format": '12" Vinyl', "tracks": [track("A1", "Speak to Me", 71000), track("A2", "Time", 420000), track("B1", "Money", 397000), track("B2", "Us & Them", 460000)]}]})
    assert len(places) == 4 and places[2].side == "1B"
    songs = [song(1, "Speak to Me - 2011 Remaster", 67), song(2, "Us and Them (Live)", 500), song(3, "Time - 2011 Remaster", 413), song(4, "Money", 382), song(5, "Us and Them", 461), song(6, "Bonus Interview", 90)]
    assert ar.sides_of(places, songs) == [["spotify:track:1", "spotify:track:3"], ["spotify:track:4", "spotify:track:5"]]
    assert ar.sides_of(places, [song(1, "Time", 400), song(2, "Else", 100)]) is None  # another record
    assert ar.read_places({"media": [{"format": "Vinyl", "tracks": [track("1", "Time", 1)]}]}) == []


def test_the_group_needs_the_right_artist():
    def group(id_, title, kind, who):
        return {"id": id_, "title": title, "primary-type": kind, "artist-credit": [{"name": who}]}
    data = {"release-groups": [group("one", "Time", "Album", "Somebody"), group("two", "Time", "Album", "The Band"), group("three", "Time", "Single", "The Band")]}
    assert ar.find_group(data, "Time", "The Band, Guest", False) == "two" and ar.find_group(data, "Time", "The Band", True) == "three" and ar.find_group(data, "Time", "Nobody", False) == ""


@pytest.mark.parametrize("bad", [None, [], "x", {"error": "Not Found"}, {"images": {}, "media": [1], "releases": [None], "relations": "x", "results": [{}], "formats": [{}], "tracklist": [{"position": 3}]}])
def test_a_broken_answer_gives_nothing(bad):
    assert ar.read_pictures(bad) == [] and ar.read_link(bad) == "" and ar.read_group(bad) == "" and ar.read_places(bad) == [] and ar.read_about(bad) == ("", "")
    assert ar.read_hits(bad, "a", "b", False) == [] and ar.read_found(bad).pics == [] and ar.read_releases(bad)[0] == [] and ar.read_inch(bad) == 0 and ar.read_pages(bad) == 1


def hit(id_, title, form, have):
    return {"id": id_, "title": title, "format": ["Vinyl", form], "community": {"have": have}}


def test_a_search_at_discogs():
    data = {"results": [hit(1, "Band (2) - Time", "LP", 5), hit(2, "Band - Time", "LP", 900), hit(3, "Band - Time", "Single", 2000), hit(4, "Other - Time", "LP", 3000), hit(5, "Band - Else", "LP", 3000)]}
    assert [h.id for h in ar.read_hits(data, "Time (Remaster)", "Band, Guest", False)] == ["2", "1"]
    assert ar.read_hits(data, "Time", "Band", True)[0].id == "3"


def test_a_release_at_discogs():
    f = ar.read_found({
        "id": 7, "formats": [{"name": "Vinyl", "qty": "2"}],
        "images": [{"type": "secondary", "uri": f"{IMG}b"}, {"type": "primary", "uri": f"{IMG}a"}, {"type": "secondary", "uri": f"{IMG}c"}, {"type": "secondary", "uri": "https://evil.example/x"}],
        "tracklist": [{"type_": "heading", "position": "", "title": "Part"}, {"type_": "track", "position": "A1", "title": "One", "duration": "4:05"}, {"type_": "track", "position": "B", "title": "Two", "duration": ""}],
    })
    assert f.id == "7" and f.records == 2 and f.pics == [f"{IMG}a", f"{IMG}b", f"{IMG}c"]
    assert [(p.side, p.secs) for p in f.places] == [("A", 245), ("B", 0)] and f.dyes == []
    d = ar.art_from(f, [False, False, True], 4)
    assert len(d.pages) == 2 and d.back and d.labels == [f"{IMG}c"]
    # it fills only what is missing, and none of its pictures may be written down
    a = ar.Art(asked=True, release=ID, pages=[at(1)])
    assert a.gaps(4)
    a.fill(d)
    assert a.pages == [at(1), f"{IMG}b"] and a.back and a.labels == [f"{IMG}c"] and a.discogs == "7"
    k = ar.Art.from_dict(a.as_dict())
    assert k.pages == [at(1)] and not k.back and k.label(0) == "" and k.discogs == "7" and "i.discogs" not in str(a.as_dict())


def test_an_answer_without_pictures_takes_none_away():
    good = ar.Art(asked=True, release=ID, pages=[at(1)], sides=[["a"]])
    kept = good.newer(ar.Art(asked=True))
    assert kept.pages == [at(1)] and kept.release == ID and kept.sides == [["a"]]
    assert good.newer(ar.Art(asked=True, release="y", pages=[at(2)])).pages == [at(2)]


def test_discogs_says_what_the_vinyl_looks_like():
    hits = ar.read_hits({"pagination": {"pages": 3}, "results": [
        {"id": 5, "title": "Band - Time", "country": "US", "format": ["Vinyl", "LP"], "formats": [{"name": "Vinyl", "qty": "1", "text": "Red Translucent", "descriptions": ["LP"]}]},
        hit(6, "Band - Time", "LP", 0),
        {"id": 7, "title": "Band - Time", "format": ["Vinyl"], "formats": [{"name": "Vinyl", "text": "180 Gram", "descriptions": ["LP", "Picture Disc"]}]},
    ]}, "Time", "Band", False)
    assert [h.dye for h in hits] == ["Red Translucent", "", vinyl.PICTURE] and hits[0].note == "US · Red Translucent · Vinyl, LP"
    f = ar.read_found({"id": 7, "formats": [{"name": "Vinyl", "qty": "2", "text": "Red / Blue"}, {"name": "Vinyl", "qty": "1", "text": "180 Gram"}, {"name": "CD", "qty": "1"}]})
    a = ar.art_from(f, [], 6)
    assert f.records == 3 and [a.dye(i) for i in (0, 1, 2, 9)] == ["Red", "Blue", "", ""]
    f = ar.read_found({"id": 7, "formats": [{"name": "Vinyl", "qty": "2"}, {"name": "Vinyl", "qty": "1"}, {"name": "All Media", "qty": "1", "text": "Blue Opaque, 180 Gram"}]})
    assert len(f.dyes) == 3 and vinyl.read(f.dyes[2]) == vinyl.read("Blue")


def test_a_picture_disc_is_seen_itself():
    a = ar.art_from(ar.Found("7", [f"{IMG}a", f"{IMG}b"], [], 1, [vinyl.PICTURE]), [True, True], 2)
    assert a.labels == [f"{IMG}a", f"{IMG}b"] and a.pages == [f"{IMG}a"] and a.dye(0) == vinyl.PICTURE


def test_a_release_names_its_vinyl_and_the_same_one_at_discogs():
    link = {"type": "discogs", "url": {"resource": "https://www.discogs.com/release/4711"}}
    assert ar.read_about({"disambiguation": "translucent red vinyl", "relations": [{"type": "purchase", "url": {"resource": "https://x.example/1"}}, link]}) == ("translucent red vinyl", "4711")
    assert ar.read_about({"disambiguation": "red label", "relations": [{"type": "discogs", "url": {"resource": "https://www.discogs.com/release/4711?x=1"}}]}) == ("", "")


def test_size_and_speed():
    f = ar.form_in
    assert f(['12"', "45 RPM", "Maxi-Single"]) == "12/45" and f(['12"', "33 ⅓ RPM", "Single"]) == "12/33" and f(["LP", "Album"]) == "12/33" and f(["LP", "Album", "45 RPM"]) == "12/45"
    assert f(['7"', "Single"]) == "7/45" and f(["Album"]) == "" and f(['12"', "Single"]) == "12/45" and f(['7"', "33 ⅓ RPM", "EP"]) == "7/33"
    assert ar.read_inch({"media": [{"format": "CD"}, {"format": '12" Vinyl'}]}) == 12
    g = ar.form_for
    assert g(12, True, []) == "12/45" and g(12, False, []) == "12/33" and g(0, True, []) == "-"
    assert g(12, False, [song(1, "", 360)] * 4) == "12/45" and g(12, False, [song(1, "", 530)] * 5) == "12/33"
    assert ar.Art(form="12/45").cut() == (12, 45) and ar.Art(form="-").cut() is None
