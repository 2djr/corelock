"""시즌 4 그림을 만든다: public/art/season4-*.webp, full-sumbi, season-sumbi, season-trident, card-tide(-b), card-breath(-b), card-sumbi, 15.webp(숨비 얼굴)
asleep은 여기서 안 만든다: 원화 잠든-고래섬을 1280x720 webp로 줄여 넣었다
필요한 것: numpy pillow scipy. python3 tools/season4_art.py <원화 폴더: 대표 마른-항구 고래-섬 고래의-심장 비 숨비 고래(자홍 배경) 배너-바다 배너-숨 총-검정 총-하양>
dawn(0번) 전신은 시즌 3의 그림을 그대로 쓴다"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy import ndimage as ndi

ART = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'art')
arr = lambda im: np.asarray(im).astype(np.float32) / 255
pic = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8))
src = lambda n: Image.open(f'{sys.argv[1]}/{n}.png').convert('RGB')
out = lambda im, n, q, **o: im.save(f'{ART}/{n}.webp', quality=q, method=6, **o)
save = lambda im, n, q, **o: out(im, 'season4-' + n, q, **o)

key = arr(src('대표')); h, w = key.shape[:2]; y, x = np.mgrid[:h, :w]; y = y * 576 / h; x = x * 1024 / w; r, g, b = (key[..., i] for i in range(3)); warm = np.clip((r - g - .015) * 22, 0, 1) * (r - b < .36) * (x > 866) * (x < 912); lum = key.mean(-1)  # 부둣가의 숨비: 원화에 맞춰 검은 머리와 초록 잠수복으로
def dye(where, c): m = where[..., None]; key[:] = key * (1 - m) + lum[..., None] * np.array(c, np.float32) * m
dye(warm * (y > 347) * (y < 371) * ((x > 873) | (y < 354)), (.20, .25, .25)); dye(warm * (y > 408) * (y < 447), (.34, .56, .48)); dye(np.clip((b - r - .04) * 14, 0, 1) * (x > 873) * (x < 912) * (y > 368) * (y < 455) * (lum < .75), (.55, .80, .70))
key = pic(key).resize((1536, 864), Image.LANCZOS); save(key, 'key', 80)
for n, f in ('dry', '마른-항구'), ('whale', '고래-섬'), ('heart', '고래의-심장'), ('rain', '비'): save(src(f).resize((1280, 720), Image.LANCZOS), n, 76)

W, H = key.size; y, x = np.mgrid[:H, :W].astype(np.float32); y /= H; x /= W
b = arr(key.filter(ImageFilter.GaussianBlur(46)))  # 안쪽 화면: 흐린 바다 밑. 오른쪽 위에서 빛줄기가 내려온다
glow = np.exp(-(((x - .85) / .4) ** 2 + ((y + .05) / .5) ** 2))[..., None]
a = np.array([.012, .055, .050], np.float32) + b * (.13 + .16 * glow)
ang = np.arctan2(x * 1.78 - 1.5, y + .35); ray = np.clip(np.sin(ang * 34) * .6 + np.sin(ang * 13 + 1) * .6, 0, 1)
a += (ndi.gaussian_filter(ray, 4) * np.exp(-y * 2.6) * np.clip(1 - np.abs(x - .8) * 1.6, 0, 1))[..., None] * np.array([.30, .62, .50], np.float32) * .16
save(pic(a), 'in', 76)
v = np.clip(1.12 - ((x - .55) / .8) ** 2 - ((y - .45) / .85) ** 2, .4, 1)[..., None]
save(pic(arr(src('고래의-심장').resize((W, H), Image.LANCZOS)) * v * np.array([.72, .82, .80], np.float32)), 'room', 74)


def figure(im):  # 배경이 한 가지 색이라 모델 없이 가장자리에서부터 지운다(season3_art.py와 같다)
    p = arr(im); edge = np.concatenate([p[:8].reshape(-1, 3), p[:, -8:].reshape(-1, 3)]); paper = np.median(edge, 0)
    d = np.abs(p - paper).max(-1); lab, _ = ndi.label(d < .075); on = np.unique(np.concatenate([lab[0], lab[:, 0], lab[:, -1], lab[-1]])); n = np.arange(lab.max() + 1); size = ndi.sum_labels(np.ones_like(lab), lab, n)
    gone = np.isin(lab, on[on > 0]) | ((size[lab] > 500) & (lab > 0) & (ndi.maximum(d, lab, n)[lab] < .076) & (ndi.mean(d, lab, n)[lab] < .018))
    m = np.clip(ndi.gaussian_filter((~ndi.binary_dilation(gone, iterations=1)).astype(np.float32), .8), 0, 1)
    f = np.clip((p - (1 - m[..., None]) * paper) / np.maximum(m[..., None], .3), 0, 1); f[m < .02] = 0
    lab, k = ndi.label(m > .5); keep = np.argmax(ndi.sum_labels(np.ones_like(lab), lab, np.arange(1, k + 1))) + 1; m *= ndi.binary_dilation(lab == keep, iterations=2); f[m < .02] = 0
    o = pic(np.dstack([f, m])); return o.crop(o.getchannel('A').point(lambda q: 255 * (q > 20)).getbbox())


tall = lambda im, h: im.resize((round(im.width * h / im.height), h), Image.LANCZOS)
man = src('숨비'); cut = figure(man); save(tall(cut, 1100), 'sumbi', 84, alpha_quality=85); q = cut.crop((0, 0, cut.width, round(cut.height * .62))); o = Image.new('RGBA', (q.width, round(q.height * 1.14))); o.paste(q, (0, o.height - q.height)); out(tall(o, 600), 'season-sumbi', 82, alpha_quality=85)  # 시즌 패스 칸: 위에 '받기' 띠가 덮이는 만큼 비운다
full = Image.new('RGB', (398, 797), man.getpixel((6, 6))); t = tall(cut, 765); t = tall(cut, int(765 * min(1, 382 / t.width))); full.paste(t, ((398 - t.width) // 2, 797 - 12 - t.height), t); out(full, 'full-sumbi', 90)

for n in 'dawn',: Image.open(f'{ART}/season3-{n}.webp').save(f'{ART}/season4-{n}.webp', quality=84, method=6)
for n, f in ('tide', '배너-바다'), ('breath', '배너-숨'):  # 프로필 배너 800x250
    im = src(f); h = round(im.width * 250 / 800); o = (im.height - h) // 2; im = im.crop((0, o, im.width, o + h)).resize((800, 250), Image.LANCZOS); out(im, 'card-' + n, 84)
    q = arr(im.resize((400, 125), Image.LANCZOS)); lum = q.max(-1); lo, hi = np.percentile(lum, (72, 97)); out(pic(np.dstack([q, ndi.gaussian_filter(np.clip((lum - lo) / (hi - lo + .01), 0, 1), 1.2) * .8])), f'card-{n}-b', 80, alpha_quality=80)  # 위에 겹쳐 일렁이는 밝은 물빛

c = arr(src('고래')); pink = np.clip((np.minimum(c[..., 0], c[..., 2]) - c[..., 1] - .06) * 5, 0, 1)  # 맵 하늘의 고래: 자홍 배경을 빼고 깊은 물빛으로
m = arr(pic(1 - pink).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(.8))); lab, k = ndi.label(m > .5); keep = np.argmax(ndi.sum_labels(np.ones_like(lab), lab, np.arange(1, k + 1))) + 1; m *= ndi.binary_dilation(lab == keep, iterations=3)
sp = np.clip(np.minimum(c[..., 0], c[..., 2]) - c[..., 1], 0, 1)[..., None]; c = np.clip(c - sp * np.array([1, 0, 1], np.float32), 0, 1); lum = c.mean(-1, keepdims=True)
c = c * .55 + lum * np.array([.25, .62, .58], np.float32) * .6; f = np.dstack([c, m]); save(pic(f).resize((1024, 576), Image.LANCZOS), 'city', 82, alpha_quality=82)

FONT = os.environ.get('FONT', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf')  # 숨비의 얼굴 그림과 캐릭터 배너
bust = cut.crop((0, 0, cut.width, round(cut.height * .46))); b = tall(bust, 460); o = Image.new('RGB', (300, 480), man.getpixel((6, 6))); face = arr(tall(cut, 1000).getchannel('A'))[:120]; mid = round(float((face * np.arange(face.shape[1])).sum() / face.sum()) * b.height / (1000 * bust.height / cut.height)); o.paste(b, (150 - mid, 20), b); out(o, '15', 90)
y, x = np.mgrid[:250, :800].astype(np.float32); g = np.exp(-(((x - 640) / 190) ** 2 + ((y - 110) / 150) ** 2))[..., None]; c = pic(np.array([.02, .085, .075], np.float32) * (1.2 - y[..., None] / 400) + g * np.array([.10, .46, .38], np.float32)).convert('RGBA'); lay = Image.new('RGBA', c.size); d = ImageDraw.Draw(lay)
d.polygon([(470, 0), (530, 0), (380, 250), (320, 250)], fill=(40, 150, 122, 150)); d.polygon([(560, 0), (574, 0), (424, 250), (410, 250)], fill=(255, 138, 46, 230)); d.polygon([(735, 0), (765, 0), (745, 40), (715, 40)], fill=(40, 150, 122, 110)); d.text((36, -14), 'SUMBI', font=ImageFont.truetype(FONT, 128), fill=(168, 255, 224, 92))
c = Image.alpha_composite(c, lay); b = tall(bust, 330); shade = Image.new('RGBA', c.size); shade.paste((0, 14, 12, 190), (640 - mid * 330 // 460 + 6, 16), b); c = Image.alpha_composite(c, shade.filter(ImageFilter.GaussianBlur(9))); c.paste(b, (640 - mid * 330 // 460, 10), b); out(c.convert('RGB'), 'card-sumbi', 88)

# 시즌 패스의 총 그림: 게임 모형을 검은 배경과 흰 배경에서 한 장씩 찍어(총-검정, 총-하양) 투명도를 얻고 밤바다 위에 띄운다
k, w = arr(src('총-검정')), arr(src('총-하양')); m = np.clip(1 - (w - k).mean(-1), 0, 1); f = Image.fromarray((np.dstack([np.clip(k / np.maximum(m[..., None], .05), 0, 1), m]) * 255).astype(np.uint8)).resize((900, round(900 * k.shape[0] / k.shape[1])), Image.LANCZOS)
W, H, S = 960, 576, 352; a = arr(src('고래-섬').resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(7))) * np.array([.30, .42, .40], np.float32); y, x = np.mgrid[:H, :W].astype(np.float32); a *= 1 - .8 * np.exp(-(((x - 520) / 330) ** 2 + ((y - 180) / 190) ** 2))[..., None]
c = pic(a).convert('RGBA'); c.alpha_composite(f, (30, S - f.height + 66 if f.height < S else 0)); top = arr(c.convert('RGB')); n = np.arange(H - S); r = top[np.clip(S - 1 - (n * 1.15).astype(int), 0, S - 1)]; r = np.stack([np.roll(q, int(3 * np.sin(i * .55) * (1 + i / 60)), 0) for i, q in enumerate(r)]); r = ndi.gaussian_filter(r, (1.6, 2.5, 0)) * (.62 - .45 * n / n.max())[:, None, None] * np.array([.75, 1, .95], np.float32); top[S:] = r; top[S - 1:S + 1] += .10
out(pic(top), 'season-trident', 88)
