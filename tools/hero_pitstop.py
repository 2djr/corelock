"""피트스톱: 주황과 흰색 경주차 차체, 탄소섬유, 슬릭 타이어. 기관부에 진짜 바퀴가 박혀 있고 그 아래에서 서스펜션이 출렁인다 (컨셉아트 docs/skins/pit3/concept.png의 첫째)"""
import cv2
from PIL import Image, ImageDraw, ImageFont
from hero_base import *
OR, WH, BK, RD = '#f2620f', '#ebe7de', '#1b1c1f', '#c8281e'
EXPO = 1.3  # 게임의 노을빛 아래에서도 주황이 벽돌색으로 죽지 않게
bgr = lambda h: tuple(int(h[i:i + 2], 16) for i in (5, 3, 1))
Q = 200  # 도색 그림의 길이 1당 화소
class Paint:  # 옆에서 비춘 도색. 게임 좌표로 다각형과 글자를 적는다
    def __init__(s, z0, z1, y0, y1, c=OR): s.z0, s.y1, s.w = z0, y1, z1 - z0; s.im = Image.new('RGB', (int(s.w * Q * 2), int((y1 - y0) * Q * 2)), c); s.d = ImageDraw.Draw(s.im)
    def at(s, p): return [((z - s.z0) * Q * 2, (s.y1 - y) * Q * 2) for z, y in p]
    def poly(s, p, c): s.d.polygon(s.at(p), fill=c); return s
    def line(s, p, c=BK, w=.012): s.d.line(s.at(p), fill=c, width=int(w * Q * 2)); return s
    def text(s, z, y, t, h, c=BK):
        f = ImageFont.truetype('/usr/share/fonts/truetype/freefont/FreeSansBoldOblique.ttf', int(h * Q * 2 / .72)); s.d.text(s.at([(z, y)])[0], t, font=f, fill=c, anchor='mm', stroke_width=int(h * 14), stroke_fill=c); return s
    def chips(s, n=70, seed=1):
        r = random.Random(seed); W, H = s.im.size
        for _ in range(n): x, y, l = r.random() * W, r.random() * H, r.uniform(3, 14); s.d.line([(x, y), (x + l, y + r.uniform(-3, 3))], fill=r.choice(['#8d8780', '#c9bfb2', '#4c3a30']), width=r.choice([1, 2, 3]))
        return s
    def img(s): return np.array(s.im.resize((int(s.w * Q), int(s.im.size[1] / 2)), Image.LANCZOS))[..., ::-1], s.z0, s.y1, s.w
def weave(z0, z1, y0, y1):  # 탄소섬유 능직
    q = 143; h, w = int((y1 - y0) * q * 2), int((z1 - z0) * q * 2); y, x = np.mgrid[:h, :w]; c = 11; i, j = x // c, y // c; over = ((i + j) % 4 < 2); f = np.where(over, np.sin((x % c + .5) / c * np.pi), np.sin((y % c + .5) / c * np.pi)); v = np.where(over, 104, 48) * (.55 + .45 * f); a = cv2.GaussianBlur(np.dstack([v * 1.06, v, v * .97]).astype(np.float32), (0, 0), 1.); return np.clip(a, 0, 255).astype(np.uint8), z0, y1, z1 - z0
