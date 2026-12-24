# 시즌 2 샷건 "인버스"의 거꾸로 선 도시를 진짜 입체 고딕 탑으로 짓는다: python3 tools/inverse_city.py town|atlas  (Blender의 bpy 필요, 벽 한 칸은 inverse_wall.py와 같은 것)
# town: 하늘에 매달린 도시 한 줄(노을 사진 빛, 투명 배경). atlas: 마무리에 서는 탑 넷과 시계탑의 앞모습(법선 xy, 그늘과 불빛, 윤곽)
import bpy, math, os, sys, random
from mathutils import Matrix, Vector
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'inverse_wall.py')).read().split('for j in (0, 1):')[0])
SKY = os.environ.get('SKY', ''); MODE = sys.argv[1]; random.seed(int(os.environ.get('SEED', 5)))
def piece(name, f):  # 부품 하나를 묶음으로 만들어 두고 여러 번 세운다
    global col; col = bpy.data.collections.new(name); f(); return col
def put(c, M):
    e = bpy.data.objects.new('i', None); e.instance_type = 'COLLECTION'; e.instance_collection = c; e.matrix_world = ROOT @ M; sc.collection.objects.link(e); return e
S, L, RY = lambda x, y, z: Matrix.Diagonal((x, y, z, 1)), lambda x, y, z: Matrix.Translation((x, y, z)), lambda a: Matrix.Rotation(a, 4, 'Y')
def poly(v, f, mat=steel): me = bpy.data.meshes.new('p'); me.from_pydata(v, [], f); return link(me, mat)
def spire(n, crock, h=1):  # 밑 반지름 1, 키 h의 뾰족 지붕: 골마다 살과 잎, 끝에 꽃대
    P = [(math.cos((i + .5) / n * math.tau), math.sin((i + .5) / n * math.tau)) for i in range(n)]; poly([(x, 0, z) for x, z in P] + [(0, h, 0)], [(i, n, (i + 1) % n) for i in range(n)])
    for x, z in P:
        tube([(x, 0, z), (x * .02, h * .985, z * .02)], .03)
        for i in range(crock): t = (i + .6) / (crock + .5); crocket(x * (1 - t) * 1.05, h * t, z * (1 - t) * 1.05, .06 * (1 - .55 * t))
    for i in range(22): t = i / 23; r, g, q = (1 - t) * 1.0, .012 + .01 * (i % 4 == 0), h / 23; poly([(x * (r + g), h * t, z * (r + g)) for x, z in P] + [(x * (r - 1 / 23), h * t + q, z * (r - 1 / 23)) for x, z in P], [(j, (j + 1) % n, n + (j + 1) % n, n + j) for j in range(n)] + [tuple(range(n))])  # 겹겹의 돌 기와
    for i in range(n):  # 지붕 가운데의 가는 살과 작은 창
        a, b = P[i], P[(i + 1) % n]; x, z = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2; tube([(x, 0, z), (x * .04, h * .96, z * .04)], .016)
    lathe(0, 0, [[h * .93, .02], [h * .95, .09], [h * .97, .03], [h * 1.0, .1], [h * 1.02, .03], [h * 1.1, .012]], 10)
def clock():  # 지름 1의 시계판. 바늘은 게임이 그린다
    for r, t, z in ((.5, .03, .1), (.46, .018, .14), (.36, .012, .07), (.16, .012, .07), (.05, .02, .08)): tube([(x, y, z) for x, y in circle(0, 0, r, 64)], t, closed=True)
    for i in range(12): a = i / 12 * math.tau; [tube([(math.sin(a + d) * .375, math.cos(a + d) * .375, .07), (math.sin(a + d) * .445, math.cos(a + d) * .445, .07)], .009) for d in ((-.05, 0, .05) if i % 3 == 0 else (0,))]; tube([(math.sin(a) * .16, math.cos(a) * .16, .06), (math.sin(a) * .36, math.cos(a) * .36, .06)], .006)
    plate(circle(0, 0, .5, 64), -.02, 0, lamp)
def rail():  # 층 위를 두르는 난간: 작은 아치와 가시
    box(0, 1, -.05, .03, -.2, .1, .01); box(0, 1, .17, .2, -.02, .05, .006)
    for i in range(6): tube(arch((i + .5) / 6, .03, .12, .09, 6), .012, .015)
    for i in range(3): x = (i + .5) / 3; poly([(x - .02, .2, -.02), (x + .02, .2, -.02), (x + .02, .2, .04), (x - .02, .2, .04), (x, .38, .01)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)])
