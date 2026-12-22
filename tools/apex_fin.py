# 초월 마무리의 그림 재료를 만든다: python3 tools/apex_fin.py 작업폴더 disc|moonbg|...
# 작업폴더/src 에 moonfall4.png, solar4.png(총 사진 4배), fmoon4.png, fsun4.png(마무리 컨셉아트 4배)가 있어야 한다
import sys, os, json, base64, numpy as np, cv2
S, OUT = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'art')
rd = lambda n: cv2.imread(f'{S}/src/{n}.png').astype(np.float32) / 255
def poly(shape, pts, soft):
    m = np.zeros(shape[:2], np.uint8); cv2.fillPoly(m, [np.int32(pts)], 255); m = m.astype(np.float32) / 255
    if soft: k = int(soft) * 2 + 1; e = cv2.erode(m, np.ones((k, k), np.uint8)); m = cv2.GaussianBlur(e, (0, 0), soft * .6)
    return m
def ink(img, pts, soft=14, mist=0): # 백자 위의 푸른 그림만 떼어 낸다: 흰 바탕으로 나눈 비율과 가린 정도. mist = 아래쪽을 안개로 지우는 길이(높이의 몇 배)
    p = np.float32(pts); x0, y0 = np.floor(p.min(0)).astype(int) - 40; x1, y1 = np.ceil(p.max(0)).astype(int) + 40; a = img[y0:y1, x0:x1]; m = poly(a.shape, p - [x0, y0], soft)
    lum, sat = a.mean(2), a.max(2) - a.min(2); w = (m > .5) & (sat < .12) & (lum > .55); W = np.percentile(a[w], 80, 0); r = a / W; g = r.mean(2, keepdims=True); k = np.clip((g - .72) / .2, 0, 1); r = r * (1 - k) + np.maximum(r, np.clip(g + .1 * k, 0, 1)) * k # 흰 바탕의 얼룩은 지운다
    gold = np.clip((a[..., 2] - a[..., 0] - .36) * 8, 0, 1) * np.clip((a[..., 2] - .62) * 8, 0, 1); gold = cv2.GaussianBlur(cv2.dilate(gold, np.ones((13, 13))), (0, 0), 3); m = m * (1 - gold)
    brown = np.clip((a[..., 2] - a[..., 0]) * 6, 0, 1)[..., None]; r = r * (1 - brown) + brown * r.min(2, keepdims=True) * np.float32([1.5, .75, .5]) # 갈색 줄기도 푸른 물감으로
    if mist: ys = np.linspace(0, 1, a.shape[0])[:, None]; m = m * np.clip((1 - ys) / mist, 0, 1) ** 1.3
    return np.clip(r, 0, 1), m
def stamp(dst, st, cx, cy, w, rot=0, flip=False, op=1.0): # 곱해서 얹는다
    r, m = st; h0, w0 = m.shape; s = w / w0; r2, m2 = (r[:, ::-1], m[:, ::-1]) if flip else (r, m)
    M = cv2.getRotationMatrix2D((w0 / 2, h0 / 2), rot, s); M[:, 2] += [cx - w0 / 2, cy - h0 / 2]
    if s < 1: k = .45 / s; r2, m2 = cv2.GaussianBlur(r2, (0, 0), k * .5), cv2.GaussianBlur(m2, (0, 0), k * .5)
    H, W = dst.shape[:2]; r2 = cv2.warpAffine(r2.copy(), M, (W, H), flags=cv2.INTER_CUBIC, borderValue=(1, 1, 1)); m2 = cv2.warpAffine(m2.copy(), M, (W, H), flags=cv2.INTER_LINEAR)[..., None] * op
    dst *= 1 - m2 + m2 * np.clip(r2, 0, 1)
def disc():
    g = rd('moonfall4'); n = 1024; d = np.ones((n, n, 3), np.float32) * np.float32([.895, .885, .865]); rng = np.random.default_rng(5)
    A = lambda pts: [(5700 + x / .7616, 200 + y / .7616) for x, y in pts]; B = lambda pts: [(1900 + (x - 701) / .7, 1300 + y / .7) for x, y in pts]
    mA = ink(g, A([(60, 390), (45, 260), (120, 175), (235, 180), (320, 30), (440, 30), (560, 100), (625, 170), (625, 250), (510, 262), (430, 310), (380, 345), (300, 350), (150, 420)]), 20)
    pA = ink(g, A([(250, 510), (255, 440), (380, 385), (365, 330), (480, 235), (634, 240), (634, 440), (600, 480), (634, 530), (600, 700), (520, 760), (450, 720), (400, 650), (365, 620), (400, 560), (430, 520), (330, 545)]), 10)
    mB = ink(g, B([(800, 455), (870, 350), (960, 305), (1030, 300), (1100, 190), (1180, 138), (1290, 150), (1450, 212), (1400, 262), (1290, 300), (1215, 370), (1060, 425), (960, 460)]), 20)
    pB = ink(g, B([(1390, 290), (1410, 215), (1460, 175), (1490, 110), (1610, 95), (1735, 160), (1725, 215), (1660, 225), (1645, 265), (1560, 310), (1470, 305)]), 10)
    hC = ink(g, B([(705, 575), (705, 500), (780, 435), (860, 440), (960, 460), (1060, 395), (1160, 375), (1235, 395), (1350, 300), (1450, 290), (1500, 280), (1480, 330), (1410, 365), (1290, 395), (1240, 440), (1170, 475), (1000, 495), (870, 545)]), 16)
    c = d.copy(); stamp(c, mB, 650, 300, 620, 14, op=.8); stamp(c, mA, 265, 420, 520, 0, op=.92); stamp(c, mA, 850, 470, 400, -4, True, .6); stamp(c, mB, 500, 560, 470, 12, True, .55)
    stamp(c, hC, 700, 640, 640, 16, op=.85); stamp(c, hC, 470, 800, 880, -15, True, .95); stamp(c, hC, 760, 905, 760, 15, op=1)
    stamp(c, pB, 770, 660, 340, 14); stamp(c, pA, 345, 700, 460, 2, True); stamp(c, pB, 640, 830, 200, 12, True, .95)
    yy, xx = np.mgrid[0:n, 0:n].astype(np.float32); r = np.hypot(xx - 511.5, yy - 511.5) / 500; k = np.clip((.885 - r) * 60, 0, 1)[..., None]; d = d * (1 - k) + c * k
    P = rng.uniform(0, n, (420, 2)).astype(np.float32); from_ = np.stack([xx + 9 * np.sin(yy / 23) + 5 * np.sin(yy / 9 + xx / 31), yy + 9 * np.sin(xx / 27) + 5 * np.sin(xx / 11)], -1).reshape(-1, 2)
    from scipy.spatial import cKDTree; dd, ii = cKDTree(P).query(from_, 2); e = (dd[:, 1] - dd[:, 0]).reshape(n, n); fade = cv2.GaussianBlur(rng.standard_normal((n, n)).astype(np.float32), (0, 0), 40); fade = np.clip(fade / fade.std() * .5 + .5, 0, 1); crk = np.clip(1 - e / 1.7, 0, 1) * fade; d = d * (1 - crk[..., None] * np.float32([.12, .22, .3])) # 빙렬
    line = lambda a, w: np.clip(1 - np.abs(r - a) * 500 / w, 0, 1)[..., None]; blue = np.float32([.42, .18, .08])
    for a, w in ((.985, 7), (.955, 2.2), (.885, 2.2)): d[:] = d * (1 - line(a, w) * .92) + blue * line(a, w) * .92
    th = np.arctan2(yy - 511.5, xx - 511.5); band = np.clip(1 - np.abs(r - .92) / .028, 0, 1) # 당초 띠: 물결치는 덩굴과 잎
    k = 46; wav = .92 + .013 * np.sin(th * k); vine = np.clip(1 - np.abs(r - wav) * 500 / 1.5, 0, 1); ph = (th * k / np.pi) % 2 - 1; lf = np.zeros_like(r)
    for o, s in ((-.5, 1), (.5, -1)): u = (ph - o) / .34; v = (r - .92 - s * -.007) / .0125; lf = np.maximum(lf, np.clip((1 - u * u - v * v) * 3, 0, 1))
    q = np.maximum(vine, lf)[..., None]; d[:] = d * (1 - q * .85) + blue * q * .85
    d += (cv2.GaussianBlur(rng.standard_normal((n, n)).astype(np.float32), (0, 0), 30) * 1.2)[..., None] * .35
    cv2.imwrite(f'{S}/src/disc.png', np.uint8(np.clip(d, 0, 1) * 255 + .5))
