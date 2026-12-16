# Clips of a big four-legged herbivore that do not travel: idle, graze, alert, horn attack, death.
import math
from anim_lib import Animator, smooth, FPS
from gaits import stand_legs


def _tail(an, A, yaw=0.0, lift=0.0, wave=0.0, ph=0.0):
    n = A['tailBones']
    for i in range(1, n + 1):
        w = i / n
        an.rot('tail%d' % i, ((0, 0, 1), yaw * (0.3 + w) + wave * (0.3 + w) * math.sin(ph - 0.55 * i)),
               ((1, 0, 0), lift if i == 1 else lift * 0.15))


def _body(an, A, z=0.0, pitch=0.0, roll=0.0, sway=0.0, breath=0.0):
    an.move('pelvis', (sway, 0, A['standZ'] + z + 0.012 * breath))
    an.rot('pelvis', ((0, 1, 0), roll))
    an.rot('spine', ((1, 0, 0), A['standPitch'] + pitch), ((0, 1, 0), 0.01 * breath))
    an.rot('chest', ((1, 0, 0), -0.01 * breath))


def idle(A, rig, secs=8.0):
    an = Animator(rig)
    frames = round(secs * FPS)
    an.new_action('idle', frames)
    feet = {'hL': (-0.1, 0.3), 'hR': (0.12, 0.3), 'fL': (0.1, 0.25), 'fR': (-0.08, 0.25)}
    for f in range(frames + 1):
        t = f / FPS; c = 2 * math.pi / secs
        an.reset()
        br = math.sin(c * 3 * t)
        shift = math.sin(c * t + 0.4)
        _body(an, A, sway=0.05 * shift, roll=-0.02 * shift, breath=br)
        look = math.sin(c * t) * 0.7 + math.sin(c * 2 * t + 1.3) * 0.3
        nod = math.sin(c * 2 * t + 0.2)
        snort = math.exp(-((t - secs * 0.62) / 0.12) ** 2)          # one shake of the head
        an.rot('neck1', ((0, 0, 1), 0.12 * look), ((1, 0, 0), 0.05 + 0.03 * nod))
        an.rot('neck2', ((0, 0, 1), 0.1 * look), ((1, 0, 0), 0.02 * nod))
        an.rot('head', ((0, 0, 1), 0.1 * look + 0.06 * snort * math.sin(t * 40)), ((1, 0, 0), 0.04 * nod - 0.05 * snort), ((0, 1, 0), 0.04 * math.sin(c * 2 * t)))
        _tail(an, A, yaw=-0.04 * shift, wave=0.03, ph=c * 2 * t)
        an.update()
        stand_legs(an, A, rig, feet, 0.3)
        an.key(f)


def graze(A, rig, secs=6.0):
    """Head down at the ferns: crops a mouthful with a sideways tug, lifts the head a little and chews."""
    an = Animator(rig)
    frames = round(secs * FPS)
    an.new_action('graze', frames)
    feet = {'hL': (-0.1, 0.3), 'hR': (0.08, 0.3), 'fL': (0.32, 0.45), 'fR': (0.08, 0.4)}
    for f in range(frames + 1):
        t = f / FPS; c = 2 * math.pi / secs
        an.reset()
        br = math.sin(c * 3 * t)
        # two bites per loop: down and tug, then up a little and chew
        cyc = (t / (secs / 2)) % 1.0
        down = smooth(cyc / 0.18) * (1 - smooth((cyc - 0.45) / 0.15)) * 0.8 + 0.2
        tug = math.sin(min(1, max(0, (cyc - 0.25) / 0.15)) * math.pi) * (1 if t < secs / 2 else -1)
        chew = math.sin(t * 2 * math.pi * 2.2) * (1 - down) * 0.5 + 0.5 * math.sin(t * 2 * math.pi * 2.2) * 0.2
        _body(an, A, z=-0.06, pitch=0.1, breath=br, sway=0.02 * math.sin(c * t))
        an.rot('neck1', ((1, 0, 0), 0.32 + 0.12 * down), ((0, 0, 1), 0.05 * math.sin(c * t)))
        an.rot('neck2', ((1, 0, 0), 0.25 + 0.12 * down), ((0, 0, 1), 0.06 * tug))
        an.rot('head', ((1, 0, 0), 0.22 + 0.16 * down + 0.03 * chew), ((0, 0, 1), 0.1 * tug), ((0, 1, 0), 0.06 * tug))
        _tail(an, A, wave=0.035, ph=c * 2 * t, lift=-0.02)
        an.update()
        stand_legs(an, A, rig, feet, 0.3)
        an.key(f)


