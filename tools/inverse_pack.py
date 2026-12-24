# inverse_city.py가 구운 그림들을 게임이 읽는 webp로 묶는다: OUT=<구운 폴더> python3 tools/inverse_pack.py
# 탑(t), 성당(c), 날개(g): R, G = 법선 xy, B = 0 빈 곳, ~150 돌의 그늘, 165~ 유리(날개는 색 조각 번호). 
import os, numpy as np
from PIL import Image
OUT, ART = os.environ.get('OUT', '/tmp/inverse_wall'), os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'art')
def load(n, k, size): return np.asarray(Image.open(f'{OUT}/{n}-{k}.png').convert('RGBA').resize(size, Image.LANCZOS), float) / 255
def leads(w, h):  # 스테인드글라스: 점마다 [납줄까지의 거리, 조각 번호 0~1]. 너비 1, 키 4
    y, x = np.mgrid[0:h, 0:w]; x = (x + .5) / w; y = 4 - (y + .5) / h * 4; e = np.full(x.shape, 9.); c = np.zeros(x.shape)
    def cut(d, mask=None): nonlocal e; e = np.where(mask, np.minimum(e, np.abs(d)), e) if mask is not None else np.minimum(e, np.abs(d))
    def tag(v, mask): nonlocal c; c = np.where(mask, c * 7.13 + v, c)
    def wedge(px, py, n, mask, a0=0): a = (np.arctan2(py, px) + a0) / (2 * np.pi) * n; f = a - np.floor(a); cut(np.minimum(f, 1 - f) / n * 2 * np.pi * np.hypot(px, py), mask); tag(np.mod(np.floor(a), n) + 1, mask)
    low = y < 2.95; side = np.where(x < .5, 0., 1.); X = x - np.where(x < .5, .28, .72); k = np.floor(y / .39); Y = y - (k + .5) * .39; r = np.hypot(X, Y)
    tag(side * 31 + k * 3, low); rim = low & (np.abs(X) > .135); cut(np.abs(X) - .135, low); b = (y / .0975) % 1; cut(np.minimum(b, 1 - b) * .0975, rim); tag(np.floor(y / .0975) + 40, rim)
    med = low & (r < .13); cut(r - .13, low & ~rim); wedge(X, Y, 8, med & (r > .06)); cut(r - .06, med); tag(77, med & (r <= .06)); rest = low & ~rim & ~med; cut(X, rest); cut(np.abs(Y) - .195, rest); tag(np.floor(np.sign(X)) + 3 * np.sign(Y) + 11, rest)
    top = ~low; R = np.hypot(x - .5, y - 3.2); wedge(x - .5, y - 3.2, 12, top & (R < .2) & (R > .05)); tag(5, top & (R <= .05)); cut(R - .05, top); cut(R - .2, top); q = top & (R >= .2); wedge(x - .5, y - 3.2, 18, q); cut((y * 9 % 1 - .5) / 9, q); tag(np.floor(y * 9 + .5), q)
    v = np.sin(c * 12.9898) * 43758.5453; return e, v - np.floor(v)
def relief(n, size, q, name):
    N, A, L = (load(n, k, size) for k in ('n', 'ao', 'lamp')); a = N[..., 3]; g = L[..., 0] * a; b = np.where(a > .4, .06 + .53 * A[..., 0], 0); xy = N[..., :2] * a[..., None] + .5 * (1 - a[..., None])
    if n == 'g':
        e, cell = leads(*size); lead = np.clip(1.6 - e / .0075, 0, 1); gy, gx = np.gradient(np.clip(e, 0, .013) / .013); xy = np.where(g[..., None] > .5, .5 + .5 * np.stack([gx * 2.2, -gy * 2.2], -1).clip(-.8, .8), xy); b = np.where(g > .5, np.where(lead > .5, .3, .66 + .34 * cell), b)
    else: b = np.where(g > .5, .6 + .4 * np.clip((g - .5) * 2, 0, 1), b)
    im = Image.fromarray((np.dstack([xy, b]).clip(0, 1) * 255).round().astype('uint8')); im.save(f'{ART}/{name}.webp', quality=q, method=6); print(name, im.size, os.path.getsize(f'{ART}/{name}.webp'))
relief('t', (1280, 896), 72, 'gun-inverse-t') if os.path.exists(f'{OUT}/t-n.png') and os.environ.get('ALL') else 0
relief('c', (1152, 960), 72, 'gun-inverse-c'); relief('g', (256, 1024), 84, 'gun-inverse-g')
# 유리 몸통과 날개에 비치는 거꾸로 된 도시(u): R 돌의 밝기, G 켜진 창, B 있고 없음
im = np.asarray(Image.open(f'{OUT}/town.png').convert('RGBA').resize((1280, 640), Image.LANCZOS), float) / 255; l = im[..., :3] @ [.3, .55, .15]; warm = np.clip((im[..., 0] - im[..., 2] - .12) * 4, 0, 1)
win = np.clip((l - .52) * 5, 0, 1) * np.clip(warm + (l > .68), 0, 1); im = Image.fromarray((np.dstack([l * im[..., 3], win * im[..., 3], im[..., 3]]).clip(0, 1) * 255).round().astype('uint8')); im.save(f'{ART}/gun-inverse-u.webp', quality=60, method=6); print('u', os.path.getsize(f'{ART}/gun-inverse-u.webp'))
