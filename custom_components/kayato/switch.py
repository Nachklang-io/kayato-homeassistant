"""The keys that stay down, and the hearts of the record and the title."""

from __future__ import annotations

from collections.abc import Callable
from typing import Any

from homeassistant.components.switch import SwitchEntity
from homeassistant.const import EntityCategory
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from . import KayatoEntry
from .entity import Part
from .stack import Stack

KEYS: dict[str, tuple[Callable[[Stack], bool], Callable[[Stack, bool], None]]] = {
    "start": (lambda s: s.started, lambda s, on: (s.press_start() if on != s.started else None)),
    "cue": (lambda s: s.cue_up, lambda s, on: s.set_cue(on)),
    "print": (lambda s: s.print, lambda s, on: s.set_print(on)),
}


async def async_setup_entry(hass: HomeAssistant, entry: KayatoEntry, add: AddConfigEntryEntitiesCallback) -> None:
    """One for each key."""
    add([*(Key(entry, key) for key in KEYS), Heart(entry, "favorite"), Heart(entry, "favorite_title"), Needle(entry, "needle_sound")])


class Key(Part, SwitchEntity):
    """A key."""

    def __init__(self, entry: KayatoEntry, key: str) -> None:
        """`key` is one of KEYS."""
        super().__init__(entry, key)
        self._get, self._set = KEYS[key]

    @property
    def is_on(self) -> bool:
        """It is down."""
        return self._get(self.stack)

    def look(self) -> bool:
        """The state."""
        return self.is_on

    async def async_turn_on(self, **_: Any) -> None:
        """Presses it."""
        self._set(self.stack, True)

    async def async_turn_off(self, **_: Any) -> None:
        """Lets it out."""
        self._set(self.stack, False)


class Heart(Part, SwitchEntity):
    """The record on the platter, or the title under the needle, is a favorite."""

    def _uri(self) -> str | None:
        if self.translation_key == "favorite":
            return self.stack.record.uri if self.stack.record else None
        side = self.stack.groove()
        return side.cuts[side.find(self.stack.place())[0]].uri if side and self.stack.phase == "play" else None

    @property
    def available(self) -> bool:
        """Only when something is there."""
        return self._uri() is not None

    @property
    def is_on(self) -> bool:
        """It is one."""
        uri = self._uri()
        return uri is not None and uri in self.kayato.favorites

    def look(self) -> tuple[bool, bool]:
        """The state."""
        return self.available, self.is_on

    async def _favor(self, on: bool) -> None:
        if uri := self._uri():
            await self.kayato.favor(uri, on)

    async def async_turn_on(self, **_: Any) -> None:
        """Adds it."""
        await self._favor(True)

    async def async_turn_off(self, **_: Any) -> None:
        """Takes it out."""
        await self._favor(False)


class Needle(Part, SwitchEntity):
    """The needle can be heard when it comes down."""

    _attr_entity_category = EntityCategory.CONFIG

    @property
    def is_on(self) -> bool:
        """It can."""
        return self.kayato.sound.tone.needle

    def look(self) -> bool:
        """The state."""
        return self.is_on

    async def async_turn_on(self, **_: Any) -> None:
        """From the next landing on."""
        self.kayato.tune("needle", True)

    async def async_turn_off(self, **_: Any) -> None:
        """No longer."""
        self.kayato.tune("needle", False)
