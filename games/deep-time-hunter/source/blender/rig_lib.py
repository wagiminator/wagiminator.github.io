# Rig a static dinosaur mesh in Blender: bones from mesh analysis, automatic weights, IK legs.
# Blender coordinates: Z up, the animal faces -Y (glTF +Z), feet at z = 0.
import bpy, bmesh, math
import numpy as np
from mathutils import Vector


def clean_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def import_mesh(path, length, straighten=True):
    bpy.ops.import_scene.gltf(filepath=path)
    ob = [o for o in bpy.data.objects if o.type == 'MESH'][0]
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    me = ob.data
    # weld the vertices that glTF split along texture seams
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bm.to_mesh(me); bm.free()
    co = np.array([v.co[:] for v in me.vertices])
    lo, hi = co.min(0), co.max(0)
    s = length / (hi[1] - lo[1])
    for v in me.vertices:
        v.co = Vector(((v.co.x - (lo[0] + hi[0]) / 2) * s, (v.co.y - (lo[1] + hi[1]) / 2) * s, (v.co.z - lo[2]) * s))
    if straighten:
        # a model posed in a curve (head or tail turned aside) is bent back onto the centre line
        co = np.array([v.co[:] for v in me.vertices]); x, y, z = co.T; u = -y
        H = z.max(); L = u.max() - u.min(); n = 40
        cs = []
        for k in range(n):
            a = u.min() + L * k / n
            m = (u >= a) & (u < a + L / n) & (z > H * 0.45)
            cs.append((a + L / n / 2, x[m].mean() if m.sum() > 4 else np.nan))
        cs = np.array(cs); ok = ~np.isnan(cs[:, 1])
        cu, cx = cs[ok, 0], cs[ok, 1]
        cx = np.convolve(np.pad(cx, 2, mode='edge'), np.ones(5) / 5, mode='valid')
        shift = np.interp(u, cu, cx)
        print('straighten: largest shift %.2f m' % np.abs(shift).max())
        for v, sh in zip(me.vertices, shift): v.co.x -= sh
    me.update()
    ob.name = 'Body'
    return ob


def cut_mouth(ob, lip, u_corner, mouth_uv=None, inset=0.35):
    """Open the mouth: cut the closed mesh along the lip line z = lip(u) (in front of u_corner),
    and line the gap with a mouth cavity that lies folded inside the head while the jaw is shut.
    Returns (lower verts, cavity verts) as index sets."""
    lu = np.array([p[0] for p in lip]); lz = np.array([p[1] for p in lip])
    zl = lambda uu: float(np.interp(uu, lu, lz))
    me = ob.data
    bm = bmesh.new(); bm.from_mesh(me)
    f = lambda v: v.co.z - zl(-v.co.y)
    head = lambda v: -v.co.y > u_corner and abs(v.co.z - zl(-v.co.y)) < 0.9
    cross = [e for e in bm.edges if head(e.verts[0]) and head(e.verts[1]) and f(e.verts[0]) * f(e.verts[1]) < 0]
    new = set()
    for e in cross:
        a, b = e.verts
        fa, fb = f(a), f(b)
        t = fa / (fa - fb)
        ne, nv = bmesh.utils.edge_split(e, a, t)
        new.add(nv)
    # snap new verts exactly onto the lip surface and connect them inside each face
    cut_edges = []
    for face in list(bm.faces):
        vs = [v for v in face.verts if v in new]
        if len(vs) == 2:
            r = bmesh.ops.connect_verts(bm, verts=vs)
            cut_edges += r['edges']
    # vertices sitting on the lip line already (exactly zero) are rare; ignore
    bmesh.ops.split_edges(bm, edges=cut_edges)
    bm.verts.ensure_lookup_table(); bm.edges.ensure_lookup_table()
    # boundary edges of the opening, and which side of the cut each boundary vertex belongs to
    bnd = [e for e in bm.edges if e.is_boundary]
    bverts = {v for e in bnd for v in e.verts}
    def side(v):
        acc = 0.0
        for fc in v.link_faces:
            for w in fc.verts:
                if w not in bverts: acc += f(w)
        return 1 if acc > 0 else -1
    upper = {v for v in bverts if side(v) > 0}; lower = bverts - upper
    # cavity: for every boundary edge pair (upper edge, its twin below) two quads through an inner seam
    import mathutils
    kd = mathutils.kdtree.KDTree(len(lower)); lowl = list(lower)
    for i, v in enumerate(lowl): kd.insert(v.co, i)
    kd.balance()
    twin = {}
    for v in upper:
        co, i, dist = kd.find(v.co)
        if dist < 1e-4: twin[v] = lowl[i]
    inner = {}
    def mid(v):
        if v not in inner:
            c = v.co.copy(); c.x *= inset; c.z += 0.02
            inner[v] = bm.verts.new(c)
        return inner[v]
    uvl = bm.loops.layers.uv.active
    cav_faces = []
    for e in (bnd if mouth_uv else []):
        a, b = e.verts
        if a not in upper or b not in upper or a not in twin or b not in twin: continue
        ma, mb = mid(a), mid(b)
        for quad in ((a, b, mb, ma), (ma, mb, twin[b], twin[a])):
            try:
                fc = bm.faces.new(quad); cav_faces.append(fc)
            except ValueError:
                pass
    innerset = set(inner.values())
    for fc in cav_faces:
        for l in fc.loops: l[uvl].uv = mouth_uv[1] if l.vert in innerset else mouth_uv[0]
    bm.normal_update()
    bm.verts.index_update()
    bm.to_mesh(me); me.update()
    lower_idx = {v.index for v in lower}
    # everything below the lip line and in front of the corner moves with the jaw
    for v in bm.verts:
        if v in upper or v in inner.values(): continue
        if -v.co.y > u_corner and f(v) < 0 and head(v): lower_idx.add(v.index)
    cav_idx = {v.index for v in inner.values()}
    lip_pts = [(-v.co.y, v.co.x, v.co.z) for v in upper]
    print('mouth cut: %d edges split, %d cavity faces, %d jaw verts' % (len(cross), len(cav_faces), len(lower_idx)))
    bm.free()
    return lower_idx, cav_idx, lip_pts