def alert(A, rig, secs=4.0):
    """Head up high, snorting, looking left and right."""
    an = Animator(rig)
    frames = round(secs * FPS)
    an.new_action('alert', frames)
    feet = {'hL': (-0.12, 0.3), 'hR': (0.12, 0.3), 'fL': (0.12, 0.25), 'fR': (-0.1, 0.25)}
    for f in range(frames + 1):
        t = f / FPS; c = 2 * math.pi / secs
        an.reset()
        br = math.sin(c * 4 * t)
        look = math.sin(c * t) * 0.8 + math.sin(c * 3 * t + 0.5) * 0.2
        snort = sum(math.exp(-((t - s) / 0.08) ** 2) for s in (secs * 0.3, secs * 0.8))
        _body(an, A, z=0.02, pitch=-0.03, breath=br)
        an.rot('neck1', ((1, 0, 0), -0.22 - 0.04 * snort), ((0, 0, 1), 0.16 * look))
        an.rot('neck2', ((1, 0, 0), -0.12), ((0, 0, 1), 0.12 * look))
        an.rot('head', ((1, 0, 0), 0.05 + 0.08 * snort), ((0, 0, 1), 0.12 * look), ((0, 1, 0), 0.05 * math.sin(t * 30) * snort))
        _tail(an, A, lift=0.08, wave=0.02, ph=c * 2 * t)
        an.update()
        stand_legs(an, A, rig, feet, 0.3)
        an.key(f)


def attack(A, rig, secs=1.1):
    """Lowers the horns, lunges forward and tosses the head up."""
    an = Animator(rig)
    frames = round(secs * FPS)
    an.new_action('attack', frames)
    for f in range(frames + 1):
        t = f / FPS
        an.reset()
        lower = smooth(t / 0.3) * (1 - smooth((t - 0.45) / 0.15))
        lunge = smooth((t - 0.25) / 0.2) * (1 - smooth((t - 0.6) / 0.4))
        toss = math.sin(min(1, max(0, (t - 0.42) / 0.3)) * math.pi)
        feet = {'hL': (-0.25, 0.4), 'hR': (0.05, 0.4), 'fL': (0.35 * smooth((t - 0.1) / 0.25), 0.3), 'fR': (-0.05, 0.3)}
        an.move('pelvis', (0, -0.45 * lunge, A['standZ'] - 0.12 * lower - 0.05 * lunge))
        an.rot('spine', ((1, 0, 0), A['standPitch'] + 0.1 * lower - 0.08 * toss))
        an.rot('neck1', ((1, 0, 0), 0.28 * lower - 0.3 * toss))
        an.rot('neck2', ((1, 0, 0), 0.2 * lower - 0.2 * toss))
        an.rot('head', ((1, 0, 0), 0.2 * lower - 0.25 * toss), ((0, 1, 0), 0.12 * toss))
        _tail(an, A, lift=0.1 * lunge)
        an.update()
        stand_legs(an, A, rig, feet, 0.3)
        an.key(f)


def death(A, rig, side, name, secs=2.6):
    """The front legs buckle, the animal sinks onto its chest, rolls onto one side and lies still."""
    an = Animator(rig)
    frames = round(secs * FPS)
    an.new_action(name, frames)
    legs = list(rig['legs'])
    bones = [t + s for t in legs for s in ('_thigh', '_shin', '_meta')]
    held = None; t_fall = 0.7
    feet = {'hL': (0, 0.3), 'hR': (0, 0.3), 'fL': (0.1, 0.3), 'fR': (0.1, 0.3)}
    for f in range(frames + 1):
        t = f / FPS
        an.reset()
        knee = smooth(t / 0.7)
        fall = smooth((t - t_fall) / 0.75)
        bounce = math.sin(min(1, max(0, (t - 1.45) / 0.3)) * math.pi) * 0.05 * (1 - smooth((t - 1.75) / 0.3))
        an.move('pelvis', (0.08 * side * knee, 0, A['standZ'] - 0.25 * knee))
        an.rot('spine', ((1, 0, 0), A['standPitch'] + 0.12 * knee), ((0, 1, 0), 0.06 * side * knee))
        an.rot('neck1', ((1, 0, 0), 0.15 * knee), ((0, 0, 1), 0.15 * side * fall))
        an.rot('neck2', ((1, 0, 0), 0.1 * knee), ((0, 0, 1), 0.1 * side * fall))
        an.rot('head', ((1, 0, 0), 0.12 * knee - 0.1 * fall), ((0, 1, 0), -0.3 * side * fall))
        _tail(an, A, lift=-0.04 * knee, yaw=-0.08 * side * fall)
        an.rot('root', ((0, 1, 0), side * 1.4 * fall))
        an.move('root', (A['rollShift'] * fall, 0, (A['rollLift'] + bounce) * fall))
        an.update()
        if t <= t_fall:
            stand_legs(an, A, rig, feet, 0.3)
            held = {b: an.pb[b].rotation_quaternion.copy() for b in bones}
        else:
            for tag in legs:
                fr = tag.startswith('f')
                s = -1 if fr else 1                         # elbows bend the other way
                limp = {tag + '_thigh': (((1, 0, 0), -0.45 * s), ((0, 1, 0), 0.25 * side)),
                        tag + '_shin': (((1, 0, 0), 0.8 * s),),
                        tag + '_meta': (((1, 0, 0), -0.4 * s),)}
                for b, pairs in limp.items():
                    an.rot(b, *pairs)
                    q = an.pb[b].rotation_quaternion.copy()
                    an.pb[b].rotation_quaternion = held[b].slerp(q, fall)
        an.key(f)
