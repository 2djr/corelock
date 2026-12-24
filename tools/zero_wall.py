# 시즌 1 저격총 "제로"의 겉면을 진짜 입체로 지어 굽는다: python3 tools/zero_wall.py  (Blender의 bpy 필요. public/art/gun-zero-w.webp)
# 2x2칸이 이어진다. 아래 절반: 검은 쇠의 층층 판, 살, 관, 볼트. 위 절반: 백자의 잔물결과 닦은 자국. 결과: 법선 xy, 그늘(백자는 매끈한 정도)
import bpy, math, os, sys, random
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'inverse_wall.py')).read().split('GLASS = -.2')[0]); random.seed(4)
def inset(P, d):  # 볼록한 판을 d만큼 안으로 들인다
    n = len(P); a = sum(P[i][0] * P[(i + 1) % n][1] - P[(i + 1) % n][0] * P[i][1] for i in range(n)); s = 1 if a > 0 else -1; L = []
    for i in range(n): (x0, y0), (x1, y1) = P[i], P[(i + 1) % n]; l = math.hypot(x1 - x0, y1 - y0); nx, ny = -(y1 - y0) / l * s, (x1 - x0) / l * s; L.append((nx, ny, nx * x0 + ny * y0 + d))
    return [((L[i - 1][2] * L[i][1] - L[i][2] * L[i - 1][1]) / k, (L[i - 1][0] * L[i][2] - L[i][0] * L[i - 1][2]) / k) for i in range(n) for k in (L[i - 1][0] * L[i][1] - L[i][0] * L[i - 1][1],)]
def cut(P, x, y, a):  # 곧은 금으로 판을 둘로 가른다
    nx, ny = -math.sin(a), math.cos(a); d = [(p[0] - x) * nx + (p[1] - y) * ny for p in P]; A, B = [], []
    for i, p in enumerate(P):
        q, e, f = P[(i + 1) % len(P)], d[i], d[(i + 1) % len(P)]; (A if e >= 0 else B).append(p)
        if e * f < 0: t = e / (e - f); m = (p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t); A.append(m); B.append(m)
    return [k for k in (A, B) if len(k) > 2]
def split(P, cuts):
    out = [P]
    for c in cuts: out = [k for p in out for k in cut(p, *c)]
    return out
def screw(x, y, z, r=.02):  # 움푹한 자리에 박힌 육각 나사
    tube(circle(x, y, r * 1.55, 28), r * .22, z + .002, True); lathe_up(x, y, z - .004, r, .012); plate([circle(x, y, r * .98, 24), circle(x, y, r * .5, 6)], z - .004, z + .01, steel, .001)
def lathe_up(x, y, z, r, h): plate(circle(x, y, r, 28), z, z + h * .5, steel, .002)
def slab(P, z, gap=.007, b=.005, holes=[]): plate([inset(P, gap + b)] + holes, z - .05, z, steel, b)
U, R = 1, random.uniform
box(-1, 3, -1, 3, -.2, -.075, 0)
# 검은 쇠: 높낮이가 다른 판, 줄지은 살, 관
for dx in (-2, 0, 2):
    random.seed(9); B = split([(dx, 0), (dx + 2, 0), (dx + 2, 1), (dx, 1)], [(dx + .4, .5, math.radians(90)), (dx + .95, .5, math.radians(90)), (dx + 1.5, .5, math.radians(68)), (dx + 1, .3, 0), (dx + 1, .68, 0), (dx + .7, .5, math.radians(45)), (dx + 1.75, .5, math.radians(90))])
    for i, P in enumerate(B):
        cx, cy = sum(p[0] for p in P) / len(P), sum(p[1] for p in P) / len(P); x0, x1, y0, y1 = min(p[0] for p in P), max(p[0] for p in P), min(p[1] for p in P), max(p[1] for p in P); w, h, z = x1 - x0, y1 - y0, R(-.045, .012); slab(P, z, .006, .006); k = i % 5
        if w < .12 or h < .12: continue
        if k == 0: [box(cx - w * .3 + j * w * .1, cx - w * .3 + j * w * .1 + w * .05, cy - h * .3, cy + h * .3, z - .01, z + .022, .004) for j in range(6)]
        elif k == 1: slab(inset(P, .045), z + .02, 0, .005); screw(cx, cy, z + .02, .018)
        elif k == 2: [tube([(x0 + .03, cy + e * h * .2), (x1 - .03, cy + e * h * .2)], .017, z + .008) for e in (-1, 0, 1)]
        elif k == 3: lathe_up(cx, cy, z, min(w, h) * .32, .04); tube(circle(cx, cy, min(w, h) * .32), .008, z + .02, True); screw(cx, cy, z + .02, .02)
        else: [screw(x0 + .04 + (w - .08) * u, y0 + .04 + (h - .08) * v, z, .011) for u in (0, 1) for v in (0, 1)]
    tube([(dx, .285), (dx + .55, .285), (dx + .62, .22), (dx + 1.3, .22), (dx + 1.37, .285), (dx + 2, .285)], .02, .02)
