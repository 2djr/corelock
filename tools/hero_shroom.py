"""독버섯: 보랏빛 썩은 나무를 균사가 휘감고, 갓이 빛나는 버섯이 돋았다"""
from hero_base import *
class Shroom(Theme):
    bark = lambda s: mat('bark', '#80508a', .72, 0, '#553662', 3.4, wear='#b48fbd', wk=.9, dirt=.6, dc='#0f0814', bump=.8, bs=12, stretch=(.4, 1, 2.2))
    frame = lambda s: mat('chitin', '#624570', .42, .15, '#432f50', 4, wear='#8d6f98', wk=.9, dirt=.6, dc='#0f0814', bump=.4, bs=22)
    trim = lambda s: mat('trim', '#8f749a', .5, 0, '#6a5276', 4, wear='#a58fb0')
    root = lambda s: mat('root', '#aa9d82', .7, 0, '#83706c', 5, wear='#b5ab8c', wk=.8, dirt=.7, dc='#160d18', bump=.6, bs=24)
    root2 = lambda s: mat('root2', '#94698f', .7, 0, '#704b74', 5, wear='#a184a0', wk=.8, dirt=.7, dc='#120a16', bump=.6, bs=24)
    moss = lambda s: mat('moss', '#849c70', .9, 0, '#5b7a5e', 9, wear='#a9c98b', wk=.8, dirt=.6, dc='#101a12', bump=1., bs=60)
    slime = lambda s: mat('slime', '#5fe0b4', .1, 0, '#38b893', 4, dirt=.3, dc='#0d5a48', coat=1, glow=.35, gc='#3fe0b0')
    stem = lambda s: mat('stem', '#a8e6cf', .5, 0, '#5cc4a8', 4, dirt=.6, dc='#1d5a55', stretch=(3, 3, .5), glow=.22, gc='#62e0bc')
    dark = lambda s: mat('dark', '#120a16', .8, 0, dirt=0)
    def cap(s):  # 갓: 꼭대기는 보라, 아래로 갈수록 청록으로 빛난다. 가운데 z 0, 갓의 밑단 y 0, 반지름 .5
        c = mat('cap', '#8a4fa8', .3, 0, dirt=.25, dc='#1b1030', coat=.7, glow=.3, mix=lambda nd, L, mth, mixc, ramp, noise, geo, col: capmix(nd, L, mth, mixc, ramp, noise, geo)); return c
    def caps(s, z, y, x, r, h=1., tilt=0):
        c = s.capm(y, r); spin([(-.1 * r, .0), (-.1 * r, r * .7), (-.12 * r, r * .97), (-.02 * r, r * 1.03), (.16 * r, r * .96), (.42 * r, r * .74), (.62 * r, r * .42), (.7 * r, r * .16), (.72 * r, .001)], c, c=z, y=y, x=x, axis='y', n=36)
        q = random.Random(int(r * 100)); W = mat('spot', '#e8d2f4', .4, 0, dirt=0, glow=.3, gc='#d8b0f0')
        for i in range(0 if r > .45 else 11): a, e = q.uniform(0, TAU), q.uniform(.25, .92); R = r * math.sin(e * 1.45) * 1.0; H = y + r * (.72 - .72 * (1 - math.cos(e * 1.5)) * .86); ball(z + math.cos(a) * R, H, x + math.sin(a) * R, r * q.uniform(.035, .07), W, (1, .5, 1), 10)
    def capm(s, y, r): return mat(f'cap{y:.2f}{r:.2f}', '#8a4fa8', .3, 0, dirt=.2, dc='#1b1030', coat=.7, glow=.28, mix=lambda nd, L, mth, mixc, ramp, noise, geo, col: capmix(nd, L, mth, mixc, ramp, noise, geo, y, r))
    def mush(s, z, y, x, r, h, lean=0): tube([(z + lean, y, x * .8), (z + lean * .4, y + h * .5, x), (z, y + h, x)], [r * .36, r * .24, r * .27], s.stem(), 14); ball(z + lean, y, x * .8, r * .42, s.stem(), (1, .5, 1), 14); s.caps(z, y + h, x, r)
    def roots(s, p, t, n, seed=1, along=0, r=(.03, .065)):  # 모양 위를 기어가는 균사
        q = random.Random(seed); P = pol(p); a, b, c, d = P.bounds; from shapely.geometry import Point
        for i in range(n):
            if along: z0, z1 = q.uniform(a, a + (c - a) * .5), q.uniform(a + (c - a) * .55, c); y = q.uniform(b + .1, d - .1); L = [(z0 + (z1 - z0) * j / 6, y + .12 * math.sin(j * 1.4 + i) + q.uniform(-.09, .09)) for j in range(7)]
            else: z = q.uniform(a + .15, c - .1); L = [(z - (d - b) * .02 * j * 1.6 + .1 * math.sin(j * 1.2 + i) + q.uniform(-.05, .05), d - (d - b) * j / 6) for j in range(7)]
            L = [v for v in L if P.buffer(.03).contains(Point(v))]
            if len(L) < 3: continue
            R = q.uniform(*r); tube([(z, y, t - R * .25 + .03 * math.sin(k * 2 + i)) for k, (z, y) in enumerate(L)], [R * (.5 + .6 * math.sin(math.pi * (k + .6) / (len(L) + .2))) for k in range(len(L))], s.root() if q.random() < .6 else s.root2(), 8, 5)
    def lump(s, p, t, m, seed=1, w=.2):  # 울퉁불퉁한 덩어리
        for g in rings(p): o = prism(rnd(g, .1), t, m, .1); rough(o, w, .11)
    def mossy(s, pts, seed=3, k=1.):
        q = random.Random(seed)
        for z, y, x in pts: [ball(z + q.uniform(-.14, .14) * k, y + q.uniform(-.05, .06), x * q.uniform(.2, 1), q.uniform(.05, .11) * k, s.moss(), (1.4, .7, 1), 10) for _ in range(6)]
    def drip(s, z, y, x, l): tube([(z, y, x), (z + .01, y - l * .6, x), (z, y - l, x)], [.035, .02, .036], s.slime(), 10)
    def shell(s, p, t, k):
        P = pol(p); a, b, c, d = P.bounds; sd = sum(map(ord, k))
        if k == 'grip': slab(P, t, s.frame(), .08); s.roots(P, t, 6, 4, r=(.03, .055)); s.mossy([(.1, -1.9, .3), (.35, -1.5, .3)], 2, .8); s.mush(.86, -1.62, .1, .16, .08)
        elif k == 'pframe': slab(P, t, s.frame(), .07); s.roots(P.intersection(sbox(-9, -9, 9, -.6)), t, 6, 4); s.roots(P.intersection(sbox(-9, -.6, .4, 9)), t, 4, 5, 1); s.mossy([(-3.0, -.42, .3), (-2.2, -.45, .3), (.4, -1.4, .3)], 2, .7); [s.drip(z, -.48, .15, l) for z, l in ((-3.1, .3), (-2.6, .2), (-2.1, .34))]
        elif k == 'mag': g = Polygon([(-2.72, -.8), (-1.48, -.8), (-1.44, -1.8), (-1.54, -2.6), (-1.66, -3.2), (-2.0, -3.34), (-2.4, -3.18), (-2.8, -3.26), (-3.1, -3.02), (-3.0, -2.6), (-2.84, -2.2), (-2.76, -1.6)]); s.lump(g, t, s.bark(), 1); s.roots(g, t + .03, 16, 8, r=(.035, .07)); s.mossy([(-2.6, -3.0, .3), (-2.1, -3.15, .3), (-1.75, -3.0, .3), (-1.6, -2.2, .25)], 5, .9); s.mush(-1.36, -1.75, .1, .15, .07); s.mush(-2.94, -2.0, .1, .11, .05)
        elif k == 'stock': slab(P, t - .03, s.frame(), .07); s.lump([(1.1, .34), (1.1, .78), (1.7, .86), (2.5, .92), (2.6, .5), (1.8, .3)], t + .03, s.bark()); s.roots([(1.1, .1), (2.7, .1), (2.7, .8), (1.1, .8)], t + .03, 6, 3, 1); s.roots([(1.3, -.4), (2.6, -.95), (2.7, .0), (1.4, .0)], t, 4, 9, 1); s.mossy([(1.3, .82, .25), (1.7, .9, .25), (2.1, .92, .25), (2.5, .9, .2)], 7, 1.1); [s.drip(z, y, .1, l) for z, y, l in ((1.75, -.25, .26), (2.05, -.5, .34), (2.5, -.95, .3))]
        elif k in ('slide', 'mbar'): slab(P, t - .02, s.frame(), .06); s.lump(P.intersection(sbox(a, b + .1, c - (1.2 if k == 'slide' else .4), d)).buffer(-.02), t, s.bark()); s.roots(P, t + .01, 7, 6, 1); s.mossy([(z, d, .24) for z in np.arange(a + .3, c - 1.2, .5)], 4, .9)
        elif k == 'fore':
            L = -a; q = random.Random(4); o = loft([[a, .08, .46, .32], [a * .75, .1, .58, .4], [a * .4, .1, .6, .4], [0, .14, .62, .38]], s.bark(), 2.8, bump=lambda z, e: .04 * math.sin(e * 5 + z * 3) + .03 * math.sin(e * 9 - z * 5)); s.roots([(a, -.5), (0, -.5), (0, .7), (a, .62)], .41, 9, 7, 1, (.04, .085)); s.roots([(a * .5, -.6), (0, -.6), (0, .75), (a * .5, .7)], .43, 5, 21, 1, (.04, .08)); slab([(a, -.38), (a * .1, -.4), (a * .1, -.62), (a + .2, -.62)], .3, s.frame(), .08)
            s.mossy([(z, .7, .28) for z in np.arange(a + .3, 0, .36)], 6, 1.15); s.mossy([(a * .7, -.5, .38), (a * .3, -.5, .38)], 8); [s.drip(a * f, -.6, .15, l) for f, l in ((.93, .3), (.8, .2), (.72, .36), (.5, .24), (.42, .34), (.18, .26))]
            s.mush(a * .55, -.2, .4, .16, .2, .04); s.mush(a * .7, -.02, .38, .12, .12, .02)
        elif k == 'pump': loft([[a, -.3, .42, .36], [c, -.3, .46, .42]], s.bark(), 2.6, bump=lambda z, e: .03 * math.sin(e * 6 + z * 4)); s.roots([(a, -.66), (c, -.66), (c, .08), (a, .08)], .43, 9, 5, 1, (.04, .07)); s.mossy([(-.5, -.62, .3), (.4, -.6, .3)], 3); [s.drip(z, -.72, .1, l) for z, l in ((-.6, .24), (.1, .3), (.6, .18))]
        elif k == 'hilt': s.lump(P, t, s.frame()); s.roots(P, t, 7, 3, 1); s.mossy([(-.7, .25, .2), (.9, .25, .2)], 2, .7)
        elif k == 'well': slab(P, t, s.frame(), .07); s.roots(P, t, 5, 6)
        else:
            slab(P, t - .02, s.frame(), .08); s.lump([(-3.0, .1), (-3.0, .94), (.2, .94), (.45, .6), (-.2, .3), (-1.2, .1), (-1.8, -.2), (-2.7, -.3)], t + .02, s.bark(), 1); s.roots([(-3.0, -.5), (.3, -.4), (.4, .8), (-3.0, .85)], t + .04, 14, 5, 1, (.04, .085))
    def core(s): super().core()
    def device(s):
        s.mossy([(z, .95, .26) for z in np.arange(-2.9, .2, .3)], 5, 1.25); s.mossy([(-2.3, -.5, .4), (-1.0, .3, .4), (-.2, .5, .4)], 9); tube([(-1.6, -.55, .36), (-1.2, -.2, .5), (-.6, .1, .46), (-.3, .6, .42), (-.4, .9, .3)], [.05, .09, .08, .07, .04], s.root()); tube([(-2.95, .1, .4), (-2.5, .32, .5), (-1.9, .1, .46), (-1.4, .4, .5), (-.9, .7, .42)], [.05, .08, .09, .07, .04], s.root()); s.mush(-.12, .1, .4, .15, .14, .05); [s.drip(z, -.6, .2, l) for z, l in ((-.2, .2),)]
    def muz(s):  # 녹아 찢어진 총구
        rod(.75, 1.25, .25, s.frame()); ring(.95, .1, .31, .14, s.frame()); q = random.Random(3); spin([(.12, .12), (.3, .2), (.6, .25), (.95, .23), (1.0, .1), (.6, .08)], s.slime(), y=.13)
        for i in range(8): a = i * TAU / 8; l = q.uniform(.1, .4); tube([(.8, .13 + math.cos(a) * .24, math.sin(a) * .24), (.4, .13 + math.cos(a) * .27, math.sin(a) * .27), (.12 - l * .2, .13 + math.cos(a) * .25, math.sin(a) * .25), (.02 - l * .1, .13 + math.cos(a + .2) * .16, math.sin(a + .2) * .16)], [.06, .08, .055, .015], s.slime())
        rod(-.02, .3, .09, mat('core', '#d8fff0', .3, 0, dirt=0, glow=1., gc='#b8ffe4'))
    def fs(s): post(s.frame(), s.trim()); s.roots([(-.3, .4), (.1, .4), (.1, 1.1), (-.3, 1.1)], .13, 3, 2); s.mossy([(-.3, .7, .14)], 3, .5)
    def drum(s): slab([(-2.7, -.8), (-1.5, -.8), (-1.5, -1.5), (-2.7, -1.5)], .25, s.frame()); D = disc(-2.1, -2.1, .94, 18); s.lump(D, .52, s.bark(), 2); s.roots(D, .56, 12, 5, 1, (.05, .09)); s.mossy([(-2.5, -1.35, .4), (-1.7, -1.35, .4), (-2.1, -2.95, .4)], 5); s.mush(-2.1, -2.35, .5, .34, .3, .04)
    def ears(s): ears(s.frame()); s.mossy([(0, 1.0, .06)], 3, .5)
    def blade(s): P = Polygon(spl([(-1.0, .34), (-1.9, .44), (-3.2, .56), (-4.4, .5), (-5.35, .1), (-4.3, .02), (-3.6, -.2), (-2.8, -.16), (-2.0, -.38), (-1.0, -.32)], 5)).buffer(0); slab(P, .09, s.slime(), .07); s.lump(P.intersection(sbox(-3.4, -9, 0, 9)).buffer(-.05), .11, s.bark()); s.roots(P, .1, 10, 5, 1, (.025, .05)); s.mush(-1.35, .3, .05, .2, .2); s.mush(-2.1, .38, .04, .13, .13)
    def capA(s): s.caps(0, 0, 0, .5)
    def stemA(s): tube([(.05, -.62, 0), (.0, -.3, 0), (0, .0, 0)], [.17, .115, .13], s.stem(), 16); ball(.05, -.64, 0, .2, s.stem(), (1.1, .45, 1.1), 16)
    def extra(s): return dict(capA=s.capA, stemA=s.stemA)
def capmix(nd, L, mth, mixc, ramp, noise, geo, y=0, r=.5):
    p = nd('SeparateXYZ'); L.new(geo.outputs['Position'], p.inputs[0]); h = mth('ADD', mth('DIVIDE', mth('SUBTRACT', p.outputs[2], y), r), mth('MULTIPLY', mth('SUBTRACT', noise(6.), .5), .25)); a = mixc(ramp(h, -.12, .12), rgb('#7ff5cf'), rgb('#2fb8a4')); a = mixc(ramp(h, .02, .3), a, rgb('#5a4fa0')); a = mixc(ramp(h, .28, .66), a, rgb('#a44aa8'))
    if r < .45: return a
    v = nd('TexVoronoi'); v.inputs['Scale'].default_value = 7.5; L.new(geo.outputs['Position'], v.inputs['Vector']); return mixc(mth('MULTIPLY', ramp(v.outputs['Distance'], .3, .2), .75), a, rgb('#f0dcf8'))  # 갓의 점
EXPO = 1.1
PARTS = Shroom().parts()