def moondisc(): # 4배로 키운 백자 그림(up.py)을 게임 그림으로
    im = cv2.resize(cv2.imread(f'{S}/src/disc4.png'), (2048, 2048), interpolation=cv2.INTER_AREA); m = np.zeros(im.shape[:2], np.uint8); [cv2.circle(m, c, 30, 255, -1) for c in [(590, 1402), (558, 1497)]]; im = cv2.inpaint(im, m, 5, cv2.INPAINT_TELEA) # 소나무 줄기에 남은 빛 번짐 둘을 지운다
    cv2.imwrite(f'{OUT}/fin-moondisc.webp', im, [cv2.IMWRITE_WEBP_QUALITY, 84]); print('moondisc', os.path.getsize(f'{OUT}/fin-moondisc.webp'))
def shards(): # 달 원판을 금이 간 조각으로 나눈다: 꼭짓점 (x, y, 가장자리에서 안쪽으로 든 정도) + 세모. 조각마다 [꼭짓점, 세모, 한가운데]
    from scipy.spatial import cKDTree, Delaunay
    n = 1024; rng = np.random.default_rng(11); pts = [(0, .02)] + [((.42 + rng.uniform(-.07, .07)) * np.cos(a + .3), (.42 + rng.uniform(-.07, .07)) * np.sin(a + .3)) for a in np.arange(7) * 2 * np.pi / 7] + [((.8 + rng.uniform(-.06, .06)) * np.cos(a), (.8 + rng.uniform(-.06, .06)) * np.sin(a)) for a in np.arange(13) * 2 * np.pi / 13 + rng.uniform(-.1, .1, 13)]
    yy, xx = np.mgrid[0:n, 0:n].astype(np.float32); X, Y = (xx - 511.5) / 500, (yy - 511.5) / 500; nz = [cv2.GaussianBlur(rng.standard_normal((n, n)).astype(np.float32), (0, 0), k) for k in (22, 22, 7, 7)]; nz = [a / a.std() for a in nz]
    lab = cKDTree(np.array(pts)).query(np.stack([X + nz[0] * .03 + nz[2] * .008, Y + nz[1] * .03 + nz[3] * .008], -1).reshape(-1, 2))[1].reshape(n, n); lab[np.hypot(X, Y) > 1] = -1; out = []
    cen = [(xx[lab == i].mean(), yy[lab == i].mean()) for i in range(len(pts))]; big = [i for i, (x, y) in enumerate(cen) if 90 < x < 440 and 520 < y < 800]; lab[np.isin(lab, big)] = big[0]; print('소나무 조각', big) # 카메라가 따라 오를 큰 조각: 소나무 한 그루가 통째로
    for i in range(len(pts)):
        if i in big[1:]: continue
        m = np.uint8(lab == i) * 255; c = max(cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], key=cv2.contourArea); m[:] = 0; cv2.drawContours(m, [c], -1, 255, -1); e = cv2.approxPolyDP(c, 2.6, True)[:, 0].astype(np.float32); D = cv2.distanceTransform(np.pad(m, 1), cv2.DIST_L2, 5)[1:-1, 1:-1]
        inner = max(cv2.findContours(np.uint8(D > 9) * 255, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], key=cv2.contourArea); q = cv2.approxPolyDP(inner, 2.6, True)[:, 0].astype(np.float32)
        grid = np.array([(x, y) for x in range(20, n, 74) for y in range(20, n, 74) if D[y, x] > 30], np.float32).reshape(-1, 2); P = np.concatenate([e, q, grid]); E = np.r_[np.zeros(len(e)), np.ones(len(q) + len(grid))]
        T = Delaunay(P).simplices; g = P[T].mean(1); keep = [cv2.pointPolygonTest(e.reshape(-1, 1, 2), (float(a), float(b)), False) >= 0 and m[int(b), int(a)] > 0 for a, b in g]; T = T[np.array(keep)]
        v0, v1, v2 = P[T[:, 0]], P[T[:, 1]], P[T[:, 2]]; ar = (v1[:, 0] - v0[:, 0]) * (v2[:, 1] - v0[:, 1]) - (v1[:, 1] - v0[:, 1]) * (v2[:, 0] - v0[:, 0]); T = T[np.abs(ar) > 2]; ar = ar[np.abs(ar) > 2]; T[ar > 0] = T[ar > 0][:, ::-1]
        out.append((np.c_[(P - 511.5) / 500, E], T, len(e), cv2.moments(c)))
    vs = np.concatenate([o[0] for o in out]); print('조각', len(out), '소나무는', [i for i in range(len(pts)) if i not in big[1:]].index(big[0]), '꼭짓점', len(vs), '세모', sum(len(o[1]) for o in out))
    b64 = lambda a: base64.b64encode(a.tobytes()).decode(); js = {'n': [[len(o[0]), len(o[1]), o[2]] for o in out], 'v': b64(np.int16(np.round(vs * [30000, 30000, 1])).astype('<i2')), 't': b64(np.concatenate([o[1] for o in out]).astype('<u2'))}
    p = f'{OUT}/../apex.js'; keep = [l for l in open(p).read().splitlines() if not l.startswith('RELIEF.finmoon=')]; open(p, 'w').write('\n'.join(keep + ['RELIEF.finmoon=' + json.dumps(js, separators=(',', ':')) + ';']) + '\n'); im = cv2.imread(f'{S}/src/disc.png')
    for o in out:
        P = np.int32(o[0][:, :2] * 500 + 511.5)
        for t in o[1]: cv2.polylines(im, [P[t]], True, (0, 0, 200) if o[0][t, 2].min() < 1 else (0, 160, 0), 1, cv2.LINE_AA)
    cv2.imwrite(f'{S}/shot/shards.jpg', im); print(len(json.dumps(js)))
