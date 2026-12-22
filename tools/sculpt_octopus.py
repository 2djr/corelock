"""심해등불의 문어 머리. 팔과 등불은 화면에서 만든다(finacts.js). 그림에는 팔의 살결과 등불 유리도 함께 굽는다"""
import numpy as np, cv2
from sculpt import *
BONES = [((0, 0, 0), -1), ((-20, 34, 0), 0), ((-58, 62, 0), 1)]
def clay():
    c = Clay(); sw = lambda q, x, y, z: (x, y, z * q); a = np.radians(148); rot = np.array([[np.cos(a), np.sin(a), 0], [-np.sin(a), np.cos(a), 0], [0, 0, 1]], np.float32)
    c.add(ell((4, 12, 0), (27, 24, 27)), 0).add(ell((-24, 40, 0), (30, 30, 31)), 1, 16).add(ell((-54, 62, 0), (54, 40, 41), rot), 2, 22).add(ell((-84, 78, 0), (30, 27, 29), rot), 2, 16)
    c.both(lambda q: ell(sw(q, 10, 27, 22), (12.5, 11.5, 9)), (0, 0), 8).both(lambda q: tube([sw(q, 22, 33, 24), sw(q, 12, 39.5, 27), sw(q, 1, 35, 26)], [1.4, 3, 1.6]), (0, 0), 4)
    c.add(rc((8, -4, 0), (6, -16, 0), 25, 28), 0, 10); c.both(lambda q: tube([sw(q, -8, 8, 24), sw(q, 2, 1, 33), sw(q, 10, -4, 35)], [5, 5.5, 4.6]), (0, 0), 5)
    return c.both(lambda q: ell(sw(q, 11.5, 27.5, 30.6), (7.6, 5.6, 4.4)), (0, 0), 1.6, True)
SKIN = lambda P, f=1.: (noise(P, .09 * f) * .5 + noise(P, .21 * f) * .3 + noise(P, .5 * f) * .2)
def spots(P, f, t, w):  # 둥근 점무늬
    q = P * f; i = np.floor(q); o = np.full(len(P), 9., np.float32)
    for d in np.ndindex(3, 3, 3):
        c = i + A(*d) - 1; h = np.modf(np.abs(np.sin(c @ A(127.1, 311.7, 74.7))[:, None] * A(43758.5, 22578.1, 19642.3)))[0]; r = .16 + .3 * h[:, 0]; o = np.minimum(o, np.linalg.norm(q - c - .2 - .6 * h, axis=1) / r)
    return np.clip((t - o) / w, 0, 1)
def make():
    c = clay(); nb = len(BONES); v, f = mesh(c, (-130, -46, -52), (46, 126, 52), 1.5, 3000); v = c.snap(v, 1); n = c.grad(v); bi, bw = c.skin(v, nb, 7)
    def paint(P, N):
        x, y, z = P.T; ao = c.ao(P, N); s = SKIN(P); up = np.clip(.5 + .5 * N[:, 1], 0, 1); deep, teal, pale = A(.05, .22, .40), A(.10, .50, .60), A(.55, .95, .90); t = np.clip(up * .9 + (s - .5) * 1.5, 0, 1)[:, None]
        col = teal + (deep - teal) * t; low = np.clip(.72 - up * 1.5 + (s - .5), 0, 1)[:, None]; col += (pale - col) * low * .75; col += (A(.30, .26, .62) - col) * np.clip((s - .5) * 3.2, 0, .55)[:, None]
        col += (A(.62, 1, .95) - col) * (spots(P, .16, 1, .5) * np.clip(.2 + s * .7, 0, 1) * .6)[:, None]; col += (A(1, .92, .62) - col) * (spots(P + 9, .3, .8, .5) * .45)[:, None]; col *= (A(.18, .34, .5) + (1 - A(.18, .34, .5)) * ao[:, None])
        Q = np.c_[x, y, np.abs(z)]; e = ell((11.5, 27.5, 27.4), (8.2, 6.2, 6))(Q); w = np.clip(.9 - e / .9, 0, 1) * (np.abs(z) > 24); ex, ey = x - 11.5, y - 27.5; r = np.hypot(ex / 7.2, ey / 5.4); iris = A(1, .78, .30) * (.55 + .6 * np.clip(1 - np.abs(r - .5) * 2, 0, 1))[:, None] + A(.5, .16, 0) * (noise(np.c_[np.arctan2(ey, ex) * 9, r, r], 1.) - .5)[:, None]
        pup = np.clip((1 - np.hypot(ex / 5.4, (ey + .16 * np.abs(ex) - .3) / 1.7)) * 4, 0, 1)[:, None]; iris += (A(.02, .04, .07) - iris) * pup; iris += (1 - iris) * np.clip(1.4 - np.hypot(ex - 2.4, ey - 2.2) / 1.1, 0, 1)[:, None]; iris *= (.35 + .65 * np.clip((1.02 - r) * 5, 0, 1))[:, None]; col += (iris - col) * w[:, None]
        lid = np.clip(1 - np.abs(e - 1.4) / 1.3, 0, 1) * (np.abs(z) > 20); return col + (A(.95, .86, .55) - col) * (lid * .4)[:, None]
    uv = unwrap(v, f); img = bake(v, f, uv, 512, 480, paint, c); uv = uv * A(.5, 480 / 1024); d, cnt = pack(v, n, uv, f, bi, bw); d['b'] = [[*map(float, p), u] for p, u in BONES]; print('octopus', cnt, 'verts', len(f), 'tris'); return d, sheet(img)
