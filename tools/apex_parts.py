# 초월 총의 조각마다 두께를 정한다. 좌표는 1672폭 사진의 픽셀, 두께와 길이는 게임 단위
def moon(o):
    np, cv2, uu, vv, poly, blur, dist, lift, M = [o[k] for k in ('np', 'cv2', 'uu', 'vv', 'poly', 'blur', 'dist', 'lift', 'masks')]
    full = lambda h: np.full(uu.shape, h, np.float32)
    def curve(x, ks): return np.interp(x, [k[0] for k in ks], [k[1] for k in ks]).astype(np.float32)
    def plate(m, h, r=.05, e=.3): d = np.clip(dist(m) / 150 / r, 0, 1); return h * (e + (1 - e) * np.sqrt(1 - (1 - d) ** 2))  # 가장자리가 둥근 판
    Y = lift(uu, vv, .4)[0]; ax = 602 - 44.4 / 153 * (uu - 47)  # 총열의 가운데 줄
    # ---- 몸통 ----
    T = curve(Y, [(-.95, .16), (-.68, .24), (-.52, .36), (-.26, .47), (.34, .48), (.44, .44), (.8, .27), (.95, .2)])
    rec = np.clip((uu - 850) / 30, 0, 1); T = T * (1 - rec) + curve(Y, [(-.95, .2), (-.6, .34), (-.5, .4), (.5, .42), (.75, .32), (.95, .2)]) * rec
    for q in ([(526, 398), (536, 385), (600, 363), (612, 364), (618, 372), (612, 382), (545, 407), (530, 406)], [(634, 358), (645, 346), (705, 329), (716, 330), (722, 340), (712, 352), (655, 371), (640, 370)]): T = np.where(poly(q), T - .1, T)  # 덮개의 긴 구멍
    inside = poly([(400, 425), (440, 418), (486, 402), (522, 425), (504, 445), (452, 458), (440, 470), (430, 500), (400, 540), (385, 470)]); T = np.where(inside, .2, T)
    T = np.where(poly([(400, 415), (500, 402), (512, 412), (400, 448)]), .12, T)
    r0 = 165; d = np.hypot(uu - 1098, (vv - 285) * 1.02); k = np.clip((r0 - d) / 6, 0, 1); T = np.where((d < r0) & (vv > ax - 118), T * (1 - k) + .33 * k, T); T = np.where((np.abs(d - 128) < 7) & (vv > ax - 118), .43, T)  # 일식이 든 오목한 접시와 금테
    T = np.where(poly([(1150, 402), (1160, 385), (1240, 360), (1250, 440), (1200, 465), (1140, 480), (1140, 440)]), .13, T); T = np.where(poly([(1172, 384), (1202, 378), (1200, 420), (1185, 446), (1168, 446)]), .06, T)  # 방아쇠울, 방아쇠
    T = np.where(uu > 1335, curve(Y, [(-.6, .1), (-.3, .3), (.1, .34), (.6, .34), (.9, .2)]), T); T = blur(T, 1.6)
    yb = lift(uu, vv, .2)[0]; barrel = M['body'] & (uu < 446) & (np.abs(yb) < .32) & (vv > ax - 48) & (vv < ax + 52) & ~poly([(398, 500), (440, 520), (440, 560), (396, 560)])  # 총열은 게임이 돌려 깎는다. 그림만 남긴다
    b = M['body'] & (uu < 1434) & ~M['stock'] & ~M['grip'] & ~poly([(370, 350), (411, 350), (411, 385), (408, 428), (365, 432)]) & ~(poly([(335, 420), (400, 426), (415, 442), (412, 456), (398, 462), (350, 485), (335, 480)]) & ~barrel)
    b &= ~((uu < 80) & (uu < 45 + (vv - 601) * .19))
    b &= ~(poly([(380, 330), (470, 330), (470, 366), (452, 377), (437, 382), (435, 418), (412, 424), (380, 432)]) | (poly([(392, 512), (433, 512), (426, 556), (392, 562)]) & ~barrel))
    tex = b.copy(); b &= ~(barrel & (uu < 440)) & (uu > 396); start = np.where(uu > 1130, .1, np.where((uu < 480) & (vv < 424), .4, .0)).astype(np.float32)
    arc = poly([(948, 238), (947, 222), (952, 201), (962, 177), (976, 153), (992, 131), (1011, 110), (1030, 96), (1050, 86), (1078, 75), (1100, 70), (1125, 72), (1146, 78), (1130, 82), (1100, 92), (1060, 125), (1062, 320), (1010, 310)]); M['crescT'] = M['crescT'] & arc
    hide = np.zeros_like(b); e = np.ones((9, 9), np.uint8)
    for n in ('crescL', 'crescT', 'crescR', 'shB', 'shT', 'shR', 'eclipse'): hide |= cv2.dilate(M[n].astype(np.uint8), e) > 0
    hide |= (d < 66) | (cv2.dilate(M['mag'].astype(np.uint8), e) > 0)
    parts = [dict(n='body', m=b, tex=tex, T=T, bulge=.05, open=9, start=start, hide=hide, mirror=1, paint=dish(o), lamp=corona(o), bud=(1300, 380))]
    # ---- 가운데에 붙는 조각 ----
    m = M['stock'] & ~poly([(1330, 95), (1378, 100), (1378, 150), (1330, 160)]) & ~poly([(1355, 235), (1388, 235), (1388, 280), (1355, 280)])
    T = plate(m, .4, .3, .5); T = np.where(poly([(1420, 262), (1470, 240), (1520, 240), (1560, 275), (1572, 330), (1555, 345), (1540, 345), (1500, 280), (1470, 268)]), .24, T); T = np.where((uu > 1622) & (vv < 356), np.maximum(T, .4), T)
    parts.append(dict(n='stock', m=m, bulge=.08, open=9, fold=24, T=blur(T, 1.5), start=np.where(uu < 1445, .24, .1).astype(np.float32), bud=(360, 90)))
    m = M['grip']; top = np.clip((385 - vv) / 50, 0, 1); parts.append(dict(n='grip', m=m, bulge=.12, open=13, T=blur(plate(m, .33, .2, .5) * (1 - top) + .4 * top, 1.5), start=(-.3 + .7 * top).astype(np.float32), bud=(200, 60)))
    m = M['mag'] & ~poly([(780, 672), (812, 684), (832, 700), (957, 796), (930, 812), (900, 812), (785, 720)]); T = plate(m, .23, .05, .8); hide = cv2.dilate((M['crescL'] | M['shB']).astype(np.uint8), e) > 0
    m |= poly([(905, 425), (1070, 425), (1062, 470), (895, 470)]) & (M['mag'] | M['crescL']); parts.append(dict(n='mag', m=m, bulge=.04, open=13, T=np.where(M['mag'], T, .23), start=-.2, hide=hide, mirror=1, bud=(260, 60)))
    # ---- 조준기 ----
    ear = poly([(497, 262), (499, 232), (508, 224), (522, 223), (531, 232), (533, 258), (532, 300), (492, 304), (496, 270)]); parts.append(dict(n='fear', m=M['fsight'] & ear, T=full(.1), start=.0, off=.15, bud=(40, 0)))
    m = M['fsight'] & (vv > 288) & ~poly([(490, 280), (536, 280), (536, 292), (496, 300)]) & ~poly([(420, 280), (497, 280), (491, 303), (470, 340), (470, 380), (420, 380)]); T = curve(lift(uu, vv, .3)[0], [(.7, .3), (1.05, .3), (1.2, .16)]); parts.append(dict(n='fbase', m=m, open=9, T=T, start=np.where(uu < 500, .27, -.3).astype(np.float32), bud=(110, 30)))
    ear = poly([(1238, 60), (1246, 54), (1256, 55), (1264, 72), (1264, 84), (1270, 100), (1232, 112), (1238, 96)]); parts.append(dict(n='rear', m=M['rsight'] & ear, T=full(.1), start=.0, off=.15, bud=(36, 0)))
    m = M['rsight'] & (vv > 94) & ~poly([(1180, 40), (1236, 40), (1236, 112), (1180, 118)]) & ~poly([(1236, 60), (1262, 60), (1268, 96), (1236, 108)]); T = curve(lift(uu, vv, .3)[0], [(.7, .3), (.95, .28), (1.15, .2)]); parts.append(dict(n='rbase', m=m, open=9, T=T, start=-.25, bud=(100, 24)))
    # ---- 떠 있는 조각: 안쪽 면 off에서 바깥 면 off + 두께까지 ----
    for n, off, th, bud in (('crescL', .54, .15, (150, 36)), ('crescT', .5, .15, (130, 32)), ('crescR', .5, .13, (110, 28)), ('shR', .5, .1, (60, 16))):
        parts.append(dict(n=n, m=M[n], T=plate(M[n], th, .06, .45), start=.0, off=off, bud=bud))
    for n in ('s3', 's4', 's5', 's6', 'shT'): M[n] = poly([tuple(p) for p in cv2.convexHull(np.stack([uu[M[n]], vv[M[n]]], 1).astype(np.float32))[:, 0]])  # 작은 조각은 깨끗한 윤곽으로
    for n, th, bud in (('s1', .085, (90, 22)), ('s2', .085, (90, 22)), ('s3', .05, (20, 0)), ('s4', .05, (24, 0)), ('s5', .04, (16, 0)), ('s6', .04, (16, 0)), ('shT', .05, (30, 0)), ('shB', .07, (44, 10))):
        parts.append(dict(n=n, m=M[n], T=plate(M[n], th, .06, .35), start=-.06 if th > .06 else .03, bud=bud))
    return parts
