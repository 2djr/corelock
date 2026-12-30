"""단, 그믐, 카엘, 유스티아, 템포, 이음, 볼토, 코빈의 그림을 만든다: public/art/full-<id>, card-<id>, <얼굴 번호>.webp
필요한 것: numpy pillow scipy. python3 tools/hero_art.py <원화 폴더: dan-전신.png dan-얼굴.png, 있으면 dan-배너.png ...>(그림이 있는 캐릭터만 만든다), 그다음 tools/faces.py"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy import ndimage as ndi

ART = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'art')
FONT = os.environ.get('FONT', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf')
arr = lambda im: np.asarray(im).astype(np.float32) / 255
pic = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8))
out = lambda im, n, q: im.save(f'{ART}/{n}.webp', quality=q, method=6)


def figure(im, keep=400, flat=.022):  # 크림색 바탕과 이어진 밝은 곳만 지워 흰 머리는 남긴다. 떠 있는 왕관처럼 떨어진 조각도 keep칸이 넘으면 남긴다
    a = arr(im); bg = np.median(a[:20].reshape(-1, 3), 0); d = np.abs(a - bg).max(-1); lab, _ = ndi.label(d < .075); edge = np.unique(np.r_[lab[0], lab[:, 0], lab[:, -1]]); m = ~np.isin(lab, edge[edge > 0])
    size = np.bincount(lab.ravel()); m &= ~((size > 250) & (np.bincount(lab.ravel(), d.ravel()) / np.maximum(size, 1) < flat))[lab]
    lab, _ = ndi.label(m); m = (np.bincount(lab.ravel()) > keep)[lab] & m; m = np.clip(ndi.gaussian_filter(ndi.binary_erosion(m, iterations=2).astype(np.float32), .9) * 1.15, 0, 1)
    o = pic(np.dstack([np.clip((a - bg * (1 - m[..., None])) / np.maximum(m[..., None], .25), 0, 1), m])); return o.crop(o.getchannel('A').point(lambda q: 255 * (q > 20)).getbbox())


def card(cid, face, dark, glow, band, line, ink, mark, flat=.022, x0=None):  # 캐릭터 배너 800x250
    y, x = np.mgrid[:250, :800].astype(np.float32); g = np.exp(-(((x - 640) / 200) ** 2 + ((y - 90) / 150) ** 2))[..., None]
    c = pic(np.array(dark, np.float32) * (1.2 - y[..., None] / 400) + g * np.array(glow, np.float32)).convert('RGBA'); lay = Image.new('RGBA', c.size); d = ImageDraw.Draw(lay)
    d.polygon([(470, 0), (530, 0), (380, 250), (320, 250)], fill=band); d.polygon([(560, 0), (574, 0), (424, 250), (410, 250)], fill=line); f, n = 128, cid.upper()
    while ImageFont.truetype(FONT, f).getlength(n) > 420: f -= 4
    d.text((36, -.11 * f), n, font=ImageFont.truetype(FONT, f), fill=ink); mark(d); b = figure(face, flat=flat); k = 295 / b.height; b = b.resize((round(b.width * k), 295), Image.LANCZOS); p = (640 - b.width // 2 if x0 is None else x0, 8)  # x0: 옆이 잘린 그림은 배너 오른쪽 끝에 붙인다
    c = Image.alpha_composite(c, lay); sh = Image.new('RGBA', c.size); sh.paste((8, 4, 8, 190), (p[0] + 6, p[1] + 6), b); c = Image.alpha_composite(c, sh.filter(ImageFilter.GaussianBlur(9))); c.paste(b, p, b); out(c.convert('RGB'), 'card-' + cid, 88)


def cut(d):  # 허공의 칼자국 셋
    for x0, y0, x1, y1, w in [(40, 232, 330, 176, 7), (90, 182, 250, 238, 4), (170, 168, 210, 242, 3)]:
        L = np.hypot(x1 - x0, y1 - y0); nx, ny = -(y1 - y0) / L * w, (x1 - x0) / L * w; mx, my = (x0 + x1) / 2, (y0 + y1) / 2
        for s, col in ((1, (255, 74, 85, 235)), (.4, (255, 233, 230, 245))): d.polygon([(x0, y0), (mx + nx * s, my + ny * s), (x1, y1), (mx - nx * s, my - ny * s)], fill=col)


def moon(d):  # 보름에서 그믐까지: 오른쪽부터 이울어 왼쪽에 가는 빛만 남는 달 여섯
    for i, o in enumerate([99, 30, 20, 11, 5, 0]):  # o: 가리는 그림자가 오른쪽으로 비켜난 만큼
        x = 66 + i * 50; yy, xx = np.mgrid[-21:22, -21:22]; lit = (xx ** 2 + yy ** 2 < 400) & ((xx - o) ** 2 + yy ** 2 > 420); d.bitmap((x - 21, 185), Image.fromarray((lit * 200).astype(np.uint8)), fill=(214, 196, 255)); d.ellipse([x - 20, 186, x + 20, 226], outline=(214, 196, 255, 90))


def orbits(d):  # 궤도 셋과 행성들
    for i, (r, t) in enumerate([(26, .6), (52, 2.5), (82, 5.6)]):
        d.ellipse([170 - r * 1.7, 205 - r * .42, 170 + r * 1.7, 205 + r * .42], outline=(255, 224, 160, 170 - i * 30), width=2); x, y, q = 170 + r * 1.7 * np.cos(t), 205 + r * .42 * np.sin(t), 5 + i * 2; d.ellipse([x - q, y - q, x + q, y + q], fill=(255, 224, 160, 240))
    d.ellipse([156, 191, 184, 219], fill=(142, 166, 255, 245))


def scales(d):  # 저울
    c = (223, 230, 244, 225); d.line([(180, 172), (180, 232)], fill=c, width=5); d.line([(110, 182), (250, 182)], fill=c, width=5); d.line([(158, 232), (202, 232)], fill=c, width=6); d.ellipse([174, 162, 186, 174], fill=c)
    for x in (110, 250): d.line([(x, 182), (x - 24, 212)], fill=c, width=2); d.line([(x, 182), (x + 24, 212)], fill=c, width=2); d.pieslice([x - 28, 194, x + 28, 230], 0, 180, fill=c)


def beats(d):  # 좁혀 드는 박자 고리 셋과 소리 막대
    for r, w, o in ((34, 2, 110), (23, 3, 170), (11, 5, 245)): d.ellipse([78 - r, 205 - r, 78 + r, 205 + r], outline=(127, 216, 255, o), width=w)
    for i, h in enumerate([10, 20, 34, 24, 42, 30, 16, 26, 12, 6]): d.rounded_rectangle([132 + i * 17, 205 - h // 2, 140 + i * 17, 205 + h // 2], 3, fill=(223, 232, 242, 225) if i % 3 else (127, 216, 255, 240))


def doors(d):  # 옥 실로 이어진 두 문
    for x, c in ((96, (8, 11, 11, 255)), (250, (8, 11, 11, 255))):
        d.rectangle([x - 21, 170, x + 21, 236], fill=(143, 232, 200, 255)); d.rectangle([x - 16, 175, x + 16, 236], fill=c)
        for s in (-1, 1): d.polygon([(x + s * 16, 175), (x + s * 34, 168), (x + s * 34, 243), (x + s * 16, 236)], fill=(76, 64, 54, 245)); [d.line([(x + s * 18, y), (x + s * 32, y - 3)], fill=(150, 138, 122, 220), width=2) for y in (190, 204, 218)]
    d.arc([96, 176, 250, 232], 20, 160, fill=(143, 232, 200, 245), width=4)


def masks(d):  # 빛나는 실로 이어진 하얀 가면 셋
    d.line([(78, 200), (170, 178), (262, 200)], fill=(53, 232, 207, 235), width=3)
    for x, y in ((78, 200), (170, 182), (262, 200)):
        d.polygon([(x - 19, y - 22), (x + 19, y - 22), (x + 20, y + 4), (x + 8, y + 27), (x - 8, y + 27), (x - 20, y + 4)], fill=(238, 244, 243, 240)); [d.polygon([(x + s * 4, y - 3), (x + s * 14, y - 8), (x + s * 13, y - 1)], fill=(18, 32, 34, 255)) for s in (-1, 1)]; d.line([(x - 5, y + 15), (x + 5, y + 15)], fill=(18, 32, 34, 255), width=2)


def shards(d):  # 바늘 손가락에 매단 실과 훔친 기술 조각
    for i, (x, h, r) in enumerate([(70, 34, 13), (122, 8, 18), (178, 44, 11), (232, 20, 16)]):
        y = 168 + h; d.line([(x + 18, 250), (x, y)], fill=(47, 227, 140, 200), width=2); d.polygon([(x, y - r * 1.7), (x + r, y), (x, y + r * 1.7), (x - r, y)], fill=(47, 227, 140, 225)); d.polygon([(x, y - r * 1.7), (x + r * .35, y), (x, y + r * 1.7), (x - r, y)], fill=(170, 255, 214, 170))


for cid, n, a in [('dan', '17', dict(dark=[.075, .05, .055], glow=[.5, .13, .15], band=(110, 30, 38, 170), line=(255, 74, 85, 235), ink=(255, 214, 210, 88), mark=cut)),
                  ('geumeum', '18', dict(dark=[.05, .035, .085], glow=[.3, .17, .52], band=(62, 40, 112, 170), line=(169, 123, 255, 235), ink=(222, 208, 255, 88), mark=moon)),
                  ('kael', '19', dict(dark=[.03, .04, .085], glow=[.2, .27, .56], band=(32, 46, 104, 170), line=(255, 224, 160, 235), ink=(200, 212, 255, 88), mark=orbits, flat=.045)),
                  ('justia', '20', dict(dark=[.06, .065, .085], glow=[.36, .4, .5], band=(74, 80, 100, 170), line=(223, 230, 244, 235), ink=(232, 238, 250, 88), mark=scales)),
                  ('tempo', '21', dict(dark=[.035, .045, .065], glow=[.14, .32, .46], band=(34, 58, 92, 170), line=(127, 216, 255, 235), ink=(207, 228, 246, 88), mark=beats, flat=.039, x0=633)),
                  ('ieum', '22', dict(dark=[.04, .055, .052], glow=[.3, .4, .37], band=(58, 66, 62, 170), line=(143, 232, 200, 235), ink=(214, 236, 228, 88), mark=doors)),
                  ('volto', '23', dict(dark=[.03, .055, .058], glow=[.13, .42, .4], band=(24, 74, 76, 170), line=(53, 232, 207, 235), ink=(208, 240, 236, 88), mark=masks)),
                  ('corvin', '41', dict(dark=[.05, .052, .042], glow=[.3, .36, .27], band=(70, 74, 54, 170), line=(47, 227, 140, 235), ink=(222, 232, 212, 88), mark=shards))]:
    if not os.path.exists(f'{sys.argv[1]}/{cid}-얼굴.png'): continue
    man, face = [Image.open(f'{sys.argv[1]}/{cid}-{k}.png').convert('RGB') for k in ('전신', '얼굴')]
    up = {'geumeum': 140, 'tempo': 170, 'ieum': 0, 'volto': 260}.get(cid, 40); small = Image.fromarray(np.pad(np.asarray(face)[up:], ((0, up), (0, 0), (0, 0)), 'edge'))  # 작은 칸에서 턱이 잘리지 않게 올린다. 얼굴 칸은 위쪽 280줄만 쓰니 아래는 늘려 채운다
    out(man.resize((398, 797), Image.LANCZOS), 'full-' + cid, 90); out(small.resize((300, 480), Image.LANCZOS), n, 90); wide = f'{sys.argv[1]}/{cid}-배너.png'; card(cid, Image.open(wide).convert('RGB') if os.path.exists(wide) else face, **a)  # 배너에 쓸 넓은 그림이 따로 있으면 그것으로
