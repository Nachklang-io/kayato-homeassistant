"""Search and playback through Home Assistant's Music Assistant integration."""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass
from typing import TYPE_CHECKING, Any

from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import entity_registry as er

from .const import DOMAIN, MUSIC
from .favorites import kind_of
from .finder import Ask
from .pictures import Pictures
from .record import Track
from .sound import REST, Sound, is_groove
from .stack import Report
from .sync import Ids, own_of

if TYPE_CHECKING:
    from music_assistant_client import MusicAssistantClient

# titles of a playlist that are pressed; more would be a very tall pile of records
MOST = 300
# sources whose music is somebody's own: a folder, and servers for such
OWN = ("filesystem", "webdav", "jellyfin", "plex", "emby", "opensubsonic", "audiobookshelf", "ibroadcast", "feiniu_music")
# albums of the library that are shown, and how many are asked for at once
ALL, SOME = 5000, 500


@dataclass
class Album:
    """An album with everything that its source knows of it."""

    uri: str
    year: int | None
    image: str | None
    ask: Ask


class Music:
    """The titles come from any source of Music Assistant and sound on any of its players."""

    def __init__(self, hass: HomeAssistant, pictures: Pictures, ids: Ids) -> None:
        """Nothing is connected before it is needed: Music Assistant may start later."""
        self.hass, self.pictures, self.ids = hass, pictures, ids
        self._sides: dict[str, tuple[list[str], bool]] = {}
        self.sound: Sound | None = None

    @property
    def mass(self) -> MusicAssistantClient:
        """The client that Home Assistant's integration keeps connected."""
        for entry in self.hass.config_entries.async_entries(MUSIC):
            if entry.state is ConfigEntryState.LOADED:
                return entry.runtime_data.mass
        raise HomeAssistantError(translation_domain=DOMAIN, translation_key="no_music_assistant")

    def there(self) -> bool:
        """It can be asked."""
        try:
            return bool(self.mass.providers)
        except HomeAssistantError:
            return False

    def has_spotify(self) -> bool:
        """Spotify is one of its sources."""
        return self.there() and any(p.domain == "spotify" for p in self.mass.providers)

    def _spotify(self, a: Any) -> str:
        """The number at Spotify of an album, a playlist or a song; it is remembered."""
        found = next((m.item_id for m in getattr(a, "provider_mappings", None) or () if m.provider_domain == "spotify"), "")
        self.ids.note(a.uri, found)
        if a.media_type in ("album", "track") and any(m.provider_domain.startswith(OWN) for m in getattr(a, "provider_mappings", None) or ()):
            self.ids.note_own(a.uri, own_of(", ".join(x.name for x in getattr(a, "artists", None) or []), a.name))
        return found

    def own(self) -> list[str]:
        """The sources with somebody's own files."""
        return [p.instance_id for p in self.mass.providers if p.domain.startswith(OWN)] if self.there() else []

    async def library(self, own: bool = False) -> list[dict[str, Any]]:
        """All albums of the library, or only those that are there as files; the newest first."""
        out: dict[str, dict[str, Any]] = {}
        sources = self.own() if own else []
        # without a source to ask for, Music Assistant would give the whole library
        if own and not sources:
            return []
        for at in range(0, ALL, SOME):
            found = await self.mass.music.get_library_albums(limit=SOME, offset=at, order_by="timestamp_added_desc", **({"provider": sources} if own else {}))
            out |= {a["uri"]: a for a in map(self._album, found)}
            if len(found) < SOME:
                break
        return list(out.values())

    @callback
    def listen(self, report: Callable[[Report], None], volume: Callable[[str, float], None], entity: Callable[[], str | None], sources: Callable[[], None], albums: Callable[[], None]) -> Callable[[], None]:
        """Reports the queue of the player that `entity` names, and tells when the sources or the albums of the library are others."""
        from music_assistant_models.enums import EventType  # noqa: PLC0415  comes with Music Assistant

        def news(event: Any) -> None:
            if event.event == EventType.PROVIDERS_UPDATED:
                sources()
                return
            # while it reads a source, it is silent about the single albums and tells only when all is read
            if event.event == EventType.MUSIC_SYNC_COMPLETED:
                albums()
                return
            if event.event in (EventType.MEDIA_ITEM_ADDED, EventType.MEDIA_ITEM_DELETED):
                if str(event.object_id).startswith("library://album/"):
                    albums()
                return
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
            report(self._report(name, q, self._runs_in(name)))

        queues = (EventType.QUEUE_UPDATED, EventType.QUEUE_TIME_UPDATED, EventType.PLAYER_UPDATED)
        library = (EventType.PROVIDERS_UPDATED, EventType.MUSIC_SYNC_COMPLETED, EventType.MEDIA_ITEM_ADDED, EventType.MEDIA_ITEM_DELETED)
        return self.mass.subscribe(news, queues + library)

    def _runs_in(self, player: str) -> bool:
        return self._sides.get(player, ([], False))[1]

    @staticmethod
    def _report(player: str, q: Any, runs_in: bool = False) -> Report:
        media = q.current_item and q.current_item.media_item
        # the silent groove lies before the first title and has no number
        index = q.current_index - 1 if runs_in and q.current_index is not None else q.current_index
        return Report(player, q.state == "playing", index, media.uri if media and not (index == -1 and is_groove(media.uri)) else None, q.elapsed_time, q.elapsed_time_last_updated, q.ended)

    async def look(self, player: str) -> Report | None:
        """Where the player is just now."""
        queue = await self.mass.player_queues.get_active_queue(self._queue(self._need(player)))
        return self._report(player, queue, self._runs_in(player)) if queue else None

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

    async def load(self, player: str, uris: list[str], runs_in: bool = False) -> None:
        """Lays a side into the player's queue; if it `runs_in`, with the silent groove before it."""
        from music_assistant_models.enums import QueueOption, RepeatMode  # noqa: PLC0415

        queues, queue = self.mass.player_queues, self._queue(self._need(player))
        now = queues.get(queue)
        await queues.clear(queue)
        if now and now.shuffle_enabled:
            await queues.shuffle(queue, False)
        if now and now.repeat_mode != RepeatMode.OFF:
            await queues.repeat(queue, RepeatMode.OFF)
        await queues.play_media(queue, [self.sound.run_in(), *uris] if runs_in and self.sound else uris, option=QueueOption.ADD)
        self._sides[player] = uris, runs_in

    async def prepare(self, player: str) -> None:
        """The tone, the pitch and the noise."""
        if self.sound:
            p = self._need(player)
            await self.sound.before(p.player_id, self._queue(p))

    async def play(self, player: str, index: int, seek: int, lands: bool = False) -> None:
        """Plays from a title's second; before the first title is the silent groove. `lands`: the needle comes down there."""
        queue = self._queue(self._need(player))
        there = self.mass.player_queues.get(queue)
        uris, runs_in = self._sides.get(player, ([], False))
        if uris and there and there.items < len(uris) + runs_in:  # somebody has emptied it
            await self.load(player, uris, runs_in)
        if self.sound:
            self.sound.land(lands)
        await self.mass.player_queues.play_index(queue, index + runs_in, seek)

    async def pause(self, player: str) -> None:
        """Silence."""
        await self.mass.player_queues.pause(self._queue(self._need(player)))
        self.leave(player)

    @callback
    def leave(self, player: str, taken: bool = False) -> None:
        """The needle is up. If somebody else has taken the player, it is given back at once."""
        if self.sound and (p := self.player(player)):
            self.sound.after(p.player_id, 0 if taken else REST)

    async def volume(self, player: str, level: float) -> None:
        """The volume of the player, or of its group."""
        p = self._need(player)
        if len(p.group_members) > 1:
            await self.mass.players.group_volume(p.player_id, round(level * 100))
        else:
            await self.mass.players.volume_set(p.player_id, round(level * 100))

    # -- records -----------------------------------------------------------------------------------------------------

    def _album(self, a: Any) -> dict[str, Any]:
        self._spotify(a)
        artists = getattr(a, "artists", None) or []
        return {
            "uri": a.uri, "name": a.name, "artist": ", ".join(x.name for x in artists), "year": getattr(a, "year", None),
            "image": self.pictures.path(at := self.mass.get_media_item_image_url(a)), "small": self.pictures.path(at, "small"),
        }

    @staticmethod
    def _titles(tracks: Any) -> list[Track]:
        found = [Track(t.uri, t.name, float(t.duration)) for t in tracks if getattr(t, "available", True) and t.duration]
        if not found:
            raise HomeAssistantError(translation_domain=DOMAIN, translation_key="no_titles")
        return found

    async def search(self, words: str, limit: int = 30, kind: str = "album") -> list[dict[str, Any]]:
        """Albums, playlists or songs by name; without words those of the library."""
        from music_assistant_models.enums import MediaType  # noqa: PLC0415

        if words.strip():
            found = getattr(await self.mass.music.search(words.strip(), [MediaType(kind)], limit), f"{kind}s")
        else:
            of = {"album": self.mass.music.get_library_albums, "playlist": self.mass.music.get_library_playlists, "track": self.mass.music.get_library_tracks}
            found = await of[kind](limit=limit, order_by="timestamp_added_desc")
        out: dict[str, dict[str, Any]] = {}
        for a in found:
            album = self._album(a)
            out.setdefault(album["uri"], album)
        return list(out.values())

    async def about(self, uri: str) -> dict[str, Any]:
        """What a favorite needs to be shown without asking again."""
        a = await self.mass.music.get_item_by_uri(uri)
        if a.media_type != kind_of(uri):
            raise HomeAssistantError(translation_domain=DOMAIN, translation_key="not_found")
        self.ids.note(uri, self._spotify(a))
        self.ids.note_own(uri, self.ids.own(a.uri))
        secs = round(getattr(a, "duration", None) or 0) if a.media_type == "track" else 0
        return {"secs": secs, "uri": uri, "name": a.name, "artist": ", ".join(x.name for x in getattr(a, "artists", None) or []), "year": getattr(a, "year", None), "image": self.mass.get_media_item_image_url(a)}

    async def album(self, uri: str) -> Album:
        """An album with its titles; a playlist or a song is made into one."""
        from music_assistant_models.enums import AlbumType, ExternalID  # noqa: PLC0415

        a = await self.mass.music.get_item_by_uri(uri)
        self.ids.note(uri, spotify := self._spotify(a))
        self.ids.note_own(uri, self.ids.own(a.uri))
        if a.media_type != "album" and a.media_type == kind_of(uri):
            songs = self._titles([a] if a.media_type == "track" else (await self.mass.music.get_playlist_tracks(a.item_id, a.provider))[:MOST])
            return Album(uri, None, self.mass.get_media_item_image_url(a), Ask(a.name, ", ".join(x.name for x in getattr(a, "artists", None) or []), songs, len(songs) == 1, "", "", "", ""))
        if a.media_type != "album":
            raise HomeAssistantError(translation_domain=DOMAIN, translation_key="no_album")
        tracks = await self.mass.music.get_album_tracks(a.item_id, a.provider)
        songs = self._titles(sorted(tracks, key=lambda t: (t.disc_number or 0, t.track_number or 9999, t.sort_name or t.name)))
        codes = dict(a.external_ids)
        return Album(uri, a.year, self.mass.get_media_item_image_url(a), Ask(
            a.name, ", ".join(x.name for x in a.artists), songs, a.album_type == AlbumType.SINGLE and len(songs) <= 4,
            f"https://open.spotify.com/album/{spotify}" if spotify else "", codes.get(ExternalID.BARCODE, ""), codes.get(ExternalID.MB_ALBUM, ""), codes.get(ExternalID.MB_RELEASEGROUP, ""),
        ))
