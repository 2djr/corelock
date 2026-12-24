"""태엽공방: 놋쇠 톱니와 관, 호두나무. 가운데 큰 톱니바퀴와 팔이 돌고 태엽 열쇠가 감긴다"""
from hero_base import *
class Gear(Theme):
    brass = lambda s: mat('brass', '#b98d48', .34, 1, '#94692f', 3, wear='#ecca86', wm=1, dirt=.75, dc='#1d1206')
    gold = lambda s: mat('gold', '#d2a657', .26, 1, '#b3853c', 4, wear='#f6dc9c', wm=1, dirt=.7, dc='#241505')
    frame = lambda s: mat('bronze', '#7d5c31', .4, 1, '#5c4122', 3, wear='#d8b272', wm=1, dirt=.8, dc='#120b04')
    trim = gold
    steel = lambda s: mat('steel', '#8d8a86', .38, 1, '#6d6a66', 4, wear='#d6d2ca', wm=1, dirt=.7)
    dark = lambda s: mat('dark', '#1b140d', .6, .3, dirt=.5)
    wood = lambda s: mat('wood', '#7a4526', .42, 0, '#4c2815', 5, wear='#a9724a', stretch=(.35, 1, 3.4), bump=.25, bs=16, coat=.25, dirt=.5)
    def shell(s, p, t, k):
        if k in ('grip', 'pframe', 'hilt'):
            g = pol(p)
            if k == 'pframe': y = -.6; slab(g.intersection(sbox(-9, y, 9, 9)), t, s.steel()); g = g.intersection(sbox(-9, -9, 9, y))
            g = g if k == 'hilt' else pol(rnd(rings(g)[0], .12)); slab(g, t, s.wood(), .12); b = g.bounds[1]; 
            if k != 'hilt': slab(hband(g, b - .1, b + .2, -.04), t + .02, s.gold(), .03); rivets([((g.bounds[0] + g.bounds[2]) / 2 + .02, (b + g.bounds[3]) / 2)], t, .07, s.gold())
            else: [slab(band(g, z, z + .1), t + .03, s.gold(), .02) for z in (-.5, .1, .7)]; gear(-1.0, 0, 0, .3, .34, 12, s.gold())
        elif k in ('recv', 'well'): slab(p, t, s.steel(), .05); (k == 'well') and (slab(hband(p, -1.34, -1.2), t + .05, s.gold(), .03), rivets([(-2.66, -.72), (-1.55, -.72)], t, .06, s.gold()))
        elif k == 'mag':
            slab(p, t, s.brass(), .06); slab(hband(p, -3.4, -2.95, .1), t + .05, s.gold(), .04)
            w = Polygon(rnd([(-2.4, -1.45), (-1.9, -1.45), (-1.92, -2.0), (-2.12, -2.75), (-2.62, -2.65), (-2.44, -2.0)], .16)); ringslab(w.buffer(.07), w, t + .05, s.gold(), .02); slab(w, t + .008, s.dark(), .005)
            tube([(-2.15 + .13 * math.sin(i * 1.57) - .05 * max(0, i - 8) * .35, -1.52 - i * .072, t + .02 + .03 * math.cos(i * 1.57)) for i in range(16)], .028, s.gold(), sub=4); [slab(Polygon([(z, -1.35), (z + .06, -1.35), (z - .02, -2.1), (z - .24, -2.9), (z - .3, -2.9), (z - .08, -2.1)]), t + .03, s.gold(), .01) for z in (-2.62, -1.7)]
        elif k in ('slide', 'mbar'):
            slab(p, t, s.brass(), .06); a, b, c, d = pol(p).bounds; w = sbox(a + 1.0, b + .13, c - .5 - .9 * (k == 'slide'), d - .16); ringslab(w.buffer(.05), w, t + .03, s.gold(), .015); slab(w, t + .004, s.dark(), .002)
            y = (w.bounds[1] + w.bounds[3]) / 2; z = w.bounds[0] + .25; r = (w.bounds[3] - w.bounds[1]) / 2; i = 0
            while z < w.bounds[2] - .1: gear(z, y + (.04 if i % 2 else -.03), t - .02, t + .05 + .02 * (i % 2), r * (1.05 if i % 2 else .82), 12 if i % 2 else 9, s.gold() if i % 2 else s.steel(), a=i * .3); z += r * 1.65; i += 1
            for i in range(5 * (k == 'slide')): box(-.05 - i * .13, .02 - i * .13, .05, .5, t - .02, t + .03, s.gold(), .01)
            [slab(band(p, z, z + .12), t + .035, s.gold(), .02) for z in (a + .1, a + .75)]
        else: slab(p, t, s.brass(), .06)
    def core(s):
        super().core(); [slab(band(RECV, z, z + .26), .42, s.gold(), .06) for z in (-3.02,)]
    def device(s):
        w = Polygon(rnd([(-2.72, .72), (-.35, .72), (-.35, .2), (-.9, -.05), (-1.35, -.45), (-2.72, -.45)], .12)); ringslab(w.buffer(.06), w, .39, s.brass(), .02)
        for o in list(bpy.data.objects): 
            if o.type == 'MESH' and o.data.materials and o.data.materials[0].name == 'steel' and not o.hide_render and o.dimensions.x > 3: cut(o, list(w.exterior.coords)[:-1], .16, 9)
        slab(w, .17, s.dark(), 0)
        for z, y, r, n, x in ((-.62, .42, .26, 12, .3), (-1.12, .4, .3, 14, .24), (-.95, .1, .2, 10, .33), (-1.42, -.18, .26, 12, .2), (-2.6, -.3, .2, 10, .28), (-2.62, .55, .2, 10, .22), (-1.5, .62, .17, 9, .28), (-1.75, .6, .24, 12, .2)): gear(z, y, x - .1, x, r, n, s.brass() if n % 4 else s.gold(), s.gold(), a=z * 3); loop(z, y, r * .5, .025, x, s.gold())
        loop(-2.08, .1, .66, .075, .42, s.gold()); loop(-2.08, .1, .56, .025, .4, s.brass())
        loop(.12, .34, .17, .05, .37, s.gold()); pin(.12, .34, .12, .3, .39, s.steel()); [screw(z, y, .36, .055, s.gold(), z) for z, y in ((.35, .05), (-.2, -.2), (.1, -.3), (-2.85, -.5), (-.75, -.45))]
        rod(.42, .62, .4, s.gold(), y=.3); pin(.0, -.12, .1, .3, .45, s.gold())
    def fore(s, L):
        rod(-L, 0, .2, s.frame()); [rod(-L + .1, 0, r, m, y=y, x=x) for y, x, r, m in ((.62, .2, .1, s.steel()), (.42, .36, .075, s.gold()), (-.36, .24, .13, s.brass()), (-.1, .4, .06, s.steel()), (.62, 0, .12, s.brass()))]
        for z in ([-L + .02, -L * .52, -.26]): slab(rnd([(z, .82), (z + .22, .82), (z + .22, -.58), (z, -.58)], .08), .4, s.brass(), .1); loop(z + .11, .13, .3, .05, .4, s.gold(), n=30); [screw(z + .11, y, .4, .045, s.gold()) for y in (.66, -.44)]
        [ring(z, .08, .17, .16, s.gold(), y=.62) for z in np.arange(-L + .5, -.4, .62)]; [ring(z, .08, .19, .12, s.gold(), y=-.36) for z in np.arange(-L + .4, -.4, .7)]
        z = -.95 if L > 2 else -.72; tube([(z + .5, .5, .4), (z + .1, .66, .44), (z - .42, .4, .45), (z - .46, -.05, .45), (z - .1, -.4, .43), (z + .4, -.34, .4)], .055, s.gold()); gear(z + .16, -.22, .32, .4, .2, 9, s.steel()); tube([(z - .3, .0, .47), (z, -.12, .5), (z + .2, -.2, .47)], .045, s.gold())
        if L > 2: gear(-2.45, .1, .28, .36, .24, 11, s.gold(), a=.2); gear(-2.12, .24, .22, .3, .17, 9, s.steel()); tube([(-2.7, .38, .38), (-2.4, .42, .42), (-2.05, .5, .38)], .04, s.gold())
    def fs(s): post(s.brass(), s.gold()); pin(-.09, 1.02, .07, 0, .16, s.steel())
    def stock(s):
        rod(.5, 1.1, .3, s.gold(), y=.26); ring(.95, .1, .38, .16, s.gold(), y=.26); P = rnd([(1.0, .56), (1.4, .66), (2.8, .84), (2.9, .7), (2.9, -.95), (2.75, -1.05), (1.35, -.2), (1.0, -.08)], .08); slab(P, .26, s.wood(), .13); slab(band(P, 2.72, 3.2, -.02), .28, s.gold(), .06); slab(band(P, .9, 1.12), .28, s.gold(), .05); loop(2.2, .1, .15, .045, .27, s.gold()); pin(2.2, .1, .11, .1, .28, s.steel()); tube([(2.13, .1, .29), (2.2, .16, .29), (2.26, .1, .29), (2.2, .06, .29)], .018, s.gold())
    def stocks(s): rod(.5, .95, .3, s.gold(), y=.26); P = rnd([(.8, .5), (2.0, .72), (2.08, -.62), (1.9, -.7), (.8, -.04)], .08); slab(P, .24, s.wood(), .12); slab(band(P, 1.92, 2.3), .26, s.gold(), .05); slab(band(P, .7, .92), .26, s.gold(), .05); loop(1.5, .15, .13, .04, .25, s.gold())
    def drum(s): super().drum(); loop(-2.1, -2.1, .62, .04, .6, s.gold()); gear(-2.1, -2.1, .5, .64, .56, 18, s.brass(), s.gold(), 6); [screw(-2.1 + math.cos(a) * .79, -2.1 + math.sin(a) * .79, .6, .05, s.gold(), a) for a in np.linspace(0, TAU, 9)[:-1]]
    def pump(s): slab(rnd([(-.95, .1), (.95, .1), (.95, -.7), (-.95, -.7)], .12), .4, s.wood(), .14); [slab(rnd([(z, .16), (z + .16, .16), (z + .16, -.78), (z, -.78)], .05), .43, s.gold(), .08) for z in (-.97, .81)]; [box(z, z + .06, -.6, .0, .38, .42, s.wood(), .02) for z in np.arange(-.65, .7, .16)]
    def blade(s): P = [(-1.0, .3), (-4.3, .42), (-5.3, .1), (-4.6, -.22), (-1.0, -.3)]; slab(P, .07, s.steel(), .06); slab([(-1.0, .36), (-4.35, .47), (-4.4, .32), (-1.0, .14)], .11, s.gold(), .03); [gear(z, .1, 0, .14, r, 11, s.gold(), a=z) for z, r in ((-1.5, .3), (-2.0, .24), (-2.45, .27), (-2.95, .22), (-3.35, .2))]
    def wheel(s): gear(0, 0, .28, .36, .52, 20, s.gold(), s.gold(), 6, tooth=.1); loop(0, 0, .33, .03, .37, s.gold())
    def wheel2(s): gear(0, 0, .3, .38, .3, 14, s.gold(), s.gold(), 5); loop(0, 0, .2, .025, .38, s.brass())
    def arm(s): slab(MultiPoint([(0, 0)]).buffer(.17).union(Polygon([(-.02, .09), (1.1, .4), (1.14, .27), (.04, -.09)])).union(MultiPoint([(1.12, .33)]).buffer(.12)), .5, s.gold(), .035, .43); pin(0, 0, .09, .4, .56, s.brass()); pin(1.12, .33, .06, .4, .55, s.brass()); loop(0, 0, .13, .02, .5, s.brass())
    def bal(s): gear(0, 0, .34, .42, .36, 15, s.gold(), s.gold(), 4); loop(0, 0, .25, .025, .42, s.steel())
    def key(s): rod(0, .01, .01, s.gold()); spin([(0, .07), (.42, .06), (.46, .1), (.5, .06), (.56, .06)], s.gold(), axis='y'); [ringslab(MultiPoint([(z, .74)]).buffer(.23), MultiPoint([(z, .74)]).buffer(.115), .06, s.gold(), .03) for z in (-.24, .24)]; slab([(-.12, .5), (.12, .5), (.09, .72), (-.09, .72)], .06, s.gold(), .02)
    def extra(s): return dict(wheel=s.wheel, wheel2=s.wheel2, arm=s.arm, bal=s.bal, key=s.key)
PARTS = Gear().parts()