def dish(o):  # 일식 뒤의 접시: 보이는 둘레를 빙 돌려 가려진 자리를 채운다
    np, cv2, M0, plate, M, warp, K = [o[k] for k in ('np', 'cv2', 'M0', 'plate', 'masks', 'warp', 'K')]
    def fn(img, box):
        k = np.hypot(M0[0, 0], M0[0, 1]); cx, cy = M0[:, :2] @ np.array([1098, 285.]) + M0[:, 2]; R = int(172 * k); hid = np.zeros_like(M['eclipse'])
        for n in ('crescL', 'crescT', 'crescR', 'shR', 'shB'): hid |= M[n]
        hid |= ~M['body']; hid = warp(cv2.dilate(hid.astype(np.uint8), np.ones((13, 13), np.uint8)).astype(np.float32), K); N = 1440
        pol = cv2.warpPolar(plate.astype(np.float32), (R, N), (cx - .5, cy - .5), R, cv2.WARP_POLAR_LINEAR | cv2.INTER_LINEAR); ok = cv2.warpPolar(hid, (R, N), (cx - .5, cy - .5), R, cv2.WARP_POLAR_LINEAR) < .1; out = pol.copy()
        for r in range(R):
            g = np.nonzero(ok[:, r])[0]
            if len(g) < 20: continue
            b = np.nonzero(~ok[:, r])[0]
            if not len(b): continue
            t = np.searchsorted(g, b); hi, lo = g[t % len(g)], g[t - 1]; dl, dh = (b - lo) % N, (hi - b) % N; L, H = (lo - dl) % N, (hi + dh) % N  # 가장 가까운 두 자리에서 뒤집어 본 무늬
            cl = np.where(ok[L, r][:, None], pol[L, r], pol[lo, r]); ch = np.where(ok[H, r][:, None], pol[H, r], pol[hi, r]); w = (dl / np.maximum(dl + dh, 1))[:, None]; w = np.clip((w - .5) * 2 + .5, 0, 1); out[b, r] = cl * (1 - w) + ch * w
        back = cv2.warpPolar(out, (plate.shape[1], plate.shape[0]), (cx - .5, cy - .5), R, cv2.WARP_POLAR_LINEAR | cv2.WARP_INVERSE_MAP | cv2.INTER_LINEAR)[box]
        yy, xx = np.mgrid[box]; d = np.hypot(xx - cx, yy - cy) / k; a = np.clip((132 - d) / 5, 0, 1)[..., None]; return img * (1 - a) + back * a
    return fn
