"""Search and playback through Home Assistant's Music Assistant integration."""

from __future__ import annotations

import hashlib
import secrets
from collections import OrderedDict
from collections.abc import Callable
from typing import TYPE_CHECKING, Any

from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import entity_registry as er

from .const import DOMAIN, MUSIC
from .record import Record, Track, press
from .stack import Report

if TYPE_CHECKING:
    from music_assistant_client import MusicAssistantClient


class Covers:
    """Addresses of the pictures that cards may fetch through Home Assistant. Only pictures that were found get one."""

    def __init__(self) -> None:
        """No pictures yet."""
        self._salt = secrets.token_hex(16)
        self._urls: OrderedDict[str, str] = OrderedDict()

    def path(self, url: str | None) -> str | None:
        """The address for a card."""
        if not url or not url.startswith(("http://", "https://")):
            return None
        key = hashlib.sha256((self._salt + url).encode()).hexdigest()[:32]
        self._urls[key] = url
        self._urls.move_to_end(key)
        while len(self._urls) > 1000:
            self._urls.popitem(last=False)
        return f"/api/{DOMAIN}/cover/{key}"

    def url(self, key: str) -> str | None:
        """The picture's own address."""
        return self._urls.get(key)


class Music:
    """The titles come from any source of Music Assistant and sound on any of its players."""

    def __init__(self, hass: HomeAssistant, covers: Covers) -> None:
        """Nothing is connected before it is needed: Music Assistant may start later."""
        self.hass, self.covers = hass, covers
        self._sides: dict[str, list[str]] = {}

    @property
    def mass(self) -> MusicAssistantClient:
        """The client that Home Assistant's integration keeps connected."""
        for entry in self.hass.config_entries.async_entries(MUSIC):
            if entry.state is ConfigEntryState.LOADED:
                return entry.runtime_data.mass
        raise HomeAssistantError(translation_domain=DOMAIN, translation_key="no_music_assistant")

    @callback
    def listen(self, report: Callable[[Report], None], volume: Callable[[str, float], None], entity: Callable[[], str | None]) -> Callable[[], None]:
        """Reports the queue of the player that `entity` names."""
        from music_assistant_models.enums import EventType  # noqa: PLC0415  comes with Music Assistant

        def news(event: Any) -> None:
            name = entity()
            if not name or not (player := self.player(name)):
                return
            queue = self._queue(player)
            if event.event == EventType.PLAYER_UPDATED:
                if event.object_id == player.player_id and (level := self._level(player)) is not None:
                    volume(name, level)
                return
            if event.object_id != queue or not (q := self.mass.player_queues.get(queue)):
                return
            report(self._report(name, q))

        return self.mass.subscribe(news, (EventType.QUEUE_UPDATED, EventType.QUEUE_TIME_UPDATED, EventType.PLAYER_UPDATED))

    @staticmethod
    def _report(player: str, q: Any) -> Report:
        media = q.current_item and q.current_item.media_item
        return Report(player, q.state == "playing", q.current_index, media.uri if media else None, q.elapsed_time, q.elapsed_time_last_updated, q.ended)

    async def look(self, player: str) -> Report | None:
        """Where the player is just now."""
        queue = await self.mass.player_queues.get_active_queue(self._queue(self._need(player)))
        return self._report(player, queue) if queue else None

    # -- players -----------------------------------------------------------------------------------------------------

    def player(self, entity_id: str) -> Any | None:
        """Music Assistant's player behind an entity."""
        entry = er.async_get(self.hass).async_get(entity_id)
        if not entry or entry.platform != MUSIC:
            return None
        return self.mass.players.get(entry.unique_id)

    def players(self) -> list[dict[str, Any]]:
        """All players that can be chosen."""
        found = []
        for entry in er.async_get(self.hass).entities.values():
            if entry.platform == MUSIC and entry.domain == "media_player" and not entry.disabled_by and (p := self.player(entry.entity_id)):
                found.append({"id": entry.entity_id, "name": entry.name or p.name, "there": p.available})
        return sorted(found, key=lambda p: p["name"].lower())

    def level(self, entity_id: str) -> float | None:
        """Volume of a player, 0 to 1."""
        player = self.player(entity_id)
        return self._level(player) if player else None

    @staticmethod
    def _level(player: Any) -> float | None:
        level = player.group_volume if len(player.group_members) > 1 else player.volume_level
        return None if level is None else level / 100

    @staticmethod
    def _queue(player: Any) -> str:
        """A player in a group plays what the group plays."""
        return player.active_group or player.synced_to or player.player_id

    def _need(self, entity_id: str) -> Any:
        if player := self.player(entity_id):
            return player
        raise HomeAssistantError(translation_domain=DOMAIN, translation_key="no_player")

    async def load(self, player: str, uris: list[str]) -> None:
        """Lays a side into the player's queue."""
        from music_assistant_models.enums import QueueOption, RepeatMode  # noqa: PLC0415

        queues, queue = self.mass.player_queues, self._queue(self._need(player))
        now = queues.get(queue)
        await queues.clear(queue)
        if now and now.shuffle_enabled:
            await queues.shuffle(queue, False)
        if now and now.repeat_mode != RepeatMode.OFF:
            await queues.repeat(queue, RepeatMode.OFF)
        await queues.play_media(queue, uris, option=QueueOption.ADD)
        self._sides[player] = uris

    async def play(self, player: str, index: int, seek: int) -> None:
        """Plays from a title's second."""
        queue = self._queue(self._need(player))
        there = self.mass.player_queues.get(queue)
        uris = self._sides.get(player, [])
        if uris and there and there.items < len(uris):  # somebody has emptied it
            await self.load(player, uris)
        await self.mass.player_queues.play_index(queue, index, seek)

    async def pause(self, player: str) -> None:
        """Silence."""
        await self.mass.player_queues.pause(self._queue(self._need(player)))

    async def volume(self, player: str, level: float) -> None:
        """The volume of the player, or of its group."""
        p = self._need(player)
        if len(p.group_members) > 1:
            await self.mass.players.group_volume(p.player_id, round(level * 100))
        else:
            await self.mass.players.volume_set(p.player_id, round(level * 100))

    # -- records -----------------------------------------------------------------------------------------------------

    def _album(self, a: Any) -> dict[str, Any]:
        artists = getattr(a, "artists", None) or []
        return {
            "uri": a.uri, "name": a.name, "artist": ", ".join(x.name for x in artists), "year": getattr(a, "year", None),
            "image": self.covers.path(self.mass.get_media_item_image_url(a)),
        }

    async def search(self, words: str, limit: int = 30) -> list[dict[str, Any]]:
        """Albums by name; without words those of the library."""
        from music_assistant_models.enums import MediaType  # noqa: PLC0415

        if words.strip():
            found = (await self.mass.music.search(words.strip(), [MediaType.ALBUM], limit)).albums
        else:
            found = await self.mass.music.get_library_albums(limit=limit, order_by="timestamp_added_desc")
        out: dict[str, dict[str, Any]] = {}
        for a in found:
            album = self._album(a)
            out.setdefault(album["uri"], album)
        return list(out.values())

    async def press(self, uri: str) -> Record:
        """An album as a record."""
        album = await self.mass.music.get_item_by_uri(uri)
        if album.media_type != "album":
            raise HomeAssistantError(translation_domain=DOMAIN, translation_key="no_album")
        tracks = await self.mass.music.get_album_tracks(album.item_id, album.provider)
        tracks = sorted((t for t in tracks if getattr(t, "available", True)), key=lambda t: (t.disc_number or 0, t.track_number or 0))
        artist = ", ".join(a.name for a in album.artists)
        try:
            return press(uri, album.name, artist, self.mass.get_media_item_image_url(album), [Track(t.uri, t.name, float(t.duration or 0)) for t in tracks])
        except ValueError as e:
            raise HomeAssistantError(translation_domain=DOMAIN, translation_key="no_titles") from e
