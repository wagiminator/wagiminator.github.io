# Keyframed motion for a rigged theropod: the feet are driven by IK targets along stride paths,
# body, tail, neck and head follow with phase delays. Everything is computed in armature space.
import bpy, math
from mathutils import Vector, Quaternion, Matrix

FPS = 30


def smooth(t):
    t = max(0.0, min(1.0, t)); return t * t * (3 - 2 * t)


class Animator:
    def __init__(self, arm):
        self.arm = arm
        self.pb = arm.pose.bones
        self.rest = {b.name: b.matrix_local.copy() for b in arm.data.bones}
        for p in self.pb: p.rotation_mode = 'QUATERNION'

    def new_action(self, name, frames):
        arm = self.arm
        if arm.animation_data is None: arm.animation_data_create()
        act = bpy.data.actions.new(name)
        act.use_fake_user = True
        arm.animation_data.action = act
        self.act = act; self.frames = frames
        bpy.context.scene.frame_start = 0; bpy.context.scene.frame_end = frames
        return act

    def reset(self):
        for p in self.pb:
            p.location = (0, 0, 0); p.rotation_quaternion = (1, 0, 0, 0); p.scale = (1, 1, 1)

    # rotation given in armature space (axis, angle) applied around the bone's own head
    def rot(self, name, *pairs):
        R = self.rest[name].to_3x3().to_quaternion()
        q = Quaternion()
        for axis, ang in pairs: q = Quaternion(Vector(axis), ang) @ q
        self.pb[name].rotation_quaternion = R.inverted() @ q @ R

    # move a bone by an armature-space offset
    def move(self, name, d):
        R = self.rest[name].to_3x3()
        self.pb[name].location = R.inverted() @ Vector(d)

    # put a (root-parented) IK target at an armature-space position
    def place(self, name, pos, pitch=0.0):
        head = self.rest[name].translation
        self.move(name, Vector(pos) - head)
        if pitch: self.rot(name, ((1, 0, 0), pitch))

    def key(self, frame, names=None):
        for p in self.pb:
            if names and p.name not in names: continue
            p.keyframe_insert('location', frame=frame)
            p.keyframe_insert('rotation_quaternion', frame=frame)

    def update(self):
        bpy.context.view_layer.update()

    def delta(self, name):
        """Current armature-space rotation of a bone relative to its rest orientation."""
        R = self.rest[name].to_3x3()
        return (self.pb[name].matrix.to_3x3() @ R.inverted()).to_quaternion()

    def set_dir(self, name, D_parent, want):
        """Point a bone along an armature-space direction with the smallest local turn. Returns its new delta."""
        R = self.rest[name].to_3x3()
        rest_dir = R.col[1].normalized()
        q = rest_dir.rotation_difference((D_parent.inverted() @ Vector(want)).normalized())
        Rq = R.to_quaternion()
        self.pb[name].rotation_quaternion = Rq.inverted() @ q @ Rq
        return D_parent @ q

    def ik(self, frame, on):
        for p in self.pb:
            for c in p.constraints:
                c.influence = 1.0 if on else 0.0
                c.keyframe_insert('influence', frame=frame)


def foot_path(p, duty, S, lift, uN):
    """Position along the walking direction (u) and height of a foot at cycle phase p."""
    if p < duty:
        s = p / duty
        return uN + S * duty * (0.5 - s), 0.0, 0.0
    s = (p - duty) / (1 - duty)
    e = smooth(s)
    u = uN - S * duty / 2 + S * duty * e
    h = lift * math.sin(math.pi * s) ** 0.8
    pitch = -0.35 * math.sin(math.pi * min(1, s * 1.4)) * lift   # toes hang down while the foot swings
    return u, h, pitch


