"""단과 그믐의 그림을 만든다: public/art/full-<id>, card-<id>, <얼굴 번호>.webp
필요한 것: numpy pillow scipy. python3 tools/hero_art.py <원화 폴더: dan-전신.png dan-얼굴.png geumeum-...>, 그다음 tools/faces.py"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy import ndimage as ndi

ART = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'art')
FONT = os.environ.get('FONT', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf')
arr = lambda im: np.asarray(im).astype(np.float32) / 255
pic = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8))
out = lambda im, n, q: im.save(f'{ART}/{n}.webp', quality=q, method=6)


def figure(im, keep=400):  # 크림색 바탕과 이어진 밝은 곳만 지워 흰 머리는 남긴다. 떠 있는 왕관처럼 떨어진 조각도 keep칸이 넘으면 남긴다
    a = arr(im); bg = np.median(a[:20].reshape(-1, 3), 0); d = np.abs(a - bg).max(-1); lab, _ = ndi.label(d < .075); edge = np.unique(np.r_[lab[0], lab[:, 0], lab[:, -1]]); m = ~np.isin(lab, edge[edge > 0])
    size = np.bincount(lab.ravel()); m &= ~((size > 250) & (np.bincount(lab.ravel(), d.ravel()) / np.maximum(size, 1) < .022))[lab]
    lab, _ = ndi.label(m); m = (np.bincount(lab.ravel()) > keep)[lab] & m; m = np.clip(ndi.gaussian_filter(ndi.binary_erosion(m, iterations=2).astype(np.float32), .9) * 1.15, 0, 1)
    o = pic(np.dstack([np.clip((a - bg * (1 - m[..., None])) / np.maximum(m[..., None], .25), 0, 1), m])); return o.crop(o.getchannel('A').point(lambda q: 255 * (q > 20)).getbbox())


def card(cid, face, dark, glow, band, line, ink, mark):  # 캐릭터 배너 800x250
    y, x = np.mgrid[:250, :800].astype(np.float32); g = np.exp(-(((x - 640) / 200) ** 2 + ((y - 90) / 150) ** 2))[..., None]
    c = pic(np.array(dark, np.float32) * (1.2 - y[..., None] / 400) + g * np.array(glow, np.float32)).convert('RGBA'); lay = Image.new('RGBA', c.size); d = ImageDraw.Draw(lay)
    d.polygon([(470, 0), (530, 0), (380, 250), (320, 250)], fill=band); d.polygon([(560, 0), (574, 0), (424, 250), (410, 250)], fill=line); f, n = 128, cid.upper()
    while ImageFont.truetype(FONT, f).getlength(n) > 420: f -= 4
    d.text((36, -.11 * f), n, font=ImageFont.truetype(FONT, f), fill=ink); mark(d); b = figure(face); k = 295 / b.height; b = b.resize((round(b.width * k), 295), Image.LANCZOS); p = (640 - b.width // 2, 8)
    c = Image.alpha_composite(c, lay); sh = Image.new('RGBA', c.size); sh.paste((8, 4, 8, 190), (p[0] + 6, p[1] + 6), b); c = Image.alpha_composite(c, sh.filter(ImageFilter.GaussianBlur(9))); c.paste(b, p, b); out(c.convert('RGB'), 'card-' + cid, 88)


def cut(d):  # 허공의 칼자국 셋
    for x0, y0, x1, y1, w in [(40, 232, 330, 176, 7), (90, 182, 250, 238, 4), (170, 168, 210, 242, 3)]:
        L = np.hypot(x1 - x0, y1 - y0); nx, ny = -(y1 - y0) / L * w, (x1 - x0) / L * w; mx, my = (x0 + x1) / 2, (y0 + y1) / 2
        for s, col in ((1, (255, 74, 85, 235)), (.4, (255, 233, 230, 245))): d.polygon([(x0, y0), (mx + nx * s, my + ny * s), (x1, y1), (mx - nx * s, my - ny * s)], fill=col)


def moon(d):  # 보름에서 그믐까지: 오른쪽부터 이울어 왼쪽에 가는 빛만 남는 달 여섯
    for i, o in enumerate([99, 30, 20, 11, 5, 0]):  # o: 가리는 그림자가 오른쪽으로 비켜난 만큼
        x = 66 + i * 50; yy, xx = np.mgrid[-21:22, -21:22]; lit = (xx ** 2 + yy ** 2 < 400) & ((xx - o) ** 2 + yy ** 2 > 420); d.bitmap((x - 21, 185), Image.fromarray((lit * 200).astype(np.uint8)), fill=(214, 196, 255)); d.ellipse([x - 20, 186, x + 20, 226], outline=(214, 196, 255, 90))


for cid, n, a in [('dan', '17', dict(dark=[.075, .05, .055], glow=[.5, .13, .15], band=(110, 30, 38, 170), line=(255, 74, 85, 235), ink=(255, 214, 210, 88), mark=cut)),
                  ('geumeum', '18', dict(dark=[.05, .035, .085], glow=[.3, .17, .52], band=(62, 40, 112, 170), line=(169, 123, 255, 235), ink=(222, 208, 255, 88), mark=moon))]:
    man, face = [Image.open(f'{sys.argv[1]}/{cid}-{k}.png').convert('RGB') for k in ('전신', '얼굴')]
    up = 140 if cid == 'geumeum' else 40; small = Image.fromarray(np.pad(np.asarray(face)[up:], ((0, up), (0, 0), (0, 0)), 'edge'))  # 작은 칸에서 턱이 잘리지 않게 올린다. 얼굴 칸은 위쪽 280줄만 쓰니 아래는 늘려 채운다
    out(man.resize((398, 797), Image.LANCZOS), 'full-' + cid, 90); out(small.resize((300, 480), Image.LANCZOS), n, 90); card(cid, face, **a)
