"""초월 검 싱크의 그림 두 장을 만든다 (게임이 도는 데는 필요 없다): python3 tools/sync_art.py
gun-sync.webp    위에서 내려다본 나선 은하 1024x1024 (검날 속, 손바닥 위, 마무리의 하늘이 함께 쓴다)
gun-sync-n.webp  좌우로 이어 붙는 성운과 잔별 1024x256
"""
import os, cv2, numpy as np
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'public/art'); R = np.random.default_rng(62)
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def noise(h, w, n, m, oct=5):  # 이어 붙는 얼룩: 세로 n칸, 가로 m칸
    out = np.zeros((h, w), np.float32); a = .5
    for _ in range(oct):
        g = R.random((n, m)).astype(np.float32); g = np.pad(g, ((2, 2), (2, 2)), 'wrap'); y, x = np.mgrid[:h, :w].astype(np.float32); out += a * cv2.remap(g, x * m / w + 1.5, y * n / h + 1.5, cv2.INTER_CUBIC); a *= .5; n *= 2; m *= 2
    return np.clip(out / (1 - a * 2), 0, 1)
def stars(img, n, big, tint, dens=None):  # 잔별: 대부분 한 화소, 몇은 번진다
    h, w = img.shape[:2]; k = 0
    while k < n:
        x, y = R.random() * w, R.random() * h
        if dens is not None and R.random() > dens[int(y), int(x)]: continue
        k += 1; b = R.random() ** 7 * big + .25; c = tint[R.integers(len(tint))]; r = int(2 + b * 3); x0, y0 = int(x), int(y)
        for j in range(-r, r + 1):
            if not 0 <= y0 + j < h: continue
            for i in range(-r, r + 1): d = (x0 + i - x + .5) ** 2 + (y0 + j - y + .5) ** 2; img[y0 + j, (x0 + i) % w] += np.array(c) * (np.exp(-d * 1.6) * min(1.4, b * 1.6) + b * .10 * np.exp(-d / (1 + b * 3)))
    return img
TINT = [(1, 1, 1), (.75, .88, 1), (1, .82, .95), (.7, .95, 1), (.85, .78, 1)]

N = 1024; y, x = (np.mgrid[:N, :N].astype(np.float32) + .5) / N * 2 - 1; r = np.hypot(x, y) + 1e-5; a = np.arctan2(y, x)
lr = np.log(r + .035); turn = a - lr * 3.3  # 로그 나선
P = noise(N, N, 6, 6, 6); fine = noise(1024, 1024, 24, 10, 5); u = ((turn / (2 * np.pi)) % 1) * 1023; v = np.clip((lr + 3.4) / 3.5, 0, 1) * 1023
swirl = cv2.remap(fine, u.astype(np.float32), v.astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP); w = turn + (P - .5) * 1.1
arm = (.5 + .5 * np.cos(2 * w)) ** 1.7; arm2 = (.5 + .5 * np.cos(4 * w + 1.1)) ** 3; lane = (.5 + .5 * np.cos(2 * w - 1.05)) ** 9 * ss(.10, .22, r)
fall = np.exp(-r * 2.7) * 1.25; edge = ss(1., .62, r); d = (arm * .95 + arm2 * .4 + .10) * fall * (.28 + 1.5 * swirl ** 1.7) * edge; d *= 1 - .8 * lane * (.4 + .9 * swirl)
core = np.exp(-(r / .085) ** 1.35) * 1.7 + np.exp(-r * 7.5) * .8
stop = [(0, (1, .95, .86)), (.10, (1, .80, .80)), (.20, (.98, .50, .88)), (.36, (.60, .38, 1)), (.58, (.26, .46, 1)), (.82, (.20, .72, 1)), (1.5, (.2, .6, .9))]; col = np.dstack([np.interp(r, [s[0] for s in stop], [s[1][i] for s in stop]) for i in range(3)])
img = col * (d * 2.5)[..., None] + np.array([1, .93, .86]) * core[..., None]; knots = ss(.62, .86, noise(N, N, 40, 40, 3)) * d * ss(.16, .3, r); img += np.array([1, .42, .78]) * (knots * 1.1)[..., None]
img = stars(img, 5200, 1., TINT, np.clip(d * 3.4, .015, 1) * ss(1., .9, r)); img = 1 - np.exp(-img * 1.35); img *= ss(1., .86, r)[..., None]
cv2.imwrite(f'{OUT}/gun-sync.webp', np.clip(img[..., ::-1] * 255, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 84])

h, w = 256, 1024; A, B, C = noise(h, w, 2, 8), noise(h, w, 3, 12), noise(h, w, 4, 16, 6); m = ss(.42, .74, A * .6 + C * .4); n = ss(.45, .78, B * .6 + C * .4)
img = np.dstack([np.full((h, w), v) for v in (.018, .030, .115)]) + np.array([.10, .16, .62]) * (m * .75)[..., None] + np.array([.46, .14, .72]) * (n * .62)[..., None] + np.array([.02, .42, .55]) * (ss(.5, .8, noise(h, w, 2, 6)) * .45)[..., None]
img *= (.55 + .75 * C)[..., None]; img = stars(img, 620, 1.15, TINT); cv2.imwrite(f'{OUT}/gun-sync-n.webp', np.clip(img[..., ::-1] * 255, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 86])
