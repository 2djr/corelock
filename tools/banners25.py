"""배너 59~76, 321~327번: 새로 그리지 않고 전에 만든 그림(맵 소개, 스킨 원화, 마무리 배경)에서 800x250으로 잘라 쓴다(재혁 2026-12-26)
pip install pillow numpy scipy;  python3 tools/banners25.py"""
import os
import numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import gaussian_filter
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); A = 'public/art/'
# 총이 나오는 그림은 쓰지 않는다(재혁 2026-12-26 "배너에서 총은 뺴자"). 구도와 색은 vista 36종을 따른다("기존의 배너 디자인을 참고해서 비슷하게 해"): 주인공은 오른쪽에 온전히, 왼쪽은 어둡게, 색은 진하게.
# 배너 열쇠: (원본, 왼쪽, 위, 너비, 잇는 폭, 겹치는 빛, 좌우 뒤집기). 왼쪽이 음수면 원본의 왼쪽 끝을 '잇는 폭'만큼 거울처럼 이어 붙인다
C = 'docs/banners/zero-core.jpg'
CUT = {
    'eclipse': (A + 'fin-moonstill.webp', -650, 0, 1638, 150, 1), 'reaper': (A + 'fin-requiemstill.webp', -620, 0, 1638, 150, 1), 'sundial': (A + 'fin-sunstill.webp', -507, 0, 1440, 250, 1), 'ring': (A + 'fin-zerostill.webp', -577, 30, 1408, 250, 1),
    'magic': (A + 'form-theatre.webp', -400, 45, 1376, 200, 1), 'temple': (A + 'form-gorgon.webp', 0, 15, 1152, 0, 1), 'mushroom': (A + 'form-garden.webp', 0, 10, 1066, 0, 1, 1), 'museum': (A + 'form-museum.webp', -150, 5, 1000, 200, 1),
    'stairs': (A + 'fin-paradoxstill.webp', 0, 150, 1024, 0, 1), 'classroom': (A + 'fin-graduationstill.webp', 0, 135, 900, 0, 0), 'spiral': (A + 'fin-syncstill.webp', -250, 5, 1024, 200, 1), 'arena': (A + 'fin-championstill.webp', -200, 110, 1024, 120, 1),
    'park': (A + 'intro/park.webp', -300, 230, 1900, 300, 0), 'mill': (A + 'intro/mill.webp', 220, 260, 1700, 0, 0), 'bluecore': (A + 'intro/lobby.webp', 670, 245, 1250, 0, 0), 'clouds': (A + '8.webp', 274, 0, 1500, 0, 0),
    'beam': (C, 390, 518, 1056, 250, 0), 'coreeye': (C, -200, 598, 896, 150, 1), 'crystal': (C, 408, 60, 1024, 250, 1), 'swordgrave': (A + 'form-swordgrave.webp', 0, 90, 1152, 0, 1),
    'summit': (A + 'intro/summit.webp', 0, 180, 1920, 0, 0), 'cross': (A + 'intro/cross.webp', 0, 160, 1920, 0, 0), 'harbor': (A + 'intro/harbor.webp', 0, 180, 1920, 0, 0), 'garden': (A + 'intro/garden.webp', 0, 160, 1920, 0, 0), 'depot': (A + 'intro/depot.webp', 0, 120, 1920, 0, 1),
}

def cut(f, x, y, w, s, flip=0):
    a = np.asarray(Image.open(os.path.join(ROOT, f)).convert('RGB'))[y:y + round(w / 3.2)]
    if f == C and x > 0: a, x = a[:, 772:], x - 772  # 네 칸 그림의 오른쪽 칸
    if flip: a = a[:, ::-1]
    if x < 0: e = a[:, :s]; n = -(x // s); a, x = np.concatenate([e if (n - i) % 2 == 0 else e[:, ::-1] for i in range(n)] + [a], 1), n * s + x
    a = np.asarray(Image.fromarray(a[:, x:x + w]).resize((800, 250), Image.LANCZOS)).astype(float) / 255
    a = a.mean(2, keepdims=True) + (a - a.mean(2, keepdims=True)) * 1.22; a = np.clip(a, 0, 1); a += (a * a * (3 - 2 * a) - a) * .55  # 색을 진하게, 밝고 어두움을 또렷하게
    t = np.clip(np.linspace(0, 1, 800) / .62, 0, 1); v = np.abs(np.linspace(-1, 1, 250)) ** 3
    return Image.fromarray((np.clip(a * (.2 + .8 * t * t * (3 - 2 * t))[None, :, None] * (1 - .28 * v)[:, None, None], 0, 1) * 255).astype(np.uint8))

for n, (f, x, y, w, s, glow, *fl) in CUT.items():
    im = cut(f, x, y, w, s, *fl).filter(ImageFilter.UnsharpMask(1, 45, 2)); out = os.path.join(ROOT, A, 'card-' + n); im.save(out + '.webp', quality=86, method=6)
    if not glow: continue
    c = np.asarray(im.resize((400, 125), Image.LANCZOS)).astype(np.float32) / 255; q = c * np.clip((c.max(2) - .66) / .34, 0, 1)[..., None] ** 1.3
    q = sum(gaussian_filter(q, (r, r, 0)) * k for r, k in ((1.2, .8), (6, .8), (17, .6))); al = np.clip(q.max(2), 0, .72)
    Image.fromarray((np.dstack([np.clip(q / np.maximum(q.max(2, keepdims=True), 1e-3), 0, 1) * .6 + .4, al]) * 255).astype(np.uint8)).save(out + '-b.webp', quality=80, method=6)
