"""The dust cover."""

from __future__ import annotations

from typing import Any

from homeassistant.components.cover import CoverEntity, CoverEntityFeature
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from . import KayatoEntry
from .entity import Part


async def async_setup_entry(hass: HomeAssistant, entry: KayatoEntry, add: AddConfigEntryEntitiesCallback) -> None:
    """There is one."""
    add([DustCover(entry, "dust_cover")])


class DustCover(Part, CoverEntity):
    """Open or shut."""

    _attr_supported_features = CoverEntityFeature.OPEN | CoverEntityFeature.CLOSE

    @property
    def is_closed(self) -> bool:
        """It is shut."""
        return not self.stack.lid

    def look(self) -> bool:
        """The state."""
        return self.is_closed

    async def async_open_cover(self, **_: Any) -> None:
        """Opens it."""
        self.stack.set_lid(True)

    async def async_close_cover(self, **_: Any) -> None:
        """Shuts it."""
        self.stack.set_lid(False)
