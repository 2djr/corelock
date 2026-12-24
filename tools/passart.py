"""시즌 패스 그림: 시즌 1 배너 두 장(빛 겹침 포함)과 화면의 제로 그림. python3 tools/passart.py"""
import os
import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); ART = ROOT + '/public/art/'
arr = lambda im: np.asarray(im.convert('RGB')).astype(np.float32) / 255
pic = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8))
def glass(g): m = np.clip(g.max(axis=2, keepdims=True), 1e-4, 1); return Image.fromarray((np.dstack([np.clip(g / m, 0, 1), m]) * 255 + .5).astype(np.uint8))  # 빛만 남긴 투명 그림
def save(name, a, glow):
    pic(a).save(f'{ART}card-{name}.webp', quality=86, method=6); glass(glow).resize((400, 125), Image.LANCZOS).save(f'{ART}card-{name}-b.webp', quality=80, method=6)

W, H = 800, 250; y, x = np.mgrid[:H, :W].astype(np.float32)
# 깨어난 코어: 정전된 도시에 솟은 빛기둥과 깨어난 수정
im = Image.open(ART + 'season-beam.webp'); a = arr(im.crop((200, 262, 1280, 600)).resize((W, H), Image.LANCZOS))
px = a[:60].mean(axis=(0, 2)).argmax(); d = np.abs(x - px); c = np.array([.42, 1, .95], np.float32)
glow = (np.exp(-(d / 9) ** 2) + .45 * np.exp(-d / 60))[..., None] * c; ring = np.exp(-((np.hypot((x - px) / 3.2, y - 212) - 30) / 5) ** 2)[..., None] * c * .7
save('awake', a * .95 + ring * .5 + glow * .15, glow * .7 + ring)
# 서른한 번째 신호: 설산 관측소의 안테나에서 퍼지는 신호
im = Image.open(ART + 'season-summit.webp'); a = arr(im.crop((480, 0, 1280, 250))); g = a.mean(axis=2, keepdims=True)
a = (a * .7 + g * .3) * np.array([.42, .62, .82], np.float32); a = a * (1 + .5 * np.clip(g - .55, 0, 1)); lamp = arr(im.crop((480, 0, 1280, 250))); warm = np.clip(lamp[..., 0] - lamp[..., 2] - .25, 0, 1)[..., None]; a += warm * np.array([1, .55, .2], np.float32) * .8
cx, cy = 562, 44; r = np.hypot(x - cx, y - cy); c = np.array([.45, 1, .95], np.float32)
wave = sum(np.exp(-((r - R) / 2.4) ** 2) * k for R, k in ((34, 1), (68, .75), (108, .5), (154, .32)))[..., None] * c; core = np.exp(-(r / 14) ** 2)[..., None] * c
save('signal', a + wave * .45 + core * .6, wave + core)
# 제로: 만들 때의 기준 원화(docs/skins/zero/2.jpg)
Image.open(ROOT + '/docs/skins/zero/2.jpg').convert('RGB').crop((0, 90, 1536, 940)).resize((960, 531), Image.LANCZOS).save(ART + 'season-zero.webp', quality=84, method=6)