BUDGET = dict(BUDGET, foreL=1000, foreS=800, coil=420, caliper=70, wing=200, flap=24, stock=420, stocks=360, drum=420)
class Pit(Theme):
    paint = lambda s, n, p: mat('paint' + n, OR, .3, .05, wear='#c9c0b4', wk=.55, dirt=.55, dc='#2a120a', img=p.chips().img(), coat=.6)
    orange = lambda s: mat('orange', OR, .3, .05, wear='#e9c3a6', wk=.6, dirt=.55, dc='#2a120a', coat=.6)
    white = lambda s: mat('white', WH, .34, .03, wear='#8d8a84', wk=.6, dirt=.6, dc='#2b2622', coat=.5)
    carbon = lambda s: mat('carbon', BK, .24, .1, dirt=.3, img=weave(-7, 4, -3.6, 2), coat=1)
    frame = lambda s: mat('black', '#25272b', .42, .5, '#1a1b1e', 4, wear='#7c828a', wm=1, dirt=.5)
    dark = lambda s: mat('dark', '#0c0c0e', .7, 0, dirt=.2)
    chrome = lambda s: mat('chrome', '#b4b8bd', .18, 1, '#8b9097', 4, wear='#f2f5f8', wm=1, dirt=.75, dc='#15130f')
    gun = lambda s: mat('gun', '#5a5e64', .3, 1, '#44484e', 4, wear='#c3c9cf', wm=1, dirt=.7)
    rubber = lambda s: mat('rubber', '#38393c', .8, 0, '#2c2d30', 6, dirt=.4, bump=.35, bs=60)
    tyre = lambda s: mat('tyre', '#222223', .72, 0, '#2d2c2b', 5, wear='#5b5854', wk=.6, dirt=.4, bump=.12, bs=30)
    gold = lambda s: mat('gold', '#d79a22', .3, .35, '#c0861a', 4, wear='#ffdf92', wm=.6, dirt=.6, dc='#2a1605')
    red = lambda s: mat('red', RD, .32, .1, wear='#f0a08e', wk=.6, dirt=.6, coat=.6)
    lamp = lambda s: mat('lamp', '#ff4030', .3, 0, dirt=0, glow=1., gc='#ff2a1c')
    trim = orange
    def bolts(s, P, x, r=.04): [screw(z, y, x, r, s.gun(), z * 3) for z, y in P]
    def slot(s, z, y, x, l=.1, h=.36, k=.16):  # 비스듬한 바람구멍
        p = [(z, y - h / 2), (z + l, y - h / 2), (z + l + k, y + h / 2), (z + k, y + h / 2)]; slab(p, x + .006, s.dark(), .002, x - .02); ringslab(pol(p).buffer(.022, join_style=2), pol(p), x + .03, s.frame(), .008, x - .02)
    def shell(s, p, t, k):
        P = pol(p); a, b, c, d = P.bounds
        if k == 'grip':
            G = pol(rnd(p, .1)); slab(G.intersection(sbox(-9, -9, 9, -.66)), t, s.rubber(), .11); slab(G.intersection(sbox(-9, -.7, 9, 9)), t + .02, s.orange(), .05); slab(hband(G, b - .1, b + .15, -.03, .03), t + .025, s.frame(), .04)
            R = Polygon(rnd([(-.16, -.95), (.22, -.95), (.42, -1.45), (.6, -2.1), (.06, -2.14), (-.1, -1.55)], .08)); ringslab(R.buffer(.03), R, t + .012, s.rubber(), .01); [slab(q, t + .03, s.rubber(), .012) for q in cells(R, .1, 3, .03, .1, 1.)]
        elif k == 'pframe':
            slab(P.intersection(sbox(-9, -.62, 9, 9)), t, s.paint('pf', Paint(-3.8, .8, -.7, 0).poly([(-3.6, -.5), (-2.2, -.5), (-1.9, 0), (-3.6, 0)], WH)), .05); G = pol(rnd(rings(P.intersection(sbox(-9, -9, 9, -.6)))[0], .1)); slab(G, t, s.rubber(), .1); slab(hband(G, b - .02, b + .16, -.03, .03), t + .025, s.frame(), .03)
            R = Polygon(rnd([(-.24, -.95), (.2, -.95), (.42, -1.55), (.6, -2.08), (-.04, -2.08), (-.18, -1.6)], .08)); [slab(q, t + .03, s.rubber(), .012) for q in cells(R, .1, 3, .03, .1, 1.)]; slab(sbox(-3.4, -.42, -2.2, -.22), t + .012, s.carbon(), .01); s.bolts([(-.5, -.3), (-2.0, -.3)], t)
        elif k == 'mag':
            I = Paint(-3.3, -1.3, -3.4, -.7, '#2b2d31').poly([(-3.3, -2.5), (-1.3, -1.72), (-1.3, -2.02), (-3.3, -2.8)], WH).poly([(-3.3, -2.86), (-1.3, -2.08), (-1.3, -2.34), (-3.3, -3.12)], OR); m = mat('mag', '#2b2d31', .36, .55, wear='#8d939a', wm=1, dirt=.6, img=I.chips(40, 4).img(), coat=.2)
            slab(p, t, m, .07); [slab(Polygon([(z, -1.35), (z + .09, -1.35), (z + .03, -2.0), (z - .13, -2.55), (z - .32, -3.0), (z - .42, -3.0), (z - .22, -2.5), (z - .06, -1.95)]), t + .03, m, .02) for z in (-2.5, -2.14, -1.78)]; slab(Polygon([(-3.12, -2.98), (-1.88, -3.22), (-1.94, -3.4), (-3.2, -3.14)]).buffer(.03), t + .06, s.frame(), .05); s.bolts([(-2.95, -3.12), (-2.1, -3.27)], t + .05)
        elif k == 'well': slab(p, t, s.orange(), .05); slab(hband(p, -1.36, -1.16), t + .05, s.chrome(), .04); W = Polygon([(-2.62, -1.02), (-1.5, -1.02), (-1.85, -.66), (-2.3, -.66)]); ringslab(W.buffer(.07), W, t + .05, s.chrome(), .02); slab(W, t + .004, s.dark(), .001); tube([(-2.3, -1.0, t + .02), (-2.05, -.68, t + .02), (-1.8, -1.0, t + .02)], .03, s.chrome(), 8, 1); s.bolts([(-2.66, -.62), (-1.46, -.62)], t + .03)
        elif k in ('slide', 'mbar'):
            I = Paint(a - .1, c + .1, b - .1, d + .1).poly([(a + 1.0, b), (c - 1.2, b), (c - .75, d), (a + 1.5, d)], WH).poly([(a + .5, b), (a + .66, b), (a + 1.16, d), (a + 1.0, d)], WH).poly([(a + .8, b), (a + .9, b), (a + 1.4, d), (a + 1.3, d)], BK)
            if k == 'mbar': I.text((a + c) / 2 + .7, (b + d) / 2 + .02, '06', .42)
            slab(p, t, s.paint(k, I), .07); [s.slot(z, (b + d) / 2 + .02, t, .1, .3, .12) for z in (a + .12, a + .36)]; slab(sbox(a + .1, d - .05, c - .1, d + .05), .16, s.frame(), .02); slab(sbox(a, b, c, b + .09), t + .02, s.carbon(), .02)
            if k == 'slide': [box(-.05 - i * .13, .02 - i * .13, .02, .5, t - .02, t + .03, s.frame(), .012) for i in range(5)]
            slab(band(p, a - .03, a + .07), t + .03, s.gun(), .03)
        elif k == 'hilt': slab(pol(rnd(p, .07)), t, s.rubber(), .1); [slab(q, t + .012, s.rubber(), .01) for q in cells(sbox(-.7, -.14, .85, .2), .1, 2, .02, .1, 1.)]; slab(band(p, .94, 1.3), t + .03, s.orange(), .04); pin(1.1, .02, .1, .1, t + .06, s.chrome())
        elif k == 'pump': slab(rnd(p, .12), t, s.carbon(), .14); [box(z, z + .1, -.66, -.02, t - .06, t + .04, s.rubber(), .025) for z in np.arange(-.62, .6, .19)]; [slab(band(P, z, z + .16), t + .02, s.orange(), .05) for z in (a, c - .16)]; s.bolts([(a + .08, -.3), (c - .08, -.3)], t + .01)
        else: slab(p, t, s.orange(), .06)
    ARCH = [(-2.08, .1)]
    def core(s):
        B = Polygon([(-3.02, .72), (-2.72, .86), (-1.5, .92), (-.2, .92), (.16, .7), (.64, .62), (.64, -.12), (.42, -.42), (-.1, -.6), (-1.3, -.66), (-3.02, -.62)]); I = Paint(-3.1, .8, -.8, 1.1)
        I.poly([(-1.0, -.7), (-1.0, .1), (-.1, .56), (.7, .56), (.7, -.02), (.1, -.42), (-.1, -.7)], WH).poly([(.02, -.44), (.7, .22), (.7, .06), (.18, -.44)], OR).poly([(-.12, -.44), (.7, .42), (.7, .32), (.0, -.44)], RD).poly([(-3.1, -.7), (-2.7, -.7), (-2.5, .2), (-3.1, .1)], WH).text(-.1, .2, '06', .42).line([(-1.0, .56), (.7, .56)]).line([(-.62, -.7), (-.62, .56)]).line([(-1.0, -.12), (.7, -.12)], '#77706a', .008)
        slab(B, .3, s.frame(), .04); W = Polygon(disc(-2.08, .1, .76, 48)); body = B.buffer(-.015, join_style=2).difference(W); slab(body, .37, s.paint('core', I), .05)
        ringslab(W.buffer(.0).intersection(sbox(-9, -9, 9, 9)), Polygon(disc(-2.08, .1, .7, 48)), .385, s.frame(), .015); A = Polygon(disc(-2.08, .1, .9, 48)).difference(Polygon(disc(-2.08, .1, .765, 48))).intersection(Polygon([(-3.05, -.3), (-3.05, 1.5), (-.6, 1.5), (-1.0, .1), (-2.08, .1)])); slab(A.intersection(B.buffer(.03)), .43, s.white(), .035)
        slab(Polygon(disc(-2.08, .1, .72, 40)), .12, s.dark(), 0)
        s.shell(GRIP, .27, 'grip'); guard(s.frame()); trigger(s.gold()); rail(-2.6, -.25, .92, s.frame(), .18, .1)
        prism(rnd([(-1.02, .92), (.06, .92), (-.08, 1.08), (-.82, 1.08)], .04), .3, s.orange(), .03); slab(sbox(-.74, .95, -.22, 1.02), .305, s.dark(), .004)
        w = Polygon(rnd([(-.96, .62), (-.12, .62), (-.02, .84), (-.9, .84)], .04)); ringslab(w.buffer(.035), w, .4, s.gun(), .015); slab(w, .375, s.dark(), .002); box(-.78, -.3, .67, .79, .3, .41, s.chrome(), .02); box(-.2, -.1, .67, .79, .3, .4, s.orange(), .01)  # 약실
        M = sbox(-.94, -.5, -.68, -.22); ringslab(M.buffer(.03), M, .395, s.frame(), .012); slab(M, .372, s.dark(), .001); [box(-.94, -.68, y, y + .018, .3, .385, s.gun(), .002) for y in np.arange(-.48, -.22, .05)]; [box(z, z + .018, -.5, -.22, .3, .387, s.gun(), .002) for z in np.arange(-.92, -.68, .05)]  # 철망
        [s.slot(z, .38 - .0 * i, .37, .05, .3, .05) for i, z in enumerate((-2.98,))]; loop(.44, .02, .1, .03, .4, s.gun()); pin(.44, .02, .07, .3, .4, s.dark()); s.bolts([(.52, .5), (.2, -.3), (-.56, .48), (-.56, -.5), (.32, .44), (-2.92, -.5), (-1.2, -.56), (-2.92, .64)], .37)
        tube([(.4, -.5, 0), (.42, -.66, 0), (.52, -.7, 0)], .045, s.gold()); loop(.56, -.86, .13, .035, .05, s.gold()); rod(.6, .66, .3, s.gun(), y=.25)
    def fore(s, L):
        rod(-L + .02, 0, .2, s.gun()); K = lambda u: -L * (1 - u); I = Paint(-L - .1, .1, -.9, 1.1).poly([(-L * .5, .9), (-L * .36, .56), (0, .56), (0, .9)], WH).poly([(-.62, -.8), (-.36, .5), (0, .5), (0, -.8)], WH)
        slab([(-L, .3), (-L, .56), (-L + .2, .68), (K(.38), .74), (K(.46), .88), (0, .86), (0, .3)], .33, s.paint('fore', I), .06); w = [(K(.52), .62), (K(.94), .6), (K(.9), .78), (K(.55), .8)]; slab(w, .335, s.dark(), .002); [slab([(z, .6), (z + .05, .6), (z + .1, .8), (z + .05, .8)], .35, s.frame(), .006) for z in np.arange(K(.58), K(.9), .16)]
        slab([(K(.16), .7), (K(.4), .76), (K(.42), .84), (K(.18), .76)], .2, s.frame(), .02); rail(K(.46), 0, .87, s.frame(), .18, .1)
        # 탄소섬유 덮개: 앞에서 뾰족하게 시작해 부풀었다가 뒤에서 가라앉는다
        loft([(-L - .04, -.02, .12, .31), (K(.09), .06, .22, .40), (K(.3), .22, .33, .47), (K(.5), .33, .38, .5), (K(.68), .26, .33, .485), (K(.84), .1, .24, .44), (0, .02, .16, .36)], s.carbon(), 2.4, k=44, seg=9)
        q = Polygon([(-.72, -.58), (-.52, .5), (0, .5), (0, -.6)]); slab(q, .4, s.paint('fore', I), .05); [s.slot(z, .1, .4, .07, .5, .12) for z in (-.5, -.33)]; s.bolts([(-.08, .4), (-.08, -.48)], .4)
        slab([(-L, .06), (-L, -.16), (K(.14), -.3), (K(.2), -.1), (-.5, -.1), (-.5, .06)], .26, s.frame(), .03)
        # 서스펜션: 아래 팔, 세운 팔, 받침
        y0, y1 = -.24, -.6; z0, z1 = K(.13), K(.74); tube([(z0, y0, .3), (z1, y1, .3)], .055, s.chrome(), 12, 2); slab(MultiPoint([(z1, y1)]).buffer(.12).union(Polygon([(z1 - .07, y1), (z1 + .07, y1), (z1 + .11, .0), (z1 - .02, .0)])), .38, s.chrome(), .03, .24); tube([(z1, y1, .28), (z1 + .3, -.34, .28), (z1 + .46, -.1, .28)], .045, s.frame())
        for z, y, r in ((z0, y0, .13), (z1, y1, .13)): pin(z, y, r, .2, .4, s.gun(), .02); loop(z, y, r * .72, .02, .4, s.chrome()); pin(z, y, r * .4, .3, .43, s.chrome())
        a, b = Vector((K(.22), -.16, .3)), Vector((K(.7), -.44, .3)); d = b - a; tube([a, b], .05, s.chrome(), 12, 1); tube([b - d * .3, b - d * .04], .1, s.gun(), 14, 1); tube([a, a + d * .12], .1, s.frame(), 14, 1); box(-L + .02, -L + .1, -.1, .5, -.36, .36, s.gun(), .03)
    def coil(s):  # 노란 용수철. 가운데가 0, 길이 1 (게임이 앞뒤로 줄인다)
        n = 7; tube([(-.42 + .84 * i / (n * 8), math.cos(i * TAU / 8) * .125, .3 + math.sin(i * TAU / 8) * .125) for i in range(n * 8 + 1)], .034, s.gold(), 8, 2); [spin([(z, .06), (z, .15), (z + .05, .15), (z + .05, .06)], s.gun(), y=0, x=.3, n=24) for z in (-.48, .43)]
    def fs(s): tube([(-.22, .6, .13), (-.2, 1.02, .13), (-.12, 1.14, .11)], .035, s.frame(), 8, 3); tube([(.12, .62, .13), (-.02, 1.05, .13), (-.12, 1.14, .11)], .035, s.frame(), 8, 3); box(-.26, .1, 1.1, 1.17, -.16, .16, s.frame(), .02); prism([(-.14, 1.12), (-.04, 1.12), (-.06, 1.33), (-.12, 1.33)], .035, s.orange(), .01); prism(rnd([(-.34, .5), (.2, .5), (.14, .7), (-.26, .7)], .04), .2, s.orange(), .03); rod(-.5, .1, .13, s.gun(), y=.5)
    def stock(s, k=1.):
        Z = lambda z: .62 + (z - .62) * k; rod(.5, Z(1.2), .22, s.gun(), y=.27); T = lambda p: [(Z(z), y) for z, y in p]; I = Paint(.5, 3.1, -1.3, .9).poly(T([(1.9, .9), (2.06, -.1), (3.1, -.3), (3.1, .9)]), WH).poly(T([(2.2, -.5), (3.1, -.72), (3.1, -.44), (2.1, -.2)]), OR).poly(T([(.62, .7), (.62, .56), (2.2, .5), (2.2, .62)]), WH)
        P = Polygon(rnd(T([(.72, .6), (1.0, .66), (2.74, .6), (2.9, .4), (2.86, -1.1), (2.44, -1.1), (2.02, -.44), (1.6, -.16), (.72, -.1)]), .05)); H = Polygon(rnd(T([(1.72, -.02), (2.28, -.0), (2.52, -.92), (2.42, -.9), (2.12, -.38)]), .04)); slab(P, .25, s.paint('stock', I), .06); ringslab(H.buffer(.05), H, .275, s.frame(), .02); slab(H, .258, s.carbon(), .01)
        [s.slot(Z(z), .26, .25, .08, .34, .1) for z in (.98, 1.16, 1.34)]; slab(T([(1.52, .1), (2.1, .16), (2.1, .42), (1.62, .42)]), .262, s.carbon(), .015)
        tube([(Z(1.0), -.12, .2), (Z(1.66), -.24, .2), (Z(2.08), -.52, .2), (Z(2.42), -1.0, .2)], .05, s.frame()); pin(Z(2.42), -.98, .1, .1, .31, s.chrome()); s.bolts([(Z(2.62), .3), (Z(.84), .5), (Z(.84), .02), (Z(2.6), -.9)], .25)
        q = rnd(T([(2.8, .56), (3.04, .5), (3.02, -1.02), (2.8, -1.12)]), .06); slab(q, .29, s.rubber(), .07); [box(Z(2.9), Z(2.97), y, y + .062, .2, .305, s.lamp(), .012) for y in np.arange(-.84, .32, .085)]
        for z in (1.95, 2.55): tube([(Z(z), .5, .16), (Z(z + .16), .82, .16)], .045, s.frame(), 8, 1)
    def stocks(s): s.stock(.62)
    def wing(s):  # 뒷날개. 0이 받침 위
        slab([(-.75, .02), (.35, .1), (.42, .16), (-.72, .1)], .34, s.paint('wing', Paint(-1, .8, -.1, .5).poly([(-.2, -.1), (.3, -.1), (.3, .5), (-.05, .5)], WH)), .02); slab(rnd([(-.95, -.04), (-.35, .0), (-.45, .24), (-.72, .22)], .03), .37, s.orange(), .02, .32); slab(rnd([(.05, -.02), (.5, .04), (.62, .42), (.42, .42), (.02, .14)], .03), .38, s.orange(), .02, .32); slab([(.09, .0), (.5, .06), (.53, .14), (.07, .08)], .385, s.white(), .008, .32)
        [tube([(z - .12, -.34, .16), (z + .04, .05, .16)], .045, s.frame(), 8, 1) for z in (-.38, .16)]
    def flap(s): slab(rnd([(-.02, .03), (.3, .06), (.33, .0), (-.02, -.03)], .02), .3, s.red(), .012)
    def pad(s, a, b, y0, y1): box(a, b, y0, y1, -.27, .27, s.rubber(), .05)
    def muz(s):
        w, h = 256, 32; t = np.linspace(0, 1, w)[None, :, None]; C = np.array([[150, 140, 132], [96, 74, 132], [150, 70, 60], [205, 120, 52], [180, 150, 120], [120, 150, 190], [150, 160, 168]], float); i = np.linspace(0, 6, w); a = np.array([np.interp(i, range(7), C[:, k]) for k in range(3)]).T[None].repeat(h, 0).astype(np.uint8)
        brake(mat('ti', '#888888', .22, 1, wear='#e8eef2', wm=1, dirt=.5, img=(a, 0, .6, 1.2)), s.dark(), 1.0, .28); [ring(z, .1, r, l, m) for z, r, l, m in ((.98, .22, .12, s.gun()), (1.08, .33, .07, s.chrome()), (1.17, .27, .06, s.gun()), (1.24, .34, .07, s.chrome()))]
    def ears(s): prism(rnd([(-.42, .95), (.3, .95), (.24, 1.36), (.12, 1.62), (-.06, 1.62), (-.14, 1.36)], .06), .06, s.orange(), .025); slab([(.0, 1.14), (.14, 1.14), (.1, 1.44), (.0, 1.44)], .066, s.dark(), .002); tube([(-.42, .98, 0), (-.3, 1.26, 0), (-.08, 1.42, 0)], .035, s.frame(), 8, 4)
    def tread(s, z, y, r, x0, x1, m):  # 타이어 하나. 바깥 옆면이 x1
        return spin([(x0, r * .66), (x0, r * .93), (x0 + .03, r * .985), (x0 + .07, r), (x1 - .1, r), (x1 - .045, r * .985), (x1 - .008, r * .93), (x1, r * .84), (x1 - .004, r * .72), (x1 - .03, r * .665), (x0, r * .66)], m, y=y, c=z, axis='x', n=72)
    def rim(s, z, y, r, x, n=7):
        spin([(x - .2, r), (x - .012, r), (x, r * .97), (x - .012, r * .9), (x - .07, r * .87), (x - .2, r * .87)], s.gun(), y=y, c=z, axis='x', n=60); pin(z, y, r * .7, x - .2, x - .13, s.chrome(), .01, n=40); [pin(z + math.cos(a) * r * q, y + math.sin(a) * r * q, r * .035, x - .14, x - .125, s.dark(), .002, n=8) for q in (.46, .58) for a in np.linspace(0, TAU, 13)[:-1]]
        for i in range(n):
            a = TAU * i / n; c, d = math.cos(a), math.sin(a); V = lambda q, w: (z + c * q - d * w, y + d * q + c * w); slab([V(r * .16, r * .11), V(r * .93, r * .055), V(r * .93, -r * .055), V(r * .16, -r * .11)], x - .035, s.gun(), .014, x - .12)
        pin(z, y, r * .24, x - .2, x - .01, s.gun(), .03); pin(z, y, r * .13, x - .1, x + .02, s.red(), .02, n=6); loop(z, y, r * .19, .012, x - .008, s.chrome())
    def wheel(s): s.tread(0, 0, .66, .13, .45, s.tyre()); s.rim(0, 0, .43, .44); [slab([(math.cos(a) * .52, math.sin(a) * .52), (math.cos(a + .5) * .52, math.sin(a + .5) * .52), (math.cos(a + .5) * .56, math.sin(a + .5) * .56), (math.cos(a) * .56, math.sin(a) * .56)], .453, s.gold(), .001, .4) for a in ()]; [slab(Polygon(disc(0, 0, .585, 12, a, a + .5) + disc(0, 0, .55, 12, a, a + .5)[::-1]), .4535, s.gold(), .001, .4) for a in (.5, .5 + math.pi)]
    def caliper(s): P = Polygon(disc(0, 0, .37, 16, -.62, .62) + disc(0, 0, .22, 16, -.62, .62)[::-1]); slab(P, .435, s.red(), .03, .3); slab(P.buffer(-.045), .442, s.red(), .008, .4); [pin(math.cos(a) * .3, math.sin(a) * .3, .035, .4, .455, s.chrome(), .01, n=12) for a in (-.38, .38)]; slab(sbox(.27, -.08, .33, .08), .446, s.white(), .001, .4)
    def drum(s):  # 눕지 않고 세운 슬릭 타이어 한 짝이 탄창
        slab(MAG[:3] + [(-1.6, -1.6), (-2.7, -1.6)], .25, s.frame()); s.tread(-2.1, -2.12, 1.0, 0, .56, s.tyre()); s.rim(-2.1, -2.12, .66, .54, 8); [slab(Polygon([(-2.1 + z, -2.12 + y) for z, y in disc(0, 0, .885, 16, a, a + .7) + disc(0, 0, .83, 16, a, a + .7)[::-1]]), .562, s.gold(), .001, .5) for a in (.4, .4 + math.pi)]
    def scope(s): scope(s.carbon(), s.orange(), s.glass()); ring(-2.4, .3, .4, .12, s.white(), 1.52); ring(-1.6, .3, .4, .12, s.white(), 1.52)
    def mframe(s): super().mframe(); rod(-6.7, -6.15, .27, s.chrome(), y=.2); slab([(-1.9, -.56), (-1.0, -.56), (-.2, .3), (.1, .56), (-1.0, .56), (-1.9, .1)], .285, s.white(), .01); slab([(-1.86, -.5), (-1.2, -.5), (-.9, -.18), (-1.86, -.18)], .295, s.carbon(), .01); [s.slot(z, .3, .28, .08, .3, .1) for z in (-.1, .06)]; s.bolts([(-1.8, .48), (-1.0, .4), (.2, -.4)], .285)
    def cyl(s):
        rod(-1.86, -.84, .54, s.tyre(), y=-.05, b=.08); spin([(-1.88, .3), (-1.88, .44), (-1.84, .46)], s.gun(), y=-.05)
        for i in range(6): a = i * TAU / 6 + .5; rod(-1.9, -1.86, .11, s.dark(), y=-.05 + math.cos(a) * .36, x=math.sin(a) * .36); rod(-.9, -.8, .1, s.gold(), y=-.05 + math.cos(a) * .36, x=math.sin(a) * .36); slab([(-1.7, -.05 + math.cos(a) * .52 - .03), (-1.05, -.05 + math.cos(a) * .52 - .03), (-1.05, -.05 + math.cos(a) * .52 + .03), (-1.7, -.05 + math.cos(a) * .52 + .03)], .1, s.dark(), .001) if 0 else None
        ring(-1.06, .4, .56, .09, s.orange(), y=-.05); ring(-1.74, .4, .56, .06, s.white(), y=-.05)
    def blade(s):
        P = Polygon(rnd([(-1.0, .3), (-1.6, .42), (-4.2, .46), (-5.35, .02), (-4.7, -.2), (-3.2, -.36), (-1.0, -.3)], [.02, .1, .2, .01, .2, .3, .02])); slab(P, .085, s.carbon(), .07); e = P.difference(pol([(z, y + .13) for z, y in P.exterior.coords])).intersection(sbox(-9, -9, 9, .1)); slab(e, .05, s.chrome(), .03); I = Paint(-5.4, -.9, -.5, .6).poly([(-3.4, -.5), (-2.9, -.5), (-2.3, .6), (-2.8, .6)], WH)
        slab(P.intersection(Polygon([(-1.0, .5), (-4.4, .6), (-4.0, .22), (-1.0, .12)])), .11, s.paint('blade', I), .03); [slab([(z, -.1), (z + .1, -.1), (z + .16, .06), (z + .06, .06)], .115, s.dark(), .002) for z in (-1.9, -1.7, -1.5)]; s.bolts([(-3.6, .33), (-1.25, .3)], .11, .035)
    def extra(s): return dict(wheel=s.wheel, caliper=s.caliper, coil=s.coil, wing=s.wing, flap=s.flap)
PARTS = Pit().parts()
