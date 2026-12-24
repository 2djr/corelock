"""영웅 총 여덟 종(서리결정, 용암굴, 태엽공방, 단청, 청자, 독버섯, 로켓 발사, 해적선)을 블렌더로 빚어 굽는다 (게임이 도는 데는 필요 없고, 모델을 고칠 때만 쓴다).

    pip install bpy opencv-python-headless numpy scipy triangle OpenEXR
    python3 tools/hero.py <작업 폴더> [ice lava gear eaves celadon shroom rocket pirate] [--only core,mag]

결과: public/art/gun-이름.webp (색), gun-이름-n.webp (법선 + 재질), public/relief8.js (모양)
총을 부품(modules)으로 나눠 빚고, 부품마다 옆, 위, 뒤에서 한 번씩 구워 한 장에 모은다. 총 종류마다 다른 부품을 골라 끼우는 일은 public/hero8.js가 한다.
좌표는 게임 단위 [앞뒤 z(앞이 -), 높이 y, 가운데에서 바깥으로 x]. 총은 좌우가 같아 왼쪽 반만 굽는다. 모양은 tools/hero_이름.py에 적는다.
"""
import importlib, json, math, os, sys
import bpy, cv2, numpy as np, triangle, OpenEXR
from mathutils import Vector
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, ROOT + '/tools')
U, TW, SS = 143.0, 2048, 2  # 길이 1의 화소 수, 그림 폭, 굽는 배율
TAU = math.tau

# ---- 도형 ---- 블렌더 좌표 (X, Y, Z) = 게임 (z, x, y). 카메라가 -Y에 있으므로 바깥(왼쪽)은 -Y
def link(o, m=None, bev=0, seg=3, ang=32):
    COL.objects.link(o)
    if m: o.data.materials.append(m)
    if bev:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(ang); b.harden_normals = True
    return o
def raw(V, F, m, bev=0, smooth=False, **k):
    me = bpy.data.meshes.new('m'); me.from_pydata([(z, -x, y) for z, y, x in V], [], F); me.validate(); me.update()
    import bmesh; b = bmesh.new(); b.from_mesh(me); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(me); b.free()
    for p in me.polygons: p.use_smooth = smooth or bev > 0
    return link(bpy.data.objects.new('o', me), m, bev, **k)
def prism(p, t, m, bev=.04, x0=None, **k):  # 옆모습 p를 바깥 t까지. x0이 없으면 반대쪽까지 뚫린 통짜
    a = -t if x0 is None else x0; n = len(p); return raw([(z, y, t) for z, y in p] + [(z, y, a) for z, y in p], [list(range(n)), list(range(2 * n - 1, n - 1, -1))] + [[i, (i + 1) % n, (i + 1) % n + n, i + n] for i in range(n)], m, bev, **k)
def box(z0, z1, y0, y1, x0, x1, m, bev=.03, **k): return prism([(z0, y0), (z1, y0), (z1, y1), (z0, y1)], x1, m, bev, x0, **k)
def spin(prof, m, y=0, x=0, axis='z', c=0, n=40, a0=0, a1=TAU, smooth=True, bev=0):  # 옆선 [(축을 따라, 반지름)]을 돌린다. axis z: 총열 방향, x: 바깥 방향, y: 위 방향. c: 축 위의 원점
    V, F = [], []; full = abs(a1 - a0 - TAU) < 1e-6; k = n if full else n + 1
    for s, r in prof:
        for j in range(k):
            a = a0 + (a1 - a0) * j / n; p, q = math.cos(a) * r, math.sin(a) * r; V.append({'z': (c + s, y + p, x + q), 'x': (c + p, y + q, x + s), 'y': (c + p, y + s, x + q)}[axis])
    for i in range(len(prof) - 1):
        for j in range(n if full else n): a, b = i * k + j, i * k + (j + 1) % k; F.append([a, b, b + k, a + k])
    for i in (0, len(prof) - 1):
        if prof[i][1] > 1e-4 and tuple(prof[0]) != tuple(prof[-1]): F.append([i * k + j for j in range(k)])
    o = raw(V, F, m, bev, smooth); 
    if smooth and not bev: o.data.set_sharp_from_angle(angle=math.radians(38))
    return o