def fill(img, m, seed=3): # 빈 곳을 둘레의 색으로 부드럽게 메운다(거친 것부터 고운 것으로)
    h, w = m.shape; lv = [(img * m[..., None], m)]
    while min(lv[-1][1].shape) > 2: a, b = lv[-1]; lv.append((cv2.pyrDown(a), cv2.pyrDown(b)))
    a, b = lv[-1]; o = a / np.maximum(b, 1e-3)[..., None]
    for a, b in reversed(lv[:-1]): o = cv2.resize(o, b.shape[::-1], interpolation=cv2.INTER_CUBIC); k = np.clip(b * 1.4, 0, 1)[..., None]; o = o * (1 - k) + a / np.maximum(b, 1e-3)[..., None] * k
    return o
def cut(a, fg, area, ox=0, it=4): # 컨셉아트에서 가까운 벼랑을 오려 낸다(GrabCut)
    k = .593; P = lambda p: np.int32([[x * k + ox, y * k] for x, y in p]); m = np.full(a.shape[:2], cv2.GC_BGD, np.uint8); cv2.fillPoly(m, [P(area)], cv2.GC_PR_BGD)
    for f in fg: cv2.fillPoly(m, [P(f)], cv2.GC_FGD)
    cv2.grabCut(np.uint8(a * 255), m, None, np.zeros((1, 65)), np.zeros((1, 65)), it, cv2.GC_INIT_WITH_MASK); return np.float32((m == 1) | (m == 3))
def cliffs(a):
    L = cut(a, [[(0, 360), (60, 330), (120, 380), (120, 470), (150, 520), (230, 530), (330, 560), (345, 500), (420, 458), (540, 510), (545, 610), (640, 680), (660, 740), (760, 790), (830, 840), (0, 840)], [(200, 290), (330, 300), (370, 350), (250, 390)]], [(0, 230), (260, 230), (430, 320), (400, 420), (640, 480), (680, 640), (720, 660), (900, 700), (900, 760), (1140, 820), (1140, 850), (0, 850)])
    R = cut(a, [[(1120, 825), (1290, 790), (1420, 760), (1560, 740), (1700, 690), (1820, 680), (1900, 640), (1998, 610), (1998, 838), (1120, 838)], [(1900, 595), (1990, 590), (1990, 620), (1900, 620)]], [(1040, 800), (1360, 700), (1520, 660), (1660, 640), (1790, 560), (1998, 550), (1998, 848), (1040, 848)], 1186)
    yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]]; sky = ((yy < 545 * .593) & (xx < 262 * .593)) | ((yy < 440 * .593) & (xx < 400 * .593)) | ((yy < 520 * .593) & (xx < 285 * .593)) | ((xx > 548 * .593) & (yy < 600 * .593) & (yy > 520 * .593) & (xx < 640 * .593)); L = np.where(sky, L * np.clip((.235 - a.mean(2)) / .05, 0, 1), L) # 솔잎 사이로 보이는 하늘
    return L, R
