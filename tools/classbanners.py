"""반 대항전 배너 세 장(두 세계의 충돌): docs/banners/class-*.jpg를 800x250으로 맞춘다. 왼쪽은 이름 자리라 어둡게
pip install pillow numpy;  python3 tools/classbanners.py"""
import os
import numpy as np
from PIL import Image, ImageFilter
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
for n, dx in (('duel', 150), ('win', 60), ('again', 0)):  # dx: 주인공을 오른쪽으로 옮기는 만큼. 빈 왼쪽은 가장자리 색으로 채우고 어둡게 덮는다
    a = np.asarray(Image.open(os.path.join(R, 'docs', 'banners', f'class-{n}.jpg')).convert('RGB').crop((0, 8, 1280, 408))).astype(float)
    a = np.pad(a, ((0, 0), (dx, 0), (0, 0)), 'reflect')[:, :1280]
    t = np.clip(np.linspace(0, 1, 1280) / .4, 0, 1); a = a * (.45 + .55 * t * t * (3 - 2 * t))[None, :, None] + np.array((5, 9, 20)) * (1 - t)[None, :, None]
    im = Image.fromarray(np.clip(a * 1.06, 0, 255).astype(np.uint8)).resize((800, 250), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1, 50, 2))
    im.save(os.path.join(R, 'public', 'art', f'card-class{n}.webp'), quality=88, method=6)
