"""산군: 호랑이의 몸. 꼬리, 눈알, 이빨, 혀, 수염은 화면에서 만든다(finacts.js의 tigerMold)"""
import numpy as np, cv2
from sculpt import *
BONES = [ # [축이 되는 점, 어느 뼈에 달렸는지]
    ((-62, 104, 0), -1), ((-12, 106, 0), 0), ((48, 110, 0), 1), ((68, 124, 0), 2), ((86, 134, 0), 3), ((93, 128, 0), 4), ((82, 155, 13), 4), ((82, 155, -13), 4),
    ((44, 104, 17), 1), ((30, 66, 19), 8), ((40, 30, 17), 9), ((46, 10, 17), 10), ((44, 104, -17), 1), ((30, 66, -19), 12), ((40, 30, -17), 13), ((46, 10, -17), 14),
    ((-62, 98, 15), 0), ((-45, 63, 20), 16), ((-78, 39, 19), 17), ((-69, 10, 19), 18), ((-62, 98, -15), 0), ((-45, 63, -20), 20), ((-78, 39, -19), 21), ((-69, 10, -19), 22)]
EYE = A(110.6, 147.4, 10.2)
def ear(q):  # 앞이 파인 둥근 귀
    c = A(80.5, 160, 15.5 * q); o = norm(A(.8, .1, .6 * q)); up = norm(A(-.12, .95, .3 * q)); up = norm(up - o * (up @ o)); s = np.cross(up, o); R = np.stack([o, up, s])
    a, b = ell(c, (4.2, 8.8, 8.4), R), ell(c + o * 3.6 + up * .8, (4.2, 6.6, 6.3), R); f = lambda P: -smin(-a(P), b(P), 1.2); f.c = c; f.r = 12; f.o = o; return f
def clay():
    c = Clay(); sw = lambda q, x, y, z: (x, y, z * q)
    c.add(rc((-52, 103, 0), (-14, 100, 0), 25, 28.5, .88), 0).add(rc((-16, 99, 0), (34, 100, 0), 28.5, 31, .9), 1, 9).add(ell((-6, 84, 0), (44, 20, 20)), 1, 10).add(ell((44, 96, 0), (26, 34, 26)), 1, 10).add(rc((10, 116, 0), (46, 122, 0), 13, 15, .8), 1, 10)
    c.add(rc((48, 108, 0), (72, 126, 0), 30, 24, .9), 2, 14).add(rc((70, 126, 0), (88, 138, 0), 22, 18, .92), 3, 10)
    c.both(lambda q: ell(sw(q, -62, 98, 11), (21, 27, 14)), (0, 0), 10).both(lambda q: rc(sw(q, -60, 98, 14), sw(q, -47, 65, 20), 25, 15.5, .7), (16, 20), 10).both(lambda q: rc(sw(q, -46, 65, 20), sw(q, -76, 41, 19), 15, 8.8, .85), (17, 21), 8)
    c.both(lambda q: ell(sw(q, -79, 39, 19), (8.4, 10, 7.4)), (18, 22), 6).both(lambda q: rc(sw(q, -78, 37, 19), sw(q, -70, 14, 19), 8.4, 8.6, .92), (18, 22), 5).both(lambda q: ell(sw(q, -61, 8.4, 19), (15.5, 9.4, 11.6)), (19, 23), 6)
    c.both(lambda q: ell(sw(q, 40, 106, 18), (21, 29, 12)), (8, 12), 10).both(lambda q: rc(sw(q, 41, 97, 18), sw(q, 31, 68, 19), 20, 14.4, .85), (8, 12), 9).both(lambda q: rc(sw(q, 31, 68, 19), sw(q, 39, 32, 17), 14.4, 10.6, .94), (9, 13), 7)
    c.both(lambda q: ell(sw(q, 40, 30, 17), (9.8, 9.8, 9.4)), (10, 14), 4).both(lambda q: rc(sw(q, 40, 30, 17), sw(q, 45, 13, 17), 9.4, 9.8, .98), (10, 14), 4).both(lambda q: ell(sw(q, 54, 8.8, 17), (16, 9.8, 13)), (11, 15), 6)
    for x, z, bs in ((66, 17, (11, 15)), (-49.5, 19, (19, 23))): # 발가락
        for j, dx in ((-1.5, -4), (-.5, 0), (.5, 0), (1.5, -4)): c.both(lambda q: ell(sw(q, x + dx, 6.6, z + j * 6), (7.6, 6.6, 3.7)), bs, 1.8)
    # 머리: 넓은 볼, 두툼한 주둥이, 튼튼한 턱
    c.add(ell((93, 143, 0), (19, 17.5, 18.5)), 4, 8).both(lambda q: ell(sw(q, 90, 134, 12), (14, 14.5, 10)), (4, 4), 6).add(rc((101, 141, 0), (118.5, 139, 0), 13, 9.8, 1.06), 4, 6).add(rc((99, 152.5, 0), (122, 146, 0), 8.8, 6, .98), 4, 5)
    c.both(lambda q: ell(sw(q, 106, 153, 9.4), (8.5, 4.6, 6.4)), (4, 4), 4).both(lambda q: ell(sw(q, 120, 137, 6.2), (9.2, 6.6, 7.8)), (4, 4), 2.6).add(ell((129, 143.4, 0), (3.6, 3.4, 5.8)), 4, 1.8)
    c.add(rc((92, 124, 0), (115, 123, 0), 11, 7.2, 1.16), 5, 4).add(ell((119, 122, 0), (6.8, 6, 7.4)), 5, 4)
    c.cut(ell((112, 129, 0), (19, 1.7, 11.5)), 1.4).cut(ell((106, 127.6, 0), (12, 3.2, 7.6)), 2)
    c.both(lambda q: ell(EYE * A(1, 1, q) + A(.8, 0, 1.2 * q), (4.6, 3.1, 3.8)), (0, 0), 1.6, True); return c.both(ear, (6, 7), 3.4)
