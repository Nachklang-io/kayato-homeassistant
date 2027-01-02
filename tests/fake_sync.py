"""Stands in for Home Assistant where another app is to be tried: answers kayato/sync with the real rules, and nothing else.

python -m tests.fake_sync 8124        any token is good but "bad"; everything is forgotten at the end
python -m tests.fake_sync 8124 old    an integration from before kayato/sync
"""

import json
import sys
import time

from aiohttp import web

from custom_components.kayato.sync import PAGE, Ids, Ledger

LEDGER = Ledger(Ids())
LEDGER.see([{"t": "order", "by": "hand"}], 1)


def answer(m: dict) -> dict:
    def wrong(code: str, why: str) -> dict:
        return {"id": m["id"], "type": "result", "success": False, "error": {"code": code, "message": why}}
    if m.get("type") == "ping":
        return {"id": m["id"], "type": "pong"}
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
    async for m in ws:
        await ws.send_json(answer(json.loads(m.data)))
    return ws


if __name__ == "__main__":
    app = web.Application()
    app.router.add_get("/api/websocket", socket)
    web.run_app(app, host="127.0.0.1", port=int(sys.argv[1]))
