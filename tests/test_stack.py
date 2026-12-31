"""The stack with a player that takes its time, on a clock that jumps from event to event."""

import asyncio
import selectors

import pytest

from custom_components.kayato import arm
from custom_components.kayato.record import LEAD_IN, Track, press
from custom_components.kayato.stack import Report, Stack

PLAYER = "media_player.test"


class Jump(selectors.SelectSelector):
    """Instead of waiting the clock goes on."""

    now = 0.0

    def select(self, timeout=None):
        if timeout:
            self.now += timeout
        return super().select(0)


class FastLoop(asyncio.SelectorEventLoop):
    def __init__(self):
        self.jump = Jump()
        super().__init__(self.jump)

    def time(self):
        return self.jump.now + 1000.0


class Player:
    """Sounds `slow` seconds after the command."""

    def __init__(self, slow=1.5):
        self.slow, self.calls, self.stack = slow, [], None
        self.uris, self.index, self.base, self.playing = [], 0, 0.0, False
        self.turn = 0
        self.eager = False

    def now(self):
        return asyncio.get_running_loop().time()

    def tell(self, elapsed=None, uri=None, ended=False):
        u = uri or (self.uris[self.index] if self.uris and self.index >= 0 else None)
        self.stack.report(Report(PLAYER, self.playing, self.index, u, self.now() - self.base if elapsed is None else elapsed, self.now(), ended))

    async def load(self, player, uris, runs_in=False):
        self.calls.append(("load", len(uris)))
        self.uris, self.runs_in = uris, runs_in
        await asyncio.sleep(0.3)

    async def prepare(self, player):
        self.calls.append(("prepare",))

    def leave(self, player, taken=False):
        self.calls.append(("leave", taken))

    async def play(self, player, index, seek, lands=False):
        self.lands = lands
        assert index >= 0 or self.runs_in
        self.calls.append(("play", index, seek, round(self.now(), 2)))
        self.turn += 1
        turn = self.turn
        await asyncio.sleep(0.05)

        async def sound():
            await asyncio.sleep(self.slow - 0.05)
            if turn == self.turn:
                self.index, self.base, self.playing = index, self.now() - seek, True
                self.tell()
                await asyncio.sleep(0.75)
                if turn == self.turn:
                    self.tell()
        self.job = asyncio.create_task(sound())

    async def look(self, player):
        if self.eager and not self.playing:  # says that it plays before it sounds
            return Report(PLAYER, True, self.calls[-1][1], None, float(self.calls[-1][2]), self.now())
        return Report(PLAYER, self.playing, self.index, self.uris[self.index] if self.index >= 0 else None, self.now() - self.base if self.playing else 0, self.now())

    async def pause(self, player):
        self.calls.append(("pause",))
        self.turn += 1
        self.playing = False
        self.tell()

    async def volume(self, player, level):
        self.calls.append(("volume", level))


def album(n=6, secs=200.0):
    return press("a://1", "Album", "Band", None, [Track(f"t://{i}", f"Title {i}", secs) for i in range(n)])


def run(test, slow=1.5, **known):
    async def go():
        player = Player(slow)
        s = Stack(player, asyncio.get_running_loop().time, lambda: None)
        player.stack, s.player = s, PLAYER
        s.latency.update(known.get("latency", {}))
        s.put(album())
        await asyncio.sleep(5)
        assert s.phase == "rest" and s.act == "none" and s.record and s.lid
        await test(s, player)
        await s.close()
    with asyncio.Runner(loop_factory=FastLoop) as r:
        r.run(go())


def plays(p):
    return [c for c in p.calls if c[0] == "play"]


def test_sides():
    r = album()
    assert [len(s.cuts) for s in r.sides] == [3, 3] and r.size == 30 and r.sides[0].secs == LEAD_IN + 600
    assert press("", "", "", None, [Track("a", "a", 200), Track("b", "b", 200)]).size == 17
    long = press("", "", "", None, [Track(str(i), "", 300) for i in range(30)])
    assert len(long.sides) == 6 and all(s.secs <= 1682 for s in long.sides) and sum(len(s.cuts) for s in long.sides) == 30
    # one very long title is no reason to press for ever
    assert len(press("", "", "", None, [Track("a", "", 4000), Track("b", "", 100), Track("c", "", 100)]).sides) >= 2
    assert r.from_dict(r.as_dict()) == r


def test_arm_is_the_cards_arm():
    assert arm.yaw_for(144.4) == pytest.approx(116.0464, abs=0.001)
    assert arm.needle_radius(arm.yaw_for(57)) == pytest.approx(57, abs=0.01)


def test_start_hides_what_the_player_needs():
    async def t(s, p):
        s.press_start()
        touch = s.touch
        await asyncio.sleep(12)
        assert s.phase == "play" and s.sound == "on"
        # learned to 1.5 s, the sound comes right two seconds after the touch
        assert s.delay == pytest.approx(0, abs=0.05) and plays(p)[0][3] == pytest.approx(touch + LEAD_IN - 1.5, abs=0.05)
        assert s.place() == pytest.approx(LEAD_IN + p.now() - p.base, abs=0.1)
    run(t, latency={PLAYER: 1.5})


