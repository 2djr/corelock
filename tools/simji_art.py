"""심지의 그림을 만든다: public/art/full-simji, season-simji, card-simji, 16.webp(얼굴)
필요한 것: numpy pillow scipy. python3 tools/simji_art.py <원화 폴더: 심지-전신.png 심지-얼굴.png>, 그다음 tools/faces.py"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy import ndimage as ndi

ART = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'art')
arr = lambda im: np.asarray(im).astype(np.float32) / 255
pic = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8))
src = lambda n: Image.open(f'{sys.argv[1]}/심지-{n}.png').convert('RGB')
out = lambda im, n, q, **o: im.save(f'{ART}/{n}.webp', quality=q, method=6, **o)
tall = lambda im, h: im.resize((round(im.width * h / im.height), h), Image.LANCZOS)


def figure(im):  # 크림색 바탕을 빼고 사람만 남긴다. 바탕과 이어진 밝은 곳만 지워 흰 머리는 남긴다
    a = arr(im); bg = np.median(a[:20].reshape(-1, 3), 0); d = np.abs(a - bg).max(-1); lab, _ = ndi.label(d < .075); edge = np.unique(np.r_[lab[0], lab[:, 0], lab[:, -1]]); m = ~np.isin(lab, edge[edge > 0])
    size = np.bincount(lab.ravel()); m &= ~((size > 250) & (np.bincount(lab.ravel(), d.ravel()) / np.maximum(size, 1) < .022))[lab]  # 밧줄 고리 사이처럼 갇힌 바탕도 뺀다
    lab, k = ndi.label(m); m = lab == np.argmax(ndi.sum_labels(np.ones_like(lab), lab, np.arange(1, k + 1))) + 1; m = np.clip(ndi.gaussian_filter(ndi.binary_erosion(m, iterations=2).astype(np.float32), .9) * 1.15, 0, 1)
    o = pic(np.dstack([np.clip((a - bg * (1 - m[..., None])) / np.maximum(m[..., None], .25), 0, 1), m])); return o.crop(o.getchannel('A').point(lambda q: 255 * (q > 20)).getbbox())


man, face = src('전신'), src('얼굴'); cut = figure(man); bg = man.getpixel((6, 6))
q = cut.crop((0, 0, cut.width, round(cut.height * .62))); o = Image.new('RGBA', (q.width, round(q.height * 1.14))); o.paste(q, (0, o.height - q.height)); out(tall(o, 600), 'season-simji', 82, alpha_quality=85)  # 시즌 패스 칸: 위에 '받기' 띠가 덮이는 만큼 비운다
full = Image.new('RGB', (398, 797), bg); t = tall(cut, int(765 * min(1, 382 / (cut.width * 765 / cut.height)))); full.paste(t, ((398 - t.width) // 2, 797 - 12 - t.height), t); out(full, 'full-simji', 90)
out(face.resize((300, 480), Image.LANCZOS), '16', 90)

FONT = os.environ.get('FONT', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf')  # 캐릭터 배너: 흙빛 어둠과 등불
y, x = np.mgrid[:250, :800].astype(np.float32); g = np.exp(-(((x - 640) / 200) ** 2 + ((y - 90) / 150) ** 2))[..., None]; c = pic(np.array([.085, .065, .045], np.float32) * (1.2 - y[..., None] / 400) + g * np.array([.62, .36, .12], np.float32)).convert('RGBA'); lay = Image.new('RGBA', c.size); d = ImageDraw.Draw(lay)
d.polygon([(470, 0), (530, 0), (380, 250), (320, 250)], fill=(98, 118, 58, 160)); d.polygon([(560, 0), (574, 0), (424, 250), (410, 250)], fill=(255, 179, 71, 230)); d.text((36, -14), 'SIMJI', font=ImageFont.truetype(FONT, 128), fill=(255, 226, 170, 92))
for i in range(7):  # 다섯씩 센 분필 자국
    for j in range(4): d.line([(44 + i * 44 + j * 8, 196), (42 + i * 44 + j * 8, 224)], fill=(255, 244, 224, 150), width=3)
    if i < 6: d.line([(38 + i * 44, 218), (74 + i * 44, 202)], fill=(255, 244, 224, 150), width=3)
bust = figure(face); b = bust.resize((round(bust.width * 250 / bust.height * 1.18), round(250 * 1.18)), Image.LANCZOS); p = (640 - b.width // 2, 8)
c = Image.alpha_composite(c, lay); sh = Image.new('RGBA', c.size); sh.paste((14, 8, 2, 190), (p[0] + 6, p[1] + 6), b); c = Image.alpha_composite(c, sh.filter(ImageFilter.GaussianBlur(9))); c.paste(b, p, b); out(c.convert('RGB'), 'card-simji', 88)