def gait(A, rig, name, T, speed, duty, lift, crouch, bob, sway, lean, tail_amp, head_stab, neck_fwd):
    """A looping walk or run cycle. Returns the ground speed of the clip in m/s."""
    an = Animator(rig)
    frames = round(T * FPS)
    an.new_action(name, frames)
    S = speed * T
    legs = list(rig['legs'])
    uN = A['uN']
    for f in range(frames + 1):
        p = f / frames
        an.reset()
        # feet
        for tag in legs:
            off = 0.0 if tag.endswith('R') else 0.5
            fp = (p + off) % 1.0
            u, h, pitch = foot_path(fp, duty, S, lift, uN)
            x = A['footx'][tag]
            an.place(tag + '_ik', (x, -u, A['ballz'] + h), pitch)
        # body: lower, bob twice per cycle, sway over the standing foot, lean forward when running
        b = -bob * math.cos(4 * math.pi * (p - 0.08))
        an.move('pelvis', (sway * math.sin(2 * math.pi * p), 0, -crouch + b))
        an.rot('pelvis', ((1, 0, 0), lean + 0.02 * math.sin(4 * math.pi * p)), ((0, 0, 1), 0.05 * math.sin(2 * math.pi * p)), ((0, 1, 0), -0.04 * math.sin(2 * math.pi * p)))
        an.rot('spine', ((0, 0, 1), -0.025 * math.sin(2 * math.pi * p)))
        an.rot('chest', ((0, 0, 1), -0.02 * math.sin(2 * math.pi * p - 0.4)), ((1, 0, 0), -lean * 0.3))
        # tail: a travelling wave, a little higher when running
        n = A['tailBones']
        for i in range(1, n + 1):
            ph = 2 * math.pi * (p - 0.07 * i)
            an.rot('tail%d' % i, ((0, 0, 1), tail_amp * (0.35 + i / n) * math.sin(ph)), ((1, 0, 0), -lean * 0.25 + 0.012 * i * math.sin(2 * ph)))
        # neck and head keep the eyes steady against the bob and sway
        an.rot('neck1', ((1, 0, 0), -neck_fwd - head_stab * b * 0.5), ((0, 0, 1), -0.03 * math.sin(2 * math.pi * p - 0.6)))
        an.rot('neck2', ((1, 0, 0), -neck_fwd * 0.5 - head_stab * b * 0.4))
        an.rot('head', ((1, 0, 0), lean * 0.8 + neck_fwd * 0.6 + head_stab * b * 0.9), ((0, 0, 1), 0.04 * math.sin(2 * math.pi * p)))
        an.key(f)
    return speed


def idle(A, rig):
    an = Animator(rig)
    frames = 6 * FPS
    an.new_action('idle', frames)
    for f in range(frames + 1):
        t = f / frames
        an.reset()
        for tag in rig['legs']:
            u = A['uN'] + (0.35 if tag.endswith('R') else -0.35)
            an.place(tag + '_ik', (A['footx'][tag], -u, A['ballz']))
        br = math.sin(2 * math.pi * t * 3)
        an.move('pelvis', (0, 0, -0.06 + 0.015 * br))
        an.rot('chest', ((1, 0, 0), 0.012 * br))
        look = math.sin(2 * math.pi * t) * 0.9 + math.sin(2 * math.pi * t * 2 + 1) * 0.25
        an.rot('neck1', ((0, 0, 1), 0.12 * look), ((1, 0, 0), 0.03 * math.sin(2 * math.pi * t * 2)))
        an.rot('neck2', ((0, 0, 1), 0.1 * look))
        an.rot('head', ((0, 0, 1), 0.12 * look), ((0, 1, 0), 0.04 * math.sin(2 * math.pi * t * 3)))
        for i in range(1, A['tailBones'] + 1):
            an.rot('tail%d' % i, ((0, 0, 1), 0.04 * (0.3 + i / A['tailBones']) * math.sin(2 * math.pi * (t * 2 - 0.08 * i))))
        an.key(f)


