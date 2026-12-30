"""The tone arm's geometry and pace, as in card/src/motion.ts: the integration has to know when the needle comes down."""

from __future__ import annotations

from math import cos, hypot, radians, sin

REST = 90.0
# measures from KAYATO's 3D model (card/src/pl333.ts), in millimetres
_HUB, _ARM, _LONG = (169.0, 154.0), (360.0, 63.0), 226.0
LP_R = 146.0
# from the end of the arm's way until the needle is in the groove, and the way up
FALL = 0.88
RISE = 0.33


def needle_radius(yaw: float) -> float:
    """Distance of the needle from the spindle."""
    s, c = sin(radians(yaw)), cos(radians(yaw))
    # along the arm to the head, which stands at 27 degrees, and there to the needle
    hs, hc = sin(radians(27.0)), cos(radians(27.0))
    x, z = _LONG - 22.7 + 25.7 * hc + 10.0 * hs, 25.7 * hs - 10.0 * hc
    return hypot(_ARM[0] + x * c - z * s - _HUB[0], _ARM[1] + x * s + z * c - _HUB[1])


def yaw_for(r: float) -> float:
    """The arm's angle that puts the needle `r` millimetres from the spindle."""
    a, b = REST, 146.0
    for _ in range(24):
        m = (a + b) / 2
        if needle_radius(m) > r:
            a = m
        else:
            b = m
    return (a + b) / 2


def yaw_at(size: int, long: float, sec: float) -> float:
    """The arm's angle over a second of a side; 0 is the edge, where the automatic puts the needle down."""
    if sec <= 0:
        return yaw_for(85.6 if size == 17 else LP_R - 1.6)
    outer, inner = (84.0, 47.0) if size == 17 else (LP_R - 4.0, 57.0)
    return yaw_for(outer - (outer - inner) * min(1.0, sec / max(long, 1.0)))


def travel(start: float, to: float) -> float:
    """Seconds that the drive needs from one angle to the other. It starts and stops gently."""
    far, secs = abs(to - start), 0.0
    while far > 0.01:
        most = min(22.0, 2.5 + far * 6.0) / 120
        far, secs = far - most, secs + 1 / 120
    return secs
