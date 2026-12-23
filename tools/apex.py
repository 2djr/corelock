"""초월 총(문폴, 태양 불사조)을 기준 사진에서 입체 모델로 바꾼다 (게임이 도는 데는 필요 없고, 모델을 고칠 때만 쓴다).

    python3 tools/apex.py <작업 폴더> moon|sun
작업 폴더: 이름4.png(네 배로 키운 사진), masks_이름.npz(두 배 크기의 조각 마스크)
결과: public/art/gun-이름.webp(색), gun-이름-n.webp(법선 + 금속/빛), public/apex.js(모양)

사진은 총을 왼쪽 앞에서 비스듬히 본 것이다. 화소마다 두께 h(가운데에서 바깥으로)를 정하면
사진기의 방향을 거꾸로 따라가 진짜 자리(x, y, z)가 나온다. 그래서 같은 쪽에서 보면 사진과 똑같고, 앞을 보는 면도 제 모양이 된다.
"""
import base64, json, os, sys
import cv2, numpy as np
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WORK, NAME = sys.argv[1], sys.argv[2]
sys.argv = [sys.argv[0], WORK]; sys.path.insert(0, ROOT + '/tools')
from relief import mesh
from apex_parts import GUNS

G = GUNS[NAME]; U0, V0, A, B, C, D, Pu, Pv = G['cam']  # u = U0 + A Z + B Y + Pu h, v = V0 + C Z + D Y + Pv h
K = 2; det = A * D - B * C
def lift(u, v, h): du, dv = u - U0 - Pu * h, v - V0 - Pv * h; return (A * dv - C * du) / det, (D * du - B * dv) / det + G['z0']  # y, z
PPU = G.get('ppu', 220); ang = np.arctan2(-C, A); S = PPU / np.hypot(A, C)  # 원판: 총열이 가로로 눕게 돌리고 길이 1을 PPU 화소로
c, s = np.cos(ang) * S, np.sin(ang) * S; M0 = np.array([[c, -s, 0], [s, c, 0]], np.float64)

big = cv2.imread(f'{WORK}/src/{G["src"]}4.png'); H4, W4 = big.shape[:2]; h2, w2 = H4 // 2, W4 // 2
masks = {k: v for k, v in np.load(f'{WORK}/masks_{G["src"]}.npz').items()}
vv, uu = np.mgrid[:h2, :w2].astype(np.float32); uu, vv = (uu + .5) / K, (vv + .5) / K
def poly(pts): m = np.zeros((h2, w2), np.uint8); cv2.fillPoly(m, [np.round(np.array(pts, np.float32) * K * 16).astype(np.int32)], 255, cv2.LINE_AA, 4); return m > 127
def blur(a, r): return cv2.GaussianBlur(a.astype(np.float32), (0, 0), r * K)
def dist(m): return cv2.distanceTransform(m.astype(np.uint8), cv2.DIST_L2, 5) / K
def limit(T, m, start):  # 왼쪽(앞)에서 오른쪽으로 갈 때 두께는 앞을 보는 평면보다 가파르게 늘지 못한다: 앞면이 저절로 생긴다. 위아래를 보는 가장자리는 그대로 둔다
    H = np.where(m, T, -9).astype(np.float32); prev = np.full(h2, -9, np.float32); st = start if np.ndim(start) else np.full((h2, w2), start, np.float32); g = 1 / K / Pu
    f = blur(m, 2.5); gx, gy = cv2.Sobel(f, cv2.CV_32F, 1, 0), cv2.Sobel(f, cv2.CV_32F, 0, 1); face = np.clip(((gx * A + gy * C) / np.hypot(A, C) / (np.hypot(gx, gy) + 1e-6) - .4) / .25, 0, 1); st = T * (1 - face) + np.minimum(st, T) * face
    for x in range(w2): on = m[:, x]; H[:, x] = np.where(on, np.minimum(T[:, x], np.where(prev > -5, prev + g, st[:, x])), -9); prev = H[:, x]
    w = blur(H > -5, 1.2); return np.where(m, blur(np.where(H > -5, H, 0), 1.2) / np.maximum(w, 1e-3), -9)
def spread(img, ok, soft=1):  # 빈 곳을 가장자리 색으로 채운다
    f, w = img.astype(np.float32) * ok[..., None], ok.astype(np.float32); pyr = [(f, w)]
    while min(pyr[-1][1].shape) > 2: pyr.append((cv2.pyrDown(pyr[-1][0]), cv2.pyrDown(pyr[-1][1])))
    fill = pyr[-1][0] / np.maximum(pyr[-1][1], 1e-4)[..., None]
    for f, w in pyr[-2::-1]: up = cv2.resize(fill, (w.shape[1], w.shape[0]), interpolation=cv2.INTER_LINEAR); k = np.minimum(w * 4, 1)[..., None]; fill = f / np.maximum(w, 1e-4)[..., None] * k + up * (1 - k)
    return fill

