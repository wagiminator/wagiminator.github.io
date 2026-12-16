# Build the animated Triceratops: rig, skin, motion clips, glTF export.
#   python3 blender/trike_build.py  ->  raw/trike_anim.glb      (input: raw/trike.glb, the static model)
import sys, math
sys.path.insert(0, 'blender')
import bpy, numpy as np
from rig_lib import clean_scene, import_mesh, analyse, build_armature, skin, make_rigid
from anim_lib import FPS, leg_len, Animator
from gaits import quad_gait
import quad_clips as qc

clean_scene()
bpy.context.scene.render.fps = FPS
body = import_mesh('raw/trike.glb', 8.5)
A = analyse(body, 4)
SKULL = (2.38, 1.8)
# joint heights and bone lengths after Triceratops skeletons (8-9 m, 2.9-3 m high at the hips, femur + tibia 1.8-2.0 m)
cfg = dict(legs=4, chestOff=0, neckAt=0.18, headAt=0.4, tailBones=5, spineK=0.75, tailK=0.6,
           jointZ=[2.1, 1.52], legLens={'h': (1.05, 0.85, 0.3), 'f': (0.8, 0.6, 0.24)},
           neckPts=((1.95, 1.72), (2.15, 1.76), SKULL, (4.15, 1.42)))
rig = build_armature(A, cfg)
print('unweighted', skin(body, rig))
# skull, frill, horns and beak are one rigid block
make_rigid(body, 'head', lambda u, z: 1.0 if u > SKULL[0] + 0.05 or (u > 1.9 and z > 1.95) else
           max(0.0, (u - SKULL[0] + 0.25) / 0.3) if u > SKULL[0] - 0.25 and z > 1.3 else 0.0)
rig.data.bones['root'].use_deform = True
if 'rigonly' in sys.argv:
    bpy.ops.wm.save_as_mainfile(filepath='/tmp/trike_rig.blend'); sys.exit()
for p in rig.pose.bones:
    for c in list(p.constraints): p.constraints.remove(c)

an = Animator(rig)
bones = rig.data.bones
A['legU'] = {t: -bones[t + '_thigh'].head_local.y for t in rig['legs']}
A['footx'] = {t: (1 if t[1] == 'L' else -1) * (0.62 if t[0] == 'h' else 0.5) for t in rig['legs']}
A['ground'] = 0.05
A['tailBones'] = cfg['tailBones']
A['legSumH'] = float(np.mean([sum(leg_len(an, t)[:2]) for t in rig['legs'] if t[0] == 'h']))
A['legSumF'] = float(np.mean([sum(leg_len(an, t)[:2]) for t in rig['legs'] if t[0] == 'f']))
A['bodyLen'] = float(np.mean([A['legU'][t] for t in rig['legs'] if t[0] == 'f']) - np.mean([A['legU'][t] for t in rig['legs'] if t[0] == 'h']))
A['rollShift'] = 0.0; A['rollLift'] = 0.0
print('legU', {k: round(v, 2) for k, v in A['legU'].items()}, 'legSum', round(A['legSumH'], 2), round(A['legSumF'], 2), 'body', round(A['bodyLen'], 2))

WALK = dict(duty=0.68, offs={'hL': 0.0, 'fL': 0.24, 'hR': 0.5, 'fR': 0.74}, liftH=0.24, liftF=0.28,
            bTd=0.35, bMid=0.3, bHo=0.15, bTo=-0.45, bSw=-1.1, uOffH=-0.08, uOffF=-0.06, stretch=0.985, vault=True,
            bob=0.05, sway=0.05, roll=0.025, yaw=0.03, pitch=0.02, tailYaw=0.06, tailLift=0.0, tailBob=0.02,
            headStab=0.8, neckDown=0.04, headDown=0.0, headNod=0.015)
RUN = dict(duty=0.46, offs={'hL': 0.0, 'fL': 0.22, 'hR': 0.5, 'fR': 0.72}, liftH=0.24, liftF=0.28,      # amble: four beats, never airborne
           bTd=0.3, bMid=0.25, bHo=0.1, bTo=-0.45, bSw=-0.85, uOffH=-0.1, uOffF=-0.04, stretch=0.975, vault=False,
           bob=0.04, sway=0.04, roll=0.035, yaw=0.025, pitch=0.03, tailYaw=0.05, tailLift=0.05, tailBob=0.03,
           headStab=0.9, neckDown=-0.06, headDown=0.0, headNod=0.025)
base_walk = quad_gait(A, rig, 'walk', 1.1, 1.6, WALK)
base_run = quad_gait(A, rig, 'run', 0.46, 6.0, RUN)
A['standZ'] = base_walk[0] + 0.02; A['standPitch'] = base_walk[1]


def export():
    bpy.ops.object.select_all(action='DESELECT')
    bpy.ops.export_scene.gltf(filepath='raw/trike_anim.glb', export_format='GLB', export_animations=True,
                              export_animation_mode='ACTIONS', export_force_sampling=True, export_def_bones=True,
                              export_frame_range=False, export_anim_slide_to_zero=True, export_skins=True, export_yup=True)


if 'gaits' in sys.argv:
    export(); sys.exit()

qc.idle(A, rig)
qc.graze(A, rig)
qc.alert(A, rig)
qc.attack(A, rig)


def evaluated(frame):
    bpy.context.scene.frame_set(frame)
    dg = bpy.context.evaluated_depsgraph_get()
    eb = body.evaluated_get(dg)
    me = eb.to_mesh()
    co = np.array([(eb.matrix_world @ v.co)[:] for v in me.vertices])
    eb.to_mesh_clear()
    return co


for side, name in ((1, 'death_l'), (-1, 'death_r')):
    A['rollShift'] = 0.0; A['rollLift'] = 0.0
    qc.death(A, rig, side, name)
    end = round(2.6 * FPS)
    co = evaluated(end)
    A['rollLift'] = -co[:, 2].min() + 0.02
    A['rollShift'] = -co[:, 0].mean()
    bpy.data.actions.remove(bpy.data.actions[name])
    qc.death(A, rig, side, name)
    co = evaluated(end)
    print(name, 'lowest', round(co[:, 2].min(), 3), 'centre x', round(co[:, 0].mean(), 2))

print('actions', sorted(a.name for a in bpy.data.actions))
bpy.ops.wm.save_as_mainfile(filepath='blender/trike_anim.blend')
rig.animation_data.action = bpy.data.actions['idle']
bpy.context.scene.frame_set(0)
export()
