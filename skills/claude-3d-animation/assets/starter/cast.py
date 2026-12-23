"""Who and what is in this film. Each shot calls these to build its own fresh copies."""
from kit.all import *


def fox():
    return Figure('fox', tall=1.1, body='coat', girth=.215, legs=.33, head=.185, arms=1.12,
                  fur='#d9702f', muzzle=.7, muzzle_color='#f6ead6', ears='point', ear_inside='#5a2c20', tail='bush',
                  coat='#e8b321', trim='#c98a10', trousers='#3d4a5c', shoes='#2f5d50', gloves='#4a2a20', hair=None,
                  extras=('buttons', 'pockets'), eye=1.1, hair_color='#7a3a1a')


def sheep():
    return Beast('sheep', 'sheep', tall=.62, coat='#efe7da', belly='#5b4a48', points='#5b4a48', eyes='white', spread=.55)


CHARACTERS = [fox, sheep]          # who stands on the character sheet: studio.mjs cast


def land(x, y):
    """The hill everybody stands on."""
    return .10 * x + rolling(x, y, .10) + max(0, y - 3) * .16


class Can:
    """A watering can. Its origin is the top handle, so the hand goes to can.o.location."""

    def __init__(self):
        self.o, m = call(empty(), 'watering can'), paint('#4f8f8b', 'metal')
        lathe(m, [(0, -.28), (.11, -.28), (.115, -.26), (.10, -.07), (.085, -.06), (.075, -.07)], (0, 0, 0), self.o)
        tube(m, smooth_line([(-.07, 0, -.08), (-.05, 0, -.01), (0, 0, 0), (.05, 0, -.01), (.07, 0, -.08)]), .012, self.o)
        tube(m, [(.09, 0, -.24), (.26, 0, -.09)], .018, self.o, taper=(1.3, .8))
        self.rose = empty((.275, 0, -.077), self.o)
        cone(m, (0, 0, -.015), .022, .045, .035, self.rose, (0, .85, 0), sides=20)

    def spout(self):
        return world(self.rose).translation


class LampFlower:
    """Droops at up=0, stands at up=1; petals open and the middle shines."""

    def __init__(self, at):
        self.o, self.n = call(empty(at), 'flower'), 9
        self.stem = tube(paint('#4c8a4a'), self._line(0), .022, self.o)
        for side, z in ((-1, .16), (1, .26)):
            leaf = ball(paint('#5fa257'), (0, side * .10, z), (.05, .13, .012), self.o, (side * .5, 0, .3 * side))
        self.head = call(empty((0, 0, 0), self.o), 'flower head')
        self.petals = []
        for i in range(8):
            joint = empty((0, 0, 0), self.head, (0, 0, i * TAU / 8))
            petal = empty((.05, 0, 0), joint)
            ball(paint('#e4574c'), (.09, 0, 0), (.10, .055, .016), petal, detail=22)
            self.petals.append(petal)
        self.bulb = glow((0, 0, .03), .062, (1, .62, .20), .4, self.head)
        self.light = light('POINT', (0, 0, .12), 0, (1, .60, .25), .10, parent=self.head)

    def _line(self, up):
        points = []
        for i in range(self.n):
            q = i / (self.n - 1)
            bend_over = (1 - up) * q * q
            points.append((.17 * bend_over, 0, .78 * q - .50 * bend_over * q))
        return points

    def pose(self, up, open_, shine):
        line = self._line(up)
        bend(self.stem, line)
        self.head.location = line[-1]
        self.head.rotation_euler = (.62 * up, 2.3 * (1 - up) - .50 * up, 0)      # hangs over, then faces us and the fox
        for petal in self.petals:
            petal.rotation_euler = (0, -1.25 + 1.05 * open_, 0)
        dim(self.bulb, .4 + 9 * shine)
        self.light.data.energy = 45 * shine
