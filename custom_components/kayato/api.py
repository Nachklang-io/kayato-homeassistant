"""What the cards talk to: one subscription, commands, a search and the pictures."""

from __future__ import annotations

from contextlib import suppress
from hmac import compare_digest
from http import HTTPStatus
from typing import TYPE_CHECKING, Any

import voluptuous as vol
from aiohttp import web
from homeassistant.components import websocket_api
from homeassistant.components.http import HomeAssistantView
from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError

from . import noises, vinyl
from .archive import is_discogs, is_pick, is_print
from .const import DOMAIN
from .favorites import KINDS, ORDERS, kind_of
from .record import LEAD_IN
from .sound import RANGES
from .sync import PAGE

if TYPE_CHECKING:
    from . import Kayato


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
COLOUR = vol.In(vinyl.COLOURS)


def is_pick_or_fail(s: str) -> str:
    """A version that can be chosen."""
    if not is_pick(s):
        raise vol.Invalid("no version")
    return s


def is_print_or_fail(s: str) -> str:
    """A picture that can be on a record."""
    if not is_print(s):
        raise vol.Invalid("no picture of a record")
    return s


# what a card may ask for, and the value that goes with it
DOES: dict[str, Any] = {
    "volume": SHARE, "lid": bool, "fast": bool, "start": None, "stop": None, "step": vol.In([-1, 1]),
    "title": SECOND, "cue": bool, "take": None, "drop": vol.Any(None, SECOND), "put": str, "turn": None, "side": vol.All(int, vol.Range(min=0, max=100)), "off": None, "player": str, "heard": None,
    "favorite": {vol.Required("uri"): vol.All(str, vol.Length(max=500)), vol.Required("on"): bool},
    "favorite_move": {vol.Required("uri"): str, vol.Required("by"): vol.In([-1, 1])}, "favorites_by": vol.In(ORDERS),
    "tone": {vol.Required("name"): vol.In([*RANGES, "needle"]), vol.Required("value"): vol.Any(bool, vol.Coerce(float))}, "allow_noise": None, "collection": None,
    "ear": vol.All(vol.Coerce(float), vol.Range(min=-3, max=8)), "print": bool,
    # which pressing of an album, and the colour of its vinyl: None as the pressing says
    "version": {vol.Required("uri"): str, vol.Required("id"): vol.Any("", vol.All(str, is_pick_or_fail))},
    # the picture on a side of a record; empty: as it is found
    "imprint": {vol.Required("uri"): str, vol.Required("side"): vol.All(int, vol.Range(min=0, max=63)), vol.Required("pick"): vol.Any("", vol.All(str, is_print_or_fail))},
    # whether it covers a whole record of the album, or its middle only
    "spread": {vol.Required("uri"): str, vol.Required("disc"): vol.All(int, vol.Range(min=0, max=31)), vol.Required("whole"): bool},
    "dye": {vol.Required("uri"): str, vol.Required("mix"): vol.Any(None, {vol.Required("look"): vol.In(vinyl.LOOKS), vol.Required("first"): COLOUR, vol.Required("second"): COLOUR, vol.Required("through"): bool})},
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
        case "step":
            s.step(value)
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
        case "tone":
            kayato.tune(value["name"], bool(value["value"]) if value["name"] == "needle" else value["value"])
        case "allow_noise":
            await kayato.allow_noise()
        case "collection":
            kayato.collection.tend(True)
        case "print":
            s.set_print(value)
        case "favorite":
            await kayato.favor(value["uri"], value["on"])
        case "favorite_move":
            kayato.favorites.move(value["uri"], value["by"])
            kayato.favored()
        case "favorites_by":
            kayato.favorites.by = value
            kayato.favored()
        case "version":
            await kayato.shelf.choose(value["uri"], value["id"])
        case "imprint":
            await kayato.shelf.imprint(value["uri"], value["side"], value["pick"])
        case "spread":
            await kayato.shelf.spread(value["uri"], value["disc"], value["whole"])
        case "dye":
            mix = value["mix"]
            await kayato.shelf.stain(value["uri"], vinyl.say(mix["look"], mix["first"], mix["second"], mix["through"]) if mix else "")
    connection.send_result(msg["id"])


@websocket_api.websocket_command({vol.Required("type"): "kayato/search", vol.Required("words"): vol.All(str, vol.Length(max=200)), vol.Optional("kind", default="album"): vol.In(KINDS)})
@websocket_api.async_response
async def search(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Records in all sources of Music Assistant."""
    connection.send_result(msg["id"], await _kayato(hass).music.search(msg["words"], kind=msg["kind"]))


@websocket_api.websocket_command({vol.Required("type"): "kayato/players"})
@callback
def players(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Players to choose from."""
    connection.send_result(msg["id"], _kayato(hass).music.players())


@websocket_api.websocket_command({vol.Required("type"): "kayato/stand", vol.Required("list"): vol.In(["played", "favorites", "collection", "library", "files"])})
@websocket_api.async_response
async def stand(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """The sleeves in the record stand."""
    connection.send_result(msg["id"], await _kayato(hass).stand(msg["list"]))


NUMBER = vol.All(str, vol.Match(r"^[0-9]{1,12}$"))


@websocket_api.websocket_command({vol.Required("type"): "kayato/match", vol.Required("release"): NUMBER})
@websocket_api.async_response
async def match(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Which album a record of the collection is."""
    connection.send_result(msg["id"], await _kayato(hass).match(msg["release"]))


@websocket_api.websocket_command({vol.Required("type"): "kayato/matched", vol.Required("release"): NUMBER, vol.Required("uri"): vol.All(str, vol.Length(max=500))})
@callback
def matched(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """A hand says which album it is; empty: none."""
    _kayato(hass).collection.set(msg["release"], msg["uri"])
    connection.send_result(msg["id"])


@websocket_api.websocket_command({vol.Required("type"): "kayato/lay", vol.Required("release"): NUMBER})
@websocket_api.async_response
async def lay(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Puts a record of the collection on."""
    connection.send_result(msg["id"], await _kayato(hass).lay(msg["release"]))


@websocket_api.websocket_command({vol.Required("type"): "kayato/titles", vol.Required("uri"): vol.All(str, vol.Length(max=500))})
@websocket_api.async_response
async def titles(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """The titles of a sleeve."""
    connection.send_result(msg["id"], await _kayato(hass).titles(msg["uri"]))


@websocket_api.websocket_command({vol.Required("type"): "kayato/pages", vol.Required("release"): vol.All(str, vol.Length(max=20)), vol.Optional("scans", default=False): bool})
@websocket_api.async_response
async def pages(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """All pictures of a record of the collection."""
    connection.send_result(msg["id"], await _kayato(hass).pages(msg["release"], msg["scans"]))


@websocket_api.websocket_command({vol.Required("type"): "kayato/takes", vol.Required("uri"): vol.All(str, vol.Length(max=500))})
@websocket_api.async_response
async def takes(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """The versions of each picture of a sleeve."""
    connection.send_result(msg["id"], await _kayato(hass).takes(msg["uri"]))


@websocket_api.websocket_command({vol.Required("type"): "kayato/prints", vol.Required("uri"): vol.All(str, vol.Length(max=500)), vol.Optional("quick", default=False): bool})
@websocket_api.async_response
async def prints(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """The pictures that can be on the sides of a record."""
    connection.send_result(msg["id"], await _kayato(hass).shelf.prints(msg["uri"], msg["quick"]))


@websocket_api.websocket_command({vol.Required("type"): "kayato/measure", vol.Required("key"): vol.All(str, vol.Length(max=64))})
@websocket_api.async_response
async def measure(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """How large a picture is where it comes from; None when it cannot be had."""
    pictures = _kayato(hass).pictures
    known = pictures.known(msg["key"])
    connection.send_result(msg["id"], await pictures.measure(known[0]) if known else None)


@websocket_api.websocket_command({vol.Required("type"): "kayato/favorites"})
@callback
def favorites(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """The favorites in the order in which they are shown."""
    kayato = _kayato(hass)
    connection.send_result(msg["id"], {"by": kayato.favorites.by, "list": [{**r, "kind": kind_of(r["uri"]), "image": kayato.pictures.path(r["image"])} for r in kayato.favorites.listed()]})


@websocket_api.websocket_command({
    vol.Required("type"): "kayato/sync", vol.Required("v"): 1, vol.Optional("store", default=""): vol.All(str, vol.Length(max=64)),
    vol.Optional("since", default=0): vol.All(int, vol.Range(min=0)), vol.Optional("changes", default=list): vol.All(list, vol.Length(max=PAGE)),
})
@websocket_api.async_response
async def sync(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Keeps another KAYATO app in step, see docs/sync.md."""
    connection.send_result(msg["id"], await _kayato(hass).hub.sync(msg["store"], msg["since"], msg["changes"]))


@websocket_api.websocket_command({vol.Required("type"): "kayato/versions", vol.Required("uri"): vol.All(str, vol.Length(max=500))})
@websocket_api.async_response
async def versions(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """The pressings of an album, as they are found."""
    kayato, left = _kayato(hass), False

    @callback
    def leave() -> None:
        nonlocal left
        left = True

    connection.subscriptions[msg["id"]] = leave
    connection.send_result(msg["id"])
    async for found in kayato.shelf.versions(msg["uri"]):
        if left:
            return
        connection.send_message(websocket_api.event_message(msg["id"], found))


@websocket_api.websocket_command({vol.Required("type"): "kayato/backdrop", vol.Required("jpg"): vol.Any(None, vol.All(str, vol.Length(max=2_500_000)))})
@websocket_api.async_response
async def backdrop(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """One's own picture behind the turntable on the full screen, a JPEG in base64; None takes it away."""
    await _kayato(hass).set_backdrop(msg["jpg"])
    connection.send_result(msg["id"])


@websocket_api.websocket_command({vol.Required("type"): "kayato/logo", vol.Required("png"): vol.Any(None, vol.All(str, vol.Length(max=2_000_000)))})
@websocket_api.require_admin
@websocket_api.async_response
async def logo(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Another logo for all cards, a PNG in base64; None brings KAYATO's back."""
    await _kayato(hass).set_logo(msg["png"])
    connection.send_result(msg["id"])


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
            pictures = _kayato(self.hass).pictures
        except HomeAssistantError:
            return web.Response(status=HTTPStatus.NOT_FOUND)
        if own := next((g for g in pictures.given.values() if g[0] == key), None):
            return web.Response(body=own[2], content_type=own[1], headers={"Cache-Control": "private, max-age=86400", "X-Content-Type-Options": "nosniff"})
        if not (known := pictures.known(key)):
            return web.Response(status=HTTPStatus.NOT_FOUND)
        if "full" in request.query and not known[1]:
            known = known[0], "full"
        if not (got := await pictures.get(*known)):
            return web.Response(status=HTTPStatus.BAD_GATEWAY)
        # pictures of Discogs must not be kept for longer than six hours
        age = 3600 if is_discogs(known[0]) else 86400
        return web.Response(body=got[1], content_type=got[0], headers={"Cache-Control": f"private, max-age={age}", "X-Content-Type-Options": "nosniff"})


class SoundView(HomeAssistantView):
    """The noise of the groove for Music Assistant, which cannot sign in: a part of the address is the secret."""

    url = f"/api/{DOMAIN}/sound/{{key}}/{{name}}.wav"
    name = f"api:{DOMAIN}:sound"
    requires_auth = False

    def __init__(self, hass: HomeAssistant) -> None:
        """Remembers Home Assistant."""
        self.hass = hass

    async def get(self, request: web.Request, key: str, name: str) -> web.StreamResponse:
        """`groove` is the silence before the music, `needle` the noise, which never ends."""
        try:
            sound = _kayato(self.hass).sound
        except HomeAssistantError:
            return web.Response(status=HTTPStatus.NOT_FOUND)
        if not compare_digest(key.encode(), sound.key.encode()) or name not in ("groove", "needle"):
            return web.Response(status=HTTPStatus.NOT_FOUND)
        if name == "groove":
            return web.Response(body=noises.silence(LEAD_IN), content_type="audio/wav")
        lands = sound.lands()
        await sound.ready()
        response = web.StreamResponse(headers={"Content-Type": "audio/wav", "Cache-Control": "no-store"})
        await response.prepare(request)
        with suppress(ConnectionResetError):
            await response.write(noises.wav(None))
            for turn in noises.stream(int(sound.tone.noise), lands):
                # what is not wanted yet waits here
                for at in range(0, len(turn), 1 << 16):
                    await response.write(turn[at : at + (1 << 16)])
        return response


@callback
def register(hass: HomeAssistant) -> None:
    """Once for the life of Home Assistant."""
    for command in (subscribe, do, search, players, stand, match, matched, lay, titles, pages, takes, prints, measure, favorites, sync, versions, logo, backdrop):
        websocket_api.async_register_command(hass, command)
    hass.http.register_view(CoverView(hass))
    hass.http.register_view(SoundView(hass))
