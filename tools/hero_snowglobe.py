"""스노글로브 익스프레스: 청록과 크림색 에나멜, 황동 테, 눈과 고드름. 앞몸의 긴 유리창 안에 눈 덮인 산과 마을이 있고 빨간 케이블카가 줄을 탄다 (컨셉아트 docs/skins/pit3/concept.png의 둘째)"""
import cv2
from hero_base import *
ringslab = rim
EXPO = 1.12
BUDGET = dict(BUDGET, core=900, foreL=1900, foreS=1500, foreT=1000, stock=460, stocks=380, pslide=800, mframe=1000, knife=640, muz=240, bull=300, pul=110, cab=260, drum=420, ears=110)
def dusk(z0, z1, y0, y1, seed=3):  # 유리창 너머 저녁 하늘: 남색에서 분홍으로, 별과 옅은 구름
    q = 286; h, w = int((y1 - y0) * q), int((z1 - z0) * q); t = np.linspace(0, 1, h)[:, None, None]; C = np.array([[92, 46, 30], [150, 84, 62], [196, 132, 128], [206, 172, 196]], float); i = np.linspace(0, 3, h); a = np.array([np.interp(i, range(4), C[:, k]) for k in range(3)]).T[:, None].repeat(w, 1)
    r = np.random.RandomState(seed); n = cv2.resize(r.rand(5, 14).astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC); a += (np.clip(n - .55, 0, 1) * 90)[..., None] * t
    for _ in range(int(w * .12)): x, y = r.randint(w), int(r.rand() ** 1.6 * h * .7); cv2.circle(a, (x, y), int(r.choice([1, 1, 2])), (255, 245, 235), -1)
    return np.clip(a, 0, 255).astype(np.uint8), z0, y1, z1 - z0
