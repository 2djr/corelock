"""2026-12-26에 더한 배너 25장(59~76, 321~327)의 마무리: 원화(PNG) → card-이름.webp(800x250)와 겹치는 빛 -b(400x125)
pip install pillow numpy scipy;  python3 tools/banners18.py 원화폴더   (원화 파일 이름 = 배너 열쇠)"""
import glob, os, sys
import numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import gaussian_filter
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'art')
GLOW = 'yggdrasil medusa ironbeast owl lighthouse volcano doll racer trophyhall bullseye guardian sunrise throne swords constellation'.split()  # 전설부터
for f in sorted(glob.glob(sys.argv[1] + '/*.png')):
    n = os.path.basename(f)[:-4]; im = Image.open(f).convert('RGB'); a = np.asarray(im).astype(np.float32) / 255; h, w = a.shape[:2]
    a *= (.62 + .38 * np.clip(np.linspace(0, 1, w) / .45, 0, 1))[None, :, None]  # 왼쪽은 칭호와 이름 자리라 어둡게
    im = Image.fromarray((a * 255).astype(np.uint8)).resize((800, 250), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1, 45, 2)); im.save(f'{OUT}/card-{n}.webp', quality=86, method=6)
    if n not in GLOW: continue
    c = np.asarray(im.resize((400, 125), Image.LANCZOS)).astype(np.float32) / 255; q = c * np.clip((c.max(2) - .66) / .34, 0, 1)[..., None] ** 1.3
    q = sum(gaussian_filter(q, (r, r, 0)) * k for r, k in ((1.2, .8), (6, .8), (17, .6))); al = np.clip(q.max(2), 0, .72)
    Image.fromarray((np.dstack([np.clip(q / np.maximum(q.max(2, keepdims=True), 1e-3), 0, 1) * .6 + .4, al]) * 255).astype(np.uint8)).save(f'{OUT}/card-{n}-b.webp', quality=80, method=6)