def paint_mouth_patch(ob, gum=(0.34, 0.1, 0.09), throat=(0.07, 0.02, 0.02), bands=None):
    """Find a corner of the texture that no face uses and paint a gum-to-throat gradient into it.
    Returns the UVs of its light and dark end."""
    from PIL import Image, ImageDraw
    me = ob.data
    bsdf = [n for n in ob.active_material.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'][0]
    img = bsdf.inputs['Base Color'].links[0].from_node.image
    W, H = img.size
    N = 256
    mask = Image.new('L', (N, N), 0); d = ImageDraw.Draw(mask)
    uvl = me.uv_layers.active.data
    for poly in me.polygons:
        pts = [(uvl[l].uv[0] * N, (1 - uvl[l].uv[1]) * N) for l in poly.loop_indices]
        d.polygon(pts, fill=255, outline=255)
    m = np.array(mask) > 0
    # free cells with a margin (mipmaps blur into the neighbours)
    from scipy.ndimage import binary_dilation
    used = binary_dilation(m, iterations=4)
    used[:2, :] = used[-2:, :] = True; used[:, :2] = used[:, -2:] = True      # keep off the edges of the texture
    free = np.argwhere(~used)
    if not len(free): raise RuntimeError('no free texture space')
    # the free cell furthest inside a free area
    from scipy.ndimage import distance_transform_edt
    dist = distance_transform_edt(~used)
    r, c = np.unravel_index(np.argmax(dist), dist.shape)
    rad = min(dist[r, c] - 1, 6)
    print('mouth patch at cell', r, c, 'radius', rad)
    px = np.empty(W * H * 4, np.float32); img.pixels.foreach_get(px); px = px.reshape(H, W, 4)
    cx, cy = (c + 0.5) / N, 1 - (r + 0.5) / N
    half = rad / N
    x0, x1 = int((cx - half) * W), int((cx + half) * W)
    y0, y1 = int((cy - half) * H), int((cy + half) * H)
    if bands:
        # several horizontal bands, each a gradient from its first to its second colour (left to right)
        nb = len(bands); out = {}
        for bi, (name, c0, c1) in enumerate(bands):
            ya = y0 + (y1 - y0) * bi // nb; yb = y0 + (y1 - y0) * (bi + 1) // nb
            for xx in range(x0, x1):
                t = (xx - x0) / max(1, x1 - x0 - 1)
                px[ya:yb, xx, :3] = [c0[k] * (1 - t) + c1[k] * t for k in range(3)]; px[ya:yb, xx, 3] = 1
            v = (ya + yb) / 2 / H
            out[name] = ((x0 + 0.12 * (x1 - x0)) / W, (x0 + 0.88 * (x1 - x0)) / W, v)
        img.pixels.foreach_set(px.ravel()); img.update(); img.pack()
        # the other maps at the same spot: matt, not metallic, flat (else the mouth shines like polished metal)
        for other in ob.active_material.node_tree.nodes:
            if other.type != 'TEX_IMAGE' or not other.image or other.image == img: continue
            im2 = other.image; W2, H2 = im2.size
            p2 = np.empty(W2 * H2 * 4, np.float32); im2.pixels.foreach_get(p2); p2 = p2.reshape(H2, W2, 4)
            sx, sy = W2 / W, H2 / H
            a0, a1, b0, b1 = int(x0 * sx), int(x1 * sx), int(y0 * sy), int(y1 * sy)
            if 'normal' in im2.name.lower() or any(l.to_node.type == 'NORMAL_MAP' for o in other.outputs for l in o.links):
                p2[b0:b1, a0:a1, :3] = (0.5, 0.5, 1.0)
            else:
                p2[b0:b1, a0:a1, :3] = (1.0, 0.72, 0.0)       # occlusion 1, roughness 0.72, metalness 0
            p2[b0:b1, a0:a1, 3] = 1
            im2.pixels.foreach_set(p2.ravel()); im2.update(); im2.pack()
            print('mouth patch also in', im2.name)
        return out
    for xx in range(x0, x1):
        t = (xx - x0) / max(1, x1 - x0 - 1)
        col = [gum[k] * (1 - t) + throat[k] * t for k in range(3)]
        px[y0:y1, xx, :3] = col; px[y0:y1, xx, 3] = 1
    img.pixels.foreach_set(px.ravel()); img.update(); img.pack()
    u_l = (x0 + 0.15 * (x1 - x0)) / W; u_d = (x0 + 0.85 * (x1 - x0)) / W; v = (y0 + y1) / 2 / H
    return (u_l, v), (u_d, v)


def add_jaw(arm, ob, hinge, chin, lower, cavity, u_corner):
    """A jaw bone (child of the head) that carries the lower jaw; the throat behind the corner follows partly."""
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode='EDIT')
    eb = arm.data.edit_bones
    j = eb.new('jaw'); j.head = Vector(hinge); j.tail = Vector(chin); j.parent = eb['head']; j.use_deform = True
    bpy.ops.object.mode_set(mode='OBJECT')
    vg = ob.vertex_groups.new(name='jaw')
    for v in ob.data.vertices:
        u = -v.co.y
        if v.index in cavity: w = 0.5
        elif v.index in lower: w = min(1.0, 0.35 + 0.65 * (u - u_corner) / 0.25) if u < u_corner + 0.25 else 1.0
        elif u_corner - 0.45 < u <= u_corner and v.co.z < hinge[2] - 0.05:
            w = 0.45 * ((u - (u_corner - 0.45)) / 0.45) ** 1.5           # throat skin stretches a little
        else: continue
        for g in v.groups:
            g.weight *= (1 - w)
        vg.add([v.index], w, 'REPLACE')
        if v.index in cavity:
            ob.vertex_groups['head'].add([v.index], 0.5, 'REPLACE')