def corona(o):  # 일식 둘레의 빛과 햇살은 스스로 빛난다
    np, M0 = o['np'], o['M0']
    def fn(img, box):
        k = np.hypot(M0[0, 0], M0[0, 1]); cx, cy = M0[:, :2] @ np.array([1098, 285.]) + M0[:, 2]; yy, xx = np.mgrid[box]; d = np.hypot(xx - cx, yy - cy) / k; v = img.max(2) / 255
        return np.clip((v - .3) / .4, 0, 1) * np.clip((124 - d) / 12, 0, 1)
    return fn
moon_gold = lambda hu, sa, va, ss: ss(16, 24, hu) * ss(62, 50, hu) * ss(.26, .46, sa) * ss(.14, .34, va)
def sun(o):
    np, cv2, uu, vv, poly, blur, dist, lift, M = [o[k] for k in ('np', 'cv2', 'uu', 'vv', 'poly', 'blur', 'dist', 'lift', 'masks')]; S = 1.08
    full = lambda h: np.full(uu.shape, h, np.float32); e = np.ones((9, 9), np.uint8); fat = lambda m: cv2.dilate(m.astype(np.uint8), e) > 0
    def curve(x, ks): return np.interp(x, [k[0] for k in ks], [k[1] for k in ks]).astype(np.float32)
    def plate(m, h, r=.05, e=.3): d = np.clip(dist(m) / 150 / r, 0, 1); return h * (e + (1 - e) * np.sqrt(1 - (1 - d) ** 2))
    Y = lift(uu, vv, .4)[0] / S; step = lambda a, b: np.clip((uu - a) / (b - a), 0, 1)
    # ---- 몸통: 유리 덮개, 총몸, 목 ----
    k1, k2 = step(745, 790), step(1225, 1260)
    T = curve(Y, [(-.68, .12), (-.52, .3), (-.3, .43), (0, .47), (.3, .43), (.45, .32), (.55, .2), (.72, .13)]) * (1 - k1) + curve(Y, [(-1.15, .32), (-.9, .36), (-.5, .41), (.4, .42), (.6, .34), (.75, .2), (1.0, .1)]) * k1
    T = T * (1 - k2) + curve(Y, [(-.95, .08), (-.6, .24), (-.1, .32), (.5, .3), (.8, .14)]) * k2
    T = np.where(poly([(1030, 505), (1055, 492), (1090, 495), (1160, 490), (1166, 560), (1050, 640), (1020, 620), (1030, 560)]), .14, T); T = np.where(poly([(1068, 498), (1096, 492), (1108, 530), (1098, 562), (1078, 562), (1086, 530)]), .07, T)
    b = M['body'].copy(); tex = b | M['barrel'] | poly([(20, 600), (120, 560), (480, 470), (480, 600), (240, 640), (60, 690)]); start = np.where((uu < 505) & (vv > 470), .4, np.where(uu > 1200, .1, .0)).astype(np.float32)
    hide = fat(M['head']) | fat(M['wing']) | fat(M['hand'] & ~M['dial']) | fat((M['dialT'] | M['dialB']) & ~M['dial'])
    parts = [dict(n='body', m=b, tex=tex, T=blur(T, 1.6), bulge=.06, open=5, start=start, hide=hide, mirror=1, lamp=glow(o, 745), bud=(1500, 420))]
    m = M['stock']; T = curve(Y, [(-1.55, .16), (-1.2, .28), (.3, .3), (.55, .24), (.75, .14), (1.1, .06)]); T = np.where((uu > 1612) & (Y > -1.6) & (Y < .75), np.maximum(T, .31), T)
    parts.append(dict(n='stock', m=m, bulge=.06, open=3, fold=9, T=blur(T, 1.5), hide=fat(M['wing']), mirror=1, lamp=glow(o), start=np.where(uu < 1445, .3, .08).astype(np.float32), bud=(420, 110)))
    m = M['grip']; top = np.clip((470 - vv) / 40, 0, 1); parts.append(dict(n='grip', m=m, bulge=.12, open=9, T=blur(plate(m, .34, .2, .5) * (1 - top) + .4 * top, 1.5), start=(-.3 + .7 * top).astype(np.float32), bud=(200, 60)))
    m = M['mag'] & ~poly([(764, 806), (790, 810), (860, 824), (950, 868), (965, 885), (940, 900), (760, 840)]); m |= poly([(842, 540), (1010, 540), (1010, 580), (842, 580)]); parts.append(dict(n='mag', m=m, bulge=.05, open=9, T=blur(plate(m, .29, .12, .45), 1), start=.02, hide=poly([(836, 530), (1016, 530), (1016, 572), (950, 560), (900, 560), (836, 586)]), mirror=1, lamp=glow(o), bud=(260, 60)))
    # ---- 불사조: 머리는 가운데 하나, 갈기는 총몸 양옆을 덮는다 ----
    m = M['head']; hd = plate(m, .31, .3, .12); hd = np.where(uu < 778, np.minimum(hd, .05 + .15 * np.clip((uu - 744) / 34, 0, 1)), hd); low = np.clip((.95 - Y) / .5, 0, 1); T = hd * (1 - low) + (np.maximum(plate(m, .13, .07, .2) + .43, 0)) * low
    parts.append(dict(n='head', m=m, T=blur(T, 1.2), start=(.02 + .43 * np.clip((.8 - Y) / .15, 0, 1)).astype(np.float32), open=1, bulge=.03, lamp=spot(o, 802, 245, 15), bud=(720, 150)))
    # ---- 해시계 ----
    r = np.hypot((uu - 1062) / 122, (vv - 351) / 130); T = np.where(r > .72, .07, .045) + .03 * np.exp(-((r - .8) / .05) ** 2) + .035 * np.exp(-((r - .95) / .05) ** 2)
    parts.append(dict(n='dial', m=M['dial'], T=T.astype(np.float32), start=.05, off=.42, paint=rings(o, 1062, 351, 128, ('hand', 'dialT', 'dialB', 'head', 'wing')), lamp=corona2(o), bud=(260, 60)))
    for n in ('dialT', 'dialB'): parts.append(dict(n=n, m=M[n], T=plate(M[n], .12, .09, .3), start=.02, off=.45, img=o['raw'], bud=(70, 20)))
    parts.append(dict(n='hand', m=M['hand'], T=plate(M['hand'], .1, .09, .4), start=.03, off=.58, open=1, img=o['raw'], bud=(170, 40)))
    # ---- 날개: 위, 가운데, 아래 세 겹이 부채처럼 따로 움직인다 ----
    g4 = lambda ps: poly([(1160 + a / 3, b / 3) for a, b in ps]); up = g4([(0, -30), (1300, -30), (1300, 300), (1045, 350), (960, 440), (870, 500), (700, 512), (530, 552), (440, 560), (330, 600), (240, 560), (170, 700), (100, 900), (0, 900)]); lo = g4([(150, 860), (245, 800), (330, 700), (455, 632), (600, 692), (720, 737), (860, 737), (860, 1300), (60, 1300), (60, 880)])
    root = g4([(100, 320), (170, 320), (230, 420), (200, 520), (250, 620), (230, 740), (180, 840), (30, 830), (30, 760), (140, 700), (150, 620), (80, 590)])
    for n, m, of in (('wingU', M['wing'] & (up & ~lo | root) & ~poly([(1450, 32), (1480, 14), (1509, -1), (1440, -1)]), .46), ('wingM', M['wing'] & fat(~up & ~lo) & ~root, .5), ('wingL', M['wing'] & lo & ~root, .54)):
        parts.append(dict(n=n, m=m, T=blur(plate(m, .06, .08, .35) + np.where(root, .07, 0), 1), start=.02, off=of, open=3, lamp=bright(o, .8, .4), bud=(260, 60)))
    # ---- 총구의 붉은 수정 깃 ----
    for i in range(1, 12):
        m = M[f'f{i}']; parts.append(dict(n=f'f{i}', m=m, T=plate(m, .06, .09, .15), start=.01, off=.04, open=1, img=o['raw'], lamp=bright(o, .6, .55), bud=(44 if i in (1, 5, 6, 8) else 28, 12)))
    for i in (1,): m = M[f'c{i}']; parts.append(dict(n=f'c{i}', m=m, T=plate(m, .13, .1, .02), start=.0, open=1, img=o['raw'], lamp=bright(o, .7, .4), bud=(30, 0)))
    return parts
