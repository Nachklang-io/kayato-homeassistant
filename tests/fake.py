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


# the real record has the titles in another order than the album
ORDER = [3, 1, 2, 4, 8, 7, 6, 5]


def answer(url, titles=lambda i: f"Track {i}"):
    """What a catalogue says to a question; None when there is no such thing. Pictures are bytes."""
    u = urlsplit(url)
    path, q = u.path, {k: v[0] for k, v in parse_qs(u.query).items()}
    if u.netloc == "musicbrainz.org":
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
            return {"front": kind == "Front", "types": [kind], "comment": comment, "thumbnails": {"1200": f"http://coverartarchive.org/release/{LP}/{n}-1200.jpg"}}
        if path in (f"/release/{LP}/", f"/release-group/{GROUP}/"):
            return {"images": [pic("front", "Front"), pic("back", "Back"), pic("labelB", "Medium", "Side B"), pic("labelA", "Medium", "Side A"), pic("inner", "Booklet")]}
        if path in (f"/release/{TWIN}/", f"/release/{CD}/"):
            return {"images": [pic("front", "Front")]}
        for name, kind in (("front", "front"), ("back", "back"), ("labelA", "label"), ("labelB", "label"), ("inner", "back")):
            if f"/{name}-" in path:
                return picture(kind, {"labelA": "A", "labelB": "B", "inner": "inside"}.get(name, ""), 250 if path.endswith("250") else 600)
    if u.netloc == "api.discogs.com":
        def hit(id_, year, have, text, *words):
            return {"id": id_, "title": f"{ARTIST} - {NAME}", "year": year, "country": "Germany", "format": ["Vinyl", "LP", "Album"], "label": ["Sine Records"], "community": {"have": have},
                    "cover_image": f"{IMG}/{id_}-front.jpg",
                    "formats": [{"name": "Vinyl", "qty": "1", "text": text, "descriptions": ["LP", "Album", *words]}]}
        hits = {501: hit(501, "1979", 900, ""), 502: hit(502, 2019, 200, "Red Translucent With White Splatter"), 503: hit(503, "2021", 90, "", "Picture Disc")}
        if path == "/database/search":
            return {"pagination": {"pages": 1}, "results": list(hits.values())}
        if (id_ := int(path.rsplit("/", 1)[1])) in hits:
            kinds = ["disc", "disc"] if id_ == 503 else ["front", "back", "label", "label"]
            return {"id": id_, "formats": hits[id_]["formats"], "images": [{"type": "secondary" if i else "primary", "uri": f"{IMG}/{id_}-{k}.jpg?{i}"} for i, k in enumerate(kinds)],
                    "tracklist": [{"position": f"{'AB'[i // 4]}{i % 4 + 1}", "type_": "track", "title": titles(i + 1), "duration": "1:00"} for i in range(8)]}
    if u.netloc == "i.discogs.com":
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