def analyse(ob, legs):
    """Joint positions from the shape of the mesh. u = forward (-y)."""
    co = np.array([v.co[:] for v in ob.data.vertices])
    x, y, z = co[:, 0], co[:, 1], co[:, 2]
    u = -y
    H, L = z.max(), u.max() - u.min()
    xmax = np.abs(x).max()
    low = z < H * 0.06
    sets = []

    def leg(side, ua, ub, crotch):
        sel = (x * side > xmax * 0.08) & (z < crotch * 1.05) & (u > ua) & (u < ub)
        line = []
        for k in range(16):
            za, zb = crotch * k / 16, crotch * (k + 1) / 16
            mm = sel & (z >= za) & (z < zb)
            if mm.sum() > 5: line.append(((za + zb) / 2, x[mm].mean(), u[mm].mean()))
        foot = sel & low
        return dict(line=np.array(line), toe_u=float(u[foot].max()), heel_u=float(u[foot].min()), fx=float(x[foot].mean()))

    if legs == 2:
        # bipeds: one leg per side, wherever each foot stands
        feet = {}
        for side in (-1, 1):
            f = low & (x * side > 0)
            feet[side] = (u[f].min(), u[f].max())
        ua, ub = min(f[0] for f in feet.values()), max(f[1] for f in feet.values())
        m = (u > ua - 0.05 * L) & (u < ub + 0.05 * L) & (np.abs(x) < xmax * 0.1)
        crotch = float(np.percentile(z[m], 2)) if m.any() else H * 0.45
        side = {sd: leg(sd, feet[sd][0] - 0.2 * L, feet[sd][1] + 0.2 * L, crotch) for sd in (-1, 1)}
        sets.append(dict(u0=ua, u1=ub, crotch=crotch, side=side))
    else:
        bins = 80
        ub_ = ((u - u.min()) / L * bins).astype(int).clip(0, bins - 1)
        occ = np.bincount(ub_[low], minlength=bins)
        groups = []
        for b in range(bins):
            if occ[b] > 3:
                if groups and groups[-1][1] >= b - 2: groups[-1][1] = b
                else: groups.append([b, b])
        groups.sort(key=lambda g: -occ[g[0]:g[1] + 1].sum())
        groups = sorted(groups[:2])
        uof = lambda b: u.min() + (b + 0.5) / bins * L
        for g in groups:
            u0, u1 = uof(g[0]), uof(g[1])
            m = (u > u0 - 0.03 * L) & (u < u1 + 0.03 * L) & (np.abs(x) < xmax * 0.1)
            crotch = float(np.percentile(z[m], 2)) if m.any() else H * 0.45
            sets.append(dict(u0=u0, u1=u1, crotch=crotch, side={sd: leg(sd, u0 - 0.12 * L, u1 + 0.12 * L, crotch) for sd in (-1, 1)}))
    # body middle line: mean height of each slice (above the legs)
    S = 48
    mid = []
    for k in range(S):
        ua, ubb = u.min() + L * k / S, u.min() + L * (k + 1) / S
        m = (u >= ua) & (u < ubb)
        if not m.any(): mid.append(mid[-1] if mid else ((ua + ubb) / 2, H * 0.5)); continue
        zz = z[m]
        cut = max(zz.min(), min(max(s['crotch'] for s in sets), zz.max() - 0.05))
        sel = zz >= cut
        mid.append(((ua + ubb) / 2, zz[sel].mean() if sel.any() else zz.mean()))
    mid = np.array(mid)
    zmid = lambda uu: float(np.interp(uu, mid[:, 0], mid[:, 1]))
    # top line and belly line of the body (legs left out: only what lies above the crotch)
    cr_max = max(s['crotch'] for s in sets)
    tb = []
    for k in range(S):
        ua, ubb = u.min() + L * k / S, u.min() + L * (k + 1) / S
        m = (u >= ua) & (u < ubb)
        if not m.any(): continue
        zz = z[m]; up = zz[zz >= min(cr_max * 0.98, zz.max() - 0.05)]
        tb.append(((ua + ubb) / 2, zz.max(), up.min() if len(up) else zz.min()))
    tb = np.array(tb)
    top = lambda uu: float(np.interp(uu, tb[:, 0], tb[:, 1]))
    belly = lambda uu: float(np.interp(uu, tb[:, 0], tb[:, 2]))
    return dict(H=H, L=L, umin=u.min(), umax=u.max(), xmax=xmax, sets=sets, zmid=zmid, top=top, belly=belly)