def at(o, box):  # 원판의 자리 → 사진 좌표
    np = o['np']; Mi = np.linalg.inv(np.vstack([o['M0'], [0, 0, 1]])); y, x = np.mgrid[box] + .5; return Mi[0, 0] * x + Mi[0, 1] * y + Mi[0, 2], Mi[1, 0] * x + Mi[1, 1] * y + Mi[1, 2]
def hsv(o, img): h = o['cv2'].cvtColor(o['np'].clip(img, 0, 255).astype('uint8'), o['cv2'].COLOR_BGR2HSV).astype('float32'); return h[..., 0] * 2, h[..., 1] / 255, h[..., 2] / 255
def glow(o, end=9999):  # 속에서 타는 유리: 노랗고 진한 곳만
    def fn(img, box): h, s, v = hsv(o, img); c = lambda a, b, x: o['np'].clip((x - a) / (b - a), 0, 1); u, w = at(o, box); d = o['np'].hypot(u - 1067, w - 351); return o['cv2'].GaussianBlur(c(.72, .92, v) * c(.62, .8, s) * c(12, 24, h) * c(70, 58, h), (0, 0), 1.2) * .9 * (d > 130) * (u < end) + corona2(o)(img, box)
    return fn
def corona2(o):
    def fn(img, box): h, s, v = hsv(o, img); u, w = at(o, box); d = o['np'].hypot(u - 1067, w - 351); c = lambda a, b, x: o['np'].clip((x - a) / (b - a), 0, 1); return c(.45, .85, v) * c(100, 72, d)
    return fn
