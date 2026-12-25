# 시즌 2 샷건 "인버스"의 고딕 벽을 진짜 입체로 지어 굽는다: python3 tools/inverse_wall.py  (Blender의 bpy 필요. 그림 두 장이 /tmp에 나오고 inverse_art.py가 묶는다)
# 2x2칸이 이어진다. 결과: 법선(카메라에서 본 xy), 그늘(AO), 창문 불빛
import bpy, math, os, sys
from mathutils import Vector
OUT = os.environ.get('OUT', '/tmp/inverse_wall'); N = int(os.environ.get('N', 1024)); os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; col = bpy.data.collections.new('bay'); sc.collection.children.link(col)

def emit(name, build):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); o = t.nodes.new('ShaderNodeOutputMaterial'); e = t.nodes.new('ShaderNodeEmission'); t.links.new(e.outputs[0], o.inputs[0]); build(t, e); return m
steel, lamp = bpy.data.materials.new('steel'), bpy.data.materials.new('lamp')
def link(me, mat, name='m'):
    ob = bpy.data.objects.new(name, me); me.materials.append(mat); col.objects.link(ob); return ob
def box(x0, x1, y0, y1, z0, z1, b=.006, mat=steel):  # 모서리를 깎은 상자
    v = [(x, y, z) for z in (z0, z1) for y in (y0, y1) for x in (x0, x1)]; me = bpy.data.meshes.new('b'); me.from_pydata(v, [], [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)]); ob = link(me, mat)
    if b: m = ob.modifiers.new('b', 'BEVEL'); m.width = min(b, abs(x1 - x0) * .4, abs(y1 - y0) * .4, abs(z1 - z0) * .4); m.segments = 3
    return ob
