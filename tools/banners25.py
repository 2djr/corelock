"""배너 59~76, 321~327번: 새로 그리지 않고 전에 만든 그림(맵 소개, 스킨 원화, 마무리 배경)에서 800x250으로 잘라 쓴다(재혁 2026-12-26)
pip install pillow numpy scipy;  python3 tools/banners25.py"""
import os
import numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import gaussian_filter
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); A, S, N = 'public/art/', 'docs/skins/corelock-16/art/', 'docs/skins/new-6/'
# 배너 열쇠: (원본, 왼쪽, 위, 너비, 겹치는 빛). 높이는 너비 / 3.2. 스킨 원화는 위 칸에서 제목 글자 아래를 자른다
CUT = {
    'eclipse': (A + 'fin-moonstill.webp', 0, 60, 1024, 1), 'gorgon': (N + '1-medusa.png', 268, 120, 1268, 1), 'ironeater': (N + '2-ironeater.png', 268, 120, 1268, 1), 'nightexpress': (N + '3-nightexpress.png', 268, 120, 1268, 1),
    'venom': (S + '06-venom-strike.png', 268, 120, 1268, 1), 'organ': (S + '07-grand-organ.png', 268, 120, 1268, 1), 'stitches': (N + '5-stitches.png', 268, 120, 1268, 1), 'redline': (N + '4-redline.png', 268, 120, 1268, 1),
    'classroom': (A + 'fin-graduationstill.webp', 0, 120, 1024, 0), 'claw': (S + '14-claw-machine.png', 268, 120, 1268, 0), 'vending': (S + '10-vending-rush.png', 268, 120, 1268, 0), 'kickflip': (S + '15-kickflip.png', 268, 120, 1268, 0),
    'genesis': (S + '16-genesis-lab.png', 268, 120, 1268, 0), 'honey': (S + '12-honeycomb.png', 268, 120, 1268, 0),
    'summit': (A + 'intro/summit.webp', 0, 180, 1920, 0), 'cross': (A + 'intro/cross.webp', 0, 160, 1920, 0), 'harbor': (A + 'intro/harbor.webp', 0, 180, 1920, 0), 'garden': (A + 'intro/garden.webp', 0, 160, 1920, 0),
    'finalcut': (S + '13-final-cut.png', 268, 120, 1268, 1), 'strike': (S + '11-strike-ten.png', 268, 120, 1268, 1), 'relic': (S + '08-lost-relic.png', 268, 120, 1268, 1), 'depot': (A + 'intro/depot.webp', 0, 120, 1920, 1),
    'reaper': (A + 'fin-requiemstill.webp', 0, 30, 1024, 1), 'swordgrave': (A + 'form-swordgrave.webp', 0, 90, 1152, 1), 'spiral': (A + 'fin-syncstill.webp', 0, 20, 1024, 1),
}
for n, (f, x, y, w, glow) in CUT.items():
    im = Image.open(os.path.join(ROOT, f)).convert('RGB').crop((x, y, x + w, y + round(w / 3.2))).resize((800, 250), Image.LANCZOS)
    a = np.asarray(im).astype(np.float32) * (.42 + .58 * np.clip(np.linspace(0, 1, 800) / .5, 0, 1))[None, :, None]  # 왼쪽은 칭호와 이름 자리라 어둡게
    im = Image.fromarray(a.astype(np.uint8)).filter(ImageFilter.UnsharpMask(1, 45, 2)); out = os.path.join(ROOT, A, 'card-' + n); im.save(out + '.webp', quality=86, method=6)
    if not glow: continue
    c = np.asarray(im.resize((400, 125), Image.LANCZOS)).astype(np.float32) / 255; q = c * np.clip((c.max(2) - .66) / .34, 0, 1)[..., None] ** 1.3
    q = sum(gaussian_filter(q, (r, r, 0)) * k for r, k in ((1.2, .8), (6, .8), (17, .6))); al = np.clip(q.max(2), 0, .72)
    Image.fromarray((np.dstack([np.clip(q / np.maximum(q.max(2, keepdims=True), 1e-3), 0, 1) * .6 + .4, al]) * 255).astype(np.uint8)).save(out + '-b.webp', quality=80, method=6)
