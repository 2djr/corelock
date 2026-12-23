"""public/art의 캐릭터 그림에서 전신만 한 명씩 떼어 public/art/full-<이름>.webp(가로:세로 1:2)로 만든다.
이웃 캐릭터, 얼굴 그림의 끝, 칸 구분선은 빼고 몸과 소품은 통째로 담는다.
필요한 것: numpy pillow scipy.  python3 tools/figures.py"""
import os
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ART = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'art')
SHEETS = {  # 그림 번호: 캐릭터 이름, 칸 구분선의 x
    1: ('bolt spark iron blink', (380, 758, 1153)), 2: ('sona arc veil scout', (384, 767, 1151)),
    3: ('haze mist frost grav', (384, 767, 1152)), 4: ('gard warden hawk lumi', (385, 767, 1150)),
    5: ('ember fuse howser mirror', (382, 728, 1134))}
PANELS = {  # 칸마다 그림이 따로 있는 두 장: 칸의 좌우 끝
    9: ('pleat tally nacre spindle kiln', [(12, 342), (363, 700), (721, 1052), (1074, 1410), (1431, 1762)]),
    10: ('ratchet chime ink keel moth', [(9, 346), (366, 701), (720, 1052), (1073, 1407), (1427, 1765)])}
FACE_END = 197  # 얼굴 그림과 이름은 이 높이 위에서 끝난다


def load(n):
    return np.asarray(Image.open(f'{ART}/{n}.webp').convert('RGB')).astype(np.float32)


def save(name, a):
    Image.fromarray(np.clip(a + .5, 0, 255).astype(np.uint8)).save(f'{ART}/full-{name}.webp', quality=88, method=6)


def smooth(a, ok, s):  # ok인 칸만 써서 흐리게 하고 빈 곳을 채운다
    w = ndi.gaussian_filter(ok.astype(np.float32), s) + 1e-6
    return np.dstack([ndi.gaussian_filter(a[..., c] * ok, s) / w for c in range(3)])


def sheet(n, names, lines):
    a = load(n); H, W = a.shape[:2]
    med = np.median(a[a.min(2) > 205], 0)  # 종이색
    if n == 5: a[:131, 915:1120] = med  # 하우저의 이름이 조명탄 연기와 닿아 있다
    for x in lines:  # 구분선: 한쪽이라도 종이인 줄은 종이 쪽 색으로 메운다
        l, r = a[:, x - 4].copy(), a[:, x + 5].copy()
        pl, pr = np.abs(l - med).max(1) < 30, np.abs(r - med).max(1) < 30
        for d in range(-2, 4):
            v = np.where((pl & pr)[:, None], l + (r - l) * (d + 4) / 9, np.where(pl[:, None], l, r))
            hit = (pl | pr) & (np.abs(a[:, x + d] - med).max(1) < 90)
            a[hit, x + d] = v[hit]
    a[:, :7] = a[:, -7:] = med; a[-8:] = med  # 바깥 테두리
    ok = np.abs(a - med).max(2) < 26
    paper = smooth(a, ndi.binary_erosion(ok, iterations=2), 40)
    diff = ndi.gaussian_filter(np.abs(a - paper).max(2), .8)
    fg = diff > 15
    fg = ndi.binary_opening(fg, np.ones((3, 3))) | (diff > 45)  # 종이 결은 빼고 가는 활줄과 전기는 남긴다
    up, k = ndi.label(fg[:192], np.ones((3, 3)))  # 얼굴 그림은 위쪽(126 위)에서 내려오고, 몸과 연기는 그 아래에서 시작한다
    face = np.isin(up, np.unique(up[:126])) & (up > 0); fg[:192][face] = False
    lab, k = ndi.label(fg, np.ones((3, 3)))
    box = ndi.find_objects(lab); area = ndi.sum(fg, lab, range(1, k + 1))
    body = [i for i in range(k) if box[i][0].stop > FACE_END]
    main = sorted(sorted(body, key=lambda i: -area[i])[:4], key=lambda i: box[i][1].start + box[i][1].stop)
    owner = np.full(k + 1, -1)
    for i in body:
        if i in main: owner[i + 1] = main.index(i); continue
        h, w = box[i][0].stop - box[i][0].start, box[i][1].stop - box[i][1].start
        if area[i] < 25 or w > 600 or h > 700 or min(h, w) < 6 and max(h, w) > 60: continue
        cx = (box[i][1].start + box[i][1].stop) / 2
        owner[i + 1] = min(range(4), key=lambda m: max(box[main[m]][1].start - cx, cx - box[main[m]][1].stop, 0) * 1e4 + abs(cx - (box[main[m]][1].start + box[main[m]][1].stop) / 2))
    own = owner[lab]; own[lab == 0] = -2; own[:192][face] = -1
    grain = (a - paper)[ndi.binary_erosion(ok, iterations=3)]; rng = np.random.default_rng(n)
    for m, name in enumerate(names.split()):
        mine = (own == m) & fg
        d = ndi.distance_transform_edt(~mine)
        other = ndi.distance_transform_edt(~((own != m) & (own != -2)))
        al = np.clip((16 - d) / 10, 0, 1) * np.clip((other - 2) / 4, 0, 1); al[mine] = 1
        ys, xs = np.where(mine); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        cw = int(max((x1 - x0) / .93, (y1 - y0) / .95 / 2)); ch = cw * 2
        ox = (x0 + x1) // 2 - cw // 2; oy = y1 + int(ch * .025) - ch
        Y = np.clip(np.arange(oy, oy + ch), 0, H - 1); X = np.clip(np.arange(ox, ox + cw), 0, W - 1)
        inside = ((np.arange(oy, oy + ch) >= 0) & (np.arange(oy, oy + ch) < H))[:, None] & ((np.arange(ox, ox + cw) >= 0) & (np.arange(ox, ox + cw) < W))[None]
        base = paper[np.ix_(Y, X)] + ndi.gaussian_filter(rng.normal(0, 1, (ch, cw)), .7)[..., None] * grain.std() * 1.2
        A = (al[np.ix_(Y, X)] * inside)[..., None]
        save(name, base * (1 - A) + a[np.ix_(Y, X)] * A)
        print(name, 'x', x0, x1, 'y', y0, y1, 'canvas', cw, ch)


