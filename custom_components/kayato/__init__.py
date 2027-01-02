"""KAYATO: a turntable on the dashboard that plays records through Music Assistant."""

from __future__ import annotations

import asyncio
import logging
import time
from base64 import b64decode
from collections.abc import Callable
from dataclasses import asdict
from datetime import timedelta
from pathlib import Path
from typing import Any

import voluptuous as vol
from homeassistant.components.frontend import add_extra_js_url
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import EVENT_HOMEASSISTANT_STOP, Platform
from homeassistant.core import Event, HomeAssistant, ServiceCall, callback
from homeassistant.exceptions import ConfigEntryNotReady, HomeAssistantError
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.event import async_call_later, async_track_time_interval
from homeassistant.helpers.storage import Store
from homeassistant.helpers.typing import ConfigType
from homeassistant.loader import async_get_integration

from . import api, look
from .archive import is_archive, is_discogs
from .collection import PREFIX, Collection
from .const import CONF_ARCHIVES, CONF_COLLECTION, CONF_KEY, CONF_LIMIT, CONF_PLAYER, CONF_USER, DOMAIN, FILES, MUSIC, VERSION
from .favorites import Favorites, kind_of
from .finder import Barred, Finder, Gone
from .hub import Hub
from .music import Music
from .pictures import Pictures
from .shelf import STORE, Shelf
from .sound import Sound
from .stack import Stack
from .sync import Ids

PLATFORMS = [Platform.BUTTON, Platform.COVER, Platform.MEDIA_PLAYER, Platform.NUMBER, Platform.SELECT, Platform.SENSOR, Platform.SWITCH]
CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)
_LOGGER = logging.getLogger(__name__)
type KayatoEntry = ConfigEntry[Kayato]