# 사진 앞을 지나는 가는 고리를 지운다 (게임에서는 진짜 고리가 돈다)
src = big.copy()
if G.get('wires'):
    w = np.zeros((h2, w2), np.uint8)
    for pts, t in G['wires']: cv2.polylines(w, [np.round(np.array(pts, np.float32) * K * 16).astype(np.int32)], False, 255, round(t * K), cv2.LINE_AA, 4)
    small = cv2.resize(src, (w2, h2), interpolation=cv2.INTER_AREA); fixed = cv2.inpaint(small, (w > 60).astype(np.uint8), 5, cv2.INPAINT_TELEA); a = cv2.resize(blur(w > 60, .6), (W4, H4))[..., None]; a = np.clip(a * 2, 0, 1); src = (src * (1 - a) + cv2.resize(fixed, (W4, H4), interpolation=cv2.INTER_CUBIC) * a).astype(np.uint8)

ys, xs = [0, 0, h2 / K, h2 / K], [0, w2 / K, 0, w2 / K]; cx, cy = [M0[0, 0] * x + M0[0, 1] * y for x, y in zip(xs, ys)], [M0[1, 0] * x + M0[1, 1] * y for x, y in zip(xs, ys)]
M0[0, 2], M0[1, 2] = -min(cx), -min(cy); CW, CH = int(max(cx) - min(cx)) + 1, int(max(cy) - min(cy)) + 1
def warp(img, k, inter=cv2.INTER_AREA):  # k배 사진 → 원판
    M = M0.copy(); M[:, :2] /= k; q = 1 / np.hypot(M[0, 0], M[0, 1])
    if q > 1.3: img = cv2.GaussianBlur(img, (0, 0), q * .32)
    M[:, 2] += (M[:, :2] @ np.array([.5, .5])) - .5; return cv2.warpAffine(img, M, (CW, CH), flags=cv2.INTER_CUBIC if img.ndim == 3 else cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE if img.ndim == 3 else cv2.BORDER_CONSTANT)
plate = np.clip(warp(src, 4), 0, 255).astype(np.uint8); ctx = dict(big=big, raw=np.clip(warp(big, 4), 0, 255).astype(np.uint8), np=np, cv2=cv2, uu=uu, vv=vv, poly=poly, blur=blur, dist=dist, lift=lift, masks=masks, G=G, K=K, warp=warp, plate=plate, M0=M0)
def spots(H, off): return lift(uu, vv, H + off)
parts = []
for p in G['parts'](ctx):
    m = p['m']; H = limit(p['T'].astype(np.float32), m, p.get('start', -9)); m = m & (H >= p.get('min', 0) - 1e-4); m0 = m.copy()
    r = p.get('open', 3); m = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_OPEN, cv2.getStructuringElement(2, (r, r))) > 0; m = blur(m, .5 if r < 5 else 1.0) > .5; n, lb, st, _ = cv2.connectedComponentsWithStats(m.astype(np.uint8)); m = np.isin(lb, [i for i in range(1, n) if st[i, 4] > 300])
    lab = cv2.distanceTransformWithLabels((~m0).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)[1]; inv = np.zeros(lab.max() + 1, np.float32); inv[lab[m0]] = H[m0]; H = np.where(m0, H, inv[lab])  # 바깥도 가장 가까운 두께로
    p.update(m=m, H=H); parts.append(p)

