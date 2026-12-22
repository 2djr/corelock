"""화이트 크리스마스의 순록. 뿔과 마구는 화면에서 만든다(finacts.js의 deerMold)"""
import numpy as np
from sculpt import *
BONES = [((-10, 72, 0), -1), ((22, 72, 0), 0), ((40, 88, 0), 1), ((53, 114, 0), 2),
    ((25, 66, 9), 1), ((27, 35, 8.5), 4), ((26, 10, 8.5), 5), ((25, 66, -9), 1), ((27, 35, -8.5), 7), ((26, 10, -8.5), 8),
    ((-38, 70, 9), 0), ((-49, 38, 8.5), 10), ((-45, 10, 8.5), 11), ((-38, 70, -9), 0), ((-49, 38, -8.5), 13), ((-45, 10, -8.5), 14)]
def clay():
    c = Clay(); sw = lambda q, x, y, z: (x, y, z * q); two = lambda f, a, b, k=6: c.both(f, (a, b), k)
    c.add(rc((-34, 73, 0), (16, 72, 0), 14.5, 15.5, .84), 0).add(ell((-38, 74, 0), (18, 16.5, 12.5)), 0, 8).add(ell((24, 71, 0), (19, 19, 13)), 1, 10).add(rc((30, 78, 0), (50, 112, 0), 13.5, 8, .82), 2, 12)
    c.add(ell((55, 118, 0), (10, 8.4, 7.4)), 3, 6).add(rc((58, 117, 0), (75, 109.5, 0), 6.6, 4, .86), 3, 5).add(ell((77, 109, 0), (3.4, 3.2, 3.6)), 3, 2).add(rc((58, 113, 0), (72, 107, 0), 5, 2.8, .8), 3, 4)
    two(lambda q: tube([sw(q, 49, 122, 5), sw(q, 43, 126, 12), sw(q, 39, 127, 19)], [3, 4.2, 1], .6), 3, 3, 3)
    two(lambda q: ell(sw(q, 24, 62, 8), (12, 16, 8)), 4, 7, 8); two(lambda q: rc(sw(q, 25, 56, 9), sw(q, 27, 35, 8.5), 8, 4.4), 4, 7); two(lambda q: rc(sw(q, 27, 35, 8.5), sw(q, 26, 9, 8.5), 4.5, 3.2), 5, 8, 4); two(lambda q: ell(sw(q, 28, 5, 8.5), (5.6, 5.2, 4.2)), 6, 9, 3)
    two(lambda q: ell(sw(q, -40, 66, 8), (14, 17, 8.5)), 10, 13, 8); two(lambda q: rc(sw(q, -39, 58, 9), sw(q, -49, 38, 8.5), 9.6, 4.8), 10, 13); two(lambda q: rc(sw(q, -49, 38, 8.5), sw(q, -45, 9, 8.5), 4.7, 3.2), 11, 14, 4); two(lambda q: ell(sw(q, -43, 5, 8.5), (5.6, 5.2, 4.2)), 12, 15, 3)
    c.add(rc((-52, 80, 0), (-62, 80, 0), 5, 2.6), 0, 5); two(lambda q: tube([sw(q, 60, 121, 7), sw(q, 55, 122.5, 8), sw(q, 50, 120, 8)], [1, 1.6, .8]), 3, 3, 2); return c.both(lambda q: ell(sw(q, 78.5, 110, 2), (1.4, .9, 1)), (0, 0), .6, True)
