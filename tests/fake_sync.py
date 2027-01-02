"""Stands in for Home Assistant where another app is to be tried. It merges with the real rules, and its turntable is the real
one, except that nothing sounds and every album has ten made-up titles. All is forgotten at the end.

python -m tests.fake_sync 8124        any token is good but "bad"
python -m tests.fake_sync 8124 old    an integration from before kayato/sync

It answers kayato/sync, kayato/subscribe, kayato/do and kayato/players. `put` takes any address of an album, a playlist or a track.
"""

import asyncio
import json
import sys
import time

from aiohttp import web

from custom_components.kayato import vinyl
from custom_components.kayato.favorites import kind_of
from custom_components.kayato.record import Track, press
from custom_components.kayato.stack import Report, Stack
from custom_components.kayato.sync import PAGE, Ids, Ledger

LEDGER = Ledger(Ids())
LEDGER.see([{"t": "order", "by": "hand"}], 1)

class Player:
    """Sounds half a second after it was asked, without a sound."""

    def __init__(self) -> None:
        self.uris, self.index, self.since = [], 0, None

    async def load(self, player, uris, runs_in=False):
        self.uris, self.since = uris, None

    async def prepare(self, player):
        pass

    async def play(self, player, index, seek, lands=False):
        self.index, self.since = index, time.time() + 0.5 - seek

    async def look(self, player):
        now = time.time()
        if self.since is None:
            return None
        while (gone := now - self.since) >= SECS and self.index + 1 < len(self.uris):
            self.index, self.since = self.index + 1, self.since + SECS
        return Report(player, gone < SECS, self.index, self.uris[self.index], max(0.0, min(gone, SECS)), now, gone >= SECS)

    async def pause(self, player):
        self.since = None

    def leave(self, player, taken=False):
        pass

    async def volume(self, player, level):
        pass


SECS = 60.0
WATCHERS = set()
STACK = Stack(Player(), time.time, lambda: [w() for w in list(WATCHERS)], 0.6)
STACK.player = "media_player.test"


def state() -> dict:
    s, r = STACK.state(), STACK.record
    if r:
        name = LEDGER.ids.of(r.uri)
        key = f"{kind_of(r.uri)}:{name}" if name else r.uri
        choice = LEDGER.rows.get(f"choice|{key}", {})
        dye = vinyl.read(choice.get("dye", ""))
        heart = LEDGER.rows.get(f"favorite|{key}")
        s["record"] |= {
            "spotify": name, "image": None, "pages": [], "labels": [None, None], "dye": choice.get("dye", ""), "own_dye": bool(dye), "pick": choice.get("pick", ""), "busy": False, "discogs": "",
            "favorite": bool(heart and not heart["gone"]), "ink": dye and {**dye.as_dict(), "seed": vinyl.seed(name or r.uri, STACK.side >> 1)},
        }
        for c in s["groove"]["cuts"]:
            c["favorite"] = False
    return {
        **s, "sync": LEDGER.rev, "version": "0.16.1", "logo": None, "backdrop": None, "shelf": 0, "favorites": 0, "trouble": "", "collection": {"on": False, "rev": 0, "busy": False, "at": None, "trouble": ""},
        "tone": {"bass": 0, "treble": 0, "balance": 0, "pitch": 0, "noise": 0, "needle": False},
    }


def do(who: object, what: str, value: object) -> None:
    def put(uri: str) -> None:
        row = next((r for r in LEDGER.rows.values() if r.get("name") and r["uri"] == uri), {"name": "Made up", "artist": "Nobody"})
        n = 1 if kind_of(uri) == "track" else 10
        STACK.put(press(uri, row["name"], row["artist"], None, [Track(f"test://track/{i}", f"Title {i}", SECS) for i in range(1, n + 1)]))
    s = STACK
    {
        "volume": s.set_volume, "lid": s.set_lid, "fast": s.set_fast, "start": lambda _: s.press_start(), "stop": lambda _: s.stop(), "step": s.step, "title": s.start, "cue": s.set_cue,
        "take": lambda _: s.take(who), "drop": lambda v: s.let_go(who, v), "put": put, "turn": lambda _: s.turn(), "side": s.other, "off": lambda _: s.off(), "print": s.set_print, "player": lambda _: None,
    }[what](value)


def answer(m: dict) -> dict:
    def wrong(code: str, why: str) -> dict:
        return {"id": m["id"], "type": "result", "success": False, "error": {"code": code, "message": why}}
    if m.get("type") == "ping":
        return {"id": m["id"], "type": "pong"}
    if m.get("type") == "kayato/players":
        return {"id": m["id"], "type": "result", "success": True, "result": [{"id": "media_player.test", "name": "Test", "there": True}]}
    if m.get("type") != "kayato/sync" or "old" in sys.argv:
        return wrong("unknown_command", "Unknown command.")
    changes = m.get("changes", [])
    if m.get("v") != 1 or not isinstance(changes, list) or len(changes) > PAGE:
        return wrong("invalid_format", "see docs/sync.md")
    now, also, refused = int(time.time() * 1000), [], []
    for i, c in enumerate(changes):
        try:
            also.append(LEDGER.take(c, now)[0])
        except ValueError as e:
            refused.append({"i": i, "why": str(e)})
    out = LEDGER.answer(m.get("store", ""), m.get("since", 0), also)
    for r in out["rows"]:
        if "cover" in r:
            r["image"] = None
    return {"id": m["id"], "type": "result", "success": True, "result": {**out, "now": now, "refused": refused}}


async def socket(request: web.Request) -> web.WebSocketResponse:
    ws = web.WebSocketResponse(max_msg_size=4 << 20)
    await ws.prepare(request)
    await ws.send_json({"type": "auth_required", "ha_version": "2026.12.0"})
    if (await ws.receive_json()).get("access_token") in (None, "", "bad"):
        await ws.send_json({"type": "auth_invalid", "message": "Invalid access token or password"})
        return ws
    await ws.send_json({"type": "auth_ok", "ha_version": "2026.12.0"})
    out, mine = asyncio.Queue(), []

    async def send() -> None:
        while True:
            await ws.send_json(await out.get())
    job = asyncio.create_task(send())
    async for raw in ws:
        m = json.loads(raw.data)
        if m.get("type") == "kayato/subscribe":
            def watch(no: int = m["id"]) -> None:
                out.put_nowait({"id": no, "type": "event", "event": state()})
            out.put_nowait({"id": m["id"], "type": "result", "success": True, "result": None})
            mine.append(watch)
            WATCHERS.add(watch)
            watch()
        elif m.get("type") == "kayato/do":
            try:
                do(ws, m["what"], m.get("value"))
                out.put_nowait({"id": m["id"], "type": "result", "success": True, "result": None})
            except (KeyError, TypeError, ValueError) as e:
                out.put_nowait({"id": m["id"], "type": "result", "success": False, "error": {"code": "invalid_format", "message": repr(e)}})
        else:
            rev = LEDGER.rev
            out.put_nowait(answer(m))
            if LEDGER.rev != rev:
                for w in list(WATCHERS):
                    w()
    WATCHERS.difference_update(mine)
    STACK.gone(ws)
    job.cancel()
    return ws


if __name__ == "__main__":
    app = web.Application()
    app.router.add_get("/api/websocket", socket)
    web.run_app(app, host="127.0.0.1", port=int(sys.argv[1]))
