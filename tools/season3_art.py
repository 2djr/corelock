"""시즌 3 그림을 만든다: public/art/season3-*.webp
key 첫 화면과 로그인, in 안쪽 화면(미리 흐려 둔다), room 방 참여와 대기방, street rope morning(이야기와 예고 영상), tower, haru dawn 배경을 지운 전신, city 맵 하늘에 매달린 도시(투명 배경)
table gate는 따로 그려 1280x720으로 넣었다(원화 빈-의자-둘, 문-앞의-워든)
table과 gate는 여기서 안 만든다: 원화 빈-의자-둘, 문-앞의-워든을 1280x720 webp로 줄여 넣었다
필요한 것: numpy pillow scipy. python3 tools/season3_art.py <원화 폴더: 시즌-3-대표, 멈춘-거리, 시계탑-안, 백년만의-아침, 하늘로-가는-줄, 하루> <시즌-2/원화 폴더: 0번, 매달린-도시(초록 배경)>"""
import os, sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as ndi

ART = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'art')
arr = lambda im: np.asarray(im).astype(np.float32) / 255
pic = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8))
src = lambda n: Image.open(f'{sys.argv[1]}/{n}.png').convert('RGB')
save = lambda im, n, q, **o: im.save(f'{ART}/season3-{n}.webp', quality=q, method=6, **o)

key, tower = src('시즌-3-대표'), src('시계탑-안')
save(key, 'key', 78)
for n, f in ('street', '멈춘-거리'), ('rope', '하늘로-가는-줄'), ('morning', '백년만의-아침'): save(src(f).resize((1280, 720), Image.LANCZOS), n, 74)
save(tower.resize((1280, 720), Image.LANCZOS), 'tower', 74)

W, H = key.size; y, x = np.mgrid[:H, :W].astype(np.float32); y /= H; x /= W
ink = np.array([.058, .045, .105], np.float32)
b = arr(key.filter(ImageFilter.GaussianBlur(46)))
glow = np.exp(-(((x - .9) / .34) ** 2 + ((y - .22) / .42) ** 2))[..., None]  # 시계판의 불빛은 오른쪽 위에만 남긴다
a = ink * 1.05 + b * (.16 + .12 * glow)
r = np.hypot((x - .9) * W, (y - .24) * H) / H  # 시계판의 눈금만 옅게 새긴다
ang = np.arctan2((y - .24) * H, (x - .9) * W) / (2 * np.pi) * 60
near = np.abs(ang - np.round(ang)); five = np.round(ang) % 5 == 0
mark = ((near * 2 * np.pi / 60 * r < np.where(five, .0035, .0013)) & (r < .46) & (r > np.where(five, .41, .44))) | (np.abs(r - .475) < .0015) | (np.abs(r - .39) < .0008)
a += ndi.gaussian_filter(mark.astype(np.float32), .7)[..., None] * np.array([1, .84, .6], np.float32) * .16
save(pic(a), 'in', 74)
v = np.clip(1.12 - ((x - .55) / .8) ** 2 - ((y - .45) / .85) ** 2, .4, 1)[..., None]
save(pic(arr(tower.resize((W, H))) * v * np.array([.86, .82, .95], np.float32)), 'room', 72)


def figure(path, name, height):  # 배경이 한 가지 색이라 모델 없이 가장자리에서부터 지운다
    im = Image.open(path).convert('RGB'); p = arr(im); edge = np.concatenate([p[:8].reshape(-1, 3), p[:, :8].reshape(-1, 3), p[:, -8:].reshape(-1, 3)]); paper = np.median(edge, 0)
    d = np.abs(p - paper).max(-1); lab, _ = ndi.label(d < .075); on = np.unique(np.concatenate([lab[0], lab[:, 0], lab[:, -1], lab[-1]])); size = ndi.sum_labels(np.ones_like(lab), lab, np.arange(lab.max() + 1))
    out = np.isin(lab, on[on > 0]) | ((size[lab] > 500) & (lab > 0) & (ndi.maximum(d, lab, np.arange(lab.max() + 1))[lab] < .076) & (ndi.mean(d, lab, np.arange(lab.max() + 1))[lab] < .018))  # 팔과 몸 사이처럼 갇힌 배경도
    m = np.clip(ndi.gaussian_filter((~ndi.binary_dilation(out, iterations=1)).astype(np.float32), .8), 0, 1)
    f = np.clip((p - (1 - m[..., None]) * paper) / np.maximum(m[..., None], .3), 0, 1); f[m < .02] = 0
    o = pic(np.dstack([f, m])); o = o.crop(o.getchannel('A').point(lambda q: 255 * (q > 20)).getbbox()); save(o.resize((round(o.width * height / o.height), height), Image.LANCZOS), name, 82, alpha_quality=85)


figure(f'{sys.argv[1]}/하루.png', 'haru', 1100)
figure(f'{sys.argv[2]}/0번.png', 'dawn', 1000)

c = arr(Image.open(f'{sys.argv[2]}/매달린-도시.png').convert('RGB')); green = np.clip((c[..., 1] - np.maximum(c[..., 0], c[..., 2])) * 4, 0, 1)
m = arr(pic(1 - green).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(.7))); c[..., 1] = np.minimum(c[..., 1], np.maximum(c[..., 0], c[..., 2]))
lum = c.mean(-1, keepdims=True); lit = np.clip((c[..., :1] - c[..., 2:] - .22) * 4, 0, 1)  # 불 켜진 창문은 노랗게 두고 나머지는 보랏빛 저녁으로
c = (lum * np.array([.92, .7, 1.5], np.float32) * .68 + np.array([.03, .015, .07], np.float32)) * (1 - lit) + np.clip(c * np.array([1.5, 1.25, .95], np.float32), 0, 1) * lit
h, w = m.shape; yy, xx = np.mgrid[:h, :w].astype(np.float32); d = np.hypot(xx - 785, yy - 305); halo = np.exp(-(d / 60) ** 2)  # 시계판
c += halo[..., None] * np.array([1, .78, .42], np.float32) * .55; m = np.maximum(m, halo * .5)
n = ndi.gaussian_filter(np.random.default_rng(3).standard_normal((h, w)), 34); n /= np.abs(n).max(); m *= np.clip((yy + n * 90) / 90, 0, 1) * np.clip(np.minimum(xx, w - xx) / 170 + n * .5, 0, 1)  # 위와 옆은 구름 속으로
save(pic(np.dstack([c, m])).resize((1024, 576), Image.LANCZOS), 'city', 80, alpha_quality=80)