def roar(A, rig):
    an = Animator(rig)
    frames = round(2.6 * FPS)
    an.new_action('roar', frames)
    for f in range(frames + 1):
        t = f / FPS
        an.reset()
        for tag in rig['legs']:
            u = A['uN'] + (0.45 if tag.endswith('R') else -0.3)
            an.place(tag + '_ik', (A['footx'][tag], -u, A['ballz']))
        up = smooth(t / 0.5) * (1 - smooth((t - 0.7) / 0.4))   # head up, then forward
        thrust = smooth((t - 0.7) / 0.3) * (1 - smooth((t - 2.0) / 0.5))
        shake = math.sin(t * 26) * 0.05 * thrust
        an.move('pelvis', (0, 0.15 * up - 0.25 * thrust, -0.06 - 0.12 * thrust))
        an.rot('pelvis', ((1, 0, 0), -0.08 * up + 0.06 * thrust))
        an.rot('chest', ((1, 0, 0), -0.1 * up + 0.08 * thrust))
        an.rot('neck1', ((1, 0, 0), -0.35 * up + 0.2 * thrust), ((0, 0, 1), shake))
        an.rot('neck2', ((1, 0, 0), -0.25 * up + 0.12 * thrust))
        an.rot('head', ((1, 0, 0), -0.2 * up - 0.1 * thrust), ((0, 0, 1), shake * 1.5))
        for i in range(1, A['tailBones'] + 1):
            an.rot('tail%d' % i, ((1, 0, 0), 0.04 * up * i / 3 - 0.03 * thrust), ((0, 0, 1), 0.05 * math.sin(t * 6 - i * 0.5) * thrust))
        an.key(f)


def attack(A, rig):
    an = Animator(rig)
    frames = round(1.1 * FPS)
    an.new_action('attack', frames)
    for f in range(frames + 1):
        t = f / FPS
        an.reset()
        for tag in rig['legs']:
            u = A['uN'] + (0.6 if tag.endswith('R') else -0.2)
            an.place(tag + '_ik', (A['footx'][tag], -u, A['ballz']))
        wind = smooth(t / 0.25) * (1 - smooth((t - 0.25) / 0.12))
        lunge = smooth((t - 0.25) / 0.17) * (1 - smooth((t - 0.6) / 0.45))
        an.move('pelvis', (0, 0.2 * wind - 0.9 * lunge, -0.06 + 0.05 * wind - 0.3 * lunge))
        an.rot('pelvis', ((1, 0, 0), -0.06 * wind + 0.12 * lunge))
        an.rot('chest', ((1, 0, 0), -0.08 * wind + 0.1 * lunge))
        an.rot('neck1', ((1, 0, 0), -0.3 * wind + 0.32 * lunge))
        an.rot('neck2', ((1, 0, 0), -0.15 * wind + 0.18 * lunge))
        an.rot('head', ((1, 0, 0), -0.2 * wind + 0.25 * lunge), ((0, 0, 1), 0.08 * math.sin(t * 30) * lunge))
        for i in range(1, A['tailBones'] + 1):
            an.rot('tail%d' % i, ((1, 0, 0), 0.05 * wind - 0.04 * lunge * i / 3))
        an.key(f)