FLOW = A((-1, -.25, 0), (-.95, -.4, 0), (-.7, -.75, 0), (-.7, -.7, 0), (-1, -.1, 0), (-.8, -.6, 0), (-.4, .84, 0), (-.4, .84, 0), *[(-.2, -1, 0)] * 16)
def flow(P, N, bi, bw):
    f = (FLOW[bi] * bw[..., None]).sum(1); h = (bi[:, 0] == 4) | (bi[:, 0] == 5); f[h, 2] += .55 * np.sign(P[h, 2]); return norm(f - N * (f * N).sum(1, keepdims=True))
hs = lambda i, k: np.modf(np.abs(np.sin(i * 12.9898 + k * 78.233) * 43758.5453))[0]
def bars(u, v, p, seed, lo=0., hi=.8, w0=.21):
    """줄무늬: u를 따라 되풀이되고 v(0 등, 1 배)로 가며 가늘어진다. 줄마다 길이와 굵기가 다르고 사이사이 짧은 줄이 끼어든다"""
    i = np.floor(u / p); d = np.abs(u / p - i - .5); a = lo + .1 * hs(i, seed); b = hi - .3 * hs(i, seed + 1); t = np.clip((v - a) / np.maximum(b - a, .05), 0, 1); w = w0 * (.7 + .5 * hs(i, seed + 2)) * np.sin(np.pi * np.clip(t * .82 + .16, 0, 1)) ** .7; A1 = np.where((v > a - .02) & (v < b), w - d, -.3)
    j = np.floor(u / p + .5); d2 = np.abs(u / p + .5 - j - .5); c = .3 + .35 * hs(j, seed + 5); L = .16 + .14 * hs(j, seed + 6); w2 = .1 * np.clip(1 - ((v - c) / L) ** 2, 0, 1); return np.maximum(A1, w2 - d2) * p
