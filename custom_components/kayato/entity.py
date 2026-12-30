"""What all entities of the turntable have in common."""

from __future__ import annotations

from typing import Any

from homeassistant.core import callback
from homeassistant.helpers.device_registry import DeviceEntryType, DeviceInfo
from homeassistant.helpers.entity import Entity

from . import Kayato, KayatoEntry
from .const import DOMAIN

LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"


class Part(Entity):
    """Writes its state only when `look` gives something new: the turntable tells of every little thing."""

    _attr_has_entity_name = True
    _attr_should_poll = False

    def __init__(self, entry: KayatoEntry, key: str) -> None:
        """`key` names it in the translations."""
        self.kayato: Kayato = entry.runtime_data
        self.stack = self.kayato.stack
        self._attr_translation_key = key
        self._attr_unique_id = f"{entry.entry_id}_{key}"
        self._attr_device_info = DeviceInfo(identifiers={(DOMAIN, entry.entry_id)}, name="KAYATO", manufacturer="KAYATO", model="PL-333", entry_type=DeviceEntryType.SERVICE)
        self._was: Any = None

    def look(self) -> Any:
        """Everything that the state is made of."""
        raise NotImplementedError

    async def async_added_to_hass(self) -> None:
        """Follows the turntable."""
        self.async_on_remove(self.kayato.watch(self._news))

    @callback
    def _news(self) -> None:
        now = self.look()
        if now != self._was:
            self._was = now
            self.async_write_ha_state()
