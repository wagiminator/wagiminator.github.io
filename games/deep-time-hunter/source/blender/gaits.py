# Walking and running cycles for two- and four-legged animals, built on the leg solver in anim_lib.
# Phase p runs 0..1 over one full cycle; each leg has its own offset (0 = touchdown of that leg).
import math
from mathutils import Vector
from anim_lib import Animator, solve_leg, foot_cycle, leg_len, curve, smooth, FPS, F, Z


def _hip_u(an, tag):
    return -an.pb[tag + '_thigh'].head.y


def cycle(A, rig, name, T, v, legs, body, target, passes=3):
    """legs: {tag: dict(off, x, parent, knee, g)}; body(an, p, base) poses everything but the legs.
    target: wanted max leg stretch (hip-ankle distance / (thigh + shin)). Returns the pelvis offset used."""
    an = Animator(rig)
    frames = round(T * FPS)
    base = 0.0
    for it in range(passes + 1):
        final = it == passes
        if final: an.new_action(name, frames)
        worst = 0.0; low = 9.0; at = {}
        for f in range(frames + (1 if final else 0)):
            p = f / frames
            an.reset()
            body(an, p, base)
            an.update()
            for tag, L in legs.items():
                g = L['g']
                u, h, beta, toe = foot_cycle((p - L['off']) % 1.0, g, v, T, L['uMid'], A['ground'])
                st = []
                solve_leg(an, tag, (L['x'], -u, h), beta, toe, L.get('knee', 1), L.get('parent', 'pelvis'), st)
                worst = max(worst, st[0]); low = min(low, st[0])
                ph = (p - L['off']) % 1.0
                at.setdefault(tag, []).append((ph, st[0]))
            if final: an.key(f)
        if not final:
            # lower or raise the body so the legs are as straight as wanted at their longest
            base -= (worst - target) * A['legSum'] * 0.85
    print('%-8s stretch %.3f..%.3f  pelvis %+.3f m' % (name, low, worst, base))
    for tag, a in at.items():
        a.sort()
        duty = legs[tag]['g']['duty']
        pick = lambda x: min(a, key=lambda q: abs(q[0] - x))[1]
        print('   %s touchdown %.3f  mid %.3f  toe-off %.3f  mid-swing %.3f' % (tag, pick(0.0), pick(duty / 2), pick(duty), pick((1 + duty) / 2)))
    return base


