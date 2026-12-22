"""불새의 몸통, 목, 머리. 날개깃과 꼬리깃은 화면에서 만든다(finacts.js의 birdMold)"""
import numpy as np
from sculpt import *
BONES = [((-10, 2, 0), -1), ((-30, 2, 0), 0), ((24, 2, 0), 0), ((44, 4, 0), 2), ((62, 5, 0), 3), ((78, 6, 0), 4), ((92, 0, 0), 5)]  # 몸, 꽁무니, 목 셋, 머리, 아래 부리
def clay():
    c = Clay(); sw = lambda q, x, y, z: (x, y, z * q)
    c.add(ell((6, -3, 0), (34, 21, 19)), 0).add(rc((0, -1, 0), (-42, 3, 0), 19, 11.5, .92), 0, 12).add(rc((-36, 3, 0), (-64, 6, 0), 11.5, 6, .95), 1, 10).both(lambda q: ell(sw(q, 4, 8, 12), (20, 10, 9)), (0, 0), 10)
    c.add(rc((20, 0, 0), (44, 4, 0), 16.5, 11, .92), 2, 14).add(rc((44, 4, 0), (62, 5, 0), 11, 8.4, .95), 3, 8).add(rc((62, 5, 0), (78, 6, 0), 8.4, 8, .95), 4, 6)
    c.add(ell((84, 7, 0), (12.5, 9.6, 8.2)), 5, 6).both(lambda q: ell(sw(q, 86, 3, 4), (9, 6.4, 5)), (5, 5), 4).add(rc((86, 9.5, 0), (99, 6.4, 0), 6.4, 4, .9), 5, 5)
    c.add(tube([(94, 5.2, 0), (104, 4.8, 0), (111, 2, 0), (114, -2.6, 0)], [5.4, 4, 2.4, .5], .72), 5, 2.4).add(tube([(92, -.8, 0), (102, -1.4, 0), (108.5, -2.2, 0)], [4, 2.5, .7], .72), 6, 1.6)
    c.both(lambda q: tube([sw(q, 109, -.1, 0), sw(q, 101, 1.1, 3.4), sw(q, 93, 1.6, 6)], [.5, .7, .4]), (5, 5), .8, True).both(lambda q: ell(sw(q, 91.4, 7.2, 7.1), (3.7, 2.4, 1.7)), (5, 5), 1.2, True).both(lambda q: tube([sw(q, 86, 11, 6.2), sw(q, 92.5, 10.8, 6.6), sw(q, 98, 7.6, 4.8)], [1.2, 1.6, .7]), (5, 5), 1.6)
    return c.both(lambda q: ell(sw(q, 103, 5.6, 2.9), (1.6, .8, .9)), (5, 5), .6, True)