bpy.context.view_layer.update(); sc.collection.children
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); cam.data.type = 'ORTHO'; cam.data.ortho_scale = 2; cam.location = (1, 1, 4); sc.camera = cam
sc.render.engine = 'CYCLES'; sc.cycles.samples = int(os.environ.get('SPP', 96)); sc.cycles.use_denoising = False; sc.render.resolution_x = sc.render.resolution_y = N; sc.view_settings.view_transform = 'Raw'; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_depth = '16'; sc.world = bpy.data.worlds.new('w'); sc.cycles.max_bounces = 0
def paint(m, build): m.use_nodes = True; t = m.node_tree; t.nodes.clear(); o = t.nodes.new('ShaderNodeOutputMaterial'); e = t.nodes.new('ShaderNodeEmission'); t.links.new(e.outputs[0], o.inputs[0]); build(t, e)
def nrm(t, e): g = t.nodes.new('ShaderNodeNewGeometry'); a = t.nodes.new('ShaderNodeVectorMath'); a.operation = 'MULTIPLY_ADD'; a.inputs[1].default_value = (.5, .5, .5); a.inputs[2].default_value = (.5, .5, .5); t.links.new(g.outputs['Normal'], a.inputs[0]); t.links.new(a.outputs[0], e.inputs[0])
def ao(t, e): a = t.nodes.new('ShaderNodeAmbientOcclusion'); a.samples = 16; a.inputs['Distance'].default_value = .06; t.links.new(a.outputs['AO'], e.inputs[0])
for n, f in (() if os.environ.get('SKIP') else (('n', nrm), ('ao', ao))): paint(steel, f); sc.render.filepath = f'{OUT}/z-{n}.png'; bpy.ops.render.render(write_still=True)
from PIL import Image
import numpy as np
def raw(k): i = bpy.data.images.load(f'{OUT}/z-{k}.png'); i.colorspace_settings.name = 'Non-Color'; return np.asarray(i.pixels, 'f4').reshape(N, N, 4)[::-1]
n, a = raw('n'), raw('ao'); out = np.dstack([n[..., 0], n[..., 1], a[..., 0]]); g = np.random.default_rng(3); H = N // 2
def cloud(sy, sx, h=H, w=N): f = np.fft.fft2(g.standard_normal((h, w))); y, x = np.fft.fftfreq(h)[:, None] * h, np.fft.fftfreq(w)[None] * w; r = np.fft.ifft2(f * np.exp(-(y / sy) ** 2 - (x / sx) ** 2)).real; return r / r.std()
skin = cloud(9, 18) * .05 + cloud(2, 4) * .16; rub = np.clip(.35 + .3 * cloud(3, 5) + .12 * cloud(90, 20), 0, 1); s = np.zeros((H, N))
for _ in range(90):  # 가는 흠집
    x, y, t, l = g.random() * N, g.random() * H, g.normal(0, .5), int(g.exponential(60) + 12); k = np.arange(l); s[(y + k * np.sin(t)).astype(int) % H, (x + k * np.cos(t)).astype(int) % N] = np.maximum(s[(y + k * np.sin(t)).astype(int) % H, (x + k * np.cos(t)).astype(int) % N], g.random() * .8)
d = np.gradient(skin * .35 - s * .5); out[:H, :, 0], out[:H, :, 1], out[:H, :, 2] = .5 - d[1] * .5, .5 + d[0] * .5, 1 - .22 * rub - .5 * s
Image.fromarray((out.clip(0, 1) * 255 + .5).astype('uint8')).resize((512, 512), Image.LANCZOS).save(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public/art/gun-zero-w.webp'), quality=86, method=6)