def moonsky(): # 하늘과 먼 산(2048×768, 좌우 ±62°, 아래 줄 = 수평선, 위로 46.5°). 컨셉아트에서 조각, 일식, 가까운 벼랑을 지우고 메운다
    a = cv2.resize(rd('fmoon4'), (2372, 662), interpolation=cv2.INTER_AREA); H, W = a.shape[:2]; k = .593; L = lambda p: [(x * k, y * k) for x, y in p]; R = lambda p: [(x * k + 1186, y * k) for x, y in p]
    keep = np.maximum(poly(a.shape, L([(-40, 10), (670, 10), (640, 100), (630, 200), (620, 350), (730, 370), (740, 460), (850, 540), (960, 590), (1060, 660), (1180, 735), (1290, 765), (1410, 780), (1445, 735), (1500, 740), (1600, 800), (1800, 815), (2010, 830), (2010, 900), (-40, 900)]), 12),
        np.maximum(poly(a.shape, R([(-10, 900), (-10, 745), (150, 690), (290, 672), (330, 728), (200, 740), (205, 800), (380, 822), (380, 900)]), 5), poly(a.shape, R([(1010, 900), (1010, 820), (1090, 700), (1195, 500), (1200, 470), (1290, 480), (1290, 380), (1240, 380), (1260, 330), (1340, 330), (1440, 200), (1440, 60), (1420, 10), (2050, 10), (2050, 900)]), 12)))
    cl = np.maximum(*cliffs(a)); keep *= 1 - cv2.GaussianBlur(cv2.dilate(cl, np.ones((11, 11))), (0, 0), 3); yy, xx = np.mgrid[0:H, 0:W]; keep *= np.clip((yy - 12) / 70, 0, 1)
    n = np.zeros((768, 2048), np.float32); o = np.zeros((768, 2048, 3), np.float32); q = 2048 / W; h = int(H * q); y0 = 768 - int(495 * q); hh = 768 - y0; o[y0:] = cv2.resize(a, (2048, h), interpolation=cv2.INTER_AREA)[:hh]; n[y0:] = cv2.resize(keep, (2048, h), interpolation=cv2.INTER_AREA)[:hh]
    o[:20] = np.float32([.06, .032, .018]); n[:20] = 1; f = fill(o, n); el = ((767 - np.arange(768)) / 767.)[:, None, None]; gr = np.float32([.062, .036, .021]) + np.float32([.10, .075, .058]) * np.exp(-el * 3.4); kw = np.clip(cv2.GaussianBlur(n, (0, 0), 46) * 1.5, 0, 1)[..., None]; f = f * kw + gr * (1 - kw); o = f * (1 - n[..., None]) + o * n[..., None]
    g = rd('moonfall4'); g = cv2.resize(g, None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA); keep2 = n[..., None]
    for x0, y0_, x1, y1, cx, cy, w, fl, op in ((0, 0, 330, 330, 640, 215, 560, False, .5), (1440, 380, 1672, 590, 1440, 330, 420, False, .55)): # 푸른 연기 줄기와 금가루
        c = np.maximum(g[y0_ * 2:y1 * 2, x0 * 2:x1 * 2] - np.float32([.085, .045, .025]), 0); m = np.zeros(c.shape[:2], np.float32); e = 70; m[e:-e, e:-e] = 1; m = cv2.GaussianBlur(m, (0, 0), 34)[..., None]; c = c * m; s_ = w / c.shape[1]; c = cv2.resize(c, None, fx=s_, fy=s_, interpolation=cv2.INTER_AREA)
        X, Y = int(cx - w / 2), int(cy - c.shape[0] / 2); c = c[max(0, -Y):]; Y = max(0, Y); o[Y:Y + c.shape[0], X:X + c.shape[1]] += c * op
    rng = np.random.default_rng(4); yy, xx = np.mgrid[0:768, 0:2048]
    for i in range(620): x, y, r = rng.uniform(0, 2048), rng.uniform(0, 1) ** 1.4 * 520, rng.uniform(.25, 1) ** 4 * .9 + .1; X, Y = int(x), int(y); o[Y, X] += np.float32([1, .93, .85]) * r * .8 * (1 - min(1, o[Y, X].mean() * 4))
    o *= np.float32([1.14, .96, .8]); o += np.exp(-(767 - yy) / 30.)[..., None] * np.float32([.30, .20, .13]) * .5 * (1 - o)
    im = np.uint8(np.clip(o, 0, 1) * 255 + .5); cv2.imwrite(f'{S}/src/moonsky.png', im); cv2.imwrite(f'{OUT}/fin-moonsky.webp', im, [cv2.IMWRITE_WEBP_QUALITY, 86]); print('moonsky', os.path.getsize(f'{OUT}/fin-moonsky.webp'))
