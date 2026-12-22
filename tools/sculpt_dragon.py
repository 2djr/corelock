"""용오름의 용 머리와 비늘 그림. 몸통, 뿔, 갈기, 이빨은 화면에서 만든다(finacts.js의 dragonMold). 목이 시작되는 곳이 원점"""
import numpy as np
from sculpt import *
BONES = [((0, 0, 0), -1), ((16, -9, 0), 0), ((74, 4, 0), 0)] # 머리, 아래턱, 코
TILT = norm(A((.95, -.30, 0), (.30, .95, 0), (0, 0, 1)))
EYE = A(37.5, 12.5, 11.4); ER = A(6.6, 3.1, 2.8)
sw = lambda q, x, y, z: (x, y, z * q)
def clay():
    c = Clay(); two = lambda f, b=0, k=5, cut=False: c.both(f, (b, b), k, cut)
    c.add(rc((-34, -8, 0), (4, 0, 0), 23, 22, .92), 0).add(ell((14, 5, 0), (25, 20, 19)), 0, 10).add(rc((24, 6, 0), (66, -1, 0), 15.5, 9.4, .98), 0, 9)
    c.add(ell((73, 1, 0), (9.5, 8.6, 10.6)), 2, 5); two(lambda q: ell(sw(q, 74, 5.4, 6.2), (6.4, 5.4, 4.6)), 0, 3)  # 콧등과 콧방울
    c.add(tube([(30, 19, 0), (44, 13.5, 0), (58, 8.6, 0), (68, 8, 0)], [3, 4, 3, 2]), 0, 5)  # 콧대
    two(lambda q: tube([sw(q, 17, 20, 13), sw(q, 28, 22, 13), sw(q, 40, 18.4, 12), sw(q, 48, 12.4, 10)], [4, 5, 3.8, 1.4]), 0, 4)  # 눈두덩
    two(lambda q: ell(sw(q, 10, -3, 14), (17, 14, 8.6)), 0, 7); two(lambda q: rc(sw(q, 30, 2, 13), sw(q, 58, -4, 9), 5, 3.4), 0, 5); two(lambda q: tube([sw(q, 34, -5, 12), sw(q, 52, -8.4, 10), sw(q, 68, -7.6, 8.6), sw(q, 77, -5, 4)], [2, 2.8, 2.6, 1.8]), 0, 3)  # 볼과 윗입술
    c.add(rc((10, -12, 0), (34, -20, 0), 13, 8.6, .98), 1, 7).add(rc((32, -20, 0), (60, -27, 0), 8.2, 5.6, 1.12), 1, 5).add(ell((63, -27, 0), (6.6, 5.4, 6.8)), 1, 3); two(lambda q: tube([sw(q, 26, -13, 11), sw(q, 44, -18.6, 9.4), sw(q, 60, -22.4, 6.6)], [2, 2.4, 1.8]), 1, 3)  # 아래턱과 아랫입술
    c.cut(rc((36, -12, 0), (72, -16, 0), 2.4, 5.6, 1.5), 2.5)  # 입속
    two(lambda q: ell(sw(q, 80, 5.6, 6.6), (3.2, 2.2, 2.4)), 0, 1.4, True); two(lambda q: ell(tuple(EYE * A(1, 1, q)), ER * 1.02, TILT), 0, 1.6, True)
    ear = lambda q: tube([sw(q, 6, 12, 17), sw(q, -8, 17, 28), sw(q, -26, 18, 38), sw(q, -38, 14, 43)], [5, 7.4, 6, .8], .62)
    return two(ear, 0, 4)
