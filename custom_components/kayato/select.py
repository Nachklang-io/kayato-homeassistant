"""What has more than two places: speed, side, title, speakers and favorites."""

from __future__ import annotations

from homeassistant.components.select import SelectEntity
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from . import KayatoEntry
from .entity import LETTERS, Part


async def async_setup_entry(hass: HomeAssistant, entry: KayatoEntry, add: AddConfigEntryEntitiesCallback) -> None:
    """Five."""
    add([Speed(entry, "speed"), Side(entry, "side"), Title(entry, "title"), Speakers(entry, "speakers"), Favorite(entry, "favorite")])


class _Select(Part, SelectEntity):
    def look(self) -> tuple[list[str], str | None]:
        """The state."""
        return self.options, self.current_option


class Speed(_Select):
    """SPEED."""

    _attr_options = ["33", "45"]

    @property
    def current_option(self) -> str:
        """Turns a minute."""
        return "45" if self.stack.fast else "33"

    async def async_select_option(self, option: str) -> None:
        """Presses the key."""
        self.stack.set_fast(option == "45")


class Side(_Select):
    """The side that faces up."""

    @property
    def options(self) -> list[str]:
        """The sides of the album."""
        return list(LETTERS[: len(self.stack.record.sides)]) if self.stack.record else []

    @property
    def current_option(self) -> str | None:
        """Its letter."""
        return LETTERS[self.stack.side % 26] if self.stack.record else None

    async def async_select_option(self, option: str) -> None:
        """Turns the record over, or puts the album's next one on."""
        to = LETTERS.index(option)
        if to == self.stack.side ^ 1:
            self.stack.turn()
        elif to != self.stack.side:
            self.stack.other(to)


class Title(_Select):
    """The title under the needle."""

    @property
    def options(self) -> list[str]:
        """The titles of the side."""
        side = self.stack.groove()
        return [f"{i + 1}. {c.title}" for i, c in enumerate(side.cuts)] if side else []

    @property
    def current_option(self) -> str | None:
        """None while the arm is on its rest."""
        side = self.stack.groove()
        return self.options[side.find(self.stack.place())[0]] if side and self.stack.phase == "play" else None

    async def async_select_option(self, option: str) -> None:
        """Leads the arm to its beginning."""
        i, side = self.options.index(option), self.stack.groove()
        if side:
            self.stack.start(side.cuts[i].at if i else 0.0)


class Speakers(_Select):
    """The player that sounds."""

    def _players(self) -> dict[str, str]:
        """Names and entities; the same name twice gets its entity beside it."""
        try:
            players = self.kayato.music.players()
        except HomeAssistantError:
            return {}
        names = [p["name"] for p in players]
        return {(p["name"] if names.count(p["name"]) == 1 else f"{p['name']} ({p['id']})"): p["id"] for p in players}

    @property
    def options(self) -> list[str]:
        """All players of Music Assistant."""
        return list(self._players())

    @property
    def current_option(self) -> str | None:
        """The chosen one."""
        return next((name for name, id_ in self._players().items() if id_ == self.stack.player), None)

    async def async_select_option(self, option: str) -> None:
        """Chooses it."""
        self.kayato.choose(self._players()[option])


class Favorite(_Select):
    """A favorite for the platter."""

    def _all(self) -> dict[str, str]:
        out: dict[str, str] = {}
        for r in self.kayato.favorites.listed():
            name, n = f"{r['name']} · {r['artist']}" if r["artist"] else r["name"], 2
            whole = name
            while whole in out:
                whole, n = f"{name} ({n})", n + 1
            out[whole] = r["uri"]
        return out

    @property
    def options(self) -> list[str]:
        """All, in the order in which they are shown."""
        return list(self._all())

    @property
    def current_option(self) -> str | None:
        """The one that lies on the platter."""
        r = self.stack.record
        return next((name for name, uri in self._all().items() if r and uri == r.uri), None)

    async def async_select_option(self, option: str) -> None:
        """Puts it on."""
        await self.kayato.put(self._all()[option])
