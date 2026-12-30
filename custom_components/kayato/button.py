"""What is done once: turn the record over, take it off, say that the sound is there."""

from __future__ import annotations

from collections.abc import Callable

from homeassistant.components.button import ButtonEntity
from homeassistant.const import EntityCategory
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from . import KayatoEntry
from .entity import Part
from .stack import Stack

DOES: dict[str, Callable[[Stack], None]] = {"turn_over": Stack.turn, "take_off": Stack.off, "next_title": lambda s: s.step(1), "previous_title": lambda s: s.step(-1), "heard": Stack.heard}


async def async_setup_entry(hass: HomeAssistant, entry: KayatoEntry, add: AddConfigEntryEntitiesCallback) -> None:
    """One for each."""
    add(Button(entry, key) for key in DOES)


class Button(Part, ButtonEntity):
    """A hand's work."""

    def __init__(self, entry: KayatoEntry, key: str) -> None:
        """`key` is one of DOES."""
        super().__init__(entry, key)
        self._does = DOES[key]
        if key == "heard":
            self._attr_entity_category = EntityCategory.CONFIG

    def look(self) -> None:
        """A button has no state."""

    async def async_press(self) -> None:
        """Does it."""
        self._does(self.stack)
