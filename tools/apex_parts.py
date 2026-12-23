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
QUILLS = dict(  # 뿌리부터 끝까지의 윤곽. n 목덜미, w 꼬리(개머리판)
    n1=[(585, 168), (612, 150), (630, 138), (650, 125), (668, 116), (655, 134), (640, 150), (622, 163), (600, 169)], n2=[(498, 158), (530, 145), (560, 139), (600, 133), (623, 129), (612, 143), (595, 156), (570, 166), (540, 166), (515, 163)], n3=[(466, 154), (482, 141), (505, 135), (556, 133), (540, 145), (515, 152), (490, 157), (475, 158)],
    n4=[(420, 157), (432, 146), (455, 139), (478, 133), (494, 124), (486, 138), (479, 148), (462, 157), (440, 161), (428, 160)], n6=[(556, 178), (590, 171), (640, 167), (690, 159), (712, 152), (725, 143), (723, 158), (711, 173), (686, 188), (650, 200), (610, 206), (590, 204), (572, 195)], n7=[(503, 164), (530, 164), (570, 169), (613, 164), (599, 176), (575, 185), (550, 186), (528, 179)],
    n8=[(405, 168), (440, 161), (470, 161), (500, 169), (533, 176), (510, 187), (485, 194), (455, 194), (430, 183)], n9=[(450, 195), (480, 191), (520, 195), (560, 204), (590, 215), (624, 223), (595, 231), (560, 233), (520, 229), (490, 217), (465, 205)], n10=[(412, 195), (430, 200), (455, 218), (475, 238), (491, 262), (500, 291), (478, 277), (455, 258), (435, 242), (418, 222)],
    n11=[(500, 221), (515, 231), (532, 248), (546, 267), (560, 289), (540, 277), (520, 264), (495, 257), (490, 240)], n12=[(405, 224), (425, 237), (439, 254), (443, 272), (434, 295), (424, 277), (411, 260), (401, 246)], n13=[(362, 167), (385, 176), (401, 190), (413, 211), (415, 235), (404, 266), (397, 246), (389, 226), (374, 206), (361, 191)], n14=[(340, 194), (360, 198), (379, 219), (391, 244), (393, 269), (377, 252), (361, 234), (344, 213)],
    w11=[(1165, 268), (1200, 263), (1235, 264), (1256, 279), (1276, 304), (1292, 339), (1264, 319), (1234, 297), (1200, 280)], w10=[(1250, 249), (1285, 260), (1316, 280), (1342, 307), (1354, 330), (1363, 360), (1334, 334), (1304, 308), (1278, 284)], w9=[(1290, 247), (1310, 250), (1336, 268), (1352, 294), (1357, 321), (1334, 302), (1313, 277)], w8=[(1262, 238), (1290, 227), (1320, 230), (1346, 243), (1366, 260), (1381, 276), (1345, 270), (1310, 257), (1280, 247)],
    w7=[(1355, 284), (1380, 293), (1416, 308), (1447, 338), (1470, 369), (1482, 405), (1484, 435), (1477, 469), (1463, 431), (1438, 397), (1413, 362), (1383, 322)], w6=[(1445, 243), (1463, 248), (1487, 284), (1504, 324), (1514, 370), (1517, 410), (1510, 446), (1497, 478), (1502, 440), (1498, 400), (1488, 366), (1476, 346), (1466, 300), (1453, 266)], w5=[(1370, 227), (1400, 228), (1432, 248), (1457, 279), (1468, 309), (1477, 347), (1449, 330), (1423, 308), (1403, 280), (1386, 251)],
    w4=[(1320, 211), (1350, 218), (1376, 233), (1394, 257), (1404, 283), (1379, 264), (1354, 242), (1334, 230)], w3=[(1345, 171), (1380, 163), (1411, 170), (1442, 186), (1477, 213), (1507, 249), (1527, 289), (1540, 325), (1537, 350), (1526, 327), (1511, 297), (1489, 267), (1454, 242), (1413, 217), (1383, 192)], w2=[(1303, 176), (1320, 170), (1346, 170), (1372, 180), (1394, 201), (1418, 225), (1389, 216), (1359, 199), (1334, 186), (1311, 183)],
    w1=[(1343, 161), (1370, 141), (1400, 122), (1432, 114), (1468, 118), (1480, 126), (1509, 138), (1534, 155), (1522, 154), (1537, 170), (1550, 195), (1555, 229), (1539, 206), (1519, 187), (1489, 170), (1455, 155), (1410, 152), (1375, 158)])