def P(x, u, z):
    return Vector((x, -u, z))


def build_armature(A, cfg):
    """Create bones. Returns the armature object."""
    bpy.ops.object.armature_add(enter_editmode=True, location=(0, 0, 0))
    arm = bpy.context.object; arm.name = 'Rig'
    ad = arm.data; ad.name = 'RigData'
    eb = ad.edit_bones
    for b in list(eb): eb.remove(b)
    zm = A['zmid']
    if 'spineK' in cfg:
        # the backbone runs high in the body (cfg spineK of the depth over the belly); the tail more central
        kb, kt = cfg['spineK'], cfg.get('tailK', 0.6)
        u_end = (A['sets'][0]['u0'] + A['sets'][0]['u1']) / 2
        def zm(uu):
            k = kb if uu >= u_end - 0.5 else kt + (kb - kt) * max(0, 1 - (u_end - 0.5 - uu) / 1.5)
            return A['belly'](uu) + k * (A['top'](uu) - A['belly'](uu))
    hip_set = A['sets'][0]
    cr0 = hip_set['crotch']
    u_hip = sum(float(np.interp(cr0, d['line'][:, 0], d['line'][:, 2])) for d in hip_set['side'].values()) / 2
    u_sh = (A['sets'][1]['u0'] + A['sets'][1]['u1']) / 2 if cfg['legs'] == 4 else u_hip + A['L'] * cfg['chestOff']
    hz = zm(u_hip)

    def bone(name, head, tail, parent=None, deform=True, connect=False):
        b = eb.new(name); b.head = head; b.tail = tail
        if parent: b.parent = eb[parent]; b.use_connect = connect
        b.use_deform = deform
        return b

    bone('root', P(0, u_hip, 0), P(0, u_hip + 1.0, 0), deform=False)
    # spine forward
    u_neck = u_sh + (A['umax'] - u_sh) * cfg['neckAt']
    u_head = u_sh + (A['umax'] - u_sh) * cfg['headAt']
    spine_pts = [u_hip, (u_hip + u_sh) / 2, u_sh, u_neck, (u_neck + u_head) / 2, u_head]
    pz = [zm(a) for a in spine_pts]
    tip = (A['umax'], zm(A['umax'] - 0.02 * A['L']))
    if 'neckPts' in cfg:
        # given by hand: (u, z) of the neck base, the middle of the neck, the skull joint and the snout tip
        nb, nm, hj, tip = cfg['neckPts']
        spine_pts[3:] = [nb[0], nm[0], hj[0]]; pz[3:] = [nb[1], nm[1], hj[1]]
        spine_pts[2] = (spine_pts[1] + nb[0]) / 2 if nb[0] < spine_pts[2] else spine_pts[2]
        pz[2] = zm(spine_pts[2])
    names = ['pelvis', 'spine', 'chest', 'neck1', 'neck2']
    prev = 'root'
    for i, n in enumerate(names):
        a, b = spine_pts[i], spine_pts[i + 1]
        bone(n, P(0, a, pz[i]), P(0, b, pz[i + 1]), prev, connect=i > 0)
        prev = n
    bone('head', P(0, spine_pts[5], pz[5]), P(0, tip[0], tip[1]), 'neck2', connect=True)
    # tail backwards
    tn = cfg['tailBones']
    tail_u = [u_hip - (u_hip - A['umin']) * (k / tn) ** 0.9 for k in range(tn + 1)]
    prev = 'pelvis'
    for k in range(tn):
        a, b = tail_u[k], tail_u[k + 1]
        bone('tail%d' % (k + 1), P(0, a, zm(a)), P(0, b, zm(b)), prev, connect=k > 0)
        prev = 'tail%d' % (k + 1)
    eb['tail1'].use_connect = False
    # legs: joint points first, then (for bipeds) make both legs equally long
    legs = []
    pts = {}
    for li, S in enumerate(A['sets']):
        parent = 'pelvis' if li == 0 else 'chest'
        for side in (-1, 1):
            d = S['side'][side]; line = d['line']
            tag = ('h' if li == 0 else 'f') + ('L' if side > 0 else 'R')
            cr = S['crotch']
            hipz = cr + (zm(float(np.interp(cr, line[:, 0], line[:, 2]))) - cr) * cfg.get('hipK', 0.45)
            if 'jointZ' in cfg: hipz = cfg['jointZ'][li]
            at = lambda zz, line=line: (float(np.interp(zz, line[:, 0], line[:, 1])), float(np.interp(zz, line[:, 0], line[:, 2])))
            hx, hu = at(cr * 0.97)
            hip = P(hx * 0.8, u_hip if cfg['legs'] == 2 else hu, hipz)
            if cfg['legs'] == 2:
                kx, ku = at(hipz * 0.55); knee = P(kx, ku + 0.12, hipz * 0.55)
                ax, au = at(hipz * 0.22); ankle = P(ax, au - 0.1, hipz * 0.22)
                bu = d['toe_u'] - (d['toe_u'] - d['heel_u']) * 0.45
                ball = P(d['fx'], bu, 0.06); toe = P(d['fx'], d['toe_u'], 0.03)
                pts[tag] = [hip, knee, ankle, ball, toe]
            else:
                kx, ku = at(hipz * 0.5); knee = P(kx, ku + (0.08 if li == 0 else -0.08), hipz * 0.5)
                ax, au = at(hipz * 0.16); ankle = P(ax, au, hipz * 0.16)
                ball = P(ax, au + (0.22 if li == 0 else 0.12), 0.05)
                pts[tag] = [hip, knee, ankle, ball]
            pts[tag + '#'] = (parent, li)
    # the same bone lengths on both sides (the model may stand mid-stride): keep hip and ball,
    # keep the direction of the foot bone, and solve the knee again with the mean lengths
    for pre in ('h', 'f'):
        pair = [t for t in (pre + 'L', pre + 'R') if t in pts]
        if len(pair) != 2: continue
        hz = sum(pts[t][0].z for t in pair) / 2
        hy = sum(pts[t][0].y for t in pair) / 2
        for t in pair: pts[t][0].z = hz; pts[t][0].y = hy
        Lm = [sum((pts[t][k + 1] - pts[t][k]).length for t in pair) / 2 for k in range(3)]
        if 'legLens' in cfg: Lm = list(cfg['legLens'][pre])
        for t in pair:
            q = pts[t]; li = pts[t + '#'][1]
            hip, ball = q[0], q[3]
            md = (q[3] - q[2]).normalized()
            ankle = ball - md * Lm[2]
            n = ankle - hip; dd = min(n.length, (Lm[0] + Lm[1]) * 0.995); nh = n.normalized()
            fwd = Vector((0, -1 if (cfg['legs'] == 2 or li == 0) else 1, 0))
            b = (fwd - nh * nh.dot(fwd)).normalized()
            a = math.acos(max(-1, min(1, (Lm[0] ** 2 + dd ** 2 - Lm[1] ** 2) / (2 * Lm[0] * dd))))
            q[1] = hip + (nh * math.cos(a) + b * math.sin(a)) * Lm[0]
            q[2] = hip + nh * dd
            q[3] = q[2] + md * Lm[2]
    for tag in [t for t in pts if not t.endswith('#')]:
        parent, li = pts[tag + '#']
        q = pts[tag]
        bone(tag + '_thigh', q[0], q[1], parent)
        bone(tag + '_shin', q[1], q[2], tag + '_thigh', connect=True)
        bone(tag + '_meta', q[2], q[3], tag + '_shin', connect=True)
        if len(q) > 4: bone(tag + '_toe', q[3], q[4], tag + '_meta', connect=True)
        end = q[3]; knee = q[1]
        # IK target and knee pole (not deforming; kept for reference)
        bone(tag + '_ik', end.copy(), end + Vector((0, -0.6, 0)), 'root', deform=False)
        pole_dir = -1 if li == 0 else 1   # knees point forward (-y), elbows back
        bone(tag + '_pole', knee + Vector((0, pole_dir * 3.0, 0)), knee + Vector((0, pole_dir * 3.0, 0.5)), 'root', deform=False)
        legs.append(tag)
    bpy.ops.object.mode_set(mode='POSE')
    pb = arm.pose.bones
    for tag in legs:
        c = pb[tag + '_meta'].constraints.new('IK')
        c.target = arm; c.subtarget = tag + '_ik'
        c.pole_target = arm; c.pole_subtarget = tag + '_pole'
        c.pole_angle = -math.pi / 2
        c.chain_count = 3
        if tag + '_toe' in pb:
            t = pb[tag + '_toe'].constraints.new('COPY_ROTATION')
            t.target = arm; t.subtarget = tag + '_ik'
    bpy.ops.object.mode_set(mode='OBJECT')
    arm['legs'] = legs
    return arm


