# Build an animated animal from a static model: rig after published skeletons, skin, motion clips, glTF export.
#   python3 blender/species_build.py <species> [rigonly|gaits]   ->  raw/<species>_anim.glb
# Skeleton data and sources: Game_DeepTimeHunter/Konzept_Notizen.md (project docs).
import sys, math
sys.path.insert(0, 'blender')
import bpy, numpy as np
from rig_lib import clean_scene, import_mesh, analyse, build_armature, skin, make_rigid
from anim_lib import FPS, leg_len, Animator, smooth
from gaits import quad_gait, theropod_gait, stand_legs
import quad_clips as qc
import theropod_clips as tc

SP = sys.argv[1]
MODE = sys.argv[2] if len(sys.argv) > 2 else 'all'

CFG = {
    # Edmontosaurus annectens: 10 m, femur 1.05, tibia 0.92, metatarsus 0.42 (Farke & Yip 2019); forelimb fitted to the model
    'edmonto': dict(length=10.0, legs=4, tailBones=6, spineK=0.74, tailK=0.6, chestOff=0, neckAt=0.2, headAt=0.45,
                    jointZ=[2.3, 1.6], legLens={'h': (1.05, 0.92, 0.42), 'f': (0.72, 0.68, 0.32)},
                    neckPts=((3.0, 2.55), (3.45, 2.8), (3.95, 3.0), (5.0, 2.72)), footx={'h': 0.62, 'f': 0.45},
                    rigid=[('head', lambda u, z: 1.0 if u > 4.0 else 0.0)]),
    # Ankylosaurus magniventris: 6.5 m, hip 1.7 m at the top, joint about 1.2 m (Carpenter); short legs, tail club
    'ankylo': dict(length=6.5, legs=4, tailBones=6, spineK=0.7, tailK=0.55, chestOff=0, neckAt=0.2, headAt=0.45,
                   jointZ=[1.2, 0.9], legLens={'h': (0.62, 0.45, 0.2), 'f': (0.5, 0.36, 0.15)},
                   neckPts=((2.15, 1.42), (2.3, 1.42), (2.45, 1.4), (3.25, 1.3)), footx={'h': 0.62, 'f': 0.52},
                   rigid=[('head', lambda u, z: 1.0 if u > 2.5 else 0.0), ('tail6', lambda u, z: 1.0 if u < -2.75 else 0.0)]),
    # Pachycephalosaurus: 4.5 m, about 450 kg, hip height 1.5 m at the top, joint about 1.1 m
    'pachy': dict(length=4.5, legs=2, tailBones=6, spineK=0.74, tailK=0.6, chestOff=0.12, neckAt=0.3, headAt=0.55,
                  jointZ=[1.1], legLens={'h': (0.45, 0.48, 0.26)},
                  neckPts=((1.35, 1.3), (1.55, 1.45), (1.75, 1.6), (2.25, 1.55)), footx={'h': 0.2},
                  rigid=[('head', lambda u, z: 1.0 if u > 1.78 else 0.0)]),
}
C = CFG[SP]

clean_scene()
bpy.context.scene.render.fps = FPS
body = import_mesh('raw/%s.glb' % SP, C['length'])
A = analyse(body, C['legs'])
rig = build_armature(A, C)
print('unweighted', skin(body, rig))
for bone, test in C.get('rigid', []): make_rigid(body, bone, test)
rig.data.bones['root'].use_deform = True
for p in rig.pose.bones:
    for c in list(p.constraints): p.constraints.remove(c)
if MODE == 'rigonly':
    bpy.ops.wm.save_as_mainfile(filepath='/tmp/%s_rig.blend' % SP); sys.exit()

an = Animator(rig)
bones = rig.data.bones
A['legU'] = {t: -bones[t + '_thigh'].head_local.y for t in rig['legs']}
A['footx'] = {t: (1 if t[1] == 'L' else -1) * C['footx'][t[0]] for t in rig['legs']}
A['tailBones'] = C['tailBones']
A['rollShift'] = 0.0; A['rollLift'] = 0.0
hind = [t for t in rig['legs'] if t[0] == 'h']
A['legSum'] = A['legSumH'] = float(np.mean([sum(leg_len(an, t)[:2]) for t in hind]))
if C['legs'] == 4:
    A['legSumF'] = float(np.mean([sum(leg_len(an, t)[:2]) for t in rig['legs'] if t[0] == 'f']))
    A['bodyLen'] = float(np.mean([A['legU'][t] for t in rig['legs'] if t[0] == 'f']) - np.mean([A['legU'][t] for t in hind]))
    A['ground'] = 0.05
