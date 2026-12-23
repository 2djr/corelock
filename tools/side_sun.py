"""태양 불사조의 조각들. 자리는 모두 옆모습 그림의 화소. 몸통(흑요석, 금)과 그 위에 얹힌 유리 깃털 서른아홉 장으로 나눈다."""
import cv2, numpy as np
from side import K, spline, ss, spread
from scipy.spatial import cKDTree

def parts(k):
    M = dict(k.masks); fg, gold = M.pop('fg'), M.pop('gold'); fg = fg | k.poly([(1290, 156), (1290, 166), (1330, 166), (1352, 167.4), (1370, 169.6), (1388, 171.3), (1388, 156)]); u, v = k.uu, k.vv; ppu = 124.; bl = k.blur
    # 몸통: 밖으로 뻗은 깃털 끝을 뺀 나머지
    out = k.poly([(955, 0), (957, 92), (1010, 104), (1062, 120), (1090, 126), (1140, 131), (1232, 130.8), (1300, 100), (1300, 0)]) | k.poly([(803, 316), (830, 297), (880, 300), (925, 298), (985, 306), (1040, 312), (1095, 314), (1140, 316), (1200, 318.5), (1242, 319), (1242, 350), (803, 350)])
    one = lambda m: (lambda n, l, st, _: l == 1 + np.argmax(st[1:, 4]))(*cv2.connectedComponentsWithStats(m.astype(np.uint8)))
    body = one(bl(fg & ~out, 1.2) > .5); d = k.dist(body)
    step = lambda a, b, w: bl((u >= a) & (u < b), w); lim = .27 * step(-99, 230, 40) + .31 * step(230, 470, 40) + .45 * step(470, 1080, 60) + .30 * step(1080, 1200, 40) + .15 * step(1200, 9999, 40); R = 26 * step(-99, 230, 40) + 34 * step(230, 470, 40) + 74 * step(470, 1080, 60) + 40 * step(1080, 1200, 40) + 17 * step(1200, 9999, 40)
    loop = k.poly([(455, 285), (555, 298), (660, 299), (720, 312), (805, 316), (805, 345), (700, 410), (480, 410)]); lim = lim * (1 - .38 * bl(loop, 7)); R = R * (1 - .72 * bl(loop, 7))
    H = lim * np.sqrt(np.clip(1 - (1 - np.minimum(d / R, 1)) ** 2, 0, 1)); w = bl(body, 3); H = np.where(d > 4, bl(H, 3) / np.maximum(w, .2), H)
    au = bl(gold, .7); dg = k.dist(gold); H += np.where(body, .035 * np.sqrt(np.clip(dg / 7, 0, 1)) * ss(0, 5, d), 0)
    feathers = np.zeros_like(fg); F = {}
    for n, m in M.items(): m = bl(m, 1.7) > .40; m = one(m & (bl(fg, .8) > .35)); F[n] = m; feathers |= m
    H -= .05 * bl(feathers & (d > 6), 2.2); body, H = k.smooth(body, np.where(body, np.maximum(H, .004), 0), 5)
    P = [dict(n=n, m=body & (u >= a) & (u < b), H=H, whole=body, dense=q, map=1) for n, a, b, q in (('head', 0, 430, 1.25), ('mid', 430, 948, 1.0), ('tail', 948, 1600, 1.1))]
    soft = bl(np.where(body, H + .05 * feathers, 0), 9)
    for i, (n, m) in enumerate(sorted(F.items(), key=lambda q: np.nonzero(q[1])[1].min())):
        ys, xs = np.nonzero(m); a = xs < np.percentile(xs, 2.5); root = np.array([xs[a].mean(), ys[a].mean()]) / K; b = xs > np.percentile(xs, 98); tip = np.array([xs[b].mean(), ys[b].mean()]) / K; L = np.hypot(*(tip - root)); t = np.clip(((u - root[0]) * (tip - root)[0] + (v - root[1]) * (tip - root)[1]) / L ** 2, 0, 1)
        e = k.dist(m); base = np.maximum(soft, np.where(body, H + .045, 0)); base = np.where(m, base, 0); wm = bl(m, 5); base = bl(base, 5) / np.maximum(wm, .05); h = base + .008 + .05 * t + .032 * np.sqrt(np.clip(1 - (1 - np.minimum(e / 9, 1)) ** 2, 0, 1)); P.append(dict(n=n, m=m, H=np.where(cv2.dilate(m.astype(np.uint8), np.ones((9, 9))) > 0, h, 0), dense=.8, keep=1, rings=[(4, 26), (13, 40), (30, 50)], gap=70, edge=4, root=root, i=i, fan=1))
    # 깃털 아래: 흑요석과 용암 금
    rng = np.random.default_rng(11); N = lambda s: (lambda a: a / a.std())(cv2.GaussianBlur(rng.normal(size=(k.H, k.W)).astype(np.float32), (0, 0), s)); wx, wy = N(7) * 1.1, N(7) * 1.1; pts = np.c_[rng.uniform(380, 1320, 620), rng.uniform(60, 340, 620)]; q = np.c_[(u + wx).ravel(), ((v + wy) * 1.5).ravel()]; pts[:, 1] *= 1.5; ds, ix = cKDTree(pts).query(q, 2, workers=-1); gap = (ds[:, 1] - ds[:, 0]).reshape(u.shape); hue = rng.uniform(.6, 1.3, len(pts))[ix[:, 0]].reshape(u.shape)
    crack = np.clip(1 - gap / (1.5 + .5 * N(14)), 0, 1) * ss(-.7, .6, N(20)); halo = np.exp(-gap / 4) * ss(-.7, .6, N(20)); stone = np.array([30, 20, 22.]) * hue[..., None] * (1 + .22 * N(3))[..., None]; lava = stone + halo[..., None] * np.array([4, 24, 96.]) + crack[..., None] * np.array([60, 170, 255.]); lava = np.clip(lava, 0, 255).astype(np.float32); under = bl(feathers, .8)
    eye = np.exp(-((u - 131) / 11) ** 2 - ((v - 270) / 5) ** 2)
    def tex(k, p, col, get):
        r, g, b = col[..., 2], col[..., 1], col[..., 0]; lum = .3 * r + .59 * g + .11 * b; hot = ss(175, 250, np.minimum(np.minimum(r, g), b * 1.25))
        if p.get('fan'):  # 유리: 흰 반사는 붉은 유리색으로 눌러 두고(진짜 반사를 얹는다) 빛나는 정도는 그림 그대로
            tint = col * np.array([.42, .66, 1.]); c = col * (1 - .62 * hot[..., None]) + tint * .62 * hot[..., None]; ln = lum - cv2.GaussianBlur(lum, (0, 0), 7); return c, np.full_like(r, .02), .0002 * np.clip(ln, -25, 25)
        a = get(under)[..., None]; L = np.dstack([get(lava[..., i]) for i in range(3)]); m = get(au); e = get(eye)
        # 금: 색은 고르게, 그림의 밝고 어두운 자리는 조금만
        s = cv2.GaussianBlur(lum, (0, 0), 1.2); wide = cv2.GaussianBlur(s, (0, 0), 14); rel = np.clip((s - wide) / 90, -1, 1); G = np.array([66, 142, 226.]) * (.92 + .30 * rel - .10 * ss(130, 60, s))[..., None]; c = (col * (1 - hot[..., None]) + col * np.array([.42, .66, 1.]) * hot[..., None]) * (1 - a) + L * a; c = c * (1 - m[..., None]) + G * m[..., None]; c = c * (1 - e[..., None]) + np.array([120, 225, 255.]) * e[..., None]
        red = ss(70, 190, r - b * .6) * (1 - a[..., 0]) + a[..., 0] * ss(60, 160, L[..., 2]); glow = np.clip(np.maximum(red * (1 - m), e), 0, 1); ln = lum - cv2.GaussianBlur(lum, (0, 0), 5)
        return c, np.where(m > .5, .5 + .5 * m, .5 - .48 * glow), .0006 * np.clip(ln, -30, 30) * (1 - m) * (1 - a[..., 0]) + .010 * rel * m + .0025 * a[..., 0] * get(np.minimum(gap, 5).astype(np.float32))
    return dict(cam=(1102.4, 249., ppu), ts=2.0, W=2048, parts=P, tex=tex, q=88, ns=.5, nq=90)