def H_ball(A):
    return 0.05


def skin(ob, arm):
    bpy.ops.object.select_all(action='DESELECT')
    ob.select_set(True); arm.select_set(True)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.parent_set(type='ARMATURE_AUTO')
    # vertices that got no weight: give them the nearest deforming bone
    groups = {g.index: g.name for g in ob.vertex_groups}
    empty = [v.index for v in ob.data.vertices if sum(g.weight for g in v.groups) < 1e-4]
    return len(empty)


def make_rigid(ob, bone, test):
    """Vertices for which test(u, z) holds follow `bone` only (horns, frill, beak must not bend)."""
    vg = ob.vertex_groups.get(bone)
    n = 0
    for v in ob.data.vertices:
        w = test(-v.co.y, v.co.z)
        if w <= 0: continue
        for g in v.groups: g.weight *= (1 - w)
        vg.add([v.index], w, 'ADD' if w < 1 else 'REPLACE'); n += 1
    print('rigid', bone, n)



def build_mouth(ob, lip, lip_pts, lower_idx, u_corner, uv, cfg):
    """Inside of the mouth as its own pieces: palate (moves with the skull), floor and tongue (move with
    the jaw), a throat that stretches between them, and two rows of teeth. The edges of palate and floor lie
    on the lip line, so no gap shows. uv: {band: (u at start, u at end, v)} from paint_mouth_patch.
    Returns {'head': set, 'jaw': set, 'blend': {index: jaw weight}}."""
    lu = np.array([p[0] for p in lip]); lz = np.array([p[1] for p in lip])
    zl = lambda uu: float(np.interp(uu, lu, lz))
    me = ob.data
    co = np.array([v.co[:] for v in me.vertices])
    # half width of the lip line along the head, and of the lower jaw (the upper teeth must close outside it,
    # but inside the skin)
    P = np.array(lip_pts)
    u_tip = P[:, 0].max()
    ub = np.linspace(u_corner, u_tip, 40)
    prof = {}
    for sd in (-1, 1):
        half = []
        for uu in ub:
            m = (np.abs(P[:, 0] - uu) < 0.06) & (P[:, 1] * sd > 0)
            half.append(np.abs(P[m, 1]).max() if m.any() else np.nan)
        half = np.array(half); ok = ~np.isnan(half)
        prof[sd] = (ub[ok], half[ok])
    # half width of the lip line on one side (sd = -1, +1), or the narrower of both
    def xl(uu, sd=0):
        if sd: return float(np.interp(uu, *prof[sd]))
        return min(float(np.interp(uu, *prof[-1])), float(np.interp(uu, *prof[1])))
    low = co[list(lower_idx)]
    def jaw_half(uu, zz):
        m = (np.abs(-low[:, 1] - uu) < 0.07) & (np.abs(low[:, 2] - zz) < 0.06)
        return np.abs(low[m, 0]).max() if m.any() else xl(uu) * 0.8
    def jaw_bottom(uu):
        m = np.abs(-low[:, 1] - uu) < 0.07
        return low[m, 2].min() if m.any() else zl(uu) - 0.15
    bm = bmesh.new(); bm.from_mesh(me)
    uvl = bm.loops.layers.uv.active
    made = {'head': [], 'jaw': [], 'blend': []}
    def V(x, u, z, grp, w=None):
        v = bm.verts.new((x, -u, z)); made[grp].append((v, w)); return v
    def F(vs, band, ts):
        try: f = bm.faces.new(vs)
        except ValueError: return
        a, b, vv = uv[band]
        for l, t in zip(f.loops, ts): l[uvl].uv = (a + (b - a) * t, vv)
    NU, NS = 18, 10
    us = np.linspace(u_corner + 0.02, u_tip - 0.015, NU)
    ss = np.linspace(-1, 1, NS + 1)
    depth_p = lambda uu, s: (cfg['palate'] * (1 - s * s) ** 0.6) * (0.6 + 0.4 * (u_tip - uu) / (u_tip - u_corner))
    def depth_f(uu, s):
        room = max(0.02, zl(uu) - jaw_bottom(uu) - 0.05)
        return min(room, cfg['floor'] * (0.5 + 0.5 * (u_tip - uu) / (u_tip - u_corner))) * (1 - s * s) ** 0.6
    pal, flo = [], []
    for uu in us:
        pal.append([V(s * xl(uu, 1 if s > 0 else -1) * 0.99, uu, zl(uu) + depth_p(uu, s), 'head') for s in ss])
        flo.append([V(s * xl(uu, 1 if s > 0 else -1) * 0.99, uu, zl(uu) - depth_f(uu, s), 'jaw') for s in ss])
    # colour runs from the lips (light) to the middle and back to the throat (dark)
    shade = lambda i, j: 0.15 + 0.8 * (i / (NU - 1)) ** 0.7   # dark at the throat, pink towards the lips
    for i in range(NU - 1):
        for j in range(NS):
            t = [shade(i, j), shade(i, j + 1), shade(i + 1, j + 1), shade(i + 1, j)]
            F([pal[i][j], pal[i][j + 1], pal[i + 1][j + 1], pal[i + 1][j]], 'palate', t)
            F([flo[i][j + 1], flo[i][j], flo[i + 1][j], flo[i + 1][j + 1]], 'palate', t)
    # throat: rings between the back edge of palate and floor; the middle rings follow both jaws half way
    NT = 4
    rings = [pal[0]]
    for k in range(1, NT):
        w = k / NT
        rings.append([V(p.co.x * (1 - 0.3 * math.sin(math.pi * w)), -p.co.y - 0.06 * math.sin(math.pi * w), p.co.z * (1 - w) + q.co.z * w, 'blend', w) for p, q in zip(pal[0], flo[0])])
    rings.append(flo[0])
    for k in range(NT):
        for j in range(NS):
            F([rings[k][j], rings[k][j + 1], rings[k + 1][j + 1], rings[k + 1][j]], 'throat', [0.3, 0.3, 0.9, 0.9])
    # tongue: a low rounded ridge on the floor, narrowing to a rounded tip
    tu = np.linspace(u_corner + 0.1, u_tip - cfg['tongueFree'], 10)
    tong = []
    for k, uu in enumerate(tu):
        f = k / (len(tu) - 1)
        w = cfg['tongueW'] * (1 - 0.55 * f ** 2) * (0.6 if k == len(tu) - 1 else 1)
        row = []
        for s in np.linspace(-1, 1, 9):
            fz = zl(uu) - depth_f(uu, s * w / max(xl(uu), 1e-3))
            row.append(V(s * w, uu, fz + 0.012 + cfg['tongueH'] * (1 - s * s) ** 0.5 * (1 - 0.4 * f), 'jaw'))
        tong.append(row)
    for k in range(len(tu) - 1):
        for j in range(8):
            F([tong[k][j], tong[k][j + 1], tong[k + 1][j + 1], tong[k + 1][j]], 'tongue', [0.2 + 0.6 * k / 9] * 4)
    tipc = V(0, tu[-1] + 0.06, tong[-1][4].co.z - 0.01, 'jaw')
    for j in range(8): F([tong[-1][j], tong[-1][j + 1], tipc], 'tongue', [0.8, 0.8, 0.9])
    # teeth: curved cones, longest a third of the way back, the upper row closing outside the lower one
    def tooth(x, u, z, length, r, down, grp, lean):
        n = 6; base = []
        for k in range(n):
            a = 2 * math.pi * k / n
            base.append(V(x + r * math.cos(a) * 0.7, u + r * math.sin(a), z, grp))
        d = -1 if down else 1
        mid = V(x - 0.15 * r * (1 if x > 0 else -1), u - lean * 0.45 * length, z + d * 0.55 * length, grp)
        midr = []
        for k in range(n):
            a = 2 * math.pi * k / n
            midr.append(V(mid.co.x + 0.6 * r * math.cos(a) * 0.7, -mid.co.y + 0.6 * r * math.sin(a), mid.co.z, grp))
        tip = V(x - 0.2 * r * (1 if x > 0 else -1), u - lean * length, z + d * length, grp)
        for k in range(n):
            k2 = (k + 1) % n
            F([base[k], base[k2], midr[k2], midr[k]], 'tooth', [0.0, 0.0, 0.5, 0.5])
            F([midr[k], midr[k2], tip], 'tooth', [0.5, 0.5, 1.0])
        bm.verts.remove(mid)
    nT = cfg['teeth']
    for side in (-1, 1):
        for k in range(nT):
            f = (k + 0.5) / nT
            uu = u_tip - 0.07 - f * (u_tip - u_corner - 0.25)
            size = 0.55 + 0.45 * math.sin(math.pi * min(1, f * 1.4)) ** 0.7
            jh = jaw_half(uu, zl(uu) - 0.04)
            # upper tooth: in the gum just inside the lip, outside the lower jaw when the mouth is shut
            xu = side * min(xl(uu, side) * 0.9, jh + 0.02)
            Lu = min(cfg['toothL'] * size, zl(uu) - jaw_bottom(uu) - 0.04)
            tooth(xu, uu, zl(uu) + 0.03, Lu, cfg['toothR'] * size, True, 'head', 0.25)
            # lower tooth: a little behind, inside the upper row
            ul = uu - 0.04
            xlo = side * min(jh * 0.82, xl(ul, side) * 0.75)
            tooth(xlo, ul, zl(ul) - 0.03, cfg['toothL'] * 0.8 * size, cfg['toothR'] * 0.85 * size, False, 'jaw', -0.15)
    bm.normal_update()
    bm.verts.index_update()
    bm.to_mesh(me); me.update()
    out = {'head': {v.index for v, _ in made['head'] if v.is_valid},
           'jaw': {v.index for v, _ in made['jaw'] if v.is_valid},
           'blend': {v.index: w for v, w in made['blend'] if v.is_valid}}
    bm.free()
    print('mouth: palate/floor %dx%d, throat %d rings, tongue %d, %d teeth' % (NU, NS, NT, len(tu), 4 * nT))
    return out


def weight_mouth(ob, parts):
    """Mouth pieces follow exactly one bone (or both jaws in the throat)."""
    for grp_name, idx in (('head', parts['head']), ('jaw', parts['jaw'])):
        for i in idx:
            v = ob.data.vertices[i]
            for g in v.groups: g.weight = 0.0
            ob.vertex_groups[grp_name].add([i], 1.0, 'REPLACE')
    for i, w in parts['blend'].items():
        v = ob.data.vertices[i]
        for g in v.groups: g.weight = 0.0
        ob.vertex_groups['jaw'].add([i], w, 'REPLACE'); ob.vertex_groups['head'].add([i], 1 - w, 'REPLACE')