def bake(p):
    m, off = p['m'], p.get('off', 0); y, x = np.nonzero(cv2.dilate(warp(p.get('tex', m).astype(np.float32), K), np.ones((7, 7))) > .02); x0, x1, y0, y1 = max(0, x.min() - 2), min(CW, x.max() + 3), max(0, y.min() - 2), min(CH, y.max() + 3); box = (slice(y0, y1), slice(x0, x1))
    hide = p.get('hide', np.zeros_like(m)); good = p.get('tex', m) & ~hide; ok = warp(cv2.erode(good.astype(np.uint8), np.ones((5, 5), np.uint8)).astype(np.float32), K)[box] > .9; img = p.get('img', plate)[box].copy()
    if p.get('mirror'):  # 가려진 자리는 총열을 따라 양옆 무늬를 뒤집어 채운다
        want = warp(p.get('tex', m).astype(np.float32), K)[box] > .5; out = img.astype(np.float32); done = ok.copy(); W = img.shape[1]
        for r in range(img.shape[0]):
            run = np.nonzero(want[r] & ~ok[r])[0]
            if not len(run): continue
            for seg in np.split(run, np.nonzero(np.diff(run) > 1)[0] + 1):
                a, b = seg[0], seg[-1]; i = np.arange(a, b + 1); L, R = 2 * a - i - 1, 2 * b - i + 1
                def pick(j):
                    j = np.clip(j, 0, W - 1); v = ok[r, j]; return v, img[r, j].astype(np.float32)
                vl, cl = pick(L); vr, cr = pick(R); w = np.clip(((i - a) / max(b - a, 1) - .5) * 4 + .5, 0, 1); wl, wr = vl * (1 - w) + 1e-3 * vl, vr * w + 1e-3 * vr; t = wl + wr; k = t > 0
                out[r, i[k]] = (cl[k] * wl[k, None] + cr[k] * wr[k, None]) / t[k, None]; done[r, i[k]] = 1
        fill = spread(out, done); sm = cv2.GaussianBlur(np.where(done[..., None], out, fill), (0, 0), 1.0); img = np.where(ok[..., None], img, np.where(done[..., None], sm, fill)); a = cv2.GaussianBlur(ok.astype(np.float32), (0, 0), 1.2)[..., None]; img = img * a + sm * (1 - a); ok = done
    img = spread(img, ok) * (1 - ok[..., None]) + img * ok[..., None]
    if 'paint' in p: img = p['paint'](img, box)
    # 법선: 두께에서 나온 진짜 모양 + 그림에서 읽은 잔 요철
    hc = cv2.GaussianBlur(warp(p['H'].astype(np.float32), K)[box], (0, 0), p.get('soft', 2.0)); hsv = cv2.cvtColor(np.clip(img, 0, 255).astype(np.uint8), cv2.COLOR_BGR2HSV).astype(np.float32); hu, sa, va = hsv[..., 0] * 2, hsv[..., 1] / 255, hsv[..., 2] / 255; ss = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1)
    gold = G['gold'](hu, sa, va, ss); gold = np.clip(cv2.GaussianBlur(gold, (0, 0), 1.0), 0, 1); lum = va; fine = cv2.GaussianBlur(lum, (0, 0), .7) - cv2.GaussianBlur(lum, (0, 0), 4); stone = ss(.45, .7, va) * (1 - gold)
    hc = hc + .012 * cv2.GaussianBlur(gold, (0, 0), 1.6) + fine * .03 * (1 - .85 * np.maximum(stone, ss(.3, .5, sa) * (1 - gold) * ss(190, 200, hu)))
    # 원판 위의 자리 → (y, z). 원판은 사진을 돌리고 키운 것이므로 거꾸로 돌려 사진 좌표를 얻는다
    Mi = np.linalg.inv(np.vstack([M0, [0, 0, 1]])); X, Y = np.meshgrid(np.arange(x0, x1) + .5, np.arange(y0, y1) + .5); u, v = Mi[0, 0] * X + Mi[0, 1] * Y + Mi[0, 2], Mi[1, 0] * X + Mi[1, 1] * Y + Mi[1, 2]
    yy, zz = lift(u, v, hc + off); P = np.dstack([hc, yy, zz]).astype(np.float32); dx, dy = cv2.Sobel(P, cv2.CV_32F, 1, 0) / 8, cv2.Sobel(P, cv2.CV_32F, 0, 1) / 8; n = np.cross(dx, dy); n *= np.sign(n[..., :1]) + (n[..., :1] == 0); n /= np.linalg.norm(n, axis=2, keepdims=True) + 1e-9; n = cv2.GaussianBlur(n, (0, 0), .6)
    lamp = p['lamp'](img, box) if 'lamp' in p else np.zeros_like(va); mt = np.clip(.5 + gold * .5 * (1 - lamp) - lamp * .5, 0, 1)
    return dict(img=np.clip(img, 0, 255).astype(np.uint8), n=n, mt=mt, x0=x0, y0=y0)
def pack(ps, W):  # 키 큰 것부터 선반에 쌓는다
    x = y = row = 0; g = 4
    for p in sorted(ps, key=lambda p: -p['b']['img'].shape[0]):
        h, w = p['b']['img'].shape[:2]
        if x + w > W: x, y, row = 0, y + row + g, 0
        p['at'] = (x, y); x += w + g; row = max(row, h)
    return y + row
for p in parts: p['b'] = bake(p); print(p['n'], p['b']['img'].shape[:2])
W = 2048; big_ = max(parts, key=lambda p: p['b']['img'].shape[1]); rest = [p for p in parts if p is not big_]; big_['at'] = (0, 0); by = big_['b']['img'].shape[0] + 4
# 큰 조각(몸통) 아래에 나머지를 쌓는다. 키가 비슷한 것끼리
AH = by + pack(rest, W)
for p in rest: p['at'] = (p['at'][0], p['at'][1] + by)
AH = int(np.ceil(AH / 4) * 4); print('atlas', W, AH, 'body', big_['b']['img'].shape)
col, nor = np.zeros((AH, W, 3), np.float32), np.zeros((AH, W, 3), np.float32); have = np.zeros((AH, W), bool); nor[...] = (.5, .5, .5)
for p in parts:
    (x, y), b = p['at'], p['b']; h, w = b['img'].shape[:2]; col[y:y + h, x:x + w] = b['img']; have[y:y + h, x:x + w] = 1; nor[y:y + h, x:x + w] = np.dstack([b['mt'], b['n'][..., 1] * .5 + .5, b['n'][..., 2] * .5 + .5]) if 0 else np.dstack([b['mt'], b['n'][..., 2] * .5 + .5, b['n'][..., 1] * .5 + .5])
