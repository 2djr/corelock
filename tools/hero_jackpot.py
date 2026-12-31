"""잭팟 리프: 짙은 보라 옻칠에 금빛 아르데코 테. 긴 유리창 안이 산호초 핀볼판이다: 쇠구슬, 튕기개 둘, 불 켜진 해파리 범퍼 셋, 산호, 철사 레일. 총구는 당겼다 놓는 산호색 손잡이 (컨셉아트 docs/skins/pit3/concept.png의 셋째)"""
import cv2
from hero_base import *
ringslab = rim
EXPO = 1.12
BUDGET = dict(BUDGET, core=800, foreL=2100, foreS=1700, foreT=1000, stock=900, stocks=760, pslide=1100, mframe=1200, knife=800, muz=240, plug=130, flipA=80, flipB=80, orb=70, drum=440, mag=380)
def table(z0, z1, y0, y1, seed=5):  # 창 안쪽: 어두운 바닷속 등불과 물빛 놀이판
    q = 286; h, w = int((y1 - y0) * q), int((z1 - z0) * q); r = np.random.RandomState(seed); yy, xx = np.mgrid[:h, :w].astype(np.float32); t = yy / h; a = np.dstack([40 + 40 * t, 18 + 26 * t, 34 + 10 * t]).astype(np.float32)
    for _ in range(int(w / 16)): x, y, s = r.randint(w), r.randint(int(h * .62)), r.uniform(4, 15); a += np.exp(-((xx - x) ** 2 + (yy - y) ** 2) / (2 * s * s))[..., None] * np.array([[70, 90, 30], [40, 110, 235], [120, 50, 110]][r.randint(3)]) * r.uniform(.4, 1.)
    fl = t > .52; u = np.clip((t - .52) / .48, 0, 1); wv = np.sin(xx * .05 / (.3 + u) + 4 * np.sin(yy * .11)) * np.sin(yy * .35 / (.3 + u) + 2 * np.sin(xx * .021)); teal = np.dstack([112 + 40 * wv, 124 + 44 * wv, 34 + 22 * wv]) * (.45 + .6 * u)[..., None]; gold = np.abs(((xx - w * .5) / (w * .46)) ** 2 + ((t - 1.02) / .42) ** 2 - np.round(4 * (((xx - w * .5) / (w * .46)) ** 2 + ((t - 1.02) / .42) ** 2)) / 4) < .012
    a = np.where(fl[..., None], teal, a); a[fl & gold] = (70, 160, 214); return np.clip(a, 0, 255).astype(np.uint8), z0, y1, z1 - z0