def rod(z0, z1, r, m, y=0, x=0, b=.02, **k): b = min(b, r * .5, abs(z1 - z0) * .4); s = 1 if z1 > z0 else -1; return spin([(z0, r - b), (z0 + b * s, r), (z1 - b * s, r), (z1, r - b)], m, y, x, **k)
def pin(z, y, r, x0, x1, m, b=.02, **k): b = min(b, r * .5, (x1 - x0) * .5); return spin([(x0, r), (x1 - b, r), (x1, r - b)], m, y=y, c=z, axis='x', **k)
def ball(z, y, x, r, m, s=(1, 1, 1), n=24): return raw([(z + math.cos(a) * math.sin(b) * r * s[0], y + math.cos(b) * r * s[1], x + math.sin(a) * math.sin(b) * r * s[2]) for b in [math.pi * (i + .02) / (n // 2 + .04) for i in range(n // 2 + 1)] for a in [TAU * j / n for j in range(n)]], [[i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j] for i in range(n // 2) for j in range(n)] + [list(range(n)), list(range(n // 2 * n, n // 2 * n + n))], m, smooth=True)
def tube(P, r, m, n=12, sub=6, flat=1, tip=False):  # 점들을 매끄럽게 지나는 관. r: 굵기 또는 점마다의 굵기. flat: 바깥 방향으로 납작한 정도
    P = [Vector(p) for p in P]; R = r if isinstance(r, (list, tuple)) else [r] * len(P); Q, S = [], []
    for i in range(len(P) - 1):
        a, b, c, d = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, len(P) - 1)]
        for j in range(sub): t = j / sub; Q.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)); S.append(R[i] + (R[i + 1] - R[i]) * t)
    Q.append(P[-1]); S.append(R[-1]); V, F = [], []; up = Vector((0, 0, 1))
    for i, q in enumerate(Q):
        d = (Q[min(i + 1, len(Q) - 1)] - Q[max(i - 1, 0)]).normalized(); a = d.cross(up); a = d.cross(Vector((0, 1, 0))) if a.length < .05 else a; a.normalize(); up = a.cross(d).normalized()
        for j in range(n): e = TAU * j / n; V.append(tuple(q + a * math.cos(e) * S[i] + up * math.sin(e) * S[i] * flat))
    for i in range(len(Q) - 1): F += [[i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j] for j in range(n)]
    F += [list(range(n)), list(range(len(Q) * n - n, len(Q) * n))]; return raw(V, F, m, smooth=True)
def crystal(z, y, x, l, r, d, m, n=6, tw=0, bev=.008):  # 육각 수정. d: 자라는 방향 (z, y, x)
    d = Vector(d).normalized(); a = d.orthogonal().normalized(); b = d.cross(a); o = Vector((z, y, x)); V = []
    for t, k in ((0, .6), (.45, 1)): V += [tuple(o + d * l * t + (a * math.cos(TAU * j / n + tw) + b * math.sin(TAU * j / n + tw)) * r * k * (1 + .16 * math.sin(j * 2.3 + z * 9))) for j in range(n)]
    V.append(tuple(o + d * l + a * r * .1)); return raw(V, [[j, (j + 1) % n, (j + 1) % n + n, j + n] for j in range(n)] + [[j + n, (j + 1) % n + n, 2 * n] for j in range(n)] + [list(range(n))], m, bev, seg=2, ang=12)
def gear(z, y, x0, x1, r, n, m, hub=None, spokes=5, a=0, bev=.012, tooth=.13):
    p = []; h = r * tooth * 14 / n * 1.35
    for i in range(n):
        for f, q in ((-.30, r - h), (-.18, r), (.18, r), (.30, r - h)): t = a + TAU * (i + f) / n; p.append((z + math.cos(t) * q, y + math.sin(t) * q))
    o = prism(p, x1, m, bev, x0); 
    if spokes:
        for i in range(spokes): t0, t1 = a + TAU * (i + .13) / spokes, a + TAU * (i + .87) / spokes; cut(o, [(z + math.cos(t) * q, y + math.sin(t) * q) for q, ts in ((r * .7, np.linspace(t0, t1, 7)), (r * .34, np.linspace(t1 - .12, t0 + .12, 5))) for t in ts])
    pin(z, y, r * .24, x0, x1 + .04, hub or m); return o
