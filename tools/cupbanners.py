"""대회 배너 두 장을 블렌더로 그린다. champion(우승): 황금 트로피, 6-2 사파이어, 월계수. sync(참가): 은빛 6-2 문장, 여섯 수정, 두 줄기 빛. 무대는 같다
pip install bpy pillow numpy   (글꼴은 npm의 pretendard)
python3 tools/cupbanners.py Pretendard-Black.otf [표본 수] [가로] [champion | sync]"""
import bpy, math, random, sys, os
import numpy as np
from mathutils import Vector, Matrix, Euler
from PIL import Image, ImageFilter
FONT, SPP, WIDE = sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 400, int(sys.argv[3]) if len(sys.argv) > 3 else 2400
KIND = sys.argv[4] if len(sys.argv) > 4 else 'champion'; WIN = KIND == 'champion'
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'art'); RAW = os.environ.get('RAW', '/tmp/cupbanner.png')
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; col = sc.collection; R = random.Random(62); TX = 1.55 # TX: 트로피가 선 자리(왼쪽은 이름 자리)
lin = lambda h: tuple((lambda c: c / 12.92 if c < .04045 else ((c + .055) / 1.055) ** 2.4)(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)) + (1,)

def mat(name, base='808080', metal=0, rough=.5, emit=None, k=0, **kw):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; I = b.inputs
    I['Base Color'].default_value = lin(base); I['Metallic'].default_value = metal; I['Roughness'].default_value = rough
    if emit: I['Emission Color'].default_value = lin(emit); I['Emission Strength'].default_value = k
    for n, v in kw.items(): I[n.replace('_', ' ')].default_value = v
    return m
def bumpy(m, scale, k, rough=None): # 잔 긁힘: 매끈한 금속이 플라스틱처럼 보이지 않게
    t = m.node_tree; b = t.nodes['Principled BSDF']; n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 6
    p = t.nodes.new('ShaderNodeBump'); p.inputs['Strength'].default_value = k; p.inputs['Distance'].default_value = .01; t.links.new(n.outputs[0], p.inputs['Height']); t.links.new(p.outputs[0], b.inputs['Normal'])
    if rough: r = t.nodes.new('ShaderNodeMapRange'); r.inputs['To Min'].default_value, r.inputs['To Max'].default_value = rough; t.links.new(n.outputs[0], r.inputs['Value']); t.links.new(r.outputs[0], b.inputs['Roughness'])
    return m
def glowmat(name, c, k): return mat(name, '000000', emit=c, k=k)
def beam(name, c, k): # 빛줄기: 시작에서 밝고 끝으로 갈수록 사라지는 원뿔
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); N = t.nodes.new; L = t.links.new
    o, add, tr, em, uv, sep, mul, lw = N('ShaderNodeOutputMaterial'), N('ShaderNodeAddShader'), N('ShaderNodeBsdfTransparent'), N('ShaderNodeEmission'), N('ShaderNodeTexCoord'), N('ShaderNodeSeparateXYZ'), N('ShaderNodeMath'), N('ShaderNodeLayerWeight')
    em.inputs['Color'].default_value = lin(c); L(uv.outputs['Generated'], sep.inputs[0]); lw.inputs['Blend'].default_value = .5
    p = N('ShaderNodeMath'); p.operation = 'POWER'; p.inputs[1].default_value = 2.2; L(sep.outputs['Z'], p.inputs[0]); inv = N('ShaderNodeMath'); inv.operation = 'SUBTRACT'; inv.inputs[0].default_value = 1; L(lw.outputs['Facing'], inv.inputs[1])
    q = N('ShaderNodeMath'); q.operation = 'POWER'; q.inputs[1].default_value = 3; L(inv.outputs[0], q.inputs[0]); mul.operation = 'MULTIPLY'; L(p.outputs[0], mul.inputs[0]); L(q.outputs[0], mul.inputs[1])
    s = N('ShaderNodeMath'); s.operation = 'MULTIPLY'; s.inputs[1].default_value = k; L(mul.outputs[0], s.inputs[0]); L(s.outputs[0], em.inputs['Strength']); L(tr.outputs[0], add.inputs[0]); L(em.outputs[0], add.inputs[1]); L(add.outputs[0], o.inputs[0]); return m

def mesh(name, v, f, m, smooth=False, at=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)):
    me = bpy.data.meshes.new(name); me.from_pydata(v, [], f); me.materials.append(m); me.update()
    if smooth: me.shade_smooth()
    o = bpy.data.objects.new(name, me); o.location, o.rotation_euler, o.scale = at, rot, scale; col.objects.link(o); return o
def lathe(prof, m, n=160, wave=None, at=(0, 0, 0), smooth=True): # prof: [(반지름, 높이)]를 돌린다. wave(각, 높이)는 골
    v, f = [], []
    for r, z in prof:
        for i in range(n): a = i / n * math.tau; q = r * (wave(a, z) if wave else 1); v.append((q * math.cos(a), q * math.sin(a), z))
    for j in range(len(prof) - 1):
        for i in range(n): k = (i + 1) % n; f.append((j * n + i, j * n + k, (j + 1) * n + k, (j + 1) * n + i))
    return mesh('lathe', v, f, m, smooth, at)
