"""청자: 비색 유약과 상감한 학과 구름, 은테. 총 가운데의 빈 자리에 작은 향로가 앉아 향을 피운다"""
from hero_base import *
from hero_art import cranes
class Celadon(Theme):
    def glaze(s): A, W, H = cranes(); return mat('glaze', '#9fcbb5', .12, 0, dirt=.45, dc='#356354', coat=1, img=(A, -6.35, .95, W), vein=('#79a891', 7, .012, 0), wear='#cfe3d6', wk=.5)
    plain = lambda s: mat('plain', '#98c6ae', .12, 0, '#7fb39a', 2, dirt=.55, dc='#2c574a', coat=1, vein=('#6f9f88', 8, .012, 0), wear='#cfe3d6', wk=.7)
    carve = lambda s: mat('carve', '#d3eadd', .2, 0, '#b4d6c5', 4, dirt=.6, dc='#274a3e', coat=1)
    trim = lambda s: mat('silver', '#dde2e2', .26, 1, '#bfc7c7', 5, wear='#ffffff', wm=1, dirt=.8, dc='#232b2b')
    frame = plain; dark = lambda s: mat('dark', '#1d2b26', .6, 0, dirt=.3)
    def scroll(s, z, y, r, x, m=None, d=1):  # 도드라진 덩굴
        tube([(z + d * math.cos(a) * r * (1 - a / 11), y + math.sin(a) * r * (1 - a / 11), x) for a in np.linspace(0, 8.5, 15)], [.022] * 12 + [.02, .016, .01], m or s.carve(), 6, 3); tube([(z + d * r, y, x), (z + d * r * 1.3, y - r * .7, x), (z + d * r * 2.1, y - r * .9, x)], [.022, .018, .006], m or s.carve(), 6, 4)
    def shell(s, p, t, k):
        P = pol(p); a, b, c, d = P.bounds
        if k == 'grip': P = pol(rnd(p, .14)); slab(P, t, s.plain(), .13); slab(hband(P, b - .1, b + .1, -.04), t + .02, s.trim(), .04); s.scroll(.36, -1.72, .17, t); s.scroll(.02, -1.05, .11, t, d=-1); frame(P.intersection(sbox(-9, -2.25, 9, -.75)).buffer(-.1), .02, t + .012, s.carve(), .008, 0)
        elif k == 'pframe': g = pol(rnd(p, .1)); slab(g, t, s.plain(), .1); slab(hband(g, b - .1, b + .1), t + .02, s.trim(), .04); s.scroll(.42, -1.7, .16, t); s.scroll(-.05, -1.1, .13, t, d=-1); slab(hband(g, -.22, -.14), t + .02, s.trim(), .02)
        elif k == 'mag': g = pol(rnd(p, .1)); slab(g, t, s.plain(), .09); frame(g.buffer(-.16), .03, t + .015, s.carve(), .01, 0); tube([(-2.25, -3.0, t), (-2.2, -2.5, t), (-1.95, -2.1, t), (-2.1, -1.6, t)], .024, s.carve(), 6); [ball(z, y, t, .06, s.carve(), (1.3, .8, .5), 10) for z, y in ((-2.35, -2.6), (-2.0, -2.45), (-1.85, -2.0), (-2.25, -2.05), (-2.0, -1.65), (-2.3, -1.75))]
        elif k in ('slide', 'mbar'): slab(P, t, s.glaze(), .1); [slab(band(P, z, z + .1), t + .025, s.trim(), .03) for z in (a - .02, c - .13)]; s.scroll(a + .5, .3 if k == 'slide' else .15, .14, t); slab(hband(P, b, b + .07), t + .02, s.trim(), .02); (k == 'slide') and [box(-.05 - i * .13, .02 - i * .13, .08, .48, t - .02, t + .025, s.carve(), .01) for i in range(4)]
        elif k == 'hilt': slab(pol(rnd(p, .08)), t, s.plain(), .12); [slab(band(P, z, z + .1), t + .03, s.trim(), .03) for z in (-.72, .92)]; s.scroll(.3, .05, .13, t); s.scroll(-.25, .05, .13, t, d=-1)
        elif k == 'pump': loft([[a, -.3, .4, .4], [0, -.3, .47, .44], [c, -.3, .4, .4]], s.plain(), 3); [slab(rnd([(z, .16), (z + .12, .16), (z + .12, -.78), (z, -.78)], .12), .42, s.trim(), .06) for z in (a, c - .12)]; s.scroll(-.35, -.3, .16, .43); s.scroll(.35, -.3, .16, .43, d=-1)
        elif k == 'well': slab(p, t, s.plain(), .07); slab(hband(p, -1.36, -1.2), t + .05, s.trim(), .04); s.scroll(-2.2, -.85, .14, t)
        elif k == 'recv': slab(pol(rnd(p, .08)).difference(s.hollow()), t + .02, s.plain(), .07)
        else: slab(p, t, s.plain(), .08)
    def hollow(s): return Polygon(spl([(-2.78, .55), (-2.62, .2), (-2.66, -.16), (-2.42, -.44), (-1.95, -.5), (-1.55, -.36), (-1.4, .02), (-1.5, .36), (-1.36, .66), (-1.7, .74), (-2.1, .7), (-2.5, .74)], 5))
    def device(s):
        h = s.hollow(); slab(h.buffer(.05), .1, s.dark(), .01); ringslab(h.buffer(.075), h.buffer(-.01), .43, s.trim(), .03); [slab(band(RECV, z, z + .1), .41, s.trim(), .04) for z in (-3.03, .42)]
        pin(-.62, .42, .1, .3, .42, s.trim(), .04); pin(-.62, -.1, .07, .3, .42, s.trim(), .03); s.scroll(-.95, .36, .15, .38, d=-1); s.scroll(-.2, .45, .13, .38); s.scroll(-.2, -.12, .13, .38); s.scroll(-1.05, -.2, .1, .38); slab([(-1.3, .16), (.4, .2), (.4, .24), (-1.3, .2)], .385, s.trim(), .008); rod(-2.3, -1.86, .16, s.plain(), y=-.5) if 0 else spin([(-.55, .34), (-.45, .3), (-.4, .22)], s.trim(), c=-2.08, axis='y')
    def fore(s, L):
        loft([[-L, .12, .56, .36], [-L + .25, .12, .66, .43], [-.3, .14, .72, .45], [0, .14, .7, .43]], s.glaze(), 2.7); [slab(rnd([(z, .84 + e), (z + w, .84 + e), (z + w, -.6 - e), (z, -.6 - e)], .1), .42, s.trim(), .07) for z, w, e in ((-L - .02, .14, -.06), (-.13, .13, .02))]; slab([(-L + .1, -.68), (-.1, -.68), (-.1, -.46), (-L + .1, -.46)], .34, s.trim(), .04)
    def fs(s): post(s.trim(), s.trim()); 
    def stock(s): rod(.5, 1.2, .26, s.trim(), y=.3); [ring(z, .1, .3, .07, s.trim(), y=.3) for z in (.6, .78, .96)]; P = pol(rnd([(1.05, .58), (1.4, .7), (2.86, .86), (2.95, .74), (2.95, -.98), (2.74, -1.06), (2.2, -.72), (1.75, -.24), (1.05, -.06)], [.05, .2, .08, .08, .1, .1, .5, .4, .05])); A, W, H = cranes(); gl = mat('glaze2', '#9fcbb5', .12, 0, dirt=.45, dc='#356354', coat=1, img=(A, .35, .93, W), vein=('#79a891', 7, .012, 0), wear='#cfe3d6', wk=.5); slab(P, .27, gl, .13); slab(band(P, 2.78, 3.2), .28, s.trim(), .08); slab(band(P, .9, 1.13), .28, s.trim(), .06)
    def stocks(s): rod(.5, 1.0, .24, s.trim(), y=.3); P = pol(rnd([(.8, .54), (1.2, .64), (2.1, .76), (2.14, -.66), (1.95, -.72), (1.45, -.2), (.8, -.04)], [.05, .2, .08, .08, .1, .3, .05])); slab(P, .24, s.plain(), .11); slab(band(P, 1.98, 2.3), .25, s.trim(), .07); s.scroll(1.6, .25, .17, .24)
    def muz(s): brake(s.plain(), s.dark()); ring(1.0, .1, .29, .09, s.trim()); ring(0, .16, .28, .05, s.trim())
    def drum(s): slab([(-2.7, -.8), (-1.5, -.8), (-1.5, -1.5), (-2.7, -1.5)], .25, s.trim()); spin([(0, .98), (.35, .98), (.5, .9), (.58, .7), (.6, 0.001)], s.plain(), y=-2.1, c=-2.1, axis='x', n=56); loop(-2.1, -2.1, .9, .035, .52, s.trim()); [s.scroll(-2.1 + math.cos(a) * .52, -2.1 + math.sin(a) * .52, .15, .57, d=(-1) ** i) for i, a in enumerate(np.linspace(0, TAU, 7)[:-1])]; loop(-2.1, -2.1, .24, .03, .6, s.trim())
    def ears(s): prism(spl([(-.34, .95), (.34, .95), (.36, 1.2), (.24, 1.34), (.27, 1.52), (.08, 1.66), (-.1, 1.62), (-.24, 1.5), (-.2, 1.34), (-.36, 1.2)], 4), .07, s.plain(), .03); loop(0, 1.3, .15, .035, .09, s.trim())
    def blade(s): P = Polygon(spl([(-1.0, .3), (-2.6, .36), (-4.2, .4), (-5.35, .16), (-4.4, -.2), (-2.6, -.34), (-1.0, -.28)], 6)); slab(P, .09, s.glaze(), .07); ringslab(P.buffer(.03), P.buffer(-.07), .06, s.trim(), .03); s.scroll(-1.5, .04, .13, .1)
    def burner(s):  # 몸통: 둥근 배와 세 굽
        spin([(-.5, .2), (-.5, .27), (-.42, .27), (-.4, .2), (-.34, .22), (-.22, .36), (-.04, .42), (.1, .38), (.17, .3), (.2, .34), (.24, .34), (.24, .2)], s.plain(), axis='y', n=48); [spin([(y, r - .02), (y + .02, r + .012), (y + .04, r - .02)], s.trim(), axis='y', n=48) for y, r in ((.19, .345), (-.42, .27))]; s.scroll(-.05, -.06, .13, .41)
    def lid(s):  # 뚫은 뚜껑과 꼭지
        spin([(0, .33), (.03, .33), (.12, .28), (.2, .17), (.23, .08), (.26, .06), (.3, .1), (.36, .09), (.42, .03), (.46, .001)], s.plain(), axis='y', n=48); [pin(math.sin(a) * .25, .12, .035, math.cos(a) * .25 - .05, math.cos(a) * .25 + .035, s.dark(), .004, n=12) for a in (-1.1, -.55, 0, .55, 1.1)]; [pin(math.sin(a) * .19, .18, .022, math.cos(a) * .19 - .05, math.cos(a) * .19 + .03, s.dark(), .004, n=10) for a in (-.85, -.28, .28, .85)]
    def extra(s): return dict(burner=s.burner, lid=s.lid)
EXPO = 1.25
PARTS = Celadon().parts()
