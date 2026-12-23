"""문폴의 조각들. 자리는 모두 옆모습 그림의 화소. 금이 간 자리(금으로 이은 자리)를 따라 떼어 낸다."""
import cv2, numpy as np
from side import K, spline, ss
# 금으로 이은 금: [꺾은선, 굵기]
SEAM = dict(
    neck=[(494, 298), (500, 294.5), (522, 284.4), (536.5, 274), (556, 267), (573, 259), (589, 246), (602, 242.7), (618, 238.5), (632, 235)],
    brow=[(1159, 186), (1162.7, 182), (1175, 174), (1202, 156), (1226.7, 140.4), (1236, 131.5), (1235.5, 113.7), (1248, 99.5), (1269, 87), (1284, 82)],
    back=[(1218, 203), (1235, 206.5), (1251.6, 211.5), (1283.6, 222), (1312, 233), (1333.4, 248), (1349, 253)],
    nape=[(1349, 253), (1379.6, 252.4), (1411.6, 248.8), (1429.4, 247), (1450.7, 231), (1479, 208), (1487, 192), (1489, 184)],
    heel=[(1349, 253), (1347, 262), (1351, 277), (1360, 295), (1365, 316), (1378, 343)],
    s1=[(627, 155), (630, 158.3), (641.7, 160), (649.3, 165), (650, 175), (656.7, 181.7), (670, 189.3)],
    s2=[(762, 166), (770, 165), (793, 162.3), (823, 166.7), (836.7, 171.7), (850, 185), (863.3, 193.3), (873.3, 197.3)],
    hem=[(873.3, 197.3), (900, 195.5), (926.7, 193.3)], fork1=[(657, 183), (650, 190), (640, 194)])
WIDE = dict(neck=5.2, brow=4.4, back=5.4, nape=4.6, heel=4.6, s1=3.4, s2=3.2, hem=3.4, fork1=2.2)