def death(A, rig, side, name):
    """Stagger, the legs give way, the body falls onto one side and comes to rest."""
    an = Animator(rig)
    frames = round(2.4 * FPS)
    an.new_action(name, frames)
    legs = list(rig['legs'])
    for f in range(frames + 1):
        t = f / FPS
        an.reset()
        buckle = smooth(t / 0.7)
        fall = smooth((t - 0.55) / 0.8)
        settle = math.sin(min(1, max(0, (t - 1.35) / 0.35)) * math.pi) * 0.08 * (1 - smooth((t - 1.7) / 0.3))
        # stagger: feet stay planted while the hips sink
        for tag in legs:
            u = A['uN'] + (0.35 if tag.endswith('R') else -0.35)
            an.place(tag + '_ik', (A['footx'][tag], -u, A['ballz']))
        an.move('pelvis', (0, 0, -0.55 * buckle))
        an.rot('pelvis', ((1, 0, 0), 0.08 * buckle))
        an.rot('neck1', ((1, 0, 0), 0.2 * buckle + 0.1 * fall), ((0, 0, 1), 0.12 * side * fall))
        an.rot('neck2', ((1, 0, 0), 0.1 * buckle), ((0, 0, 1), 0.1 * side * fall))
        an.rot('head', ((1, 0, 0), 0.15 * buckle), ((0, 0, 1), 0.08 * side * fall))
        for i in range(1, A['tailBones'] + 1):
            an.rot('tail%d' % i, ((1, 0, 0), 0.06 * buckle * (1 - fall)), ((0, 0, 1), -0.07 * side * fall))
        # the whole animal rolls over its own length axis onto its side
        an.rot('root', ((0, 1, 0), side * 1.45 * fall))
        an.move('root', (A['rollShift'] * fall, 0, (A['rollLift'] + settle) * fall))
        # legs go limp once it falls (forward kinematics, bent)
        if fall > 0:
            for tag in legs:
                up = tag == A.get('upLeg', {}).get(side)
                an.rot(tag + '_thigh', ((1, 0, 0), -0.4 * fall), ((0, 1, 0), (-0.75 if up else 0.15) * side * fall))
                an.rot(tag + '_shin', ((1, 0, 0), 0.7 * fall), ((0, 1, 0), (-0.35 if up else 0.0) * side * fall))
                an.rot(tag + '_meta', ((0, 1, 0), (-0.3 if up else 0.0) * side * fall))
        an.key(f)
        # IK on while standing, off while falling
    an.ik(0, True); an.ik(round(0.55 * FPS), True); an.ik(round(0.9 * FPS), False)


def bake(rig, names):
    """Turn every clip into plain keys on the deforming bones (what the IK produced), then drop the
    constraints, so that the glTF file carries the leg motion."""
    scene = bpy.context.scene
    defs = [p for p in rig.pose.bones if rig.data.bones[p.name].use_deform]
    baked = {}
    for name in names:
        act = bpy.data.actions[name]
        rig.animation_data.action = act
        # clips without keyed IK influence use full IK (a death clip may have left it at 0)
        for p in rig.pose.bones:
            for c in p.constraints: c.influence = 1.0
        f0, f1 = int(act.frame_range[0]), int(act.frame_range[1])
        frames = []
        for f in range(f0, f1 + 1):
            scene.frame_set(f)
            frames.append([rig.convert_space(pose_bone=p, matrix=p.matrix, from_space='POSE', to_space='LOCAL').copy() for p in defs])
        baked[name] = (f0, frames)
    rig.animation_data.action = None
    for p in rig.pose.bones:
        for c in list(p.constraints): p.constraints.remove(c)
    for name, (f0, frames) in baked.items():
        bpy.data.actions.remove(bpy.data.actions[name])
        act = bpy.data.actions.new(name); act.use_fake_user = True
        rig.animation_data.action = act
        for i, mats in enumerate(frames):
            for p, m in zip(defs, mats):
                loc, rot, sc = m.decompose()
                p.location = loc; p.rotation_quaternion = rot; p.scale = (1, 1, 1)
                p.keyframe_insert('location', frame=f0 + i)
                p.keyframe_insert('rotation_quaternion', frame=f0 + i)
    rig.animation_data.action = None


# ---------------------------------------------------------------------------------------------
# Leg solver. Every foot is placed by hand: the ball of the foot (or the toe tip) on its path,
# the angle of the metatarsus and the pitch of the toes come from curves over the step, then the
# thigh and shin are solved as a two-bone chain with the knee in the plane of the leg.
# Armature space: forward is -y, up is z.
F = Vector((0, -1, 0)); Z = Vector((0, 0, 1))


def leg_len(an, tag):
    b = an.arm.data.bones
    L = [b[tag + '_thigh'].length, b[tag + '_shin'].length, b[tag + '_meta'].length]
    L.append(b[tag + '_toe'].length if tag + '_toe' in b else 0.0)
    return L


