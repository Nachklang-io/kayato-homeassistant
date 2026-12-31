"""What the speakers are given, and that they get back what they had."""

import asyncio
import struct
from types import SimpleNamespace

from custom_components.kayato import noises
from custom_components.kayato.sound import Sound, Tone, mixed, unmixed

THEIRS = {"enabled": True, "filters": [{"type": "parametric_eq", "enabled": True}], "input_gain": -3.0, "output_gain": 0.0, "preset_id": "p"}
OFF = {**THEIRS, "enabled": False}


class Mass:
    """Music Assistant with one player."""

    def __init__(self, dsp):
        self.dsp, self.sounds, self.calls = dsp, [], []
        self.q = SimpleNamespace(state="idle", overlay_enabled=False, overlay_source=None, overlay_volume=30)
        self.player_queues = self

    def get(self, _queue):
        return self.q

    async def send_command(self, what, **k):
        self.calls.append(what)
        if what.endswith("dsp/get"):
            return self.dsp
        if what.endswith("dsp/save"):
            self.dsp = k["config"]
        if what.endswith("add_sound"):
            self.sounds.append(k["url"])
        if what.endswith("remove_sound"):
            self.sounds.remove(k["url"])
        if what.endswith("overlay"):
            self.q.overlay_enabled = k["enabled"]
            self.q.overlay_volume = k["volume"]
            if "source" in k:
                self.q.overlay_source = SimpleNamespace(uri=k["source"])
        return None


class Hass:
    async def async_add_executor_job(self, f, *a):
        return f(*a)


def sound(mass, **tone):
    s = Sound(Hass(), lambda: mass, lambda: None)
    s._url = lambda name: f"http://ha/api/kayato/sound/{s.key}/{name}.wav"
    s.tone = Tone(**tone)
    return s


def test_filters_come_and_go():
    ours = Tone(bass=3, pitch=-1.5).filters()
    assert [f["type"] for f in ours] == ["tone_control", "transpose"] and not Tone().filters()
    assert mixed(THEIRS, ours)["filters"] == [*THEIRS["filters"], *ours] and mixed(OFF, ours)["filters"] == ours
    assert unmixed(mixed(THEIRS, ours), THEIRS, ours) == THEIRS and unmixed(mixed(OFF, ours), OFF, ours) == OFF
    # somebody has turned a knob meanwhile: that stays
    now = {**mixed(THEIRS, ours), "input_gain": 2.0}
    assert unmixed(now, THEIRS, ours) == {**now, "filters": THEIRS["filters"], "enabled": True}


def test_everything_is_given_back():
    async def t():
        for before in (THEIRS, OFF):
            m = Mass(before)
            s = sound(m, treble=2, noise=30)
            await s.before("p", "q")
            assert m.dsp != before and m.q.overlay_enabled and m.q.overlay_volume == 100 and len(m.sounds) == 1
            done = len(m.calls)
            await s.before("p", "q")
            assert len(m.calls) == done  # nothing new, nothing asked
            # stopped in the middle: the next start knows it
            again = sound(m)
            again.restore(s.saved())
            again._url = s._url
            again.tone = Tone(pitch=2)
            await again.before("p", "q")
            assert m.dsp["filters"][-1]["semitones"] == 2 and not m.q.overlay_enabled and m.q.overlay_volume == 30
            await again.give_back("p")
            assert m.dsp == before and not again.borrowed
    asyncio.run(t())


def test_nothing_set_nothing_touched():
    async def t():
        m = Mass(OFF)
        s = sound(m)
        await s.before("p", "q")
        assert not m.calls and not s.borrowed
    asyncio.run(t())


def test_values_stay_in_their_range():
    s = sound(Mass(OFF))
    assert s.set("bass", 99) and s.tone.bass == 10 and not s.set("bass", 10)
    assert s.set("pitch", 0.34) and s.tone.pitch == 0.3


def test_noise_begins_loud_enough():
    # Music Assistant waits at the start of a sound until it is louder than -40 dB: silence would hold the music back
    for level, lands in ((0, False), (0, True), (100, False)):
        first = next(iter(noises.stream(level, lands)))
        n = struct.unpack(f"<{2 * 1440}h", first[: 4 * 1440])
        loud = [(sum(x * x for x in n[i : i + 1280]) / 1280) ** 0.5 / 32768 for i in range(0, 1600, 320)]  # as it measures: 20 ms
        assert max(loud) > 0.0126
    assert len(noises.silence(2.0)) > 2 * 2 * noises.RATE
