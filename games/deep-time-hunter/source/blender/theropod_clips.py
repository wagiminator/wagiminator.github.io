# Clips of a big theropod that do not travel: idle, roar, bite, death.
import math
from mathutils import Quaternion, Vector
from anim_lib import Animator, smooth, FPS, solve_leg, leg_len
from gaits import stand_legs


def _tail(an, A, yaw=0.0, lift=0.0, wave=0.0, t=0.0, speed=1.0):
    n = A['tailBones']
    for i in range(1, n + 1):
        w = i / n
        an.rot('tail%d' % i, ((0, 0, 1), yaw * (0.3 + w) + wave * (0.3 + w) * math.sin(t * speed - 0.55 * i)),
               ((1, 0, 0), (lift if i == 1 else lift * 0.2)))


def idle(A, rig, name='idle', secs=8.0):
    """Standing: breathing, weight shifting from foot to foot, looking around, tail swaying slowly."""
    an = Animator(rig)
    frames = round(secs * FPS)
    an.new_action(name, frames)
    feet = {'hR': (0.45, 0.62), 'hL': (-0.25, 0.55)}
    for f in range(frames + 1):
        t = f / FPS; c = 2 * math.pi / secs
        an.reset()
        br = math.sin(c * 4 * t)                                   # four breaths per loop
        shift = math.sin(c * t) * 0.7 + math.sin(c * 2 * t + 0.8) * 0.3
        an.move('pelvis', (0.12 * shift, 0.03 * math.sin(c * 2 * t), A['standZ'] + 0.025 * br - 0.02 * abs(shift)))
        an.rot('pelvis', ((0, 1, 0), -0.025 * shift), ((1, 0, 0), 0.015 * math.sin(c * 2 * t + 1.0)), ((0, 0, 1), 0.03 * math.sin(c * t + 0.5)))
        an.rot('spine', ((1, 0, 0), -0.01 * br))
        an.rot('chest', ((1, 0, 0), -0.02 * br), ((0, 1, 0), 0.015 * shift))
        look = math.sin(c * t + 0.3) * 0.8 + math.sin(c * 3 * t + 2.0) * 0.25
        nod = math.sin(c * 2 * t + 0.4)
        an.rot('neck1', ((0, 0, 1), 0.13 * look), ((1, 0, 0), 0.04 * nod + 0.01 * br))
        an.rot('neck2', ((0, 0, 1), 0.11 * look), ((1, 0, 0), 0.03 * nod))
        an.rot('head', ((0, 0, 1), 0.14 * look), ((1, 0, 0), -0.05 * nod), ((0, 1, 0), 0.05 * math.sin(c * 3 * t)))
        _tail(an, A, yaw=-0.03 * shift, lift=0.01 * br, wave=0.035, t=c * 2 * t, speed=1.0)
        (an.pb.get('jaw') is not None) and an.rot('jaw', ((1, 0, 0), 0.008 + 0.015 * max(0, br)))
        an.update()
        stand_legs(an, A, rig, feet)
        an.key(f)


def roar(A, rig, secs=2.6):
    """Draws itself up, then thrusts the head forward and shakes it while roaring."""
    an = Animator(rig)
    frames = round(secs * FPS)
    an.new_action('roar', frames)
    feet = {'hR': (0.55, 0.62), 'hL': (-0.35, 0.52)}
    for f in range(frames + 1):
        t = f / FPS
        an.reset()
        up = smooth(t / 0.55) * (1 - smooth((t - 0.65) / 0.35))
        thrust = smooth((t - 0.6) / 0.3) * (1 - smooth((t - 2.0) / 0.55))
        shake = (math.sin(t * 23) * 0.6 + math.sin(t * 37) * 0.4) * 0.045 * thrust
        an.move('pelvis', (0, 0.12 * up - 0.3 * thrust, A['standZ'] + 0.06 * up - 0.14 * thrust))
        an.rot('pelvis', ((1, 0, 0), -0.1 * up + 0.08 * thrust))
        an.rot('spine', ((1, 0, 0), -0.03 * up + 0.03 * thrust))
        an.rot('chest', ((1, 0, 0), -0.08 * up + 0.07 * thrust))
        an.rot('neck1', ((1, 0, 0), -0.32 * up + 0.22 * thrust), ((0, 0, 1), shake))
        an.rot('neck2', ((1, 0, 0), -0.22 * up + 0.12 * thrust), ((0, 0, 1), shake * 0.8))
        an.rot('head', ((1, 0, 0), -0.25 * up - 0.14 * thrust), ((0, 0, 1), shake * 1.4), ((0, 1, 0), shake * 0.8))
        _tail(an, A, lift=0.06 * up - 0.02 * thrust, wave=0.05 * thrust, t=t, speed=7)
        (an.pb.get('jaw') is not None) and an.rot('jaw', ((1, 0, 0), 0.08 * up + 0.48 * thrust + 0.025 * math.sin(t * 31) * thrust))
        an.update()
        stand_legs(an, A, rig, feet)
        an.key(f)