def theropod_gait(A, rig, name, T, v, k, only=None, extra=None):
    """k: dict of the gait's numbers (see rex_build.py). only: leg tags to walk on (others are posed by
    extra(an, p), e.g. a hadrosaur's arms folded while it runs on two legs)."""
    an0 = Animator(rig)
    legs = {}
    for tag in (only or rig['legs']):
        off = 0.0 if tag.endswith('R') else 0.5
        tl = leg_len(an0, tag)[3]
        g = dict(duty=k['duty'], tl=tl, heelLift=k['heelLift'], heelOff=k['heelOff'], bTd=k['bTd'], bMid=k['bMid'],
                 bHo=k['bHo'], bTo=k['bTo'], bSw=k['bSw'], curl=k['curl'], lift=k['lift'])
        ml = leg_len(an0, tag)[2]
        uMid = A['legU'][tag] + ml * math.sin(k['bMid']) + k['uOff']
        legs[tag] = dict(off=off, x=A['footx'][tag], g=g, uMid=uMid)
    duty = k['duty']; n = A['tailBones']

    def body(an, p, base):
        ph = 2 * math.pi * (p - duty / 2)              # 0 at mid-stance of the right foot
        b2 = math.cos(2 * ph)                          # twice per cycle
        z = base + (k['bob'] * b2 if k['vault'] else -k['bob'] * b2)
        an.move('pelvis', (-k['sway'] * math.cos(ph), 0, z))
        an.rot('pelvis', ((1, 0, 0), k['lean'] + k['pitch'] * math.cos(2 * ph - 0.6)),
               ((0, 0, 1), -k['yaw'] * math.cos(ph)), ((0, 1, 0), k['roll'] * math.cos(ph)))
        an.rot('spine', ((0, 0, 1), k['yaw'] * 0.35 * math.cos(ph - 0.3)), ((1, 0, 0), -k['lean'] * 0.2))
        an.rot('chest', ((0, 0, 1), k['yaw'] * 0.3 * math.cos(ph - 0.5)), ((1, 0, 0), -k['lean'] * 0.15 + k['chestBob'] * math.cos(2 * ph - 1.0)))
        # tail: lags behind the hips, swings to the side of the standing foot's opposite hip, rises a little when running
        for i in range(1, n + 1):
            w = i / n
            an.rot('tail%d' % i, ((0, 0, 1), k['tailYaw'] * (0.4 + w) * math.cos(ph - 0.7 - 0.45 * i)),
                   ((1, 0, 0), -k['lean'] * (0.5 if i == 1 else 0.1) + k['tailLift'] * (1 if i == 1 else 0.15) + k['tailBob'] * w * math.cos(2 * ph - 1.2 - 0.5 * i)))
        # the head stays steadier than the body: the neck soaks up the bob and the pitch
        hb = -k['headStab'] * (z - base) / 1.6
        an.rot('neck1', ((1, 0, 0), -k['neckUp'] + hb * 0.6 - k['pitch'] * 0.6 * math.cos(2 * ph - 0.6)), ((0, 0, 1), -k['yaw'] * 0.4 * math.cos(ph - 0.8)))
        an.rot('neck2', ((1, 0, 0), -k['neckUp'] * 0.4 + hb * 0.4))
        if 'jaw' in an.pb: an.rot('jaw', ((1, 0, 0), k.get('jaw', 0.005) + k.get('jaw', 0.005) * 0.5 * math.cos(2 * ph)))
        an.rot('head', ((1, 0, 0), k['neckUp'] * 1.1 - k['lean'] * 0.5 + k['headNod'] * math.cos(2 * ph - 1.6)), ((0, 0, 1), -k['yaw'] * 0.3 * math.cos(ph - 1.1)))
        if extra: extra(an, p)

    return cycle(A, rig, name, T, v, legs, body, k['stretch'])


def leg_setup(tag, A=None):
    """Parent bone and knee direction of a leg: front legs hang from the chest, their elbows point back
    (unless the model's front legs are shaped otherwise: A['frontKnee'])."""
    return ('chest', (A or {}).get('frontKnee', -1)) if tag.startswith('f') else ('pelvis', 1)


def stand_legs(an, A, rig, pose, beta0=0.6):
    """Feet planted where `pose` says: {tag: (du, beta)} relative to the neutral stance."""
    for tag in rig['legs']:
        du, beta = pose.get(tag, (0.0, beta0))
        ml = leg_len(an, tag)[2]
        u = A['legU'][tag] + ml * math.sin(beta0) + A.get('uOff', {}).get(tag, 0.0) + du
        parent, knee = leg_setup(tag, A)
        solve_leg(an, tag, (A['footx'][tag], -u, A['ground']), beta, 0.0, knee, parent)


