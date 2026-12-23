"""Timing. Time is in seconds from the start of the shot. Every pose is worked out from its time
alone, so any single picture can be rendered again and comes out the same."""
import math
from mathutils import Vector

TAU = math.tau


def clamp(q, low=0.0, high=1.0):
    return max(low, min(high, q))


CURVES = {
    's': lambda q: q * q * (3 - 2 * q),   # slow, fast, slow: most moves
    'i': lambda q: q * q,                 # gathers speed: things that fall or are thrown
    'o': lambda q: 1 - (1 - q) ** 2,      # arrives gently: hands, lights coming on
    'l': lambda q: q,                     # steady: walking, wheels, camera travel
    'x': lambda q: 0 if q < 1 else 1,     # jumps at the end
    'b': lambda q: 1 + 2.7 * (q - 1) ** 3 + 1.7 * (q - 1) ** 2,   # goes a little too far, comes back
}


def ease(a, b, t, curve='s'):
    """0 before a, 1 after b, a smooth change between them."""
    return CURVES[curve](clamp((t - a) / (b - a)))


def keys(t, *ks):
    """keys(t, (time, value[, curve into this key]), ...). Values are numbers or tuples."""
    if t <= ks[0][0]:
        return ks[0][1]
    for a, b in zip(ks, ks[1:]):
        if t <= b[0]:
            q = CURVES[b[2] if len(b) > 2 else 's']((t - a[0]) / (b[0] - a[0]))
            if isinstance(a[1], (int, float)):
                return a[1] + (b[1] - a[1]) * q
            return tuple(x + (y - x) * q for x, y in zip(a[1], b[1]))
    return ks[-1][1]


def pick(t, *ks):
    """The last choice whose time has come: faces, blinks, anything that swaps in one frame."""
    value = ks[0][1]
    for at, choice in ks:
        if t >= at - 1e-6:
            value = choice
    return value


def ring_down(t, start, amp, freq=3.0, damp=4.0):
    """A shake that dies away: a landing, a bell, a camera after a thud."""
    d = t - start
    return 0.0 if d < 0 else amp * math.exp(-damp * d) * math.sin(TAU * freq * d)


def arc(t, start, end, height):
    """A hop: up and down again under gravity."""
    q = (t - start) / (end - start)
    return 4 * height * q * (1 - q) if 0 < q < 1 else 0.0


def lerp(a, b, q):
    return Vector(a).lerp(Vector(b), q)


def wobble(t, speed=1.0, seed=0.0):
    """Quiet, never-repeating movement in -1..1 for breathing, looking about, hanging things."""
    return .6 * math.sin(speed * t * 2.1 + seed) + .4 * math.sin(speed * t * 3.7 + seed * 2.3)
