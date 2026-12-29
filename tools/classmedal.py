"""반 대항전 메달의 돋을새김 넉 장(참가, 승리, 완주, 뒷면)과 이름판 석 줄을 한 그림에(1024x1280). R 높이, G 주황 칠보, B 청록 칠보
pip install pillow numpy scipy;  python3 tools/classmedal.py Pretendard-Black.otf public/art/gun-classmedal.webp"""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import distance_transform_edt, gaussian_filter
S, SS = 512, 3; N = S * SS; C = N / 2; F = lambda h: ImageFont.truetype(sys.argv[1], int(h * N))
yy, xx = np.mgrid[0:N, 0:N]; X = (xx - C) / C; Y = (yy - C) / C; RR = np.hypot(X, Y); AN = np.arctan2(Y, X)

def mask(f): m = Image.new('L', (N, N)); f(ImageDraw.Draw(m), m); return np.asarray(m) > 127
def bevel(m, w): return np.clip(distance_transform_edt(m) / (w * N), 0, 1) ** .6  # 가장자리가 비스듬한 돋을새김
def word(s, h, y, sx=1):
    def f(d, m):
        t = Image.new('L', (N, N)); ImageDraw.Draw(t).text((C, C), s, 255, F(h), anchor='mm'); w = int(N * sx); t = t.resize((w, N)); m.paste(t, (int(C - w / 2), int(y * C)))
    return mask(f)
def arc(s, h, r, top=True, step=1.0):  # 테를 따라 도는 글자
    def f(d, m):
        ft = F(h); ws = [ft.getlength(c) * step for c in s]; tot = sum(ws); a = -tot / 2
        for c, w in zip(s, ws):
            th = (a + w / 2) / (r * C); a += w; g = Image.new('L', (N, N)); ImageDraw.Draw(g).text((C, C - r * C if top else C + r * C), c, 255, ft, anchor='mm')
            m.paste(255, mask=g.rotate(-np.degrees(th) if top else np.degrees(th), center=(C, C), resample=Image.BICUBIC))
    return mask(f)
P = lambda L: [((x + 1) * C, (y + 1) * C) for x, y in L]
def line(L, w): return mask(lambda d, m: (d.line(P(L), 255, int(w * C), joint='curve'), [d.ellipse([a - w * C / 2, b - w * C / 2, a + w * C / 2, b + w * C / 2], 255) for a, b in P([L[0], L[-1]])]))
curve = lambda f, n=60: [f(i / n) for i in range(n + 1)]

def base():
    h = .30 + .035 * (np.sin(AN * 48) > 0) * (RR < .64) * np.clip((RR - .1) * 4, 0, 1)  # 햇살 무늬 바닥
    h = np.where((RR > .66) & (RR < .9), .22, h); put = lambda h, m, w, v: np.where(m, np.maximum(h, h * 0 + .22 + (v - .22) * bevel(m, w)), h)
    h = put(h, (RR > .905), .02, .95); h = put(h, (RR > .635) & (RR < .672), .008, .7)
    bead = (np.abs((AN * 36 / np.pi) % 1 - .5) < .36) & (np.abs(RR - .875) < .016); return put(h, bead, .008, .55), put