def sheet(img):  # 왼쪽 위 머리, 오른쪽 위 팔의 살결(가로 뿌리에서 끝, 세로 등에서 배), 그 아래 유리, 왼쪽 아래 놋쇠 새김, 맨 아래 흰 띠
    o = np.zeros((1024, 1024, 3), np.float32); o[:480, :512] = img; W, H = 512, 240; y, x = np.mgrid[0:H, 0:W].astype(np.float32); P = np.stack([x * 1., y * .8, y * 0 + 40], -1).reshape(-1, 3); s = SKIN(P).reshape(H, W); t = y / H
    top, mid, bel = A(.06, .24, .46), A(.12, .52, .62), A(.72, .98, .92); col = top + (mid - top) * np.clip(t * 1.7 + (s - .5) * 1.3, 0, 1)[..., None]; col += (bel - col) * np.clip((t - .62) * 3.2 + (s - .5) * .8, 0, 1)[..., None]; col += (A(.34, .30, .70) - col) * (np.clip((s - .52) * 3.4, 0, .6) * (1 - t))[..., None]
    sp = spots(P, .055, 1, .45).reshape(H, W) * (1 - np.clip((t - .55) * 4, 0, 1)); col += (A(.66, 1, .96) - col) * sp[..., None] * .6; col += (A(1, .92, .6) - col) * (spots(P + 31, .1, .75, .4).reshape(H, W) * (1 - np.clip((t - .5) * 4, 0, 1)) * .5)[..., None]; o[4:4 + H, 512:] = np.clip(col, 0, 1)
    # 유리 한 장: 안에서 비치는 빛, 네 잎 꽃, 네 귀의 놋쇠 덩굴. 두 배로 그려 줄인다
    K = 2; w, h = 256 * K, 232 * K; y, x = np.mgrid[0:h, 0:w].astype(np.float32); r = np.hypot((x - w / 2) / w, (y - h * .52) / h); g = A(.88, 1, .97) + (A(.18, .62, .60) - A(.88, 1, .97)) * np.clip(r * 1.9, 0, 1)[..., None] ** .9; g *= (.93 + .1 * noise(np.stack([x * .05, y * .02, x * 0], -1).reshape(-1, 3), 1.).reshape(h, w))[..., None]
    g = np.ascontiguousarray(g.astype(np.float32)); pt = lambda a, b: (int(a * K), int(b * K)); cx, cy = 128, 118
    for q in range(4):
        a = q * np.pi / 2 + np.pi / 4; c0 = pt(cx + np.cos(a) * 33, cy + np.sin(a) * 33)
        for c1, th, wd in (((.62, 1, .95), -1, 27), ((.10, .50, .50), 5, 27), ((.96, 1, 1), 2, 22)): cv2.ellipse(g, c0, (int(wd * 1.25 * K), int(wd * K)), np.degrees(a), 0, 360, c1, th, cv2.LINE_AA)
    cv2.circle(g, pt(cx, cy), 12 * K, (1, .96, .72), -1, cv2.LINE_AA); cv2.circle(g, pt(cx, cy), 12 * K, (.2, .5, .46), 4, cv2.LINE_AA)
    B, L = (.16, .11, .06), (.86, .62, .30)
    for sx in (0, 1):
        for sy in (0, 1):
            m = lambda p: np.array([[(256 - u if sx else u) * K, (232 - w_ if sy else w_) * K] for u, w_ in p], np.int32)
            for col_, th in ((B, 9), (L, 3)):
                for a0, cc, rr in ((0, (34, 30), 20), (2, (66, 22), 13), (4, (22, 66), 13)): cv2.polylines(g, [m([(cc[0] + np.cos(a0 + k * .3) * rr * (1 - k / 26), cc[1] + np.sin(a0 + k * .3) * rr * (1 - k / 26)) for k in range(22)])], False, col_, th, cv2.LINE_AA)
                cv2.polylines(g, [m([(4, 96), (26, 84), (44, 48), (84, 26), (110, 4)])], False, col_, th, cv2.LINE_AA)
    cv2.rectangle(g, (0, 0), (w - 1, h - 1), B, 14); cv2.rectangle(g, (5, 5), (w - 6, h - 6), L, 4); o[252:484, 512:768] = cv2.resize(g, (256, 232), interpolation=cv2.INTER_AREA)
    # 놋쇠 새김 1024 x 96: 마름모와 구름무늬
    g = np.ascontiguousarray((A(.62, .42, .20) * np.ones((192, 2048, 3), np.float32)) * (.8 + .4 * np.random.default_rng(4).random((192, 2048, 1), np.float32) ** 3)); 
    for (dx, dy), c1, th in (((3, 5), (.14, .08, .04), 9), ((0, 0), (.95, .70, .36), 7), ((-1, -2), (1, .93, .68), 2)):
        for i in range(12):
            X = i * 2048 / 12 + 85 + dx; cv2.polylines(g, [np.array([[X - 46, 96 + dy], [X, 50 + dy], [X + 46, 96 + dy], [X, 142 + dy]], np.int32)], True, c1, th, cv2.LINE_AA); cv2.circle(g, (int(X), 96 + dy), 14, c1, th, cv2.LINE_AA)
            for s_ in (-1, 1): cv2.polylines(g, [np.array([[X + 85 + np.cos(k * .32) * 30 * (1 - k / 26) * s_, 96 + dy + s_ * 22 + np.sin(k * .32) * 30 * (1 - k / 26) * s_] for k in range(22)], np.int32)], False, c1, th, cv2.LINE_AA)
        for Y in (16, 176): cv2.line(g, (0, Y + dy), (2047, Y + dy), c1, th, cv2.LINE_AA)
    o[492:588] = np.clip(cv2.resize(g, (1024, 96), interpolation=cv2.INTER_AREA), 0, 1); o[972:] = 1; return o