def solve_leg(an, tag, ball, beta, toe=0.0, knee=1, parent='pelvis', stats=None):
    """ball: position of the ball of the foot. beta: metatarsus from straight down (+ = ball ahead of the
    ankle). toe: pitch of the toes (+ = tips up). knee: +1 knee points forward, -1 backward (elbow)."""
    L1, L2, ml, tl = leg_len(an, tag)
    ball = Vector(ball)
    ankle = ball - F * (ml * math.sin(beta)) + Z * (ml * math.cos(beta))
    hip = an.pb[tag + '_thigh'].head.copy()
    n = ankle - hip
    d = n.length
    if stats is not None: stats.append(d / (L1 + L2))
    d = min(max(d, abs(L1 - L2) + 0.02), (L1 + L2) * 0.999)
    nh = n.normalized()
    ankle = hip + nh * d
    b = F * knee - nh * nh.dot(F * knee)
    b.normalize()
    a = math.acos(max(-1, min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d))))
    kn = hip + (nh * math.cos(a) + b * math.sin(a)) * L1
    D = an.delta(parent)
    D = an.set_dir(tag + '_thigh', D, kn - hip)
    D = an.set_dir(tag + '_shin', D, ankle - kn)
    D = an.set_dir(tag + '_meta', D, ball - ankle)
    if tl:
        an.set_dir(tag + '_toe', D, F * math.cos(toe) + Z * math.sin(toe))


def curve(pts, s, loop=False):
    """Catmull-Rom through (s, value) points; s outside the range is clamped (or wrapped if loop)."""
    xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
    if loop: s = s % 1.0
    if s <= xs[0]: return ys[0]
    if s >= xs[-1]: return ys[-1]
    i = max(k for k in range(len(xs) - 1) if xs[k] <= s)
    t = (s - xs[i]) / (xs[i + 1] - xs[i])
    y0 = ys[i - 1] if i > 0 else ys[i] - (ys[i + 1] - ys[i])
    y3 = ys[i + 2] if i + 2 < len(ys) else ys[i + 1] + (ys[i + 1] - ys[i])
    y1, y2 = ys[i], ys[i + 1]
    return 0.5 * ((2 * y1) + (-y0 + y2) * t + (2 * y0 - 5 * y1 + 4 * y2 - y3) * t * t + (-y0 + 3 * y1 - 3 * y2 + y3) * t ** 3)


def hermite(p0, p1, m0, m1, t):
    t2, t3 = t * t, t * t * t
    return (2 * t3 - 3 * t2 + 1) * p0 + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * p1 + (t3 - t2) * m1


def foot_cycle(p, g, v, T, uMid, ground):
    """Where one digitigrade foot is at cycle phase p (0 = touchdown).
    Returns ball position along u, ball height, beta, toe pitch."""
    duty = g['duty']; S = v * T * duty            # how far the body travels while the foot is down
    tl = g['tl']
    phiTo = g['heelLift']                            # toes bent at toe-off
    tipTd = uMid + S / 2 + tl                        # toe tip at touchdown (u)
    if p < duty:
        s = p / duty
        tip = tipTd - S * s
        ho = g['heelOff']
        phi = 0.0 if s < ho else phiTo * smooth((s - ho) / (1 - ho)) ** 1.2
        u = tip - tl * math.cos(phi); h = tl * math.sin(phi)
        beta = curve([(0, g['bTd']), (0.5, g['bMid']), (ho, g['bHo']), (1, g['bTo'])], s)
        return u, ground + h, beta, -phi
    s = (p - duty) / (1 - duty)
    u0 = tipTd - S - tl * math.cos(phiTo); u1 = tipTd - tl
    sw = 1 - duty
    # the foot leaves and meets the ground at ground speed (moving back under the body), so it does not skid
    u = hermite(u0, u1, -v * T * sw * 0.9 / 0.75, -v * T * sw * 0.85 / 0.75, smooth(s) * 0.25 + s * 0.75)
    h0 = tl * math.sin(phiTo)
    h = h0 * (1 - smooth(s / 0.3)) + g['lift'] * math.sin(math.pi * min(1, s / 0.92)) ** 1.3 * (1 - 0.15 * s)
    beta = curve([(0, g['bTo']), (0.3, g['bSw']), (0.75, g['bTd'] + 0.12), (1, g['bTd'])], s)
    toe = curve([(0, -phiTo), (0.3, g['curl']), (0.8, 0.12), (1, 0.0)], s)
    return u, ground + h, beta, toe