def tube(P, r, z=None, closed=False, mat=steel, res=4):  # 둥근 쇠 줄기
    c = bpy.data.curves.new('t', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = res; s = c.splines.new('POLY'); s.points.add(len(P) - 1)
    for p, q in zip(s.points, P): p.co = (q[0], q[1], q[2] if len(q) > 2 else z, 1)
    s.use_cyclic_u = closed; ob = bpy.data.objects.new('t', c); c.materials.append(mat); col.objects.link(ob); return ob
def lathe(x, z, L, n=20):  # 세로로 돌려 깎은 기둥 [[y, r], ...]
    v = [(x + math.cos(i / n * math.tau) * r, y, z + math.sin(i / n * math.tau) * r) for y, r in L for i in range(n)]; f = [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(len(L) - 1) for i in range(n)]
    me = bpy.data.meshes.new('l'); me.from_pydata(v, [], f); [setattr(p, 'use_smooth', True) for p in me.polygons]; ob = link(me, steel); ob.modifiers.new('e', 'EDGE_SPLIT').split_angle = math.radians(38); return ob
def arch(cx, y0, w, s, n=14):  # 뾰족 아치의 테두리: 바닥 y0, 어깨 s, 폭 w
    h = w / 2; R = w * 1.02; a1 = math.acos((R - h) / R); L = [(cx - h, y0), (cx - h, s)] + [(cx - h + R - R * math.cos(a), s + R * math.sin(a)) for a in [a1 * i / n for i in range(1, n + 1)]]; return L + [(2 * cx - x, y) for x, y in L[-2::-1]]
def plate(P, z0, z1, mat, b=0):  # 테두리를 채운 판
    c = bpy.data.curves.new('p', 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = (z1 - z0) / 2; c.bevel_depth = b
    for Q in P if isinstance(P[0][0], (tuple, list)) else [P]:
        s = c.splines.new('POLY'); s.points.add(len(Q) - 1); s.use_cyclic_u = True
        for p, q in zip(s.points, Q): p.co = (q[0], q[1], 0, 1)
    ob = bpy.data.objects.new('p', c); ob.location.z = (z0 + z1) / 2; c.materials.append(mat); col.objects.link(ob); return ob
def crocket(x, y, z, r, up=1):  # 첨탑의 잎 장식을 줄인 구슬
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=r, location=(x, y, z)); ob = bpy.context.object; ob.scale = (1, 1.3, 1); [setattr(p, 'use_smooth', True) for p in ob.data.polygons]; ob.data.materials.append(steel)
    for c in ob.users_collection: c.objects.unlink(ob)
    col.objects.link(ob)
def circle(cx, cy, r, n=28): return [(cx + math.cos(i / n * math.tau) * r, cy + math.sin(i / n * math.tau) * r) for i in range(n)]

GLASS = -.2
def window(cx, y0, w, s, lights=2, bars=5, rings=3, oculus=True):  # 깊이 파인 창: 겹겹의 테, 창살, 장미
    top = s + w * .87
    for k in range(rings): tube([(x, y) for x, y in arch(cx, y0 - .01, w + k * .05, s)], .016 + k * .002, -.1 + k * .055)
    inner = w * .5
    for i in range(1, lights): x = cx - inner + w * i / lights; tube([(x, y0), (x, s + (w * .12 if oculus else w * .5))], .0105, GLASS + .05)
    lw = w / lights
    if lights > 1:
        for i in range(lights): tube(arch(cx - inner + lw * (i + .5), y0, lw * .96, s - lw * .15), .009, GLASS + .045)
    if oculus: tube(circle(cx, s + w * .34, w * .2), .011, GLASS + .055, True); [tube(circle(cx + math.cos(a) * w * .1, s + w * .34 + math.sin(a) * w * .1, w * .085, 16), .006, GLASS + .05, True, res=2) for a in (math.pi / 2, math.pi * 7 / 6, math.pi * 11 / 6)]
    for i in range(1, bars): y = y0 + (s - y0) * i / bars; tube([(cx - inner, y), (cx + inner, y)], .0042, GLASS + .03, res=2)
    return arch(cx, y0, w, s)
def wall(x, y, holes, z=0):  # 구멍이 뚫린 벽 한 칸
    plate([[(x, y), (x + 1, y), (x + 1, y + 1), (x, y + 1)]] + holes, z - .3, z, steel, 0)
def buttress(x, y):  # 칸 사이의 기둥 묶음: 층마다 턱이 지고 앞에 작은 첨탑이 선다
    box(x - .085, x + .085, y, y + 1, -.05, .1, .012); box(x - .05, x + .05, y, y + 1, .1, .19, .012)
    for d, r, z in ((-.105, .02, .05), (.105, .02, .05), (-.062, .016, .15), (.062, .016, .15)): lathe(x + d, z, [[y, r], [y + .13, r], [y + .14, r * 1.7], [y + .165, r * 1.7], [y + .18, r], [y + .52, r], [y + .53, r * 1.5], [y + .55, r * 1.5], [y + .56, r], [y + .9, r], [y + .93, r * 1.9], [y + 1, r * 1.9]])
    for q in (.17, .56): # 앞면의 작은 감실
        tube(arch(x, y + q + .03, .055, y + q + .22), .008, .195); box(x - .02, x + .02, y + q + .04, y + q + .23, .17, .186, 0); box(x - .066, x + .066, y + q - .02, y + q + .012, .1, .225, .006)
        plate([(x - .05, y + q + .275), (x + .05, y + q + .275), (x, y + q + .37)], .17, .215, steel, .004)
def cornice(x, y):  # 층을 나누는 띠: 턱, 작은 아치 줄, 구슬
    box(x, x + 1, y - .035, y + .02, -.05, .13, .01); box(x, x + 1, y + .02, y + .045, -.05, .09, .008); box(x, x + 1, y + .125, y + .15, -.05, .1, .008)
    for i in range(8): cx = x + (i + .5) / 8; tube(arch(cx, y + .045, .1, y + .075, 6), .008, .035, res=3)
    for i in range(16): crocket(x + (i + .5) / 16, y - .008, .13, .011)
def gable(cx, y, w, h):  # 창 위의 뾰족 지붕과 잎
    for k in (0, 1): tube([(cx - w / 2 - k * .03, y - k * .02), (cx, y + h + k * .035), (cx + w / 2 + k * .03, y - k * .02)], .014 - k * .003, .07 + k * .035)
    for i in range(5): t = (i + .5) / 5; [crocket(cx + e * w / 2 * (1 - t) * 1.08, y + h * t + .03, .11, .012) for e in (-1, 1)]
    tube(circle(cx, y + h * .36, .032, 18), .008, .04, True); crocket(cx, y + h + .05, .11, .018)
def bay(x, y, k):
    c = x + .5; cornice(x, y); buttress(x, y); lo = y + .2
    if k == 0: holes = [window(c, lo, .42, y + .5)]; gable(c, y + .6, .74, .33)
    if k == 1:
        holes = []
        for r, (a, s) in enumerate(((.2, .36), (.58, .76))): holes += [window(c + d, y + a, .19, y + s, 1, 4, 2, False) for d in (-.23, 0, .23)]; box(x + .1, x + .9, y + a - .035, y + a - .012, -.02, .07, .006)
    if k == 2: holes = [window(c, lo, .32, y + .72, 2, 8, 3)]; [tube(arch(c + e * .29, lo, .1, y + .68), .012, .03) for e in (-1, 1)]; [box(c + e * .29 - .008, c + e * .29 + .008, lo, y + .74, -.01, .03, .003) for e in (-1, 1)]
    if k == 3:
        holes = [window(c + d, lo, .14, y + .32, 1, 3, 2, False) for d in (-.27, -.09, .09, .27)]; R = circle(c, y + .73, .18, 40); holes.append(R); [tube(circle(c, y + .73, .18 + i * .025, 40), .016, -.1 + i * .06, True) for i in range(3)]; tube(circle(c, y + .73, .065), .009, GLASS + .05, True)
        for i in range(12): a = i / 12 * math.tau; tube([(c + math.cos(a) * .065, y + .73 + math.sin(a) * .065), (c + math.cos(a) * .18, y + .73 + math.sin(a) * .18)], .006, GLASS + .05, res=2)
        box(x + .1, x + .9, y + .485, y + .507, -.02, .08, .006)
    wall(x, y, holes); [box(x + d - .006, x + d + .006, y + .15, y + .97, -.02, .022, .004) for d in (.135, .17, .205, .795, .83, .865)]  # 빈 벽의 가는 세로 살
for j in (0, 1):
    for i in (0, 1): bay(i, j, [[0, 1], [3, 2]][j][i])
box(-3, 5, -3, 5, GLASS - .01, GLASS, 0, lamp)
bpy.context.view_layer.update()
# 이음매의 그늘까지 맞도록 둘레에 같은 것을 여덟 번 더 놓는다
for dx in (-2, 0, 2):
    for dy in (-2, 0, 2):
        if dx or dy: e = bpy.data.objects.new('i', None); e.instance_type = 'COLLECTION'; e.instance_collection = col; e.location = (dx, dy, 0); sc.collection.objects.link(e)
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); cam.data.type = 'ORTHO'; cam.data.ortho_scale = 2; cam.location = (1, 1, 4); sc.camera = cam
sc.render.engine = 'CYCLES'; sc.cycles.samples = int(os.environ.get('SPP', 96)); sc.cycles.use_denoising = False; sc.render.resolution_x = sc.render.resolution_y = N; sc.render.film_transparent = False; sc.view_settings.view_transform = 'Raw'; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_depth = '16'; sc.world = bpy.data.worlds.new('w'); sc.cycles.max_bounces = 0
sc.render.threads_mode = 'AUTO'
def paint(m, build): m.use_nodes = True; t = m.node_tree; t.nodes.clear(); o = t.nodes.new('ShaderNodeOutputMaterial'); e = t.nodes.new('ShaderNodeEmission'); t.links.new(e.outputs[0], o.inputs[0]); build(t, e)
def flat(v): return lambda t, e: setattr(e.inputs[0], 'default_value', (*v, 1))
def nrm(t, e): g = t.nodes.new('ShaderNodeNewGeometry'); a = t.nodes.new('ShaderNodeVectorMath'); a.operation = 'MULTIPLY_ADD'; a.inputs[1].default_value = (.5, .5, .5); a.inputs[2].default_value = (.5, .5, .5); t.links.new(g.outputs['Normal'], a.inputs[0]); t.links.new(a.outputs[0], e.inputs[0])
def ao(t, e): a = t.nodes.new('ShaderNodeAmbientOcclusion'); a.samples = 16; a.inputs['Distance'].default_value = .3; t.links.new(a.outputs['AO'], e.inputs[0])
def edge(t, e): # 닳아 빛나는 모서리: 깎은 법선과 원래 법선의 차이
    b = t.nodes.new('ShaderNodeBevel'); b.samples = 8; b.inputs['Radius'].default_value = .012; g = t.nodes.new('ShaderNodeNewGeometry'); d = t.nodes.new('ShaderNodeVectorMath'); d.operation = 'DOT_PRODUCT'; t.links.new(b.outputs[0], d.inputs[0]); t.links.new(g.outputs['Normal'], d.inputs[1]); t.links.new(d.outputs['Value'], e.inputs[0])
for n, f, l in (('n', nrm, (.5, .5, 1)), ('ao', ao, (1, 1, 1)), ('lamp', flat((0, 0, 0)), (1, 1, 1)), ('edge', edge, (1, 1, 1))):
    if len(sys.argv) > 1 and n not in sys.argv[1:]: continue
    paint(steel, f); paint(lamp, flat(l)); sc.render.filepath = f'{OUT}/{n}.png'; bpy.ops.render.render(write_still=True)
