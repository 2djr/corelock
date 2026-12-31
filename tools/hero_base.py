"""영웅 총 여덟 종이 함께 쓰는 뼈대: 옆모습, 다각형 자르기, 부품 목록. 테마마다 shell(옆모습, 두께)만 다르게 빚으면 권총부터 저격총까지 모두 그 재료로 만들어진다"""
import math, random
import numpy as np
from shapely.geometry import Point, Polygon, box as sbox, MultiPoint
from shapely.ops import voronoi_diagram
from hero import *

# ---- 옆모습 [z, y]. 총열은 y .13, 조준선은 y 1.36(권총 .83) ----
RECV = [(-3.0, .9), (.3, .9), (.56, .68), (.6, -.12), (.42, -.42), (-.1, -.6), (-1.3, -.66), (-3.0, -.62)]
GRIP = [(-.62, -.45), (.32, -.38), (.3, -.7), (.5, -1.35), (.8, -2.2), (.72, -2.4), (.02, -2.46), (-.14, -2.3), (-.27, -1.62), (-.3, -1.3), (-.5, -.95)]
WELL = [(-2.86, -.45), (-1.3, -.45), (-1.36, -1.12), (-1.3, -1.2), (-1.3, -1.32), (-2.9, -1.32), (-2.9, -1.2), (-2.82, -1.12)]
MAG = [(-2.72, -.8), (-1.48, -.8), (-1.52, -1.8), (-1.68, -2.6), (-1.9, -3.25), (-3.1, -3.02), (-2.88, -2.3), (-2.74, -1.6)]
STOCK = [(1.12, .74), (2.72, .8), (2.94, .62), (2.94, -1.0), (2.6, -1.08), (2.42, -.86), (1.66, -.26), (1.12, -.14)]
HOLE = [(1.92, -.12), (2.52, -.12), (2.52, -.66)]
STOCK2 = [(.62, .62), (1.1, .62), (1.9, .78), (2.1, .64), (2.1, -.72), (1.9, -.8), (1.62, -.62), (1.0, -.1), (.62, -.1)]
SLIDE = [(-3.86, .5), (-3.7, .62), (.2, .62), (.36, .5), (.36, -.06), (-3.86, -.06)]
PF = [(-3.6, -.08), (.36, -.08), (.56, -.3), (.4, -.5), (.42, -.75), (.72, -1.7), (.86, -2.2), (.74, -2.34), (-.1, -2.34), (-.26, -2.2), (-.42, -1.5), (-.58, -.85), (-.72, -.56), (-1.9, -.52), (-3.45, -.5), (-3.6, -.4)]
MF = [(-2.0, .62), (.1, .62), (.4, .42), (.46, -.2), (.42, -.6), (.6, -1.2), (.95, -1.95), (.9, -2.3), (.5, -2.42), (.1, -2.36), (-.02, -2.1), (-.2, -1.4), (-.45, -.85), (-.66, -.72), (-2.0, -.72)]
MB = [(-6.35, .52), (-6.2, .62), (-1.95, .62), (-1.95, -.42), (-5.9, -.42), (-6.35, -.2)]
KH = [(-.95, .3), (1.05, .34), (1.22, .2), (1.2, -.2), (1.0, -.3), (.2, -.2), (-.95, -.28)]

pol = lambda p: p if hasattr(p, 'geom_type') else Polygon(p).buffer(0)
def rings(g, m=.004): # shapely 다각형 → 구멍 없는 옆모습 목록 (작은 조각은 버린다)
    g = g if hasattr(g, 'geom_type') else pol(g); q = [g] if g.geom_type == 'Polygon' else [v for v in getattr(g, 'geoms', []) if v.geom_type == 'Polygon']
    return [list(v.simplify(.004).exterior.coords)[:-1] for v in q if v.area > m]
def slab(p, t, m, bev=.04, x0=None, holes=(), **k):
    o = []
    for r in rings(p):
        a = prism(r, t, m, bev, x0, **k)
        for h in [*holes, *(q.coords[:-1] for v in getattr(pol(p), 'geoms', [pol(p)]) for q in getattr(v, 'interiors', []) if q.length > .3 and Polygon(r).contains(Polygon(q).centroid))]: cut(a, h)
        o.append(a)
    return o