def requiem(o):
    np, cv2, uu, vv, poly, blur, dist, M = [o[k] for k in ('np', 'cv2', 'uu', 'vv', 'poly', 'blur', 'dist', 'masks')]; gun = M['gun']; full = lambda h: np.full(uu.shape, h, np.float32)
    def curve(x, ks): return np.interp(x, [k[0] for k in ks], [k[1] for k in ks]).astype(np.float32)
    def plate(m, h, r=.05, e=.3): d = np.clip(dist(m) / 140 / r, 0, 1); return h * (e + (1 - e) * np.sqrt(1 - (1 - d) ** 2))
    step = lambda a, b: np.clip((uu - a) / (b - a), 0, 1)
    neck = .1 + .36 * np.sqrt(np.clip(1 - ((vv - 192) / 76) ** 2, 0, 1)); box = curve(vv, [(104, .07), (118, .13), (128, .24), (150, .33), (168, .4), (245, .4), (264, .3), (285, .16), (330, .11)]); k = step(560, 660); T = neck * (1 - k) + box * k
    T = T * (.12 + .88 * np.sqrt(np.clip((uu - 322) / 80, 0, 1))); T = np.where((vv > 262) & (uu > 640) & (uu < 1000), np.minimum(T, .3), T); T = np.where((vv > 282) & (uu < 775), .12, T); T = np.where((vv < 116) | ((vv < 140) & (uu > 975) & (uu < 1070)), .08, T)
    T = np.where(poly([(912, 262), (1032, 262), (1045, 330), (900, 335)]), .13, T); T = np.where(poly([(965, 262), (1004, 262), (1004, 290), (975, 312), (965, 308)]), .06, T)
    crest = gun & poly([(903, 209), (940, 190), (985, 162), (1040, 163), (1120, 166), (1134, 146), (1150, 164), (1226, 162), (1250, 158), (1298, 116), (1272, 170), (1322, 216), (1272, 226), (1220, 264), (1262, 236), (1230, 244), (1180, 244), (1120, 278), (1090, 246), (1040, 243), (985, 240), (940, 218)]); T = np.where(crest, np.maximum(T, .4 + plate(crest, .1, .09, .1)), T)
    glass = poly([(1046, 176), (1226, 176), (1232, 184), (1232, 224), (1224, 232), (1044, 232), (1032, 220), (1032, 190)]); T = np.where(glass, .455, T); gem = poly([(828, 204), (840, 248), (828, 276), (812, 250)]); T = np.where(gem, .34 + plate(gem, .1, .1, .05), T)
    vein = poly([(590, 232), (604, 212), (700, 212), (742, 226), (740, 236), (690, 238), (650, 262), (610, 244)]); T = np.where(vein, T - .05, T)
    head = gun & poly([(240, 230), (240, 180), (290, 150), (330, 120), (384, 120), (452, 104), (442, 124), (425, 138), (400, 152), (372, 166), (362, 180), (350, 196), (330, 196), (300, 200), (256, 210), (247, 224)])
    grip = gun & (vv > 262) & poly([(1012, 262), (1062, 284), (1070, 262), (1170, 262), (1170, 460), (1020, 460), (1010, 330)]); grip = grip & ~poly([(1000, 262), (1062, 262), (1060, 282), (1036, 316), (1000, 326)])
    ring = np.zeros(uu.shape, np.uint8); cage = gun & (uu > 750) & (uu < 884) & (vv > 266) & ~poly([(750, 260), (790, 260), (778, 276), (766, 290), (750, 312)]) & ~poly([(866, 250), (884, 250), (884, 292), (876, 276)]); hole = poly([(784, 293), (862, 293), (862, 412), (784, 412)])
    claw = gun & poly([(866, 30), (908, 60), (908, 72), (898, 96), (898, 118), (816, 118), (816, 110), (858, 98)]); lens = gun & poly([(908, 30), (936, 30), (936, 94), (908, 94)])
    Q = {n: poly(p) & gun for n, p in QUILLS.items()}
    tail = gun & (uu > 1165) & ~crest & (poly([(1165, 262), (1262, 238), (1300, 200), (1322, 170), (1300, 120), (1600, 90), (1600, 500), (1165, 500)]))
    b = gun & (uu > 318) & (uu < 1330) & ~grip & ~(cage & (vv > 275)) & ~(tail & (uu > 1290)) & ~claw & ~lens & ~((vv > 330) & (uu < 1000)) & ~poly([(1165, 266), (1262, 240), (1330, 230), (1330, 400), (1165, 400)]); b &= ~(poly([(318, 100), (452, 100), (440, 126), (372, 164), (340, 190), (318, 200)]))
    b |= gun & poly([(248, 306), (300, 262), (300, 240), (345, 226), (360, 260), (300, 280)])
    dark = lambda m, k: lambda img, box: img * (1 - (1 - k) * np.clip(o['cv2'].GaussianBlur(o['warp'](m.astype(np.float32), o['K'])[box], (0, 0), 2), 0, 1)[..., None]); under = np.any([Q[n] for n in Q if n[0] == 'n'], 0)
    def body(img, box): # 숫자 자리는 비운다: 게임이 진짜 숫자를 적는다
        img = dark(under, .42)(img, box); a = np.clip(o['warp'](poly([(1080, 180), (1230, 180), (1230, 228), (1080, 228)]).astype(np.float32), o['K'])[box], 0, 1)[..., None]; return img * (1 - a) + np.array([18, 10, 12]) * a
    lit = lambda a=.62, k=.8: (lambda img, box: k * (lambda h, s, v: np.clip((v - a) / .2, 0, 1) * np.clip((s - .3) / .15, 0, 1) * (h > 245) * (h < 300))(*hsv(o, img)))
    J = dict(start=9.); big = lambda img, box: np.maximum(lit(.6)(img, box) * (lambda u, w: (u < 1000) | (w > 244) & (u < 1090) | (w < 180) & (u > 1115) & (u < 1150) | (u > 1240))(*at(o, box)), 0)
    P = [dict(n='body', m=b, T=blur(T, 1.3), bulge=.05, open=3, hide=cv2.dilate((ring > 0).astype(np.uint8), np.ones((3, 3), np.uint8)) > 0, paint=body, lamp=big, bud=(1500, 380), **J)]
    P.append(dict(n='head', m=head, T=blur(plate(head, .4, .3, .12) * curve(uu, [(243, .35), (300, .62), (360, 1), (450, .8)]), 1.2), open=1, bulge=.03, lamp=lit(.6, 1), bud=(420, 110), **J))
    P.append(dict(n='grip', m=grip, T=blur(plate(grip, .32, .2, .5), 1.5), bulge=.1, open=5, bud=(200, 60), **J)); r = np.clip(1 - ((uu - 819) / 64) ** 2, 0, 1); post = (uu < 784) | (uu > 862)
    P.append(dict(n='mag', m=cage & ~hole & (vv < 450), T=np.where(post & (vv > 293) & (vv < 412), .13, .08 + .33 * np.sqrt(r)), bulge=.03, open=3, lamp=lit(.6), bud=(260, 70), **J)); drop = poly([(812, 440), (828, 422), (842, 446), (840, 462), (825, 490), (808, 460)]) & gun; P.append(dict(n='drop', m=drop, T=plate(drop, .17, .11, .05), open=1, lamp=lit(.6), bud=(50, 16), **J))
    P += [dict(n='barrel', m=gun & (uu < 262) & (vv > 196) & (vv < 260) & ~head, T=full(.15), open=1, map=1, bud=(0, 0), lamp=lit(.6), **J), dict(n='glass', m=poly([(781, 288), (865, 288), (865, 415), (781, 415)]), T=full(.2), open=1, map=1, bud=(0, 0), lamp=bright(o, .8, .6), **J)] # 옆모양은 게임이 깎고 그림만 쓴다
    P.append(dict(n='claw', m=claw, T=plate(claw, .07, .05, .5) + np.clip((vv - 88) / 30, 0, 1) * .12, open=1, bud=(90, 24), **J)); P.append(dict(n='lens', m=lens, T=plate(lens, .06, .04, .2), off=.17, open=1, lamp=lit(.55, 1), bud=(40, 0), **J))
    P.append(dict(n='tail', m=tail, T=blur(plate(tail, .1, .12, .3), 1), open=3, bulge=.02, paint=dark(np.any([Q[n] for n in Q if n[0] == 'w'], 0), .4), bud=(300, 80), **J))
    for i, (n, m) in enumerate(Q.items()): # 겉면만 쓴다. 아래 깃털일수록 안쪽에, 뿌리는 속에 묻는다
        p = QUILLS[n]; d = np.hypot(uu - p[0][0], vv - p[0][1]) / 140; under_ = neck if n[0] == 'n' else full(.13); base = np.where((n[0] == 'n') & (uu > 560), T, under_); P.append(dict(n=n, m=m, T=np.maximum(.02, blur(base, 3) + .015 + .0045 * (i % 14) + .05 * np.clip(d / .35, 0, 1) - .03 + plate(m, .045, .09, .0)), open=1, root=p[0], lamp=bright(o, .86, .3), bud=(46, 14), **J))
    return P
