"""단청: 뇌록 바탕의 휘와 머리초, 겹처마와 서까래, 놋쇠 장석. 가운데 연꽃이 돈다"""
from hero_base import *
from hero_art import dancheong
class Eaves(Theme):
    def paint(s): A, W, H = dancheong(); return mat('paint', '#2f7f6b', .5, 0, dirt=.6, img=(A, -3.0, .93, W), wear='#6e4a30', wk=.55)
    wood = lambda s: mat('wood', '#96502f', .5, 0, '#6f3522', 5, wear='#cc8d68', stretch=(.3, 1, 3), bump=.3, bs=14, dirt=.6, coat=.15)
    brown = lambda s: mat('brown', '#84462e', .5, 0, '#5f2f1e', 5, wear='#bd8058', stretch=(.3, 1, 3), bump=.3, bs=14, dirt=.6)
    frame = wood; brass = lambda s: mat('brass', '#c29a4c', .32, 1, '#9b7734', 5, wear='#f0d692', wm=1, dirt=.75, dc='#241505')
    trim = brass; dark = lambda s: mat('dark', '#1a100c', .7, 0, dirt=.3); navy = lambda s: mat('navy', '#2b3f55', .6, 0, '#1d2d40', 4, wear='#6f8aa3')
    green = lambda s: mat('green', '#2c6f60', .5, 0, '#1f5449', 5, wear='#7fc0a8', dirt=.7); red = lambda s: mat('red', '#a33a2c', .5, 0, '#7f2a20', 5, wear='#e0a08a', dirt=.6)
    def fit(s, p, y0, y1, t, z=()):  # 놋쇠 장석: 가장자리가 꽃잎처럼 파였다
        P = pol(p).buffer(.03, join_style=2); a, b, c, d = P.bounds; n = max(2, int((c - a) / .3)); e = [(a + (c - a) * i / (2 * n), (y1 if i % 2 else y1 - .12)) for i in range(2 * n + 1)]; g = P.intersection(Polygon([(a, y0)] + spl(e, 4, False) + [(c, y0)])); slab(g, t, s.brass(), .02); g = P.intersection(sbox(a, y0, c, y1 - .13)); rivets([((q[0]), (y0 + y1) / 2 - .08) for q in [((a + c) / 2 - .35, 0), ((a + c) / 2 + .35, 0)] if P.contains(sbox(q[0] - .05, (y0 + y1) / 2 - .13, q[0] + .05, (y0 + y1) / 2 - .03))], t, .05, s.brass())
    def shell(s, p, t, k):
        P = pol(p); a, b, c, d = P.bounds
        if k == 'grip': P = pol(rnd(p, .08)); slab(P, t, s.wood(), .1); s.fit(P, b - .1, b + .3, t + .025)
        elif k == 'pframe': slab(P.intersection(sbox(-9, -.56, 9, 9)), t, s.paint(), .03); slab(hband(P, -.6, -.5), t + .03, s.brass(), .02); G = P.intersection(sbox(-9, -9, 9, -.58)); slab(G, t, s.wood(), .1); s.fit(G, b - .1, b + .28, t + .025)
        elif k == 'mag': slab(p, t, s.wood(), .06); [slab(Polygon([(z, -1.3), (z + .035, -1.3), (z - .02, -2.0), (z - .28, -3.0), (z - .32, -3.0), (z - .06, -2.0)]), t + .004, s.dark(), .002) for z in (-2.4, -2.05, -1.75)]; slab(hband(p, -1.55, -1.3), t + .025, s.paint(), .02); s.fit([(-2.8, -1.72), (-1.45, -1.72), (-1.45, -1.5), (-2.8, -1.5)], -1.75, -1.5, t + .05); s.fit(p, -3.5, -2.72, t + .05)
        elif k in ('slide', 'mbar'):
            slab(p, t - .03, s.paint(), .03); [slab(hband(p, y, y + .1), t + .03, s.brown(), .035) for y in (d - .1, b)]; [slab(band(P, z, z + .14), t + .05, s.brass(), .03) for z in (a - .02, a + .9)]
            if k == 'slide': [box(-.05 - i * .13, .02 - i * .13, .05, .5, t - .02, t + .03, s.brass(), .01) for i in range(4)]
            else: s.roof(a + .2, -2.2, d - .02, .32)
        elif k == 'hilt': slab(P, t, s.wood(), .1); [slab(band(P, z, z + .14), t + .03, s.brass(), .03) for z in (-.7, .1, .95)]; slab(band(P, -.5, .05), t + .012, s.paint(), .02)
        elif k == 'pump': loft([[a, -.28, .42, .4], [c, -.28, .42, .4]], s.paint(), 2.4); [slab(rnd([(z, .16), (z + .16, .16), (z + .16, -.78), (z, -.78)], .1), .43, s.brass(), .06) for z in (a, c - .16)]; [box(a + .16, c - .16, y, y + .1, .3, .43, s.brown(), .03) for y in (-.12, -.5)]
        elif k == 'well': slab(p, t, s.paint(), .04); slab(hband(p, -1.36, -1.2), t + .05, s.brass(), .03)
        else: slab(p, t, s.paint(), .04)
    def roof(s, z0, z1, y, x):  # 겹처마: 휘어 오른 마루 밑에 서까래가 두 줄
        n = int((z1 - z0) / .21); m = (z0 + z1) / 2; up = lambda z: .2 * (abs(z - m) / (z1 - m)) ** 2.6
        for i in range(n):
            z = z0 + .1 + (i + .5) * (z1 - z0 - .2) / n; e = up(z) * .7
            slab([(z - .062, y - .12 + e), (z + .062, y - .12 + e), (z + .062, y + .2 + e), (z - .062, y + .2 + e)], x + .06, s.green(), .02); slab([(z - .05, y - .1 + e), (z + .05, y - .1 + e), (z + .05, y - .0 + e), (z - .05, y - .0 + e)], x + .09, s.red(), .015)
        Z = np.linspace(z0 + .04, z1 - .04, 12); prism([(z, y - .06 + up(z) * .7) for z in Z] + [(z, y + .22 + up(z) * .7) for z in Z[::-1]], x - .02, s.navy(), .01)
        for (t, x1, h, m_) in ((.17, x + .17, .06, s.brown()), (.27, x * .75, .07, s.wood()), (.37, .13, .1, s.wood())):
            Z = np.linspace(z0 - .04, z1 + .04, 15); V = [(z, y + t + up(z)) for z in Z]; prism([(z, q - h) for z, q in V] + [(z, q + h) for z, q in V[::-1]], x1, m_, .03)
    def core(s):
        super().core(); [slab(hband(RECV, y, y + .13), .41, s.brown(), .045) for y in (.8, -.62)]; slab(band(RECV, -2.6, 1), .39, s.paint(), .03) if 0 else None; box(-1.45, .55, .33, .43, .3, .4, s.brown(), .03); box(-3.0, -2.7, .33, .43, .3, .4, s.brown(), .03)
        slab(band(RECV, -3.03, -2.85), .43, s.brass(), .04); slab(band(RECV, .38, .7), .4, s.brass(), .04); [prism(rnd([(z, .95), (z + .3, .95), (z + .42, 1.12), (z + .3, 1.1), (z + .05, 1.0)], .03), .3, s.brass(), .02) for z in (.12,)]
    def device(s): pin(-2.08, .1, .66, 0, .4, s.green(), .02, n=56); loop(-2.08, .1, .69, .06, .47, s.brass(), n=56); loop(-2.08, .1, .58, .018, .42, s.brass())
    def fore(s, L):
        loft([[-L, .12, .34, .4], [-L + .2, .12, .38, .43], [0, .12, .4, .43]], s.paint(), 2.1); [ring(z, .1, .42, .12, s.brass(), y=.12) for z in (-L - .01, -.14)]; ring(-L + .14, .1, .4, .1, s.green(), y=.12)
        slab([(-L + .1, -.2), (0, -.2), (0, -.62), (-L + .1, -.62)], .3, s.brown(), .05); [box(z, z + .1, -.72, -.6, -.3, .3, s.wood(), .02) for z in np.arange(-L + .14, -.1, .18)]; slab([(-L + .06, .42), (0, .42), (0, .66), (-L + .06, .66)], .24, s.wood(), .05); s.roof(-L + .06, -.02, .5, .36)
    def fs(s): post(s.brass(), s.red())
    def stock(s):
        rod(.5, 1.3, .2, s.navy(), y=.32); [ring(z, .1, .24, .08, s.brass(), y=.32) for z in (.62, 1.0)]; slab([(1.15, .4), (2.74, .5), (2.74, .02), (1.15, .06)], .25, s.paint(), .04); slab(rnd([(1.05, .42), (1.1, .74), (1.35, .86), (2.62, .92), (2.78, .84), (2.74, .4)], .06), .3, s.wood(), .12)
        slab([(1.15, .1), (2.7, .06), (2.7, -.08), (1.15, -.06)], .27, s.brown(), .04); slab(rnd([(1.2, -.05), (1.75, -.1), (1.95, -.3), (2.4, -.42), (2.6, -.3), (2.6, -.5), (2.3, -.6), (1.85, -.5), (1.6, -.28), (1.2, -.24)], .05), .14, s.brass(), .04); slab([(2.52, .8), (2.8, .84), (2.8, -1.0), (2.6, -1.04)], .27, s.paint(), .04); s.pad(2.78, 2.98, -1.08, .86)
    def pad(s, a, b, y0, y1): slab(rnd([(a, y0), (b, y0), (b, y1), (a, y1)], .08), .29, s.navy(), .07); box(a - .05, a + .03, y0 + .03, y1 - .03, -.3, .3, s.brass(), .02)
    def stocks(s): rod(.5, 1.0, .2, s.navy(), y=.32); slab([(.8, .5), (1.95, .6), (1.95, -.6), (1.7, -.55), (1.3, .0), (.8, .05)], .22, s.paint(), .04); slab(rnd([(.75, .45), (.8, .7), (1.95, .82), (1.95, .55)], .05), .27, s.wood(), .1); s.pad(1.94, 2.12, -.72, .78)
    def muz(s): brake(s.wood(), s.dark()); ring(1.0, .1, .29, .1, s.brass()); ring(.0, .16, .285, .07, s.brass())
    def drum(s): slab([(-2.7, -.8), (-1.5, -.8), (-1.5, -1.5), (-2.7, -1.5)], .25, s.wood()); pin(-2.1, -2.1, .96, 0, .6, s.red(), .05, n=56); [rivets([(-2.1 + math.cos(a) * r, -2.1 + math.sin(a) * r) for a in np.linspace(0, TAU, 25)[:-1]], .6, .035, s.brass()) for r in (.9,)]; loop(-2.1, -2.1, .8, .03, .6, s.brass()); pin(-2.1, -2.1, .78, .3, .61, s.green(), .02, n=48); s.petals(-2.1, -2.1, .62, 1.05)
    def petals(s, z, y, x, k):
        pink = mat('petal', '#e8686a', .45, 0, '#cf4a50', 3, wear='#ffd9c4', wk=1.3, dirt=.7, dc='#5c1418', coat=.3); rose = mat('petal2', '#f7a898', .45, 0, '#ea7f78', 3, wear='#fff0e0', wk=1.2, dirt=.6, dc='#7a2024', coat=.3)
        for n, r, h, m, w in ((9, .47, .02, pink, .15), (9, .33, .07, rose, .115), (7, .2, .11, pink, .085)):
            for i in range(n):
                a = TAU * (i + (.5 if n == 9 and r < .4 else 0)) / n; q = [(0, -.03), (.35, -w * 1.0 / r * .5), (.72, -w / r * .55), (1, 0), (.72, w / r * .55), (.35, w / r * .5), (0, .03)]; P = [(z + (math.cos(a) * u - math.sin(a) * v) * r * k, y + (math.sin(a) * u + math.cos(a) * v) * r * k) for u, v in spl(q, 4)]
                o = prism(P, x + h, m, .015, x + h - .05); warp(o, lambda Z, Y, X: (Z, Y, X + .1 * k * (math.hypot(Z - z, Y - y) / (r * k)) ** 2 - .02 * 0))
        pin(z, y, .1 * k, x, x + .17, s.brass(), .04); rivets([(z + math.cos(a) * .055 * k, y + math.sin(a) * .055 * k) for a in np.linspace(0, TAU, 7)[:-1]], x + .165, .018, s.brass())
    def lotus(s): s.petals(0, 0, .42, 1.12)
    def blade(s): st = mat('steel', '#c3c7c6', .28, 1, '#9da3a3', 5, wear='#ffffff', wm=1, dirt=.4); P = [(-1.0, .3), (-4.0, .34), (-5.35, .12), (-4.5, -.2), (-1.0, -.3)]; slab(P, .07, st, .06); slab([(-1.0, .24), (-3.6, .27), (-3.9, .12), (-3.6, -.1), (-1.0, -.22)], .1, s.paint(), .02); ringslab(Polygon([(-1.0, .27), (-3.65, .3), (-4.0, .12), (-3.65, -.13), (-1.0, -.25)]), Polygon([(-.9, .22), (-3.6, .25), (-3.86, .12), (-3.6, -.08), (-.9, -.2)]), .125, s.brass(), .015)
    def extra(s): return dict(lotus=s.lotus)
PARTS = Eaves().parts()