def corona(w, h): # 일식의 불꽃을 원통처럼 펴서 [각도, 바깥으로 0..75%]. 조각과 구름이 없는 왼쪽·오른쪽 80도씩을 이어 붙인다
    a = rd('fmoon4'); W = w // 4; lap = 26; k = (np.arange(h) + .5) / h * .75 + 1.004; out = np.zeros((h, w, 3), np.float32); wt = np.zeros((h, w, 1), np.float32)
    for i, (a0, a1) in enumerate([(36, 118), (242, 324), (112, 40), (320, 246)]):
        t = np.radians(np.linspace(a0, a1, W + lap * 2)); X = np.float32(2376.5 + 321.5 * np.outer(k, np.sin(t))); Y = np.float32(437 - 313 * np.outer(k, np.cos(t))); c = cv2.remap(a, X, Y, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        sky = cv2.GaussianBlur(c, (0, 0), 30)[-20:].mean((0, 1)); c = np.clip(c - np.minimum(sky, np.float32([.32, .24, .2])) * np.linspace(.75, 1.1, h)[:, None, None], 0, 1) * np.clip((c[..., 2:] - c[..., :1]) * 5 + .25, 0, 1); f = np.clip(np.minimum(np.arange(W + lap * 2) + 1, np.arange(W + lap * 2)[::-1] + 1) / (lap * 2), 0, 1)[None, :, None]
        ix = (np.arange(W + lap * 2) - lap + i * W) % w; out[:, ix] += c * f; wt[:, ix] += f
    return out / wt
def moonlay(): # 가까운 겹(2048×1024, 투명): 왼쪽 벼랑과 누각, 오른쪽 벼랑, 눈 덮인 산, 안개
    a4 = rd('fmoon4'); a = cv2.resize(a4, (2372, 662), interpolation=cv2.INTER_AREA); ml, mr = cliffs(a); o = np.zeros((1024, 2048, 4), np.float32); blue = np.float32([1.14, .96, .8])
    def put(c, m, x, y, w, h): c = cv2.resize(c, (w, h), interpolation=cv2.INTER_AREA); m = cv2.resize(m, (w, h), interpolation=cv2.INTER_AREA); b = fill(c, np.float32(m > .9)); u = np.clip(m, 0, 1)[..., None]; o[y:y + h, x:x + w, :3] = np.where(u > .9, c, b); o[y:y + h, x:x + w, 3] = m
    up = lambda m: np.clip((cv2.GaussianBlur(cv2.resize(m, (4744, 1324), interpolation=cv2.INTER_CUBIC), (0, 0), 1.6) - .5) * 2.4 + .42, 0, 1)
    base = lambda m, n: m * np.clip((m.shape[0] - 1 - np.arange(m.shape[0])) / n, 0, 1)[:, None] ** .8
    m = up(ml)[310:1004, :1344]; put(a4[310:1004, :1344] * blue, base(m, 40), 0, 0, 1210, 625); m = up(mr)[650:994, 3700:4744]; put(a4[650:994, 3700:4744] * blue, base(m, 30), 0, 640, 1044, 344)
    g = rd('moonfall4'); x0, y0, x1, y1 = 370, 575, 800, 802; c = g[y0 * 4:y1 * 4, x0 * 4:x1 * 4]; m = poly(c.shape, [((x - x0) * 4, (y - y0) * 4) for x, y in [(300, 800), (395, 715), (430, 657), (490, 620), (545, 588), (610, 636), (640, 650), (690, 606), (740, 641), (900, 720), (900, 900), (300, 900)]], 16); xs = np.linspace(0, 1, c.shape[1]); m = base(m * np.clip(np.minimum(xs, 1 - xs) / .12, 0, 1) ** 1.2, 90)
    put(c * np.float32([.86, .9, 1.0]), m, 1216, 0, 826, 436)
    fz = g[650 * 4:800 * 4, 1090 * 4:1660 * 4]; l = np.clip((cv2.GaussianBlur(fz, (0, 0), 5).mean(2) - .1) / .5, 0, 1); ys, xs = np.linspace(0, 1, l.shape[0])[:, None], np.linspace(0, 1, l.shape[1])[None]; l = l * np.clip(np.minimum(ys, 1 - ys) / .3, 0, 1) * np.clip(np.minimum(xs, 1 - xs) / .25, 0, 1)
    put(np.ones_like(fz) * np.float32([.55, .4, .31]), l, 1216, 460, 826, 220)
    o[860:980, 1064:2024, :3] = corona(960, 120)
    o[860:980, 1064:2024, 3] = 1; o[..., :3] = np.clip(o[..., :3], 0, 1); im = np.uint8(np.clip(o, 0, 1) * 255 + .5); cv2.imwrite(f'{OUT}/fin-moonlay.webp', im, [cv2.IMWRITE_WEBP_QUALITY, 86]); print('moonlay', os.path.getsize(f'{OUT}/fin-moonlay.webp')); u = o[..., 3:]; cv2.imwrite(f'{S}/src/moonlay.jpg', np.uint8(np.clip(o[..., :3] * u + np.float32([.5, .2, .5]) * (1 - u), 0, 1) * 255))
# ---- 태양 불사조. 아래 좌표는 모두 컨셉아트를 폭 1900으로 본 자리 ----
def guided(I, p, r, e): # 털끝까지 살리는 부드러운 가림막
    b = lambda x: cv2.boxFilter(x, -1, (r, r)); mi, mp = b(I), b(p); a = (b(I * p) - mi * mp) / (b(I * I) - mi * mi + e); return np.clip(b(a) * I + b(mp - a * mi), 0, 1)
def sunart(): a = cv2.resize(rd('fsun4'), (2372, 664), interpolation=cv2.INTER_AREA); return a, 2372 / 1900
def shape(size, polys, k, soft=0): m = np.zeros(size, np.float32); [cv2.fillPoly(m, [np.int32(np.float32(p) * k)], 1.) for p in polys]; return cv2.GaussianBlur(m, (0, 0), soft) if soft else m
WING_L = [(150, -5), (150, 20), (200, 75), (245, 95), (300, 130), (290, 145), (420, 165), (405, 185), (430, 200), (500, 190), (540, 185), (535, 215), (520, 265), (545, 290), (580, 260), (610, 262), (640, 250), (670, 262), (680, 295), (700, 262), (740, 235), (800, 190), (880, 150), (880, 120), (790, 125), (740, 100), (725, 60), (690, 25), (640, -5)]
WING_R = [(1660, -5), (1640, 5), (1590, 62), (1600, 48), (1530, 95), (1440, 110), (1560, 140), (1470, 150), (1490, 170), (1420, 178), (1400, 180), (1415, 210), (1380, 190), (1340, 212), (1290, 235), (1240, 240), (1170, 225), (1110, 190), (1000, 150), (1000, 130), (1120, 122), (1150, 90), (1190, 30), (1230, -5)]
HEAD = [(850, 40), (870, 70), (850, 80), (870, 105), (860, 120), (890, 160), (1015, 160), (1000, 125), (980, 100), (985, 70), (1025, 60), (1022, 30), (980, 25), (930, 45), (895, 35)]
def birdcut():
    a, k = sunart(); H, W = a.shape[:2]; m = np.full((H, W), cv2.GC_BGD, np.uint8); near = shape((H, W), [WING_L, WING_R, HEAD], k); m[cv2.dilate(near, np.ones((25, 25))) > 0] = cv2.GC_PR_BGD; m[near > 0] = cv2.GC_PR_FGD
    r = a[..., 2]; g = a[..., 1]; ratio = g / np.maximum(r, .05); m[(near > 0) & (ratio > .66) & (r > .7)] = cv2.GC_FGD; m[(ratio < .43) & (r < .66)] = cv2.GC_BGD
    yy, xx = np.mgrid[0:H, 0:W] / k; d = np.hypot((xx - 951) / 1.0, yy - 105); ring = (np.abs(d - 166) < 9) & (yy < 128); m[ring] = cv2.GC_BGD
    cv2.grabCut(np.uint8(a * 255), m, None, np.zeros((1, 65)), np.zeros((1, 65)), 5, cv2.GC_INIT_WITH_MASK); h = np.float32((m == 1) | (m == 3)); h = guided(a.mean(2), h, 9, 2e-4); return a, np.clip((h - .08) / .84, 0, 1)
def sunbird(): # 불사조 한 마리(2048×1024, 투명). 컨셉아트는 날개 위쪽이 화면 밖으로 잘려 있어서, 같은 날개를 손목에서 부채처럼 두 번 돌려 뒤에 겹쳐 잇는다. 화면 폭 = 150..1660, 위 = -400
    a, m = birdcut(); a4 = rd('fsun4'); k4 = 4744 / 1900; m4 = cv2.resize(m, (4744, 1328), interpolation=cv2.INTER_CUBIC); q = 2048 / 1510; y0 = -400; rng = np.random.default_rng(2)
    b4 = fill(cv2.resize(a, (1186, 332), interpolation=cv2.INTER_AREA), cv2.resize(np.float32(m > .95), (1186, 332), interpolation=cv2.INTER_AREA)); b4 = cv2.resize(b4, (4744, 1328)); a4 = np.where(m4[..., None] > .9, a4, b4 * .6 + a4 * .4) # 가장자리에 하늘 색이 묻어나지 않게
    X4 = np.arange(4744)[None] / k4; Y4 = np.arange(1328)[:, None] / k4; top = np.clip((Y4 - 2) / 24, 0, 1); nz = cv2.resize(cv2.GaussianBlur(rng.standard_normal((332, 1186)).astype(np.float32), (0, 0), sigmaX=14, sigmaY=1.6), (4744, 1328), interpolation=cv2.INTER_CUBIC); nz /= nz.std()
    o = np.zeros((1024, 2048, 3), np.float32); A = np.zeros((1024, 2048), np.float32)
    def lay(M, al, gain=1.):
        nonlocal o, A
        C = np.float32([[q, 0, -150 * q], [0, q, -y0 * q]]) @ np.vstack([M, [0, 0, 1]]) @ np.diag([1 / k4, 1 / k4, 1]); c = cv2.warpAffine(a4, np.float32(C), (2048, 1024), flags=cv2.INTER_AREA); w = cv2.warpAffine(np.float32(al), np.float32(C), (2048, 1024), flags=cv2.INTER_AREA); o = o * (1 - w[..., None]) + c * gain * w[..., None]; A = A + w - A * w
    for (wx, wy), sg in (((640, 62), 1), ((1188, 56), -1)):
        side = np.clip(((wx - X4) * sg + 26) / 60, 0, 1)
        for n, th, sc, gain in ((2, 41, .86, .92), (1, 21, .97, .96)):
            edge = np.clip((Y4 - (26 + nz * 9 if n == 2 else 2)) / (16 if n == 2 else 22), 0, 1); lay(cv2.getRotationMatrix2D((wx, wy), -th * sg, sc), m4 * side * edge, gain)
    lay(np.float64([[1, 0, 0], [0, 1, 0]]), m4 * np.maximum(top, np.float32((X4 > 720) & (X4 < 1150)))); n, lb, st, _ = cv2.connectedComponentsWithStats(np.uint8(A > .12)); big = lb == 1 + np.argmax(st[1:, 4]); A *= cv2.GaussianBlur(np.float32(cv2.dilate(np.uint8(big), np.ones((7, 7)))), (0, 0), 1.5); im = np.dstack([o / np.maximum(A, .02)[..., None], A]); im[A < .01] = 0; im = np.uint8(np.clip(im, 0, 1) * 255 + .5); cv2.imwrite(f'{OUT}/fin-sunbird.webp', im, [cv2.IMWRITE_WEBP_QUALITY, 88]); print('sunbird', os.path.getsize(f'{OUT}/fin-sunbird.webp')); u = np.float32(im[..., 3:]) / 255; cv2.imwrite(f'{S}/src/sunbird.jpg', np.uint8(im[..., :3] * u + np.float32([60, 25, 90]) * (1 - u)))
# 무너진 성당: [뚜렷한 돌, 찾아볼 곳]. 창살 사이의 하늘은 색으로 비운다
RUIN_L = ([[(25, 70), (60, 60), (55, 130), (30, 260), (20, 300), (0, 300), (0, 200)], [(235, 225), (280, 215), (272, 330), (262, 400), (232, 400)], [(95, 245), (120, 230), (118, 300), (100, 300)], [(0, 380), (60, 390), (140, 420), (230, 430), (300, 470), (0, 470)]], [(-5, 40), (75, 40), (80, 240), (110, 175), (125, 230), (190, 235), (225, 250), (215, 200), (295, 190), (300, 380), (275, 430), (330, 470), (-5, 480)])
RUIN_R = ([[(1805, 20), (1845, 8), (1860, 100), (1880, 300), (1895, 420), (1850, 420), (1820, 150)], [(1600, 170), (1625, 190), (1660, 330), (1650, 440), (1625, 440), (1605, 300)], [(1700, 120), (1800, 90), (1810, 130), (1720, 150), (1680, 230), (1660, 260), (1640, 180)], [(1330, 300), (1350, 300), (1348, 440), (1330, 440)], [(1385, 310), (1405, 310), (1405, 440), (1388, 440)]], [(1310, 455), (1320, 270), (1405, 270), (1420, 330), (1520, 330), (1525, 270), (1560, 285), (1590, 270), (1595, 150), (1640, 150), (1690, 100), (1765, 75), (1780, 20), (1830, -5), (1905, -5), (1905, 470), (1310, 470)])
KEEP = [[(1692, 200), (1702, 160), (1730, 143), (1768, 140), (1806, 165), (1828, 210), (1838, 260), (1842, 425), (1700, 430), (1690, 300)], [(1820, 350), (1835, 310), (1875, 293), (1870, 360), (1822, 383)], [(1648, 490), (1700, 405), (1780, 390), (1765, 440), (1735, 508)], [(1312, 436), (1640, 425), (1905, 400), (1905, 480), (1312, 480)], [(0, 375), (90, 380), (190, 400), (300, 440), (330, 480), (0, 480)]] # 붉은 유리창과 유리 더미는 붉어도 남긴다
def ruin(P, x0, y0, x1, y1): # 돌은 하늘보다 색이 옅고 누렇다. 하늘은 붉고 보랏빛이 돈다
    a, k = sunart(); H, W = a.shape[:2]; m = np.full((H, W), cv2.GC_BGD, np.uint8); m[shape((H, W), [P[1]], k) > 0] = cv2.GC_PR_FGD; c = cv2.GaussianBlur(a, (0, 0), .9); mx = np.maximum(c.max(2), .05); f = (mx - c.min(2)) / mx - 1.2 * (c[..., 1] - c[..., 0]) / mx; keep = shape((H, W), KEEP, k, 3); f = f * (1 - keep) + .3 * keep + np.clip(.16 - c[..., 2], 0, .1) * -1.5
    m[(m == cv2.GC_PR_FGD) & (f > .5)] = cv2.GC_BGD; m[(m == cv2.GC_PR_FGD) & (f > .44)] = cv2.GC_PR_BGD; m[(shape((H, W), P[0], k) > 0) & (f < .42)] = cv2.GC_FGD; m[keep > .7] = cv2.GC_FGD
    s = np.s_[int(y0 * k):int(y1 * k), max(0, int(x0 * k)):int(x1 * k)]; mm = m[s].copy(); cv2.grabCut(np.uint8(a[s] * 255), mm, None, np.zeros((1, 65)), np.zeros((1, 65)), 3, cv2.GC_INIT_WITH_MASK); h = np.float32((mm == 1) | (mm == 3)); n, lb, st, _ = cv2.connectedComponentsWithStats(np.uint8(h)); h *= np.isin(lb, [i for i in range(1, n) if st[i, 4] > 150]); return a[s], np.clip((guided(a[s].mean(2), h, 5, 3e-4) - .12) / .76, 0, 1)
def sunsky(): # 해가 지평선에 걸린 붉은 구름 하늘(2048×768, 달 하늘과 같은 자리). 머리 위에 평평하게 깔린 구름층을 원근대로 펼치고, 해 쪽으로 빛을 더듬어 가장자리를 밝힌다. 색은 컨셉아트에서
    n = 2048; rng = np.random.default_rng(8); fx = np.fft.fftfreq(n)[None] * n; fy = np.fft.fftfreq(n)[:, None] * n; R = np.hypot(fx, fy)
    def band(c): w = np.exp(-(np.log2(np.maximum(R, .5) / c)) ** 2 * 1.6); a = np.real(np.fft.ifft2(np.fft.fft2(rng.standard_normal((n, n))) * w)); return np.float32(a / a.std())
    f = sum((1 - np.abs(band(5 * 2 ** i)) * 1.25) * .56 ** i for i in range(8)); f = (f - f.mean()) / f.std(); f = f * .75 + band(4) * .6; wx, wy = band(6) * 26 + band(14) * 9, band(6) * 26 + band(14) * 9; Y, X = np.mgrid[0:n, 0:n].astype(np.float32); f = cv2.remap(f, X + wx, Y + wy, cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP); f = (f - f.mean()) / f.std(); hi = sum(band(60 * 2 ** i) * .6 ** i for i in range(4)); hi /= hi.std()
    W, H = 2048, 768; ss = 2; az = np.radians(np.linspace(-62, 62, W * ss, dtype=np.float32))[None]; el = np.radians(np.linspace(46.5, 0, H * ss, dtype=np.float32))[:, None]; dist = 1 / np.tan(el + np.radians(3.2)); px, pz = np.sin(az) * dist, np.cos(az) * dist
    def look(t, x, z, sx, sz, ox=0): return cv2.remap(t, np.float32((x * sx + ox) % n), np.float32((z * sz) % n), cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP)
    sm = lambda a, b, x: (lambda u: u * u * (3 - 2 * u))(np.clip((x - a) / (b - a), 0, 1)); den = lambda x, z: sm(-.75, 1.35, look(f, x, z, 330, 250, 300) + .16 * look(hi, x, z, 330, 250)); d = den(px, pz); tx, tz = -px, 14 - pz; L = np.hypot(tx, tz); tx, tz = tx / L, tz / L; occ = sum(den(px + tx * .05 * i ** 1.35, pz + tz * .05 * i ** 1.35) for i in range(1, 9)) / 8
    ang = np.hypot(az * np.cos(el), (el - np.radians(5)) * 1.25); near = np.exp(-ang * 1.9); lit = np.exp(-occ * 3.) * (.42 + 1.5 * near); C = lambda r, g, b: np.float32([b, g, r]); e = (el / np.radians(46.5))[..., None]
    back = C(.24, .06, .1) * (1 - e) + C(.1, .028, .07) * e + C(.66, .2, .11) * np.exp(-e * 5.2) + C(1., .56, .22) * np.exp(-e * 15) * (.35 + .65 * np.exp(-np.abs(az) * 1.6))[..., None] + C(.5, .2, .1) * np.exp(-ang * 4.)[..., None]
    streak = sm(.2, 2.2, look(f, px, pz, 90, 420, 900))[..., None]; back = back + (C(.55, .2, .16) * near[..., None] + C(.07, .03, .05)) * streak * .6 * (1 - e) ** 1.5
    body = C(.2, .045, .07) + C(.3, .075, .06) * near[..., None]; cl_ = body * (1.15 - .55 * d[..., None]) + (C(1.05, .27, .13) * .85 + C(1., .78, .45) * near[..., None] ** 2 * .9) * lit[..., None] * (1.1 - .55 * d[..., None]); a = np.clip(d * 1.5, 0, 1)[..., None] * sm(0., .1, e) ** .7
    o = back * (1 - a) + cl_ * a; o = o * (1 - .35 * sm(.55, 1., e)); o = cv2.resize(o, (W, H), interpolation=cv2.INTER_AREA); o = 1 - np.exp(-o * 1.35); im = np.uint8(np.clip(o, 0, 1) * 255 + .5); cv2.imwrite(f'{OUT}/fin-sunsky.webp', im, [cv2.IMWRITE_WEBP_QUALITY, 84]); cv2.imwrite(f'{S}/src/sunsky.jpg', im); print('sunsky', os.path.getsize(f'{OUT}/fin-sunsky.webp'))
def sunlay(): # 투명한 겹(2048×1024): 장미창 성당, 왼쪽 폐허, 먼 회랑, 태양의 겉, 깃털 하나, 불꽃 띠
    a4 = rd('fsun4'); k4 = 4744 / 1900; o = np.zeros((1024, 2048, 4), np.float32)
    def put(P, b, x, y, w, h, base): # 떼어 낸 가림막을 4배 그림에 맞춰 키워 얹는다. base = 바닥에 스며들며 사라지는 높이
        _, m = ruin(P, *b); c = a4[int(b[1] * k4):int(b[3] * k4), max(0, int(b[0] * k4)):int(b[2] * k4)]; c = cv2.resize(c, (w, h), interpolation=cv2.INTER_AREA); m = np.clip((cv2.resize(m, (w, h), interpolation=cv2.INTER_CUBIC) - .5) * 1.5 + .5, 0, 1); e = fill(c, np.float32(m > .97)); u = m[..., None]; m = m * np.clip((h - 1 - np.arange(h)) / base, 0, 1)[:, None] ** .8; o[y:y + h, x:x + w, :3] = np.where(u > .97, c, e); o[y:y + h, x:x + w, 3] = m
    put(RUIN_R, (1592, 0, 1900, 470), 0, 0, 640, 976, 60); put(RUIN_L, (0, 30, 340, 462), 660, 0, 680, 864, 50); put(RUIN_R, (1310, 258, 1602, 470), 1360, 0, 560, 406, 40)
    g = rd('solar4'); r0 = 60; c = g[(351 - r0) * 4:(351 + r0) * 4, (1071 - r0) * 4:(1071 + r0) * 4]; c = cv2.resize(c, (300, 300), interpolation=cv2.INTER_AREA); yy, xx = np.mgrid[0:300, 0:300]; bar = cv2.GaussianBlur(np.float32(np.abs(yy - (152 - (xx - 150) * .285)) < 25), (0, 0), 4)[..., None]; o[440:740, 1360:1660, :3] = c * (1 - bar) + np.roll(c, 64, 0) * bar; # 태양을 가로지르는 띠는 바로 위의 불꽃으로 덮는다
    o[440:740, 1360:1660, 3] = 1
    rng = np.random.default_rng(3); H, W = 440, 128; yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); v = 1 - yy / H; x = (xx - 64) / 64; bend = .22 * np.sin(v * 2.6); u = x - bend # 깃털: 가운데 대, 비스듬한 깃가지, 군데군데 갈라진 틈
    wd = .62 * np.clip(v / .12, 0, 1) ** .7 * np.clip((1 - v) / .5, 0, 1) ** .62 * np.clip((v - .09) / .07, 0, 1) ** .5; n1 = cv2.GaussianBlur(rng.standard_normal((1, 700)).astype(np.float32), (0, 0), 1.2)[0]; n1 /= n1.std(); barb = v * 300 - np.abs(u) * 95; nb = np.interp(barb.ravel() + 120, np.arange(700), n1).reshape(H, W); n2 = cv2.GaussianBlur(rng.standard_normal((1, 700)).astype(np.float32), (0, 0), 5)[0]; n2 /= n2.std(); sp = np.interp(barb.ravel() + 120, np.arange(700), n2).reshape(H, W)
    e = wd * (1 - .22 * np.clip(sp - .9, 0, 1.4)) - np.abs(u); m = np.clip(e * 26, 0, 1); shaft = np.exp(-(u / (.035 * (1.3 - v))) ** 2) * (v < .97); m = np.maximum(m, shaft); t = np.clip(v, 0, 1)[..., None]; col = np.float32([.30, .62, .98]) * (1 - t) + np.float32([.62, .88, 1.]) * t; col = col * (.72 + .13 * nb + .25 * np.clip(1 - np.abs(u) / .4, 0, 1))[..., None] + shaft[..., None] * .5; o[440:880, 1700:1828] = np.dstack([col, m])
    o[900:1000, 1064:2024, :3] = corona(960, 100); o[900:1000, 1064:2024, 3] = 1
    im = np.uint8(np.clip(o, 0, 1) * 255 + .5); cv2.imwrite(f'{OUT}/fin-sunlay.webp', im, [cv2.IMWRITE_WEBP_QUALITY, 87]); print('sunlay', os.path.getsize(f'{OUT}/fin-sunlay.webp')); u = np.clip(o[..., 3:], 0, 1); cv2.imwrite(f'{S}/src/sunlay.jpg', np.uint8(np.clip(o[..., :3] * u + np.float32([.55, .35, .1]) * (1 - u), 0, 1) * 255))