def make():
    c = clay(); v, f = mesh(c, (-60, -40, -48), (88, 34, 48), 1., 5200); v = c.snap(v, 1); n = c.grad(v); bi, bw = c.skin(v, 3, 6)
    flow = lambda P, N: norm((lambda d: d - N * (d * N).sum(1, keepdims=True))(np.broadcast_to(A(-1, .12, 0), P.shape)))
    def paint(P, N):
        x, y, z = P.T; az = np.abs(z); s = strands(P, flow(P, N), .9, 9); ao = c.ao(P, N); jaw = (c.skin(P, 3, 3)[0][:, 0] == 1)
        top = np.clip((N[:, 1] - .15) * 1.6, 0, 1) * np.clip((74 - x) / 14, 0, 1) * (~jaw); side = np.clip((y + 3 + .10 * (x - 20)) / 12, 0, 1)
        col = A(.70, .78, .97) + (A(.97, .98, 1) - A(.70, .78, .97)) * (.2 + .8 * s)[:, None]; blue = A(.10, .20, .60) + (A(.22, .42, .92) - A(.10, .20, .60)) * s[:, None]; k = np.clip(top * .9 + .55 * side * (x < 52) * (~jaw), 0, 1) * (.72 + .35 * noise(P, .5)); col += (blue - col) * np.clip(k, 0, .95)[:, None]
        # 비늘 결: 머리 위와 볼
        g = np.abs(np.sin(x * .52 + (np.floor((az * 1.1 + y * .5) / 4.4) % 2) * 1.57)) ** .35 * np.abs(np.sin((az * 1.1 + y * .5) / 4.4 * np.pi)) ** .3; m = np.clip(k * 1.4, 0, 1) * (x < 46); col *= (1 - .38 * m * (1 - g))[:, None]
        col = col * (A(.34, .38, .68) + (1 - A(.34, .38, .68)) * ao[:, None])
        inn = c_in(P) * np.clip((x - 24) / 8, 0, 1); col += (A(.50, .10, .17) * (.55 + .6 * ao)[:, None] - col) * inn[:, None]
        lip = np.min([tube([(34, -8, 12.5), (52, -11.2, 10.8), (68, -10.4, 9), (78, -8, 4)], [.7, .9, .9, .7])(np.c_[P[:, :2], az]), tube([(28, -11.4, 12), (44, -16.4, 10.6), (60, -20.4, 7.6)], [.6, .8, .6])(np.c_[P[:, :2], az])], axis=0); col += (A(.13, .10, .26) - col) * np.clip(.9 - lip / .9, 0, 1)[:, None]
        Q = np.c_[P[:, :2], az]; e = ell(tuple(EYE), ER, TILT)(Q); e2 = (Q - EYE) @ TILT.T; line = np.clip(1.2 - np.maximum(e - .5, 0) / 1.3, 0, 1) * (np.abs(x - 37) < 14); col += (A(.05, .04, .14) - col) * line[:, None]
        iris = (e < .2) * np.clip((3.3 - np.hypot(e2[:, 0], e2[:, 1])) / .7, 0, 1); pup = np.clip(1.5 - np.hypot(e2[:, 0] * 2.6, e2[:, 1] * .55) / 1.05, 0, 1); col += (A(1., .78, .22) * (.8 + .3 * np.clip(-e2[:, 1], -1, 1))[:, None] - col) * iris[:, None]; col += (A(.04, .02, .06) - col) * (iris * pup)[:, None]
        nz = np.clip(1.1 - ell((80, 5.6, 6.6), (3.2, 2.2, 2.4))(Q) / 1.2, 0, 1); col += (A(.10, .09, .22) - col) * nz[:, None]; er = (az > 22) * np.clip((N[:, 0] * .7 - N[:, 1] * .5 + .1) * 2.4, 0, 1); return col + (A(.55, .32, .50) - col) * (er * .55)[:, None]
    def c_in(P): return np.clip(1 - rc((36, -12, 0), (72, -16, 0), 2.4, 5.6, 1.5)(P) / 1.1, 0, 1)
    grow = lambda v: A(30, 0, 0) + (v - A(30, 0, 0)) * (1 + .5 * np.clip((v[:, :1] - 14) / 12, 0, 1))
    uv = unwrap(v, f, grow); img = bake(v, f, uv, 1024, 512, paint, c); uv = uv * A(1, .5)
    P = c.snap(scatter(v, f, 30000)); N = c.grad(P); Bi, Bw = c.skin(P, 3, 6); x, y, z = P.T; az = np.abs(z); L = np.zeros(len(P)); W = np.zeros(len(P)); Lf = np.zeros(len(P)); R = np.full(len(P), 6.)
    def reg(m, l, w, lift, r): L[m], W[m], Lf[m], R[m] = l, w, lift, r
    reg((x < 8) & (x > -36), 46, 9.5, .30, 6.4); reg((x < 16) & (x > -6) & (y < 6) & (az > 9), 40, 8, .34, 6); reg((x < 22) & (x > 0) & (N[:, 1] > .5), 34, 7, .2, 6); reg((x > 4) & (x < 60) & (N[:, 1] < -.5) & (y < -18) & (Bi[:, 0] == 1), 24, 5.5, .7, 5.4); reg((x > 17) & (x < 27) & (y > 17) & (az > 8), 20, 5, .45, 4.6); reg((az > 24) & (N[:, 0] < .3), 18, 5, .3, 5.4)
    i = thin(P, R, L > 0); rg = np.random.default_rng(4); d = np.broadcast_to(A(-1, .12, 0), P.shape).copy(); u = (y < -10) & (x > 0); d[u] = (-.75, -.65, 0); d[:, 2] += .35 * np.sign(z) * (az > 6); d += rg.normal(0, .15, d.shape); F = norm(d - N * (d * N).sum(1, keepdims=True)); L = L * rg.uniform(.75, 1.3, len(P))
    dt, cnt = pack(v, n, uv, f, bi, bw); print('dragon', cnt, 'verts', len(f), 'tris', len(i), 'tufts'); dt['b'] = [[*map(float, p), u] for p, u in BONES]
    dt['h'] = dict(p=b64((P[i] - N[i] * 1.) * 64, np.int16), n=b64(N[i] * 127, np.int8), f=b64(F[i] * 127, np.int8), s=b64(np.clip(np.c_[L[i] * 4, W[i] * 16, Lf[i] * 255], 0, 255), np.uint8), c=b64(np.full((len(i), 3), 252), np.uint8), k=b64(Bi[i], np.uint8), w=b64(Bw[i] * 255, np.uint8)); return dt, sheet(img)