def spot(o, x, y, r): return lambda img, box: (lambda u, w: o['np'].clip((r - o['np'].hypot(u - x, w - y)) / 5, 0, 1) * o['np'].clip((hsv(o, img)[2] - .5) / .3, 0, 1))(*at(o, box))
def bright(o, a, k): return lambda img, box: k * o['np'].clip((hsv(o, img)[2] - a) / (1 - a), 0, 1)
def rings(o, x, y, r0, names):  # 둥근 판에서 가려진 자리를 같은 반지름의 무늬로 채운다
    np, cv2, M0, plate, M, warp, K = [o[k] for k in ('np', 'cv2', 'M0', 'plate', 'masks', 'warp', 'K')]
    def fn(img, box):
        k = np.hypot(M0[0, 0], M0[0, 1]); cx, cy = M0[:, :2] @ np.array([x, float(y)]) + M0[:, 2]; R = int((r0 + 14) * k); hid = np.zeros_like(M['body'])
        for n in names: hid |= M[n]
        hid = warp(cv2.dilate(hid.astype(np.uint8), np.ones((11, 11), np.uint8)).astype(np.float32), K); N = 1440
        pol = cv2.warpPolar(plate.astype(np.float32), (R, N), (cx - .5, cy - .5), R, cv2.WARP_POLAR_LINEAR | cv2.INTER_LINEAR); ok = cv2.warpPolar(hid, (R, N), (cx - .5, cy - .5), R, cv2.WARP_POLAR_LINEAR) < .1; out = pol.copy()
        for r in range(R):
            g = np.nonzero(ok[:, r])[0]; b = np.nonzero(~ok[:, r])[0]
            if len(g) < 20 or not len(b): continue
            t = np.searchsorted(g, b); hi, lo = g[t % len(g)], g[t - 1]; dl, dh = (b - lo) % N, (hi - b) % N; L, H = (lo - dl) % N, (hi + dh) % N
            cl = np.where(ok[L, r][:, None], pol[L, r], pol[lo, r]); ch = np.where(ok[H, r][:, None], pol[H, r], pol[hi, r]); w = np.clip((dl / np.maximum(dl + dh, 1) - .5) * 2 + .5, 0, 1)[:, None]; out[b, r] = cl * (1 - w) + ch * w
        return cv2.warpPolar(out, (plate.shape[1], plate.shape[0]), (cx - .5, cy - .5), R, cv2.WARP_POLAR_LINEAR | cv2.WARP_INVERSE_MAP | cv2.INTER_LINEAR)[box]
    return fn
