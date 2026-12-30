"""What the turntable does, and how long the sound takes, for automations and for a look at the figures."""

from __future__ import annotations

from typing import Any

from homeassistant.components.sensor import SensorDeviceClass, SensorEntity, SensorStateClass
from homeassistant.const import EntityCategory, UnitOfTime
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from . import KayatoEntry
from .entity import LETTERS, Part


async def async_setup_entry(hass: HomeAssistant, entry: KayatoEntry, add: AddConfigEntryEntitiesCallback) -> None:
    """Two sensors."""
    add([Turntable(entry), Delay(entry)])


class _Part(Part, SensorEntity):
    key = ""

    def __init__(self, entry: KayatoEntry) -> None:
        super().__init__(entry, self.key)

    def look(self) -> Any:
        """Value and attributes."""
        return self.native_value, self.extra_state_attributes


class Turntable(_Part):
    """rest, lead, play, hand or home."""

    key = "turntable"
    _attr_device_class = SensorDeviceClass.ENUM
    _attr_options = ["rest", "lead", "play", "lifted", "hand", "home"]

    @property
    def native_value(self) -> str:
        """Where the arm is."""
        s = self.kayato.stack
        return "lifted" if s.phase == "play" and s.cue_up else s.phase

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        """The record."""
        s, side = self.kayato.stack, self.kayato.stack.groove()
        if not s.record or not side:
            return {}
        return {"record": s.record.name, "artist": s.record.artist, "side": LETTERS[s.side % 26], "title": side.cuts[side.find(s.place())[0]].title if s.phase == "play" else None}


class Delay(_Part):
    """Seconds between the place in the groove and the sound, at the last start."""

    key = "delay"
    _attr_device_class = SensorDeviceClass.DURATION
    _attr_state_class = SensorStateClass.MEASUREMENT
    _attr_native_unit_of_measurement = UnitOfTime.SECONDS
    _attr_suggested_display_precision = 1
    _attr_entity_category = EntityCategory.DIAGNOSTIC

    @property
    def native_value(self) -> float | None:
        """The last figure."""
        delay = self.kayato.stack.delay
        return None if delay is None else round(delay, 2)

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        """How far ahead the player is told."""
        return {"lead": round(self.kayato.stack.lead, 2)}