def loft(S, m, n=2.6, a0=0, a1=TAU, k=40, lift=0, cap=True, seg=8, bump=None, smooth=True):  # 단면 [z, 가운데 y, 반높이, 반폭]을 잇는다. 각도 0 = 위, 90도 = 바깥
    P = np.array(S, float); V, F = [], []; ts = np.linspace(0, len(P) - 1, (len(P) - 1) * seg + 1); full = a1 - a0 > TAU - 1e-6; c = k if full else k + 1
    for t in ts:
        i = min(int(t), len(P) - 2); f = t - i; f = f * f * (3 - 2 * f); s = P[i] * (1 - f) + P[i + 1] * f; z = P[i][0] + (P[i + 1][0] - P[i][0]) * (t - i)
        for j in range(c): a = a0 + (a1 - a0) * j / k; u, w = math.cos(a), math.sin(a); e = 2 / n; l = lift + (bump(z, a) if bump else 0); V.append((z, s[1] + math.copysign(abs(u) ** e, u) * (s[2] + l), math.copysign(abs(w) ** e, w) * (s[3] + l)))
    R = len(ts)
    for i in range(R - 1): F += [[i * c + j, i * c + (j + 1) % c, (i + 1) * c + (j + 1) % c, (i + 1) * c + j] for j in range(k)]
    if full and cap: F += [list(range(c)), list(range((R - 1) * c, R * c))]
    if not full:  # 안쪽으로 접어 두께를 준다
        n0 = len(V); V += [(z, S[0][1] + (y - S[0][1]) * .8, x * .8) for z, y, x in V]; F += [[f + n0 for f in q][::-1] for q in F]; F += [[i * c, (i + 1) * c, (i + 1) * c + n0, i * c + n0] for i in range(R - 1)] + [[i * c + k, (i + 1) * c + k, (i + 1) * c + k + n0, i * c + k + n0] for i in range(R - 1)] + [[r * c + j, r * c + j + 1, r * c + j + 1 + n0, r * c + j + n0] for r in (0, R - 1) for j in range(k)]
    o = raw(V, F, m, 0, smooth); o.data.set_sharp_from_angle(angle=math.radians(35)); return o
def cells(p, size, seed=1, gap=.05, jit=.42, sx=1.25):  # 다각형을 돌판처럼 쪼갠다
    P = pol(p); r = random.Random(seed); a, b, c, d = P.bounds; pts = []; row = 0; y = b - size
    while y < d + size:
        z = a - size + (row % 2) * size * sx / 2
        while z < c + size: pts.append((z + r.uniform(-jit, jit) * size * sx, y + r.uniform(-jit, jit) * size)); z += size * sx
        y += size; row += 1
    o = []
    for v in voronoi_diagram(MultiPoint(pts), envelope=P.buffer(size * 3)).geoms:
        for q in rings(v.intersection(P).buffer(-gap / 2, join_style=2), .012): o.append(q)
    return o
def strips(p, ys, gap=.03, tilt=0):  # 가로 널빤지
    P = pol(p); a, b, c, d = P.bounds; o = []
    for y0, y1 in zip(ys, ys[1:]): o += rings(P.intersection(Polygon([(a - 1, y0 + gap / 2 - tilt), (c + 1, y0 + gap / 2 + tilt), (c + 1, y1 - gap / 2 + tilt), (a - 1, y1 - gap / 2 - tilt)])))
    return o
band = lambda p, z0, z1, k=0, grow=.035: pol(p).buffer(grow, join_style=2).intersection(Polygon([(z0 + k, 9), (z1 + k, 9), (z1 - k, -9), (z0 - k, -9)]))
hband = lambda p, y0, y1, k=0, grow=.035: pol(p).buffer(grow, join_style=2).intersection(Polygon([(-9, y0 - k), (-9, y1 - k), (9, y1 + k), (9, y0 + k)]))
def frame(p, w, t, m, bev=.02, grow=.02, **k):  # 옆모습의 테두리 띠
    P = pol(p); return ringslab(P.buffer(grow, join_style=1), P.buffer(-w, join_style=1), t, m, bev, **k)
def ringslab(A, B, t, m, bev=.02, x0=None):
    o = []
    for r in rings(A):
        a = prism(r, t, m, bev, x0)
        for h in rings(B): cut(a, h)
        o.append(a)
    return o