class Kayato:
    """The turntable with everything around it."""

    def __init__(self, hass: HomeAssistant, entry: KayatoEntry) -> None:
        """Nothing sounds yet."""
        self.hass, self.entry = hass, entry
        session = async_get_clientsession(hass)
        self.pictures = Pictures(session)
        self.ids = Ids()
        # how often the library has changed, and the timer that says so
        self.albums = 0
        self._filling: Callable[[], None] | None = None
        self.music = Music(hass, self.pictures, self.ids)
        self.finder = Finder(session, self.pictures, lambda: entry.options.get(CONF_KEY, "").strip())
        self.shelf = Shelf(self.music, self.finder, self.pictures, self._found, lambda: entry.options.get(CONF_ARCHIVES, True))
        self.stack = Stack(self.music, time.time, self._changed, entry.options.get(CONF_LIMIT, 60) / 100)
        self.sound = self.music.sound = Sound(hass, lambda: self.music.mass, self._tuned)
        self._sounds: Store[dict[str, Any]] = Store(hass, 1, f"{DOMAIN}.sound")
        self._trouble = ""
        self._later: asyncio.TimerHandle | None = None
        self._store: Store[dict[str, Any]] = Store(hass, 1, DOMAIN)
        self._sleeves: Store[dict[str, Any]] = Store(hass, 1, STORE)
        self._logos: Store[dict[str, str]] = Store(hass, 1, f"{DOMAIN}.logo")
        self.logo: str | None = None
        self._backdrops: Store[dict[str, str]] = Store(hass, 1, f"{DOMAIN}.backdrop")
        self.backdrop: str | None = None
        self.collection = Collection(self.finder, lambda words: self.music.search(words, 25), self._collected)
        self._matches: Store[dict[str, Any]] = Store(hass, 1, f"{DOMAIN}.collection")
        self.favorites = Favorites(self.ids.key, lambda: self.ids.count)
        self.hub = Hub(self, self.ids)
        self.shelf.born = self.hub.born
        self._ledger: Store[dict[str, Any]] = Store(hass, 1, f"{DOMAIN}.sync")
        self._hearts: Store[dict[str, Any]] = Store(hass, 1, f"{DOMAIN}.favorites")
        self._watchers: list[Callable[[], None]] = []
        self._first = entry.options.get(CONF_PLAYER)
        self._was: dict[str, Any] | None = None
        # how often the favorites have changed
        self.hearts = 0

    async def start(self) -> None:
        """Puts back what was on the turntable."""
        if sleeves := await self._sleeves.async_load():
            self.shelf.restore(sleeves)
        if matches := await self._matches.async_load():
            self.collection.restore(matches)
        self.options()
        if hearts := await self._hearts.async_load():
            self.favorites.restore(hearts)
        none = {t for t, there in (("favorite", hearts), ("order", hearts), ("played", sleeves), ("choice", sleeves), ("match", matches)) if not there}
        self.hub.start(await self._ledger.async_load(), none)
        if logo := await self._logos.async_load():
            self.logo = self.pictures.give(b64decode(logo["png"]))
        if backdrop := await self._backdrops.async_load():
            self.backdrop = self.pictures.give(b64decode(backdrop["jpg"]), "backdrop", "image/jpeg")
        if sound := await self._sounds.async_load():
            self.sound.restore(sound)
        self.stack.runs_in = self.sound.tone.runs_in
        if data := await self._store.async_load():
            self.stack.restore(data)
        else:
            self.stack.player = self._first
        if self.stack.player and (level := self.music.level(self.stack.player)) is not None:
            self.stack.volume = level

    @callback
    def options(self) -> None:
        """The options about the collection."""
        o = self.entry.options
        on, user = bool(o.get(CONF_COLLECTION) and o.get(CONF_KEY, "").strip()), o.get(CONF_USER, "").strip()
        self.collection.setup(on, user)

    @callback
    def _collected(self) -> None:
        """Something about the collection is new."""
        self._matches.async_delay_save(self.collection.saved, 3)
        self.hub.see()
        self._changed()

    @callback
    def _tuned(self) -> None:
        """Something about the sound is another now."""
        self._sounds.async_delay_save(self.sound.saved, 1)
        if self.sound.trouble != self._trouble:
            self._trouble = self.sound.trouble
            if self._trouble:
                self.stack.say(self._trouble)
        self._changed()

    @callback
    def tune(self, name: str, value: float | bool) -> None:
        """Changes the tone. The player begins anew for it, but only when the hand has come to rest."""
        if not self.sound.set(name, value):
            return
        if self._later:
            self._later.cancel()
        self._later = self.hass.loop.call_later(0.7, self._retune)
        self._tuned()

    @callback
    def _retune(self) -> None:
        self._later = None
        self.stack.retune(self.sound.tone.runs_in)

    async def allow_noise(self) -> None:
        """Lets the player be sent one continuous stream."""
        if self.stack.player and (p := self.music.player(self.stack.player)):
            await self.sound.allow(p.player_id)
            self._retune()

    @callback
    def _found(self, uri: str) -> None:
        """Something about an album is new."""
        self.shelved()
        if self.stack.record and self.stack.record.uri == uri:
            self.hass.async_create_task(self._anew(uri))

    @callback
    def shelved(self) -> None:
        """Something in the stand is new."""
        self._sleeves.async_delay_save(self.shelf.saved, 5)
        self.hub.see()
        self._changed()

    @callback
    def keep(self) -> None:
        """Something that other apps want to know is new."""
        self._ledger.async_delay_save(self.hub.ledger.saved, 4)

    async def _anew(self, uri: str) -> None:
        try:
            record = await self.shelf.again(uri)
        except Exception as e:  # noqa: BLE001  Music Assistant is away: the record stays as it is
            _LOGGER.debug("%s", e)
            return
        if record:
            self.stack.press_anew(record)

    @callback
    def tend(self, _now: Any = None) -> None:
        """Asks anew for what is seen and has become too old."""
        if self._watchers:
            self.collection.tend()
            self.shelf.tend(self.stack.record and self.stack.record.uri)

    @callback
    def _changed(self) -> None:
        saved = self.stack.saved()
        if saved != self._was:
            self._was = saved
            self._store.async_delay_save(self.stack.saved, 5)
        for send in list(self._watchers):
            send()

    @callback
    def watch(self, send: Callable[[], None]) -> Callable[[], None]:
        """Calls `send` after every change."""
        self._watchers.append(send)
        return lambda: self._watchers.remove(send)

    def state(self) -> dict[str, Any]:
        """For the cards."""
        state = self.stack.state()
        if state["record"] and self.stack.record:
            r = self.stack.record
            state["record"] |= {"image": self.pictures.path(r.image), **self.shelf.worn(r.uri, self.stack.side >> 1, r.size)}
            state["record"] |= {"favorite": r.uri in self.favorites, "spotify": self.ids.of(r.uri), "own": self.ids.own(r.uri)}
        if state["groove"]:
            for cut in state["groove"]["cuts"]:
                cut["favorite"] = cut["uri"] in self.favorites
        state["version"] = VERSION
        state["tone"], state["trouble"] = asdict(self.sound.tone), self.sound.trouble
        state["collection"] = self.collection.state()
        state["shelf"], state["logo"], state["backdrop"], state["favorites"] = self.shelf.count, self.logo, self.backdrop, self.hearts
        state["sync"] = self.hub.ledger.rev
        state["files"], state["albums"] = bool(self.music.own()), self.albums
        return state

    @callback
    def sourced(self) -> None:
        """Music Assistant has other sources than before."""
        self._changed()

    @callback
    def filled(self) -> None:
        """Albums came into the library or left it; many at once are told once."""
        if self._filling:
            return

        @callback
        def told(_now: Any) -> None:
            self._filling = None
            self.albums += 1
            self._changed()

        self._filling = async_call_later(self.hass, 5, told)

    @callback
    def favored(self) -> None:
        """The favorites have changed."""
        self.hearts += 1
        self._hearts.async_delay_save(self.favorites.saved, 2)
        self.hub.see()
        self._changed()

    async def favor(self, uri: str, on: bool) -> None:
        """Makes an album, a playlist or a song a favorite, or no longer."""
        if not on:
            self.favorites.drop(uri)
        elif uri not in self.favorites:
            row = await self.music.about(uri)
            r = self.stack.record
            if not row["image"] and r and any(c.uri == uri for s in r.sides for c in s.cuts):
                row["image"] = r.image
            if not self.favorites.add(row):
                raise HomeAssistantError(translation_domain=DOMAIN, translation_key="too_many")
        self.favored()

    def _sleeve(self, a: dict[str, Any], image: str | None) -> dict[str, Any]:
        known = self.shelf.sleeves.get(a["uri"])
        shown = self.shelf.show(known) if known else {
            **{k: a[k] for k in ("uri", "name", "artist", "year")}, "size": 17 if kind_of(a["uri"]) == "track" else 30, "pages": [image] if image else [], "small": a.get("small"),
            "pick": "", "discogs": "", "busy": False, "played": False,
        }
        return {**shown, "favorite": a["uri"] in self.favorites, "spotify": self.ids.of(a["uri"]), "own": self.ids.own(a["uri"])}

    async def stand(self, which: str) -> list[dict[str, Any]]:
        """The sleeves of a list: those put on last, the favorites, the library, or the user's own records."""
        self.shelf.tend()
        if which == "collection":
            return self._owned() if self.collection.on else []
        if which == "favorites":
            return [self._sleeve({**r, "small": self.pictures.path(r["image"], "small")}, self.pictures.path(r["image"])) for r in self.favorites.listed()]
        if which in ("library", "files"):
            return [self._sleeve(a, a["image"]) for a in await self.music.library(which == "files")]
        return [{**self.shelf.show(s), "favorite": s.uri in self.favorites, "spotify": self.ids.of(s.uri), "own": self.ids.own(s.uri)} for s in self.shelf.row()]

    def _owned(self) -> list[dict[str, Any]]:
        """The user's records at Discogs."""
        out = []
        for o in self.collection.listed():
            uri = self.collection.match(o.id)
            out.append({
                "favorite": bool(uri) and uri in self.favorites, "unsure": o.id in self.collection.unsure,
                "uri": PREFIX + o.id, "id": o.id, "name": o.name, "artist": o.artist, "year": o.year, "size": o.size, "note": o.note,
                "pages": self._paths(self.collection.pages(o.id) or [o.pic]), "small": self.pictures.path(o.pic, "small"),
                "pick": "", "discogs": o.id, "busy": False, "played": False, "spotify": self.ids.of(uri or ""), "own": self.ids.own(uri or ""), "match": uri or "", "missing": uri == "",
            })
        return out

    def _paths(self, pics: list[str]) -> list[str]:
        return [p for x in pics if (p := self.pictures.path(x))]

    async def pages(self, id_: str, scans: bool = False) -> list[str]:
        """All pictures of a record of the collection, with `scans` the large ones of the archive where there are any."""
        of = self.collection.scans if scans and self.entry.options.get(CONF_ARCHIVES, True) else self.collection.open
        try:
            return self._paths(await of(id_))
        except (LookupError, Gone, Barred):
            raise HomeAssistantError(translation_domain=DOMAIN, translation_key="not_found") from None

    async def takes(self, uri: str) -> list[list[dict[str, str]]]:
        """For each picture of a sleeve all versions of it that there are, with where they come from."""
        asks = self.entry.options.get(CONF_ARCHIVES, True)
        if uri.startswith(PREFIX):
            id_ = uri.removeprefix(PREFIX)
            o = self.collection.records.get(id_)
            pics, discogs, own = self.collection.pages(id_) or ([o.pic] if o and o.pic else []), id_, None
            if album := self.collection.match(id_):
                try:
                    own = (await self.music.about(album))["image"]
                except Exception:  # noqa: BLE001  whatever the music service has: it is only one version less
                    own = None
        else:
            pics, discogs, own = self.shelf.raw(uri)
        found = await self.finder.takes(pics, discogs, own) if asks else [list(dict.fromkeys([p, own] if own and not i else [p])) for i, p in enumerate(pics)]
        return [[{"src": at, "from": "archive" if is_archive(x) else "discogs" if is_discogs(x) else "music"} for x in row if (at := self.pictures.path(x))] for row in found]

    async def match(self, id_: str) -> dict[str, Any]:
        """Which album a record of the collection is; what it could be when that is not sure."""
        try:
            uri, ask = await self.collection.look(id_)
        except LookupError:
            raise HomeAssistantError(translation_domain=DOMAIN, translation_key="not_found") from None
        return {"uri": uri, "ask": ask or None}

    async def lay(self, id_: str) -> dict[str, Any]:
        """Puts a record of the collection on, in the pressing that the user has."""
        found = await self.match(id_)
        if found["ask"]:
            return found
        if not found["uri"]:
            raise HomeAssistantError(translation_domain=DOMAIN, translation_key="no_music")
        await self.shelf.choose(found["uri"], id_)
        # its colour and its sides should be there when it comes into sight
        await self.shelf.settle(found["uri"], 6)
        await self.put(found["uri"])
        return found

    async def titles(self, uri: str) -> list[dict[str, Any]]:
        """What stands on the back of a sleeve."""
        if uri.startswith(PREFIX):
            try:
                return [{"side": p.side, "title": p.name, "secs": p.secs} for p in await self.finder.titles(uri.removeprefix(PREFIX))]
            except (Gone, Barred):
                raise HomeAssistantError(translation_domain=DOMAIN, translation_key="not_found") from None
        return [{"side": f"{chr(65 + n % 26)}{i + 1}", "title": c.title, "secs": c.secs} for n, s in enumerate((await self.shelf.pressed(uri)).sides) for i, c in enumerate(s.cuts)]

    async def set_logo(self, png: str | None) -> None:
        """Another logo on everything; None brings KAYATO's back."""
        if png is None:
            self.logo = None
            await self._logos.async_remove()
        else:
            try:
                data = b64decode(png, validate=True)
            except ValueError:
                data = b""
            if not data or not await self.hass.async_add_executor_job(look.is_logo, data):
                raise HomeAssistantError(translation_domain=DOMAIN, translation_key="no_logo")
            self.logo = self.pictures.give(data)
            await self._logos.async_save({"png": png})
        self._changed()

    async def set_backdrop(self, jpg: str | None) -> None:
        """One's own picture behind the turntable on the full screen; None takes it away."""
        if jpg is None:
            self.backdrop = None
            self.pictures.given.pop("backdrop", None)
            await self._backdrops.async_remove()
        else:
            try:
                data = b64decode(jpg, validate=True)
            except ValueError:
                data = b""
            if not data or not await self.hass.async_add_executor_job(look.is_backdrop, data):
                raise HomeAssistantError(translation_domain=DOMAIN, translation_key="no_backdrop")
            self.backdrop = self.pictures.give(data, "backdrop", "image/jpeg")
            await self._backdrops.async_save({"jpg": jpg})
        self._changed()

    async def put(self, uri: str) -> None:
        """Fetches an album and lays it on."""
        self.stack.put(await self.shelf.record(uri))

    async def put_words(self, words: str) -> None:
        """Lays on the first album that is found."""
        found = await self.music.search(words, 5)
        if not found:
            raise HomeAssistantError(translation_domain=DOMAIN, translation_key="not_found")
        await self.put(found[0]["uri"])

    @callback
    def choose(self, player: str) -> None:
        """The loudspeakers."""
        if not self.music.player(player):
            raise HomeAssistantError(translation_domain=DOMAIN, translation_key="no_player")
        self.stack.set_player(player, self.music.level(player))

    async def close(self) -> None:
        """Silence."""
        if self._later:
            self._later.cancel()
        if self._filling:
            self._filling()
        await self.stack.close()
        await self.sound.close()
        await self._sounds.async_save(self.sound.saved())
        await self.collection.close()
        await self.hub.close()
        self.hub.see()
        await self._ledger.async_save(self.hub.ledger.saved())
        await self._matches.async_save(self.collection.saved())
        await self.shelf.close()
        await self._store.async_save(self.stack.saved())
        await self._sleeves.async_save(self.shelf.saved())
        await self._hearts.async_save(self.favorites.saved())


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """The parts that stay for as long as Home Assistant runs."""
    api.register(hass)
    version = (await async_get_integration(hass, DOMAIN)).version
    await hass.http.async_register_static_paths([StaticPathConfig(FILES, str(Path(__file__).parent / "frontend"), True)])
    add_extra_js_url(hass, f"{FILES}/kayato-card.js?v={version}")

    def service(name: str, does: Callable[[Kayato, dict[str, Any]], Any], fields: dict[Any, Any] | None = None) -> None:
        async def call(c: ServiceCall) -> None:
            entries = hass.config_entries.async_loaded_entries(DOMAIN)
            if not entries:
                raise HomeAssistantError(translation_domain=DOMAIN, translation_key="not_set_up")
            done = does(entries[0].runtime_data, c.data)
            if done is not None:
                await done

        hass.services.async_register(DOMAIN, name, call, vol.Schema(fields or {}))

    service("put_record", lambda k, d: k.put(d["uri"]) if "uri" in d else k.put_words(d["search"]), vol.Any({vol.Required("uri"): cv.string}, {vol.Required("search"): cv.string}))
    service("take_off", lambda k, d: k.stack.off())
    service("turn_over", lambda k, d: k.stack.turn())
    service("start", lambda k, d: k.stack.start())
    service("stop", lambda k, d: k.stack.stop())
    service("cue", lambda k, d: k.stack.set_cue(d["up"]), {vol.Required("up"): cv.boolean})
    service("cover", lambda k, d: k.stack.set_lid(d["open"]), {vol.Required("open"): cv.boolean})
    service("choose_player", lambda k, d: k.choose(d["entity_id"]), {vol.Required("entity_id"): cv.entity_id})
    return True


