"""KAYATO: a hi-fi stack on the dashboard that plays records through Music Assistant."""

from __future__ import annotations

import time
from collections.abc import Callable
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
from homeassistant.helpers.event import async_track_time_interval
from homeassistant.helpers.storage import Store
from homeassistant.helpers.typing import ConfigType
from homeassistant.loader import async_get_integration

from . import api
from .const import CONF_LIMIT, CONF_PLAYER, DOMAIN, FILES, MUSIC
from .music import Covers, Music
from .stack import Stack

PLATFORMS = [Platform.SENSOR]
CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)
type KayatoEntry = ConfigEntry[Kayato]


class Kayato:
    """The stack with everything around it."""

    def __init__(self, hass: HomeAssistant, entry: KayatoEntry) -> None:
        """Nothing sounds yet."""
        self.hass, self.covers = hass, Covers()
        self.music = Music(hass, self.covers)
        self.stack = Stack(self.music, time.time, self._changed, entry.options.get(CONF_LIMIT, 60) / 100)
        self._store: Store[dict[str, Any]] = Store(hass, 1, DOMAIN)
        self._watchers: list[Callable[[], None]] = []
        self._first = entry.options.get(CONF_PLAYER)
        self._was: dict[str, Any] | None = None

    async def start(self) -> None:
        """Puts back what was on the turntable."""
        if data := await self._store.async_load():
            self.stack.restore(data)
        else:
            self.stack.player = self._first
        if self.stack.player and (level := self.music.level(self.stack.player)) is not None:
            self.stack.volume = level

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
            state["record"]["image"] = self.covers.path(self.stack.record.image)
        return state

    async def put(self, uri: str) -> None:
        """Fetches an album and lays it on."""
        self.stack.put(await self.music.press(uri))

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
        await self.stack.close()
        await self._store.async_save(self.stack.saved())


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
    service("power", lambda k, d: k.stack.set_power(d["on"]), {vol.Required("on"): cv.boolean})
    service("cover", lambda k, d: k.stack.set_lid(d["open"]), {vol.Required("open"): cv.boolean})
    service("choose_player", lambda k, d: k.choose(d["entity_id"]), {vol.Required("entity_id"): cv.entity_id})
    return True


async def async_setup_entry(hass: HomeAssistant, entry: KayatoEntry) -> bool:
    """Sets the stack up."""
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
            heard["stop"] = kayato.music.listen(kayato.stack.report, kayato.stack.player_volume, lambda: kayato.stack.player)

    listen()
    entry.async_on_unload(async_track_time_interval(hass, listen, timedelta(seconds=10)))
    entry.async_on_unload(lambda: heard["stop"] and heard["stop"]())

    async def stop(_event: Event) -> None:
        await kayato.close()

    entry.async_on_unload(hass.bus.async_listen_once(EVENT_HOMEASSISTANT_STOP, stop))
    entry.async_on_unload(entry.add_update_listener(_options))
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    return True


async def _options(hass: HomeAssistant, entry: KayatoEntry) -> None:
    entry.runtime_data.stack.limit = entry.options.get(CONF_LIMIT, 60) / 100
    entry.runtime_data.stack.say("")


async def async_unload_entry(hass: HomeAssistant, entry: KayatoEntry) -> bool:
    """Takes the stack away."""
    if done := await hass.config_entries.async_unload_platforms(entry, PLATFORMS):
        await entry.runtime_data.close()
    return done


async def async_remove_entry(hass: HomeAssistant, entry: KayatoEntry) -> None:
    """Forgets the record too."""
    await Store(hass, 1, DOMAIN).async_remove()