def make():
    c = clay(); nb = len(BONES); v, f = mesh(c, (-76, -30, -30), (120, 26, 30), .8, 5200); v = c.snap(v, 1); n = c.grad(v); bi, bw = c.skin(v, nb, 5)
    flow = lambda P, N: norm(A(-1, .04, 0) - N * (N @ A(-1, .04, 0))[:, None])
    def tone(P, N):  # 등은 짙은 붉은빛, 가슴은 금빛
        g = np.clip((-N[:, 1] * .9 + (P[:, 0] - 2) / 46 - .1), 0, 1) * np.clip((P[:, 0] + 34) / 30, 0, 1) * np.clip((66 - P[:, 0]) / 20, 0, 1); b = np.clip(N[:, 1] * .7 + .3, 0, 1); r = A(.86, .15, .08) + (A(.60, .05, .07) - A(.86, .15, .08)) * b[:, None]; return r + (A(1, .66, .27) - r) * g[:, None], g
    def paint(P, N):
        F = flow(P, N); s = strands(P, F, 1.3, 7) * .6 + strands(P, F, .7, 12) * .4; ao = c.ao(P, N); col, _ = tone(P, N); col = col * (.62 + .55 * s)[:, None] * (A(.5, .3, .4) + (1 - A(.5, .3, .4)) * ao[:, None]); z = np.abs(P[:, 2]); Q = np.c_[P[:, :2], z]
        hd = P[:, 0] > 76; bk = np.clip((P[:, 0] - 95.5 + (np.abs(P[:, 1] - 2)) * .35) / 1.6, 0, 1); beak = A(1, .72, .3) + (A(.52, .2, .1) - A(1, .72, .3)) * np.clip((P[:, 0] - 105) / 8, 0, 1)[:, None]; col += (beak * (.7 + .35 * ao)[:, None] * (.9 + .2 * s)[:, None] - col) * bk[:, None]
        mask = hd * np.clip(1 - np.min([stroke(P[:, :2], [(98, 8.6), (92, 9.6), (84, 8), (74, 9)], [.6, 1.6, 2, .1]), stroke(P[:, :2], [(97, 4), (90, 3), (82, 0), (72, 1)], [.4, 1.3, 1.4, .1])], axis=0) / .9, 0, 1) * (z > 3); col += (A(1, .74, .34) - col) * mask[:, None]
        e = ell((91.4, 7.2, 7.1), (3.7, 2.4, 1.7))(Q); line = hd * np.clip(1.15 - np.maximum(e - .4, 0) / .9, 0, 1); col += (A(.13, .02, .03) - col) * line[:, None]; d = np.hypot(P[:, 0] - 91.7, P[:, 1] - 7.3); iris = hd * (e < .15) * np.clip((2.3 - d) / .5, 0, 1); col += (A(1, .82, .3) - col) * iris[:, None]; col += (A(.08, .01, .02) - col) * (iris * np.clip((1.15 - d) / .4, 0, 1))[:, None]; col += (1 - col) * (iris * np.clip((.55 - np.hypot(P[:, 0] - 92.4, P[:, 1] - 8.1)) / .2, 0, 1))[:, None]
        gape = np.min([tube([(109, -.1, 0), (101, 1.1, 3.4), (93, 1.6, 6)], [.5, .7, .4])(Q)], axis=0); return col + (A(.22, .05, .05) - col) * (hd * np.clip(1 - gape / .5, 0, 1))[:, None]
    H = A(94, 4, 0); uv = unwrap(v, f, lambda v: H + (v - H) * (1 + 1.1 * np.clip((v[:, :1] - 72) / 12, 0, 1))); img = bake(v, f, uv, 1024, 640, paint, c); uv[..., 1] *= 640 / 1024
    P = c.snap(scatter(v, f, 40000)); N = c.grad(P); Bi, Bw = c.skin(P, nb, 5); x = P[:, 0]; k = np.clip((x - 10) / 70, 0, 1); L = 17 - 9.5 * k; W = 8.6 - 4.6 * k; R = 6.6 - 3.4 * k; ok = (x < 88) & ~((x > 80) & (np.abs(P[:, 2]) > 5) & (P[:, 1] < 13)) & (x > -66); i = thin(P, R, ok)
    F = flow(P, N); rg = np.random.default_rng(4); F = norm(F + np.cross(N, F) * rg.normal(0, .12, (len(P), 1))); _, g = tone(P, N); q = 1 - .2 * rg.random((len(P), 1)) * A(1, 1, 1)
    d, cnt = pack(v, n, uv, f, bi, bw); print('bird', cnt, 'verts', len(f), 'tris', len(i), 'tufts'); d['b'] = [[*map(float, p), u] for p, u in BONES]
    d['h'] = dict(p=b64((P[i] - N[i] * .5) * 64, np.int16), n=b64(N[i] * 127, np.int8), f=b64(F[i] * 127, np.int8), s=b64(np.c_[L[i] * 4, W[i] * 16, np.full(len(i), .16) * 255], np.uint8), c=b64(q[i] * 255, np.uint8), k=b64(Bi[i], np.uint8), w=b64(Bw[i] * 255, np.uint8), g=b64((g[i] > .45) * 1, np.uint8)); return d, feathers(img)
def feather(w, h, base, mid, tip, seed, edge=A(1, .82, .42)):  # 가로가 뿌리에서 끝, 세로가 너비. 깃대, 비스듬한 결, 금빛 테
    x, y = np.meshgrid(np.linspace(0, 1, w), np.linspace(-1, 1, h)); r = np.random.default_rng(seed); q = x * w - np.abs(y) * h * .55; n = cv2.GaussianBlur(r.random(w * 2).astype(np.float32).reshape(1, -1), (0, 0), 1.1).ravel(); n = (n - n.mean()) / n.std(); s = n[np.clip(q + h, 0, w * 2 - 1).astype(int)]; b = np.clip(.5 + .2 * s, 0, 1)[..., None]
    t = x[..., None]; c = base + (mid - base) * np.clip(t * 2.2, 0, 1); c = c + (tip - c) * np.clip((t - .5) * 2.1, 0, 1) ** 1.4; c = c * (.62 + .6 * b); e = np.clip((np.abs(y) - .62 + .06 * s) * 3.2, 0, 1)[..., None] * (.25 + .75 * t); c = c + (edge - c) * e * .9; c = c * (1 - .45 * np.exp(-((np.abs(y) - .1) / .07) ** 2)[..., None]); m = np.exp(-(y / .055) ** 2)[..., None]; return c + (A(1, .86, .6) - c) * m * .9
def feathers(img):
    o = np.zeros((1024, 1024, 3), np.float32); o[:640] = img; D, M, T, G = A(.36, .02, .05), A(.80, .09, .07), A(1, .40, .12), A(1, .80, .42)
    o[648:748, :512] = feather(512, 100, D, M, T, 1); o[648:748, 512:] = feather(512, 100, A(.5, .03, .05), A(.88, .14, .07), A(1, .5, .16), 2); o[756:856, :512] = feather(512, 100, M, T, G, 3, A(1, .95, .7)); o[756:856, 512:] = feather(512, 100, A(.7, .06, .05), A(.95, .2, .07), A(1, .68, .25), 4)
    o[864:964] = feather(1024, 100, M, A(.95, .28, .08), G, 5, A(1, .9, .55)); o[976:1020, :256] = feather(256, 44, A(.42, .03, .05), A(.80, .10, .07), A(.98, .36, .12), 6); o[976:1020, 256:512] = feather(256, 44, A(.80, .3, .1), A(1, .58, .2), A(1, .86, .5), 7); o[976:1020, 520:] = 1; o[964:976, 700:860] = 1; o[1020:, 520:] = 1; return o