async def async_setup_entry(hass: HomeAssistant, entry: KayatoEntry) -> bool:
    """Sets the turntable up."""
    if not hass.config_entries.async_loaded_entries(MUSIC):
        raise ConfigEntryNotReady(translation_domain=DOMAIN, translation_key="no_music_assistant")
    kayato = Kayato(hass, entry)
    await kayato.start()
    entry.runtime_data = kayato

    # Music Assistant's client is a new one after a reload of that integration
    heard: dict[str, Any] = {"mass": None, "stop": None}

    @callback
    def listen(_now: Any = None) -> None:
        try:
            mass = kayato.music.mass
        except HomeAssistantError:
            return
        if mass is not heard["mass"]:
            heard["mass"] = mass
            for player in list(kayato.sound.borrowed):
                if kayato.stack.phase == "rest":  # left behind by a stop in the middle of a record
                    kayato.sound.after(player, 5)
            heard["stop"] = kayato.music.listen(kayato.stack.report, kayato.stack.player_volume, lambda: kayato.stack.player, kayato.sourced, kayato.filled)
            kayato.sourced()

    listen()
    entry.async_on_unload(async_track_time_interval(hass, listen, timedelta(seconds=10)))
    entry.async_on_unload(async_track_time_interval(hass, kayato.tend, timedelta(minutes=20)))
    kayato.shelf.tend(kayato.stack.record and kayato.stack.record.uri)
    entry.async_on_unload(lambda: heard["stop"] and heard["stop"]())

    async def stop(_event: Event) -> None:
        await kayato.close()

    entry.async_on_unload(hass.bus.async_listen_once(EVENT_HOMEASSISTANT_STOP, stop))
    entry.async_on_unload(entry.add_update_listener(_options))
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    return True