def cut(o, p, x0=-9, x1=9):  # 옆모습 p로 도려낸다 (바깥 x0~x1)
    c = prism(p, x1, None, 0, x0); c.hide_render = True; b = o.modifiers.new('c', 'BOOLEAN'); b.object = c; b.operation = 'DIFFERENCE'; b.solver = 'EXACT'
    i = o.modifiers.find('b'); 
    if i >= 0: o.modifiers.move(len(o.modifiers) - 1, i)
    return o
def disc(z, y, r, n=32, a0=0, a1=TAU): return [(z + math.cos(a0 + (a1 - a0) * i / n) * r, y + math.sin(a0 + (a1 - a0) * i / n) * r) for i in range(n + (abs(a1 - a0 - TAU) > 1e-6))]
def rnd(p, r, n=5):  # 모서리를 둥글린 다각형. r: 하나 또는 점마다
    o = []; k = len(p); R = r if isinstance(r, (list, tuple)) else [r] * k
    for i in range(k):
        a, b, c = [np.array(p[j % k], float) for j in (i - 1, i, i + 1)]; u, v = a - b, c - b; lu, lv = np.hypot(*u), np.hypot(*v); q = min(R[i], lu * .48, lv * .48)
        if q < 1e-3: o.append(tuple(b)); continue
        s, e = b + u / lu * q, b + v / lv * q; o += [tuple((1 - t) ** 2 * s + 2 * t * (1 - t) * b + t * t * e) for t in np.linspace(0, 1, n)]
    return o
def spl(p, k=6, closed=True):  # 점들을 매끄럽게 지나는 선
    P = [np.array(q, float) for q in p]; n = len(P); o = []; at = (lambda i: P[i % n]) if closed else (lambda i: P[min(max(i, 0), n - 1)])
    for i in range(n if closed else n - 1):
        a, b, c, d = at(i - 1), at(i), at(i + 1), at(i + 2)
        for j in range(k): t = j / k; o.append(tuple(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)))
    if not closed: o.append(tuple(P[-1]))
    return o
def screw(z, y, x, r, m, a=.6): o = pin(z, y, r, x - .06, x + .025, m, .012, n=20); cut(o, [(z + math.cos(a + d) * q, y + math.sin(a + d) * q) for q, d in ((r * .8, -.22), (r * .8, .22), (-r * .8, -.22), (-r * .8, .22))], x + .004, 9); return o
def rail(z0, z1, y, m, w=.2, h=.12, step=.17):  # 윗레일
    box(z0, z1, y, y + h * .5, -w * .8, w * .8, m, .012); n = int((z1 - z0) / step)
    for i in range(n): z = z0 + (i + .5) * (z1 - z0) / n; box(z - step * .3, z + step * .3, y + h * .3, y + h, -w, w, m, .015)
def warp(o, f):  # 점마다 옮긴다. f(z, y, x) -> (z, y, x)
    for v in o.data.vertices: z, y, x = f(v.co.x, v.co.z, -v.co.y); v.co = (z, -x, y)
    return o
def dense(o, k=2): s = o.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = k; s.subdivision_type = 'SIMPLE'; return o
def rough(o, size, amt, k=3, kind='CLOUDS'):  # 겉을 울퉁불퉁하게 (바위, 나무)
    b = o.modifiers.new('r', 'REMESH'); b.mode = 'VOXEL'; b.voxel_size = .022; t = bpy.data.textures.new('t', kind); t.noise_scale = size; 
    if kind == 'CLOUDS': t.noise_depth = 3
    d = o.modifiers.new('d', 'DISPLACE'); d.texture = t; d.strength = amt; d.mid_level = .5; d.texture_coords = 'GLOBAL'
    for p in o.data.polygons: p.use_smooth = True
    b.use_smooth_shade = True; return o

