"""용암굴: 갈라진 현무암 판 사이로 용암이 흐른다. 가운데는 끓는 용암 웅덩이"""
from hero_base import *
class Lava(Theme):
    rock = lambda s: mat('rock', '#3d3735', .8, 0, wear='#8d837d', wk=.7, dirt=.35, dc='#120705', bump=.6, bs=17, mix=tones('#2b2625', '#4c4644', '#6e6764', '#968d86', k=.4, st=(5, 5, 9)))
    rock2 = lambda s: mat('rock2', '#2c2726', .75, 0, wear='#7d746f', wk=.7, dirt=.35, dc='#120705', bump=.6, bs=21, mix=tones('#2e2928', '#4a4443', '#6a6361', '#8c8480', k=.4, st=(6, 6, 8)))
    obs = lambda s: mat('obs', '#1b181b', .2, 0, wear='#7d767c', wk=.7, dirt=.3, coat=.8, mix=tones('#2a262b', '#454046', '#5f585f', '#8f868e', k=.45))
    frame = lambda s: mat('iron', '#2f2928', .5, .6, '#1d1817', 4, wear='#8c7a70', wm=.8, dirt=.5, bump=.3)
    trim = lambda s: mat('trim', '#8a3416', .4, .6, '#5c1f0c', 4, wear='#e08a4a', wm=.8)
    dark = lambda s: mat('dark', '#0d0808', .8, 0, dirt=0)
    def hot(s):  # 틈 가장자리는 검붉고 가운데로 갈수록 노랗다
        def f(nd, L, mth, mixc, ramp, noise, geo, col): c = mixc(ramp(noise(3.2), .35, .6), rgb('#e0480a'), rgb('#ff7a16')); return mixc(ramp(noise(4.1, 3.), .56, .74), c, rgb('#ffb834'))
        return mat('hot', '#ff7a14', .5, 0, dirt=.6, dc='#8a1c04', glow=.8, mix=f)
    def molten(s): return mat('hotcore', '#ff7a14', .5, 0, dirt=.5, dc='#d63804', glow=.95, mix=lambda nd, L, mth, mixc, ramp, noise, geo, col: mixc(ramp(noise(5., 5.), .36, .62), rgb('#ff6a10'), rgb('#ffd650')))
    def rocks(s, p, t, size=.42, seed=1, gap=.075, x0=0, skip=None, m=None, tilt=.05):
        q = random.Random(seed)
        for c in cells(p, size, seed, gap):
            P = Polygon(c)
            if skip and skip(P.centroid.x, P.centroid.y): continue
            h = t + q.uniform(-.03, .05); mm = m or (s.rock() if q.random() < .6 else s.rock2())
            facet(c, h + .035, mm, q.randrange(99), max(.17, size * .52), x0, .9, .02)
    def shell(s, p, t, k):
        P = pol(p).buffer(0); In = P.buffer(-.05); sd = sum(map(ord, k)); sz = dict(recv=.54, fore=.6, mag=.5, grip=.4, stock=.55, pframe=.5, slide=.5, mbar=.52, hilt=.42, pump=.55, well=.6).get(k, .4)
        if k == 'fore': loft([[P.bounds[0] + .04, .1, .54, t - .12], [0, .1, .58, t - .12]], s.hot(), 5); a = P.bounds[0]; P = Polygon([(a, .5), (a + .4, .78), (a * .55, .72), (a * .4, .86), (0, .92), (0, -.62), (a * .45, -.6), (a * .6, -.68), (a + .1, -.6)]); s.rocks(P, t, .6, 5, .115); return
        if k == 'stock': slab(In, t - .1, s.hot(), .02); s.rocks(P, t, .8, 12, .035, m=s.obs()); return
        slab(In, t - .1, s.hot(), .02); mg = k in ('mag', 'recv'); c = (-2.08, .1)
        if k == 'mag': P = Polygon([(-2.74, -.8), (-1.46, -.8), (-1.48, -1.8), (-1.62, -2.5), (-1.7, -3.2), (-1.95, -3.32), (-2.5, -3.2), (-3.05, -3.0), (-3.12, -2.75), (-2.9, -2.3), (-2.76, -1.6)])
        s.rocks(P.difference(MultiPoint([c]).buffer(.4)) if k == 'recv' else P, t, sz, sd, .09 if k == 'mag' else .055 if k in ('grip', 'well') else .095)
        if k == 'mag': [tube([(z, -2.95, .05), (z + .02, -3.2 - l * .5, .04), (z, -3.2 - l, .03)], [.05, .035, .045], s.hot()) for z, l in ((-2.05, .16), (-2.42, .3), (-2.7, .1))]
    def device(s):
        q = random.Random(3); pin(-2.08, .1, .42, 0, .34, s.molten(), .1); [rod(z, z + .1, .09, s.trim(), y=.74, x=.3) for z in (.05, .2)]; loop(.02, .4, .12, .05, .4, s.rock()); pin(.02, .4, .09, 0, .39, s.hot())
        for a in np.linspace(0, TAU, 9)[:-1]:  # 웅덩이에서 갈라져 나가는 줄기
            a += .3; tube([(-2.08 + math.cos(a) * d, .1 + math.sin(a) * d * .8 + q.uniform(-.05, .05), .37 - d * .06) for d in (.3, .5, .7, .9)], [.07, .05, .04, .015], s.hot(), flat=.6)
    def well(s): s.shell(WELL, .33, 'well'); slab(hband(WELL, -1.36, -1.22, 0, .05), .4, s.rock(), .04)
    def muz(s): brake(s.trim(), s.hot(), r=.28); rod(-.03, .3, .16, s.hot()); ring(.98, .1, .31, .12, s.frame())
    def fs(s): post(s.rock(), s.trim()); ring(.02, .1, .36, .16, s.rock()); ring(-.05, .1, .27, .1, s.hot())
    def drum(s): slab([(-2.7, -.8), (-1.5, -.8), (-1.5, -1.5), (-2.7, -1.5)], .25, s.rock()); pin(-2.1, -2.1, .9, 0, .5, s.hot(), .05); s.rocks(disc(-2.1, -2.1, .97, 14), .58, .46, 9, .1)
    def blade(s): P = [(-1.0, .36), (-2.2, .5), (-3.6, .46), (-5.35, .1), (-4.3, -.2), (-3.2, -.42), (-1.9, -.36), (-1.0, -.32)]; slab(pol(P), .06, s.hot(), .05); s.rocks(pol(P).difference(Polygon([(-1, -.2), (-3, -.24), (-5.4, .06), (-5.4, -.6), (-1, -.6)])), .13, .5, 4, .06, m=s.obs(), tilt=.02)
    def pool(s): spin([(0.0, .4), (.24, .4), (.3, .37), (.36, .24), (.4, .1), (.41, .001)], s.molten(), axis='x', n=30); [ball(math.cos(a) * r, math.sin(a) * r, .33, .07, s.molten(), n=14) for a, r in ((.5, .2), (2.2, .24), (3.9, .18), (5.2, .25))]
    def plate(s): 
        for i, a in enumerate(np.linspace(0, TAU, 8)[:-1]): a += .25; r = .66 + .07 * (i % 3); w = .3; s.rocks([(math.cos(a - w) * .5, math.sin(a - w) * .47), (math.cos(a + w) * .5, math.sin(a + w) * .47), (math.cos(a + w * .9) * r, math.sin(a + w * .9) * r * .92), (math.cos(a) * r * 1.12, math.sin(a) * r), (math.cos(a - w * .9) * r, math.sin(a - w * .9) * r * .92)], .43, 3, i, 0, .25)
    def extra(s): return dict(pool=s.pool, plate=s.plate)
PARTS = Lava().parts()