def attack(A, rig, secs=1.1):
    """Coils back, lunges with the head low and the jaws to the side, then recovers."""
    an = Animator(rig)
    frames = round(secs * FPS)
    an.new_action('attack', frames)
    for f in range(frames + 1):
        t = f / FPS
        an.reset()
        wind = smooth(t / 0.25) * (1 - smooth((t - 0.25) / 0.12))
        lunge = smooth((t - 0.25) / 0.16) * (1 - smooth((t - 0.6) / 0.45))
        feet = {'hR': (0.75 * smooth((t - 0.2) / 0.2), 0.62), 'hL': (-0.3, 0.45 - 0.25 * lunge)}
        an.move('pelvis', (0, 0.25 * wind - 1.0 * lunge, A['standZ'] + 0.04 * wind - 0.32 * lunge))
        an.rot('pelvis', ((1, 0, 0), -0.07 * wind + 0.14 * lunge))
        an.rot('spine', ((1, 0, 0), 0.03 * lunge))
        an.rot('chest', ((1, 0, 0), -0.08 * wind + 0.1 * lunge))
        an.rot('neck1', ((1, 0, 0), -0.32 * wind + 0.34 * lunge), ((0, 0, 1), 0.08 * lunge))
        an.rot('neck2', ((1, 0, 0), -0.16 * wind + 0.18 * lunge))
        an.rot('head', ((1, 0, 0), -0.22 * wind + 0.22 * lunge), ((0, 1, 0), 0.25 * lunge), ((0, 0, 1), 0.07 * math.sin(t * 30) * lunge))
        _tail(an, A, lift=0.06 * wind - 0.05 * lunge, yaw=-0.06 * lunge)
        gape = smooth(t / 0.3) * (1 - smooth((t - 0.38) / 0.08))          # wide open, then the jaws slam shut
        (an.pb.get('jaw') is not None) and an.rot('jaw', ((1, 0, 0), 0.55 * gape + 0.06 * smooth((t - 0.7) / 0.3)))
        an.update()
        stand_legs(an, A, rig, feet)
        an.key(f)


def death(A, rig, side, name, secs=2.6):
    """Staggers, the legs give way, the body falls onto one side, kicks once and lies still."""
    an = Animator(rig)
    frames = round(secs * FPS)
    an.new_action(name, frames)
    legs = list(rig['legs'])
    feet = {'hR': (0.3, 0.6), 'hL': (-0.2, 0.6)}
    leg_bones = [t + s for t in legs for s in ('_thigh', '_shin', '_meta', '_toe') if t + s in an.pb]
    held = None
    t_fall = 0.6
    for f in range(frames + 1):
        t = f / FPS
        an.reset()
        buckle = smooth(t / 0.75)
        fall = smooth((t - t_fall) / 0.75)
        bounce = math.sin(min(1, max(0, (t - 1.35) / 0.3)) * math.pi) * 0.07 * (1 - smooth((t - 1.65) / 0.3))
        stagger = math.sin(t * 9) * 0.05 * (1 - smooth(t / 0.6))
        an.move('pelvis', (stagger + 0.15 * side * buckle, 0, A['standZ'] - 0.55 * buckle))
        an.rot('pelvis', ((1, 0, 0), 0.1 * buckle), ((0, 1, 0), 0.08 * side * buckle))
        an.rot('spine', ((1, 0, 0), 0.04 * buckle))
        an.rot('neck1', ((1, 0, 0), 0.18 * buckle + 0.08 * fall), ((0, 0, 1), 0.14 * side * fall))
        an.rot('neck2', ((1, 0, 0), 0.1 * buckle), ((0, 0, 1), 0.1 * side * fall))
        an.rot('head', ((1, 0, 0), 0.12 * buckle - 0.1 * fall), ((0, 0, 1), 0.1 * side * fall), ((0, 1, 0), -0.25 * side * fall))
        _tail(an, A, lift=0.05 * buckle * (1 - fall) - 0.03 * fall, yaw=-0.06 * side * fall)
        an.rot('root', ((0, 1, 0), side * 1.45 * fall))
        (an.pb.get('jaw') is not None) and an.rot('jaw', ((1, 0, 0), 0.12 * buckle + 0.15 * fall))
        an.move('root', (A['rollShift'] * fall, 0, (A['rollLift'] + bounce) * fall))
        an.update()
        if t <= t_fall:
            stand_legs(an, A, rig, feet)
            held = {b: an.pb[b].rotation_quaternion.copy() for b in leg_bones}
        else:
            # the legs go limp: from the last standing pose to bent, the upper leg falls over the lower one
            for tag in legs:
                up = tag == A['upLeg'][side]
                kick = math.sin(min(1, max(0, (t - 1.7) / 0.45)) * math.pi) * (0.35 if up else 0.0)
                ab = A['limp'][side][1 if up else 0]          # sideways angle of the thigh (found by measuring)
                limp = {
                    tag + '_thigh': (((1, 0, 0), -0.55 - kick), ((0, 1, 0), ab)),
                    tag + '_shin': (((1, 0, 0), 0.95 + kick * 0.6), ((0, 1, 0), ab * 0.3)),
                    tag + '_meta': (((1, 0, 0), -0.55 - kick * 0.3),),
                    tag + '_toe': (((1, 0, 0), 0.5),),
                }
                for b, pairs in limp.items():
                    if b not in an.pb: continue
                    an.rot(b, *pairs)
                    q = an.pb[b].rotation_quaternion.copy()
                    an.pb[b].rotation_quaternion = held[b].slerp(q, fall)
        an.key(f)
