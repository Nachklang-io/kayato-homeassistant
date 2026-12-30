"""The turntable as a media player, for the usual cards, for voices and for scenes."""

from __future__ import annotations

from datetime import datetime
from typing import Any

from homeassistant.components.media_player import MediaPlayerEntity, MediaPlayerEntityFeature, MediaPlayerState, MediaType
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.util.dt import utc_from_timestamp

from . import KayatoEntry
from .entity import Part

F = MediaPlayerEntityFeature


async def async_setup_entry(hass: HomeAssistant, entry: KayatoEntry, add: AddConfigEntryEntitiesCallback) -> None:
    """There is one."""
    add([Player(entry, "player")])


class Player(Part, MediaPlayerEntity):
    """PLAY leads the arm, PAUSE lifts it, STOP brings it home."""

    _attr_name = None
    _attr_media_content_type = MediaType.MUSIC
    _attr_supported_features = F.PLAY | F.PAUSE | F.STOP | F.NEXT_TRACK | F.PREVIOUS_TRACK | F.SEEK | F.VOLUME_SET | F.VOLUME_STEP | F.PLAY_MEDIA

    def _cut(self) -> tuple[Any, float]:
        side = self.stack.groove()
        if not side or self.stack.phase not in ("lead", "play", "hand"):
            return None, 0.0
        i, into = side.find(self.stack.place())
        return side.cuts[i], into

    @property
    def state(self) -> MediaPlayerState:
        """What the arm does."""
        s = self.stack
        if s.phase == "lead":
            return MediaPlayerState.BUFFERING
        if s.phase in ("play", "hand"):
            return MediaPlayerState.PAUSED if s.cue_up or s.phase == "hand" else MediaPlayerState.PLAYING
        return MediaPlayerState.IDLE

    @property
    def volume_level(self) -> float | None:
        """Of the speakers."""
        return self.stack.volume if self.stack.player else None

    @property
    def media_title(self) -> str | None:
        """The title under the needle, or the album at rest."""
        cut = self._cut()[0]
        return cut.title if cut else self.media_album_name

    @property
    def media_artist(self) -> str | None:
        """Of the album."""
        return self.stack.record.artist if self.stack.record else None

    @property
    def media_album_name(self) -> str | None:
        """What is on the platter."""
        return self.stack.record.name if self.stack.record else None

    @property
    def media_duration(self) -> int | None:
        """Of the title."""
        cut = self._cut()[0]
        return round(cut.secs) if cut else None

    @property
    def media_position(self) -> int | None:
        """In the title."""
        cut, into = self._cut()
        return round(into) if cut else None

    @property
    def media_position_updated_at(self) -> datetime | None:
        """Always just now."""
        return utc_from_timestamp(self.stack.clock()) if self._cut()[0] else None

    @property
    def media_image_url(self) -> str | None:
        """The sleeve."""
        return self.stack.record.image if self.stack.record else None

    def look(self) -> Any:
        """The place in the title only when it jumps."""
        s, cut = self.stack, self._cut()
        begun = round((s.clock() if s.runs else 0) - cut[1]) // 2 if cut[0] else None
        return self.state, self.volume_level, self.media_title, self.media_album_name, self.media_image_url, begun

    async def async_media_play(self) -> None:
        """Lowers the arm where it is, or leads it over the record."""
        if self.stack.phase == "play" and self.stack.cue_up:
            self.stack.set_cue(False)
        elif not self.stack.started:
            self.stack.set_cue(False)
            self.stack.press_start()

    async def async_media_pause(self) -> None:
        """Lifts it."""
        self.stack.set_cue(True)

    async def async_media_stop(self) -> None:
        """Brings it home."""
        self.stack.stop()

    async def async_media_next_track(self) -> None:
        """The next title."""
        self.stack.step(1)

    async def async_media_previous_track(self) -> None:
        """This one again, or the one before."""
        self.stack.step(-1)

    async def async_media_seek(self, position: float) -> None:
        """A place in the title."""
        if cut := self._cut()[0]:
            self.stack.start(cut.at + position)

    async def async_set_volume_level(self, volume: float) -> None:
        """Up to the limit."""
        self.stack.set_volume(volume)

    async def async_play_media(self, media_type: MediaType | str, media_id: str, **kwargs: Any) -> None:
        """Puts an album on and plays it: an address in Music Assistant, or words to search for."""
        await (self.kayato.put(media_id) if "://" in media_id else self.kayato.put_words(media_id))
        self.stack.start()