class Reef(Theme):
    purple = lambda s: mat('purple', '#4a1272', .2, .15, '#38085c', 4, wear='#a678c8', wk=.45, dirt=.55, dc='#12031f', coat=1)
    gold = lambda s: mat('gold', '#e6bd74', .24, 1, '#c79a50', 4, wear='#ffe6a8', wm=1, dirt=.75, dc='#2a1504')
    steel = lambda s: mat('steel', '#b9bcc4', .16, 1, '#8d9099', 5, wear='#ffffff', wm=1, dirt=.7)
    dark = lambda s: mat('dark', '#120a18', .6, .2, dirt=.3)
    coral = lambda s: mat('coral', '#ef5a4a', .4, 0, '#ff8a6a', 7, dirt=.6, dc='#5a0f1a', coat=.4, glow=.16)
    knob = lambda s: mat('knob', '#f0685c', .16, 0, '#e24c48', 3, dirt=.4, dc='#6a1a20', coat=1)
    mint = lambda s: mat('mint', '#5fe6c0', .2, 0, '#35c9a8', 5, dirt=.35, dc='#0a4a44', coat=1, glow=.45, gc='#4fe8c0')
    enamel = lambda s: mat('enamel', '#58c4ac', .25, .1, '#3aa891', 5, dirt=.5, dc='#0a3a34', coat=1)
    amber = lambda s: mat('amber', '#ffae4a', .4, 0, '#ff8a28', 6, dirt=0, glow=1., gc='#ffa23c')
    red = lambda s: mat('red', '#d2281e', .24, .05, dirt=.5, dc='#4a0808', coat=1)
    ivory = lambda s: mat('ivory', '#f6ecd6', .35, 0, '#e8d8ba', 5, dirt=.6, dc='#5a3a20', coat=.5)
    pearl = lambda s: mat('pearl', '#efe6f2', .16, .1, dirt=.4, dc='#6a4a80', coat=1, stretch=(1, 1, 2.4), mix=tones('#b8a6d8', '#f0dce8', '#cfeee8', '#fff6ea', k=.2, st=(2.2, 4.5, 3)))
    rock = lambda s: mat('rock', '#4a4658', .8, 0, '#2c2a3a', 8, dirt=.6, bump=.4)
    frame = lambda s: s.purple(); trim = gold
    def bolts(s, P, x, r=.045): [pin(z, y, r * 1.35, x - .05, x + .02, s.gold(), .015, n=18) for z, y in P]
    def rib(s, P, x, r=.028): tube([(z, y, x) for z, y in P], r, s.gold(), 8, 5)
    def edge(s, p, t, w=.045, grow=.012): ringslab(pol(p).buffer(grow, join_style=1), pol(p).buffer(-w, join_style=1), t + .03, s.gold(), .015, .02)
    def fan(s, z, y, r, x, m, n=7, a0=.25, a1=math.pi - .25, up=1, lean=0):  # 부채꼴 조가비
        for i in range(n):
            a = a0 + (a1 - a0) * (i + .5) / n; w = (a1 - a0) / n * .5; L = r * (.8 + .2 * math.sin((i + .5) / n * math.pi)); P = [(z, y)] + [(z + math.cos(a + lean + q * w) * L * (1 - .1 * abs(q)), y + up * math.sin(a + lean + q * w) * L * (1 - .1 * abs(q))) for q in (-1, -.5, 0, .5, 1)]; g = pol(P).buffer(0); slab(g.buffer(-.01), x, m, .02, x - .1); ringslab(g.buffer(.016), g.buffer(-.014), x + .025, s.gold(), .008, x - .06)
        pin(z, y, r * .14, x - .06, x + .05, s.gold())
    def bush(s, z, y, x, h, seed=1, lean=0):  # 산호
        r = random.Random(seed)
        def go(p, d, l, w, k):
            q = (p[0] + math.sin(d) * l, p[1] + math.cos(d) * l, p[2] + r.uniform(-.012, .012)); tube([p, ((p[0] + q[0]) / 2 + r.uniform(-.1, .1) * l, (p[1] + q[1]) / 2, p[2]), q], [w, w * .9, w * .8], s.coral(), 7, 2)
            if k: [go(q, d + e + r.uniform(-.2, .2), l * r.uniform(.66, .86), w * .78, k - 1) for e in ((-.5, .45) if k < 3 else (-.62, .0, .6))]
        go((z, y, x), lean, h * .3, h * .055, 3); ball(z, y, x, h * .09, s.coral(), (1.6, .8, 1), 12)
    def lamp(s, z, y, x, r=.035): pin(z, y, r * 1.35, x - .05, x, s.gold(), .008, n=16); ball(z, y, x, r, s.amber(), (1, 1, .8), 14)
    def bumper(s, z, y, x, k):  # 해파리 갓을 쓴 등불 범퍼. y가 바닥
        S = lambda p, m, n=24: spin([(a * k, b * k) for a, b in p], m, y=y, x=x, c=z, axis='y', n=n)
        S([(0, .26), (.05, .27), (.08, .22)], s.gold()); S([(.07, .17), (.17, .15), (.18, .19), (.21, .19)], s.steel()); S([(.2, .135), (.42, .135)], s.amber()); [tube([(z + math.cos(a) * .145 * k, y + .2 * k, x + math.sin(a) * .145 * k), (z + math.cos(a) * .145 * k, y + .43 * k, x + math.sin(a) * .145 * k)], .014 * k, s.dark(), 5, 1) for a in np.linspace(0, math.pi, 6)]
        S([(.42, .18), (.45, .36), (.47, .4), (.52, .37), (.6, .26), (.66, .12), (.68, .002)], s.mint(), 28); [tube([(z + math.cos(a) * .39 * k, y + .485 * k, x + math.sin(a) * .39 * k), (z + math.cos(a) * .27 * k, y + .61 * k, x + math.sin(a) * .27 * k), (z, y + .69 * k, x)], .012 * k, s.enamel(), 5, 3) for a in np.linspace(0, math.pi, 9)]; S([(.43, .4), (.46, .42), (.485, .4)], s.gold(), 28); S([(.67, .05), (.72, .04), (.74, .002)], s.gold(), 12)
    def scene(s, W, t, big=True, seed=5):
        P = pol(W); a, c, b, d = P.bounds; w, h = b - a, d - c; k = t / .43; inn = P.buffer(.03); X = lambda u: a + w * u; Y = lambda v: c + h * v; r = random.Random(seed)
        slab(inn, .05, mat('table', '#204a50', .4, 0, dirt=0, img=table(a, b, c, d, seed), glow=.34, coat=.6), 0)
        fl = P.intersection(sbox(a - 1, c - 1, b + 1, Y(.17))); [slab(g, .13 * k, mat('table', '#204a50', .4), .03, .03) for g in rings(fl)]
        rk = lambda z, y, q: rough(ball(z, y, .16 * k, q, s.rock(), (1.3, .8, .8), 12), .1, .05)
        if big:
            [rk(X(u), Y(v), q) for u, v, q in ((.05, .12, .1), (.1, .08, .11), (.15, .07, .07), (.9, .1, .07))]; s.bush(X(.075), Y(.14), .22 * k, h * .72, seed, -.05); s.bush(X(.34), Y(.36), .12 * k, h * .42, seed + 3, .1); w > 3 and s.bush(X(.66), Y(.4), .12 * k, h * .4, seed + 5, 0); s.bush(X(.955), Y(.1), .2 * k, h * .3, seed + 8, -.2)
            U = (.47, .62, .79) if w > 3 else (.4, .72) if w > 2 else (.6,); 
            for i, u in enumerate(U): s.bumper(X(u), Y((.3, .37, .27)[i]), (.17, .13, .17)[i] * k, h * (.62, .66, .58)[i] * .9)
            for j in range(3): o = j * .045; tube([(X(.33), Y(.3 + o), .3 * k), (X(.2), Y(.36 + o), .3 * k), (X(.13), Y(.5 + o), .28 * k), (X(.17), Y(.68 + o), .22 * k), (X(.32), Y(.82 + o * .7), .16 * k), (X(.5), Y(.84 + o * .6), .12 * k)], .013, s.steel(), 7, 7)
            for j in range(2 if w > 2 else 0): o = j * .05; tube([(X(.88), Y(.22 + o), .28 * k), (X(.955), Y(.36 + o), .28 * k), (X(.93), Y(.52 + o), .24 * k), (X(.87), Y(.62 + o), .2 * k), (X(.875), Y(.8 + o), .18 * k), (X(.93), Y(.88 + o * .5), .16 * k)], .013, s.steel(), 7, 7)
            [s.lamp(X(u), Y(v), .16 * k) for u, v in ((.3, .1), (.255, .13), (.52, .92), (.56, .93), (.6, .92), (.24, .74), (.4, .72), (.985, .62))]; [ball(X(u), Y(v), .2 * k, q, s.pearl(), n=16) for u, v, q in ((.835, .2, .055), (.86, .3, .05), (.815, .09, .04))]
        else:
            s.bush(X(.06), Y(.1), .2 * k, h * .8, seed); s.bush(X(.95), Y(.1), .2 * k, h * .7, seed + 4); [s.bumper(X(u), Y(.24), .15 * k, h * .68) for u in (.3, .52, .74)]; tube([(X(.14), Y(.2), .24 * k), (X(.2), Y(.75), .2 * k), (X(.5), Y(.9), .12 * k), (X(.82), Y(.75), .2 * k), (X(.88), Y(.2), .24 * k)], .012, s.steel(), 7, 7); [s.lamp(X(u), Y(.12), .15 * k, .028) for u in (.4, .62)]
    def rimmed(s, W, x, w=.06): ringslab(pol(W).buffer(w, join_style=1), W, x, s.gold(), .025, .02); ringslab(pol(W).buffer(w + .07, join_style=1), pol(W).buffer(w + .035, join_style=1), x - .02, s.gold(), .012, .02); ringslab(pol(W).buffer(.012), pol(W).buffer(-.022), x - .03, s.steel(), .008, .02)
    def shell(s, p, t, k):
        P = pol(p); a, b, c, d = P.bounds
        if k in ('grip', 'pframe'):
            G = pol(rnd(rings(P)[0], .07)) if k == 'grip' else P; slab(G, t, s.purple(), .1 if k == 'grip' else .06); R = Polygon(spl([(-.16, -1.16), (.14, -1.06), (.32, -1.5), (.56, -2.02), (.3, -2.1), (.04, -2.08), (-.08, -1.6)], 6)); ringslab(R.buffer(.045), R, t + .035, s.gold(), .014); slab(R, t + .016, s.pearl(), .03); slab(hband(G, b - .1, b + .17, -.04, .03), t + .03, s.gold(), .04); s.rib([(-.42, -.86), (-.2, -.98), (.12, -.93), (.28, -.7)], t); s.bolts([(.62, b + .05)], t + .02, .03)
            if k == 'pframe' and a < -3: s.rib([(-3.5, -.4), (-2.0, -.42), (-.9, -.42), (-.7, -.52)], t); s.rib([(-3.5, -.18), (-1.4, -.18), (-.6, -.26), (.3, -.18)], t); [slab([(z, -.38), (z + .12, -.38), (z + .24, -.2), (z + .12, -.2)], t + .025, s.gold(), .01) for z in (-3.2, -2.95, -2.7)]
        elif k == 'mag':
            slab(p, t, s.purple(), .07); L = lambda z: [(z, -.95), (z, -1.4), (z - .06, -2.0), (z - .2, -2.5), (z - .38, -3.0)]; [s.rib(L(z), t, .024) for z in (-2.6, -2.3, -2.0, -1.7)]; B = Polygon([(-3.12, -2.92), (-1.84, -3.16), (-1.94, -3.4), (-3.2, -3.14)]); slab(B.buffer(.03), t + .06, s.gold(), .05)
            A = [(-2.42 + z, -3.02 + y) for z, y in disc(0, 0, .62, 20, .02, math.pi - .1)]; slab([(q[0], q[1]) for q in A], t + .012, s.purple(), .01); s.fan(-2.42, -3.02, .78, t + .05, s.enamel(), 7, .3, math.pi - .3, 1, .06); slab(B.buffer(.03), t + .08, s.gold(), .05)
        elif k == 'well':
            slab(p, t, s.purple(), .05); slab(hband(p, -1.36, -1.2), t + .05, s.gold(), .03); s.edge(P.intersection(sbox(-9, -1.2, 9, 9)), t); s.fan(-2.08, -1.0, .46, t + .09, s.gold(), 7, .2, math.pi - .2)
        elif k == 'slide': s.play(P, t, (a + .3, c - 1.1, b + .12, d - .13), 5)
        elif k == 'mbar': s.play(P, t, (a + .5, c - .4, b + .16, d - .16), 7)
        elif k == 'pump': slab(rnd(p, .14), t, s.purple(), .14); [slab(band(P, z, z + .12), t + .02, s.gold(), .05) for z in (a, c - .12)]; [slab([(z, -.62), (z + .09, -.62), (z + .24, -.06), (z + .15, -.06)], t + .04, s.gold(), .02) for z in np.arange(-.7, .5, .22)]
        elif k == 'hilt': G = pol(rnd(p, .07)); slab(G, t, s.purple(), .1); R = Polygon(rnd([(-.7, -.12), (.7, -.13), (.82, .0), (.7, .2), (-.7, .18)], .07)); ringslab(R.buffer(.035), R, t + .035, s.gold(), .012); slab(R, t + .015, s.pearl(), .03); slab(band(p, .94, 1.3), t + .03, s.gold(), .04); ball(1.08, .02, t, .1, s.knob(), (1, 1, .6))
        else: slab(p, t, s.purple(), .06)
    def play(s, P, t, w, seed):
        a, c, b, d = P.bounds; z0, z1, y0, y1 = w; W = Polygon(rnd([(z0, y0), (z1, y0), (z1, y1), (z0, y1)], .2)); slab(P.difference(W), t, s.purple(), .05); slab(P.buffer(-.05), .04, s.dark(), 0); s.scene(W, t, False, seed); s.rimmed(W, t + .03, .04); slab(band(P, a - .02, a + .1), t + .03, s.gold(), .03)
        if a > -4: [box(b - .14 - i * .13, b - .07 - i * .13, c + .1, d - .16, t, t + .035, s.gold(), .015) for i in range(5)]
        slab(sbox(a + .2, d - .02, b - .2, d + .05), .12, s.gold(), .02)
    def core(s):
        B = Polygon([(-.5, .92), (-.2, .96), (.14, .9), (.42, .66), (.64, .58), (.64, -.14), (.42, -.42), (-.1, -.6), (-1.42, -.62), (-1.42, -.42), (-.5, -.42)]); slab(B, .37, s.purple(), .07); [slab(Polygon(rnd([(z, .94), (z + .1, .94), (z + .1, -.4), (z, -.4)], .03)), .43, m, .03) for z, m in ((-.46, s.gold()), (-.32, s.steel()), (-.18, s.gold()))]
        A = lambda z, y, r, a0, a1: [(z + math.cos(q) * r, y + math.sin(q) * r) for q in np.linspace(a0, a1, 9)]
        for z, y, r, q0, q1 in ((.36, -.34, .5, .25, 2.7), (.36, -.34, .4, .25, 2.7), (-.22, -.62, .4, .5, 2.75)): s.rib(A(z, y, r, q0, q1), .375, .03)
        slab(Polygon(A(.36, -.34, .38, .2, 2.75) + [(.36, -.34)]).intersection(B), .4, s.purple(), .03); s.rib([(-.04, .9), (.2, .78), (.42, .6), (.62, .52)], .37); s.rib([(-1.4, -.6), (-.1, -.58), (.4, -.4)], .36, .035); s.bolts([(-1.2, -.5), (.02, .28), (.52, .4), (-.75, -.51)], .37)
        s.shell(GRIP, .27, 'grip'); guard(s.gold()); trigger(s.gold()); rod(.5, .72, .32, s.gold(), y=.26); box(-.5, .2, .92, 1.0, -.2, .2, s.gold(), .03); slab(rnd([(-.42, .96), (.22, .96), (.1, 1.06), (-.34, 1.06)], .03), .16, s.purple(), .02)
    def fore(s, L):
        e = .78 if L else .16; F = Polygon(spl([(-L, .44), (-L + .3, .62), (-L + .7, .72), (-L + 1.2, .82)], 4, False) + [(1.2, .94), (2.56, .94), (2.56, -.6), (-L + 1.1, -.62), (-L + .6, -.54), (-L, -.4)]) if L else Polygon([(0, .88), (2.56, .94), (2.56, -.6), (0, -.58)])
        W = Polygon(rnd([(-L + e, -.42), (2.1, -.42), (2.44, -.1), (2.44, .74), (-L + e + 1.2, .74), (-L + e, .56)] if L else [(e, -.42), (2.1, -.42), (2.44, -.1), (2.44, .74), (e, .74)], [.46, .3, .2, .4, .6, .34] if L else [.3, .3, .2, .4, .3], 9)); slab(F.difference(W), .4, s.purple(), .06); s.scene(W, .43); s.rimmed(W, .46, .05)
        slab(sbox(-L + e + 1.0, .9, 2.4, .99), .2, s.gold(), .02); [box(z, z + .07, .97, 1.03, -.17, .17, s.dark(), .01) for z in np.arange(-L + e + 1.2, 2.3, .17)]
        if L:
            slab(Polygon(rnd([(-L + 1.0, -.58), (-L + 2.1, -.58), (-L + 2.05, -.76), (-L + 1.25, -.76)], .04)), .28, s.purple(), .03); [slab([(z, -.6), (z + .09, -.6), (z + .19, -.75), (z + .1, -.75)], .32, s.gold(), .012) for z in np.arange(-L + 1.12, -L + 1.9, .2)]
            rod(-L - .06, -L + .16, .42, s.gold(), b=.04); rod(-L + .1, -L + .5, .39, s.purple(), b=.04); rod(-L + .46, -L + .6, .44, s.gold(), b=.04); s.rib([(-L + .72, .74), (-L + .56, .4), (-L + .54, .1), (-L + .58, -.3), (-L + .72, -.54)], .37, .03)
    def fs(s): tube([(-.24, .6, .1), (-.24, .92, .1), (.1, .96, .1), (.12, .62, .1)], .04, s.gold(), 8, 3); prism([(-.14, .9), (-.02, .9), (-.05, 1.33), (-.11, 1.33)], .035, s.gold(), .01); prism(rnd([(-.32, .46), (.2, .5), (.14, .66), (-.26, .64)], .04), .2, s.purple(), .03)
    def stock(s, k=1.):
        Z = lambda z: .62 + (z - .62) * k; T = lambda p: [(Z(z), y) for z, y in p]; rod(.5, Z(1.1), .3, s.gold(), y=.24)
        P = Polygon(T(spl([(.7, .58), (1.1, .56), (1.7, .66), (2.5, .8), (2.92, .86), (3.02, .6), (2.96, -.2), (2.98, -.9), (2.88, -1.14), (2.6, -1.06), (2.1, -.64), (1.5, -.36), (1.0, -.14), (.7, -.06)], 4))); H = Polygon(rnd(T([(1.16, .3), (1.5, .52), (2.68, .66), (2.68, -.72), (2.2, -.46), (1.4, -.12)]), [.1, .14, .1, .1, .2, .1])); slab(P.difference(H), .26, s.purple(), .07); slab(H.buffer(.03), .05, mat('table', '#1a2c40', .5, 0, dirt=0, img=table(Z(1.1), Z(2.75), -.8, .7, 8), glow=.2, coat=.6), 0); ringslab(H.buffer(.04), H, .29, s.gold(), .02, .02); s.rib(T([(.74, -.04), (1.04, .1), (1.14, .3), (1.4, .55), (1.9, .68)]), .26, .03); s.rib(T([(.8, .54), (.98, .34), (1.0, .1), (1.3, -.2), (2.1, -.55), (2.6, -.96)]), .25, .03)
        s.bush(Z(1.5), -.08, .16, .52, 4)
        for z, y0 in ((1.86, -.16), (2.18, -.28), (2.5, -.4)): z = Z(z); w = .115 * (1 if k > .9 else .74); spin([(y0, w), (.52, w)], s.mint(), x=.16, c=z, axis='y', n=22); [spin([(p, w * 1.0), (p, w * 1.3), (p + g, w * 1.3), (p + g, w * 1.0)], s.gold(), x=.16, c=z, axis='y', n=22) for p, g in ((y0 - .12, .1), (y0, .05), (.46, .05), (.53, .12))]; spin([(.65, w * 1.1), (.72, w * .9), (.75, .002)], s.pearl(), x=.16, c=z, axis='y', n=22)
        slab(P.intersection(sbox(Z(2.78), -9, 9, 9)).buffer(.02), .28, s.gold(), .06); slab(P.intersection(sbox(Z(2.84), -.5, 9, .5)).buffer(.022), .285, s.purple(), .05); s.bolts([(Z(2.86), .66), (Z(2.84), -.86)], .28, .035)
    def stocks(s): s.stock(.62)
    def pad(s, a, b, y0, y1): box(a, b, y0, y1, -.27, .27, s.gold(), .05)
    def muz(s):  # 뒤쪽 틀: 두 원판 사이의 용수철
        [ring(z, .08, r, l, m) for z, r, l, m in ((.5, .3, .1, s.gold()), (.47, .24, .04, s.steel()), (1.1, .32, .08, s.gold()), (1.18, .4, .14, s.gold()))]; rod(.5, 1.2, .13, s.dark()); [tube([(.56, .13 + math.cos(a) * .27, math.sin(a) * .27), (1.14, .13 + math.cos(a) * .27, math.sin(a) * .27)], .03, s.gold(), 7, 1) for a in (.5, 2.64)]; n = 6; tube([(.6 + .5 * i / (n * 8), .13 + math.cos(i * TAU / 8) * .185, math.sin(i * TAU / 8) * .185) for i in range(n * 8 + 1)], .032, s.steel(), 7, 2)
    def plug(s):  # 당기는 손잡이. 앞 끝이 0
        spin([(.05, .1), (.0, .17), (.0, .27), (.03, .34), (.09, .36), (.16, .32), (.24, .19), (.32, .13), (.4, .115)], s.knob(), y=0, n=40); rod(.02, .1, .1, s.dark(), y=0); spin([(.36, .13), (.39, .15), (.43, .13)], s.gold(), y=0, n=24); rod(.4, .8, .075, s.steel(), y=0)
    def ears(s): P = Polygon(spl([(-.3, .95), (.26, .95), (.2, 1.3), (.08, 1.64), (-.06, 1.64), (-.1, 1.36), (-.24, 1.16)], 4)); slab(P, .065, s.purple(), .025); ringslab(P.buffer(.012), P.buffer(-.045), .085, s.gold(), .012); pin(.02, 1.36, .055, 0, .09, s.mint())
    def drum(s):  # 큰 해파리 범퍼
        slab(MAG[:3] + [(-1.6, -1.7), (-2.7, -1.7)], .25, s.purple()); pin(-2.1, -2.1, .98, -.55, .55, s.purple(), .1, n=56); loop(-2.1, -2.1, .92, .07, .56, s.gold()); loop(-2.1, -2.1, .7, .045, .58, s.gold()); s.fan(-2.1, -2.1, .66, .64, s.enamel(), 14, 0, TAU); spin([(.5, .3), (.66, .3), (.72, .26), (.78, .14), (.8, .002)], s.mint(), y=-2.1, c=-2.1, axis='x', n=32); loop(-2.1, -2.1, .3, .03, .68, s.gold()); [s.lamp(-2.1 + math.cos(a) * .815, -2.1 + math.sin(a) * .815, .57, .04) for a in np.linspace(0, TAU, 13)[:-1]]
    def scope(s): scope(s.purple(), s.gold(), s.glass()); [ring(z, .3, .385, .05, s.gold(), 1.52) for z in (-2.5, -2.36, -1.6, -1.46)]
    def mframe(s): super().mframe(); s.rib([(-1.9, -.1), (-1.0, -.1), (-.5, .1), (-.2, .46), (.1, .56)], .275); s.rib([(-1.9, .5), (-.8, .5), (-.4, .52)], .275); s.fan(-.3, -.42, .4, .3, s.enamel(), 5, .4, math.pi - .4, 1, -.3); s.bolts([(-1.7, .22), (.2, .1)], .28)
    def cyl(s):
        rod(-1.86, -.84, .5, s.purple(), y=-.05, b=.1); 
        for i in range(6): a = i * TAU / 6 + .5; q = (-.05 + math.cos(a) * .47, math.sin(a) * .47); spin([(-1.66, .001), (-1.64, .09), (-1.14, .09), (-1.12, .001)], s.mint(), y=q[0], x=q[1], n=14); [spin([(z, .09), (z, .12), (z + .06, .12), (z + .06, .09)], s.gold(), y=q[0], x=q[1], n=14) for z in (-1.7, -1.14)]; rod(-.92, -.8, .1, s.gold(), y=-.05 + math.cos(a) * .34, x=math.sin(a) * .34)
        ring(-1.0, .4, .55, .1, s.gold(), y=-.05); ring(-1.84, .4, .55, .08, s.gold(), y=-.05)
    def blade(s):
        P = Polygon(rnd([(-1.0, .32), (-1.8, .42), (-3.9, .5), (-5.35, .1), (-4.7, -.2), (-3.0, -.36), (-1.0, -.3)], [.02, .1, .4, .01, .3, .3, .02])); W = Polygon(rnd([(-3.8, -.06), (-1.3, -.1), (-1.3, .28), (-3.8, .3)], .16)); slab(P.difference(W), .1, s.purple(), .07); s.scene(W, .16, False, 9); s.rimmed(W, .17, .035); e = P.difference(pol([(z, y + .13) for z, y in P.exterior.coords])).intersection(sbox(-9, -9, 9, .16)); slab(e, .06, s.steel(), .03); s.rib([(-1.05, .34), (-1.8, .4), (-3.8, .46), (-4.7, .26)], .1, .025)
    def flipA(s, e=1):  # 튕기개. 0이 축, 앞뒤로 뻗는다
        P = MultiPoint([(0, 0)]).buffer(.13).union(MultiPoint([(e * .78, 0)]).buffer(.085)).convex_hull; slab(P, .4, s.red(), .035, .2); slab(P.buffer(-.045), .425, s.ivory(), .015, .3); pin(0, 0, .06, .3, .45, s.gold()); pin(0, 0, .035, .4, .47, s.steel(), n=6)
    def flipB(s): s.flipA(-1)
    def orb(s): ball(0, 0, .3, .125, mat('ball', '#e4e8f0', .04, 1, dirt=0), n=36)
    def extra(s): return dict(foreT=lambda: s.fore(0), plug=s.plug, flipA=s.flipA, flipB=s.flipB, orb=s.orb)
PARTS = Reef().parts()
