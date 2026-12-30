"""The tonearm's place on the record, and the volume."""

from __future__ import annotations

from homeassistant.components.number import NumberEntity, NumberMode
from homeassistant.const import PERCENTAGE
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from . import KayatoEntry
from .entity import Part


async def async_setup_entry(hass: HomeAssistant, entry: KayatoEntry, add: AddConfigEntryEntitiesCallback) -> None:
    """Two."""
    add([Tonearm(entry, "tonearm"), Volume(entry, "volume")])


class _Number(Part, NumberEntity):
    _attr_native_unit_of_measurement = PERCENTAGE
    _attr_native_min_value = 0
    _attr_native_step = 1
    _attr_mode = NumberMode.SLIDER

    def look(self) -> tuple[float | None, float, bool]:
        """The state."""
        return self.native_value, self.native_max_value, self.available


class Tonearm(_Number):
    """How far the needle is on its way through the side; a new value leads the arm there."""

    _attr_native_max_value = 100

    @property
    def available(self) -> bool:
        """There is a record."""
        return self.stack.groove() is not None

    @property
    def native_value(self) -> float | None:
        """In percent of the side; none while the arm is on its rest."""
        side = self.stack.groove()
        return round(100 * self.stack.place() / side.secs) if side and self.stack.phase in ("lead", "play", "hand") else None

    async def async_set_native_value(self, value: float) -> None:
        """Leads the arm there."""
        if side := self.stack.groove():
            self.stack.start(value / 100 * side.secs)


class Volume(_Number):
    """The volume of the speakers."""

    @property
    def available(self) -> bool:
        """There are speakers."""
        return self.stack.player is not None

    @property
    def native_max_value(self) -> float:
        """The limit from the options."""
        return round(self.stack.limit * 100)

    @property
    def native_value(self) -> float:
        """In percent."""
        return round(self.stack.volume * 100)

    async def async_set_native_value(self, value: float) -> None:
        """Turns it."""
        self.stack.set_volume(value / 100)