def curve(pts, r, m, taper=None, at=(0, 0, 0), res=10, w=None):
    c = bpy.data.curves.new('c', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = res; c.resolution_u = 24; s = c.splines.new('BEZIER'); s.bezier_points.add(len(pts) - 1)
    for i, (b, p) in enumerate(zip(s.bezier_points, pts)): b.co = p; b.handle_left_type = b.handle_right_type = 'AUTO'; b.radius = taper(i / (len(pts) - 1)) if taper else 1
    c.use_fill_caps = True; c.materials.append(m); o = bpy.data.objects.new('c', c); o.location = at; col.objects.link(o); return o
def text(s, size, m, depth=.02, bevel=.004, at=(0, 0, 0), rot=(math.pi / 2, 0, 0), shear=.12):
    c = bpy.data.curves.new('t', 'FONT'); c.body = s; c.font = bpy.data.fonts.load(FONT, check_existing=True); c.size = size; c.extrude = depth; c.bevel_depth = bevel; c.shear = shear; c.align_x = c.align_y = 'CENTER'; c.materials.append(m)
    o = bpy.data.objects.new('t', c); o.location, o.rotation_euler = at, rot; col.objects.link(o); return o
def spline(p, n=14): # 점 몇 개를 매끈하게 잇는다(캣멀롬)
    p = [np.array(q, float) for q in p]; p = [2 * p[0] - p[1]] + p + [2 * p[-1] - p[-2]]; out = []
    for i in range(1, len(p) - 2):
        for t in np.linspace(0, 1, n, endpoint=False): a, b, c, d = p[i - 1:i + 3]; out.append(tuple(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)))
    return out + [tuple(p[-2])]

GOLD = bumpy(mat('gold', 'ffd06e', 1, .16), 34, .04, (.08, .22)); GOLD2 = bumpy(mat('gold2', 'ffd684', 1, .3), 60, .1, (.2, .36))
NAVY = bumpy(mat('navy', '0a1a58', .35, .22, Coat_Weight=1, Coat_Roughness=.05), 20, .03); DARK = mat('dark', '05091c', .4, .45); STEEL = mat('steel', '1a2648', .8, .38)
CYAN, BLUE, WARM, WHITE = glowmat('cyan', '46c8ff', 9), glowmat('blue', '2a5cff', 7), glowmat('warm', 'ffc46a' if WIN else 'a56bff', 12 if WIN else 9), glowmat('white', 'dcebff', 16)