def make():
    c = clay(); nb = len(BONES); v, f = mesh(c, (-70, -2, -26), (86, 136, 26), 1.1, 2600); v = c.snap(v, 1); n = c.grad(v); bi, bw = c.skin(v, nb)
    flow = lambda P, N: norm((lambda d: d - N * (d * N).sum(1, keepdims=True))(np.where((P[:, 1:2] < 60) | ((P[:, :1] > 30) & (P[:, 1:2] < 112)), A(-.3, -1, 0), A(-1, -.15, 0))))
    def paint(P, N):
        s = strands(P, flow(P, N), 1.2, 7); ao = c.ao(P, N); col = A(.80, .86, 1) + (A(1, .99, .97) - A(.80, .86, 1)) * (.25 + .75 * s)[:, None]; col = col * (A(.5, .58, .82) + (1 - A(.5, .58, .82)) * ao[:, None]); x, y, z = P.T; hoof = np.clip((8.5 - y) / 1.5, 0, 1); col += (A(1, .74, .34) - col) * hoof[:, None]
        Q = np.c_[x, y, np.abs(z)]; e = ell((62.5, 118.6, 6.2), (2.7, 1.9, 1.6))(Q); col += (A(.08, .06, .14) - col) * (np.clip(.9 - e / .7, 0, 1) * (x > 50))[:, None]; col += (1 - col) * (np.clip(.6 - np.linalg.norm(Q - A(63.4, 119.6, 7.2), axis=1) / 1.1, 0, 1) * (x > 50))[:, None]; nose = np.clip(1 - ell((78, 109.4, 0), (3.2, 2.8, 3.2))(P) / .8, 0, 1) * (x > 74); return col + (A(.42, .30, .36) - col) * nose[:, None]
    uv = unwrap(v, f); img = bake(v, f, uv, 512, 480, paint, c); uv = uv * A(.5, 480 / 1024)
    P = c.snap(scatter(v, f, 30000)); N = c.grad(P); Bi, Bw = c.skin(P, nb); b = Bi[:, 0]; ok = (np.isin(b, (1, 2)) & (P[:, 0] > 20) & (P[:, 1] > 52) & (P[:, 1] < 112) & ((N[:, 0] > -.2) | (P[:, 1] > 84))) | ((P[:, 0] < -50) & (P[:, 1] > 74)); i = thin(P, np.full(len(P), 6.2), ok); F = flow(P, N)
    d, cnt = pack(v, n, uv, f, bi, bw); print('deer', cnt, 'verts', len(f), 'tris', len(i), 'tufts'); d['b'] = [[*map(float, p), u] for p, u in BONES]
    d['h'] = dict(p=b64((P[i] - N[i] * .6) * 64, np.int16), n=b64(N[i] * 127, np.int8), f=b64(F[i] * 127, np.int8), s=b64(np.c_[np.full(len(i), 14) * 4, np.full(len(i), 5.4) * 16, np.full(len(i), .22) * 255], np.uint8), c=b64(np.full((len(i), 3), 250), np.uint8), k=b64(Bi[i], np.uint8), w=b64(Bw[i] * 255, np.uint8)); return d, sheet(img)