def test_the_groove_sounds_when_the_needle_touches_it():
    async def t(s, p):
        s.retune(True)
        s.press_start()
        touch = s.touch
        await asyncio.sleep(12)
        assert plays(p)[0][1:3] == (-1, 0) and p.lands and s.sound == "on"
        assert plays(p)[0][3] == pytest.approx(touch - 1.5, abs=0.05) and s.delay == pytest.approx(0, abs=0.05)
        assert s.latency[PLAYER] == pytest.approx(1.5, abs=0.05)
        # Music Assistant goes on to the first title
        p.index, p.base = 0, p.base + LEAD_IN
        p.tell()
        assert s.place() == pytest.approx(LEAD_IN + p.now() - p.base, abs=0.1) and s.latency[PLAYER] == pytest.approx(1.5, abs=0.05)
        # another tone: the same place again, but nobody lifts the needle
        here = s.place()
        s.retune(True)
        await asyncio.sleep(6)
        assert s.sound == "on" and not p.lands and s.place() == pytest.approx(here + 6, abs=1.0)  # whole seconds only
        assert plays(p)[-1][1] == 0 and plays(p)[-1][2] == pytest.approx(here - LEAD_IN + 1.5, abs=1.1)
        # without the noise the queue begins with the music again
        s.retune(False)
        await asyncio.sleep(8)
        assert not p.runs_in and s.sound == "on" and s.place() == pytest.approx(LEAD_IN + p.now() - p.base, abs=0.2)
    run(t, latency={PLAYER: 1.5})


def test_a_first_report_from_the_first_title():
    async def t(s, p):
        s.retune(True)
        s.press_start()
        while not plays(p):
            await asyncio.sleep(0.1)
        await asyncio.sleep(1.4)
        p.turn += 1  # the groove has gone by before anything was said
        await asyncio.sleep(3)
        began = p.now() - 3
        p.index, p.base, p.playing = 0, began + LEAD_IN, True
        p.tell()
        assert s.sound == "on" and s.place() == pytest.approx(3, abs=0.1)
    run(t, latency={PLAYER: 1.5})


def test_needle_waits_for_a_slow_player():
    async def t(s, p):
        s.press_start()
        await asyncio.sleep(s.touch - p.now() + 3)
        assert s.sound == "asked" and s.place() == LEAD_IN
        await asyncio.sleep(10)
        assert s.sound == "on" and s.delay == pytest.approx(4, abs=0.1)
        assert s.latency[PLAYER] == pytest.approx(6, abs=0.1)
        assert s.place() == pytest.approx(LEAD_IN + p.now() - p.base, abs=0.1)
    run(t, slow=6)


def test_by_hand():
    async def t(s, p):
        me = object()
        s.take(me)
        s.let_go(object(), 300)  # somebody else has no hold of it
        assert s.phase == "hand"
        await asyncio.sleep(2)
        s.let_go(me, 300.0)
        await asyncio.sleep(5)
        assert plays(p)[-1][1:3] == (1, 98) and s.sound == "on"
        s.take(me)
        await asyncio.sleep(1)
        assert p.calls[-1] == ("pause",) and s.sound == "off"
        s.gone(me)
        await asyncio.sleep(6)
        assert s.phase == "rest" and not s.motor
    run(t)


def test_lift():
    async def t(s, p):
        s.start()
        await asyncio.sleep(20)
        s.set_cue(True)
        at = s.place()
        await asyncio.sleep(30)
        assert s.place() == at and not p.playing
        s.set_cue(False)
        await asyncio.sleep(5)
        assert p.playing and plays(p)[-1][2] == int(at - LEAD_IN)
        # a pause in another app lifts the arm too, a short one between titles does not
        p.playing = False
        p.tell()
        await asyncio.sleep(0.5)
        p.playing = True
        p.tell()
        await asyncio.sleep(3)
        assert not s.cue_up
        p.playing = False
        p.tell()
        await asyncio.sleep(3)
        assert s.cue_up and s.phase == "play"
    run(t)


def test_record_runs_on_without_a_player():
    async def t(s, p):
        s.start()
        await asyncio.sleep(20)
        s.set_player(None)
        at = s.place()
        await asyncio.sleep(60)
        assert s.place() == pytest.approx(at + 60, abs=0.1) and not p.playing
        s.set_player(PLAYER)
        await asyncio.sleep(9)
        assert p.playing and s.place() == pytest.approx(at + 69, abs=1.2)
    run(t)


