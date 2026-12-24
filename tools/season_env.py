# 시즌 총의 쇠에 비치는 진짜 사진 풍경: python3 tools/season_env.py <hdri 폴더> (Poly Haven의 CC0 사진. npm @pmndrs/assets 1.7.0의 hdri/*.exr.js를 .npy로 푼 것)
# 밝기는 제곱근으로 접어 8배까지 담는다(index.html의 around와 같은 방식)
from PIL import Image
import numpy as np, sys, os
S = sys.argv[1] + '/'; O = os.path.join(os.path.dirname(__file__), '..', 'public/art/')
def save(a, f, q=84, N=384):  # 팔면체로 펼친다: 가운데가 하늘 꼭대기, 네 귀퉁이가 발밑. 셰이더가 삼각함수 없이 읽는다
    h, w = a.shape[:2]; K = N * 3; g = (np.arange(K) + .5) / K * 2 - 1; ox, oz = np.meshgrid(g, -g); oy = 1 - np.abs(ox) - np.abs(oz); s = lambda v: np.where(v < 0, -1, 1); X = np.where(oy < 0, (1 - np.abs(oz)) * s(ox), ox); Z = np.where(oy < 0, (1 - np.abs(ox)) * s(oz), oz); r = np.sqrt(X * X + oy * oy + Z * Z)
    u = (np.arctan2(Z, X) / 2 / np.pi + .5) * w - .5; v = np.arccos(np.clip(oy / r, -1, 1)) / np.pi * h - .5; i, j = np.floor(u).astype(int), np.floor(v).astype(int); fu, fv = (u - i)[..., None], (v - j)[..., None]; at = lambda y, x: a[np.clip(y, 0, h - 1), x % w]
    a = (at(j, i) * (1 - fu) + at(j, i + 1) * fu) * (1 - fv) + (at(j + 1, i) * (1 - fu) + at(j + 1, i + 1) * fu) * fv; a = a.reshape(N, 3, N, 3, 3).mean((1, 3)); Image.fromarray((np.sqrt(np.clip(a, 0, 8) / 8) * 255 + .5).astype('uint8')).save(O + f, quality=q, method=6)
lum = lambda a: (a @ [.3, .59, .11])[..., None]
# 인버스: 노을 진 베네치아의 고딕 회랑 위로 뭉게구름 사진을 얹고, 하늘에 긴 창 같은 빛 여섯을 띄운다. 땅은 어둡게 해 쇠의 대비를 살린다
sun, sky = [np.clip(np.load(S + n + '.npy').astype(float), 0, 60) for n in ('sunset', 'sky')]; H, W = sun.shape[:2]; y = (np.arange(H) + .5)[:, None] / H; x = (np.arange(W) + .5)[None] / W
ls, lk = lum(sun)[..., 0], lum(sky)[..., 0]; ratio = np.clip(ls / np.percentile(ls, 70, axis=1)[:, None], .06, 1) ** .9  # 하늘보다 어두운 것 = 건물의 그림자
cloud = (lk / np.median(lk[:128])) ** 1.25 * .36; up = np.clip((.53 - y) / .02, 0, 1); glow = np.exp(-((y - .47) / .07) ** 2) * (1.1 + 1.6 * np.exp(-((x - .55) / .12) ** 2)) + np.exp(-(((y - .46) / .05) ** 2 + ((x - .56) / .05) ** 2)) * 5
top = (cloud + glow) * ratio; low = np.clip(ls / np.median(ls[140:]), .3, 3) * .16 * (1 + 2.2 * np.exp(-((y - .53) / .05) ** 2)); a = top * up + low * (1 - up)
for k in range(6): u = np.abs((x - (k + .35) / 6 + .5) % 1 - .5) * 6; a += np.clip((.17 - u) / .02, 0, 1) * np.clip((.085 - np.abs(y - .27)) / .01, 0, 1) * (4.4 if k % 2 else 2.6) * (.75 + .5 * (y < .27))
w = np.clip((y - .3) / .2, 0, 1) * up; c = np.array([.97, .985, 1.04])[None, None] * (1 - w[..., None]) + np.array([1.2, .93, .86])[None, None] * w[..., None]; save(a[..., None] * c, 'gun-inverse-e.webp')

# 제로: 검은 사진관(흑백). 진짜 스튜디오 사진 위에 넓은 조명 판과 가는 띠 조명을 더해 백자와 검은 쇠에 또렷한 빛줄이 흐르게 한다
a = lum(np.clip(np.load(S + 'studio.npy').astype(float), 0, 40))[..., 0]; a = a / np.percentile(a, 90) * .9; H, W = a.shape; y = (np.arange(H) + .5)[:, None] / H; x = (np.arange(W) + .5)[None] / W
a = a * np.clip((.62 - y) / .08, .22, 1) + .035
def panel(cx, cy, w, h, p, soft=.012): global a; u = np.abs((x - cx + .5) % 1 - .5); k = np.clip((w - u) / soft, 0, 1) * np.clip((h - np.abs(y - cy)) / soft, 0, 1); a = a * (1 - k) + k * p * (.7 + .6 * np.clip((cy + h - y) / (2 * h), 0, 1))
for k in range(4): panel(.13 + k / 4, .3, .075, .1, 4.2 if k % 2 else 2.4); panel(.255 + k / 4, .36, .006, .13, 6)
panel(.5, .03, 1, .05, 3); a += np.exp(-((y - .5) / .035) ** 2) * .5
save(a[..., None] * np.array([1., 1., 1.]), 'gun-zero-e.webp')