FACE = [ # 앞에서 본 얼굴 무늬 [(옆, 위)들, 굵기]. 이마에는 임금 왕 자
    ([(0, 176), (0, 168), (0, 158)], [1.5, 1.7, .5]), ([(1, 173), (6, 174), (10, 171)], [1.5, 1.5, .1]), ([(1, 167), (7, 167.6), (12.5, 163)], [1.5, 1.7, .1]), ([(1, 161), (6, 161), (10, 157.6)], [1.1, 1.3, .1]),
    ([(5.4, 145.6), (9, 142.8), (14, 145)], [.2, 1, .8]), ([(4.6, 143), (3.8, 139)], [.8, .1]), ([(14, 146), (17, 150), (19, 156)], [.8, 1.3, .1]), ([(13, 141), (17, 140), (21, 144)], [.3, 1.6, .1]), ([(13, 134), (18, 131), (22, 136)], [.2, 1.9, .1]), ([(14, 127), (18, 122), (22, 126)], [.2, 1.7, .1])]
SIDE = [([(96, 146), (90, 142), (86, 132), (88, 122)], [.2, 2.2, 2, .1]), ([(88, 150), (81, 144), (77, 132), (80, 118)], [.2, 2.6, 2.4, .1]), ([(80, 152), (73, 146), (69, 134)], [.2, 2.4, .1]), ([(100, 143), (95, 138), (94, 130)], [.2, 1.5, .1])]
def warp(P):  # 다리는 짧고 굵게
    P = np.array(P, np.float32); y = P[:, 1]; P[:, 1] = np.where(y < 84, y * (70 / 84), y - 14); return P
def tones(P, N, c, nb):
    """(검은 줄, 흰 털) 세기"""
    bi, bw = c.skin(P, nb); b = bi[:, 0]; x, y, z = P.T; az = np.abs(z); wob = (noise(P, .055) - .5) * 9 + (noise(P + 7, .16) - .5) * 3.4; W = lambda *k: (np.isin(bi, k) * bw).sum(1)
    ax = np.interp(x, [-90, -50, 0, 40, 70], [100, 101, 99, 100, 116]); v = np.arctan2(az * 1.25, y - ax) / np.pi; body = bars(x + wob + (v - .3) * np.interp(x, [-80, 0, 50], [26, 8, -14]), v, 14.5, 3, 0, .8)
    leg = bars(y + wob * .7 + 20, np.clip(.5 - .5 * N[:, 0] * .5 + (.5 - .5 * np.sign(z) * N[:, 2]) * .55 - .2, 0, 1), 12, 9, -.3, .7, .17); nk = bars((x - 40) * .8 + (y - 100) * .6 + wob, np.clip(np.arctan2(az * 1.1, y - (112 + (x - 50) * .6)) / np.pi, 0, 1), 13, 5, 0, .8)
    lw = np.clip((78 - y) / 14, 0, 1); hd = W(4, 5, 6, 7); nw = W(2, 3); s = body * (1 - lw) + leg * lw; s = s * (1 - np.clip(nw * 1.5 - .2, 0, 1)) + nk * np.clip(nw * 1.5 - .2, 0, 1)
    F = np.c_[az + wob * .1, y + (x - 100) * -.25 + wob * .12].astype(np.float32); face = np.min([stroke(F, *m) for m in FACE], axis=0); face = np.where(N[:, 0] > -.1, face, 9); sd = np.min([stroke(np.c_[x + wob * .15, y + wob * .15].astype(np.float32), *m) for m in SIDE], axis=0); sd = np.where(np.abs(N[:, 2]) > .35, sd, 9)
    k = np.clip(hd * 1.6 - .3, 0, 1); s = s * (1 - k) - np.minimum(face, sd) * k; blk = np.clip(.5 + s / 1.1, 0, 1)
    belly = np.clip((v - .74) / .12, 0, 1) * (1 - lw); inner = np.clip((-np.sign(z) * N[:, 2] - .05) * 3, 0, 1) * np.clip((96 - y) / 10, 0, 1); chest = np.clip((N[:, 0] - .35) * 3, 0, 1) * np.clip((x - 40) / 8, 0, 1) * np.clip((122 - y) / 10, 0, 1); foot = np.clip((15 - y) / 8, 0, 1) * .8
    wh = np.maximum.reduce([belly, inner, chest, foot]); hw = np.maximum.reduce([np.clip((136.5 + (x - 100) * .16 - y) / 4, 0, 1), np.clip(1.25 - np.hypot((az - 9.5) / 5.4, (y - 154.5) / 3.6), 0, 1) * (N[:, 0] > 0), np.clip(1.4 - np.hypot((az - 6) / 7.5, (y - 137) / 7), 0, 1) * (x > 112), np.clip(1.3 - np.hypot((x - 107) / 7, (y - 142.4) / 2.6), 0, 1)]) # 흰 볼, 눈 위의 흰 점, 주둥이
    throat = np.clip((v - .62) / .12, 0, 1) * nw; wh = np.maximum(wh * (1 - k), hw * k); return blk * (1 - .75 * foot), np.maximum(wh, throat * (1 - k)), b, k