def parts(k):
    M = k.masks; main, grip, s1, s2 = (M[n] for n in ('main', 'grip', 's1', 's2')); u, v = k.uu, k.vv; ppu = 124.; from relief_puff import puff
    def height(m, wide, lim):  # 둥글게 부푼 두께(단위). wide 옆으로 늘이는 정도, lim 가장 두꺼운 반폭
        ys, xs = np.nonzero(m); b = (slice(max(0, ys.min() - 3), ys.max() + 4), slice(max(0, xs.min() - 3), xs.max() + 4)); small = cv2.resize(m[b].astype(np.uint8), None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA) > 0; h = np.zeros(m.shape, np.float32); q = puff(small); q = cv2.resize(q, (m[b].shape[1], m[b].shape[0]), interpolation=cv2.INTER_LINEAR); d = cv2.distanceTransform(m[b].astype(np.uint8), cv2.DIST_L2, cv2.DIST_MASK_PRECISE) / K; q = np.where(m[b], np.minimum(q, np.sqrt(np.maximum(d, 0) * 200)), 0); w = cv2.GaussianBlur(m[b].astype(np.float32), (0, 0), 2.6); q = np.where(d > 3, cv2.GaussianBlur(q.astype(np.float32), (0, 0), 2.6) / np.maximum(w, .1), q); h[b] = q / ppu; h *= wide; return lim * np.tanh((h / lim) ** 1.0)
    front = k.blur(u < 440, 26); lim = .2 * k.blur(u < 700, 60) + .27 * k.blur((u >= 700) & (u < 1010), 50) + .68 * k.blur(u >= 1010, 70)
    H = height(main, 1.0 + .75 * front, lim)
    # 등성이: 빛이 또렷하게 갈라지는 자리 [꺾은선, 높이, 폭]. 움푹한 자리는 다각형
    def ridge(P, a, w, fade=(.08, .12)): d, t = k.near(spline(P)); return a * np.exp(-d / w) * ss(0, fade[0], t) * ss(1, 1 - fade[1], t)
    top = spline([(1240, 131), (1262, 119), (1290, 108.5), (1320, 102), (1350, 100), (1385, 103), (1408, 109)]); low = spline([(1165, 181), (1210, 197), (1250, 210), (1300, 222), (1340, 229), (1385, 232)])
    dish = k.poly(np.concatenate([top, [(1440, 135), (1455, 175), (1440, 215)], low[::-1]])); soft = k.blur(dish, 22); hard = k.blur(dish, 2.2); far = k.blur(u > 1385, 26); H -= .055 * (hard * (1 - far) + soft * far) * k.blur(k.dist(dish) > 1, 9)
    H += ridge([(455, 204), (500, 214), (560, 235), (620, 248), (700, 253.5), (780, 252), (850, 248), (920, 238), (1000, 222.5), (1060, 211.5), (1110, 206.5), (1160, 205), (1205, 206)], .022, 5) + ridge([(455, 203), (400, 184), (340, 168), (270, 156), (200, 151.5)], .012, 3.5)
    H += ridge([(395, 280), (430, 268), (452, 254), (461.5, 242), (457, 228), (440, 212), (410, 197), (370, 184.5)], .02, 5)
    main, H = k.smooth(main, np.where(main, np.maximum(H, 0), 0))
    # 조각마다: 이음매를 따라 자른다
    side = lambda P: k.poly(P); neck, brow, back, nape, heel = (SEAM[n] for n in ('neck', 'brow', 'back', 'nape', 'heel'))
    fork_ = side([(0, 100), (640, 100), *neck[::-1], (480, 320), (0, 320)]); tail_ = side([*nape, (1536, 150), (1536, 440), (1340, 440), (1352, 402), (1371, 372), *heel[::-1]]); s3_ = side([(900, 60), (1290, 60), *brow[::-1], (1150, 193.5), (900, 193.5)])
    under = spline([(955, 203), (985, 205), (1020, 202), (1056, 197.5), (1092, 193.7), (1127, 192.8), (1163, 194), (1198, 198.4), (1218, 203)], 8); cap_ = side([(900, 0), (1536, 0), (1536, 184), *nape[::-1], *back[::-1], *under[::-1]])
    fork = main & fork_; tail = main & tail_ & ~fork_; s3 = main & cap_ & s3_ & ~tail_; hood = main & cap_ & ~s3_ & ~tail_; stem = main & ~fork & ~tail & ~s3 & ~hood
    one = lambda m: (lambda n, l, st, _: l == 1 + np.argmax(st[1:, 4]))(*cv2.connectedComponentsWithStats(m.astype(np.uint8)))
    # 떠 있는 껍질: 넓게 부풀려 총 위를 덮는다
    H1, H2 = height(s1, 2.3, .33), height(s2, 1.9, .43); H1 += ridge([(484, 166), (530, 180), (575, 187.5), (620, 191), (660, 190), (678, 184), (700, 164), (722, 152)], .02, 4); H2 += ridge([(716, 213), (780, 212), (830, 205), (880, 198.5), (936, 192), (948, 172), (968, 150), (985, 138)], .025, 5); (s1, H1), (s2, H2) = k.smooth(s1, np.where(s1, H1, 0), 4), k.smooth(s2, np.where(s2, H2, 0), 5)
    a1 = side([(400, 100), *SEAM['s1'][:1], *SEAM['s1'], (674, 215), (400, 240)]); a2 = side([(690, 150), (762, 160), *SEAM['s2'], (882, 240), (690, 240)])
    # 손잡이: 가죽 몸통과 금테
    grip, HG = k.smooth(grip, height(grip, 1.7, .235), 5)
    P = [dict(n='fork', m=fork, H=H, dense=1.0), dict(n='stem', m=stem, H=H), dict(n='s3', m=s3, H=H, dense=1.15), dict(n='hood', m=hood, H=H, dense=1.25), dict(n='tail', m=tail, H=H, dense=1.2), dict(n='s1a', m=s1 & a1, H=H1, dense=1.3), dict(n='s1b', m=s1 & ~a1, H=H1, dense=1.3), dict(n='s2a', m=s2 & a2, H=H2, dense=1.3), dict(n='s2b', m=s2 & ~a2, H=H2, dense=1.3), dict(n='grip', m=grip, H=np.where(grip, HG, 0))]
    for p in P: p['m'] = one(p['m']); p['g'] = .002; p['q'] = 6; p['whole'] = s1 if p['n'][:2] == 's1' else s2 if p['n'][:2] == 's2' else grip if p['n'] == 'grip' else main
    # 색: 백자와 코발트는 다시 칠하고(그림의 푸른 정도만 읽는다), 금은 이음매를 따라 새로 놓는다
    rng = np.random.default_rng(5); wob = cv2.GaussianBlur(rng.normal(size=(k.H, k.W)).astype(np.float32), (0, 0), 7); wob /= wob.std(); fine = cv2.GaussianBlur(rng.normal(size=(k.H, k.W)).astype(np.float32), (0, 0), 2.2); fine /= fine.std()
    G = np.zeros((k.H, k.W), np.float32)
    for n, L in SEAM.items():
        d, t = k.near(spline(L, 10)); w = WIDE[n] * .5 * (1 + .32 * wob + .1 * fine) * np.where((n == 'heel') | (n == 'fork1'), ss(1.02, .5, t) * .8 + .2, 1); G = np.maximum(G, np.clip(1 - d / np.maximum(w, .7), -1, 1))
    lampy = np.zeros((k.H, k.W), np.float32)
    for P0, m in ((np.concatenate([spline([(468, 170), (500, 175), (545, 183), (590, 188), (640, 193), (668, 191.5), (679, 184), (700, 165), (722, 151), (740, 143)]), [(760, 230), (468, 230)]]), s1), (np.concatenate([spline([(690, 215.5), (740, 214.5), (790, 210), (840, 203.5), (880, 199.5), (937, 192.5), (948, 172), (966, 151), (984, 137), (1004, 125)]), [(1010, 240), (690, 240)]]), s2), (np.concatenate([spline([(975, 187), (1000, 186.5), (1040, 181), (1090, 178), (1130, 179), (1162, 182.5), (1200, 194)]), [(1220, 215), (960, 215)]]), s3 | hood)): lampy = np.maximum(lampy, k.blur(k.poly(P0), .8) * m)
    def tex(k, p, col, get):
        b, g, r = (np.maximum(col[..., i], 1) for i in range(3)); n = p['n']; t = np.clip(1.08 - 1.25 * cv2.GaussianBlur(r, (0, 0), 1.1) / cv2.GaussianBlur(b, (0, 0), 1.1), 0, 1) ** 1.15; t *= ss(.04, .2, t); gold = get(G); au = ss(.02, .22, gold); la = get(lampy); shine = get(np.float32(np.zeros((k.H, k.W))))
        if n == 'grip':
            lum = cv2.cvtColor(np.clip(col, 0, 255).astype(np.uint8), cv2.COLOR_BGR2GRAY).astype(np.float32); warm = ss(12, 46, r - b) * ss(60, 120, r); trim = np.clip(cv2.GaussianBlur(warm, (0, 0), .9) * 1.25, 0, 1); body = np.dstack([lum * .30 + 26, lum * .28 + 22, lum * .28 + 22]); ln = lum - cv2.GaussianBlur(lum, (0, 0), 6); return body * (1 - trim[..., None]) + np.array([98, 168, 226.]) * trim[..., None], .5 + .5 * trim, .0009 * np.clip(ln, -20, 20) * (1 - trim) + .012 * cv2.GaussianBlur(trim, (0, 0), 1.4)
        white, blue, deep = np.array([246, 240, 238.]), np.array([196, 62, 22.]), np.array([120, 26, 8.]); t = t * (1 - la); lum = b / 150; c = white * (1 - t[..., None]) + (blue * np.clip(lum, 0, 1)[..., None] + deep * (1 - np.clip(lum, 0, 1)[..., None])) * t[..., None]
        glow = np.dstack([np.full_like(b, 255), 90 + 130 * ss(120, 250, b), 20 + 150 * ss(190, 255, b)]) * (.42 + .58 * ss(60, 235, b))[..., None]; c = c * (1 - la[..., None]) + glow * la[..., None]
        c = c * (1 - au[..., None]) + np.array([74, 160, 232.]) * (.86 + .14 * np.clip(gold, 0, 1))[..., None] * au[..., None]; dark = np.clip(1 - np.abs(gold + .12) / .16, 0, 1) * .35 * (1 - la); c *= (1 - dark)[..., None]
        return c, .5 + .5 * au * (1 - .0 * la) - .5 * la * (1 - au), .022 * np.sqrt(np.clip(gold, 0, 1)) - .004 * dark
    return dict(cam=(1084., 230., ppu), ts=2.05, W=2048, parts=P, tex=tex, q=90, ns=.5)