def sheet(img):  # 왼쪽 위 순록, 오른쪽 위 나무판과 돌, 가운데 밤하늘, 맨 아래 털 결과 흰 띠
    o = np.zeros((1024, 1024, 3), np.float32); o[:480, :512] = img; r = np.random.default_rng(3); G = lambda w, h, sx, sy, s=0: (lambda q: (q - q.mean()) / q.std())(cv2.GaussianBlur(np.random.default_rng(s).random((h, w), np.float32), (0, 0), sigmaX=sx, sigmaY=sy))
    y, x = np.mgrid[0:236, 0:512]; k = y // 26; p = .84 + .035 * G(512, 236, 26, 1.1) + .03 * G(512, 236, 70, 3, 5) + (np.array([.05, -.06, .02, -.03, .07, -.02, .04, -.05, 0, .03])[k]); p *= 1 - .55 * np.exp(-((y % 26) / 1.6) ** 2); o[4:240, 512:] = np.clip(p, 0, 1)[..., None]  # 나무판
    y, x = np.mgrid[0:232, 0:512]; k = y // 29; X = x + (k % 2) * 28; st = .85 + .02 * G(512, 232, 5, 5, 9) + .05 * np.sin(k * 12.9 + (X // 56) * 78.2); st *= 1 - .5 * np.maximum(np.exp(-((y % 29) / 1.8) ** 2), np.exp(-((X % 56) / 1.8) ** 2)); o[244:476, 512:] = np.clip(st, 0, 1)[..., None]  # 돌담
    H, W = 472, 1024; y, x = np.mgrid[0:H, 0:W].astype(np.float32); t = y / H; sky = A(.012, .025, .11) + (A(.10, .17, .44) - A(.012, .025, .11)) * np.clip(t * 1.9, 0, 1)[..., None]; sky += A(.42, .34, .46) * np.exp(-((t - .56) / .11) ** 2)[..., None] * .55; w = lambda s, a: np.sin(x / W * 2 * np.pi * s + a)
    au = np.exp(-((t - .30 - .05 * w(2, 0) - .03 * w(5, 1)) / .07) ** 2) * (.5 + .5 * w(3, 2)); sky += au[..., None] * A(.10, .42, .46) * .35
    for i in range(520): sx, sy = r.integers(2, W - 2), r.integers(2, int(H * .5)); b = r.random() ** 3; cv2.circle(sky, (int(sx), int(sy)), 1 if b < .7 else 2, tuple(float(q) for q in A(.8, .88, 1) * (.4 + .6 * b)), -1, cv2.LINE_AA)
    def ridge(n, s, rough):  # 뾰족한 산마루: 가운데를 계속 꺾는다(좌우가 이어진다)
        q = np.random.default_rng(s); f = q.random(n); amp = .5
        while len(f) < W: m = (f + np.roll(f, -1)) / 2 + (q.random(len(f)) - .5) * amp; f = np.stack([f, m], 1).ravel(); amp *= rough
        f = cv2.resize(f[None].astype(np.float32), (W, 1), interpolation=cv2.INTER_LINEAR)[0]; return (f - f.min()) / (f.max() - f.min())
    blur = lambda f, s: cv2.GaussianBlur(np.tile(f, 3)[None], (0, 0), sigmaX=s)[0, W:2 * W]
    for lay, (base, amp, dark, lit, haze) in enumerate(((.555, .19, A(.10, .15, .36), A(.46, .56, .84), .45), (.60, .12, A(.07, .11, .28), A(.60, .70, .96), .2))):  # 왼쪽 비탈은 달빛, 오른쪽 비탈은 그늘
        f = ridge(8 + lay * 6, 11 + lay * 5, .56); rid = base - amp * f; d = (t - rid) * H; m = np.clip(d / 1.2, 0, 1)[..., None]; L = [np.gradient(blur(f, s)) * W for s in (1.5, 4, 9, 18, 34)]; lev = np.clip(np.log2(np.maximum(d, 1) / 3 + 1) * .9, 0, 3.99); a = lev.astype(int); q = np.take_along_axis(np.stack(L)[:, None].repeat(H, 1), a[None], 0)[0]; q2 = np.take_along_axis(np.stack(L)[:, None].repeat(H, 1), a[None] + 1, 0)[0]; q = q + (q2 - q) * (lev - a)
        sl = 1 / (1 + np.exp(-q * 1.5 + .4)) * np.clip(1.15 - d / H / .16 + .22 * G(W, H, 3, 7, lay + 2), .12, 1); c = dark + (lit - dark) * sl[..., None]; c += (A(.30, .34, .62) - c) * haze * np.clip(d / H / .16, 0, 1)[..., None]; sky += (c - sky) * m
    tr = np.zeros(W, np.float32)
    for i in range(150): cx, h, bw = r.integers(0, W), r.uniform(8, 26), 0; bw = h * .3; tr = np.maximum(tr, np.clip(h * (1 - np.abs((np.arange(W) - cx + W / 2) % W - W / 2) / bw), 0, None))
    m = np.clip((y - (H * .625 - tr)) / 1.2, 0, 1)[..., None]; sky += (A(.05, .09, .21) - sky) * m; sky += (A(.20, .26, .50) - sky) * np.clip((t - .62) / .1, 0, 1)[..., None]
    o[486:486 + H] = np.clip(sky, 0, 1); s = np.clip(.5 + .2 * G(256, 44, 26, 1.2, 4), 0, 1)[..., None]; o[972:] = 1; o[976:1020, :256] = .84 + .2 * s; return o