sun_gold = lambda hu, sa, va, ss: ss(12, 22, hu) * ss(64, 52, hu) * ss(.2, .36, sa) * ss(.16, .34, va)
# ---- 레퀴엠: 바로 옆에서 본 그림이라 두께가 사진에 비치지 않는다. 깃털은 한 장씩 따로 떠서 게임이 한 장씩 움직인다 ----
QUILLS = dict(  # 뿌리부터 끝까지의 윤곽(첫 점이 뿌리). p 앞날개의 긴 깃, q 그 위를 덮는 깃, t 개머리판 아래의 깃, r 까마귀의 접은 날개
    p1=[(470, 205), (420, 203), (340, 194), (290, 183), (220, 179), (160, 176), (100, 177), (60, 181), (18, 193), (60, 191), (100, 192), (160, 203), (218, 221), (260, 214), (298, 227), (350, 224), (420, 222)],
    p2=[(500, 234), (400, 220), (280, 224), (200, 231), (130, 240), (80, 254), (34, 273), (80, 262), (130, 259), (200, 265), (260, 273), (320, 255), (356, 260), (440, 247)],
    p3=[(520, 250), (480, 236), (420, 236), (330, 260), (260, 279), (200, 293), (140, 312), (88, 338), (160, 319), (240, 315), (300, 320), (322, 308), (372, 296), (430, 284), (490, 262)],
    p4=[(560, 285), (520, 262), (480, 268), (420, 288), (370, 314), (300, 332), (240, 348), (188, 376), (260, 358), (340, 351), (405, 352), (443, 333), (500, 310)],
    p5=[(590, 305), (540, 296), (470, 322), (430, 348), (400, 364), (340, 386), (307, 404), (380, 388), (450, 370), (493, 350), (550, 325)],
    p6=[(610, 310), (570, 310), (500, 353), (480, 378), (454, 394), (500, 377), (545, 360), (590, 335)], p7=[(630, 325), (600, 330), (550, 368), (510, 390), (472, 409), (540, 397), (590, 385), (625, 350)],
    p8=[(668, 320), (640, 335), (620, 363), (582, 402), (622, 388), (660, 362), (678, 335)], p9=[(705, 325), (680, 322), (655, 353), (627, 388), (662, 372), (692, 346)],
    q1=[(570, 184), (520, 174), (450, 184), (380, 187), (310, 184), (276, 180), (310, 194), (330, 210), (373, 216), (420, 207), (500, 197)], q2=[(615, 200), (560, 188), (480, 198), (420, 208), (354, 217), (400, 232), (460, 234), (500, 228), (560, 217)],
    q3=[(630, 206), (600, 203), (540, 210), (470, 236), (410, 260), (370, 286), (420, 286), (455, 279), (500, 268), (560, 244), (610, 218)], q4=[(645, 215), (590, 223), (520, 253), (480, 288), (450, 323), (430, 355), (475, 342), (510, 327), (540, 302), (580, 272), (625, 240)],
    q5=[(668, 235), (640, 245), (600, 288), (560, 328), (530, 359), (565, 347), (600, 332), (632, 302), (655, 262)], q6=[(690, 262), (665, 266), (640, 278), (613, 308), (600, 338), (593, 374), (620, 352), (642, 336), (663, 312)], q7=[(700, 164), (680, 157), (600, 157), (520, 152), (470, 147), (439, 153), (500, 167), (550, 180), (590, 182), (640, 174)],
    q8=[(720, 278), (690, 270), (660, 300), (640, 330), (650, 330), (675, 320), (668, 358), (694, 335), (715, 318), (724, 300)],
    t1=[(1395, 228), (1390, 250), (1393, 290), (1408, 335), (1430, 385), (1441, 441), (1453, 400), (1454, 360), (1442, 310), (1418, 250)], t2=[(1412, 225), (1430, 262), (1438, 300), (1450, 350), (1458, 399), (1470, 350), (1470, 300), (1452, 255), (1432, 236)],
    t3=[(1368, 250), (1368, 280), (1372, 310), (1388, 365), (1423, 404), (1422, 370), (1402, 330), (1388, 290)], t4=[(1290, 250), (1290, 266), (1310, 297), (1340, 332), (1389, 365), (1392, 330), (1372, 300), (1332, 268)],
    t5=[(1245, 258), (1258, 300), (1310, 337), (1345, 352), (1374, 372), (1362, 345), (1320, 313), (1270, 283)], t6=[(1208, 254), (1212, 272), (1240, 302), (1275, 324), (1313, 336), (1302, 312), (1270, 283), (1230, 263)],
    t7=[(1182, 254), (1193, 268), (1203, 297), (1240, 322), (1282, 340), (1257, 305), (1217, 275)], t8=[(1150, 256), (1163, 287), (1195, 304), (1226, 319), (1207, 290), (1180, 266)], t9=[(1072, 256), (1105, 277), (1135, 290), (1155, 307), (1163, 328), (1175, 300), (1162, 275), (1130, 258)],
    r9=[(1330, 175), (1400, 215), (1425, 242), (1452, 278), (1466, 312), (1478, 343), (1484, 310), (1472, 270), (1447, 235), (1420, 208), (1370, 180)], r8=[(1320, 150), (1380, 195), (1440, 237), (1463, 267), (1478, 292), (1488, 301), (1490, 270), (1478, 235), (1442, 208), (1390, 178)],
    r2=[(1290, 112), (1330, 143), (1400, 177), (1450, 207), (1475, 237), (1494, 258), (1488, 215), (1472, 190), (1430, 165), (1370, 138), (1330, 122)], r1=[(1262, 88), (1300, 112), (1360, 142), (1420, 160), (1457, 165), (1442, 148), (1400, 133), (1330, 106)],
    r3=[(1270, 130), (1300, 160), (1360, 197), (1400, 227), (1438, 247), (1457, 266), (1442, 232), (1412, 205), (1360, 168), (1310, 143)], r5=[(1222, 130), (1245, 150), (1290, 177), (1340, 202), (1388, 220), (1372, 195), (1332, 168), (1290, 148)],
    r4=[(1232, 108), (1268, 125), (1290, 137), (1340, 159), (1383, 169), (1352, 140), (1302, 118), (1270, 110)], r6=[(1160, 112), (1178, 132), (1220, 157), (1270, 184), (1308, 195), (1292, 170), (1252, 145), (1200, 123)], r7=[(1190, 112), (1215, 130), (1250, 143), (1289, 147), (1262, 125), (1222, 114)])
