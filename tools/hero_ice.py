"""서리결정: 서리 낀 쇠 뼈대를 뚫고 자란 얼음 결정. 가운데 고리 안에서 얼음 핵이 돈다"""
from hero_base import *

class Ice(Theme):
    metal = lambda s: mat('metal', '#2a3646', .6, .5, '#3d4d60', 3, wear='#9cc3da', wm=.1, dirt=.5, dc='#080d14', bump=.35, bs=40)
    frame = metal; dark = lambda s: mat('dark', '#0c141d', .7, .2, dirt=.3)
    trim = lambda s: mat('trim', '#7f9db4', .4, .8, '#5b7a94', 4, wear='#eefaff', wm=.3)
    ice = lambda s: mat('ice', '#86cdf0', .1, 0, wear='#ffffff', wk=.9, dirt=.5, dc='#12507f', coat=1, mix=tones('#3a9ad2', '#74cdf4', '#b4ebfd', '#f4fdff', k=.45))
    deep = lambda s: mat('deep', '#4fa6dc', .1, 0, wear='#eafaff', wk=.8, dirt=.55, dc='#08294a', coat=1, mix=tones('#1c5b94', '#3795d2', '#74caf2', '#cdf2ff', k=.5))
    frost = lambda s: mat('frost', '#dff3fc', .75, 0, '#a9d3ea', 6, dirt=.35, dc='#5f94b8', bump=.5, bs=50)
    def grow(s, pts, l=(.5, .9), r=(.12, .2), dz=.75, dy=.35, seed=3, x=.34, out=.32, big=1):  # 깃처럼 뒤로 누운 결정들
        q = random.Random(seed)
        for z, y in pts: L = q.uniform(*l) * big; d = (dz + q.uniform(-.12, .12), dy + q.uniform(-.2, .2), out + q.uniform(-.08, .1)); crystal(z, y, x - .08, L, q.uniform(*r) * big, d, s.ice() if q.random() < .6 else s.deep(), 6, q.random(), .014)
    def shell(s, p, t, k):
        P = pol(p)
        if k == 'grip' or k == 'hilt': facet(p, t, s.deep(), 5, .28); slab(P.intersection(sbox(-9, -.75, 9, 9)) if k == 'grip' else band(P, -.95, -.6), t + .02, s.metal(), .04); [slab(band(P, z, z + .12, 0, .02), t + .02, s.metal(), .03) for z in ((-.1, .5) if k == 'hilt' else ())]
        elif k == 'pframe': slab(P.intersection(sbox(-9, -.55, 9, 9)), t, s.metal(), .04); facet(P.intersection(sbox(-9, -9, 9, -.5)), t, s.deep(), 4, .28); s.grow([(-3.3, -.35), (-2.7, -.38), (-2.1, -.35)], (.35, .55), (.08, .12), .8, -.1, x=t)
        elif k == 'mag': facet([(-2.72, -.8), (-1.48, -.8), (-1.5, -1.8), (-1.6, -2.55), (-1.78, -3.2), (-1.98, -2.95), (-2.2, -3.5), (-2.42, -3.05), (-2.66, -3.38), (-2.82, -2.95), (-3.06, -3.02), (-2.88, -2.3), (-2.74, -1.6)], t + .04, s.deep(), 7, .34)
        elif k == 'stock': slab(P, t - .02, s.metal(), .05); facet([(1.1 + (z - 1.1) * (1 if P.bounds[2] > 2.5 else .52), y) for z, y in [(1.1, .5), (1.35, .8), (1.9, .98), (2.25, .86), (2.66, .92), (2.72, .3), (2.2, .12), (1.75, -.05), (1.3, -.12)]], t + .07, s.ice(), 9, .3); [crystal(z, y, 0, l, .1, (.15, -1, 0), s.ice()) for z, y, l in ((1.5, -.1, .42), (1.72, -.26, .3), (2.5, -.95, .34), (2.75, -1.0, .24)) if P.bounds[2] > 2.5 or z < 2]
        elif k == 'slide': slab(P, t, s.metal(), .05); facet([(-3.9, .5), (-3.3, .66), (-2.4, .62), (-2.0, .3), (-2.3, -.04), (-3.9, -.02)], t + .04, s.ice(), 4, .24); s.grow([(-3.2, .3), (-2.75, .42), (-2.6, .1), (-.75, .3), (-.4, .42)], (.5, .75), (.1, .15), .9, .14, x=t, out=.16); [box(-.05 - i * .13, .02 - i * .13, .05, .5, t - .02, t + .02, s.dark(), .01) for i in range(3)]
        elif k == 'mbar': slab(P, t, s.metal(), .05); s.grow([(-5.9, .1), (-5.5, .4), (-5.1, .05), (-4.6, .35), (-4.2, 0), (-2.9, .3)], (.6, .9), (.12, .18), .9, .2, x=t, out=.18); facet([(-6.35, .55), (-5.2, .66), (-4.9, .1), (-5.3, -.3), (-6.35, -.25)], t + .03, s.deep(), 6, .24)
        elif k == 'fore':
            L = -P.bounds[0]; loft([[-L, .1, .5, .34], [-L * .5, .1, .56, .38], [0, .1, .6, .38]], s.metal(), 4); q = random.Random(8); n = int(L / .4)
            for i in range(n):  # 위로 솟은 등줄기와 옆을 덮는 비늘. 뒤로 갈수록 크다
                z = -L - .05 + i * .4; f = i / max(1, n - 1); crystal(z, .42, .05, .85 + .6 * f, .17 + .05 * f, (.86, .5 + .16 * f, .08), s.ice() if i % 2 else s.deep(), 5, i * 1.3)
            for j, (y, up, w) in enumerate(((.3, .26, .19), (-.02, .04, .2), (-.3, -.1, .16))):
                m = max(2, round(L / .58)); [crystal(-L - .08 + (i + (j % 2) * .5) * L / m, y + q.uniform(-.04, .04), .3, q.uniform(.95, 1.3), w * q.uniform(.85, 1.2), (.93, up + q.uniform(-.08, .12), .13), s.ice() if (i + j) % 3 else s.deep(), 5, q.random() * 3, .014) for i in range(m)]
            for i in range(max(2, int(L / .5))): crystal(-L + .15 + i * .5, -.4, .1, (.72, .34, .5, .26, .62, .3)[i % 6], (.15, .09, .11)[i % 3], (.14, -1, .05), s.ice() if i % 2 else s.deep(), 5, i)
        elif k == 'pump': slab(rnd(p, .1), t, s.metal(), .1); s.grow([(-.8, -.1), (-.45, -.45), (-.1, -.08), (.2, -.42), (.5, -.12)], (.5, .7), (.13, .18), .9, .1, x=t, out=.2); [crystal(z, -.7, .1, .35, .1, (.1, -1, 0), s.ice()) for z in (-.6, -.1, .5)]
        else: slab(P, t, s.metal(), .05)
        if k in ('recv', 'well', 'slide', 'pframe'):  # 서리 앉은 자리
            q = random.Random(5); a, b, c, d = P.bounds
            for i in range(9 if k == 'recv' else 4): z = q.uniform(a + .2, c - .2); y = d - .05 if i % 2 else b + .06; [slab(g, t + .012, s.frost(), .01) for g in rings(Polygon(spl([(z + math.cos(e) * q.uniform(.1, .28), y + math.sin(e) * q.uniform(.03, .09)) for e in np.linspace(0, TAU, 9)[:-1]], 4)).buffer(0).intersection(P.buffer(-.02)))]
    def device(s):
        for o in list(bpy.data.objects):
            if o.type == 'MESH' and o.data.materials and o.data.materials[0].name == 'metal' and o.dimensions.x > 3: cut(o, disc(-2.08, .1, .56, 40), .1, 9)
        pin(-2.08, .1, .56, 0, .12, s.dark(), n=48); loop(-2.08, .1, .6, .07, .42, s.metal()); loop(-2.08, .1, .5, .02, .4, s.trim()); [box(-2.12, -2.04, .1, .1, 0, 0, s.trim()) for _ in ()]
        [slab([(-2.08 + math.cos(a - .1) * .55, .1 + math.sin(a - .1) * .55), (-2.08 + math.cos(a + .1) * .55, .1 + math.sin(a + .1) * .55), (-2.08 + math.cos(a) * .36, .1 + math.sin(a) * .36)], .38, s.trim(), .02, .2) for a in (.8, 2.35, 3.9, 5.5)]
        s.grow([(-1.45, -.02), (-1.3, .32), (-.95, .1), (-.85, .42)], (1.15, 1.45), (.2, .28), .9, .3, 6, .34, .16); s.grow([(-3.05, -.12), (-3.0, .3)], (.6, .75), (.15, .19), .95, .12, 4, .34, .18); [crystal(z, .9, .28, .3, .07, (.4, 1, 0), s.ice()) for z in (.12, .3)]
    def muz(s): rod(.95, 1.25, .2, s.metal()); ring(1.0, .1, .27, .12, s.metal()); rod(.04, 1.06, .27, s.ice(), .13, b=.07, n=6); rod(-.0, .06, .12, s.dark(), .13)
    def fs(s): post(s.metal(), s.trim()); crystal(-.1, .6, .1, .42, .08, (.3, 1, .1), s.ice())
    def drum(s): pin(-2.1, -2.1, .95, 0, .54, s.metal(), .08, n=10); slab([(-2.7, -.8), (-1.5, -.8), (-1.5, -1.5), (-2.7, -1.5)], .25, s.metal()); loop(-2.1, -2.1, .5, .05, .56, s.trim()); [crystal(-2.1 + math.cos(a) * .3, -2.1 + math.sin(a) * .3, .5, .78, .17, (math.cos(a), math.sin(a), .1), s.ice() if i % 2 else s.deep(), 5, a) for i, a in enumerate(np.linspace(0, TAU, 9)[:-1])]; facet(disc(-2.1, -2.1, .4, 9), .72, s.ice(), 3, .3, .5)
    def ears(s): ears(s.metal()); crystal(.05, 1.2, .03, .5, .07, (.2, 1, 0), s.ice())
    def blade(s): facet([(-1.0, .34), (-1.6, .52), (-2.3, .42), (-3.2, .6), (-4.2, .5), (-5.35, .12), (-4.4, -.16), (-3.6, -.1), (-2.9, -.36), (-2.2, -.2), (-1.5, -.42), (-1.0, -.3)], .17, s.ice(), 11, .3); [crystal(-1.05, y, .08, .6, .11, (-.8, y * 1.6, .16), s.deep()) for y in (.3, -.3)]
    def orb(s):
        o = facetball(0, 0, 0, .4, mat('orb', '#8fe3ff', .08, 0, '#38b4ee', 3, wear='#ffffff', dirt=0, coat=1, glow=.55, gc='#5fd0ff', vein=('#ffffff', 4, .03, .9))); [crystal(math.cos(a) * .3, math.sin(a) * .3, .1, .24, .07, (math.cos(a), math.sin(a), .2), s.ice()) for a in np.linspace(0, TAU, 6)[:-1]]
    def extra(s): return dict(orb=s.orb)
EXPO = 1.3
PARTS = Ice().parts()
