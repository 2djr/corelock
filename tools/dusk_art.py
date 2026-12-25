# 시즌 3 기관총 「돌아가는 시계」의 하늘 그림: 위 절반 저녁, 아래 절반 아침. 좌우를 이어 붙이고 수평선을 가운데에 맞춘다. python3 tools/dusk_art.py 저녁.png 아침.png 컨셉.png
import sys, numpy as np
from PIL import Image
A = 'public/art/'
def pano(f, hz):  # hz: 수평선이 있는 높이(0~1)
    im = Image.open(f).convert('RGB'); w, h = im.size; r = min(hz, 1 - hz); im = im.crop((0, int((hz - r) * h), w, int((hz + r) * h))).resize((1024 + 160, 512), Image.LANCZOS)
    a = np.asarray(im, float); k = np.linspace(0, 1, 160)[None, :, None]; o = a[:, :1024].copy(); o[:, :160] = a[:, :160] * k + a[:, 1024:] * (1 - k); return o
Image.fromarray(np.vstack([pano(sys.argv[1], .495), pano(sys.argv[2], .495)]).astype('uint8')).save(A + 'gun-dusk.webp', quality=84, method=6)
im = Image.open(sys.argv[3]).convert('RGB'); w, h = im.size; im.resize((960, round(960 * h / w)), Image.LANCZOS).crop((0, 0, 960, 531)).save(A + 'season-hands.webp', quality=82, method=6)
