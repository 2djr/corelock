"""로켓 발사: 흰 내열 타일과 은빛 합금, 주황 경고 표시. 옆구리의 발사대에 작은 로켓이 누워 있다"""
from hero_base import *
class Rocket(Theme):
    white = lambda s: mat('white', '#e9e6dd', .42, .05, '#d6d3ca', 4, wear='#8d8f90', wk=.8, dirt=.7, dc='#3a3a3c', coat=.2)
    tile = lambda s: mat('tile', '#dcdad2', .5, .05, '#c9c7bf', 5, wear='#7f8284', wk=.8, dirt=.7, dc='#38393c')
    silver = lambda s: mat('silver', '#a9afb5', .3, .9, '#868d94', 5, wear='#f0f4f6', wm=1, dirt=.7)
    frame = lambda s: mat('black', '#33373d', .5, .35, '#26292e', 4, wear='#8d959d', wm=.8, dirt=.5, bump=.15)
    orange = lambda s: mat('orange', '#e0672a', .42, .05, '#c2501b', 5, wear='#f6c9a4', wk=.8, dirt=.6, coat=.2)
    trim = orange; dark = lambda s: mat('dark', '#15171a', .7, 0, dirt=.3)
    def tiles(s, p, t, sz=.42, m=None, seed=1, gap=.012):  # 줄눈이 난 내열 타일
        P = pol(p); a, b, c, d = P.bounds; slab(P.buffer(-.01), t - .012, mat('seam', '#77797a', .6, .1, dirt=.3), .02); q = random.Random(seed); y = b; j = 0
        while y < d:
            z = a - (j % 2) * sz * .7
            while z < c: g = P.intersection(sbox(z + gap / 2, y + gap / 2, z + sz * 1.4 - gap / 2, y + sz - gap / 2)); slab(g, t + q.uniform(-.006, .006), m or (s.white() if q.random() < .7 else s.tile()), .008, 0); z += sz * 1.4
            y += sz; j += 1
    def warn(s, z0, z1, y0, y1, x, n=5):  # 빗금 경고띠
        B = sbox(z0, y0, z1, y1); slab(B, x, s.orange(), .004); w = (z1 - z0) / n; [slab(B.intersection(Polygon([(z0 + i * w, y0), (z0 + i * w + w * .5, y0), (z0 + i * w + w * .5 + (y1 - y0) * .6, y1), (z0 + i * w + (y1 - y0) * .6, y1)])), x + .005, s.frame(), .002) for i in range(-1, n)]
    def slot(s, z, y, x, l=.42, h=.05): p = [(z, y - h), (z + l, y - h), (z + l + .05, y + h), (z + .05, y + h)]; ringslab(pol(p).buffer(.025), pol(p), x + .012, s.silver(), .008); slab(p, x + .004, s.dark(), .001)
    def shell(s, p, t, k):
        P = pol(p); a, b, c, d = P.bounds
        if k == 'grip': g = pol(rnd(p, .08)); slab(g, t, s.white(), .09); slab(Polygon(rnd([(-.12, -.85), (.22, -.85), (.42, -1.4), (.62, -2.0), (.1, -2.05), (-.04, -1.6)], .07)), t + .025, s.frame(), .03); slab(hband(g, b - .1, b + .12), t + .015, s.silver(), .03)
        elif k == 'pframe': slab(P.intersection(sbox(-9, -.56, 9, 9)), t, s.white(), .04); G = pol(rnd(rings(P.intersection(sbox(-9, -9, 9, -.54)))[0], .08)); slab(G, t, s.white(), .08); slab(Polygon(rnd([(-.2, -.95), (.2, -.95), (.42, -1.5), (.62, -2.12), (-.02, -2.12), (-.16, -1.6)], .07)), t + .025, s.frame(), .03); s.slot(-3.2, -.3, t, .4); s.slot(-2.6, -.3, t, .4); slab(sbox(-1.0, -.36, -.4, -.26), t + .01, s.orange(), .01)
        elif k == 'mag':
            slab(p, t, s.frame(), .06); slab(Polygon([(-2.9, -2.45), (-1.62, -2.62), (-1.78, -3.0), (-3.02, -2.8)]).buffer(.03), t + .03, s.orange(), .03); [slab(Polygon([(z, -1.35), (z + .05, -1.35), (z - .02, -2.0), (z - .1, -2.45), (z - .15, -2.45), (z - .06, -2.0)]), t + .025, s.frame(), .012) for z in (-2.5, -2.2)]
            for i in range(8): y = -1.42 - i * .135; z = -1.78 - max(0, i - 3) * .028; slab([(z, y), (z + .14, y + .0), (z + .14, y - .09), (z, y - .09)], t + .02, s.orange(), .01)
        elif k == 'stock':
            rod(1.0, 2.7, .28, s.white(), y=.48); s.tiles(rnd([(1.12, .7), (1.2, .78), (2.76, .84), (2.76, .28), (1.12, .2)], .05), .25, .36, seed=4); slab([(1.15, .22), (2.7, .28), (2.7, -.98), (2.42, -.9), (2.2, -.55), (1.85, -.5), (1.6, -.3), (1.15, -.25)], .19, s.white(), .05); slab([(1.3, .06), (2.2, .08), (2.5, -.7), (2.36, -.68), (2.1, -.34), (1.75, -.32), (1.55, -.1), (1.3, -.08)], .2, s.tile(), .02); slab([(1.55, .02), (2.3, .04), (2.42, -.4), (2.2, -.22), (1.8, -.2)], .205, s.dark(), .01)
            slab(sbox(2.3, .62, 2.55, .8), .265, s.orange(), .01); [slab(sbox(z, y, z + l, y + .07), .262, s.orange(), .006) for z, y, l in ((1.95, .36, .28), (2.3, .36, .2), (1.4, .42, .1))]
        elif k in ('slide', 'mbar'): s.tiles(P, t, .45, seed=3); [s.slot(z, d - .18, t, .36) for z in (a + .3, a + .85, a + 1.4)]; slab(sbox(a + .25, b + .12, a + .7, b + .22), t + .012, s.orange(), .008); (k == 'slide') and [box(-.05 - i * .13, .02 - i * .13, .05, .5, t - .02, t + .02, s.frame(), .01) for i in range(4)]; slab(band(P, a - .02, a + .1), t + .02, s.silver(), .02); k == 'mbar' and s.warn(-2.9, -2.3, .28, .42, t + .012)
        elif k == 'fore':
            L = -a; P = pol(rnd([(a, .6), (a + .15, .82), (0, .86), (0, -.6), (a + .2, -.56), (a, -.4)], .06)); o = s.tiles(P, .42, .5, seed=6); slab(band(P, -.42, 0, 0, .012), .435, s.white(), .03); [box(z, z + .02, -.5, .8, .3, .425, s.dark(), .001) for z in ()]; n = 3 if L > 2 else 2
            [s.slot(a + .35 + i * .68, .42, .42, .46, .06) for i in range(n)]; z = a + (1.0 if L > 2 else .75); [box(z + i * .1, z + i * .1 + .065, -.12, .16, .38, .5 - .01 * (i % 2), s.frame(), .015) for i in range(8)]; slab(sbox(z - .04, -.15, z + .84, .19), .455, s.frame(), .02); slab(sbox(z + .62, -.09, z + .74, .13), .51, s.orange(), .01)
            loop(a + .36, -.12, .1, .025, .42, s.silver()); [slab(sbox(*q), .432, s.orange(), .004) for q in ((-.36, .52, -.2, .66), (-.32, .72, -.1, .78), (a + .24, .12, a + .62, .17), (a + .5, -.3, a + .56, .1), (a + .3, -.36, a + .62, -.3), (a + 1.5, .24, a + 1.62, .3), (-.8, -.4, -.5, -.36), (-.86, -.3, -.8, -.16))]
            box(a + .02, -.1, -.68, -.54, -.22, .22, s.frame(), .03); [box(z, z + .08, -.74, -.66, -.2, .2, s.frame(), .015) for z in np.arange(a + .1, -.2, .17)]; slab(band(P, a - .02, a + .12, 0, .02), .43, s.frame(), .04)
        elif k == 'pump': slab(rnd(p, .1), t, s.white(), .1); [box(z, z + .1, -.62, -.06, .38, .46, s.frame(), .025) for z in np.arange(-.72, .7, .19)]; [slab(band(P, z, z + .1), t + .02, s.orange(), .03) for z in (a, c - .1)]
        elif k == 'hilt': slab(pol(rnd(p, .07)), t, s.frame(), .09); [box(z, z + .06, -.16, .24, .15, .225, s.white(), .015) for z in np.arange(-.7, .9, .17)]; slab(band(P, .95, 1.3), t + .02, s.orange(), .03)
        elif k == 'well': slab(p, t, s.white(), .05); slab(hband(p, -1.36, -1.2), t + .05, s.silver(), .03); [slab(sbox(*q), t + .006, s.orange(), .002) for q in ((-2.6, -.72, -2.2, -.68), (-2.6, -.82, -2.35, -.78))]; slab(sbox(-2.62, -1.05, -1.75, -.6), t + .004, s.tile(), .004)
        else: s.tiles(P, t, .62, seed=2)
    def device(s):
        w = Polygon(rnd([(-2.95, .74), (-.75, .74), (-.75, .42), (-.75, -.1), (-1.2, -.3), (-2.95, -.3)], .08)); ringslab(w.buffer(.05), w, .4, s.silver(), .02)
        for o in list(bpy.data.objects):
            if o.type == 'MESH' and not o.hide_render and o.data.materials and o.data.materials[0].name in ('white', 'tile', 'dark', 'seam') and o.dimensions.y > .3 and o.matrix_world.translation.x == 0: cut(o, list(w.exterior.coords)[:-1], .13, 9)
        slab(w, .14, s.frame(), 0); [tube([(z, -.26, .16), (z + .28, .68, .16)], .03, s.silver(), 8) for z in np.arange(-2.85, -1.0, .3)]; [tube([(z + .28, -.26, .17), (z, .68, .17)], .03, s.silver(), 8) for z in np.arange(-2.85, -1.0, .3)]; [box(-2.9, -.8, y, y + .07, .1, .22, s.silver(), .02) for y in (-.27, .64)]  # 발사대의 격자
        slab(rnd([(-.62, .74), (.18, .74), (.3, .6), (.3, .2), (-.62, .2)], .06), .4, s.frame(), .03); slab(rnd([(-.52, .64), (.02, .64), (.02, .3), (-.52, .3)], .04), .415, mat('scr', '#0d1a1c', .1, 0, dirt=0, coat=1), .01)
        A = mat('digit', '#ff9a2a', .5, 0, dirt=0, glow=1., gc='#ff8a1a'); seg = lambda z, y, on: [box(q[0], q[2], q[1], q[3], .3, .425, A, .002) for i, q in enumerate(((z, y + .11, z + .09, y + .13), (z + .08, y, z + .1, y + .12), (z + .08, y - .12, z + .1, y), (z, y - .13, z + .09, y - .11), (z - .01, y - .12, z + .01, y), (z - .01, y, z + .01, y + .12), (z, y - .01, z + .09, y + .01))) if i in on]
        seg(-.42, .47, (0, 1, 2, 3, 4, 5)); seg(-.16, .47, (0, 1, 2, 3, 6)); [box(-.285, -.26, y, y + .025, .3, .425, A, .002) for y in (.41, .51)]
        tube([(.1, .2, .4), (.2, -.05, .42), (.05, -.2, .4)], .035, s.orange()); tube([(.18, .2, .4), (.32, -.02, .42), (.2, -.2, .4)], .03, s.frame()); pin(-.35, -.1, .09, .3, .42, s.orange()); [slab(sbox(*q), .37, s.orange(), .004) for q in ((.1, .28, .5, .34),)]; box(-1.3, -.75, -.2, -.1, .3, .42, s.frame(), .03); [prism(rnd([(z, -.34), (z + .16, -.34), (z + .13, -.05), (z + .03, -.05)], .03), .46, s.silver(), .02, .2) for z in (-2.5, -1.5)]; slab(band(RECV, -3.03, -2.95), .4, s.silver(), .02)
    def trigger(s): pass
    def stocks(s): rod(.5, 2.0, .24, s.white(), y=.42); s.tiles([(.75, .68), (1.98, .76), (1.98, .2), (.75, .16)], .22, .28); slab([(1.98, .2), (1.98, -.68), (1.8, -.7), (1.4, .0), (1.1, .16)], .17, s.white(), .05); slab(sbox(1.6, .54, 1.85, .72), .235, s.orange(), .01); s.pad(1.96, 2.14, -.74, .78)
    def fs(s): post(s.frame(), s.orange()); ring(-.3, .1, .2, .08, s.silver(), y=.56)
    def drum(s): super().drum(); s.tiles([(z, y) for z, y in disc(-2.1, -2.1, .84, 40)], .62, .34, seed=5); pin(-2.1, -2.1, .3, .4, .68, s.frame(), .03); loop(-2.1, -2.1, .3, .03, .68, s.orange()); [slab(disc(-2.1 + math.cos(a) * .58, -2.1 + math.sin(a) * .58, .07, 12), .64, s.orange(), .01) for a in np.linspace(0, TAU, 7)[:-1]]
    def blade(s): P = Polygon(rnd([(-1.0, .34), (-3.4, .4), (-4.4, .34), (-5.35, .06), (-4.6, -.12), (-3.4, -.3), (-1.0, -.32)], .1)); lo = P.intersection(sbox(-9, -9, 9, -.02)); slab(P.intersection(sbox(-9, -.03, 9, 9)), .1, s.white(), .07); s.tiles(lo, .1, .13, s.frame(), gap=.014); slab(P.intersection(sbox(-9, -.02, 9, .06)), .108, s.orange(), .01); slab(band(P, -5.4, -4.72), .108, s.frame(), .04); [slab(sbox(z, .16, z + .12, .24), .106, s.dark(), .004) for z in np.arange(-3.9, -3.2, .2)]
    def ship(s):  # 앞(-z)을 보는 작은 로켓
        spin([(-.98, .001), (-.95, .06), (-.82, .13), (-.62, .19), (-.44, .22)], s.orange(), y=0, n=32); spin([(-.44, .22), (.3, .22), (.42, .19), (.5, .19)], s.white(), y=0, n=32); [spin([(z, .222), (z + .02, .228), (z + w, .228), (z + w + .02, .222)], m, y=0, n=32) for z, w, m in ((-.44, .05, s.silver()), (-.1, .03, s.frame()), (.2, .08, s.orange()))]
        for a in (0, TAU / 4, TAU / 2, -TAU / 4): 
            c, d = math.cos(a), math.sin(a); o = prism(rnd([(.12, .18), (.36, .42), (.6, .44), (.52, .18)], .03), .03, s.frame() if a in (0, TAU / 2) else s.white(), .02); warp(o, lambda z, y, x: (z, y * c - x * d, y * d + x * c))
        spin([(.5, .12), (.56, .15), (.68, .18), (.68, .12)], s.silver(), y=0, n=24); [pin(z, 0, .045, .15, .235, s.dark(), .01, n=16) for z in (-.3,)]; loop(-.3, 0, .06, .015, .23, s.silver())
    def flame(s): spin([(.0, .14), (.12, .17), (.35, .12), (.6, .05), (.72, .001)], mat('fire', '#ffb04a', .5, 0, dirt=0, glow=1., gc='#ff9a30'), y=0, n=16)
    def fgrip(s): slab([(-.7, 0), (.72, 0), (.74, -.1), (.52, -.8), (.36, -.82), (-.5, -.22), (-.72, -.12)], .15, s.frame(), .05, holes=[[(-.2, -.14), (.48, -.14), (.36, -.58)]])
    def extra(s): return dict(ship=s.ship, flame=s.flame, fgrip=s.fgrip)
EXPO = 1.08
PARTS = Rocket().parts()