col = np.where(have[..., None], col, spread(col, have)); art = f'{ROOT}/public/art'
cv2.imwrite(f'{art}/gun-{NAME}.webp', np.clip(col, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 88]); q = cv2.resize(nor, (W // 2, AH // 2), interpolation=cv2.INTER_AREA); cv2.imwrite(f'{art}/gun-{NAME}-n.webp', np.clip(q * 255 + .5, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 90])
def enc(a, t): return base64.b64encode(a.astype(t).tobytes()).decode()
out = dict(w=W, h=AH, hi=[], lo=[]); tot = [0, 0]
for lod, dst in enumerate((out['hi'], out['lo'])):
    for p in parts:
        bud = p['bud'][lod] if isinstance(p['bud'], (list, tuple)) else p['bud']
        if not bud: continue
        Hp = p['H'] * 150 * K; V, F, h = mesh(p['m'], Hp.astype(np.float32), Hp.astype(np.float32), bud, (.8, 2.6)[lod] if not p.get('eps') else p['eps'] * (1, 2.5)[lod]); h = h / 150 / K; u, v = (V[:, 0] + .5) / K, (V[:, 1] + .5) / K; off = p.get('off', 0); y, z = lift(u, v, h + off)
        X, Y = M0[0, 0] * u + M0[0, 1] * v + M0[0, 2], M0[1, 0] * u + M0[1, 1] * v + M0[1, 2]; X, Y = (X - p['b']['x0'] + p['at'][0]) / W, (Y - p['b']['y0'] + p['at'][1]) / AH
        dst.append(dict(n=p['n'], v=enc(np.c_[(h + off) * 3000, y * 3000, z * 3000, X * 32767, Y * 32767].round(), '<i2'), f=enc(F, '<u2'), **({'o': off} if off else {}), **({'g': p['bulge']} if 'bulge' in p else {}), **({'q': p['fold']} if 'fold' in p else {}), **({'r': [round(float(a), 3) for a in lift(*p['root'], 0)]} if 'root' in p else {}))); tot[lod] += len(F) * 2
print('삼각형(양쪽)', tot)
b = big_['b']; ox, oy = big_['at'][0] - b['x0'], big_['at'][1] - b['y0']
out.update(apex=1, **{NAME: 1}, cam=[U0, V0, A, B, C, D, Pu, Pv, G['z0']], m=[round(float(v), 7) for v in (M0[0, 0] / W, M0[0, 1] / W, (M0[0, 2] + ox) / W, M0[1, 0] / AH, M0[1, 1] / AH, (M0[1, 2] + oy) / AH)], **({'maps': {p['n']: [round(float(v), 7) for v in (M0[0, 0] / W, M0[0, 1] / W, (M0[0, 2] + p['at'][0] - p['b']['x0']) / W, M0[1, 0] / AH, M0[1, 1] / AH, (M0[1, 2] + p['at'][1] - p['b']['y0']) / AH)] for p in parts if 'map' in p}} if any('map' in p for p in parts) else {}))  # 사진 좌표 → 그림 좌표 (몸통에 비친 자리)
js = f'{ROOT}/public/apex.js'; db = dict(l.split('=', 1) for l in open(js).read().splitlines() if '=' in l) if os.path.exists(js) else {}; db['RELIEF.' + NAME] = json.dumps(out, separators=(',', ':')) + ';'; open(js, 'w').write('\n'.join(k + '=' + v for k, v in db.items()) + '\n'); print({k: len(v) for k, v in db.items()})
if os.environ.get('SHOW'):
    cv2.imwrite(f'{WORK}/atlas_{NAME}.jpg', np.clip(col, 0, 255).astype(np.uint8)); cv2.imwrite(f'{WORK}/atlasn_{NAME}.jpg', np.clip(q * 255, 0, 255).astype(np.uint8))
    hh = np.zeros((h2, w2), np.float32)
    for p in parts: hh = np.where(p['m'], p['H'] + p.get('off', 0), hh)
    cv2.imwrite(f'{WORK}/height_{NAME}.jpg', cv2.applyColorMap((np.clip(hh / .8, 0, 1) * 255).astype(np.uint8), cv2.COLORMAP_TURBO)[::2, ::2])
