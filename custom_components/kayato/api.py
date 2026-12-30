"""What the cards talk to: one subscription, commands, a search and the pictures."""

from __future__ import annotations

import asyncio
from http import HTTPStatus
from typing import TYPE_CHECKING, Any

import aiohttp
import voluptuous as vol
from aiohttp import web
from homeassistant.components import websocket_api
from homeassistant.components.http import HomeAssistantView
from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.aiohttp_client import async_get_clientsession

from .const import DOMAIN

if TYPE_CHECKING:
    from . import Kayato

MOST_BYTES = 6_000_000


def _kayato(hass: HomeAssistant) -> Kayato:
    for entry in hass.config_entries.async_loaded_entries(DOMAIN):
        return entry.runtime_data
    raise HomeAssistantError(translation_domain=DOMAIN, translation_key="not_set_up")


@websocket_api.websocket_command({vol.Required("type"): "kayato/subscribe"})
@callback
def subscribe(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Sends the state now and after every change."""
    kayato = _kayato(hass)

    @callback
    def send() -> None:
        connection.send_message(websocket_api.event_message(msg["id"], kayato.state()))

    stop = kayato.watch(send)

    @callback
    def leave() -> None:
        stop()
        kayato.stack.gone(connection)

    connection.subscriptions[msg["id"]] = leave
    connection.send_result(msg["id"])
    send()


SECOND = vol.All(vol.Coerce(float), vol.Range(min=0, max=100000))
SHARE = vol.All(vol.Coerce(float), vol.Range(min=0, max=1))
# what a card may ask for, and the value that goes with it
DOES: dict[str, Any] = {
    "power": bool, "input": vol.All(int, vol.Range(min=0, max=6)), "speakers": bool, "volume": SHARE, "lid": bool, "fast": bool, "start": None, "stop": None,
    "title": SECOND, "cue": bool, "take": None, "drop": vol.Any(None, SECOND), "put": str, "turn": None, "side": vol.All(int, vol.Range(min=0, max=100)), "off": None, "player": str, "heard": None,
    "ear": vol.All(vol.Coerce(float), vol.Range(min=-3, max=8)),
}


@websocket_api.websocket_command({vol.Required("type"): "kayato/do", vol.Required("what"): vol.In(list(DOES)), vol.Optional("value"): object})
@websocket_api.async_response
async def do(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """A hand on the stack."""
    kayato, what, value = _kayato(hass), msg["what"], msg.get("value")
    if DOES[what] is not None:
        try:
            value = vol.Schema(DOES[what])(value)
        except vol.Invalid as e:
            connection.send_error(msg["id"], websocket_api.ERR_INVALID_FORMAT, str(e))
            return
    s = kayato.stack
    match what:
        case "power":
            s.set_power(value)
        case "input":
            s.set_input(value)
        case "speakers":
            s.set_speakers(value)
        case "volume":
            s.set_volume(value)
        case "lid":
            s.set_lid(value)
        case "fast":
            s.set_fast(value)
        case "start":
            s.press_start()
        case "stop":
            s.stop()
        case "title":
            s.start(value)
        case "cue":
            s.set_cue(value)
        case "take":
            s.take(connection)
        case "drop":
            s.let_go(connection, value)
        case "put":
            await kayato.put(value)
        case "turn":
            s.turn()
        case "side":
            s.other(value)
        case "off":
            s.off()
        case "player":
            kayato.choose(value)
        case "heard":
            s.heard()
        case "ear":
            s.set_ear(value)
    connection.send_result(msg["id"])


@websocket_api.websocket_command({vol.Required("type"): "kayato/search", vol.Required("words"): vol.All(str, vol.Length(max=200))})
@websocket_api.async_response
async def search(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Records in all sources of Music Assistant."""
    connection.send_result(msg["id"], await _kayato(hass).music.search(msg["words"]))


@websocket_api.websocket_command({vol.Required("type"): "kayato/players"})
@callback
def players(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Players to choose from."""
    connection.send_result(msg["id"], _kayato(hass).music.players())


class CoverView(HomeAssistantView):
    """Hands a cover on. An <img> cannot sign in, so the address itself is the secret: it is random and made here only."""

    url = f"/api/{DOMAIN}/cover/{{key}}"
    name = f"api:{DOMAIN}:cover"
    requires_auth = False

    def __init__(self, hass: HomeAssistant) -> None:
        """Remembers Home Assistant."""
        self.hass = hass

    async def get(self, request: web.Request, key: str) -> web.Response:
        """Fetches the picture where it is."""
        try:
            url = _kayato(self.hass).covers.url(key)
        except HomeAssistantError:
            url = None
        if not url:
            return web.Response(status=HTTPStatus.NOT_FOUND)
        try:
            async with asyncio.timeout(15), async_get_clientsession(self.hass).get(url) as r:
                kind = r.content_type
                if r.status != HTTPStatus.OK or kind not in ("image/jpeg", "image/png", "image/webp"):
                    return web.Response(status=HTTPStatus.BAD_GATEWAY)
                body = bytearray()
                async for part in r.content.iter_chunked(65536):
                    body += part
                    if len(body) > MOST_BYTES:
                        return web.Response(status=HTTPStatus.BAD_GATEWAY)
        except (aiohttp.ClientError, TimeoutError):
            return web.Response(status=HTTPStatus.BAD_GATEWAY)
        return web.Response(body=bytes(body), content_type=kind, headers={"Cache-Control": "private, max-age=86400", "X-Content-Type-Options": "nosniff"})


@callback
def register(hass: HomeAssistant) -> None:
    """Once for the life of Home Assistant."""
    for command in (subscribe, do, search, players):
        websocket_api.async_register_command(hass, command)
    hass.http.register_view(CoverView(hass))
