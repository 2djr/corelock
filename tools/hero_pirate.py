"""해적선: 비바람 맞은 참나무 널과 놋쇠 띠, 검게 그은 쇠. 조타륜이 돌고 접히는 돛대가 섰다"""
from hero_base import *
class Pirate(Theme):
    oak = lambda s: mat('oak', '#7a5030', .6, 0, '#553520', 5, wear='#b58a5c', wk=.9, stretch=(.3, 1, 3), bump=.45, bs=14, dirt=.75, dc='#150b05')
    oak2 = lambda s: mat('oak2', '#694228', .6, 0, '#492c1a', 5, wear='#a97e54', wk=.9, stretch=(.3, 1, 3), bump=.45, bs=17, dirt=.75, dc='#150b05')
    iron = lambda s: mat('iron', '#45423f', .52, .7, '#302d2b', 4, wear='#948d84', wm=.9, dirt=.6, bump=.35, bs=26)
    frame = iron; brass = lambda s: mat('brass', '#a98646', .38, 1, '#7a5e30', 5, wear='#e3c684', wm=1, dirt=.85, dc='#1a1005')
    trim = brass; dark = lambda s: mat('dark', '#130d09', .7, 0, dirt=.3); rope = lambda s: mat('rope', '#b39a6e', .85, 0, '#8d764e', 6, wear='#d8c69c', dirt=.8, bump=.5, bs=60); canvas = lambda s: mat('canvas', '#d9cdb0', .9, 0, '#b8a986', 4, wear='#f2ead4', dirt=.6, dc='#4a3a22', bump=.3, bs=40)
    def planks(s, p, t, h=.24, seed=1, bev=.035, x0=0):
        P = pol(p); q = random.Random(seed); a, b, c, d = P.bounds; n = max(1, round((d - b) / h)); slab(P.buffer(-.02), t - .04, s.dark(), .02)
        for g in strips(P, np.linspace(b, d, n + 1), .02): slab(g, t + q.uniform(-.012, .012), s.oak() if q.random() < .55 else s.oak2(), bev, x0)
    def strap(s, g, t, n=2): 
        slab(g, t, s.brass(), .02); g = pol(g); a, b, c, d = g.bounds; v = (d - b) > (c - a); L = [((a + c) / 2, b + (d - b) * (i + .5) / n) if v else (a + (c - a) * (i + .5) / n, (b + d) / 2) for i in range(n)]; rivets(L, t, .035, s.brass())
    def shell(s, p, t, k):
        P = pol(p); a, b, c, d = P.bounds
        if k in ('grip', 'pframe', 'hilt'):
            G = P if k != 'pframe' else P.intersection(sbox(-9, -9, 9, -.58)); 
            if k == 'pframe': slab(P.intersection(sbox(-9, -.6, 9, 9)), t, s.iron(), .04); s.strap(P.intersection(sbox(-3.6, -.46, -1.2, -.32)), t + .025, 5)
            slab(pol(rnd(rings(G)[0], .1)), t, s.oak(), .1); y = -.98 if k != 'hilt' else 0  # 감은 끈
            if k == 'hilt': [slab(band(G, z, z + .13, .04, .0), t + .035, s.rope(), .05) for z in np.arange(-.55, .75, .15)]; s.strap(band(G, .9, 1.2), t + .04, 2); slab(band(G, -.9, -.72), t + .03, s.brass(), .03)
            else: [slab(hband(G, y - i * .155 - .15, y - i * .155, -.12, .0), t + .03, s.rope(), .05) for i in range(6)]
        elif k == 'mag': slab(p, t - .03, s.dark(), .03); [slab(Polygon([(z0, -.8), (z1, -.8), (z1 - .04, -1.8), (z1 - .19, -2.6), (z1 - .4, -3.3), (z0 - .4, -3.3), (z0 - .18, -2.4), (z0 - .02, -1.6)]).intersection(P), t + e, s.oak() if i % 2 else s.oak2(), .03, 0) for i, (z0, z1, e) in enumerate(((-2.75, -2.44, 0), (-2.42, -2.1, .01), (-2.08, -1.78, -.004), (-1.76, -1.4, .006)))]; [s.strap(hband(p, y, y + w, .06), t + .04, 4) for y, w in ((-1.6, .14), (-2.3, .14), (-3.4, .5))]; [(slab(rnd([(z - .13, y + .08), (z + .13, y + .08), (z + .13, y - .1), (z, y - .2), (z - .13, y - .1)], .04), t + .07, s.brass(), .02), pin(z, y - .02, .03, t, t + .08, s.dark(), .002, n=12), tube([(z - .08, y + .06, t + .05), (z - .07, y + .19, t + .05), (z + .07, y + .19, t + .05), (z + .08, y + .06, t + .05)], .022, s.brass(), 8)) for z, y in ((-2.0, -1.72), (-2.12, -2.42))]
        elif k == 'stock':
            rod(.9, 2.7, .27, s.oak(), y=.45); s.planks(rnd([(1.1, .72), (2.74, .82), (2.74, .18), (1.1, .16)], .05), .27, .16, 3, .05); [slab(band([(1.1, .74), (2.74, .84), (2.74, .16), (1.1, .14)], z, z + .13), .29, s.brass(), .03) for z in (1.08, 1.62, 2.58)]; s.planks([(1.2, .16), (2.74, .16), (2.74, -1.0), (2.5, -1.0), (2.36, -.55), (1.9, -.28), (1.6, -.3), (1.2, -.1)], .2, .22, 5); slab(rnd([(1.15, .0), (1.6, -.16), (2.0, -.2), (2.3, -.42), (2.4, -.62), (2.26, -.62), (1.95, -.36), (1.55, -.34), (1.15, -.18)], .03), .225, s.brass(), .03); tube([(1.95, .2, .24), (1.95, -.4, .26), (1.95, -.78, .1)], .025, s.iron(), 8); ringslab(Polygon(rnd([(1.8, -.78), (2.1, -.78), (2.1, -1.14), (1.8, -1.14)], .1)), Polygon(rnd([(1.86, -.84), (2.04, -.84), (2.04, -1.08), (1.86, -1.08)], .06)), .05, s.iron(), .02)
        elif k in ('slide', 'mbar'): s.planks(P, t, .16, 4); [s.strap(band(P, z, z + .13), t + .03, 3) for z in ((a, a + 1.2, a + 2.3, c - .12) if k == 'slide' else (a, a + 1.4, a + 2.8, c - .12))]; [(pin(z, (b + d) / 2, .1, 0, t + .035, s.brass(), .01, n=20), pin(z, (b + d) / 2, .07, 0, t + .05, s.dark(), .01, n=20)) for z in (a + .5, a + .85, a + 1.65, a + 2.0)]; (k == 'slide') and [box(-.4 + i * .13, -.33 + i * .13, .05, .5, t - .02, t + .03, s.iron(), .01) for i in range(4)]
        elif k == 'fore':
            L = -a; S = [[a, .1, .54, .38], [a * .5, .1, .66, .44], [0, .1, .64, .42]]; loft(S, s.dark(), 2.3, lift=-.05); n = 13; q = random.Random(2)
            for i in range(n): w = math.pi / n; loft(S, s.oak() if q.random() < .55 else s.oak2(), 2.3, i * w + .012, (i + 1) * w - .012, 4, q.uniform(-.008, .012), seg=4)
            for z in ([a - .01, a * .52, -.14]): f = abs(z / a); h = .64 - .1 * max(0, f * 2 - 1); [loft([[z, .1, h, .42 + .02 * (1 - f)], [z + .13, .1, h, .42 + .02 * (1 - f)]], s.brass(), 2.3, lift=.03, seg=2)]; rivets([(z + .065, .1 + e) for e in (-.36, -.12, .12, .36)], .455, .03, s.brass())
            tube([(a, .34, .4), (a * .5, .36, .47), (0, .36, .45)], .035, s.brass(), 8); tube([(a, -.18, .42), (a * .5, -.2, .48), (0, -.2, .46)], .035, s.brass(), 8)
            for z in np.arange(a + .42, -.25, .5):  # 대포 창
                if abs(z - a * .5) < .14: continue
                for y in (.2, -.02) if L < 0 else ((.12 if int(z * 10) % 2 else .0),): pin(z, y, .1, .3, .47, s.brass(), .02, n=20); pin(z, y, .072, .3, .5, s.iron(), .02, n=20); pin(z, y, .045, .4, .505, s.dark(), .002, n=16)
            tube([(a + .1, -.45, 0), (a + .1, -.74, 0)], .035, s.iron(), 8); ringslab(Polygon(rnd([(a - .06, -.7), (a + .26, -.7), (a + .26, -.98), (a - .06, -.98)], .1)), Polygon(rnd([(a, -.76), (a + .2, -.76), (a + .2, -.92), (a, -.92)], .05)), .05, s.iron(), .02); [tube([(z, .74, 0), (z, .92, 0)], .03, s.brass(), 8) for z in np.arange(a + .25, -.1, .36)]; tube([(a + .15, .9, 0), (a * .5, .9, 0), (-.05, .9, 0)], .03, s.oak(), 8)
        elif k == 'pump': loft([[a, -.3, .42, .38], [0, -.3, .48, .44], [c, -.3, .42, .38]], s.dark(), 2.4, lift=-.03); [loft([[a, -.3, .42, .38], [0, -.3, .48, .44], [c, -.3, .42, .38]], s.oak() if i % 2 else s.oak2(), 2.4, i * math.pi / 9 + .015, (i + 1) * math.pi / 9 - .015, 4, seg=5) for i in range(9)]; [loft([[z, -.3, .44, .4], [z + .12, -.3, .44, .4]], s.brass(), 2.4, lift=.03, seg=2) for z in (a, c - .12)]
        elif k == 'well': slab(p, t, s.iron(), .05); slab(hband(p, -1.36, -1.2), t + .05, s.iron(), .03); rivets([(-2.6, -.75), (-1.6, -.75), (-2.6, -1.05), (-1.6, -1.05)], t, .045, s.iron())
        else: slab(p, t, s.iron(), .05)
    def device(s):
        slab(rnd([(-1.45, .82), (.3, .82), (.48, .62), (.5, .3), (-1.45, .3)], .06), .385, s.iron(), .03); slab(band(RECV, -3.03, -2.86), .42, s.brass(), .04); tube([(.32, .84, .3), (.5, .5, .36), (.5, 0, .36), (.3, -.4, .3)], .05, s.iron()); slab(rnd([(-.75, .5), (-.12, .56), (-.12, .3), (-.75, .24)], .05), .43, s.brass(), .03); rivets([(-.65, .37), (-.24, .43)], .43, .04, s.brass()); [screw(z, y, .36, .05, s.iron(), z) for z, y in ((-.1, -.2), (.15, .05), (-1.2, -.4), (-2.8, -.45))]; rod(.4, .66, .3, s.iron(), y=.3); pin(-2.08, .1, .16, .3, .4, s.brass(), .02); slab([(-.5, -.12), (-.2, -.1), (-.2, -.2), (-.5, -.22)], .39, s.iron(), .02)
    def fs(s):  # 세모 가늠쇠
        ringslab(Polygon(rnd([(-.4, -.1), (.34, -.1), (.08, 1.22), (-.18, 1.22)], .08)), Polygon(rnd([(-.22, .45), (.12, .45), (.0, 1.02), (-.1, 1.02)], .04)), .13, s.iron(), .03); prism([(-.1, 1.15), (0, 1.15), (-.02, 1.33), (-.08, 1.33)], .035, s.brass(), .01); rod(-.5, .2, .2, s.iron()); 
    def stock(s): rod(.5, 1.2, .2, s.iron(), y=.45); super().stock()
    def pad(s, a, b, y0, y1): slab(rnd([(a, y0), (b, y0), (b, y1), (a, y1)], .06), .28, s.oak2(), .06); box(a - .04, a + .05, y0, y1 + .02, -.29, .29, s.brass(), .02)
    def stocks(s): rod(.5, 1.95, .22, s.oak(), y=.45); s.planks([(.75, .66), (1.98, .74), (1.98, .2), (.75, .2)], .23, .14, 3, .04); s.planks([(1.98, .2), (1.98, -.68), (1.75, -.7), (1.35, .0), (.95, .2)], .19, .2); [slab(band([(.75, .68), (1.98, .76), (1.98, .18), (.75, .18)], z, z + .1), .25, s.brass(), .03) for z in (.75, 1.35)]; s.pad(1.96, 2.14, -.74, .78)
    def muz(s): brake(mat('bronze', '#5d4a38', .45, .9, '#42342a', 4, wear='#a88c66', wm=1, dirt=.7), s.dark(), r=.28); ring(.0, .17, .295, .1, s.brass()); [ring(z, .1, .3, .07, s.iron()) for z in (.98, 1.1)]
    def drum(s): slab([(-2.7, -.8), (-1.5, -.8), (-1.5, -1.5), (-2.7, -1.5)], .25, s.iron()); s.planks(disc(-2.1, -2.1, .9, 40), .56, .26, 6); loop(-2.1, -2.1, .9, .08, .58, s.brass(), n=56); s.strap(pol(disc(-2.1, -2.1, .9, 40)).intersection(sbox(-3.1, -2.18, -1.1, -2.02)), .59, 6); slab(rnd([(-2.28, -1.94), (-1.92, -1.94), (-1.92, -2.22), (-2.1, -2.36), (-2.28, -2.22)], .05), .66, s.brass(), .03); pin(-2.1, -2.08, .045, .5, .67, s.dark(), .002); slab([(-2.13, -2.1), (-2.07, -2.1), (-2.05, -2.25), (-2.15, -2.25)], .67, s.dark(), .002)
    def blade(s): st = mat('steel', '#a7a8a6', .34, 1, '#7d7e7d', 5, wear='#ffffff', wm=1, dirt=.7, bump=.15); P = Polygon(spl([(-1.0, .28), (-2.4, .34), (-3.8, .56), (-5.3, 1.0), (-4.9, .5), (-4.2, .1), (-3.0, -.24), (-1.0, -.3)], 6)).buffer(0); slab(P, .08, st, .065); slab(P.intersection(Polygon([(0, .3), (-2.4, .3), (-3.8, .46), (-4.6, .7), (-4.55, .62), (-3.8, .36), (-2.4, .18), (0, .16)])), .095, s.brass(), .01)
    def knife(s): super().knife(); tube([(-.95, -.55, 0), (-.5, -.85, 0), (.4, -.8, 0), (1.1, -.35, 0), (1.12, -.05, 0)], .07, s.brass(), flat=2.2); ball(1.25, .05, 0, .2, s.brass())
    def helm(s):  # 조타륜
        loop(0, 0, .52, .075, .5, s.oak(), .7); loop(0, 0, .56, .018, .515, s.brass()); loop(0, 0, .45, .015, .515, s.brass()); pin(0, 0, .15, .34, .52, s.oak2(), .03); pin(0, 0, .08, .4, .57, s.brass(), .03); loop(0, 0, .13, .02, .53, s.brass())
        for i in range(8):
            a = TAU * i / 8; P = [(r, w) for r, w in ((.12, .03), (.25, .045), (.32, .03), (.46, .035), (.6, .032), (.66, .05), (.76, .055), (.84, .035), (.86, .001))]; o = spin(P, s.oak(), axis='z', n=10); warp(o, lambda z, y, x: (math.cos(a) * z - math.sin(a) * y, math.sin(a) * z + math.cos(a) * y, x + .46)); pin(math.cos(a) * .52, math.sin(a) * .52, .025, .5, .53, s.brass(), .008, n=10)
    def mast(s):  # 돛대: 활대 둘, 접은 돛, 밧줄 사다리. 밑동이 원점
        spin([(0, .05), (.0, .045), (1.5, .025), (1.62, .02)], s.oak(), axis='y', n=12); [spin([(y, .07), (y + .05, .07)], s.brass(), axis='y', n=12) for y in (.02, .72)]
        for y, w in ((.62, .44), (1.18, .33)):
            tube([(-w, y - .03, 0), (0, y + .02, 0), (w, y - .03, 0)], [.02, .035, .02], s.oak(), 10); prism(spl([(-w * .9, y - .02), (-w * .5, y - .12), (0, y - .15), (w * .5, y - .12), (w * .9, y - .02), (0, y + .02)], 4), .07, s.canvas(), .05); [tube([(w * f, y + .02, .06), (w * f, y - .14, .07)], .012, s.rope(), 6) for f in (-.6, -.2, .2, .6)]
        [tube([(d * .4, .0, .0), (d * .2, .75, .0), (0, 1.45, .0)], .014, s.rope(), 6) for d in (-1, -.55, .55, 1)]; [tube([(-.4 * (1 - y / 1.5), y, 0), (.4 * (1 - y / 1.5), y, 0)], .009, s.rope(), 5) for y in (.16, .32, .48)]
    def flag(s): tube([(0, 0, 0), (0, .36, 0)], .018, s.oak(), 8); prism([(.02, .34), (.16, .37), (.3, .33), (.42, .35), (.42, .13), (.3, .1), (.16, .14), (.02, .12)], .025, s.canvas(), .01)
    def stay(s): tube([(.0, 1.96, 0), (-.25, 1.78, 0), (-.55, 1.64, 0), (-.85, 1.58, 0), (-1.15, 1.6, 0)], .016, s.rope(), 6); tube([(-1.15, 1.45, 0), (-1.82, .1, 0)], .014, s.rope(), 6)  # 두 돛대를 잇는 밧줄
    def extra(s): return dict(stay=s.stay, helm=s.helm, mast=s.mast, flag=s.flag)
EXPO = 1.3
PARTS = Pirate().parts()