def shaft():  # 모서리 기둥: 팔각, 반지름 1, 키 1
    lathe(0, 0, [[0, 1.25], [.03, 1.25], [.04, 1], [.3, 1], [.31, 1.2], [.34, 1.2], [.35, .94], [.64, .94], [.65, 1.14], [.68, 1.14], [.69, .9], [.93, .9], [.95, 1.25], [1, 1.25]], 8)
    for i in range(8): a = (i + .5) / 8 * math.tau; tube([(math.cos(a), .04, math.sin(a)), (math.cos(a) * .9, .93, math.sin(a) * .9)], .1, res=2)
def one(k): return lambda: (bay(0, 0, k), box(0, 1, 0, 1, GLASS - .02, GLASS, 0, lamp))
BAY = [piece(f'bay{k}', one(k)) for k in range(4)]; ROOF4, ROOF8, THORN = piece('roof4', lambda: spire(4, 9)), piece('roof8', lambda: spire(8, 8)), piece('thorn', lambda: spire(4, 5)); DIAL, RAIL, POST = piece('clock', clock), piece('rail', rail), piece('shaft', shaft)
def block(M, w, h, n, m, kinds, rails=True, post=.085, pin=.9, d=None):  # 네모난 한 층: 너비 w, 키 h, 가로 n칸 세로 m칸. 네 모서리에 기둥과 작은 첨탑
    D = min(w / n, h / m) * .75; put(SOLID, M @ S(w - D * .8, h, w - D * .8))
    for s in range(4):
        F = M @ RY(s * math.pi / 2)
        for j in range(m):
            for i in range(n): put(BAY[kinds[(i * 0 + j) % len(kinds)] if n < 3 or (i != n // 2) else kinds[j % len(kinds)]], F @ L(-w / 2 + i * w / n, j * h / m, w / 2) @ S(w / n, h / m, D))
        if rails: [put(RAIL, F @ L(-w / 2 + i * w / n, h, w / 2) @ S(w / n, w / n * .5, w / n * .5)) for i in range(n)]
    r = w * post
    for a in (-1, 1):
        for b in (-1, 1): put(POST, M @ L(a * w / 2, 0, b * w / 2) @ S(r, h * 1.03, r)); put(ROOF8, M @ L(a * w / 2, h * 1.03, b * w / 2) @ S(r * 1.15, w * pin * .5, r * 1.15))
SOLID = piece('solid', lambda: box(-.5, .5, 0, 1, -.5, .5, 0))
def tower(M, w, tiers, top, eight=False, dial=None):  # tiers = [[키, 너비 비율, 가로 칸, 세로 칸, 칸 종류들]...], top = 지붕 키
    y = 0
    for k, (h, r, n, m, kinds) in enumerate(tiers):
        block(M @ L(0, y, 0), w * r, h, n, m, kinds)
        if dial == k:
            for s in range(4): put(DIAL, M @ RY(s * math.pi / 2) @ L(0, y + h * .52, w * r / 2 + w * .06) @ S(w * r * .82, w * r * .82, w * .5))
        y += h
    r = w * tiers[-1][1]
    for s in range(4): put(THORN, M @ RY(s * math.pi / 2) @ L(0, y, r * .5) @ S(r * .16, top * .34, r * .16)) # 지붕 앞의 작은 뾰족 창
    put(ROOF8 if eight else ROOF4, M @ L(0, y, 0) @ (S(r * .56, top, r * .56) if eight else S(r * .68, top, r * .68)))
def scene(alpha=True):
    sc.render.engine = 'CYCLES'; sc.cycles.samples = int(os.environ.get('SPP', 96)); sc.cycles.use_denoising = False; sc.render.film_transparent = alpha; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.image_settings.color_depth = '16'; sc.world = bpy.data.worlds.new('w')
    c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(c); c.data.type = 'ORTHO'; c.data.clip_end = 500; sc.camera = c; return c
def paint(m, build): m.use_nodes = True; t = m.node_tree; t.nodes.clear(); o = t.nodes.new('ShaderNodeOutputMaterial'); e = t.nodes.new('ShaderNodeEmission'); t.links.new(e.outputs[0], o.inputs[0]); build(t, e)
def flat(v): return lambda t, e: setattr(e.inputs[0], 'default_value', (*v, 1))
def stone(m):  # 비바람에 닳은 어두운 돌: 얼룩과 거친 결
    m.use_nodes = True; t = m.node_tree; t.nodes.clear(); N, K = t.nodes.new, t.links.new; o = N('ShaderNodeOutputMaterial'); b = N('ShaderNodeBsdfPrincipled'); K(b.outputs[0], o.inputs[0]); g = N('ShaderNodeNewGeometry')
    a = N('ShaderNodeTexNoise'); a.inputs['Scale'].default_value = 1.6; a.inputs['Detail'].default_value = 9; K(g.outputs['Position'], a.inputs['Vector']); r = N('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .3; r.color_ramp.elements[1].position = .72; r.color_ramp.elements[0].color = (.05, .047, .05, 1); r.color_ramp.elements[1].color = (.23, .2, .185, 1); K(a.outputs[0], r.inputs[0]); K(r.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .62
    f = N('ShaderNodeTexNoise'); f.inputs['Scale'].default_value = 14; f.inputs['Detail'].default_value = 6; K(g.outputs['Position'], f.inputs['Vector']); u = N('ShaderNodeBump'); u.inputs['Strength'].default_value = .35; u.inputs['Distance'].default_value = .02; K(f.outputs[0], u.inputs['Height']); K(u.outputs[0], b.inputs['Normal'])
def glow(m, power):  # 켜진 창과 꺼진 창
    m.use_nodes = True; t = m.node_tree; t.nodes.clear(); N, K = t.nodes.new, t.links.new; o = N('ShaderNodeOutputMaterial'); e = N('ShaderNodeEmission'); K(e.outputs[0], o.inputs[0]); e.inputs[0].default_value = (1, .42, .12, 1); g = N('ShaderNodeObjectInfo'); r = N('ShaderNodeMapRange'); r.inputs['From Min'].default_value = .5; r.inputs['From Max'].default_value = 1; r.inputs['To Min'].default_value = .02; r.inputs['To Max'].default_value = power; K(g.outputs['Random'], r.inputs['Value']); K(r.outputs[0], e.inputs[1])
CLOCKTOWER = lambda M, w=3, h=11.5: tower(M, w, [[h * .2, 1, 3, 2, [2, 1]], [h * .22, .94, 3, 2, [1, 3]], [h * .2, .86, 3, 2, [2, 1]], [h * .18, .74, 1, 1, [1]]], h * .2, dial=3)
KINDS = [  # 마무리에 서는 탑 넷: [너비, [층들], 지붕 키, 팔각 지붕]
    [2, [[3, 1, 2, 3, [2, 1, 3]], [2.4, .84, 2, 2, [1, 2]], [1.5, .62, 1, 1, [0]]], 2.6, False],
    [2.4, [[2.4, 1, 3, 2, [1, 2]], [1.8, .8, 2, 1, [0]]], 3.6, True],
    [1.6, [[4, 1, 2, 4, [1, 2, 1, 3]], [2, .8, 1, 1, [2]]], 2.4, False],
    [2.6, [[2, 1, 3, 2, [3, 1]], [1.6, .72, 2, 1, [2]], [1.3, .5, 1, 1, [1]], [.9, .36, 1, 1, [0]]], 2.2, True]]
if MODE == 'atlas':
    ROOT = Matrix(); cam = scene(); W, H = 5 * 4, 14
    for i, (w, t, top, e) in enumerate(KINDS): k = 13.4 / (sum(x[0] for x in t) + top * 1.1); tower(L(i * 4 + 2, .1, 0) @ S(k * .82, k, k * .82), w, t, top, e)
    CLOCKTOWER(L(18, .1, 0), 3.0, 12.2)
    cam.location = (W / 2, H / 2, 60); cam.data.ortho_scale = W; sc.render.resolution_x = 256 * 5 * 2; sc.render.resolution_y = int(256 * 5 * 2 * H / W); sc.view_settings.view_transform = 'Raw'; sc.cycles.max_bounces = 0
    def nrm(t, e): g = t.nodes.new('ShaderNodeNewGeometry'); a = t.nodes.new('ShaderNodeVectorMath'); a.operation = 'MULTIPLY_ADD'; a.inputs[1].default_value = (.5, .5, .5); a.inputs[2].default_value = (.5, .5, .5); t.links.new(g.outputs['Normal'], a.inputs[0]); t.links.new(a.outputs[0], e.inputs[0])
    def ao(t, e): a = t.nodes.new('ShaderNodeAmbientOcclusion'); a.samples = 16; a.inputs['Distance'].default_value = .6; t.links.new(a.outputs['AO'], e.inputs[0])
    for n, f, l in (('t-n', nrm, (.5, .5, 1)), ('t-ao', ao, (1, 1, 1)), ('t-lamp', flat((0, 0, 0)), (1, 1, 1))): paint(steel, f); paint(lamp, flat(l)); sc.render.filepath = f'{OUT}/{n}.png'; bpy.ops.render.render(write_still=True)
else:
    W, H = 64, 32; ROOT = L(W / 2, 0, 0) @ Matrix.Rotation(math.pi, 4, 'Z'); cam = scene()  # 뒤집힌 세상: 뿌리가 위(y 0), 끝이 아래
    R = random.random; CLOCKTOWER(L(0, -.5, 6), 5.2, 29.5)
    def any_tower(x, z, w, h): k = random.choice(KINDS); s = h / (sum(t[0] for t in k[1]) + k[2] * 1.1); tower(L(x, -.6, z) @ S(w / k[0], s, w / k[0]), k[0], k[1], k[2], k[3])
    for x, z, w, h in [(-3.9, 7, 2.3, 17), (3.6, 7.4, 2.1, 19), (-7.4, 5, 3.4, 13), (6.9, 4.6, 3.2, 11.5), (-11, 6, 2.2, 15.5), (10.6, 5.4, 2.6, 14.5), (14.6, 6, 2.0, 11), (-15, 4, 3.6, 10), (18.4, 3.6, 3.8, 9), (-19.4, 6, 2.6, 14), (22.4, 5.5, 2.4, 13), (-23.6, 3.4, 3.4, 8), (26.4, 4, 3, 8.4), (-27.4, 5, 2.2, 10), (30, 5, 2.4, 6.5), (-31, 4, 2.6, 6)]: any_tower(x, z, w, h)
    for i in range(34): x = -32 + 64 * (i + R()) / 34; any_tower(x, -6 - 6 * R(), 2 + 2.4 * R(), (4 + 7 * R()) * (1.15 - abs(x) / 50))
    for x0, x1, y, z in ((-7.4, -3.9, 6.4, 6), (3.6, 6.9, 6.8, 6), (10.6, 14.6, 5.6, 5.6), (-15, -11, 5.4, 5), (18.4, 22.4, 4.6, 4.6), (-23.6, -19.4, 4.2, 4.6)):  # 탑 사이의 구름다리
        n = 5
        for i in range(n): put(RAIL, L(x0 + (x1 - x0) * i / n, y, z) @ S((x1 - x0) / n, .9, .9)); put(BAY[1], L(x0 + (x1 - x0) * i / n, y - .7, z - .2) @ S((x1 - x0) / n, .7, .5))
        put(ARCH := piece('arch', lambda: [tube([(math.cos(a / 12 * math.pi) * .5 + .5, -math.sin(a / 12 * math.pi) * .32, zz) for a in range(13)], .035) for zz in (0, -.2)]), L(x0, y - .7, z) @ S(x1 - x0, x1 - x0, x1 - x0))
    cam.location = (W / 2, -H / 2, 80); cam.data.ortho_scale = W; sc.render.resolution_x = int(os.environ.get('N', 2048)); sc.render.resolution_y = sc.render.resolution_x // 2; sc.cycles.max_bounces = 4
    stone(steel); glow(lamp, 2.2); t = sc.world.node_tree if sc.world.use_nodes else (setattr(sc.world, 'use_nodes', True), sc.world.node_tree)[1]; t.nodes.clear(); o = t.nodes.new('ShaderNodeOutputWorld'); b = t.nodes.new('ShaderNodeBackground'); e = t.nodes.new('ShaderNodeTexEnvironment'); e.image = bpy.data.images.load(SKY); m = t.nodes.new('ShaderNodeMapping'); q = t.nodes.new('ShaderNodeTexCoord'); t.links.new(q.outputs['Generated'], m.inputs[0]); m.inputs['Rotation'].default_value = (math.radians(-90), math.radians(float(os.environ.get('TURN', 200))), 0); t.links.new(m.outputs[0], e.inputs[0]); t.links.new(e.outputs[0], b.inputs[0]); b.inputs[1].default_value = 1.5; t.links.new(b.outputs[0], o.inputs[0])
    sun = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); sun.data.energy = 9; sun.data.angle = .03; sun.data.color = (1, .5, .26); sun.rotation_euler = Vector((float(os.environ.get('SX', .8)), .18, -.55)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(sun)
    sc.view_settings.view_transform = 'AgX'; sc.render.filepath = f'{OUT}/town.png'; bpy.ops.render.render(write_still=True)