requiem_metal = lambda hu, sa, va, ss: ss(.44, .26, sa) * ss(.26, .46, va)
GUNS = {
    'requiem': dict(src='requiem', cam=(28, 228, 140, 0, 0, -140, 1e-6, 0), z0=-7.9, ppu=262, parts=requiem, gold=requiem_metal, wires=[([(728, 404), (727, 412), (735, 421), (752, 425), (780, 424), (810, 418), (840, 408), (870, 393), (895, 375), (908, 358), (911, 350), (904, 343), (885, 340), (862, 341), (845, 345)], 19), ([(735, 421), (756, 426), (790, 424), (815, 419)], 22), ([(728, 404), (738, 390), (755, 380), (768, 374)], 17), ([(784, 366), (800, 360), (812, 355)], 8)]),
    'sun': dict(src='solar', cam=(50, 641, 141.7, -6.5, -40.7, -138.9, 88, 4), z0=-8.5, ppu=198, parts=sun, gold=sun_gold, wires=[([(940, 389), (1000, 373), (1040, 362), (1120, 340), (1190, 321)], 16)]),
    'moon': dict(src='moonfall', cam=(47, 602, 153, -15, -44.4, -150, 95, 4), z0=-8.5, parts=moon, gold=moon_gold, wires=[
        ([(800, 208), (820, 225), (862, 258)], 10), ([(906, 288), (920, 292), (948, 306), (977, 320), (1020, 336), (1060, 345), (1093, 349), (1130, 350), (1160, 347), (1190, 341), (1207, 336), (1222, 326), (1231, 314), (1228, 303), (1217, 285), (1197, 268), (1170, 253), (1140, 240)], 11), ([(1084, 348), (1104, 350)], 17),
        ([(1050, 132), (1093, 126), (1148, 137), (1180, 153), (1203, 183), (1227, 220), (1237, 250), (1237, 277), (1232, 300)], 9), ([(836, 444), (852, 457), (887, 473), (930, 480), (980, 473), (1012, 463)], 11), ([(845, 455), (858, 461)], 17), ([(972, 474), (988, 473)], 16), ([(966, 154), (1000, 159), (1062, 173)], 9)]),
}