else:
    A['hipU'] = float(np.mean([A['legU'][t] for t in hind]))
    A['ground'] = 0.05


def export():
    bpy.ops.object.select_all(action='DESELECT')
    bpy.ops.export_scene.gltf(filepath='raw/%s_anim.glb' % SP, export_format='GLB', export_animations=True,
                              export_animation_mode='ACTIONS', export_force_sampling=True, export_def_bones=True,
                              export_frame_range=False, export_anim_slide_to_zero=True, export_skins=True, export_yup=True)


def evaluated(frame):
    bpy.context.scene.frame_set(frame)
    dg = bpy.context.evaluated_depsgraph_get()
    eb = body.evaluated_get(dg)
    me = eb.to_mesh()
    co = np.array([(eb.matrix_world @ v.co)[:] for v in me.vertices])
    eb.to_mesh_clear()
    return co


QUAD_WALK = dict(duty=0.68, offs={'hL': 0.0, 'fL': 0.24, 'hR': 0.5, 'fR': 0.74}, liftH=0.24, liftF=0.28,
                 bTd=0.35, bMid=0.3, bHo=0.15, bTo=-0.45, bSw=-1.1, uOffH=-0.08, uOffF=-0.06, stretch=0.985, vault=True,
                 bob=0.05, sway=0.05, roll=0.025, yaw=0.03, pitch=0.02, tailYaw=0.06, tailLift=0.0, tailBob=0.02,
                 headStab=0.8, neckDown=0.04, headDown=0.0, headNod=0.015)
QUAD_RUN = dict(duty=0.46, offs={'hL': 0.0, 'fL': 0.22, 'hR': 0.5, 'fR': 0.72}, liftH=0.24, liftF=0.28,
                bTd=0.3, bMid=0.25, bHo=0.1, bTo=-0.45, bSw=-0.85, uOffH=-0.1, uOffF=-0.04, stretch=0.975, vault=False,
                bob=0.04, sway=0.04, roll=0.035, yaw=0.025, pitch=0.03, tailYaw=0.05, tailLift=0.05, tailBob=0.03,
                headStab=0.9, neckDown=-0.06, headDown=0.0, headNod=0.025)
BI_WALK = dict(duty=0.62, lift=0.42, heelLift=0.6, heelOff=0.66, bTd=0.72, bMid=0.6, bHo=0.42, bTo=-0.2, bSw=-0.85, curl=-0.95,
               uOff=-0.3, stretch=0.965, vault=True, bob=0.05, sway=0.09, yaw=0.05, roll=0.025, lean=0.02, pitch=0.012,
               chestBob=0.008, tailYaw=0.055, tailLift=0.0, tailBob=0.02, headStab=0.8, neckUp=0.0, headNod=0.01)
BI_RUN = dict(duty=0.4, lift=0.8, heelLift=0.8, heelOff=0.55, bTd=0.55, bMid=0.45, bHo=0.2, bTo=-0.3, bSw=-1.25, curl=-1.15,
              uOff=-0.75, stretch=0.95, vault=False, bob=0.05, sway=0.05, yaw=0.04, roll=0.02, lean=0.12, pitch=0.025,
              chestBob=0.015, tailYaw=0.035, tailLift=0.05, tailBob=0.045, headStab=0.9, neckUp=0.1, headNod=0.02)


def scaled(k, s, **over):
    """Scale the step geometry of a gait to a smaller or larger leg (lifts and offsets), then override."""
    k = dict(k)
    for key in ('lift', 'liftH', 'liftF', 'uOff', 'uOffH', 'uOffF', 'bob', 'sway'):
        if key in k: k[key] *= s
    k.update(over)
    return k