def face(kind):
    h, put = base(); o = np.zeros((N, N), bool); t = o.copy(); ring = arc('2026년 문산초 2반s 대항전', .052, .765); h = put(h, ring, .006, .8); low = arc('6-2  VS  5-2', .058, .765, False); h = put(h, low, .006, .8)
    for s in (-1, 1): h = put(h, np.hypot(X - s * .752, Y - .13) < .032, .012, .75)
    if kind == '뒷면':
        big = [word('6-2', .17, -.24), word('5-2', .17, .24)]; v = word('VS', .075, 0); h = put(h, v, .01, .95)
        for i, m in enumerate(big): h = put(h, m, .012, .95); (o if i == 0 else t)[m] = True
        for s in (-1, 1): h = put(h, line([(s * .14, 0), (s * .5, 0)], .018), .006, .7)
        return h, o, t
    if kind == '참가':  # 가운데서 맞물린 두 밧줄
        for k, q in ((1, o), (-1, t)):
            L = curve(lambda u: (k * (-.54 + .74 * u if u < .72 else -.007 + .1 * np.sin((u - .72) * 11)), -.27 + k * .11 * np.sin(u * 8.5)))
            m = line(L, .1); tw = np.abs(np.sin((X * 20 + k * Y * 26))); h = put(h, m, .02, .85); h = np.where(m, h - .16 * (tw < .32), h); q |= m
    if kind == '승리':  # 갈라진 박과 쏟아지는 띠
        for k, q in ((-1, o), (1, t)):
            c = (k * .1, -.36); m = (np.hypot(X - c[0], Y - c[1]) < .19) & (k * (X - c[0]) > -.02 + .035 * np.sign(np.sin(Y * 60))); h = put(h, m, .05, .95); q |= m
            for i in range(2): m = line(curve(lambda u: (k * (.05 + (.12 + .15 * i) * u + .02 * np.sin(u * 14 + i)), -.33 + .25 * u)), .028); h = put(h, m, .008, .8)
        h = put(h, line([(0, -.6), (0, -.53)], .03), .008, .8)
    if kind == '완주':  # 손에서 손으로 건너가는 바통
        d = np.array([.94, -.34]); u = X * d[0] + (Y + .32) * d[1]; v = -X * d[1] + (Y + .32) * d[0]; m = (np.abs(u) < .34) & (np.abs(v) < .062); h = put(h, m, .03, .95); h = np.where(m & (np.abs(np.abs(u) - .27) < .012), .5, h); o |= m & (u < -.02); t |= m & (u > .02)
        for i, (a, l) in enumerate(((-.17, .3), (0, .38), (.17, .24))): h = put(h, line([(-.52 + .1 * abs(a), -.2 + a), (-.52 + l, -.2 + a - l * .36)], .022) & ~m, .007, .62)
    m = word(kind, .25, .22); h = put(h, m, .016, 1.); return h, o, t
out = np.zeros((S * 2 + 256, S * 2, 3), np.uint8)
for i, k in enumerate(('참가', '승리', '완주', '뒷면')):
    h, o, t = face(k); h = gaussian_filter(h, 1.6); a = np.stack([h, gaussian_filter(o * 1., 1.5), gaussian_filter(t * 1., 1.5)], -1); a = a.reshape(S, SS, S, SS, 3).mean((1, 3)); out[i // 2 * S:(i // 2 + 1) * S, i % 2 * S:(i % 2 + 1) * S] = np.clip(a * 255, 0, 255)
for i, k in enumerate(('참가 기념', '승리', '완주')):  # 이름판: 1024x80, 가운데에 한 줄
    W, H = 3072, 240; m = Image.new('L', (W, H)); f = ImageFont.truetype(sys.argv[1], 136); ImageDraw.Draw(m).text((W / 2, H / 2), '2026년 문산초 2반s 대항전  ·  ' + k, 255, f, anchor='mm'); m = np.asarray(m) > 127; e = np.minimum(np.arange(H), np.arange(H)[::-1])[:, None] * np.ones(W); e = np.minimum(e, np.minimum(np.arange(W), np.arange(W)[::-1])[None])
    h = np.where(e < 12, .9, np.where((e > 22) & (e < 30), .6, .3)); h = np.where(m, .3 + .7 * np.clip(distance_transform_edt(m) / 9, 0, 1), h); h = gaussian_filter(h, 1.6).reshape(80, 3, 1024, 3).mean((1, 3)); out[1024 + i * 80:1104 + i * 80, :, 0] = np.clip(h * 255, 0, 255)
Image.fromarray(out).save(sys.argv[2], quality=90, method=6)
