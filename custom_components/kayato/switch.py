"""The keys that stay down: PLAY/STOP, ARM ELEVATION and TITLE."""

from __future__ import annotations

from collections.abc import Callable
from typing import Any

from homeassistant.components.switch import SwitchEntity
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
    add(Key(entry, key) for key in KEYS)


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
