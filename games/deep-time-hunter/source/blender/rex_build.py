# Build the animated Tyrannosaurus: rig, skin, motion clips, glTF export.
#   python3 blender/rex_build.py  ->  raw/rex_anim.glb      (input: raw/rex.glb, the static model)
import sys, math
sys.path.insert(0, 'blender')
import bpy, numpy as np
from mathutils import Vector
from rig_lib import clean_scene, import_mesh, analyse, build_armature, skin, cut_mouth, add_jaw, paint_mouth_patch, build_mouth, weight_mouth
from anim_lib import FPS, leg_len, Animator
from gaits import theropod_gait
import theropod_clips as tc

clean_scene()
bpy.context.scene.render.fps = FPS
body = import_mesh('raw/rex.glb', 12.3)

# the mouth: lip line read off the texture (below the upper teeth), jaw hinge behind the mouth corner
LIP = [(4.85, 3.06), (5.1, 3.02), (5.3, 2.98), (5.46, 2.95), (5.56, 2.93), (5.8, 2.92), (6.0, 2.93), (6.4, 2.95)]
U_CORNER = 4.86


def darkest_uv(ob, umin, umax, zmin, zmax):
    """UV of the darkest painted spot in a region (for the inside of the mouth)."""
    me = ob.data
    bsdf = [n for n in ob.active_material.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'][0]
    img = bsdf.inputs['Base Color'].links[0].from_node.image
    W, H = img.size
    px = np.empty(W * H * 4, np.float32); img.pixels.foreach_get(px); px = px.reshape(H, W, 4)
    uvl = me.uv_layers.active.data; best = (9, None)
    me.calc_loop_triangles()
    rng = np.random.default_rng(2)
    for tri in me.loop_triangles:
        vs = np.array([me.vertices[i].co[:] for i in tri.vertices])
        c = vs.mean(0)
        if not (umin < -c[1] < umax and zmin < c[2] < zmax): continue
        uv = np.array([uvl[l].uv[:] for l in tri.loops])
        for _ in range(30):
            a, b = rng.random(2)
            if a + b > 1: a, b = 1 - a, 1 - b
            T = np.array([1 - a - b, a, b]) @ uv
            col = px[min(H - 1, int(T[1] * H)), min(W - 1, int(T[0] * W)), :3]
            if col.mean() < best[0]: best = (col.mean(), (float(T[0]), float(T[1])), col)
    print('mouth colour', best[2], 'at uv', best[1])
    return best[1]


lower, _, lip_pts = cut_mouth(body, LIP, U_CORNER)
MOUTH_UV = paint_mouth_patch(body, bands=[
    ('tooth', (0.4, 0.33, 0.22), (0.78, 0.73, 0.6)),       # root (stained) to tip (ivory)
    ('palate', (0.02, 0.006, 0.006), (0.2, 0.06, 0.05)),   # throat side (almost black) to lips (dark red)
    ('tongue', (0.2, 0.07, 0.06), (0.08, 0.025, 0.02)),
    ('throat', (0.02, 0.006, 0.006), (0.004, 0.001, 0.001))])
cavity = set()
A = analyse(body, 2)
# joint heights and bone lengths after the skeleton of "Sue" (12.3 m, femur 1.31 m, leg 3.3 m; Hutchinson et al. 2011)
cfg = dict(legs=2, chestOff=0.13, neckAt=0.3, headAt=0.58, tailBones=6, spineK=0.78, tailK=0.6,
           jointZ=[3.0], legLens={'h': (1.31, 1.2, 0.7)},
           neckPts=((3.75, 3.3), (4.25, 3.45), (4.72, 3.5), (6.15, 3.1)))
rig = build_armature(A, cfg)
n0 = skin(body, rig)
print('unweighted', n0)
# the mouth pieces come after the automatic skin weights (closed shapes inside the head make those fail)
mouth = build_mouth(body, LIP, lip_pts, lower, U_CORNER, MOUTH_UV,
                    dict(palate=0.12, floor=0.1, tongueW=0.2, tongueH=0.06, tongueFree=0.3, teeth=12, toothL=0.13, toothR=0.028))
add_jaw(rig, body, (0, -4.78, 3.12), (0, -6.05, 2.86), lower, cavity, U_CORNER)
weight_mouth(body, mouth)
rig.data.bones['root'].use_deform = True
if 'rigonly' in sys.argv:
    bpy.ops.wm.save_as_mainfile(filepath='/tmp/rex_rig.blend'); sys.exit()       # no weights, but keeps the hierarchy in the export
# the legs are posed by our own solver, not by Blender's IK
for p in rig.pose.bones:
    for c in list(p.constraints): p.constraints.remove(c)

an = Animator(rig)
A['hipU'] = float(np.mean([-rig.data.bones[t + '_thigh'].head_local.y for t in rig['legs']]))
A['legU'] = {t: A['hipU'] for t in rig['legs']}
A['footx'] = {t: (0.5 if t.endswith('L') else -0.5) for t in rig['legs']}
A['ground'] = 0.06
A['tailBones'] = cfg['tailBones']
A['legSum'] = float(np.mean([sum(leg_len(an, t)[:2]) for t in rig['legs']]))
A['rollShift'] = 0.0; A['rollLift'] = 0.0
print('hipU', round(A['hipU'], 2), 'legSum', round(A['legSum'], 2))

WALK = dict(duty=0.62, lift=0.42, heelLift=0.6, heelOff=0.66, bTd=0.72, bMid=0.6, bHo=0.42, bTo=-0.2, bSw=-0.85, curl=-0.95,
            uOff=-0.3, stretch=0.965, vault=True, bob=0.05, sway=0.09, yaw=0.05, roll=0.025, lean=0.02, pitch=0.012,
            chestBob=0.008, tailYaw=0.055, tailLift=0.0, tailBob=0.02, headStab=0.8, neckUp=0.0, headNod=0.01)
RUN = dict(duty=0.4, lift=0.8, heelLift=0.8, heelOff=0.55, bTd=0.55, bMid=0.45, bHo=0.2, bTo=-0.3, bSw=-1.25, curl=-1.15,
           uOff=-0.75, stretch=0.95, vault=False, bob=0.05, sway=0.05, yaw=0.04, roll=0.02, lean=0.12, pitch=0.025,
           chestBob=0.015, tailYaw=0.035, tailLift=0.05, tailBob=0.045, headStab=0.9, neckUp=0.1, headNod=0.02, jaw=0.1)
base_walk = theropod_gait(A, rig, 'walk', 1.5, 2.2, WALK)
base_run = theropod_gait(A, rig, 'run', 0.7, 8.6, RUN)
A['standZ'] = base_walk + 0.03
if 'gaits' in sys.argv:
    bpy.ops.object.select_all(action='DESELECT')
    bpy.ops.export_scene.gltf(filepath='raw/rex_anim.glb', export_format='GLB', export_animations=True, export_animation_mode='ACTIONS', export_force_sampling=True, export_def_bones=True, export_frame_range=False, export_anim_slide_to_zero=True, export_skins=True, export_yup=True)
    sys.exit()

tc.idle(A, rig)
tc.roar(A, rig)
tc.attack(A, rig)


def evaluated(frame):
    bpy.context.scene.frame_set(frame)
    dg = bpy.context.evaluated_depsgraph_get()
    eb = body.evaluated_get(dg)
    me = eb.to_mesh()
    co = np.array([(eb.matrix_world @ v.co)[:] for v in me.vertices])
    eb.to_mesh_clear()
    return co


# death: which leg ends up on top, then the sideways angles of both thighs that let the body sink onto
# its flank (lower leg along the ground, upper leg resting on it), then build again lying on the ground
A['upLeg'] = {1: 'hR', -1: 'hL'}
end = round(2.6 * FPS)


def lying(side, lo, hi):
    A['limp'] = {side: (lo, hi)}; A['rollShift'] = 0.0; A['rollLift'] = 0.0
    tc.death(A, rig, side, '_try')
    co = evaluated(end)
    bpy.data.actions.remove(bpy.data.actions['_try'])
    hipz = (rig.matrix_world @ rig.pose.bones['pelvis'].head).z
    up_toe = rig.pose.bones[A['upLeg'][side] + '_toe'].tail.z
    return hipz - co[:, 2].min(), up_toe - co[:, 2].min(), co


A['limp'] = {}
for side, name in ((1, 'death_l'), (-1, 'death_r')):
    tc.death(A | {'limp': {side: (0, 0)}}, rig, side, '_try') if False else None
    # which leg is on top: the one whose hip ends higher with a neutral pose
    A['limp'] = {side: (0.0, 0.0)}; A['upLeg'] = {side: 'hR'}
    tc.death(A, rig, side, '_try'); bpy.context.scene.frame_set(end)
    A['upLeg'][side] = max(rig['legs'], key=lambda t: rig.pose.bones[t + '_thigh'].head.z)
    bpy.data.actions.remove(bpy.data.actions['_try'])
    if side == -1:
        # the skeleton is symmetric: mirror the angles found for the other side
        lo, hi = A['limpAll'][1]; lo, hi = -lo, -hi
        A['limpAll'][side] = (lo, hi)
        h, toe, _ = lying(side, lo, hi)
        print(name, 'upper', A['upLeg'][side], 'mirrored: hip %.2f m above ground, upper toe %.2f' % (h, toe))
        A['limp'] = {side: (lo, hi)}
        _, _, co = lying(side, lo, hi)
        A['rollLift'] = -co[:, 2].min() + 0.02; A['rollShift'] = -co[:, 0].mean()
        tc.death(A, rig, side, name)
        continue
    best = None
    for lo in np.linspace(-1.2, 1.2, 9):
        h, _, _ = lying(side, lo, 0.0)
        if best is None or h < best[0]: best = (h, lo)
    lo = best[1]; best = None
    for hi in np.linspace(-1.4, 1.4, 11):
        h, toe, _ = lying(side, lo, hi)
        score = h + 2.0 * max(0.0, toe - 0.45)
        if best is None or score < best[0]: best = (score, hi, h, toe)
    A.setdefault('limpAll', {})[side] = (lo, best[1])
    print(name, 'upper', A['upLeg'][side], 'thigh angles lower %.2f upper %.2f -> hip %.2f m above ground, upper toe %.2f' % (lo, best[1], best[2], best[3]))
    A['limp'] = {side: (lo, best[1])}
    _, _, co = lying(side, lo, best[1])
    A['rollLift'] = -co[:, 2].min() + 0.02
    A['rollShift'] = -co[:, 0].mean()
    tc.death(A, rig, side, name)
    co = evaluated(end)
    print(name, 'lowest', round(co[:, 2].min(), 3), 'centre x', round(co[:, 0].mean(), 2))
A['limp'] = A['limpAll']

print('actions', sorted(a.name for a in bpy.data.actions))
bpy.ops.wm.save_as_mainfile(filepath='blender/rex_anim.blend')
rig.animation_data.action = bpy.data.actions['idle']
bpy.context.scene.frame_set(0)
bpy.ops.object.select_all(action='DESELECT')
bpy.ops.export_scene.gltf(filepath='raw/rex_anim.glb', export_format='GLB', export_animations=True,
                          export_animation_mode='ACTIONS', export_force_sampling=True, export_def_bones=True,
                          export_frame_range=False, export_anim_slide_to_zero=True, export_skins=True, export_yup=True)