class Snow(Theme):
    teal = lambda s: mat('teal', '#10555a', .3, .12, '#0b3f47', 4, wear='#c9a467', wm=.8, wk=.75, dirt=.65, dc='#06181a', coat=.6)
    cream = lambda s: mat('cream', '#f3e8cd', .38, .02, '#e2d2ae', 4, wear='#a88a58', wk=.7, dirt=.65, dc='#4a3417', coat=.4)
    brass = lambda s: mat('brass', '#d3ab66', .28, 1, '#ab8444', 4, wear='#f3d594', wm=1, dirt=.75, dc='#241606')
    steel = lambda s: mat('steel', '#a4a8ac', .3, 1, '#7d8287', 5, wear='#eef1f3', wm=1, dirt=.7)
    dark = lambda s: mat('dark', '#0e1417', .6, .2, dirt=.3)
    snow = lambda s: mat('snow', '#f4f8ff', .72, 0, '#dfe8f8', 6, dirt=.35, dc='#7f9cc8', bump=.4, bs=26)
    ice = lambda s: mat('ice', '#d3ebff', .12, 0, dirt=.2, dc='#6f9fd0', coat=1)
    lit = lambda s: mat('lit', '#ffb040', .4, 0, '#ff8a20', 5, dirt=0, glow=1., gc='#ffb347')
    wood = lambda s: mat('wood', '#7a3f1e', .6, 0, '#54280f', 9, dirt=.5, stretch=(1, 6, 1))
    pine = lambda s: mat('pine', '#1e5049', .75, 0, '#2c6a58', 9, dirt=.5, dc='#081a1c', bump=.6, bs=40)
    red = lambda s: mat('red', '#c02a1e', .28, .05, '#9c1c14', 4, wear='#f0b090', wk=.6, dirt=.6, dc='#3a0a06', coat=.7)
    rope = lambda s: mat('rope', '#3a3d42', .4, .8, dirt=.3)
    peak = lambda s: mat('peak', '#cfd8f2', .7, 0, dirt=.3, dc='#3a4a86', mix=tones('#53639c', '#8f9ccc', '#e4e2f4', '#fff4ec', k=.45), glow=.22)
    frame = lambda s: s.steel(); trim = brass
    def bolts(s, P, x, r=.045): [(pin(z, y, r * 1.5, x - .05, x + .012, s.brass(), .01, n=20), screw(z, y, x + .02, r, s.brass(), z * 5)) for z, y in P]
    def drift(s, z0, z1, y, x=.3, h=.09, seed=1, tilt=0):  # 위에 얹힌 눈
        r = random.Random(seed); n = max(3, int((z1 - z0) / .13)); up = [(z0 + (z1 - z0) * i / n, y + tilt * i / n + h * (.35 + .65 * r.random()) * min(1, .5 + 2 * min(i, n - i) / n)) for i in range(n + 1)]; dn = [(z, q - r.uniform(.0, .07) - .03) for z, q in [(z0 + (z1 - z0) * i / n, y + tilt * i / n) for i in range(n, -1, -1)]]
        rough(prism(spl(up + dn, 3), x, s.snow(), .03), .12, .05)
    def drip(s, z0, z1, y, x=.3, n=6, l=.22, seed=1): r = random.Random(seed); [crystal(z0 + (z1 - z0) * (i + r.random() * .7) / n, y + .06, x + r.uniform(-.06, .0), l * r.uniform(.5, 1), .045, (0, -1, 0), s.ice(), n=7, bev=0) for i in range(n)]
    def tree(s, z, y, x, h):  # 눈 덮인 전나무
        for i in range(4): t = i / 4; r = h * .27 * (1 - t * .8); spin([(0, r), (h * .05, r * .92), (h * .34, .004)], s.pine(), y=y + h * (.12 + t * .66), x=x, c=z, axis='y', n=11); spin([(h * .12, r * .72), (h * .16, r * .62), (h * .36, .002)], s.snow(), y=y + h * (.125 + t * .66), x=x, c=z, axis='y', n=9)
        rod(0, .001, .001, s.wood()); spin([(0, h * .04), (h * .2, h * .04)], s.wood(), y=y, x=x, c=z, axis='y', n=8)
    def house(s, z, y, x, k):  # 불 켜진 산장. 가운데 아래가 (z, y)
        B = lambda a, b, c, d, e, f, m, v=.006: box(z + a * k, z + b * k, y + c * k, y + d * k, x + e * k, x + f * k, m, v)
        B(-.42, .42, 0, .3, -.3, .1, s.wood()); B(-.36, .36, .3, .52, -.3, .08, s.wood()); B(-.46, .46, .27, .31, -.3, .2, s.wood()); [B(q, q + .02, .31, .39, .15, .18, s.wood(), .002) for q in np.arange(-.44, .44, .08)]; B(-.46, .46, .38, .41, .15, .19, s.wood(), .002)
        [B(q, q + .13, .08, .22, -.1, .112, s.lit(), .001) for q in (-.34, -.14, .06, .24)]; [B(q, q + .12, .34, .48, -.1, .092, s.lit(), .001) for q in (-.26, -.06, .14)]
        prism([(z - .6 * k, y + .46 * k), (z, y + .82 * k), (z + .6 * k, y + .46 * k), (z + .6 * k, y + .54 * k), (z, y + .93 * k), (z - .6 * k, y + .54 * k)], x + .24 * k, s.snow(), .012, x - .3 * k); prism([(z - .56 * k, y + .45 * k), (z, y + .79 * k), (z + .56 * k, y + .45 * k), (z + .5 * k, y + .45 * k), (z, y + .72 * k), (z - .5 * k, y + .45 * k)], x + .2 * k, s.wood(), .004, x - .3 * k); prism([(z - .4 * k, y + .5 * k), (z + .4 * k, y + .5 * k), (z, y + .74 * k)], x + .09 * k, s.wood(), .004, x - .3 * k); B(.2, .32, .62, .98, -.1, .02, s.wood())
    def scene(s, W, t, cable=True, home=True, seed=3):  # 유리창 W 안의 겨울 산골. t: 창틀의 바깥 두께
        a, c, b, d = pol(W).bounds; w, h = b - a, d - c; k = t / .42; r = random.Random(seed); inn = pol(W).buffer(.03)
        slab(inn, .05, mat('sky', '#4a5a9a', .9, 0, dirt=0, img=dusk(a, b, c, d), glow=.42), 0)
        n = max(3, int(w / .3)); ridge = lambda f, A, j: [(a - .1, c)] + [(a - .1 + (w + .2) * (i + r.uniform(-.25, .25)) / (n * f), c + h * A(i / (n * f)) * (r.uniform(.86, 1.08) if i % 2 else r.uniform(.5, .68))) for i in range(int(n * f) + 1)] + [(b + .1, c)]
        facet(pol(ridge(1.3, lambda u: .5 + .3 * abs(math.cos(u * 4.4)), 0)).intersection(inn), .10 * k, mat('far', '#8f9ad0', .8, 0, dirt=.2, mix=tones('#6f7cb8', '#a49fce', '#dfc3d8', '#ffdcd2', k=.4), glow=.34), seed, .2, .04, .7, 0)
        facet(pol(ridge(1, lambda u: .72 * max(.34, 1 - abs(u - .24) * 2.4) + .1 * abs(math.sin(u * 7)), 1)).intersection(inn), .19 * k, s.peak(), seed + 1, .15, .04, .55, 0)
        P = [(a - .05, c - .05)] + spl([(a - .05 + (w + .1) * i / 8, c + h * (.13 + .09 * math.sin(i * 1.9 + seed) + (.05 if i > 5 and home else 0))) for i in range(9)], 4, False) + [(b + .05, c - .05)]; [rough(prism(q, .27 * k, s.snow(), .05, .03), .2, .04) for q in rings(pol(P).intersection(inn))]
        for i in range(max(4, int(w * 4.4))):
            u = (i + r.uniform(.1, .9)) / max(4, int(w * 4.4)); 
            if .36 < u < .56 or (home and .74 < u < .95): continue
            H = h * r.uniform(.28, .52); z = a + w * u; y = c + h * r.uniform(.05, .14)
            if inn.buffer(-.05).contains(Polygon([(z - .05, y), (z + .05, y), (z, y + H)])): s.tree(z, y, (.17 + .1 * r.random()) * k, H)
        if home: s.house(a + w * .84, c + h * .2, .2 * k, h * .5)
        if cable: tube([(a - .02, d - h * .2, .26 * k), (a + w * .5, d - h * .3, .27 * k), (b + .02, d - h * .16, .26 * k)], .014, s.rope(), 7, 14); tube([(a - .02, d - h * .1, .16 * k), (a + w * .5, d - h * .18, .17 * k), (b + .02, d - h * .06, .16 * k)], .01, s.rope(), 7, 14)
    def rimmed(s, W, x, w=.07): ringslab(pol(W).buffer(w, join_style=1), W, x, s.brass(), .025, .02); ringslab(pol(W).buffer(.012), pol(W).buffer(-.028), x - .03, s.steel(), .008, .02)
    def shell(s, p, t, k):
        P = pol(p); a, b, c, d = P.bounds
        if k in ('grip', 'pframe'):
            y = -.62 if k == 'pframe' else -.6; slab(P.intersection(sbox(-9, y, 9, 9)), t + .01, s.teal(), .05); G = pol(rnd(rings(P.intersection(sbox(-9, -9, 9, y + .03)))[0], .1)); slab(G, t, s.cream(), .1)
            R = Polygon(spl([(-.2, -1.0), (.1, -.92), (.24, -1.3), (.5, -1.85), (.44, -2.08), (.2, -2.08), (.02, -1.6)], 6)); ringslab(R.buffer(.035), R, t + .03, s.brass(), .012); slab(R, t + .014, s.teal(), .02); slab(hband(G, b - .1, b + .14, -.03, .025), t + .025, s.brass(), .035); [pin(z, q, .012, t - .02, t + .012, s.cream(), .004, n=8) for q in np.arange(-1.9, -.9, .09) for z in (-.24 + (-.9 - q) * .1, -.17 + (-.9 - q) * .12) if k == 'pframe' or q < -1.0]; s.bolts([(.56, -2.12)] if k == 'grip' else [(.6, -2.0)], t)
            if k == 'pframe' and a < -3: tube([(-3.5, -.12, t), (-1.9, -.12, t), (.3, -.12, t)], .018, s.brass()); s.bolts([(-3.3, -.32), (-.4, -.35)], t + .01); slab(sbox(-3.0, -.42, -2.1, -.24), t + .02, s.cream(), .012)
        elif k == 'mag':
            q = 200; I = np.zeros((int(2.7 * q), int(2 * q), 3), np.uint8); I[:] = (205, 232, 243); at = lambda L: np.array([[(z + 3.3) * q, (-.7 - y) * q] for z, y in L], np.int32); T = (96, 86, 20)
            base = lambda z: -2.62 - (z + 2.4) * .17; M = [(-3.3, -3.4), (-3.3, base(-3.0) + .02), (-2.75, base(-2.75) + .3), (-2.6, base(-2.6) + .16), (-2.32, base(-2.3) + .62), (-2.08, base(-2.1) + .26), (-1.96, base(-1.96) + .42), (-1.6, base(-1.6) + .1), (-1.2, base(-1.2)), (-1.2, -3.6)]; cv2.fillPoly(I, [at(M)], T, cv2.LINE_AA)
            for L in ([(-2.32, .62), (-2.42, .4), (-2.36, .3), (-2.46, .16), (-2.28, .3), (-2.24, .2), (-2.14, .32), (-2.2, .42)], [(-2.75, .3), (-2.82, .16), (-2.74, .1), (-2.68, .2)], [(-1.96, .42), (-2.02, .24), (-1.93, .16), (-1.84, .28)]): cv2.fillPoly(I, [at([(z, base(z) + h) for z, h in L])], (226, 238, 244), cv2.LINE_AA)
            m = mat('magp', '#f3e8cd', .38, .02, wear='#a88a58', wk=.7, dirt=.6, dc='#4a3417', img=(I, -3.3, -.7, 2.0), coat=.4); slab(p, t, m, .07); [slab(Polygon([(z, -1.35), (z + .035, -1.35), (z - .03, -2.0), (z - .2, -2.55), (z - .4, -3.0), (z - .44, -3.0), (z - .24, -2.5), (z - .07, -1.95)]), t + .02, s.brass(), .008) for z in (-2.42, -1.84)]
            slab(Polygon([(-3.12, -2.92), (-1.84, -3.16), (-1.94, -3.4), (-3.2, -3.14)]).buffer(.03), t + .06, s.brass(), .05); s.bolts([(-2.95, -3.08), (-2.1, -3.24)], t + .06)
        elif k == 'well': slab(p, t, s.teal(), .05); slab(hband(p, -1.36, -1.2), t + .05, s.brass(), .03); frame(P.intersection(sbox(-9, -1.2, 9, 9)), .05, t + .02, s.brass(), .012, 0); s.bolts([(-2.62, -.7), (-1.55, -.7)], t + .01)
        elif k == 'slide': s.tram(P, t, (a + .32, c - 1.25, b + .12, d - .13), 5)
        elif k == 'mbar': s.tram(P, t, (a + .55, c - .5, b + .17, d - .16), 7)
        elif k == 'pump': slab(rnd(p, .14), t, s.cream(), .14); [slab(band(P, z, z + .12), t + .02, s.brass(), .05) for z in (a, c - .12)]; R = sbox(-.68, -.6, .68, -.06); ringslab(R.buffer(.04), R, t + .03, s.brass(), .012); slab(R, t + .012, s.teal(), .02); [box(z, z + .07, -.54, -.12, t, t + .035, s.cream(), .015) for z in np.arange(-.58, .55, .16)]; s.drip(-.8, .8, -.76, .2, 6, .14)
        elif k == 'hilt': G = pol(rnd(p, .07)); slab(G, t, s.cream(), .1); R = Polygon(rnd([(-.7, -.12), (.7, -.13), (.82, .0), (.7, .2), (-.7, .18)], .07)); ringslab(R.buffer(.03), R, t + .03, s.brass(), .01); slab(R, t + .015, s.teal(), .02); slab(band(p, .94, 1.3), t + .03, s.brass(), .04); s.bolts([(1.08, .02)], t + .03)
        else: slab(p, t, s.teal(), .06)
    def tram(s, P, t, w, seed):  # 권총의 윗몸: 옆에 작은 유리창
        a, c, b, d = P.bounds; z0, z1, y0, y1 = w; W = Polygon(rnd([(z0, y0), (z1, y0), (z1, y1), (z0, y1)], .2)); slab(P.difference(W), t, s.teal(), .05); slab(P.buffer(-.05), .04, s.dark(), 0); s.scene(W, t, True, False, seed); s.rimmed(W, t + .03, .045)
        if a > -4: slab(sbox(z1 + .16, c + .04, b - .04, d - .12), t + .015, s.cream(), .02); [box(b - .12 - i * .13, b - .06 - i * .13, c + .1, d - .16, t, t + .04, s.brass(), .012) for i in range(5)]; slab(band(P, a - .02, a + .1), t + .03, s.brass(), .03); s.drift(a + .2, b - .4, d - .01, t * .8, .07, seed); s.bolts([(z1 + .3, c + .14)] if a > -4 else [(a + .3, (c + d) / 2)], t + .02, .035)
    def core(s):
        B = Polygon([(-1.42, .9), (-.2, .9), (.16, .78), (.56, .56), (.62, -.12), (.42, -.42), (-.1, -.6), (-1.42, -.62)]); w = [Polygon(rnd([(z, .46), (z + .22, .46), (z + .22, .74), (z, .74)], .03)) for z in (-1.28, -.99, -.7, -.41)]
        slab(B, .3, s.dark(), .02); slab(B.difference(w[0].buffer(.01).union(w[1].buffer(.01)).union(w[2].buffer(.01)).union(w[3].buffer(.01))), .37, s.teal(), .05); [(ringslab(q.buffer(.035), q, .4, s.brass(), .012), slab(q, .34, s.lit(), .002), box(q.bounds[0] + .1, q.bounds[0] + .12, .46, .74, .3, .36, s.brass(), .002), box(q.bounds[0], q.bounds[2], .59, .61, .3, .36, s.brass(), .002)) for q in w]
        C = Polygon(rnd([(-1.42, .06), (.5, .06), (.5, .34), (-.1, .38), (-1.42, .38)], .04)); slab(C, .4, s.cream(), .04); tube([(-1.42, .4, .38), (.5, .38, .38)], .022, s.brass(), 8, 1); tube([(-1.42, .04, .38), (.52, .04, .38)], .022, s.brass(), 8, 1); slab(rnd([(-.98, -.2), (-.6, -.2), (-.6, -.08), (-.98, -.08)], .03), .4, s.steel(), .015); s.bolts([(-1.2, -.18), (-.2, -.18), (.34, .2), (.3, -.14), (-1.24, -.48), (.02, -.44)], .37)
        prism(rnd([(-.32, .9), (.2, .76), (.62, .5), (.62, .36), (.4, .5), (.1, .66), (-.32, .78)], .03), .2, s.teal(), .03); s.shell(GRIP, .27, 'grip'); guard(s.brass()); trigger(s.brass()); rail(-1.4, -.2, .9, s.steel(), .16, .09); s.drift(-1.36, -.7, .97, .26, .1, 2); s.drift(-.3, .42, .86, .24, .09, 4, -.22)
        loop(.5, -.42, .07, .025, .38, s.brass()); tube([(.5, -.44, .36), (.4, -.56, .38), (.42, -.74, .38), (.5, -.8, .38), (.58, -.74, .38), (.6, -.56, .38), (.5, -.44, .36)], .03, s.brass()); [rod(.5, .7, r, m, y=.26) for r, m in ((.28, s.steel()),)]
    def fore(s, L):  # 3 뒤로 1.6까지: 유리창이 총몸 앞쪽까지 이어진다
        e = .8 if L else .16; F = Polygon([(-L, .5), (-L + .2, .64), (-L + .62, .68), (-L + 1.05, .88), (1.6, .9), (1.6, -.6), (-L + 1.0, -.62), (-L + .72, -.52), (-L, -.42)]) if L else Polygon([(0, .84), (1.6, .9), (1.6, -.6), (0, -.58)])
        W = Polygon(rnd([(-L + e, -.45), (1.12, -.45), (1.47, -.12), (1.47, .7), (-L + e + .1, .7), (-L + e, .5)], [.42, .2, .2, .3, .36, .3], 9)); slab(F.difference(W), .4, s.teal(), .06); s.scene(W, .43); s.rimmed(W, .46, .08)
        slab(Polygon([(-L + e + .1, .79), (1.6, .82), (1.6, .9), (-L + e + .3, .88)]), .36, s.cream(), .03); s.drift(-L + e + .2, 1.5, .9, .34, .13, 1); s.drift(-L + e - .06, -L + e + .5, .74, .3, .1, 6, .16); s.drip(-L + e + .3, 1.3, -.58, .32, int(5 + 3 * L), .2, 2); s.bolts([(1.5, -.44)], .41); tube([(-L + e + .3, -.58, .4), (.9, -.58, .4)], .03, s.brass(), 8, 1)
        if L:
            q = Polygon(rnd([(-L + .1, -.3), (-L + .6, -.3), (-L + .6, .5), (-L + .1, .44)], .05)); ringslab(q.buffer(.05), q, .42, s.brass(), .02); slab(q.buffer(-.1), .42, s.teal(), .03); s.bolts([(-L + .19, .36), (-L + .5, .4), (-L + .5, -.2), (-L + .19, -.2)], .4, .03); s.drift(-L, -L + .62, .62, .3, .1, 3); s.drip(-L + .05, -L + .7, -.42, .25, 5, .26, 5); s.drift(-L + .02, -L + .66, -.5, .25, .05, 9); rod(-L - .06, -L + .1, .3, s.brass())
    def fs(s): tube([(-.22, .6, .12), (-.2, .92, .12), (-.1, 1.0, .1)], .04, s.brass(), 8, 3); tube([(.12, .62, .12), (.04, .94, .12), (-.1, 1.0, .1)], .04, s.brass(), 8, 3); prism([(-.14, .98), (-.04, .98), (-.06, 1.33), (-.12, 1.33)], .035, s.brass(), .01); prism(rnd([(-.32, .5), (.2, .5), (.14, .68), (-.26, .68)], .04), .2, s.teal(), .03); rod(-.46, .1, .13, s.steel(), y=.5); s.drift(-.2, .08, 1.03, .13, .05, 2); s.drift(-.3, .16, .69, .2, .06, 3)
    def stock(s, k=1.):
        Z = lambda z: .62 + (z - .62) * k; T = lambda p: [(Z(z), y) for z, y in p]; rod(.5, Z(1.1), .25, s.steel(), y=.26); [ring(z, .1, .3, .07, s.steel(), y=.26) for z in (.68, .8)]; ring(Z(1.0), .1, .37, .2, s.cream(), y=.26); ring(Z(.96), .1, .4, .05, s.brass(), y=.26); ring(Z(1.24), .1, .4, .05, s.brass(), y=.26)
        up = T([(1.1, .5), (1.5, .52), (1.86, .8), (2.8, .84), (2.8, .62), (1.98, .6), (1.62, .3), (1.1, .34)]); lo = T([(1.1, .06), (1.36, .02), (1.62, -.3), (2.3, -.44), (2.8, -.86), (2.8, -1.08), (2.2, -.68), (1.54, -.52), (1.24, -.2), (1.1, -.12)]); slab(rnd(up, .05), .24, s.teal(), .05); slab(rnd(lo, .05), .25, s.cream(), .06); tube([(z, y + .0, .22) for z, y in T([(1.12, .08), (1.4, .03), (1.64, -.28), (2.3, -.42), (2.78, -.82)])], .03, s.brass())
        slab(T([(2.56, .66), (2.8, .66), (2.8, -.86), (2.5, -.56)]), .22, s.teal(), .04); slab(T([(1.12, .4), (1.55, .4), (1.95, .7), (2.7, .7), (2.7, -.8), (2.28, -.5), (1.6, -.4), (1.3, .0), (1.12, .0)]), .05, s.dark(), .01)
        slab(rnd(T([(2.76, .92), (3.0, .94), (3.06, .7), (3.0, .0), (3.06, -1.0), (2.96, -1.16), (2.76, -1.12)]), .07), .28, s.cream(), .08); slab(T([(2.72, .9), (2.8, .9), (2.8, -1.1), (2.72, -1.06)]), .29, s.brass(), .02); s.drift(Z(2.62), Z(3.04), .95, .26, .14, 3); s.drift(Z(1.8), Z(2.66), .84, .22, .1, 5); s.drip(Z(1.5), Z(2.7), -.62, .15, 7, .2, 4)
        tube([(Z(1.2), .36, .2), (Z(2.2), .24, .26)], .028, s.steel(), 8, 1); tube([(Z(1.2), .16, .2), (Z(1.6), -.06, .24)], .022, s.steel(), 8, 1); tube([(Z(1.66), -.16, .24), (Z(2.2), -.24, .24)], .022, s.steel(), 8, 1); s.bolts([(Z(2.66), -.7), (Z(2.88), -.95)], .27)
    def stocks(s): s.stock(.62)
    def bull(s): gear(0, 0, .17, .27, .47, 40, s.brass(), s.steel(), 6, tooth=.05); loop(0, 0, .4, .025, .28, s.brass()); pin(0, 0, .1, .2, .33, s.steel()); pin(0, 0, .045, .3, .36, s.brass()); tube([(-.02, .02, .33), (.0, .1, .33), (.05, .17, .33)], .01, s.steel()); [slab([(math.cos(a) * .12, math.sin(a) * .12), (math.cos(a + .1) * .32, math.sin(a + .1) * .32), (math.cos(a - .1) * .32, math.sin(a - .1) * .32)], .276, s.brass(), .012, .2) for a in np.arange(6) * TAU / 6 + .0]
    def pul(s): gear(0, 0, .16, .26, .17, 18, s.brass(), s.steel(), 0, tooth=.08); loop(0, 0, .11, .018, .27, s.brass()); pin(0, 0, .05, .2, .31, s.steel())
    def pad(s, a, b, y0, y1): box(a, b, y0, y1, -.27, .27, s.cream(), .05)
    def muz(s): brake(s.steel(), s.dark(), 1.0, .26); ring(-.02, .1, .275, .07, s.brass()); [ring(z, .1, r, l, m) for z, r, l, m in ((.98, .2, .12, s.steel()), (1.08, .35, .16, s.cream()), (1.06, .37, .04, s.brass()), (1.24, .37, .04, s.brass()))]; s.drift(.04, .8, .13 + .25, .13, .07, 2); s.drift(1.06, 1.28, .47, .16, .06, 3)
    def ears(s):  # 불 켜진 전망대 등롱
        prism(rnd([(-.24, .95), (.24, .95), (.2, 1.12), (-.2, 1.12)], .03), .085, s.brass(), .02); box(-.15, .15, 1.12, 1.46, -.05, .05, s.lit(), .004); [box(z, z + .035, 1.1, 1.48, -.07, .07, s.brass(), .008) for z in (-.17, -.018, .135)]; box(-.17, .17, 1.27, 1.3, -.065, .065, s.brass(), .006); prism(rnd([(-.22, 1.46), (.22, 1.46), (.16, 1.56), (-.16, 1.56)], .02), .09, s.brass(), .02); s.drift(-.2, .2, 1.57, .085, .09, 2)
    def drum(s): slab(MAG[:3] + [(-1.6, -1.7), (-2.7, -1.7)], .25, s.teal()); pin(-2.1, -2.1, .98, -.58, .58, s.cream(), .08, n=56); loop(-2.1, -2.1, .93, .07, .6, s.brass()); W = Polygon(disc(-2.1, -2.1, .7, 40)); pin(-2.1, -2.1, .72, .4, .6, s.teal(), .01, n=48); loop(-2.1, -2.1, .72, .035, .61, s.brass()); gear(-2.1, -2.1, .55, .67, .56, 36, s.brass(), s.steel(), 6, tooth=.05); s.drift(-2.8, -1.4, -1.2, .5, .12, 4); [screw(-2.1 + math.cos(a) * .82, -2.1 + math.sin(a) * .82, .6, .05, s.brass(), a) for a in np.linspace(0, TAU, 9)[:-1]]
    def scope(s): scope(s.teal(), s.brass(), s.glass()); ring(-2.5, .3, .39, .5, s.cream(), 1.52); ring(-1.66, .3, .39, .4, s.cream(), 1.52); s.drift(-3.84, -3.0, 2.05, .3, .1, 1, -.1); s.drift(-.72, -.08, 1.97, .26, .09, 2); s.drift(-2.9, -2.2, 1.88, .2, .07, 3)
    def mframe(s):
        super().mframe(); slab(rnd([(-1.86, -.52), (-.3, -.52), (.2, -.3), (.2, -.1), (-1.86, -.1)], .05), .285, s.cream(), .03); w = Polygon(rnd([(-.5, .16), (.0, .16), (.0, .46), (-.5, .46)], .04)); ringslab(w.buffer(.035), w, .31, s.brass(), .012); slab(w, .295, s.lit(), .002); box(-.265, -.235, .16, .46, .2, .305, s.brass(), .002); box(-.5, 0, .3, .33, .2, .305, s.brass(), .002); s.bolts([(-1.7, .4), (.12, -.2)], .28); s.drift(-1.7, -.1, .62, .24, .08, 4)
    def cyl(s):  # 곤돌라: 둘레에 불 켜진 창
        rod(-1.86, -.84, .52, s.red(), y=-.05, b=.1)
        for i in range(8): a = i * TAU / 8 + .2; c, d = math.cos(a), math.sin(a); o = box(-1.6, -1.12, -.13, .13, .4, .535, s.lit(), .004); warp(o, lambda z, y, x: (z, -.05 + y * c - x * d, y * d + x * c)); [warp(box(z, z + .03, -.15, .15, .4, .55, s.brass(), .004), lambda z, y, x: (z, -.05 + y * c - x * d, y * d + x * c)) for z in (-1.62, -1.375, -1.13)]
        ring(-1.0, .4, .56, .1, s.brass(), y=-.05); ring(-1.84, .4, .56, .08, s.brass(), y=-.05); [rod(-.9, -.8, .1, s.brass(), y=-.05 + math.cos(a) * .34, x=math.sin(a) * .34) for a in np.arange(6) * TAU / 6]
    def blade(s):
        P = Polygon(rnd([(-1.0, .32), (-1.8, .44), (-4.3, .46), (-5.35, .0), (-4.6, -.24), (-3.0, -.36), (-1.0, -.3)], [.02, .1, .2, .01, .2, .3, .02])); W = Polygon(rnd([(-3.9, -.02), (-1.3, -.08), (-1.3, .3), (-3.9, .32)], .15)); slab(P.difference(W), .1, s.steel(), .07); s.scene(W, .16, False, True, 9); s.rimmed(W, .17, .045); e = P.difference(pol([(z, y + .12) for z, y in P.exterior.coords])).intersection(sbox(-9, -9, 9, .06)); slab(e, .06, s.ice(), .03); s.drift(-4.2, -1.2, .45, .1, .07, 3); s.drip(-1.1, -.92, -.56, .16, 3, .12)
    def cab(s):  # 빨간 케이블카. 0이 줄에 걸린 바퀴
        for e in (-1, 1): pin(e * .07, .015, .035, .22, .3, s.steel(), .008, n=16); tube([(e * .06, .0, .28), (e * .03, -.1, .28), (e * .06, -.19, .28)], .012, s.steel(), 7, 3)
        box(-.09, .09, -.01, .03, .23, .29, s.dark(), .008); box(-.17, .17, -.24, -.19, .16, .37, s.red(), .02); box(-.19, .19, -.2, -.17, .15, .38, s.dark(), .012); box(-.16, .16, -.4, -.23, .17, .35, s.lit(), .004); [box(z, z + .02, -.41, -.22, .16, .36, s.red(), .004) for z in (-.17, -.06, .045, .15)]; prism(rnd([(-.18, -.39), (.18, -.39), (.17, -.56), (.13, -.59), (-.13, -.59), (-.17, -.56)], .03), .37, s.red(), .02, .16); box(-.185, .185, -.41, -.385, .15, .375, s.brass(), .006); box(-.13, .13, -.5, -.47, .3, .375, s.brass(), .002)
        s.drift(-.18, .18, -.165, .33, .05, 1)
    def extra(s): return dict(foreT=lambda: s.fore(0), bull=s.bull, pul=s.pul, cab=s.cab)
PARTS = Snow().parts()
