"""시즌 5 그림을 만든다: public/art/season5-*.webp, card-rising(-b), card-openhand(-b)
필요한 것: numpy pillow scipy. python3 tools/season5_art.py <원화 폴더: 대표 대리석-문 등불-하나 잠긴-마을 왕좌 점호 펴진-손 오르도 아이와-점호관>"""
import glob, os, sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as ndi

ART = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'art')
arr = lambda im: np.asarray(im).astype(np.float32) / 255
pic = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8))
src = lambda n: Image.open(glob.glob(f'{sys.argv[1]}/{n}.*')[0]).convert('RGB')
out = lambda im, n, q, **o: im.save(f'{ART}/{n}.webp', quality=q, method=6, **o)
save = lambda im, n, q, **o: out(im, 'season5-' + n, q, **o)


def fit(im, w, h, cy=.5):  # 비율을 지키며 가득 채워 자른다
    k = max(w / im.width, h / im.height); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS); x, y = (im.width - w) // 2, round((im.height - h) * cy); return im.crop((x, y, x + w, y + h))


key = fit(src('대표'), 1536, 864); save(key, 'key', 80)
for n, f, cy in ('gate', '대리석-문', .5), ('lantern', '등불-하나', .4), ('village', '잠긴-마을', .5), ('throne', '왕좌', .1), ('roll', '점호', .5): save(fit(src(f), 1280, 720, cy), n, 76)

W, H = key.size; y, x = np.mgrid[:H, :W].astype(np.float32); y /= H; x /= W
b = arr(key.filter(ImageFilter.GaussianBlur(52)))  # 안쪽 화면: 흐린 땅속. 오른쪽 아래에서 불빛이 올라온다
glow = np.exp(-(((x - .86) / .42) ** 2 + ((y - 1.05) / .5) ** 2))[..., None]
save(pic(np.array([.060, .043, .030], np.float32) + b * (.10 + .10 * glow)), 'in', 76)
v = np.clip(1.1 - ((x - .5) / .85) ** 2 - ((y - .5) / .9) ** 2, .4, 1)[..., None]
save(pic(arr(fit(src('잠긴-마을'), W, H)) * v * np.array([.86, .80, .74], np.float32)), 'room', 74)


def figure(im):  # 배경이 한 가지 색이라 모델 없이 가장자리에서부터 지운다(season3_art.py와 같다)
    p = arr(im); edge = np.concatenate([p[:8].reshape(-1, 3), p[:, -8:].reshape(-1, 3)]); paper = np.median(edge, 0)
    d = np.abs(p - paper).max(-1); lab, _ = ndi.label(d < .075); on = np.unique(np.concatenate([lab[0], lab[:, 0], lab[:, -1], lab[-1]])); n = np.arange(lab.max() + 1); size = ndi.sum_labels(np.ones_like(lab), lab, n)
    gone = np.isin(lab, on[on > 0]) | ((size[lab] > 500) & (lab > 0) & (ndi.maximum(d, lab, n)[lab] < .076) & (ndi.mean(d, lab, n)[lab] < .018))
    m = np.clip(ndi.gaussian_filter((~ndi.binary_dilation(gone, iterations=1)).astype(np.float32), .8), 0, 1)
    f = np.clip((p - (1 - m[..., None]) * paper) / np.maximum(m[..., None], .3), 0, 1); f[m < .02] = 0
    lab, k = ndi.label(m > .5); keep = np.argmax(ndi.sum_labels(np.ones_like(lab), lab, np.arange(1, k + 1))) + 1; m *= ndi.binary_dilation(lab == keep, iterations=2); f[m < .02] = 0
    o = pic(np.dstack([f, m])); return o.crop(o.getchannel('A').point(lambda q: 255 * (q > 20)).getbbox())


tall = lambda im, h: im.resize((round(im.width * h / im.height), h), Image.LANCZOS)
two = src('아이와-점호관'); mid = two.width // 2
for n, im, h in ('kid', two.crop((0, 0, mid, two.height)), 760), ('clerk', two.crop((mid, 0, two.width, two.height)), 980), ('ordo', src('오르도'), 1060):
    c = tall(figure(im), h); o = Image.new('RGBA', (c.width, 1000 if n == 'kid' else h)); o.paste(c, (0, o.height - h)); save(o, n, 84, alpha_quality=85)  # 아이는 어른보다 작게 보이도록 위를 비운다

z = tall(figure(Image.open(ART + '/full-zero.webp').convert('RGB').resize((796, 1594), Image.LANCZOS)), 1000); save(z, 'zero', 84, alpha_quality=85)  # season-zero.webp는 총 그림이라 이야기에 서는 제로를 따로 둔다

for n, f, cy in ('rising', '대표', .12), ('openhand', '펴진-손', .62):  # 프로필 배너 800x250
    im = fit(src(f), 800, 250, cy); out(im, 'card-' + n, 84)
    q = arr(im.resize((400, 125), Image.LANCZOS)); lum = q.max(-1); lo, hi = np.percentile(lum, (80, 98)); out(pic(np.dstack([q, ndi.gaussian_filter(np.clip((lum - lo) / (hi - lo + .01), 0, 1), 1.2) * .8])), f'card-{n}-b', 80, alpha_quality=80)  # 위에 겹쳐 일렁이는 등불빛
