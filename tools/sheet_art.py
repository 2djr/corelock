"""재혁 님이 준 요원 시트(1536x1024)에서 그림을 오려 public/art/full-<id>, card-<id>, <얼굴 번호>.webp를 만든다
필요한 것: numpy pillow scipy opencv-python-headless. python3 tools/sheet_art.py <시트 폴더(01.png 02.png 03.png vega.png)> [id ...], 그다음 tools/faces.py"""
import os, sys
import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ART = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'art'); FONT = os.environ.get('FONT', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf')
out = lambda im, n, q: im.save(f'{ART}/{n}.webp', quality=q, method=6)


def crop(im, box, size):  # 시트 밖이나 옆 칸으로 넘치는 곳은 가장자리 색을 흐리게 늘려 채운다. box: 왼쪽, 위, 오른쪽, 아래
    x0, y0, x1, y1 = box; h = y1 - y0; w = round(h * size[0] / size[1]); pad = w - (x1 - x0); a = np.asarray(im.crop(box)); l = max(0, pad // 2)
    if pad > 0:
        p = np.pad(a, ((0, 0), (l, pad - l), (0, 0)), 'edge'); b = cv2.GaussianBlur(p, (0, 0), 14); p[:, :l] = b[:, :l]; p[:, l + a.shape[1]:] = b[:, l + a.shape[1]:]; a = p
    im = Image.fromarray(a).resize(size, Image.LANCZOS); return im.filter(ImageFilter.UnsharpMask(1.6, 70, 2)) if size[1] > h * 1.3 else im


def cover(im, box, col, hi=9):  # 드러난 허리를 옷 색으로 덮는다(초등학생이 하는 게임)
    a = np.asarray(im).astype(np.float32).copy(); x0, y0, x1, y1 = box; p = a[y0:y1, x0:x1]; m = ((p[..., 0] > p[..., 2] * 1.28) & (p[..., 0] < p[..., 2] * hi) & (p[..., 0] > 120)).astype(np.float32); m = np.clip(cv2.GaussianBlur(cv2.dilate(m, np.ones((3, 3))), (0, 0), .8) * 1.2, 0, 1)[..., None]
    p[:] = p * (1 - m) + np.array(col, np.float32) * (p.mean(-1, keepdims=True) / 205) * m; return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def bust(im, box, hint):  # 사람만 따 낸다. hint: 틀림없이 사람인 네모들(시트 좌표)
    a = np.asarray(im.crop(box)); k = 3; big = cv2.resize(a, None, fx=k, fy=k, interpolation=cv2.INTER_LANCZOS4); m = np.full(big.shape[:2], cv2.GC_PR_BGD, np.uint8); hsv = cv2.cvtColor(big, cv2.COLOR_RGB2HSV)
    m[(hsv[..., 1] > 62) | (hsv[..., 2] < 135)] = cv2.GC_PR_FGD; m[:4] = m[:, :3] = m[:, -3:] = cv2.GC_BGD
    for x0, y0, x1, y1 in hint: m[(y0 - box[1]) * k:(y1 - box[1]) * k, (x0 - box[0]) * k:(x1 - box[0]) * k] = cv2.GC_FGD
    cv2.grabCut(cv2.cvtColor(big, cv2.COLOR_RGB2BGR), m, None, np.zeros((1, 65)), np.zeros((1, 65)), 6, cv2.GC_INIT_WITH_MASK); f = ((m == 1) | (m == 3)).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(f); f = np.isin(lab, [i for i in range(1, n) if st[i, 4] > 900]).astype(np.uint8); f = cv2.GaussianBlur(cv2.erode(f, np.ones((3, 3))).astype(np.float32), (0, 0), 1.3)
    o = Image.fromarray(np.dstack([big, (np.clip(f * 1.1, 0, 1) * 255).astype(np.uint8)])); return o.crop(o.getchannel('A').point(lambda q: 255 * (q > 20)).getbbox())


def card(cid, b, dark, glow, band, line, ink, mark, h=300, mid=630):  # 캐릭터 배너 800x250
    y, x = np.mgrid[:250, :800].astype(np.float32); g = np.exp(-(((x - 640) / 200) ** 2 + ((y - 90) / 150) ** 2))[..., None]
    c = Image.fromarray((np.clip(np.array(dark, np.float32) * (1.2 - y[..., None] / 400) + g * np.array(glow, np.float32), 0, 1) * 255).astype(np.uint8)).convert('RGBA'); lay = Image.new('RGBA', c.size); d = ImageDraw.Draw(lay)
    d.polygon([(470, 0), (530, 0), (380, 250), (320, 250)], fill=(*band, 170)); d.polygon([(560, 0), (574, 0), (424, 250), (410, 250)], fill=(*line, 235)); f, n = 128, cid.upper()
    while ImageFont.truetype(FONT, f).getlength(n) > 420: f -= 4
    d.text((36, -.11 * f), n, font=ImageFont.truetype(FONT, f), fill=(*ink, 88)); mark(d); b = b.resize((round(b.width * h / b.height), h), Image.LANCZOS); p = (mid - b.width // 2, 6)
    c = Image.alpha_composite(c, lay); sh = Image.new('RGBA', c.size); sh.paste((8, 4, 8, 190), (p[0] + 6, p[1] + 6), b); c = Image.alpha_composite(c, sh.filter(ImageFilter.GaussianBlur(9))); top = Image.new('RGBA', c.size); top.paste(b, p); out(Image.alpha_composite(c, top).convert('RGB'), 'card-' + cid, 88)


def cranes(d):  # 종이학 셋
    for x, y, k in ((84, 205, 1), (170, 190, 1.35), (262, 208, 1)):
        P = lambda *v: [(x + a * k, y + b * k) for a, b in v]; d.polygon(P((-10, 6), (8, 6), (-14, -26)), fill=(255, 214, 210, 240)); d.polygon(P((-10, 6), (8, 6), (20, -20)), fill=(255, 107, 125, 245)); d.polygon(P((-10, 6), (8, 6), (0, 20)), fill=(217, 82, 90, 245)); d.polygon(P((6, 6), (30, -8), (26, -2), (36, 2), (24, 0)), fill=(255, 214, 210, 240)); d.polygon(P((-8, 6), (-32, 14), (-12, -2)), fill=(255, 107, 125, 235))


def hexes(d):  # 여섯모 얼음
    for i, (x, y) in enumerate([(74, 206), (111, 185), (111, 227), (148, 206), (185, 185), (185, 227), (222, 206)]): d.polygon([(x + 22 * np.cos(a), y + 22 * np.sin(a)) for a in np.arange(6) * np.pi / 3], fill=((143, 212, 255), (196, 235, 255), (110, 178, 235))[i % 3] + (225,), outline=(235, 250, 255, 255))


def prisms(d):  # 빛을 가르는 프리즘
    d.line([(30, 214), (112, 206)], fill=(255, 255, 255, 235), width=4); d.polygon([(138, 164), (94, 236), (182, 236)], fill=(255, 244, 236, 80), outline=(255, 255, 255, 255))
    for i, c in enumerate([(255, 120, 110), (255, 190, 90), (250, 240, 120), (130, 230, 150), (110, 190, 255), (180, 140, 255)]): d.polygon([(158, 200 + i), (320, 166 + i * 13), (320, 179 + i * 13), (158, 201 + i)], fill=(*c, 235))


def wheels(d):  # 구르는 바퀴 넷
    for i in range(4): x = 84 + i * 52; d.ellipse([x - 23, 182, x + 23, 228], outline=(88, 255, 214, 245), width=7); d.ellipse([x - 8, 197, x + 8, 213], fill=(168, 214, 44, 240))
    for y, a, b in ((176, 18, 60), (234, 40, 300), (242, 90, 250)): d.line([(a, y), (b, y)], fill=(88, 255, 214, 190), width=3)


def stars(d):  # 궤도를 도는 네 갈래 별
    d.arc([56, 172, 284, 236], 20, 330, fill=(111, 155, 255, 235), width=3)
    for x, y, r in ((170, 204, 38), (66, 190, 18), (268, 222, 18)): d.polygon([(x + (r if i % 2 == 0 else r * .26) * np.sin(i * np.pi / 4), y - (r if i % 2 == 0 else r * .26) * np.cos(i * np.pi / 4)) for i in range(8)], fill=(226, 230, 242, 245)); d.ellipse([x - r * .13, y - r * .13, x + r * .13, y + r * .13], fill=(47, 70, 200, 255))


def bolts(d):  # 볼트와 구조대 십자
    for x, y, r in ((70, 206, 24), (232, 206, 24)): d.polygon([(x + r * np.cos(a), y + r * np.sin(a)) for a in np.arange(6) * np.pi / 3], fill=(240, 180, 31, 240)); d.ellipse([x - r * .45, y - r * .45, x + r * .45, y + r * .45], fill=(60, 52, 40, 255))
    d.rectangle([139, 178, 163, 234], fill=(255, 236, 196, 245)); d.rectangle([123, 194, 179, 218], fill=(255, 236, 196, 245))


def clocks(d):  # 시계와 우산살
    d.ellipse([118, 172, 182, 236], outline=(224, 180, 90, 255), width=5)
    for a in np.arange(12) * np.pi / 6: d.line([(150 + 25 * np.sin(a), 204 - 25 * np.cos(a)), (150 + 29 * np.sin(a), 204 - 29 * np.cos(a))], fill=(224, 180, 90, 255), width=3)
    d.line([(150, 204), (150, 184)], fill=(214, 250, 236, 255), width=4); d.line([(150, 204), (164, 211)], fill=(214, 250, 236, 255), width=4)
    for s in (-1, 1): d.line([(150 + s * 44, 204), (150 + s * 120, 204)], fill=(143, 224, 192, 230), width=3); d.polygon([(150 + s * 126, 204), (150 + s * 116, 197), (150 + s * 116, 211)], fill=(143, 224, 192, 230))


def waves(d):  # 소리의 물결. 뒤로 갈수록 작아진다
    for i in range(26): h = 6 + 26 * abs(np.sin(i * 1.13)) * (1 - i / 34); d.rounded_rectangle([50 + i * 10, 206 - h, 55 + i * 10, 206 + h], 2, fill=(95, 224, 255, 245 - i * 6))


def paints(d):  # 튄 물감 셋
    for i, (x, y, r, c) in enumerate(((84, 206, 26, (255, 79, 163)), (160, 200, 30, (47, 155, 255)), (240, 208, 24, (255, 210, 31)))):
        d.polygon([(x + r * (1 + .22 * np.sin(a * 5 + i) + .16 * np.sin(a * 8 + i)) * np.cos(a), y + r * (1 + .22 * np.sin(a * 5 + i) + .16 * np.sin(a * 8 + i)) * np.sin(a)) for a in np.linspace(0, 2 * np.pi, 60)], fill=(*c, 240))
        for k in range(5): a, q = k * 2.4 + i, r * (1.45 + .3 * (k % 2)); d.ellipse([x + q * np.cos(a) - 4, y + q * .7 * np.sin(a) - 4, x + q * np.cos(a) + 4, y + q * .7 * np.sin(a) + 4], fill=(*c, 230))


def rings(d):  # 끊어진 몸을 잇는 금빛 고리와 조각
    for i, x in enumerate((80, 150, 220)): d.ellipse([x - 26, 188, x + 26, 214], outline=(255, 184, 74, 250), width=4); d.polygon([(x + 28 + a, 206 + b + (i % 2) * 8) for a, b in ((0, -10), (12, -14), (17, 0), (6, 9))], fill=(196, 52, 66, 240))


def sunflowers(d):  # 해바라기 셋
    for x, y, r in ((160, 204, 34), (66, 212, 22), (252, 212, 22)):
        for a in np.arange(14) * np.pi / 7: d.polygon([(x + r * k * np.cos(a + o), y + r * k * np.sin(a + o)) for k, o in ((.45, -.2), (1, 0), (.45, .2))], fill=(255, 198, 46, 245))
        d.ellipse([x - r * .48, y - r * .48, x + r * .48, y + r * .48], fill=(106, 62, 28, 255))


def jellies(d):  # 해파리 셋
    for x, y, r in ((160, 196, 28), (70, 202, 18), (246, 202, 18)):
        d.pieslice([x - r, y - r, x + r, y + r], 180, 360, fill=(159, 230, 255, 245))
        for k in range(-2, 3): d.line([(x + k * r * .4 + 3 * np.sin(q * .5 + k), y + q * r / 28) for q in range(0, 36, 3)], fill=(111, 216, 255, 235), width=3)


def shards(d):  # 검은 유리 조각
    for i, x in enumerate(range(50, 290, 40)): y, h = 204 + (i % 2) * 10, 30 - (i % 3) * 6; d.polygon([(x, y - h), (x + 13, y - 4), (x + 4, y + h * .8), (x - 9, y + 2)], fill=(24, 18, 33, 250), outline=(176, 100, 240, 255))


def birds(d):  # 붉은 기계 매와 깃털
    for x, y, k in ((160, 200, 1.5), (62, 214, .8), (258, 214, .8)): d.polygon([(x + a * k, y + b * k) for a, b in ((-34, -16), (-6, -4), (0, -9), (6, -4), (34, -16), (12, 8), (4, 7), (0, 20), (-4, 7), (-12, 8))], fill=(226, 48, 66, 245), outline=(255, 178, 178, 255))


def boards(d):  # 주황 줄을 그은 벽판
    for x in (78, 158, 238): d.rectangle([x - 32, 172, x + 32, 234], fill=(44, 58, 104, 250), outline=(255, 142, 36, 255), width=4); d.polygon([(x - 20, 226), (x + 6, 180), (x + 20, 180), (x - 6, 226)], fill=(214, 222, 236, 235))


def pulses(d):  # 등불과 맥박
    d.line([(20, 206), (96, 206), (112, 178), (132, 236), (150, 190), (162, 206), (300, 206)], fill=(127, 255, 196, 240), width=5)
    for x in (62, 240): d.polygon([(x + 17 * np.sin(a) ** 3, 208 - 1.15 * (13 * np.cos(a) - 5 * np.cos(2 * a) - 2 * np.cos(3 * a) - np.cos(4 * a))) for a in np.linspace(0, 2 * np.pi, 40)], fill=(47, 160, 108, 255), outline=(214, 255, 234, 255))


def taeguk(d):  # 한울 남매의 태극과 매화
    x, y, r = 160, 204, 34; d.ellipse([x - r, y - r, x + r, y + r], fill=(48, 84, 224, 255)); d.pieslice([x - r, y - r, x + r, y + r], 180, 360, fill=(226, 48, 58, 255)); h = r / 2; d.ellipse([x - r, y - h, x, y + h], fill=(226, 48, 58, 255)); d.ellipse([x, y - h, x + r, y + h], fill=(48, 84, 224, 255))
    for X, Y in ((70, 190), (104, 224), (218, 224), (252, 190)):
        for a in np.arange(5) * 2 * np.pi / 5: d.ellipse([X + 8 * np.sin(a) - 7, Y - 8 * np.cos(a) - 7, X + 8 * np.sin(a) + 7, Y - 8 * np.cos(a) + 7], fill=(236, 92, 104, 245))
        d.ellipse([X - 4, Y - 4, X + 4, Y + 4], fill=(255, 214, 120, 255))


# id: (시트, 얼굴 번호, 전신 네모, 얼굴 네모(폭:높이 = 250:280), 배너 네모, 틀림없이 사람인 네모들, 배너 색과 무늬)
WHO = {
    'peony': ('03', 24, (772, 130, 1144, 936), (838, 150, 963, 290), (770, 158, 1100, 430), [(888, 200, 930, 262), (890, 300, 960, 400)], dict(dark=[.09, .05, .065], glow=[.52, .2, .26], band=(116, 78, 140), line=(255, 107, 125), ink=(255, 222, 216), mark=cranes)),
    'tundra': ('03', 25, (1156, 100, 1534, 936), (1250, 110, 1390, 267), (1190, 118, 1530, 440), [(1310, 140, 1360, 205), (1270, 270, 1390, 400)], dict(dark=[.04, .055, .09], glow=[.24, .36, .56], band=(47, 74, 128), line=(159, 220, 255), ink=(222, 238, 252), mark=hexes)),
    'lumen': ('01', 26, (6, 120, 380, 936), (117, 126, 242, 266), (30, 130, 372, 420), [(182, 160, 212, 212), (118, 290, 176, 392), (140, 246, 196, 330), (290, 284, 326, 322), (264, 262, 280, 350), (150, 180, 170, 240)], dict(dark=[.075, .065, .055], glow=[.52, .4, .3], band=(35, 67, 77), line=(255, 211, 106), ink=(255, 240, 220), mark=prisms)),
    'mint': ('02', 27, (4, 160, 378, 958), (205, 217, 367, 399), (20, 185, 378, 500), [(300, 290, 340, 350), (170, 380, 290, 440)], dict(dark=[.03, .07, .065], glow=[.14, .46, .4], band=(38, 90, 84), line=(168, 214, 44), ink=(214, 250, 240), mark=wheels, mid=580)),
    'vega': ('vega', 28, (20, 46, 566, 946), (1107, 50, 1456, 441), (940, 66, 1534, 640), [(1200, 190, 1340, 310), (1260, 400, 1480, 600)], dict(dark=[.04, .045, .075], glow=[.2, .26, .56], band=(38, 52, 130), line=(111, 155, 255), ink=(214, 222, 250), mark=stars)),
    'rivet': ('01', 29, (1152, 224, 1532, 936), (1344, 232, 1505, 413), (1154, 222, 1532, 560), [(1400, 275, 1450, 345), (1260, 390, 1460, 500), (1200, 255, 1330, 300), (1180, 340, 1205, 450), (1225, 325, 1335, 480)], dict(dark=[.08, .065, .04], glow=[.5, .36, .12], band=(98, 72, 24), line=(255, 195, 31), ink=(255, 238, 200), mark=bolts)),
    'morrow': ('03', 30, (390, 110, 762, 936), (540, 124, 660, 258), (430, 118, 740, 420), [(575, 155, 618, 205), (505, 300, 690, 410), (515, 262, 660, 310)], dict(dark=[.045, .065, .055], glow=[.2, .4, .32], band=(36, 66, 52), line=(143, 224, 192), ink=(214, 244, 230), mark=clocks)),
    'echo': ('02', 31, (1158, 130, 1534, 944), (1274, 142, 1402, 285), (1172, 130, 1500, 440), [(1315, 180, 1352, 225), (1270, 300, 1375, 420), (1476, 208, 1484, 235), (1472, 250, 1478, 280), (1464, 290, 1470, 310), (1452, 330, 1470, 345)], dict(dark=[.035, .045, .085], glow=[.16, .28, .58], band=(36, 52, 150), line=(95, 224, 255), ink=(214, 230, 255), mark=waves)),
    'palette': ('01', 32, (386, 90, 764, 936), (490, 104, 618, 247), (392, 96, 762, 430), [(530, 140, 580, 200), (480, 250, 660, 420), (415, 190, 462, 230), (424, 275, 440, 310), (640, 310, 690, 390)], dict(dark=[.075, .05, .07], glow=[.56, .3, .14], band=(120, 56, 110), line=(255, 79, 163), ink=(255, 232, 214), mark=paints)),
    'rift': ('02', 33, (386, 110, 762, 936), (496, 112, 634, 267), (392, 118, 762, 440), [(545, 150, 600, 195), (535, 250, 620, 290), (470, 320, 490, 360), (570, 345, 620, 370), (505, 225, 525, 245), (445, 315, 452, 325), (700, 390, 722, 398), (662, 370, 676, 392), (672, 210, 700, 240)], dict(dark=[.08, .035, .045], glow=[.52, .16, .16], band=(110, 26, 38), line=(255, 184, 74), ink=(255, 220, 206), mark=rings)),
    'solene': ('02', 34, (768, 90, 1150, 936), (906, 138, 1040, 288), (770, 64, 1150, 430), [(955, 170, 995, 215), (980, 290, 1030, 360), (900, 230, 940, 290), (840, 80, 880, 150), (1050, 180, 1080, 240), (930, 260, 960, 300), (860, 330, 890, 350), (1100, 160, 1120, 200), (780, 80, 800, 95)], dict(dark=[.085, .06, .035], glow=[.58, .38, .1], band=(120, 74, 24), line=(255, 194, 58), ink=(255, 238, 200), mark=sunflowers)),
    'nix': ('03', 35, (6, 90, 386, 936), (128, 142, 256, 285), (8, 100, 386, 430), [(170, 190, 215, 235), (120, 300, 240, 350), (90, 225, 125, 240), (318, 282, 332, 300), (290, 178, 360, 200), (296, 205, 340, 212), (160, 380, 230, 410)], dict(dark=[.04, .05, .085], glow=[.16, .36, .52], band=(44, 52, 130), line=(143, 224, 192), ink=(214, 240, 255), mark=jellies)),
    'vanta': ('01', 36, (768, 90, 1150, 936), (886, 124, 1022, 276), (790, 100, 1150, 440), [(955, 160, 1000, 205), (930, 260, 1000, 340), (870, 300, 900, 340), (1090, 260, 1110, 285), (1050, 105, 1070, 118), (1102, 134, 1110, 150), (1074, 163, 1086, 172), (1114, 194, 1122, 204), (1060, 222, 1066, 230), (1050, 320, 1070, 350)], dict(dark=[.05, .04, .075], glow=[.34, .16, .5], band=(62, 34, 96), line=(160, 74, 224), ink=(230, 214, 250), mark=shards)),
    'ciel': ('04', 37, (60, 44, 508, 942), (208, 48, 346, 203), (60, 44, 506, 470), [(245, 90, 300, 150), (225, 170, 320, 330), (150, 200, 200, 330), (420, 118, 436, 130), (395, 182, 412, 210), (366, 285, 385, 310), (250, 66, 290, 84)], dict(dark=[.08, .05, .06], glow=[.5, .26, .3], band=(118, 26, 44), line=(255, 74, 90), ink=(255, 226, 228), mark=birds)),
    'anchor': ('04', 38, (520, 38, 1036, 942), (672, 42, 812, 199), (516, 36, 1034, 520), [(710, 90, 770, 150), (620, 220, 830, 340), (560, 200, 620, 330), (680, 200, 710, 280), (870, 400, 1000, 500), (900, 340, 960, 410)], dict(dark=[.035, .045, .085], glow=[.46, .3, .16], band=(36, 50, 104), line=(255, 142, 36), ink=(255, 232, 208), mark=boards)),
    'haven': ('04', 39, (1056, 44, 1520, 942), (1200, 62, 1348, 228), (1070, 58, 1490, 520), [(1250, 115, 1300, 170), (1240, 210, 1330, 340), (1100, 160, 1145, 200), (1345, 220, 1400, 300), (1108, 212, 1134, 232), (1220, 110, 1240, 160), (1252, 94, 1306, 104)], dict(dark=[.04, .07, .055], glow=[.2, .46, .34], band=(34, 88, 66), line=(127, 255, 196), ink=(220, 250, 234), mark=pulses)),
    'hanul': ('hanul', 40, (110, 30, 1430, 970), (396, 74, 520, 213), (326, 30, 700, 470), [(430, 110, 480, 170), (400, 118, 500, 130), (415, 50, 460, 85), (450, 220, 520, 330)], dict(dark=[.05, .045, .085], glow=[.42, .26, .36], band=(130, 28, 48), line=(96, 128, 255), ink=(255, 232, 226), mark=taeguk)),
}
def pair(im, L, R, size, y0, y1):  # 한울 남매: 비스듬히 갈라 둘을 한 장에. y0, y1은 가르는 줄의 왼쪽과 오른쪽 끝
    w, h = size; a, b = (crop(im, q, (w, round(w * (q[3] - q[1]) / (q[2] - q[0])))) for q in (L, R)); o = Image.new('RGB', size); o.paste(b, (0, h - b.height)); m = Image.new('L', (w * 4, h * 4)); ImageDraw.Draw(m).polygon([(0, 0), (w * 4, 0), (w * 4, y1 * 4), (0, y0 * 4)], fill=255)
    m = m.resize(size, Image.LANCZOS); t = Image.new('RGB', size); t.paste(a, (0, 0)); o.paste(t, (0, 0), m); return o


def twins(im):  # 전신: 위는 한, 아래는 울, 가운데는 둘을 잇는 태극 구슬
    o = pair(im, (150, 34, 690, 628), (886, 19, 1426, 613), (398, 797), 432, 366); d = ImageDraw.Draw(o); d.line([(0, 429), (398, 363)], fill=(58, 92, 226), width=6); d.line([(0, 435), (398, 369)], fill=(216, 48, 60), width=6)
    q = im.crop((731, 301, 794, 364)).resize((104, 104), Image.LANCZOS); m = Image.new('L', (416, 416)); ImageDraw.Draw(m).ellipse([8, 8, 408, 408], fill=255); o.paste(q, (147, 347), m.resize((104, 104), Image.LANCZOS)); return o


for cid in sys.argv[2:] or WHO:
    sheet, n, full, face, wide, hint, look = WHO[cid]; im = Image.open(f'{sys.argv[1]}/{sheet}.png').convert('RGB')
    if cid == 'nix': im = cover(im, (112, 262, 170, 292), (62, 60, 76))
    if cid == 'solene': im = cover(im, (982, 256, 1032, 300), (330, 306, 272), 2.3)
    if cid == 'lumen': im = cover(im, (222, 328, 272, 374), (44, 82, 94))
    if cid == 'hanul':  # 둘이 한 칸: 얼굴도 반씩
        out(twins(im), 'full-' + cid, 90); f = Image.new('RGB', (250, 280)); f.paste(crop(im, (412, 74, 506, 284), (125, 280)), (0, 0)); f.paste(crop(im, (1032, 106, 1126, 316), (125, 280)), (125, 0)); ImageDraw.Draw(f).line([(125, 0), (125, 280)], fill=(255, 244, 232), width=4); p = Image.new('RGB', (300, 480)); p.paste(f.resize((300, 336), Image.LANCZOS), (0, 280)); g = Image.new('RGB', (300, 280), f.getpixel((249, 140))); g.paste(f.crop((225, 0, 250, 280)).resize((50, 280)).filter(ImageFilter.GaussianBlur(8)), (250, 0)); g.paste(f, (22, 0)); g.paste(f.crop((0, 0, 11, 280)).resize((22, 280)).filter(ImageFilter.GaussianBlur(8)), (0, 0)); p.paste(g, (0, 0)); out(p, n, 90)
        q = im.copy(); q.paste(im.getpixel((1150, 100)), (890, 90, 984, 246)); q.paste(im.getpixel((1150, 100)), (890, 246, 925, 480)); q.paste(im.getpixel((1150, 100)), (574, 30, 700, 225))  # 둘 뒤의 붓 자국을 지운다
        a, b = bust(q, wide, hint), bust(q, (900, 100, 1240, 470), [(1050, 160, 1095, 205), (1050, 255, 1130, 300), (1020, 270, 1050, 320), (1160, 300, 1200, 330), (1150, 245, 1200, 285), (1205, 270, 1235, 310), (1090, 340, 1150, 400), (990, 330, 1010, 380)]); h = 430; b = b.resize((round(b.width * h / b.height * .94), round(h * .94)), Image.LANCZOS); a = a.resize((round(a.width * h / a.height), h), Image.LANCZOS)
        c = Image.new('RGBA', (a.width + b.width - 80, h)); c.paste(b, (a.width - 80, h - b.height), b); c.alpha_composite(a); card(cid, c, **look); continue
    out(crop(im, full, (398, 797)), 'full-' + cid, 90); f = crop(im, face, (250, 280)); p = Image.new('RGB', (300, 480)); p.paste(f.resize((300, 336), Image.LANCZOS).crop((0, 0, 300, 336)), (0, 280)); p.paste(crop(im, (face[0] - round((face[2] - face[0]) * .088), face[1], face[2] + round((face[2] - face[0]) * .112), face[3]), (300, 280)), (0, 0)); out(p, n, 90); card(cid, bust(im, wide, hint), **look)