def test_real_sides_wait_until_the_arm_rests():
    async def t(s, p):
        stock = [Track(f"t://{i}", f"Title {i}", 200.0) for i in range(6)]
        real = press("a://1", "Album", "Band", None, stock, [["t://5", "t://4"], ["t://0"]], (12, 45))
        assert [[c.uri for c in x.cuts] for x in real.sides] == [["t://5", "t://4"], ["t://0"]] and (real.size, real.rpm) == (30, 45.0)
        s.start()
        await asyncio.sleep(20)
        s.press_anew(real)
        assert len(s.groove().cuts) == 3
        s.stop()
        await asyncio.sleep(12)
        assert s.record == real and s.fast and s.act == "none"
        s.start()
        await asyncio.sleep(12)
        assert p.uris == ["t://5", "t://4"] and s.sound == "on"
        # it is not another record's turn
        s.press_anew(press("a://2", "Else", "Band", None, stock))
        s.stop()
        await asyncio.sleep(12)
        assert s.record == real
    run(t)


def test_steps_from_title_to_title():
    async def t(s, p):
        s.step(1)
        await asyncio.sleep(15)
        assert s.phase == "play" and plays(p)[-1][1] == 0
        s.step(1)
        await asyncio.sleep(15)
        assert plays(p)[-1][1] == 1 and s.state()["cut"] == 1
        s.step(-1)
        await asyncio.sleep(15)
        assert plays(p)[-1][1] == 1
        s.step(-1)
        s.step(1)
        assert s.phase == "lead"
    run(t)


def test_side_ends_and_is_turned():
    async def t(s, p):
        s.start()
        await asyncio.sleep(20)
        p.index, p.base = 1, p.now()
        p.tell()
        assert s.place() == pytest.approx(202, abs=0.1) and s.state()["cut"] == 1
        p.index, p.base = 2, p.now() - 199
        p.tell()
        await asyncio.sleep(1)
        p.playing = False
        p.tell(200, ended=True)
        await asyncio.sleep(8)
        assert s.phase == "rest"
        s.turn()
        assert s.side == 1
        s.press_start()  # the hand is still busy
        await asyncio.sleep(15)
        assert s.phase == "play" and p.uris[0] == "t://3" and s.sound == "on"
        s.off()
        await asyncio.sleep(10)
        assert s.record is None and s.phase == "rest"
    run(t)


def test_someone_else_takes_the_player():
    async def t(s, p):
        s.start()
        await asyncio.sleep(20)
        n = len(p.calls)
        p.tell(uri="other://song")
        await asyncio.sleep(6)
        assert s.phase == "rest" and s.note == "taken" and p.calls[n:] == [("leave", True)]
        s.start()
        await asyncio.sleep(12)
        assert ("load", 3) in p.calls[n:] and s.sound == "on"
    run(t)


@pytest.mark.parametrize("soon", [True, False])
def test_ear(soon):
    async def t(s, p):
        s.start()
        await asyncio.sleep(s.touch - p.now() + LEAD_IN + 0.3)
        if soon:  # before the player has said anything
            assert s.sound == "asked"
        else:
            await asyncio.sleep(0.7)
        s.heard()
        await asyncio.sleep(3)
        late = 0.1 if soon else 0.8
        assert s.ear[PLAYER] == pytest.approx(late, abs=0.1) and s.lead == pytest.approx(1.5 + late, abs=0.1)
        assert s.delay == pytest.approx(late, abs=0.1)
    run(t, latency={PLAYER: 1.5})


def test_no_sound():
    async def t(s, p):
        s.start()
        await asyncio.sleep(40)
        assert s.note == "no_sound" and s.phase == "play"
    run(t, slow=100)


def test_volume_has_a_limit():
    async def t(s, p):
        s.limit = 0.5
        s.set_volume(0.2)
        s.set_volume(1.0)
        await asyncio.sleep(1)
        assert [c for c in p.calls if c[0] == "volume"] == [("volume", 0.5)]
    run(t)


def test_restart():
    async def t(s, p):
        t2 = Stack(p, s._clock, lambda: None)
        t2.restore(s.saved())
        assert t2.record == s.record and t2.player == PLAYER and t2.phase == "rest"
    run(t)


def test_player_that_boasts():
    async def t(s, p):
        p.eager = True
        s.start()
        await asyncio.sleep(s.touch - p.now() + LEAD_IN + 6)
        assert s.latency[PLAYER] == pytest.approx(3, abs=0.1) and s.delay == pytest.approx(1, abs=0.1)
    run(t, slow=3)


def test_a_late_name_does_not_bring_the_title_back():
    async def t(s, p):
        s.press_start()
        await asyncio.sleep(12)
        s.take(1)
        s.let_go(1, s.groove().cuts[1].at - 6)
        await asyncio.sleep(9)
        p.index, p.base = 1, p.now()
        p.tell()
        assert s.groove().cuts[1].at <= s.place(p.now()) < s.groove().cuts[1].at + 1
        at = s.place(p.now())
        p.index = 0
        p.tell(elapsed=199.0)
        assert abs(s.place(p.now()) - at) < 0.1
    run(t)