def coat(P, N, c, nb):
    blk, wh, b, k = tones(P, N, c, nb); wh = np.clip(wh + (noise(P, .35) - .5) * .5 * (wh > .02) * (wh < .98), 0, 1); lo = np.clip((108 - P[:, 1]) / 50, 0, 1)[:, None]; o = A(.86, .40, .10) + (A(.96, .60, .25) - A(.86, .40, .10)) * lo; col = o + (A(1, .965, .90) - o) * wh[:, None]; return col + (A(.075, .055, .05) - col) * blk[:, None], blk, wh, b, k
def make():
    c = clay(); nb = len(BONES); v, f = mesh(c, (-100, -2, -46), (136, 180, 46), 1., 9500); v = c.snap(v, 1); n = c.grad(v); bi, bw = c.skin(v, nb)
    def paint(P, N):
        bi, bw = c.skin(P, nb); F = flow(P, N, bi, bw); s = strands(P, F, .95, 9) * .6 + strands(P, F, .45, 18, 9) * .4; ao = c.ao(P, N); col, blk, wh, b, k = coat(P, N, c, nb); x, y, z = P.T; az = np.abs(z)
        col = col * (.66 + .5 * s + wh * (1 - blk) * .16 * (1 - s))[:, None]; dk = A(.46, .34, .34) + A(.2, .24, .24) * wh[:, None]; col = np.minimum(col * (dk + (1 - dk) * ao[:, None]) * (1 + .12 * wh)[:, None], 1)
        for q in (1, -1): # 귀: 안쪽은 살빛, 뒤는 검고 가운데가 희다
            e = ear(q); g = np.isin(b, (6, 7)) & (z * q > 0); r = np.linalg.norm(P - e.c, axis=1); w = g * np.clip((N @ e.o - .2) * 3, 0, 1) * np.clip((9.4 - r) / 2, 0, 1); col += (A(.62, .36, .30) * (.6 + .5 * s)[:, None] - col) * w[:, None]; bk = g * np.clip((-(N @ e.o) + .1) * 4, 0, 1); col += (A(.07, .05, .05) - col) * bk[:, None]; sp = bk * np.clip((5 - r) / 1.5, 0, 1); col += (A(1, .97, .9) - col) * sp[:, None]
        Q = np.c_[x, y, az]; e = ell(EYE + A(.8, 0, 1.2), (4.6, 3.1, 3.8))(Q); line = k * np.clip(1.5 - np.maximum(e, 0) / 1.2, 0, 1); col += (A(.06, .04, .04) - col) * line[:, None]
        nose = np.clip(1.1 - ell((129, 143.4, 0), (3.6, 3.4, 5.8))(P) / .9, 0, 1) * (x > 125) * (y > 140.4); col += (A(.72, .30, .27) * (.75 + .4 * s)[:, None] - col) * nose[:, None]; phil = (x > 124) * (y < 141) * (y > 130) * np.clip(1.2 - az / .7, 0, 1); col += (A(.12, .06, .06) - col) * phil[:, None]
        pad = (x > 113) * (y > 131) * (y < 141) * (az > 3); dots = np.max([np.clip(1.3 - np.hypot(x - px, y - py) / .75, 0, 1) for px, py in ((122, 137.6), (118.4, 137), (115, 136.4), (121, 134.6), (117, 134), (113.8, 133.6))], axis=0); col += (A(.12, .07, .06) - col) * (pad * dots * .85)[:, None]
        m1, m2 = ell((112, 129, 0), (19, 1.7, 11.5))(P), ell((106, 127.6, 0), (12, 3.2, 7.6))(P); m = np.clip(.8 - np.minimum(m1, m2) / .9, 0, 1) * k; inn = A(.10, .04, .04) + (A(.62, .20, .20) - A(.10, .04, .04)) * np.clip(-(np.minimum(m1, m2)) / 1.2 + .1, 0, 1)[:, None] ; deep = np.clip((10.2 - az) / 2, 0, 1) * np.clip((126 - x) / 4, 0, 1); inn = A(.09, .04, .04) + (A(.60, .19, .19) - A(.09, .04, .04)) * deep[:, None]; col += (inn - col) * m[:, None]
        return col
    H0 = A(100, 142, 0); grow = lambda v: H0 + (v - H0) * (1 + 1.0 * np.clip((v[:, :1] - 76) / 12, 0, 1) * np.clip((v[:, 1:2] - 114) / 8, 0, 1))
    uv = unwrap(v, f, grow); W, H = 1024, 640; img = bake(v, f, uv, W, H, paint, c); uv[..., 1] = uv[..., 1] * H / 1024
    P = c.snap(scatter(v, f, 60000)); N = c.grad(P); Bi, Bw = c.skin(P, nb); b = Bi[:, 0]; x, y, z = P.T; az = np.abs(z); L = np.zeros(len(P)); Wd = np.zeros(len(P)); Lf = np.zeros(len(P)); R = np.full(len(P), 5.)
    def reg(m, l, w, lift, r): L[m], Wd[m], Lf[m], R[m] = l, w, lift, r
    tor = np.isin(b, (0, 1, 8, 12, 16, 20)); reg(tor & (y > 72), 13, 3.6, .06, 6.6); reg(tor & (N[:, 1] < -.35) & (x < 40), 11, 3.6, .28, 5.6); reg(np.isin(b, (2, 3)), 18, 3.8, .14, 4.8); reg(np.isin(b, (2, 3)) & (N[:, 1] < -.1), 23, 4, .24, 4.2); reg(np.isin(b, (1, 2, 8, 12)) & (N[:, 0] > .5) & (y < 116) & (y > 66), 22, 4, .2, 4.4)
    reg(np.isin(b, (3, 4, 5)) & (x < 92) & (az > 9) & (y < 146), 20, 3.8, .34, 3.7); reg(np.isin(b, (4, 5)) & (x < 97) & (x > 84) & (y < 132) & (az > 8), 17, 3.6, .32, 3.6); reg((b == 5) & (y < 121) & (x > 96), 10, 2.8, .3, 3.2); reg((b == 4) & (x < 86) & (N[:, 1] > .2), 12, 3.6, .16, 4.4)
    reg(np.isin(b, (8, 9, 12, 13)) & (N[:, 0] < -.4) & (y > 40) & (y < 90), 9, 3, .3, 5); reg(np.isin(b, (16, 17, 20, 21)) & (N[:, 0] < -.4) & (y > 44), 11, 3.4, .28, 5)
    i = thin(P, R, L > 0); F = flow(P, N, Bi, Bw); rg = np.random.default_rng(4); F = norm(F + np.cross(N, F) * rg.normal(0, .15, (len(P), 1))); L = L * rg.uniform(.75, 1.2, len(P)); q, blk, *_ = coat(P + F * 2, N, c, nb); col = q * (1 - .16 * rg.random((len(P), 1))); i = i[~((blk[i] > .25) & (blk[i] < .6))]
    d, cnt = pack(warp(v), n, uv, f, bi, bw); print('tiger', cnt, 'verts', len(f), 'tris', len(i), 'tufts')
    d['h'] = dict(p=b64(warp(P[i] - N[i] * .8) * 64, np.int16), n=b64(N[i] * 127, np.int8), f=b64(F[i] * 127, np.int8), s=b64(np.c_[L[i] * 4, Wd[i] * 16, Lf[i] * 255], np.uint8), c=b64(np.clip(col[i], 0, 1) * 255, np.uint8), k=b64(Bi[i], np.uint8), w=b64(Bw[i] * 255, np.uint8)); d['b'] = [[*map(float, warp([p])[0]), u] for p, u in BONES]
    return d, tail(img)