def rim(A, B, t, m, bev=.02, x0=None, N=96):  # ringslab과 같은 테를 도려내지 않고 띠로 잇는다. 길고 얇은 창틀에서 구멍이 메워지지 않는다
    o = []; q = lambda g, i: g.interpolate((i / N) % 1, True).coords[0]
    for r in rings(A):
        a = Polygon(r).exterior; b = Polygon(rings(B)[0]).exterior; a, b = [v if v.is_ccw else type(v)(v.coords[::-1]) for v in (a, b)]; P = [q(a, i) for i in range(N)]; s = b.project(Point(P[0]), True); Q = [q(b, i + s * N) for i in range(N)]; x = -t if x0 is None else x0
        mix = lambda i, k: tuple(P[i][j] + (Q[i][j] - P[i][j]) * k for j in (0, 1)); w = min(.45, bev / max(1e-6, sum(math.dist(*v) for v in zip(P, Q)) / N)); S = [(0, x), (0, t - bev), (w, t), (1 - w, t), (1, t - bev), (1, x)]
        o.append(raw([(*mix(i, k), d) for i in range(N) for k, d in S], [[i * 6 + j, i * 6 + (j + 1) % 6, (i + 1) % N * 6 + (j + 1) % 6, (i + 1) % N * 6 + j] for i in range(N) for j in range(6)], m, 0))
    return o
def loop(z, y, r, w, x, m, a=.5, n=48): return spin([(x - w * a, r - w), (x + w * a * .5, r - w), (x + w * a, r - w * .5), (x + w * a, r + w * .2), (x + w * a * .3, r + w), (x - w * a, r + w), (x - w * a, r - w)], m, y=y, c=z, axis='x', n=n)  # 바깥을 보는 둥근 테
def ring(z, r0, r1, l, m, y=.13, b=.02): return spin([(z, r0), (z, r1 - b), (z + b, r1), (z + l - b, r1), (z + l, r1 - b), (z + l, r0), (z, r0)], m, y=y)  # 총열에 끼운 고리
def guard(m, z0=-1.36, z1=-.42, y=-1.16, t=.13, top=-.55): tube([(z0, top, 0), (z0 + .03, y + .22, 0), (z0 + .2, y, 0), (z1 - .25, y, 0), (z1 - .02, y + .16, 0), (z1 + .05, top, 0)], .065, m, flat=2)
def trigger(m, z=-.86, y=-.58): prism(rnd([(z - .1, y + .1), (z + .12, y + .1), (z + .1, y - .15), (z + .02, y - .42), (z - .1, y - .46), (z - .03, y - .2)], .04), .07, m, .025)
def rivets(P, x, r, m): [spin([(x - .03, r), (x + r * .25, r * .9), (x + r * .55, r * .5), (x + r * .62, 0.001)], m, y=y, c=z, axis='x', n=14) for z, y in P]
def brake(m, dark, L=1.2, r=.27, slots=3, tip=None):  # 소염기. 앞 끝이 z 0
    o = spin([(.0, r * .62), (.0, r * .92), (.05, r), (L - .32, r), (L - .28, r * .86), (L - .2, r * .86), (L - .16, r * 1.05), (L - .04, r * 1.05), (L, r * .8)], m, y=.13, n=40)
    for i in range(slots): a = i / max(1, slots - 1) * 1.7 - .85 if slots > 1 else 0; y = .13 + math.sin(a) * r; h = .055; box(.16, L - .46, y - h, y + h, math.cos(a) * r - .09, math.cos(a) * r + .012, dark, .01) if 0 else cutslot(o, .16, L - .46, y, h)
    rod(.03, L - .2, r * .72, dark, y=.13); return o
def cutslot(o, a, b, y, h): cut(o, [(a + h * (1 - math.cos(t)) , y + math.sin(t) * h) for t in np.linspace(-math.pi / 2, -math.pi * 1.5, 7)] + [(b - h * (1 - math.cos(t)), y + math.sin(t) * h) for t in np.linspace(math.pi / 2, -math.pi / 2, 7)], .02, 9)
def scope(m, trim, glass, bands=(-3.05, -.95)):  # 망원 조준경. 가운데 y 1.52
    spin([(-3.92, .47), (-3.92, .53), (-3.86, .56), (-3.35, .56), (-3.0, .4), (-2.95, .36), (-.95, .36), (-.75, .46), (-.1, .46), (-.02, .43), (-.02, .38)], m, y=1.52, n=48); [ring(z, .3, r, l, trim, 1.52) for z, r, l in ((-3.9, .585, .1), (-3.42, .585, .08), (-.22, .49, .1), (-.8, .49, .06))]; rod(-3.93, -3.7, .46, glass, y=1.52)
    spin([(1.8, .2), (2.06, .2), (2.1, .17)], m, c=-1.95, axis='y'); spin([(1.96, .215), (2.02, .215)], trim, c=-1.95, axis='y'); pin(-1.95, 1.52, .19, .3, .56, m); loop(-1.95, 1.52, .17, .035, .54, trim)
    for z in bands: ring(z, .3, .42, .26, trim, 1.52); prism([(z - .02, 1.3), (z + .28, 1.3), (z + .36, .92), (z - .1, .92)], .22, m, .03)