def requiem(o):
    np, cv2, uu, vv, poly, blur, dist, M = [o[k] for k in ('np', 'cv2', 'uu', 'vv', 'poly', 'blur', 'dist', 'masks')]; gun = M['gun']; full = lambda h: np.full(uu.shape, h, np.float32); PX = 128
    def curve(x, ks): return np.interp(x, [k[0] for k in ks], [k[1] for k in ks]).astype(np.float32)
    def plate(m, h, r=.05, e=.3): d = np.clip(dist(m) / PX / r, 0, 1); return h * (e + (1 - e) * np.sqrt(1 - (1 - d) ** 2))
    dark = lambda m, k: lambda img, box: img * (1 - (1 - k) * np.clip(cv2.GaussianBlur(o['warp'](m.astype(np.float32), o['K'])[box], (0, 0), 2), 0, 1)[..., None])
    Q = {n: poly(p) & gun for n, p in QUILLS.items()}; J = dict(start=9.)
    crow = gun & (poly([(990, 140), (990, 100), (1040, 40), (1500, 30), (1520, 350), (1484, 345), (1462, 306), (1440, 262), (1424, 246), (1398, 224), (1388, 222), (1340, 205), (1306, 197), (1270, 190), (1230, 184), (1178, 184), (1176, 164), (1140, 156), (1120, 168), (1100, 172), (1060, 130)]) | Q['r9'] | Q['r8'])
    claw = gun & poly([(1100, 176), (1112, 170), (1128, 172), (1146, 157), (1156, 170), (1162, 160), (1176, 162), (1174, 176), (1166, 186), (1160, 200), (1152, 196), (1152, 182), (1140, 182), (1136, 202), (1126, 196), (1122, 182), (1112, 184), (1106, 190)])
    head = crow & poly([(990, 140), (990, 90), (1040, 40), (1120, 40), (1124, 90), (1116, 128), (1090, 136), (1060, 120)])
    glass = poly([(812, 138), (938, 138), (938, 296), (812, 296)]); grip = gun & poly([(985, 312), (1000, 296), (1034, 290), (1042, 300), (1110, 420), (1100, 430), (1020, 470), (1008, 462)]) & ~poly([(980, 290), (1000, 290), (1000, 312), (985, 316)])
    ring = gun & ~crow & (uu > 590) & (uu < 1392) & ~(glass & ~poly([(865, 137), (884, 137), (877, 160), (872, 160)]) & ~poly([(866, 296), (870, 282), (874, 270), (880, 282), (886, 296)])) & ~grip
    wing = gun & (uu < 800) & ~(poly([(715, 110), (810, 110), (810, 196), (760, 200), (715, 140)]))
    arch = poly([(590, 150), (690, 136), (760, 108), (866, 108), (870, 70), (880, 70), (892, 108), (950, 112), (1000, 150), (1000, 168), (1012, 290), (990, 320), (1000, 330), (1000, 360), (985, 356), (980, 325), (945, 355), (930, 355), (928, 326), (890, 326), (878, 360), (870, 360), (860, 328), (800, 340), (740, 362), (690, 384), (694, 376), (735, 352), (738, 342), (700, 338), (760, 322), (800, 312), (770, 294), (740, 290), (700, 255), (686, 244), (660, 254), (646, 290), (642, 322), (634, 300), (640, 260), (660, 222), (700, 194), (750, 190), (730, 176), (690, 164), (590, 156)])
    rim = arch | poly([(1000, 165), (1400, 165), (1400, 310), (1376, 300), (1340, 272), (1190, 268), (1194, 285), (1160, 262), (1120, 252), (1060, 262), (1000, 300)]); body = ring & rim
    sil = (lambda h, s, v: (np.clip((v - .3) / .15, 0, 1) * np.clip((.42 - s) / .15, 0, 1)).astype(np.float32))(*hsv(o, cv2.resize(o['big'], (uu.shape[1], uu.shape[0]), interpolation=cv2.INTER_AREA))); sil = blur(sil, 1.6)
    step = lambda a, b: np.clip((uu - a) / (b - a), 0, 1)
    box = curve(uu, [(590, .2), (650, .25), (700, .27), (870, .27), (1000, .28), (1120, .33), (1400, .33)]); T = plate(body, 1, .07, .35) * box * (.8 + .2 * sil); cross = poly([(874, 70), (884, 112), (930, 124), (884, 140), (875, 160), (866, 140), (820, 124), (864, 112)]) | poly([(874, 268), (884, 298), (920, 306), (884, 322), (874, 358), (866, 322), (830, 306), (866, 298)]); T = np.where(cross & body, np.maximum(T * np.clip((vv - 76) / 40, .15, 1) * np.clip((358 - vv) / 36, .15, 1), .02 + .3 * np.clip(dist(cross & body) / 9, 0, 1) ** 1.3), T)
    face = poly([(1156, 235), (1180, 209), (1347, 209), (1373, 235), (1347, 260), (1180, 260)]); T = np.where(face, .3, T); inn = poly([(1162, 235), (1182, 213), (1345, 213), (1367, 235), (1345, 256), (1182, 256)]); T = np.where(inn, .265, T)
    def paint(img, bx): a = np.clip(cv2.GaussianBlur(o['warp'](poly([(1184, 216), (1343, 216), (1362, 235), (1343, 253), (1184, 253)]).astype(np.float32), o['K'])[bx], (0, 0), 1), 0, 1)[..., None]; return img * (1 - a) + np.array([14, 8, 9]) * a # 숫자 자리는 비운다: 게임이 진짜 숫자를 적는다
    P = [dict(n='body', m=body, T=blur(T, 1.1), bulge=.05, open=1, paint=paint, tex=body & ~claw, bud=(2300, 420), **J)]
    over = lambda c: np.any([Q[n] for n in Q if n[0] in c], 0)
    P.append(dict(n='wing', m=wing & ~(uu < 420), T=blur(plate(wing, .13, .2, .3) * curve(uu, [(420, .55), (600, 1), (720, .6)]), 2), tex=wing & ~arch & (uu > 400), open=3, bulge=.02, paint=dark(over('pq'), .45), bud=(260, 70), **J))
    under = gun & ~crow & ~grip & (poly([(1000, 246), (1100, 240), (1400, 240), (1400, 300), (1380, 330), (1300, 300), (1190, 290), (1180, 330), (1150, 300), (1060, 280), (1036, 300), (1000, 312)])); P.append(dict(n='tail', m=under | (poly([(1040, 236), (1390, 236), (1400, 300), (1300, 290), (1040, 262)])), T=blur(plate(under, .17, .16, .35), 1.5), tex=under & ~body, open=3, paint=dark(over('t'), .5), bud=(130, 40), **J))
    P.append(dict(n='grip', m=grip, T=blur(plate(grip, .3, .2, .45), 1.5), bulge=.1, open=3, bud=(200, 60), **J))
    # 까마귀: 머리, 몸통, 발. 접은 날개는 몸통 바깥에 겹겹이 얹는다. 날아갈 때 날개를 걷어도 몸이 있도록 가려진 자리까지 채운다
    beak = curve(uu, [(1000, .03), (1012, .055), (1040, .1), (1052, .17), (1075, .25), (1110, .31), (1130, .33)]); P.append(dict(n='head', m=head, T=blur(plate(head, 1, .27, .1) * beak, 1.1), bulge=.02, open=1, lamp=lambda img, bx: (lambda h, s, v, u, w: np.clip((v - .55) / .25, 0, 1) * np.exp(-((u - 1061) ** 2 + (w - 90) ** 2) / 60))(*hsv(o, img), *at(o, bx)), bud=(460, 120), **J))
    bm = crow & (uu < 1345) & ~poly([(990, 140), (990, 90), (1040, 40), (1088, 40), (1092, 90), (1084, 128), (1060, 120)]) | poly([(1100, 70), (1240, 70), (1350, 140), (1345, 165), (1250, 182), (1160, 160)]); wingtop = poly([(1136, 100), (1150, 78), (1210, 62), (1300, 90), (1500, 150), (1500, 345), (1300, 200), (1200, 165), (1150, 125)])
    P.append(dict(n='crow', m=bm, T=blur(plate(bm, 1, .46, .08) * curve(uu, [(1085, .3), (1130, .37), (1190, .41), (1270, .33), (1345, .14)]), 2), tex=bm & crow & ~wingtop & ~claw, bulge=.02, open=3, paint=dark(over('r'), .8), bud=(420, 110), **J))
    P.append(dict(n='fold', m=crow & wingtop & (uu < 1440), T=blur(plate(crow & wingtop, .1, .12, .1) + curve(uu, [(1136, .3), (1190, .36), (1270, .31), (1345, .2), (1440, .1)]), 2), off=0, open=3, bulge=.02, paint=dark(over('r'), .55), bud=(260, 70), **J)); P.append(dict(n='claw', m=claw, T=blur(plate(claw, .1, .05, .1) + .2, .5), open=1, bud=(150, 36), **J))
    P += [dict(n='glass', m=poly([(826, 141), (924, 141), (924, 293), (826, 293)]), T=full(.2), open=1, map=1, bud=(0, 0), lamp=bright(o, .8, .6), **J)]
    lay = dict(p=lambda i, d: .1 + .012 * (i % 5) + .012 * (9 - i), q=lambda i, d: .17 + .012 * (i % 3), t=lambda i, d: .14 + .012 * (i % 4), r=lambda i, d: 0); rh = curve(uu, [(1136, .34), (1190, .41), (1270, .37), (1345, .27), (1440, .17), (1495, .12)])
    for n, m in Q.items(): # 겉면만 쓴다
        i = int(n[1]); p = QUILLS[n]; d = np.hypot(uu - p[0][0], vv - p[0][1]) / PX; base = rh + .012 * (i % 4) if n[0] == 'r' else full(lay[n[0]](i, d)); hidden = np.any([Q[k] for k in Q if k[0] == 'q'], 0) if n[0] == 'p' else np.zeros_like(m); P.append(dict(n=n, m=m, T=np.maximum(.02, blur(base, 3) - .05 * np.clip(1 - d / .4, 0, 1) + plate(m, .05, .09, .0)), tex=m & ~hidden & ~arch if n[0] in 'pq' else m & ~body & ~claw if n[0] == 't' else m, open=1, root=p[0], lamp=bright(o, .88, .22), bud=(54, 16), **J))
    return P