T = (TX, 0, 0)
# ---- 우승 트로피 ----
def trophy():
    lathe(spline([(.46, 0), (.46, .05), (.43, .075), (.30, .11), (.17, .19), (.105, .30), (.10, .37)]), GOLD, at=T)
    lathe(spline([(.10, .36), (.165, .385), (.175, .42), (.165, .455), (.10, .48)]), GOLD, at=T, wave=lambda a, z: 1 + .05 * math.cos(a * 12))
    flute = lambda a, z: 1 + .035 * max(0, 1 - abs((z - .74) / .24)) * (abs(math.cos(a * 12)) * 2 - 1) # 그릇 아래쪽의 골
    lathe(spline([(.09, .47), (.12, .50), (.27, .56), (.43, .69), (.505, .87), (.525, 1.04), (.55, 1.17), (.60, 1.235), (.61, 1.26), (.585, 1.27), (.55, 1.235), (.50, 1.10), (.47, .9), (.36, .72), (.12, .60), (.001, .59)]), GOLD, 360, flute, T)
    for z, r, d in ((1.0, .531, .016), (1.055, .535, .011)): bpy.ops.mesh.primitive_torus_add(location=(TX, 0, z), major_radius=r, minor_radius=d, major_segments=160, minor_segments=16); bpy.context.object.data.materials.append(GOLD); bpy.context.object.data.shade_smooth()
    for s in (-1, 1): # 손잡이: 크게 말리는 두 줄기
        P = lambda *q: [(TX + s * x, 0, z) for x, z in q]
        curve(P((.50, 1.12), (.66, 1.24), (.86, 1.20), (.93, 1.00), (.84, .80), (.64, .66), (.44, .62)), .046, GOLD, lambda t: .75 + .75 * math.sin(math.pi * t))
        curve(P((.88, 1.12), (.99, 1.19), (1.05, 1.11), (1.00, 1.04), (.95, 1.08)), .022, GOLD, lambda t: 1.25 - .8 * t)
        curve(P((.78, .75), (.90, .68), (.90, .58), (.80, .57), (.79, .64)), .020, GOLD, lambda t: 1.25 - .8 * t)
    # 그릇 앞의 문장: 육각 방패 속 별빛 무늬
    def hexa(r, y, m, d=.02, z=.86, sq=1.):
        v = [(r * math.sin(i * math.pi / 3) * sq, -d * k, r * math.cos(i * math.pi / 3)) for k in (0, 1) for i in range(6)]; return mesh('hex', v, [tuple(range(5, -1, -1)), tuple(range(6, 12))] + [(i, (i + 1) % 6, 6 + (i + 1) % 6, 6 + i) for i in range(6)], m, at=(TX, y, z))
    for o in (hexa(.25, -.475, GOLD, .05), hexa(.208, -.522, NAVY, .012)): b = o.modifiers.new('b', 'BEVEL'); b.width = .01; b.segments = 3
    text('1', .34, mat('one', 'ffd06e', 1, .2, emit='ffb84a', k=.5), .014, .006, (TX, -.55, .855), shear=0)

    # ---- 사파이어: 위가 넓은 브릴리언트 컷. 빛이 안에서 나고 6-2가 떠 있다 ----
    def gem(r, m, at, rot=0):
        n = 8; v = []; f = []
        ring = lambda q, z, o: [v.append((q * math.cos((i + o) / n * math.tau), q * math.sin((i + o) / n * math.tau), z)) or len(v) - 1 for i in range(n)]
        a, b, c, d = ring(.56 * r, .36 * r, .5), ring(.84 * r, .22 * r, 0), ring(r, .0, .5), ring(.60 * r, -.44 * r, 0); v.append((0, 0, -.98 * r)); e = len(v) - 1; f.append(tuple(a))
        for i in range(n): k, p = (i + 1) % n, (i - 1) % n; f += [(a[p], b[i], a[i]), (a[p], c[p], b[i]), (b[i], c[i], a[i]), (b[i], c[p], c[i]), (c[p], d[i], c[i]), (d[i], d[k], c[i]), (d[i], e, d[k])]
        return mesh('gem', v, f, m, at=at, rot=(0, 0, rot))
    SAPH = mat('saph', '0a5ae6', 0, .015, emit='0050ff', k=.16, Transmission_Weight=.4, IOR=1.77); G = (TX, 0, 1.80); GR = .50
    g = gem(GR, SAPH, G, math.pi / 8); g.scale = (1.12, .62, 1); e = bpy.data.objects.new('edge', g.data.copy()); e.data.materials.clear(); e.data.materials.append(glowmat('edge', '4f9cff', .8)); e.location, e.rotation_euler, e.scale = g.location, g.rotation_euler, g.scale; col.objects.link(e); w = e.modifiers.new('w', 'WIREFRAME'); w.thickness = .008; w.use_even_offset = False
    text('6-2', .36, glowmat('num', 'ffffff', 1.25), .012, .003, (TX - .005, -.40, 1.76))
    curve([(TX - .30, 0, 1.30), (TX, -.06, 1.27), (TX + .30, 0, 1.30)], .004, WARM)
    mesh('ray', [(-.05, 0, 0), (.05, 0, 0), (.02, 0, .62), (-.02, 0, .62)], [(0, 1, 2, 3)], beam('ray', '9fd0ff', 5), at=(TX, .05, .8))

    # ---- 월계수: 트로피를 감싸 오르는 두 가지 ----
    def leaf(m):
        n, k = 14, 6; v, f = [], []
        for i in range(n + 1):
            t = i / n; w = .30 * math.sin(math.pi * t ** .8) ** .85 * (1 - .25 * t) + .004
            for j in range(k + 1): u = j / k * 2 - 1; v.append((w * u, t, .10 * abs(u) * w / .3 + .20 * t * t - .02 * (1 - abs(u)) ** 4))
        for i in range(n):
            for j in range(k): q = i * (k + 1) + j; f.append((q, q + 1, q + k + 2, q + k + 1))
        me = bpy.data.meshes.new('leaf'); me.from_pydata(v, [], f); me.materials.append(m); me.shade_smooth(); return me
    LEAF = [leaf(GOLD), leaf(GOLD2)]
    for s in (-1, 1):
        pts = [(math.sin(a) * 1.30 * s, .30 - .22 * t, .98 - math.cos(a) * 1.02) for t in np.linspace(0, 1, 40) for a in [math.radians(18 + 128 * t)]]
        curve([(TX + x, y, z) for x, y, z in pts[::3]], .021, GOLD, lambda t: 1.3 - t)
        for i in range(3, 40, 2):
            t = i / 39; p = Vector(pts[i]); d = (Vector(pts[i]) - Vector(pts[i - 1])).normalized(); out = Vector((d.z, 0, -d.x)) * s; big = .37 * (1 - .45 * t)
            for side in (-1, 1, 0) if i % 4 == 3 else (-1, 1):
                u = (d * 1.0 + out * side * .82 + Vector((0, -.42 if side else -.9, 0))).normalized(); n = Vector((0, -1, .15)); xx = u.cross(n).normalized(); zz = xx.cross(u)
                M_ = Matrix((xx, u, zz)).transposed().to_4x4() @ Euler((0, R.uniform(-.45, .45), 0)).to_matrix().to_4x4(); o = bpy.data.objects.new('leaf', LEAF[(i // 2 + side) % 2]); q = big * R.uniform(.88, 1.1) * (.8 if not side else 1)
                o.matrix_world = Matrix.Translation(Vector((TX, 0, 0)) + p) @ M_ @ Matrix.Scale(q, 4); col.objects.link(o); y = o.modifiers.new('s', 'SOLIDIFY'); y.thickness = .03

# ---- 참가 문장: 은빛 육각 틀, 수정 테두리, 6-2와 두 줄, 부채처럼 뜬 여섯 수정, 서로 감기는 두 줄기 빛 ----
def emblem():
    SILVER = bumpy(mat('silver', 'dfe4f6', 1, .18), 30, .04, (.08, .24)); C = Vector((TX, 0, 1.06))
    IRI = mat('iri', '9fb8ff', 0, .03, emit='ffffff', k=.55, IOR=1.45); t = IRI.node_tree; b = t.nodes['Principled BSDF']; g, sp, rp = t.nodes.new('ShaderNodeNewGeometry'), t.nodes.new('ShaderNodeVectorMath'), t.nodes.new('ShaderNodeValToRGB')
    sp.operation = 'DOT_PRODUCT'; sp.inputs[1].default_value = (1.7, .9, 1.25); mr = t.nodes.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value, mr.inputs['From Max'].default_value = -1.9, 1.7; t.links.new(g.outputs['True Normal'], sp.inputs[0]); t.links.new(sp.outputs['Value'], mr.inputs['Value']); t.links.new(mr.outputs[0], rp.inputs[0]) # 면마다 다른 색
    e = rp.color_ramp.elements; e[0].color = lin('1a49e8'); e[1].color = lin('a8e4ff')
    for q, c in ((.22, '6a35f0'), (.40, '35c4ff'), (.56, 'e07af5'), (.70, '7a5cff'), (.85, '6fe9ff')): e.new(q).color = lin(c)
    t.links.new(rp.outputs[0], b.inputs['Base Color']); t.links.new(rp.outputs[0], b.inputs['Emission Color'])
    EDGE, CY, VI = glowmat('ed', 'd4ecff', 1.6), glowmat('cy', '3fe6ff', 5), glowmat('vi', 'a45cff', 6)
    def ring(r0, r1, y0, y1, m, bev=.012, at=C): # 꼭짓점이 위인 육각 고리
        P = lambda r, y: [(math.sin(i * math.pi / 3) * r, y, math.cos(i * math.pi / 3) * r) for i in range(6)]; v = P(r0, y0) + P(r1, y0) + P(r1, y1) + P(r0, y1)
        o = mesh('ring', v, [(k * 6 + i, k * 6 + (i + 1) % 6, (k + 1) % 4 * 6 + (i + 1) % 6, (k + 1) % 4 * 6 + i) for k in range(4) for i in range(6)], m, at=at); w = o.modifiers.new('b', 'BEVEL'); w.width = bev; w.segments = 3; return o
    ring(.74, .83, -.10, .12, SILVER, .022); ring(.52, .575, -.15, .1, SILVER, .014); ring(.842, .85, -.03, .03, CY, .001)
    for i in range(6): # 테두리 수정: 변마다 깎은 조각 셋
        a0, a1 = [Vector((math.sin(q * math.pi / 3), 0, math.cos(q * math.pi / 3))) for q in (i, i + 1)]
        for j in range(3):
            u, w = a0.lerp(a1, j / 3 + .008), a0.lerp(a1, (j + 1) / 3 - .008); mid = (u + w) / 2; v = [C + q for q in (u * .575, w * .575, w * .74, u * .74)] + [C + mid * (.62 if (i + j) % 2 else .69) + Vector((0, -.15, 0))]; mesh('fac', [tuple(q) for q in v], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], IRI)
    mesh('plate', [(TX + math.sin(i * math.pi / 3) * .56, -.06, C.z + math.cos(i * math.pi / 3) * .56) for i in range(6)], [tuple(range(5, -1, -1))], NAVY)
    text('6-2', .46, glowmat('num', 'ffffff', 1.5), .02, .005, (TX, -.12, C.z + .06))
    for k in (0, 1): x = TX + .10 + k * .10; mesh('slash', [(x, -.13, C.z - .33), (x + .06, -.13, C.z - .33), (x + .15, -.13, C.z - .17), (x + .09, -.13, C.z - .17)], [(0, 1, 2, 3)], glowmat('sl', '2fe0f0', 1.6))
    lathe(spline([(.42, 0), (.40, .05), (.2, .10), (.13, .18), (.12, .30)]), SILVER, 6, at=(TX, 0, 0), smooth=False)
    for s in (-1, 1): curve([(TX + s * x, .02, z) for x, z in ((.30, .08), (.72, .20), (1.0, .55), (1.02, .86))], .05, SILVER, lambda t: 1.25 - 1.1 * t)
    for s in (-1, 1): # 여섯 수정
        for i, (a, d, h) in enumerate(((50, 1.22, .29), (75, 1.27, .36), (101, 1.24, .29))):
            q = math.radians(a) * s; o = Vector((math.sin(q), 0, math.cos(q))); X = Vector((o.z, 0, -o.x)); at = C + o * d; n = 6; v = [tuple(at + o * h)] + [tuple(at - o * h * .15 + (X * math.cos(j / n * math.tau) + Vector((0, 1, 0)) * math.sin(j / n * math.tau)) * h * .33) for j in range(n)] + [tuple(at - o * h * .95)]
            f = [(0, 1 + j, 1 + (j + 1) % n) for j in range(n)] + [(n + 1, 1 + (j + 1) % n, 1 + j) for j in range(n)]; mesh('cr', v, f, IRI); w = mesh('cre', v, f, EDGE).modifiers.new('w', 'WIREFRAME'); w.thickness = .010; w.use_even_offset = False
    for m, ph in ((CY, 0), (VI, math.pi)): # 두 줄기 빛: 앞뒤로 엇갈리며 문장을 감는다
        curve([(TX - 3.0 + 5.4 * t, -.25 + .55 * math.cos(t * 9 + ph) + .95 * math.exp(-((t - .555) / .17) ** 4), .30 + .62 * t + .30 * math.sin(t * 9 + ph)) for t in np.linspace(0, 1, 40)], .016, m, lambda t: .1 + 1.2 * math.sin(math.pi * t) ** .8)

(trophy if WIN else emblem)()
bpy.context.view_layer.update(); M = Matrix.Translation(T) @ Matrix.Rotation(math.radians(-9.5), 4, 'Z') @ Matrix.Translation(-Vector(T)) # 카메라 쪽으로 돌려 세운다
for o in list(col.objects): o.matrix_world = M @ o.matrix_world

# ---- 시상대와 무대 ----
for r, z0, z1, m in ((.72, -.16, 0, NAVY), (1.25, -.36, -.16, NAVY), (2.1, -.56, -.36, NAVY)):
    o = lathe([(0.001, z0), (r, z0), (r, z1 - .025), (r - .025, z1), (.001, z1)], m, 6 if r < 1 else 96, at=T, smooth=False)
    bpy.ops.mesh.primitive_torus_add(location=(TX, 0, z1 - .06), major_radius=r + .004, minor_radius=.011, major_segments=6 if r < 1 else 128); bpy.context.object.data.materials.append(WARM if r < 1.3 else CYAN)
FLOOR = bumpy(mat('floor', '060d2a', .2, .12, Coat_Weight=1), 5, .05, (.07, .24)); mesh('floor', [(-40, -14, -.56), (40, -14, -.56), (40, 40, -.56), (-40, 40, -.56)], [(0, 1, 2, 3)], FLOOR)
for i in range(1, 6): bpy.ops.mesh.primitive_torus_add(location=(TX, 0, -.558), major_radius=2.1 + i * 1.15, minor_radius=.012, major_segments=200); bpy.context.object.data.materials.append(BLUE if i % 2 else CYAN)
for a in range(0, 360, 15): c, s = math.cos(math.radians(a)), math.sin(math.radians(a)); mesh('l', [(TX + c * p - s * q, s * p + c * q, -.556) for p, q in ((3.3, -.012), (7.7, -.03), (7.7, .03), (3.3, .012))], [(0, 1, 2, 3)], BLUE)

# ---- 관중석: 불빛 띠와 응원봉 ----
CX, CY = TX - 1.2, 2.; bodies, faces, sticks = [], [], {0: ([], []), 1: ([], []), 2: ([], [])}
def box(V, F, x, y, z, w, d, h):
    b = len(V); V += [(x + i * w, y + j * d, z + k * h) for i in (-1, 1) for j in (-1, 1) for k in (0, 1)]; F += [tuple(b + q for q in s) for s in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (1, 5, 7, 3), (0, 2, 6, 4))]
def arc(r, z, h, m, a0=4, a1=176, n=140, dr=0): v = [(CX + (r + dr * k) * math.cos(a) * 1.25, CY + (r + dr * k) * math.sin(a), z + h * k) for a in np.radians(np.linspace(a0, a1, n)) for k in (0, 1)]; mesh('arc', v, [(i * 2, i * 2 + 2, i * 2 + 3, i * 2 + 1) for i in range(n - 1)], m)
for i in range(17):
    up = i > 7; r = 10.5 + i * .62 + up * 1.2; z = -.35 + i * .30 + up * .75; arc(r, z - .32, .32, DARK); arc(r, z, .0, DARK, dr=.62)
    for a in np.radians(np.arange(4, 176, 190 / (r * 7.2))):
        if R.random() < .1: continue
        x, y = CX + (r + .3) * math.cos(a) * 1.25 + R.uniform(-.05, .05), CY + (r + .3) * math.sin(a); h = R.uniform(.28, .36); box(bodies, faces, x, y, z, .075, .05, h); box(bodies, faces, x, y, z + h, .042, .042, .11)
        if R.random() < .34: k = R.choices((0, 1, 2), (5, 5, 1))[0]; q = R.uniform(.5, 1); box(*sticks[k], x + R.uniform(-.1, .1), y - .1, z + h + R.uniform(-.1, .2), .010 * q, .010, .12 * q)
mesh('crowd', bodies, faces, mat('crowd', '2a3c7c', 0, .7))
for k, m in enumerate((CYAN, BLUE, glowmat('stick3', 'ffc04a' if WIN else 'b06aff', 9))): mesh('sticks', *sticks[k], m)
arc(10.35, -.56, .40, STEEL); arc(10.3, -.16, .045, CYAN); arc(15.9, 2.55, .62, STEEL); arc(15.85, 2.62, .05, WARM); arc(15.85, 3.08, .05, CYAN); arc(24, 2, 9, DARK)

# ---- 전광판 ----
SCRW, SCRC = glowmat('sw', 'cfe2ff', 1.5), glowmat('sc', '35b8ff', 1.5)
def screen(x, y, z, w, h, yaw):
    M = Matrix.Translation((x, y, z)) @ Euler((math.radians(6), 0, yaw)).to_matrix().to_4x4(); put = lambda o: setattr(o, 'matrix_world', M @ o.matrix_world) or o; bpy.context.view_layer.update()
    m = mat('scr', '000000'); t = m.node_tree; b = t.nodes['Principled BSDF']; uv, wv, rp = t.nodes.new('ShaderNodeTexCoord'), t.nodes.new('ShaderNodeTexWave'), t.nodes.new('ShaderNodeValToRGB'); wv.inputs['Scale'].default_value = .55; wv.inputs['Distortion'].default_value = 2.5; wv.bands_direction = 'DIAGONAL'
    rp.color_ramp.elements[0].color = lin('0a1f8a'); rp.color_ramp.elements[1].color = lin('2f7bff'); t.links.new(uv.outputs['Object'], wv.inputs['Vector']); t.links.new(wv.outputs[0], rp.inputs[0]); t.links.new(rp.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = .55
    def quad(hw, hh, y, m): return mesh('q', [(-hw, y, -hh), (hw, y, -hh), (hw, y, hh), (-hw, y, hh)], [(0, 1, 2, 3)], m)
    objs = [quad(w, h, 0, m), quad(w + .10, h + .10, .05, STEEL), text('6-2', h * .78, SCRW, 0, 0, (0, -.05, -.02))]
    for q in (1, .88): v = [(math.sin((i + .5) * math.pi / 3) * h * .86 * p, -.04, math.cos((i + .5) * math.pi / 3) * h * .86 * p) for p in (q, q - .05) for i in range(6)]; objs.append(mesh('hx', v, [(i, (i + 1) % 6, 6 + (i + 1) % 6, 6 + i) for i in range(6)], SCRW if q == 1 else SCRC))
    for hw, hh, px, pz in ((w + .1, .03, 0, h + .1), (w + .1, .03, 0, -h - .1), (.03, h + .1, w + .1, 0), (.03, h + .1, -w - .1, 0)): objs.append(mesh('e', [(px - hw, -.03, pz - hh), (px + hw, -.03, pz - hh), (px + hw, -.03, pz + hh), (px - hw, -.03, pz + hh)], [(0, 1, 2, 3)], SCRC))
    bpy.context.view_layer.update()
    for o in objs: put(o)
screen(-4.3, 9.6, 2.72, 1.5, .84, math.radians(30)); screen(6.75, 9.6, 2.72, 1.5, .84, math.radians(-30))

# ---- 조명 구조물, 빛줄기 ----
for y, z in ((7.5, 5.35), (11, 6.3)):
    for dy, dz in ((0, 0), (.0, .45), (.4, .22)): curve([(-14, y + dy, z + dz), (0, y + dy, z + dz + .1), (16, y + dy, z + dz)], .035, STEEL, res=3)
    for i in range(60): x = -14 + i * .5; curve([(x, y, z + (.45 if i % 2 else 0) + .05), (x + .5, y, z + (0 if i % 2 else .45) + .05)], .02, STEEL, res=2)
def cone(p, q, r, m):
    p, q = Vector(p), Vector(q); d = p - q; v = [(math.cos(i / 40 * math.tau) * (r if k == 0 else .05), math.sin(i / 40 * math.tau) * (r if k == 0 else .05), d.length * k) for k in (0, 1) for i in range(40)]
    o = mesh('beam', v, [(i, (i + 1) % 40, 40 + (i + 1) % 40, 40 + i) for i in range(40)], m, True, q); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = d.to_track_quat('Z', 'Y'); o.visible_glossy = o.visible_diffuse = o.visible_shadow = False
B1, B2, B3 = beam('b1', '3d78ff' if WIN else '7a4dff', 1.3), beam('b2', '46c4ff', 1.0), beam('b3', '8fb4ff', .8)
for x, to, r, m in ((-7.5, -4.2, .9, B1), (-5, -6.8, .8, B2), (-2.6, .2, .8, B1), (-.6, TX - .5, .75, B3), (TX, TX, .95, B3), (4.0, TX + .6, .75, B3), (5.8, 3.6, .8, B1), (8., 9.6, .8, B2), (10.2, 7, .9, B1)):
    y = 5.0; cone((x, y + 1.2, 5.5), (to, y - .8, -.56), r, m); bpy.ops.mesh.primitive_uv_sphere_add(radius=.10, location=(x, y + 1.15, 5.45)); bpy.context.object.data.materials.append(WHITE)

# ---- 색종이 ----
CONF = [bumpy(mat('cg', 'ffc23a' if WIN else 'a866ff', 1 if WIN else .5, .22, emit='ffae2a' if WIN else '9a50ff', k=.10 if WIN else .4), 9, .1), mat('cb', '2f6bff', .7, .25, emit='2a62ff', k=.35), mat('cc', '64dcff', .5, .25, emit='4ad0ff', k=.35)]
for i in range(330):
    y = R.choice((R.uniform(-4.4, -1.2), R.uniform(-1, 7), R.uniform(-1, 7), R.uniform(-1, 7))); sp = (y + 9.6) * .56; x, z = 1.0 + R.uniform(-1, 1) * sp * 1.15, .9 + R.uniform(-1, 1) * sp * .42
    if z < -.5 or abs(x - TX) < 1.0 and y < -.2 or x < -1.2 and y < -2: continue
    a, b, n = R.uniform(.045, .075), R.uniform(.022, .038), 6; bend = R.uniform(-.7, .7); v = [(a * (j / n * 2 - 1), b * k, a * bend * (j / n * 2 - 1) ** 2) for j in range(n + 1) for k in (-1, 1)]
    mesh('conf', v, [(j * 2, j * 2 + 2, j * 2 + 3, j * 2 + 1) for j in range(n)], CONF[R.choices((0, 1, 2), (6, 3, 2))[0]], True, (x, y, z), [R.uniform(0, 6.3) for _ in range(3)])

# ---- 빛과 카메라 ----
def area(at, to, size, c, k, vis=False): l = bpy.data.lights.new('a', 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = size; l.color = lin(c)[:3]; l.energy = k; o = bpy.data.objects.new('a', l); o.location = at; o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = vis; col.objects.link(o)
C = (TX, 0, 1.); area((CX, 4, 7), (CX, 13, 1), (16, 1), '4f86ff', 1500); area((TX - 3.2, -4, 3.6), C, (1.2, 3), 'ffe6bd' if WIN else 'e6e0ff', 260); area((TX + 3.6, -2.6, 2.2), C, (.7, 3.4), '7fb0ff', 210); area((TX, 2.4, 4.4), C, (3, 1), 'bcd6ff', 300); area((TX - 2.4, 2.0, 1.6), C, (.5, 3), '3f7bff', 160); area((TX + 2.6, 2.0, 1.4), C, (.5, 3), 'ffb45a' if WIN else 'b46aff', 130); area((TX, -5, .2), C, (5, .5), '4a78ff', 60)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; t = w.node_tree; bg = t.nodes['Background']; N, L = t.nodes.new, t.links.new # 금속에 비치는 하늘: 위는 따뜻한 조명, 옆은 푸른 경기장
tc, sp, rp, lp, mx = N('ShaderNodeTexCoord'), N('ShaderNodeSeparateXYZ'), N('ShaderNodeValToRGB'), N('ShaderNodeLightPath'), N('ShaderNodeMath'); L(tc.outputs['Generated'], sp.inputs[0]); L(sp.outputs['Z'], rp.inputs[0]); L(rp.outputs[0], bg.inputs[0])
e = rp.color_ramp.elements; e[0].position, e[0].color = 0, lin('1b2f8a'); e[1].position, e[1].color = 1, lin('fff0d2' if WIN else 'eef0ff')
for p, c in ((.10, '3a5fd0'), (.24, 'ffdfae'), (.42, 'fff3dc'), (.50, '4a5a9a'), (.68, 'ffe2b0')) if WIN else ((.10, '3a4fd0'), (.24, 'c9c4ff'), (.42, 'f4f6ff'), (.50, '3a3f8a'), (.68, 'a9d8ff')): e.new(p).color = lin(c)
mx.operation = 'MULTIPLY_ADD'; mx.inputs[1].default_value = 1.0; mx.inputs[2].default_value = .10; L(lp.outputs['Is Glossy Ray'], mx.inputs[0]); L(mx.outputs[0], bg.inputs[1])
cam = bpy.data.cameras.new('cam'); o = bpy.data.objects.new('cam', cam); o.location = (-.05, -9.6, .72); o.rotation_euler = (Vector((-.05, 0, 1.03)) - o.location).to_track_quat('-Z', 'Y').to_euler(); cam.sensor_width = 36; cam.lens = 45; cam.dof.use_dof = True; cam.dof.focus_distance = 9.3; cam.dof.aperture_fstop = .55; col.objects.link(o); sc.camera = o
sc.render.engine = 'CYCLES'; cy = sc.cycles; cy.samples = SPP; cy.adaptive_threshold = .02; cy.use_denoising = True; cy.denoiser = 'OPENIMAGEDENOISE'; cy.max_bounces = 10; cy.transparent_max_bounces = 24; cy.sample_clamp_indirect = 6; cy.caustics_reflective = cy.caustics_refractive = False
sc.render.resolution_x, sc.render.resolution_y = WIDE, WIDE * 5 // 16; sc.view_settings.view_transform = 'Khronos PBR Neutral'; sc.view_settings.exposure = .25; sc.render.filepath = RAW
if SPP: bpy.ops.render.render(write_still=True) # 표본 수 0: 그려 둔 그림(RAW)으로 마무리만 다시

# ---- 마무리: 번지는 빛, 가장자리 어둡게, 겹치는 빛(-b)과 색종이 한 칸(p-confetti) ----
def blur(a, r): # 가우스 번짐(가로, 세로 따로)
    k = np.exp(-(np.arange(-int(r * 3), int(r * 3) + 1) / r) ** 2 / 2); k /= k.sum(); n = len(k) // 2; a = np.pad(a, ((n, n), (n, n), (0, 0)))
    for ax in (0, 1): L = a.shape[ax] + 2 * n; a = np.take(np.fft.irfft(np.fft.rfft(a, L, ax) * np.fft.rfft(k, L).reshape([-1 if i == ax else 1 for i in range(3)]), L, ax), range(n, L - n), ax)
    return a[n:-n, n:-n]
a = np.asarray(Image.open(RAW).convert('RGB')).astype(np.float32) / 255; h, w = a.shape[:2]; hot = np.clip((a.max(2) - .80) / .20, 0, 1)[..., None] ** 1.5 * a; b = a + blur(hot, w / 400) * .16 + blur(hot, w / 110) * .15 + blur(hot, w / 36) * .14
X, Y = np.meshgrid(np.linspace(0, 1, w), np.linspace(0, 1, h)); b *= (1 - .55 * np.clip((np.hypot((X - .69) * 1.5, (Y - .48) * .7) - .26) / .62, 0, 1) ** 1.1)[..., None]; b = np.clip(b, 0, 1)
im = Image.fromarray((b * 255).astype(np.uint8)).resize((800, 250), Image.LANCZOS).filter(ImageFilter.UnsharpMask(.8, 55, 2)); im.save(f'{OUT}/card-{KIND if WIN else 'together'}.webp', quality=90, method=6)
c = np.asarray(im.resize((400, 125), Image.LANCZOS)).astype(np.float32) / 255; X, Y = np.meshgrid(np.linspace(0, 1, 400), np.linspace(0, 1, 125)); m = np.clip((c.max(2) - .74) / .26, 0, 1) ** 1.3 * np.clip(1.25 - np.hypot((X - .7) * 2.6, Y - .45), 0, 1); q = c * m[..., None]
q = blur(q, 1.2) * .8 + blur(q, 6) * .8 + blur(q, 17) * .6; al = np.clip(q.max(2), 0, .72); Image.fromarray((np.dstack([np.clip(q / np.maximum(q.max(2, keepdims=True), 1e-3), 0, 1) * .6 + .4, al]) * 255).astype(np.uint8)).save(f'{OUT}/card-{KIND if WIN else 'together'}-b.webp', quality=80, method=6)
if not WIN: sys.exit()
from PIL import ImageDraw # 이어 붙여도 티가 안 나는 색종이
S = 4; P = Image.new('RGBA', (400 * S, 250 * S)); g = random.Random(7)
for i in range(24):
    x, y, u, L, W, k = g.uniform(0, 400), g.uniform(0, 250), g.uniform(0, 6.28), g.uniform(4, 7), g.uniform(1.2, 3.2), g.uniform(-.35, .35); cl = g.choice(((255, 206, 96), (255, 206, 96), (255, 232, 170), (78, 140, 255), (110, 220, 255)))
    pt = [((t * L), W * e + k * L * (t * t - .4)) for e, ts in ((-1, (-1, -.5, 0, .5, 1)), (1, (1, .5, 0, -.5, -1))) for t in ts]; pt = [(q * math.cos(u) - z * math.sin(u), q * math.sin(u) + z * math.cos(u)) for q, z in pt]
    for ax in (-400, 0, 400):
        for ay in (-250, 0, 250):
            d = ImageDraw.Draw(P); at = lambda f: [((x + ax + q) * S, (y + ay + z) * S) for q, z in f]; d.polygon(at(pt), fill=cl + (240,)); d.polygon(at(pt[:3] + pt[7:]), fill=tuple(int(v * .72) for v in cl) + (240,))
P.resize((400, 250), Image.LANCZOS).save(f'{OUT}/card-p-confetti.webp', quality=88, method=6)