def sightbase(m, z=-.5): prism(rnd([(z - .42, .92), (z + .42, .92), (z + .36, 1.08), (z - .34, 1.08)], .04), .32, m, .02)
def ears(m, trim=None):  # 가늠자의 두 귀 (한쪽만 빚고 게임이 양쪽으로 벌린다)
    prism(rnd([(-.3, .95), (.3, .95), (.26, 1.35), (.1, 1.66), (-.1, 1.66), (-.24, 1.4)], .07), .07, m, .03)
    if trim: pin(0, 1.28, .1, 0, .1, trim)
def post(m, tip, z=0, foot=None):  # 가늠쇠. z 0이 총열 덮개의 앞 끝, 앞으로 가스관이 나온다
    prism(rnd([(z - .3, .5), (z + .12, .5), (z + .1, .95), (z + .02, 1.22), (z - .16, 1.22), (z - .26, .95)], .05), .13, m, .03); prism([(z - .11, 1.15), (z - .02, 1.15), (z - .04, 1.33), (z - .09, 1.33)], .035, tip, .01)
    rod(z - .52, z + .1, .17, m, y=.56); ring(z - .42, .1, .19, .1, tip, y=.56); rod(z - .56, z - .4, .08, tip, y=.56)

class Theme:
    """shell(옆모습, 두께, 이름): 그 재료로 만든 덩어리. 나머지는 필요한 것만 바꾼다"""
    t = dict(core=.36, grip=.27, mag=.27, stock=.27, pistol=.3)
    def __init__(s): pass
    def core(s): s.shell(RECV, .36, 'recv'); s.shell(GRIP, .27, 'grip'); guard(s.frame()); trigger(s.trim()); rail(-2.95, .1, .9, s.frame()); sightbase(s.frame()); s.device()
    def device(s): pass
    def well(s): s.shell(WELL, .33, 'well')
    def fore(s, L): s.shell([(-L, .8), (0, .8), (0, -.6), (-L, -.55)], .42, 'fore')
    def fs(s): post(s.frame(), s.trim())
    def stock(s): rod(.5, 1.3, .2, s.frame(), y=.32); s.shell(pol(STOCK).difference(pol(HOLE)), .24, 'stock'); s.pad(2.8, 2.98, -1.05, .8)
    def pad(s, a, b, y0, y1): box(a, b, y0, y1, -.27, .27, s.frame(), .05)
    def stocks(s): s.shell(STOCK2, .22, 'stock'); s.pad(1.98, 2.14, -.78, .74)
    def muz(s): brake(s.frame(), s.dark())
    def mag(s): s.shell(MAG, .25, 'mag')
    def drum(s): slab(MAG[:3] + [(-1.6, -1.9), (-2.7, -1.9)], .25, s.frame()); pin(-2.1, -2.1, .98, -.6, .6, s.frame(), .08, n=56); loop(-2.1, -2.1, .93, .07, .6, s.trim())
    def scope(s): scope(s.frame(), s.trim(), s.glass())
    def ears(s): ears(s.frame(), s.trim())
    def pframe(s): s.shell(PF, .27, 'pframe'); guard(s.frame(), -1.5, -.62, -1.08, top=-.45); trigger(s.trim(), -1.0, -.42)
    def pslide(s): s.shell(SLIDE, .33, 'slide')
    def pmag(s): box(-.2, .92, -2.52, -2.33, -.29, .29, s.frame(), .05)
    def mframe(s): s.shell(MF, .27, 'pframe'); s.shell(MB, .25, 'mbar'); guard(s.frame(), -1.7, -.6, -1.24, top=-.6); trigger(s.trim(), -1.1, -.62); rod(-6.6, -6.2, .24, s.frame(), y=.2); prism(rnd([(.28, .3), (.62, .62), (.74, .56), (.6, .2)], .04), .07, s.frame(), .02)
    def cyl(s):
        rod(-1.86, -.84, .52, s.frame(), y=-.05)
        for i in range(6): a = i * TAU / 6 + .5; rod(-1.9, -1.3, .12, s.dark(), y=-.05 + math.cos(a) * .52, x=math.sin(a) * .52); rod(-1.0, -.8, .11, s.trim(), y=-.05 + math.cos(a + .52) * .36, x=math.sin(a + .52) * .36)
        ring(-1.0, .4, .55, .1, s.trim(), y=-.05); ring(-1.8, .4, .55, .06, s.trim(), y=-.05)
    def pump(s): s.shell([(-.95, .1), (.95, .1), (.95, -.72), (.7, -.8), (-.8, -.8), (-.95, -.7)], .42, 'pump')
    def knife(s): s.blade(); s.shell(KH, .2, 'hilt'); box(-1.12, -.9, -.62, .62, -.24, .24, s.trim(), .07)
    def glass(s): return mat('glass', '#0d3a48', rough=.08, coat=1, dirt=0)
    def parts(s):
        f = dict(core=s.core, well=s.well, foreL=lambda: s.fore(3.2), foreS=lambda: s.fore(1.9), fs=s.fs, stock=s.stock, stocks=s.stocks, muz=s.muz, mag=s.mag, drum=s.drum, scope=s.scope, ears=s.ears, pframe=s.pframe, pslide=s.pslide, pmag=s.pmag, mframe=s.mframe, cyl=s.cyl, pump=s.pump, knife=s.knife); f.update(s.extra()); return f
    def extra(s): return {}