# ---- 재질 ----
def rgb(h, k=1): h = h.lstrip('#'); return tuple(min(1, (int(h[i:i + 2], 16) / 255) ** 2.2 * k) for i in (0, 2, 4)) + (1,)
MATS = {}
def mat(name, c, rough=.45, metal=0., c2=None, ns=3., wear=None, wm=None, wk=1., dirt=.6, dc='#120d0a', bump=.0, bs=30., glow=0., gc=None, coat=0., trans=0., ior=1.45, img=None, sss=0., stretch=(1, 1, 1), mix=None, vein=None, sharp=0):
    """c, c2: 얼룩으로 섞이는 두 색. wear: 닳은 모서리의 색(wm: 그 금속성). dirt: 틈의 때. img: (BGR 배열, z0, y1, 길이) 옆에서 비추는 무늬. vein: (색, 크기, 굵기, 빛) 갈라진 금. glow: 스스로 내는 빛"""
    if name in MATS: return MATS[name]
    m = MATS[name] = bpy.data.materials.new(name); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear()
    def nd(t, **k):
        n = N.new('ShaderNode' + t)
        for a, v in k.items():
            if a.startswith('i_'): n.inputs[a[2:].replace('_', ' ')].default_value = v
            else: setattr(n, a, v)
        return n
    def mth(op, a, b=0., c=0.):
        n = nd('Math', operation=op)
        for i, v in enumerate((a, b, c)):
            if isinstance(v, (int, float)): n.inputs[i].default_value = v
            else: L.new(v, n.inputs[i])
        return n.outputs[0]
    def mixc(f, a, b, mode='MIX'):
        n = nd('Mix', data_type='RGBA', blend_type=mode); n.clamp_factor = True
        for i, v in ((0, f), (6, a), (7, b)):
            if isinstance(v, (int, float, tuple)): n.inputs[i].default_value = v
            else: L.new(v, n.inputs[i])
        return n.outputs[2]
    def ramp(v, a, b): n = nd('MapRange'); n.interpolation_type = 'SMOOTHSTEP'; L.new(v, n.inputs[0]); n.inputs[1].default_value = a; n.inputs[2].default_value = b; return n.outputs[0]
    geo = nd('NewGeometry'); mp = nd('Mapping'); L.new(geo.outputs['Position'], mp.inputs[0]); mp.inputs['Scale'].default_value = stretch
    noise = lambda s, d=5., w=0.: (lambda n: (L.new(mp.outputs[0], n.inputs['Vector']), n.outputs['Fac' if 'Fac' in n.outputs else 0])[1])(nd('TexNoise', i_Scale=s, i_Detail=d, i_Distortion=w))
    col = rgb(c)
    if img is not None:
        a, z0, y1, wid = img; h, w = a.shape[:2]; im = bpy.data.images.new(name, w, h); px = np.ones((h, w, 4), np.float32); px[..., :3] = a[::-1, :, ::-1] / 255.; im.pixels.foreach_set(px.ravel()); im.pack(); s = nd('SeparateXYZ'); L.new(geo.outputs['Position'], s.inputs[0]); cb = nd('CombineXYZ'); L.new(mth('DIVIDE', mth('SUBTRACT', s.outputs[0], z0), wid), cb.inputs[0]); L.new(mth('ADD', 1., mth('DIVIDE', mth('SUBTRACT', s.outputs[2], y1), wid * h / w)), cb.inputs[1]); t = nd('TexImage', image=im); L.new(cb.outputs[0], t.inputs[0]); col = t.outputs[0]
    if c2: col = mixc(ramp(noise(ns), .5 - .25 * (1 - sharp), .51 + .25 * (1 - sharp)), col, rgb(c2)) if sharp else mixc(mth('MULTIPLY', ramp(noise(ns), .25, .75), .16 if metal else .45), col, rgb(c2))
    else: col = mixc(mth('MULTIPLY', ramp(noise(ns), .3, .75), .22), col, (0, 0, 0, 1))
    if mix: col = mix(nd, L, mth, mixc, ramp, noise, geo, col)
    ro = mth('ADD', rough, mth('MULTIPLY', mth('SUBTRACT', noise(ns * 4 + 4), .5), .3)); me = metal; em = None; gk = 0.
    if vein:
        vc, vs, vw, vg = vein; vo = nd('TexVoronoi', feature='DISTANCE_TO_EDGE', i_Scale=vs); ad = nd('VectorMath', operation='ADD'); nn = nd('TexNoise', i_Scale=vs * 2.2, i_Detail=3.); L.new(geo.outputs['Position'], nn.inputs['Vector']); sc = nd('VectorMath', operation='SCALE'); L.new(nn.outputs[1], sc.inputs[0]); sc.inputs['Scale'].default_value = .35 / vs; L.new(geo.outputs['Position'], ad.inputs[0]); L.new(sc.outputs[0], ad.inputs[1]); L.new(ad.outputs[0], vo.inputs['Vector']); v = ramp(vo.outputs['Distance'], vw, vw * .35); col = mixc(v, col, rgb(vc)); 
        if vg: gk = mth('MULTIPLY', v, vg)
        elif vg is None: me = mth('MAXIMUM', me, v)
    if dirt:
        ao = nd('AmbientOcclusion', samples=5, i_Distance=.16); col = mixc(mth('MULTIPLY', ramp(ao.outputs['AO'], .95, .35), dirt), col, rgb(dc))
    if wear:
        bv = nd('Bevel', samples=4, i_Radius=.022); dt = nd('VectorMath', operation='DOT_PRODUCT'); L.new(bv.outputs[0], dt.inputs[0]); L.new(geo.outputs['Normal'], dt.inputs[1]); e = ramp(dt.outputs['Value'], .985, .86); e = mth('MULTIPLY', mth('MULTIPLY', e, mth('ADD', .45, mth('MULTIPLY', ramp(noise(9., 6.), .3, .6), .55))), wk); col = mixc(e, col, rgb(wear)); 
        if wm is not None: me = mth('ADD', mth('MULTIPLY', me, mth('SUBTRACT', 1., e)), mth('MULTIPLY', e, wm))
    b = nd('BsdfPrincipled'); out = nd('OutputMaterial'); L.new(b.outputs[0], out.inputs[0])
    def put(k, v): i = b.inputs[k]; (L.new(v, i) if not isinstance(v, (int, float, tuple)) else setattr(i, 'default_value', v))
    put('Base Color', col); put('Roughness', ro); put('Metallic', me); put('IOR', ior); put('Coat Weight', coat); put('Coat Roughness', .08); put('Transmission Weight', trans)
    if sss: put('Subsurface Weight', sss); put('Subsurface Radius', (.12, .08, .06)); put('Subsurface Scale', 1.)
    if glow: gk = glow
    if not (isinstance(gk, float) and gk == 0): put('Emission Color', rgb(gc) if gc else col); put('Emission Strength', gk)
    if bump: bp = nd('Bump', i_Strength=bump, i_Distance=.02); L.new(noise(bs, 6.), bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal'])
    a = nd('OutputAOV', aov_name='mk'); cb = nd('CombineXYZ')
    for i, v in enumerate((me, mth('MINIMUM', gk, 1.) if not isinstance(gk, float) else min(gk, 1.))): (L.new(v, cb.inputs[i]) if not isinstance(v, (int, float)) else setattr(cb.inputs[i], 'default_value', v))
    L.new(cb.outputs[0], a.inputs['Color']); return m

def tones(*cs, k=.5, st=(3, 9, 1.2)):  # 깎은 면마다 다른 색: 면의 방향으로 cs(어두운 → 밝은)에서 고르고, 결을 얹는다. mat의 mix
    def f(nd, L, mth, mixc, ramp, noise, geo, col):
        def dot(v): n = nd('VectorMath', operation='DOT_PRODUCT'); L.new(geo.outputs['True Normal'], n.inputs[0]); n.inputs[1].default_value = v; return n.outputs['Value']
        mp = nd('Mapping'); L.new(geo.outputs['Position'], mp.inputs[0]); mp.inputs['Scale'].default_value = st; n = nd('TexNoise', i_Scale=1., i_Detail=4., i_Distortion=.6); L.new(mp.outputs[0], n.inputs['Vector'])
        t = mth('ADD', mth('MULTIPLY', ramp(dot((.35, -.3, .75)), -.5, 1.), 1 - k), mth('MULTIPLY', mth('ADD', .5, mth('MULTIPLY', mth('SINE', dot((5.1, 3.3, 6.7))), .5)), k)); t = mth('ADD', t, mth('MULTIPLY', mth('SUBTRACT', n.outputs[0], .5), .9)); c = rgb(cs[0]); m = len(cs) - 1
        for i in range(m): c = mixc(ramp(t, i / m, (i + 1) / m), c, rgb(cs[i + 1]))
        return c
    return f

# ---- 굽기 ----
def studio():
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.device = 'CPU'; c.samples = int(os.environ.get('SPP', 12)); c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.max_bounces = 6; c.transmission_bounces = 6; c.sample_clamp_indirect = 4; c.pixel_filter_type = 'BOX'; c.filter_width = 1.; s.render.film_transparent = True; s.render.use_persistent_data = False; s.view_settings.view_transform = 'Raw'
    v = s.view_layers[0]; v.use_pass_normal = v.use_pass_position = True; a = v.aovs.add(); a.name = 'mk'; a.type = 'COLOR'
    r = s.render.image_settings; r.media_type = 'MULTI_LAYER_IMAGE'; r.file_format = 'OPEN_EXR_MULTILAYER'; r.color_depth = '32'; r.exr_codec = 'ZIP'
    # 스튜디오 조명: 위가 밝은 고른 빛에 긴 소프트박스 몇 개. 그림에는 빛을 조금만 굽고 나머지는 게임의 빛이 얹는다
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; h, W = 128, 256; e = np.zeros((h, W, 4), np.float32); t = np.linspace(-1, 1, h)[:, None]; g = .62 + .38 * t; e[..., :3] = (g[..., None] * np.array([1, 1, 1.03])); 
    yy, xx = np.mgrid[:h, :W]; az = xx / W * 360; el = (yy / h - .5) * 180
    for a0, a1, b0, b1, p in ((20, 160, 48, 66, 2.6), (200, 340, 48, 66, 2.6), (40, 130, 8, 16, 1.3), (225, 320, 8, 16, 1.6), (0, 360, 78, 90, 1.6), (200, 340, -28, -20, .7)): k = np.clip((az - a0) / 6, 0, 1) * np.clip((a1 - az) / 6, 0, 1) * np.clip((el - b0) / 3, 0, 1) * np.clip((b1 - el) / 3, 0, 1); e[..., :3] += k[..., None] * p
    e[..., 3] = 1; im = bpy.data.images.new('env', W, h, float_buffer=True); im.pixels.foreach_set(e.ravel()); im.pack(); n = w.node_tree; t = n.nodes.new('ShaderNodeTexEnvironment'); t.image = im; bg = next(q for q in n.nodes if q.type == 'BACKGROUND') if any(q.type == 'BACKGROUND' for q in n.nodes) else n.nodes.new('ShaderNodeBackground'); n.links.new(t.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = .62
    if not any(q.type == 'OUTPUT_WORLD' for q in n.nodes): n.links.new(bg.outputs[0], n.nodes.new('ShaderNodeOutputWorld').inputs[0])
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); s.collection.objects.link(cam); s.camera = cam; cam.data.type = 'ORTHO'; cam.data.clip_start = .01; cam.data.clip_end = 100; return s, cam

def shoot(s, cam, view, rect, tmp):  # rect: 화소 [폭, 높이]와 왼쪽 위의 자리. 돌려주는 것: 색, 가림, 법선, 자리, 재질
    a, b, w, h = rect; cx, cy = a + w / U / 2, b - h / U / 2
    if view == 'side': cam.location = (cx, -20, cy); cam.rotation_euler = (math.pi / 2, 0, 0)
    elif view == 'top': cam.location = (cx, -h / U / 2, 20); cam.rotation_euler = (math.pi, 0, 0); cam.rotation_euler = (0, 0, 0)
    else: cam.location = (20, -w / U / 2, cy); cam.rotation_euler = (math.pi / 2, 0, math.pi / 2)
    cam.data.sensor_fit = 'HORIZONTAL'; cam.data.ortho_scale = w / U; s.render.resolution_x, s.render.resolution_y = w * SS, h * SS; s.render.resolution_percentage = 100; s.render.filepath = tmp + '/r.exr'; bpy.ops.render.render(write_still=True)
    p = {k: c for q in OpenEXR.File(tmp + '/r.exr', separate_channels=True).parts for k, c in q.channels.items()}; g = lambda n: next(c.pixels for k, c in p.items() if k.endswith('.' + n))
    out = [np.dstack([g('Combined.' + c) for c in 'RGB']), g('Combined.A'), np.dstack([g('Normal.' + c) for c in 'XYZ']), np.dstack([g('Position.' + c) for c in 'XYZ']), np.dstack([g('mk.' + c) for c in 'RG'])]

    if view == 'back': out = [o[:, ::-1] for o in out]
    return [o.astype(np.float32) for o in out]
half = lambda a: cv2.resize(a, (a.shape[1] // SS, a.shape[0] // SS), interpolation=cv2.INTER_AREA)

from hero_mesh import simplify, enc
def bake(name, work, only=None):
    global COL
    D = importlib.import_module('hero_' + name); tmp = f'{work}/{name}'; os.makedirs(tmp, exist_ok=True); done = {}
    for part, fn in D.PARTS.items():
        f = f'{tmp}/{part}.npz'
        if only and part not in only and os.path.exists(f): done[part] = dict(np.load(f)); continue
        MATS.clear(); s, cam = studio(); COL = s.collection; fn(); dg = bpy.context.evaluated_depsgraph_get(); dg.update(); B = []
        for o in COL.objects:
            if o.type == 'MESH' and not o.hide_render: e = o.evaluated_get(dg); B += [o.matrix_world @ v.co for v in e.to_mesh().vertices]
        B = np.array(B); clip = getattr(D, 'CLIP', {}).get(part); z0, z1, y0, y1 = B[:, 0].min(), B[:, 0].max(), B[:, 2].min(), B[:, 2].max(); d = -B[:, 1].min()
        if clip: z0, z1, y0, y1 = [v if c is None else c for v, c in zip((z0, z1, y0, y1), clip)]
        z0, y1 = z0 - 3 / U, y1 + 3 / U; w, h, t = [int(math.ceil(v * U)) + 3 for v in (z1 - z0, y1 - y0, d)]; O = dict(o=np.array([z0, y1]), wh=np.array([w, h, t]))
        for v, r in (('side', (z0, y1, w, h)), ('top', (z0, y1, w, t)), ('back', (0, y1, t, h))):
            for n, a in zip(('c', 'a', 'n', 'p', 'm'), shoot(s, cam, v, r, tmp)): O[v + n] = half(a) if n != 'p' else a[::SS, ::SS] / np.maximum(O[v + 'a_'], 1e-3)[..., None]; O[v + 'a_'] = a[::SS, ::SS] if n == 'a' else O.get(v + 'a_')
            O.pop(v + 'a_')
        np.savez(f, **O); done[part] = O; print(name, part, w, h, t, flush=True)
    return done, D

def pack(done):  # 높은 그림부터 선반에 꽂는다
    S = {(k, v): o[v + 'a'].shape for k, o in done.items() for v in ('side', 'top', 'back')}; sky = np.zeros(TW + 1, int); at = {}
    for k in sorted(S, key=lambda k: -S[k][0] * 10 - S[k][1]): h, w = S[k][0] + 6, S[k][1] + 6; y, x = min((sky[x:x + w].max(), x) for x in range(0, TW - w, 4)); at[k] = (x + 3, y + 3); sky[x:x + w] = y + h
    return at, int(sky.max())

def agree(o):  # 옆 그림에서 위나 뒤로 많이 기운 자리는 위·뒤에서 본 색으로 바꿔, 두 그림이 만나는 선이 보이지 않게 한다
    a = np.maximum(o['sidea'], 1e-3)[..., None]; c = o['sidec'] / a; n = o['siden'] / a; p = o['sidep']; z0, y1 = o['o']
    for v, ax, sg in (('top', 2, 1), ('back', 0, 1)):
        C = o[v + 'c'] / np.maximum(o[v + 'a'], 1e-3)[..., None]; h, w = C.shape[:2]; d = -p[..., 1] * U; i, j = (d, (p[..., 0] - z0) * U) if v == 'top' else ((y1 - p[..., 2]) * U, d)
        ok = (i >= 0) & (j >= 0) & (i < h - 1) & (j < w - 1) & (o['sidea'] > .6); I, J = np.clip(np.nan_to_num(i), 0, h - 1).astype(int), np.clip(np.nan_to_num(j), 0, w - 1).astype(int); q = o[v + 'p'][I, J]
        k = np.clip((n[..., ax] - .35) / .4, 0, 1); k = k * k * (3 - 2 * k) * ok * (o[v + 'a'][I, J] > .9) * (np.abs(q[..., ax] - p[..., ax]) < .05); c = c * (1 - k[..., None]) + C[I, J] * k[..., None]
    o['sidec'] = (c * a).astype(np.float32)

def build(name, work, only=None):
    done, D = bake(name, work, only); at, H = pack(done); H = math.ceil(H / 4) * 4; col = np.zeros((H, TW, 3), np.float32); al = np.zeros((H, TW), np.float32); nm = np.dstack([np.full((H, TW), v, np.float32) for v in (.5, .5, .5)]); hi, lo = [], []
    for k, o in done.items():
        agree(o); w, h, t = [int(v) for v in o['wh']]; R = {v: at[k, v] for v in ('side', 'top', 'back')}
        for v, (X, Y) in R.items():
            a = np.clip(o[v + 'a'], 0, 1); hh, ww = a.shape; n = o[v + 'n'] / np.maximum(a, 1e-3)[..., None]; n = n / np.maximum(np.linalg.norm(n, axis=2, keepdims=True), 1e-3); m = o[v + 'm'] / np.maximum(a, 1e-3)[..., None]
            nx, ny = dict(side=(n[..., 0], n[..., 2]), top=(n[..., 0], n[..., 1]), back=(-n[..., 1], n[..., 2]))[v]  # 그림의 오른쪽과 위쪽으로 기운 정도
            col[Y:Y + hh, X:X + ww] = o[v + 'c'] / np.maximum(a, 1e-3)[..., None]; al[Y:Y + hh, X:X + ww] = a > .6; mk = np.clip(.5 + np.clip(m[..., 0], 0, 1) * .5 * (m[..., 1] < .1) - np.clip(m[..., 1], 0, 1) * .5, 0, 1)
            nm[Y:Y + hh, X:X + ww] = np.dstack([mk, np.clip(ny * .92, -1, 1) * .5 + .5, np.clip(nx * .92, -1, 1) * .5 + .5])
        B = int(D.BUDGET.get(k, 260) * .78); hi.append(enc(k, o, R, *simplify(o, B, 1.0))); lo.append(enc(k, o, R, *simplify(o, max(24, B // 6), 3.4)))
        print(k, 'hi', hi[-1]['N'], 'lo', lo[-1]['N'])
    ex = getattr(D, 'EXPO', 1.0); c = np.clip(col[..., ::-1] * ex, 0, None); c = np.where(c > .7, .7 + .3 * np.tanh((c - .7) / .3), c); c = np.sqrt(np.clip(c, 0, 1)) * 255  # 게임은 색을 제곱해서 읽는다
    def bleed(a, m):  # 총 바깥은 가장자리 색을 번지게
        f, w = a * m[..., None], m.copy(); P = [(f, w)]
        while min(P[-1][1].shape) > 2: P.append((cv2.pyrDown(P[-1][0]), cv2.pyrDown(P[-1][1])))
        r = P[-1][0] / np.maximum(P[-1][1], 1e-4)[..., None]
        for f, w in P[-2::-1]: up = cv2.resize(r, (w.shape[1], w.shape[0])); q = np.minimum(w * 4, 1)[..., None]; r = f / np.maximum(w, 1e-4)[..., None] * q + up * (1 - q)
        return a * m[..., None] + r * (1 - m[..., None])
    ae = cv2.erode(al, np.ones((3, 3))); art = f'{ROOT}/public/art/gun-{name}'; cv2.imwrite(art + '.webp', np.clip(bleed(c.astype(np.float32), ae), 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 84]); n2 = cv2.resize(bleed(nm, ae), (TW * 3 // 4, H * 3 // 4), interpolation=cv2.INTER_AREA); cv2.imwrite(art + '-n.webp', np.clip(n2 * 255 + .5, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 82])
    for q in hi + lo: q.pop('N')
    js = f'{ROOT}/public/relief8.js'; a, b = 'Object.assign(RELIEF, ', ');'; db = json.loads(open(js).read().split(a, 1)[1].rsplit(b, 1)[0]) if os.path.exists(js) else {}; db[name] = dict(w=TW, h=H, u=U, mods=1, hi=hi, lo=lo)
    open(js, 'w').write('// 영웅 총 여덟 종의 부품 모양. tools/hero.py가 만든다\n' + a + json.dumps(db, separators=(',', ':')) + b + '\n'); print(name, TW, H, 'kB:', len(json.dumps(db[name])) // 1000, os.path.getsize(art + '.webp') // 1000, os.path.getsize(art + '-n.webp') // 1000)

if __name__ == '__main__':
    sys.modules['hero'] = sys.modules['__main__']; a = [v for v in sys.argv[2:] if not v.startswith('--')]; o = next((v.split('=')[1].split(',') for v in sys.argv if v.startswith('--only=')), None)
    for n in a or 'ice lava gear eaves celadon shroom rocket pirate'.split(): build(n, sys.argv[1], o)