def tail(img):  # 아래쪽: 꼬리의 고리 무늬(가로가 뿌리에서 끝, 세로가 등에서 배)와 털 다발의 결
    out = np.zeros((1024, 1024, 3), np.float32); out[:640] = img; r = np.random.default_rng(8); n = lambda w, h, sx, sy: (lambda q: (q - q.mean()) / q.std())(cv2.GaussianBlur(r.random((h, w), np.float32), (0, 0), sigmaX=sx, sigmaY=sy))
    X, Y = np.meshgrid(np.linspace(0, 1, 1024), np.linspace(0, 1, 108)); s = np.clip(.5 + .22 * n(1024, 108, 16, 1.1) + .12 * n(1024, 108, 50, 3), 0, 1)[..., None]; u = X * 8.4 + .07 * n(1024, 108, 14, 9) + .04 * (s[..., 0] - .5); i = np.floor(u); d = np.abs(u - i - .5); w = .2 + .1 * hs(i, 2) - .13 * Y * (X < .7); blk = np.clip((w - d) * 14 + .5, 0, 1); blk = np.maximum(blk, np.clip((X - .9) * 30, 0, 1))[..., None]
    c = A(.90, .47, .15) + (A(1, .95, .86) - A(.90, .47, .15)) * np.clip((Y[..., None] - .55) * 3 + (s - .5), 0, 1); c = c * (.68 + .45 * s); out[648:756] = c + (A(.075, .055, .05) - c) * blk
    s = np.clip(.5 + .2 * n(256, 44, 26, 1.2) + .1 * n(256, 44, 50, 4), 0, 1)[..., None]; g = np.linspace(0, 1, 256)[None, :, None]; out[976:1020, :256] = (.84 + .16 * np.clip(g * 1.5, 0, 1)) * (.76 + .3 * s) * A(1, 1, 1); out[972:, 260:] = 1; g = np.zeros((200, 200), np.uint8); L = lambda *p: cv2.polylines(g, [np.int32(p)], False, 255, 11, cv2.LINE_AA) # 낙관: 山 君
    L((147, 36), (147, 160)); L((114, 84), (114, 160), (180, 160), (180, 84)); L((36, 38), (86, 38), (86, 90), (36, 90)); L((22, 64), (98, 64)); L((60, 38), (56, 90), (26, 134)); L((48, 114), (88, 114), (88, 162), (48, 162), (48, 114))
    e = cv2.GaussianBlur(np.pad(np.ones((184, 184), np.float32), 8), (0, 0), 3) + .16 * n(200, 200, 2.4, 2.4) * .5; t = np.clip(.5 + .16 * n(200, 200, 1.4, 1.4), 0, 1)[..., None]; red = A(.80, .13, .09) * (.78 + .4 * t); m = np.maximum(g / 255., np.clip((.62 - e) * 6, 0, 1))[..., None]; out[764:964, 4:204] = red + (A(1, .93, .82) - red) * m; return out