def sheet(img):  # 위 절반 머리. 520~776 몸통 비늘(가로로 이어진다. 위가 등, 아래가 배), 784~968 물결, 맨 아래 갈기 결과 흰 띠
    o = np.zeros((1024, 1024, 3), np.float32); o[:512] = img; G = lambda w, h, sx, sy, s: (lambda q: ((q - q.mean()) / q.std())[:, w:2 * w])(cv2.GaussianBlur(np.tile(np.random.default_rng(s).random((h, w), np.float32), (1, 3)), (0, 0), sigmaX=sx, sigmaY=sy))
    H, W = 256, 1024; y, x = np.mgrid[0:H, 0:W].astype(np.float32); cw, ch = 32., 21.33; best = np.full((H, W), -1e3, np.float32); d0 = np.zeros((H, W), np.float32); idn = np.zeros((H, W), np.float32)
    for r in range(-1, 10):  # 비늘: 앞쪽(왼쪽) 줄이 뒤쪽 줄을 덮는 물고기 비늘
        for q in range(-2, 35):
            cx, cy = q * cw, r * ch + (q % 2) * ch / 2; dx, dy = (x - cx) / (cw * 1.18), (y - cy) / (ch * .60); m = (dx > -.7) & (np.sqrt(np.maximum(dx, 0) ** 2 + dy ** 2 * .98) < 1); pr = -float(q); w = m & (pr > best); best[w] = pr; d0[w] = np.sqrt(np.maximum(dx, 0) ** 2 + dy ** 2)[w]; idn[w] = ((q % 32) * 7.13 + (r % 12) * 3.7) % 1
    base = A(.05, .10, .42) + (A(.14, .30, .86) - A(.05, .10, .42)) * np.clip(.35 + .5 * idn + .35 * (1 - d0), 0, 1)[..., None]; ed = np.clip((d0 - .74) / .1, 0, 1) * np.clip((1.02 - d0) / .06, 0, 1); base += (A(.62, .80, 1) - base) * (ed * .75)[..., None]; base *= (1 - .55 * np.clip((d0 - .92) / .08, 0, 1))[..., None]
    fl = np.clip((G(W, H, 3, 2, 3) - 1.7) * 2, 0, 1); base += (A(.95, .98, 1) - base) * fl[..., None]; gd = np.clip((G(W, H, 5, 3, 9) - 1.9) * 2, 0, 1); base += (A(1, .80, .36) - base) * gd[..., None]
    b0 = 178 + 5 * np.sin(x / W * 2 * np.pi * 16); bel = np.clip((y - b0) / 2, 0, 1); ph = ((x + (y - 178) * .25) % 32) / 32; pl = A(.66, .74, .95) + (A(.98, .98, 1) - A(.66, .74, .95)) * np.clip(1.2 - ph, 0, 1)[..., None]; pl *= (1 - .5 * np.exp(-((ph - .985) / .03) ** 2) - .4 * np.exp(-(ph / .02) ** 2))[..., None]; pl *= (1 - .25 * np.clip((y - 200) / 56, 0, 1))[..., None]; base += (pl - base) * bel[..., None]; base += (A(.92, .74, .36) - base) * (np.exp(-((y - b0) / 2.2) ** 2) * .85)[..., None]
    X = np.c_[x.ravel() * .5, y.ravel()].astype(np.float32)  # 금빛 구름무늬 둘
    for ox, s in ((60, 1), (316, -1)):
        S = [([(0, 96), (34, 84), (66, 98), (98, 124), (134, 122)], [.4, 3, 3.6, .4]), ([(34, 86), (30, 62), (52, 50), (70, 64), (62, 80), (50, 74), (54, 66)], [2.6, 2.8, 2.2, .5]), ([(98, 124), (92, 98), (112, 84), (130, 96), (122, 110), (110, 104)], [2.4, 2.8, 2, .5]), ([(66, 98), (84, 84), (90, 60), (108, 52)], [2, 2.4, .3]), ([(16, 90), (8, 112), (24, 126)], [2, 2.2, .3])]; d = np.min([stroke(X - A(ox, 0), [(px, 88 + (py - 88) * s) for px, py in p], w) for p, w in S], axis=0).reshape(H, W); m = np.clip(.5 - d / 1.2, 0, 1); dk = np.clip(1.4 - d / 2.4, 0, 1); base *= (1 - .5 * dk * (1 - m))[..., None]; base += (A(1, .80, .38) * (.82 + .22 * np.sin(y * .9 + x * .2))[..., None] - base) * m[..., None]
    o[520:776] = np.clip(base, 0, 1); H = 184; y, x = np.mgrid[0:H, 0:W].astype(np.float32); t = y / H  # 물결: 위가 물마루의 거품, 아래가 깊은 물
    q = x + 40 * np.sin(t * 3 + G(W, H, 60, 30, 5) * .8); st = np.clip(.5 + .22 * G(W, H, 5, 40, 12) + .16 * G(W, H, 14, 26, 13), 0, 1); wv = A(.03, .16, .40) + (A(.30, .74, .92) - A(.03, .16, .40)) * (np.clip(1.05 - t, 0, 1) ** 1.2 * .75 + .35 * st)[..., None]; fo = np.clip((G(W, H, 7, 5, 21) * .5 + G(W, H, 3, 2.4, 22) * .4 + 2.1 - t * 5.4) * 1.6, 0, 1) + np.clip((st - .74) * 4, 0, 1) * (1 - t) * .8; wv += (A(.96, .99, 1) - wv) * np.clip(fo, 0, 1)[..., None]; o[784:784 + H] = np.clip(wv, 0, 1)
    n = cv2.GaussianBlur(np.random.default_rng(4).random((44, 256), np.float32), (0, 0), sigmaX=26, sigmaY=1.2); n = np.clip(.5 + .22 * (n - n.mean()) / n.std(), 0, 1)[..., None]; g = np.linspace(0, 1, 256)[None, :, None]; o[972:] = 1; o[976:1020, :256] = (A(.62, .72, .98) + (1 - A(.62, .72, .98)) * np.clip(g * 1.7, 0, 1)) * (.78 + .3 * n); return o