BUDGET = dict(core=1100, foreL=800, foreS=560, stock=340, stocks=260, mag=300, drum=340, scope=280, muz=200, pframe=420, pslide=400, mframe=560, knife=460, pump=260, well=130, fs=150, ears=70, pmag=50, cyl=170, wheel=260, wheel2=200, bal=200, key=90, arm=80, capA=130, stemA=70)
def facet(p, t, m, seed=1, size=.3, x0=None, low=.55, bev=.012):  # 깎은 보석처럼 각진 덩어리: 안쪽 점마다 높이가 다르다
    import triangle as tr
    r = random.Random(seed)
    for g in rings(p, .02):
        pts, n = [], len(g)
        for i in range(n):
            a, b = np.array(g[i]), np.array(g[(i + 1) % n]); k = max(1, int(np.hypot(*(b - a)) / (size * 1.5))); pts += [tuple(a + (b - a) * j / k) for j in range(k)]
        n = len(pts); P = Polygon(pts); a, b, c, d = P.bounds; q = list(pts); y = b + size * .6; H = [t * low] * n
        while y < d:
            z = a + size * r.random()
            while z < c:
                v = (z + r.uniform(-.3, .3) * size, y + r.uniform(-.3, .3) * size); from shapely.geometry import Point
                if P.buffer(-size * .32).contains(Point(v)): q.append(v); H.append(t * r.uniform(.8, 1.06))
                z += size
            y += size
        T = tr.triangulate(dict(vertices=np.array(q), segments=np.array([[i, (i + 1) % n] for i in range(n)])), 'p'); W, F = T['vertices'], T['triangles']; H += [t * low] * (len(W) - len(H)); N = len(W); a = -1 if x0 is None else 0
        raw([(z, y, h) for (z, y), h in zip(W, H)] + [(z, y, a * h if x0 is None else x0) for (z, y), h in zip(W, H)], [list(map(int, f)) for f in F] + [[int(i) + N for i in f[::-1]] for f in F] + [[i, (i + 1) % n, (i + 1) % n + N, i + N] for i in range(n)], m, bev, seg=1, ang=6)
def facetball(z, y, x, r, m, sub=2):
    import bmesh; b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=sub, radius=r); q = random.Random(2); me = bpy.data.meshes.new('m')
    for v in b.verts: v.co *= q.uniform(.9, 1.06); v.co += Vector((z, -x, y))
    b.to_mesh(me); return link(bpy.data.objects.new('o', me), m, .012, seg=1, ang=5)