def fold_arms(an, amount):
    """A hadrosaur running on two legs carries its arms folded under the chest."""
    for tag in ('fL', 'fR'):
        an.rot(tag + '_thigh', ((1, 0, 0), 0.45 * amount))      # upper arm swings back
        an.rot(tag + '_shin', ((1, 0, 0), -1.6 * amount))       # forearm folds forward and up
        an.rot(tag + '_meta', ((1, 0, 0), 0.9 * amount))        # hand hangs


# ---------------- clips per species ----------------
if SP == 'edmonto':
    s = A['legSumH'] / 1.9
    base = quad_gait(A, rig, 'walk', 1.25, 1.8, scaled(QUAD_WALK, s, tailYaw=0.05, uOffF=-0.3))
    A['standZ'] = base[0] + 0.02; A['standPitch'] = base[1]
    # running: up on the hind legs, body level, arms folded
    theropod_gait(A, rig, 'run', 0.62, 7.5, scaled(BI_RUN, A['legSumH'] / 1.89, lean=-0.08, neckUp=0.05, tailLift=0.0, uOff=-0.2),
                  only=hind, extra=lambda an, p: fold_arms(an, 1.0))
    if MODE == 'gaits': export(); sys.exit()
    qc.idle(A, rig); qc.graze(A, rig); qc.attack(A, rig)

    # alert: rears up on the hind legs and looks around
    an2 = Animator(rig); frames = round(4.0 * FPS); an2.new_action('alert', frames)
    for f in range(frames + 1):
        t = f / FPS; c = 2 * math.pi / 4.0
        an2.reset()
        look = math.sin(c * t) * 0.8
        an2.move('pelvis', (0, 0, A['standZ'] + 0.05))
        an2.rot('pelvis', ((1, 0, 0), -0.32))                   # body tilts up from the hips
        an2.rot('spine', ((1, 0, 0), -0.05))
        an2.rot('neck1', ((1, 0, 0), 0.05), ((0, 0, 1), 0.15 * look))
        an2.rot('neck2', ((1, 0, 0), 0.08), ((0, 0, 1), 0.12 * look))
        an2.rot('head', ((1, 0, 0), 0.22), ((0, 0, 1), 0.1 * look))
        for i in range(1, A['tailBones'] + 1): an2.rot('tail%d' % i, ((1, 0, 0), 0.06 if i < 3 else 0.02), ((0, 0, 1), 0.03 * math.sin(c * 2 * t - i * 0.5)))
        fold_arms(an2, 0.8)
        an2.update()
        stand_legs(an2, A, rig, {t: (0.0, 0.3) for t in hind}, 0.3) if False else None
        for tag in hind:
            u = A['legU'][tag] + leg_len(an2, tag)[2] * math.sin(0.3)
            from anim_lib import solve_leg
            solve_leg(an2, tag, (A['footx'][tag], -u, A['ground']), 0.3, 0.0, 1, 'pelvis')
        an2.key(f)

elif SP == 'ankylo':
    A['frontKnee'] = 1          # the model's forelimbs are shaped with the joint bulging forward
    s = A['legSumH'] / 1.9
    base = quad_gait(A, rig, 'walk', 0.8, 1.2, scaled(QUAD_WALK, s, tailYaw=0.08, uOffF=-0.05, bTd=0.2, bMid=0.15, bHo=0.05))
    A['standZ'] = base[0] + 0.02; A['standPitch'] = base[1]
    quad_gait(A, rig, 'run', 0.48, 3.2, scaled(QUAD_RUN, s, tailYaw=0.07, uOffF=-0.05, bTd=0.2, bMid=0.15, bHo=0.05))
    if MODE == 'gaits': export(); sys.exit()
    qc.idle(A, rig); qc.graze(A, rig); qc.alert(A, rig)
    # attack: turns the hindquarters and swings the tail club
    an2 = Animator(rig); frames = round(1.4 * FPS); an2.new_action('attack', frames)
    for f in range(frames + 1):
        t = f / FPS
        an2.reset()
        wind = smooth(t / 0.4) * (1 - smooth((t - 0.45) / 0.15))
        swing = smooth((t - 0.45) / 0.22) * (1 - smooth((t - 0.85) / 0.45))
        side = -0.6 * wind + 1.0 * swing
        an2.move('pelvis', (0.12 * side, 0, A['standZ'] - 0.04 * abs(side)))
        an2.rot('pelvis', ((0, 0, 1), -0.12 * side), ((0, 1, 0), 0.04 * side))
        an2.rot('spine', ((1, 0, 0), A['standPitch']), ((0, 0, 1), 0.05 * side))
        an2.rot('neck1', ((0, 0, 1), 0.15 * side), ((1, 0, 0), 0.08))
        an2.rot('head', ((0, 0, 1), 0.1 * side))
        n = A['tailBones']
        for i in range(1, n + 1):
            lag = math.sin(min(1, max(0, (t - 0.45 - 0.03 * i) / 0.25)) * math.pi / 2)
            sw = -0.6 * wind + 1.0 * lag * (1 - smooth((t - 0.85) / 0.45))
            an2.rot('tail%d' % i, ((0, 0, 1), -0.22 * sw * (0.6 + i / n)), ((1, 0, 0), 0.04))
        an2.update()
        stand_legs(an2, A, rig, {'hL': (-0.1, 0.3), 'hR': (0.1, 0.3), 'fL': (0.12, 0.25), 'fR': (-0.06, 0.25)}, 0.3)
        an2.key(f)