INK = np.array([38, 22, 20], np.float32)


def finish(name, out, e):  # 원본이 칸 끝에서 잘린 두 곳을 이어 그린다. e: 잘린 세로줄
    H, W = out.shape[:2]; yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); d = xx - e
    if name == 'keel':  # 팔꿈치
        yc, r, depth = 222, 29, 13
        src = out[:, np.clip(2 * e - np.arange(W), 0, W - 1)] * (1 - .16 * np.clip(d / depth, 0, 1))[..., None]
        inner = (1 - np.sqrt((np.maximum(d, 0) / depth) ** 2 + (np.abs(yy - yc) / r) ** 2.4)) * depth
    else:  # 렌치 손잡이
        k = .66; yc, r = 191, 15; at = yy - d * k
        src = np.dstack([ndi.map_coordinates(out[:, e - 1, c], [at], order=1, mode='nearest') for c in range(3)])
        inner = np.minimum(r - np.abs(at - yc), 11 - (d + (at - yc) * k * .8) / 1.2)
    fill, line = np.clip(inner + .5, 0, 1)[..., None], np.clip(2.1 - inner, 0, 1)[..., None]
    if name != 'keel': line = np.clip(2.6 - (11 - (d + (at - yc) * k * .8) / 1.2), 0, 1)[..., None]
    v = out * (1 - fill) + (src * (1 - line) + INK * line) * fill
    out[d > 0] = v[d > 0]


def panel(n, names, spans):
    a = load(n)
    for name, (L, R) in zip(names.split(), spans):
        top, bot = (14, 802) if n == 9 else (9, 806)
        p = a[top:bot, L:R + 1].copy(); h, w = p.shape[:2]; cw = h // 2
        lum = p.min(2); solid = (p.max(2) - lum > 75) | (lum < 165)  # 줄무늬 종이가 아닌 것
        solid = ndi.binary_dilation(solid, iterations=3)
        pad = cw - w; left = pad // 2; out = np.zeros((h, cw, 3), np.float32); out[:, left:left + w] = p
        def column(c):  # 가장자리 안쪽 세로줄에서 캐릭터를 빼고 이은 것
            q = p[:, c].copy(); s = solid[:, c]; i = np.arange(h)
            for k in range(3): q[s, k] = np.interp(i[s], i[~s], q[~s, k])
            return ndi.gaussian_filter1d(q, .6, axis=0)
        for c, d in ((5, -1), (w - 6, 1)):  # 비스듬한 줄무늬를 기울기 그대로 바깥으로 잇는다
            e0, e1 = column(c), column(c - d * 14)
            best = min(range(-6, 30), key=lambda t: np.abs(e0[40:-40] - np.roll(e1, -t * (1 if d > 0 else -1), 0)[40:-40]).mean())
            slope = best / 14
            for x in range(cw):
                px = x - left
                if (px - c) * d <= 0: continue
                src = np.clip(np.arange(h) + (px - c) * slope, 0, h - 1); i0 = src.astype(int)
                v = e0[i0]
                if 0 <= px < w: keep = solid[:, px]; out[~keep, x] = v[~keep]
                else: out[:, x] = v
        if name in ('keel', 'ratchet'): finish(name, out, left + w - 3)
        save(name, out)


if __name__ == '__main__':
    for n, (names, lines) in SHEETS.items(): sheet(n, names, lines)
    for n, (names, spans) in PANELS.items(): panel(n, names, spans)
