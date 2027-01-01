"""Catalogues as the real ones answer, for an album of the tests; every picture is drawn here.

Also useful beside a Home Assistant for trying things out: python -m tests.fake 8199 "The Test Tones" Track
(the artist and the word before the number of a title, as your own files have them)
"""

import io
import json
import sys
from urllib.parse import parse_qs, urlsplit

from aiohttp import web
from PIL import Image, ImageDraw

GROUP, LP, TWIN, CD = (f"{x * 8}-0000-4000-8000-000000000000" for x in "abcd")
CAA, IMG = "https://coverartarchive.org", "https://i.discogs.com"
NAME, ARTIST = "Long Player", "The Test Tones"


def picture(kind, text="", n=600):
    img = Image.new("RGB", (n, n), "#d8c9a4")
    d = ImageDraw.Draw(img)
    if kind == "front":
        d.rectangle((0, 0, n, n), fill="#1d4e6b")
        for i in range(9):
            h = n * (0.2 + 0.6 * abs((i * 5) % 9 - 4) / 5)
            d.rectangle((n * (0.1 + i * 0.09), n * 0.9 - h, n * (0.16 + i * 0.09), n * 0.9), fill="#f0c541")
    if kind == "back":
        d.rectangle((30, 30, n - 30, n - 30), outline="#333", width=4)
    if kind == "label":  # a photo of the middle of a black record
        d.rectangle((0, 0, n, n), fill="#0c0c0e")
        d.ellipse((90, 90, n - 90, n - 90), fill="#c8452e")
        d.ellipse((n / 2 - 8, n / 2 - 8, n / 2 + 8, n / 2 + 8), fill="#111")
    if kind == "disc":  # a picture disc on white paper
        d.rectangle((0, 0, n, n), fill="#fff")
        d.ellipse((12, 12, n - 12, n - 12), fill="#2b7a4b")
        d.pieslice((12, 12, n - 12, n - 12), 200, 290, fill="#e8b23a")
    d.text((n * 0.3, n * 0.27), f"{NAME} {text}", fill="#fff" if kind != "back" else "#222", font_size=n // 16)
    out = io.BytesIO()
    img.save(out, "JPEG")
    return out.getvalue()


def _release(id_, form, count, titles, date, about=""):
    return {
        "id": id_, "date": date, "country": "GB", "disambiguation": about, "label-info": [{"label": {"name": "Sine Records"}}],
        "cover-art-archive": {"front": count > 0, "back": count > 1, "count": count}, "media": [{"format": form, "track-count": titles}],
    }


# the collection of a user; those that there is music for come first
FIRST, SECOND = ("Night", "Glass", "Paper", "Silver", "Seventeen", "Low", "Orbit", "Kiosk", "Winter", "Amber"), ("Bus", "Coast", "Tide", "Letters", "Rooms", "Parade", "Garden", "Signal", "Harbour", "Dust")
BANDS = ("The Lanterns", "Ilva", "Omar Finch", "Vela Nine", "Die Pendler", "Zoe Marr", "Hotel Aurora", "Björk Holm", "Quiet Engine", "Émile Roux", "3 Rivers", "Yuma")
INKS = ("#1d4e6b", "#9b2d25", "#b9d3d0", "#28351f", "#e8e2d6", "#bb8533", "#2c2f55", "#46604a", "#d8c9a4", "#4d3350")


def owned(i, own=()):
    """A record of the collection as Discogs' list has it."""
    title, band = own[i] if i < len(own) else (f"{FIRST[i * 7 % 10]} {SECOND[(i // 10 * 3 + i) % 10]}", BANDS[(i * 5 + i // 12) % 12])
    small, cd = i % 9 == 4, i % 23 == 22
    text = ("", "", "Red Translucent", "", "180g", "White")[i % 6]
    id_ = 502 if i == 0 and own else 10000 + i
    return {
        "id": id_, "instance_id": 900000 + i, "folder_id": 1, "rating": 0, "date_added": f"2026-{12 - i % 12:02}-01T10:00:00-08:00",
        "basic_information": {
            "id": id_, "title": title, "year": 1965 + i * 7 % 60, "thumb": f"{IMG}/{id_}-front.jpg", "cover_image": f"{IMG}/{id_}-front.jpg",
            "artists": [{"name": f"{band} (2)" if i % 5 == 1 else band, "anv": "", "join": "", "id": i}],
            "formats": [{"name": "CD" if cd else "Vinyl", "qty": "1", "text": text, "descriptions": ['7"', "Single", "45 RPM"] if small else ["LP", "Album"]}], "labels": [{"name": "Sine Records", "catno": f"SR {i}"}],
        },
    }


def sleeve(i, n=500):
    """An invented cover."""
    luck = i * 2654435761 % 4294967296 >> 8
    a, b = INKS[luck % 10], INKS[(luck + 1 + luck // 10 % 9) % 10]
    img = Image.new("RGB", (n, n), a)
    d = ImageDraw.Draw(img)
    match luck // 97 % 4:
        case 0:
            for k in range(9, 0, -2):
                d.ellipse((n / 2 - k * 24, n * 0.45 - k * 24, n / 2 + k * 24, n * 0.45 + k * 24), outline=b, width=9)
        case 1:
            d.ellipse((n * 0.35, n * 0.12, n * 0.9, n * 0.67), fill=b)
        case 2:
            for k in range(8):
                d.rectangle((n * (0.1 + k * 0.1), n * (0.15 + (k * k * 7 % 10) * 0.04), n * (0.17 + k * 0.1), n * 0.72), fill=b)
        case _:
            for k in range(5):
                d.polygon([(n * (k * 0.22 - 0.1), n * 0.75), (n * (k * 0.22 + 0.08), n * (0.2 + (k * 3 % 5) * 0.08)), (n * (k * 0.22 + 0.26), n * 0.75)], fill=b)
    d.text((n * 0.08, n * 0.82), owned(i)["basic_information"]["title"], fill="#fff" if sum(img.getpixel((2, 2))) < 380 else "#222", font_size=n // 12)
    out = io.BytesIO()
    img.save(out, "JPEG")
    return out.getvalue()


# the real record has the titles in another order than the album
ORDER = [3, 1, 2, 4, 8, 7, 6, 5]


def answer(url, titles=lambda i: f"Track {i}"):
    """What a catalogue says to a question; None when there is no such thing. Pictures are bytes."""
    u = urlsplit(url)
    path, q = u.path, {k: v[0] for k, v in parse_qs(u.query).items()}
    if u.netloc == "musicbrainz.org":
        if path == "/ws/2/url":
            return {"relations": [{"type": "discogs", "release": {"id": LP}}]} if q["resource"] == "https://www.discogs.com/release/502" else None
        if path == "/ws/2/release-group" and "query" in q:
            return {"release-groups": [{"id": GROUP, "title": NAME, "primary-type": "Album", "artist-credit": [{"name": ARTIST}]}]}
        if path == "/ws/2/release-group":
            return {"release-groups": [{"id": GROUP}]}
        if path == "/ws/2/release":
            rows = [_release(LP, '12" Vinyl', 5, 8, "1979-05-01"), _release(TWIN, '12" Vinyl', 1, 8, "2019", "translucent red vinyl"), _release(CD, "CD", 2, 8, "1990")]
            return {"release-count": 3, "releases": rows}
        if path == f"/ws/2/release/{LP}":
            return {"disambiguation": "", "media": [{"format": '12" Vinyl', "tracks": [{"number": f"{'AB'[k // 4]}{k % 4 + 1}", "title": titles(i), "length": 60000} for k, i in enumerate(ORDER)]}]}
        if path == f"/ws/2/release/{TWIN}":
            return {"disambiguation": "translucent red vinyl", "media": [{"format": '12" Vinyl', "tracks": [{"number": f"{'AB'[i // 4]}{i % 4 + 1}", "title": titles(i + 1), "length": 60000} for i in range(8)]}],
                    "relations": [{"type": "discogs", "url": {"resource": "https://www.discogs.com/release/502"}}]}
    if u.netloc == "coverartarchive.org":
        def pic(n, kind, comment=""):
            return {"front": n == "front", "types": [kind], "comment": comment, "thumbnails": {"1200": f"http://coverartarchive.org/release/{LP}/{n}-1200.jpg"}}
        if path in (f"/release/{LP}/", f"/release-group/{GROUP}/"):
            return {"images": [pic("front", "Front"), pic("back", "Back"), pic("labelB", "Medium", "Side B"), pic("labelA", "Medium", "Side A"), pic("inner", "Booklet"), pic("front2", "Front")]}
        if path in (f"/release/{TWIN}/", f"/release/{CD}/"):
            return {"images": [pic("front", "Front")]}
        for name, kind in (("front", "front"), ("front2", "front"), ("back", "back"), ("labelA", "label"), ("labelB", "label"), ("inner", "back")):
            if path.endswith(f"/{name}"):  # the scan itself
                return picture(kind, {"labelA": "A", "labelB": "B", "inner": "inside", "front2": "again"}.get(name, ""), 1800 if name == "front2" else 2400)
            if f"/{name}-" in path:
                return picture(kind, {"labelA": "A", "labelB": "B", "inner": "inside", "front2": "again"}.get(name, ""), 250 if path.endswith("250") else 600)
    if u.netloc == "api.discogs.com":
        def hit(id_, year, have, text, *words):
            return {"id": id_, "title": f"{ARTIST} - {NAME}", "year": year, "country": "Germany", "format": ["Vinyl", "LP", "Album"], "label": ["Sine Records"], "community": {"have": have},
                    "cover_image": f"{IMG}/{id_}-front.jpg",
                    "formats": [{"name": "Vinyl", "qty": "1", "text": text, "descriptions": ["LP", "Album", *words]}]}
        hits = {501: hit(501, "1979", 900, ""), 502: hit(502, 2019, 200, "Red Translucent With White Splatter"), 503: hit(503, "2021", 90, "", "Picture Disc")}
        if path == "/oauth/identity":
            return {"id": 1, "username": "tester"}
        if path == "/users/tester/collection/folders/0/releases":
            page, own = int(q["page"]), [(NAME, ARTIST), (NAME, "Other Band")]
            return {"pagination": {"pages": 10, "page": page, "items": 1000}, "releases": [owned(i, own) for i in range(page * 100 - 100, page * 100)]}
        if path.startswith("/users/"):
            return None
        if path == "/database/search":
            return {"pagination": {"pages": 1}, "results": list(hits.values())}
        id_ = int(path.rsplit("/", 1)[1])
        if id_ >= 10000:  # a record of the collection: a single has no more than its front
            return {"id": id_, "images": [{"type": "secondary" if i else "primary", "uri": f"{IMG}/{id_}-{k}.jpg"} for i, k in enumerate(["front", "back"][:1 if id_ % 9 == 5 else 2])], "tracklist": []}
        if id_ in hits:
            kinds = ["disc", "disc"] if id_ == 503 else ["front", "back", "label", "label"]
            return {"id": id_, "formats": hits[id_]["formats"], "images": [{"type": "secondary" if i else "primary", "uri": f"{IMG}/{id_}-{k}.jpg?{i}"} for i, k in enumerate(kinds)],
                    "tracklist": [{"position": f"{'AB'[i // 4]}{i % 4 + 1}", "type_": "track", "title": titles(i + 1), "duration": "1:00"} for i in range(8)]}
    if u.netloc == "i.discogs.com":
        if (m := path.strip("/").split("-")[0]).isdecimal() and int(m) >= 10000:
            return picture("back") if "-back" in path else sleeve(int(m) - 10000)
        return picture(path.rsplit("-", 1)[1].removesuffix(".jpg"), "AB"[int(u.query or 0) % 2])
    return None


async def _serve(request):
    got = answer("https:/" + request.path_qs, lambda i: f"{sys.argv[3]} {i}")
    if got is None:
        return web.json_response({"error": "Not Found"}, status=404)
    return web.Response(body=got, content_type="image/jpeg") if isinstance(got, bytes) else web.json_response(got, dumps=json.dumps)


if __name__ == "__main__":
    ARTIST = sys.argv[2]
    app = web.Application()
    app.router.add_get("/{all:.*}", _serve)
    web.run_app(app, host="127.0.0.1", port=int(sys.argv[1]))