elif SP == 'pachy':
    s = A['legSumH'] / 1.89
    A['standZ'] = 0.0
    base = theropod_gait(A, rig, 'walk', 0.95, 1.5, scaled(BI_WALK, s))
    theropod_gait(A, rig, 'run', 0.46, 7.0, scaled(BI_RUN, s, lean=0.16, neckUp=0.0, uOff=-0.12))
    A['standZ'] = base + 0.02
    if MODE == 'gaits': export(); sys.exit()
    tc.idle(A, rig)
    # graze: low browsing, head down, steps around a little
    an2 = Animator(rig); frames = round(5.0 * FPS); an2.new_action('graze', frames)
    for f in range(frames + 1):
        t = f / FPS; c = 2 * math.pi / 5.0
        an2.reset()
        bite = (math.sin(c * 2 * t) * 0.5 + 0.5)
        an2.move('pelvis', (0, 0, A['standZ'] - 0.05))
        an2.rot('pelvis', ((1, 0, 0), 0.25))
        an2.rot('spine', ((1, 0, 0), 0.12)); an2.rot('chest', ((1, 0, 0), 0.1))
        an2.rot('neck1', ((1, 0, 0), 0.25 + 0.1 * bite), ((0, 0, 1), 0.1 * math.sin(c * t)))
        an2.rot('neck2', ((1, 0, 0), 0.2 + 0.08 * bite))
        an2.rot('head', ((1, 0, 0), 0.15 + 0.05 * math.sin(t * 14) * bite))
        for i in range(1, A['tailBones'] + 1): an2.rot('tail%d' % i, ((1, 0, 0), -0.05 if i == 1 else 0.0), ((0, 0, 1), 0.04 * math.sin(c * 2 * t - 0.5 * i)))
        an2.update()
        stand_legs(an2, A, rig, {'hR': (0.25, 0.62), 'hL': (-0.15, 0.55)})
        an2.key(f)
    # alert: upright, head high, quick looks
    an2 = Animator(rig); frames = round(4.0 * FPS); an2.new_action('alert', frames)
    for f in range(frames + 1):
        t = f / FPS; c = 2 * math.pi / 4.0
        an2.reset()
        look = math.sin(c * t) * 0.7 + 0.3 * math.sin(c * 3 * t)
        an2.move('pelvis', (0, 0, A['standZ'] + 0.02))
        an2.rot('pelvis', ((1, 0, 0), -0.12))
        an2.rot('neck1', ((1, 0, 0), -0.15), ((0, 0, 1), 0.18 * look)); an2.rot('neck2', ((0, 0, 1), 0.14 * look))
        an2.rot('head', ((1, 0, 0), 0.1), ((0, 0, 1), 0.14 * look))
        for i in range(1, A['tailBones'] + 1): an2.rot('tail%d' % i, ((1, 0, 0), 0.05 if i == 1 else 0.01))
        an2.update()
        stand_legs(an2, A, rig, {'hR': (0.3, 0.62), 'hL': (-0.2, 0.55)})
        an2.key(f)
    # attack: lowers the dome and rams
    an2 = Animator(rig); frames = round(1.1 * FPS); an2.new_action('attack', frames)
    for f in range(frames + 1):
        t = f / FPS
        an2.reset()
        low = smooth(t / 0.3); ram = smooth((t - 0.3) / 0.15) * (1 - smooth((t - 0.55) / 0.4))
        an2.move('pelvis', (0, -0.5 * ram, A['standZ'] - 0.12 * low))
        an2.rot('pelvis', ((1, 0, 0), 0.2 * low))
        an2.rot('neck1', ((1, 0, 0), 0.35 * low)); an2.rot('neck2', ((1, 0, 0), 0.2 * low))
        an2.rot('head', ((1, 0, 0), 0.45 * low - 0.2 * ram))
        for i in range(1, A['tailBones'] + 1): an2.rot('tail%d' % i, ((1, 0, 0), -0.1 * low if i == 1 else 0.02))
        an2.update()
        stand_legs(an2, A, rig, {'hR': (0.45 * low, 0.62), 'hL': (-0.35, 0.5)})
        an2.key(f)