def quad_gait(A, rig, name, T, v, k):
    """Four legs. k['offs'] gives each leg's phase (lateral sequence walk or trot)."""
    an0 = Animator(rig)
    legs = {}
    for tag in rig['legs']:
        parent, knee = leg_setup(tag, A)
        ml = leg_len(an0, tag)[2]
        fr = tag.startswith('f')
        g = dict(duty=k['duty'], tl=0.0, heelLift=0.0, heelOff=0.9, bTd=k['bTd'], bMid=k['bMid'], bHo=k['bHo'],
                 bTo=k['bTo'], bSw=k['bSw'], curl=0.0, lift=k['liftF' if fr else 'liftH'])
        uMid = A['legU'][tag] + ml * math.sin(k['bMid']) + k['uOffF' if fr else 'uOffH']
        legs[tag] = dict(off=k['offs'][tag], x=A['footx'][tag], g=g, uMid=uMid, parent=parent, knee=knee)
    n = A['tailBones']
    offs = k['offs']

    def wave(tag, p):
        """1 at mid-stance of that leg, -1 at mid-swing."""
        return math.cos(2 * math.pi * (p - offs[tag] - k['duty'] / 2))

    def body(an, p, base):
        hb = (wave('hL', p) + wave('hR', p)) * 0.5      # both hind legs: body up at their mid-stance
        fb = (wave('fL', p) + wave('fR', p)) * 0.5
        side_h = (wave('hR', p) - wave('hL', p)) * 0.5  # + when the right hind foot carries the weight
        side_f = (wave('fR', p) - wave('fL', p)) * 0.5
        sgn = 1 if k['vault'] else -1
        an.move('pelvis', (-k['sway'] * side_h, 0, base[0] + sgn * k['bob'] * hb))
        an.rot('pelvis', ((1, 0, 0), k['pitch'] * (fb - hb) * 0.5), ((0, 1, 0), k['roll'] * side_h), ((0, 0, 1), k['yaw'] * side_h))
        an.rot('spine', ((1, 0, 0), base[1] - sgn * k['bob'] * 0.35 * (fb - hb) / 1.5), ((0, 0, 1), -k['yaw'] * 0.5 * side_h))
        an.rot('chest', ((0, 1, 0), k['roll'] * 0.8 * side_f - k['roll'] * side_h), ((0, 0, 1), -k['yaw'] * 0.4 * side_f))
        for i in range(1, n + 1):
            w = i / n
            an.rot('tail%d' % i, ((0, 0, 1), k['tailYaw'] * (0.4 + w) * side_h * 0 + k['tailYaw'] * (0.4 + w) * math.cos(2 * math.pi * (p - offs['hL']) - 0.8 - 0.45 * i)),
                   ((1, 0, 0), k['tailLift'] * (1 if i == 1 else 0.1) + k['tailBob'] * w * math.cos(4 * math.pi * p - 1.0 - 0.5 * i)))
        hd = -k['headStab'] * sgn * k['bob'] * fb / 1.2
        an.rot('neck1', ((1, 0, 0), k['neckDown'] + hd * 0.6), ((0, 0, 1), -k['yaw'] * 0.6 * side_f))
        an.rot('neck2', ((1, 0, 0), k['neckDown'] * 0.5 + hd * 0.4))
        an.rot('head', ((1, 0, 0), k['headDown'] + k['headNod'] * math.cos(4 * math.pi * p - 1.4)), ((0, 0, 1), -k['yaw'] * 0.4 * side_f))

    return quad_cycle(A, rig, name, T, v, legs, body, k['stretch'])


def quad_cycle(A, rig, name, T, v, legs, body, target, passes=4):
    """Like cycle(), with two body settings: hip height (hind legs) and spine pitch (front legs)."""
    an = Animator(rig)
    frames = round(T * FPS)
    base = [0.0, 0.0]
    for it in range(passes + 1):
        final = it == passes
        if final: an.new_action(name, frames)
        worst = {'h': 0.0, 'f': 0.0}; low = 9.0; at = {}
        for f in range(frames + (1 if final else 0)):
            p = f / frames
            an.reset()
            body(an, p, base)
            an.update()
            for tag, L in legs.items():
                u, h, beta, toe = foot_cycle((p - L['off']) % 1.0, L['g'], v, T, L['uMid'], A['ground'])
                st = []
                solve_leg(an, tag, (L['x'], -u, h), beta, 0.0, L['knee'], L['parent'], st)
                worst[tag[0]] = max(worst[tag[0]], st[0]); low = min(low, st[0])
                at.setdefault(tag, []).append(((p - L['off']) % 1.0, st[0]))
            if final: an.key(f)
        if not final:
            base[0] -= (worst['h'] - target) * A['legSumH'] * 0.85
            # front legs too long: tip the front down (positive pitch lowers the chest)
            base[1] += (worst['f'] - target) * A['legSumF'] * 0.85 / A['bodyLen']
    print('%-8s stretch hind %.3f front %.3f low %.3f  pelvis %+.3f m  spine %+.3f rad' % (name, worst['h'], worst['f'], low, base[0], base[1]))
    for tag, a in sorted(at.items()):
        a.sort(); duty = legs[tag]['g']['duty']
        pick = lambda x: min(a, key=lambda q: abs(q[0] - x))[1]
        print('   %s touchdown %.3f  mid %.3f  lift-off %.3f  mid-swing %.3f' % (tag, pick(0.0), pick(duty / 2), pick(duty), pick((1 + duty) / 2)))
    return base