requiem_metal = lambda hu, sa, va, ss: ss(.44, .26, sa) * ss(.26, .46, va)
GUNS = {
    'requiem': dict(src='reqb', cam=(22, 253, 128, 0, 0, -128, 1e-6, 0), z0=-8.3, ppu=250, parts=requiem, gold=requiem_metal),
    'sun': dict(src='solar', cam=(50, 641, 141.7, -6.5, -40.7, -138.9, 88, 4), z0=-8.5, ppu=198, parts=sun, gold=sun_gold, wires=[([(940, 389), (1000, 373), (1040, 362), (1120, 340), (1190, 321)], 16)]),
    'moon': dict(src='moonfall', cam=(47, 602, 153, -15, -44.4, -150, 95, 4), z0=-8.5, parts=moon, gold=moon_gold, wires=[
        ([(800, 208), (820, 225), (862, 258)], 10), ([(906, 288), (920, 292), (948, 306), (977, 320), (1020, 336), (1060, 345), (1093, 349), (1130, 350), (1160, 347), (1190, 341), (1207, 336), (1222, 326), (1231, 314), (1228, 303), (1217, 285), (1197, 268), (1170, 253), (1140, 240)], 11), ([(1084, 348), (1104, 350)], 17),
        ([(1050, 132), (1093, 126), (1148, 137), (1180, 153), (1203, 183), (1227, 220), (1237, 250), (1237, 277), (1232, 300)], 9), ([(836, 444), (852, 457), (887, 473), (930, 480), (980, 473), (1012, 463)], 11), ([(845, 455), (858, 461)], 17), ([(972, 474), (988, 473)], 16), ([(966, 154), (1000, 159), (1062, 173)], 9)]),
}