# ---------------- death: build, measure how low it comes to rest, build again lying on the ground ----------------
end = round(2.6 * FPS)
if C['legs'] == 4:
    for side, name in ((1, 'death_l'), (-1, 'death_r')):
        A['rollShift'] = 0.0; A['rollLift'] = 0.0
        qc.death(A, rig, side, name)
        co = evaluated(end)
        A['rollLift'] = -co[:, 2].min() + 0.02; A['rollShift'] = -co[:, 0].mean()
        bpy.data.actions.remove(bpy.data.actions[name])
        qc.death(A, rig, side, name)
        co = evaluated(end)
        print(name, 'lowest', round(co[:, 2].min(), 3))
else:
    A['upLeg'] = {}; A['limp'] = {}
    def lying(side, lo, hi):
        A['limp'] = {side: (lo, hi)}; A['rollShift'] = 0.0; A['rollLift'] = 0.0
        tc.death(A, rig, side, '_try')
        co = evaluated(end)
        bpy.data.actions.remove(bpy.data.actions['_try'])
        hipz = (rig.matrix_world @ rig.pose.bones['pelvis'].head).z
        return hipz - co[:, 2].min(), rig.pose.bones[A['upLeg'][side] + '_toe'].tail.z - co[:, 2].min(), co
    best_side = None
    for side, name in ((1, 'death_l'), (-1, 'death_r')):
        A['limp'] = {side: (0.0, 0.0)}; A['upLeg'][side] = 'hR'
        tc.death(A, rig, side, '_try'); bpy.context.scene.frame_set(end)
        A['upLeg'][side] = max(hind, key=lambda t: rig.pose.bones[t + '_thigh'].head.z)
        bpy.data.actions.remove(bpy.data.actions['_try'])
        if best_side is None:
            best = None
            for lo in np.linspace(-1.2, 1.2, 9):
                h, _, _ = lying(side, lo, 0.0)
                if best is None or h < best[0]: best = (h, lo)
            lo = best[1]; best = None
            for hi in np.linspace(-1.4, 1.4, 11):
                h, toe, _ = lying(side, lo, hi)
                score = h + 2.0 * max(0.0, toe - 0.45 * C['length'] / 12.3)
                if best is None or score < best[0]: best = (score, hi)
            best_side = (lo, best[1])
            ang = best_side
        else:
            ang = (-best_side[0], -best_side[1])
        _, _, co = lying(side, *ang)
        A['limp'] = {side: ang}
        A['rollLift'] = -co[:, 2].min() + 0.02; A['rollShift'] = -co[:, 0].mean()
        tc.death(A, rig, side, name)
        co = evaluated(end)
        print(name, 'angles', [round(a, 2) for a in ang], 'lowest', round(co[:, 2].min(), 3))

print('actions', sorted(a.name for a in bpy.data.actions))
bpy.ops.wm.save_as_mainfile(filepath='blender/%s_anim.blend' % SP)
rig.animation_data.action = bpy.data.actions['idle']
bpy.context.scene.frame_set(0)
export()