async def _options(hass: HomeAssistant, entry: KayatoEntry) -> None:
    entry.runtime_data.stack.limit = entry.options.get(CONF_LIMIT, 60) / 100
    entry.runtime_data.shelf.forget()
    entry.runtime_data.options()
    entry.runtime_data.shelf.tend(entry.runtime_data.stack.record and entry.runtime_data.stack.record.uri)
    entry.runtime_data.stack.say("")


async def async_unload_entry(hass: HomeAssistant, entry: KayatoEntry) -> bool:
    """Takes the turntable away."""
    if done := await hass.config_entries.async_unload_platforms(entry, PLATFORMS):
        await entry.runtime_data.close()
    return done


async def async_remove_entry(hass: HomeAssistant, entry: KayatoEntry) -> None:
    """Forgets the records too."""
    await Store(hass, 1, DOMAIN).async_remove()
    await Store(hass, 1, STORE).async_remove()
    await Store(hass, 1, f"{DOMAIN}.logo").async_remove()
    await Store(hass, 1, f"{DOMAIN}.backdrop").async_remove()
    await Store(hass, 1, f"{DOMAIN}.favorites").async_remove()
    await Store(hass, 1, f"{DOMAIN}.sound").async_remove()
    await Store(hass, 1, f"{DOMAIN}.sync").async_remove()
    await Store(hass, 1, f"{DOMAIN}.collection").async_remove()