def sunfloor(): # 이어 붙는 돌바닥(512²): 빨강 = 밝기, 초록·파랑 = 기울기
    n = 512; rng = np.random.default_rng(6); fx = np.fft.fftfreq(n)[None] * n; fy = np.fft.fftfreq(n)[:, None] * n; R = np.maximum(np.hypot(fx, fy), 1)
    def nz(b): a = np.real(np.fft.ifft2(np.fft.fft2(rng.standard_normal((n, n))) / R ** b)); return a / a.std()
    yy, xx = np.mgrid[0:n, 0:n].astype(np.float64); xx = xx + nz(1.7) * 2.2; yy = yy + nz(1.7) * 2.2; h = np.zeros((n, n)); tone = np.zeros((n, n)); row = 128
    for r in range(4):
        cuts = np.sort((np.array([0, 170, 340]) + rng.uniform(-40, 40, 3)) % n)
        for i in range(3):
            x0, x1 = cuts[i], cuts[(i + 1) % 3] + (n if i == 2 else 0); w = x1 - x0; dx = np.abs((xx - (x0 + x1) / 2 + n / 2) % n - n / 2); dy = np.abs((yy - (r + .5) * row + n / 2) % n - n / 2); e = np.minimum(w / 2 - dx, row / 2 - dy); m = e > 0; t = rng.uniform(-1, 1); tl = rng.uniform(-.010, .010, 2)
            h[m] = (np.clip(e / 7, 0, 1) ** .6 * 3)[m]; h[m] += (tl[0] * ((xx - x0) % n) + tl[1] * ((yy - r * row) % n))[m] * .8; tone[m] = t
    from scipy.spatial import cKDTree
    pts = rng.uniform(0, n, (26, 2)); P9 = np.concatenate([pts + [i * n, j * n] for i in (-1, 0, 1) for j in (-1, 0, 1)]); q = np.stack([xx + nz(1.5) * 5, yy + nz(1.5) * 5], -1).reshape(-1, 2); d = cKDTree(P9).query(q, 2)[0]; cr = (d[:, 1] - d[:, 0]).reshape(n, n); crack = np.exp(-(cr / 2.4) ** 2) * np.clip(nz(1.6) * .8 + .2, 0, 1); h = h - crack * 2.2 + nz(1.3) * .28 + nz(.6) * .07; gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / 2
    alb = .52 + tone * .07 + nz(1.4) * .06 + nz(.4) * .02 - np.clip(1.6 - h, 0, 1.6) * .22 - crack * .16; im = np.dstack([.5 + gy * .42, .5 + gx * .42, alb]); im = np.uint8(np.clip(im, 0, 1) * 255); cv2.imwrite(f'{OUT}/fin-sunfloor.webp', im, [cv2.IMWRITE_WEBP_QUALITY, 82]); print('sunfloor', os.path.getsize(f'{OUT}/fin-sunfloor.webp')); cv2.imwrite(f'{S}/src/sunfloor.jpg', np.tile(im[..., 2], (2, 2)))
if __name__ == '__main__':
    for n in sys.argv[2:]: globals()[n]()
