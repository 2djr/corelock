"""초월 총(문폴, 태양 불사조)을 옆모습 그림에서 입체 조각으로 바꾼다 (게임이 도는 데는 필요 없고, 모델을 고칠 때만 쓴다).

    pip install opencv-python-headless numpy scipy triangle
    python3 tools/side.py <작업 폴더> moon|sun      작업 폴더: 이름.png(옆모습), 이름4.png(네 배로 키운 것), 이름_masks.npz(두 배 크기의 조각 마스크)
결과: public/art/gun-이름.webp(색), gun-이름-n.webp(법선 + 재질), public/apex.js의 RELIEF.이름(모양)

옆에서 곧게 본 그림이라 화소마다 두께 h(가운데에서 바깥으로)만 정하면 자리(x = ±h, y, z)가 바로 나온다. 조각 정의는 side_moon.py, side_sun.py.
"""
import base64, importlib, json, os, sys
import cv2, numpy as np, triangle
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, ROOT + '/tools')
K = 2  # 두께를 다루는 격자는 그림의 두 배

class Kit:
    def __init__(s, work, name):
        s.work, s.name = work, name; s.im = cv2.imread(f'{work}/{name}.png'); s.h, s.w = s.im.shape[:2]; s.H, s.W = s.h * K, s.w * K
        f = f'{work}/{name}4.png'; s.big = cv2.imread(f) if os.path.exists(f) else cv2.resize(s.im, None, fx=4, fy=4, interpolation=cv2.INTER_CUBIC)
        s.masks = {k: v for k, v in np.load(f'{work}/{name}_masks.npz').items()}; s.vv, s.uu = np.mgrid[:s.H, :s.W].astype(np.float32); s.uu, s.vv = (s.uu + .5) / K, (s.vv + .5) / K
    def poly(s, p): m = np.zeros((s.H, s.W), np.uint8); cv2.fillPoly(m, [np.round(np.array(p, np.float32) * K * 16).astype(np.int32)], 255, cv2.LINE_AA, 4); return m > 127
    def blur(s, a, r): return cv2.GaussianBlur(a.astype(np.float32), (0, 0), r * K)
    def dist(s, m): return cv2.distanceTransform(m.astype(np.uint8), cv2.DIST_L2, cv2.DIST_MASK_PRECISE) / K
    def smooth(s, m, H, band=7):  # 윤곽의 계단을 없앤다: 가장자리 가까이는 매끈한 거리에서 두께를 다시 만든다
        d = s.dist(m); sd = s.blur(d - s.dist(~m), 1.9); f = m.astype(np.float32); C = s.blur(np.where(m, H * H / np.maximum(d, .5), 0), 6) / np.maximum(s.blur(f, 6), 1e-3); h = np.sqrt(np.maximum(sd, 0) * np.maximum(C, 0)); k = ss(band, band * 2, d); return sd > 0, np.where(sd > 0, h * (1 - k) + H * k, 0)
    def near(s, P, W=None):  # 꺾은선까지의 거리와, 선을 따라간 만큼(0~1)
        m = np.ones((s.H, s.W), np.uint8); q = np.round(np.array(P) * K).astype(int); L = np.zeros(len(q)); L[1:] = np.cumsum(np.hypot(*np.diff(np.array(P), axis=0).T)); t = np.zeros((s.H, s.W), np.float32)
        for i in range(len(q) - 1):
            n = max(2, int(np.hypot(*(q[i + 1] - q[i])) * 2)); a = np.linspace(0, 1, n); x, y = np.round(q[i, 0] + (q[i + 1, 0] - q[i, 0]) * a).astype(int), np.round(q[i, 1] + (q[i + 1, 1] - q[i, 1]) * a).astype(int); k = (x >= 0) & (y >= 0) & (x < s.W) & (y < s.H); m[y[k], x[k]] = 0; t[y[k], x[k]] = ((L[i] + (L[i + 1] - L[i]) * a) / L[-1])[k]
        d, lab = cv2.distanceTransformWithLabels(m, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); d = cv2.distanceTransform(m, cv2.DIST_L2, cv2.DIST_MASK_PRECISE); inv = np.zeros(lab.max() + 1, np.float32); z = m == 0; inv[lab[z]] = t[z]; return d / K, inv[lab]

def spline(P, n=16, closed=False):
    P = np.array(P, float); N = len(P); out = []
    for i in range(N if closed else N - 1):
        a, b, c, d = [P[(i + j) % N] if closed else P[min(max(i + j, 0), N - 1)] for j in (-1, 0, 1, 2)]
        for t in np.arange(n) / n: out.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(out if closed else out + [P[-1]])
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

def clean(m, big=1500, hole=1500, r=1.4):
    n, l, st, _ = cv2.connectedComponentsWithStats(m.astype(np.uint8)); m = np.isin(l, [i for i in range(1, n) if st[i, 4] > big]); n, l, st, _ = cv2.connectedComponentsWithStats((~m).astype(np.uint8), connectivity=4); m |= np.isin(l, [i for i in range(1, n) if st[i, 4] < hole]); return cv2.GaussianBlur(m.astype(np.float32), (0, 0), r) > .5

def rim(mask, eps, step):  # 윤곽: 각진 곳은 살리고 곧은 곳은 성기게
    pts, seg, holes = [], [], []; cs, hi = cv2.findContours(mask.astype(np.uint8), cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    for c, h in zip(cs, hi[0] if hi is not None else []):
        if cv2.contourArea(c) < 60: continue
        c = cv2.approxPolyDP(c, eps, True)[:, 0].astype(np.float64)
        if len(c) < 3: continue
        out = []
        for a, b in zip(c, np.roll(c, -1, 0)): k = max(1, int(np.hypot(*(b - a)) // step)); out += [a + (b - a) * i / k for i in range(k)]
        s = len(pts); pts += out; seg += [[s + i, s + (i + 1) % len(out)] for i in range(len(out))]
        if h[3] >= 0: q = np.zeros(mask.shape, np.uint8); cv2.fillPoly(q, [c.astype(np.int32)], 1); dt = cv2.distanceTransform(q, cv2.DIST_L2, 3); holes.append(np.unravel_index(dt.argmax(), dt.shape)[::-1])
    return np.array(pts), np.array(seg), holes

def mesh(mask, H, eps, step, rings, gap, whole=None, keep_h=False):  # 윤곽에서 같은 거리마다 고리로 점을 놓는다: 가장자리의 둥근 비탈이 매끈하게 이어진다. H는 화소 단위(두 배 격자), rings [(거리, 점 사이)]
    P, S, holes = rim(mask, eps, step); m8 = mask.astype(np.uint8); deep = cv2.distanceTransform(m8, cv2.DIST_L2, cv2.DIST_MASK_PRECISE); full = m8 if whole is None else whole.astype(np.uint8); far = cv2.GaussianBlur(cv2.distanceTransform(full, cv2.DIST_L2, cv2.DIST_MASK_PRECISE), (0, 0), 1.5); cand = []
    thin = cv2.GaussianBlur(deep, (0, 0), 1.6); ys, xs = np.nonzero((cv2.Laplacian(thin, cv2.CV_32F, ksize=3) < -.55) & (deep > 3) & (deep < 36)); o = np.argsort(xs + ys * 1e-3) if len(xs) and np.ptp(xs) > np.ptp(ys) else np.argsort(ys + xs * 1e-3); spine = [(xs[i], ys[i], max(rings[0][1] * .8, min(rings[1][1], deep[ys[i], xs[i]] * 1.3))) for i in o]  # 가느다란 곳은 가운데 줄에 고르게 점을 놓아 등이 울퉁불퉁하지 않게
    for a, sp in rings:
        for c in cv2.findContours(((far > a) & (deep > 0)).astype(np.uint8), cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)[0]:
            c = c[:, 0]; k = (np.abs(far[c[:, 1], c[:, 0]] - a) < 2.5) & (deep[c[:, 1], c[:, 0]] > min(a * .7, sp * .4)); cand += [(x, y, sp) for x, y in c[k][::max(1, int(sp // 3))]]
    ys, xs = np.mgrid[gap // 2:H.shape[0]:gap, gap // 2:H.shape[1]:gap]; cand += [(x + (y // gap % 2) * gap // 2, y, gap * .8) for x, y in zip(xs.ravel(), ys.ravel()) if x + gap // 2 < H.shape[1] and deep[y, min(H.shape[1] - 1, x + (y // gap % 2) * gap // 2)] > gap * .3]
    cand = [(x, y, -sp) for x, y, sp in spine] + cand; keep = [tuple(p) for p in P]; cell = {}; rows = {}; q = 24
    for x, y in keep: cell.setdefault((int(x // q), int(y // q)), []).append((x, y))
    for x, y, sp in cand:
        ridge = sp < 0; sp = abs(sp)
        r = int(sp // q) + 1; cx, cy = int(x // q), int(y // q); d0 = deep[y, x]; lim = (min(sp, max(2.2, d0 * .8 + 1)) if d0 < 9 or ridge else sp) ** 2
        if any((x - a) ** 2 + (y - b) ** 2 < lim for i in range(-r, r + 1) for j in range(-r, r + 1) for a, b in cell.get((cx + i, cy + j), ())): continue
        if ridge and any((x - a) ** 2 + (y - b) ** 2 < sp * sp for a, b in rows.get((int(x // 40), int(y // 40)), [])): continue
        if ridge: [rows.setdefault((int(x // 40) + i, int(y // 40) + j), []).append((x, y)) for i in (-1, 0, 1) for j in (-1, 0, 1)]
        cell.setdefault((cx, cy), []).append((x, y)); keep.append((float(x), float(y)))
    V = np.array(keep); T = triangle.triangulate(dict(vertices=V, segments=S, **({'holes': np.array(holes, float)} if holes else {})), 'p'); V, F = T['vertices'], T['triangles']; x, y = V[:, 0].astype(np.float32), V[:, 1].astype(np.float32); h = cv2.remap(H, x[None], y[None], cv2.INTER_LINEAR)[0]
    d = cv2.remap(cv2.distanceTransform((mask if whole is None else whole).astype(np.uint8), cv2.DIST_L2, 5), x[None], y[None], cv2.INTER_LINEAR)[0]; n = len(P); h[:n] = np.where((d[:n] < 3.2) & (not keep_h), 0, h[:n]); return V, F, h  # 진짜 윤곽은 두께 0, 이음매에서 자른 자리는 제 두께

def spread(img, ok, n=9):  # 빈 자리를 둘레 색으로 채운다
    a, w = img.astype(np.float32) * ok[..., None], ok.astype(np.float32); out, done = a.copy(), ok.copy(); L = [(a, w)]
    for _ in range(n):
        if min(L[-1][1].shape) < 4: break
        L.append((cv2.pyrDown(L[-1][0]), cv2.pyrDown(L[-1][1])))
    c = L[-1][0] / np.maximum(L[-1][1], 1e-4)[..., None]
    for a, w in L[-2::-1]: c = cv2.resize(c, a.shape[1::-1], interpolation=cv2.INTER_LINEAR); k = np.clip(w * 4, 0, 1)[..., None]; c = c * (1 - k) + a / np.maximum(w, 1e-4)[..., None] * k
    return np.where(done[..., None], img, c)
def pack(ps, W, g=6):  # 낮은 자리부터 채운다(스카이라인)
    sky = [(0, 0, W)]; H = 0
    for p in sorted(ps, key=lambda p: -p['b'][0].shape[0] - p['b'][0].shape[1] * .35):
        h, w = p['b'][0].shape[0] + g, min(W, p['b'][0].shape[1] + g); best = None
        for x0, _, _ in sky:
            if x0 + w > W + g: continue
            y = max(yy for xx, yy, ww in sky if xx < x0 + w and xx + ww > x0)
            if best is None or (y + h, x0) < best: best = (y + h, x0)
        y, x = best[0] - h, best[1]; p['at'] = (x, y); H = max(H, y + h); new = []
        for xx, yy, ww in sky:
            if xx + ww <= x or xx >= x + w: new.append((xx, yy, ww)); continue
            if xx < x: new.append((xx, yy, x - xx))
            if xx + ww > x + w: new.append((x + w, yy, xx + ww - x - w))
        sky = sorted(new + [(x, y + h, w)])
    return H
EDGE = {}
def build(kit, G):  # G: parts [{n, m 마스크, H 두께(단위), bud?, off, g, root}], cam [u0, v0, ppu], tex(kit, part, box) → 색과 재질
    U0, V0, ppu = G['cam']; W, ts, parts = G.get('W', 2048), G['ts'], G['parts']
    for p in parts:
        t = p.get('tex', p['m']); y, x = np.nonzero(t); q = p.get('pad', 5); x0, x1, y0, y1 = x.min() / K - q, x.max() / K + q, y.min() / K - q, y.max() / K + q; k = ts * p.get('ts', 1); n = (int((x1 - x0) * k), int((y1 - y0) * k)); A = np.array([[1 / k, 0, x0 + .5 / k], [0, 1 / k, y0 + .5 / k]], np.float32)
        def get(a, f, A=A, n=n): B = A.copy() * f; B[:, 2] -= .5; return cv2.warpAffine(a, B, n, flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)
        src = kit.big if 4 / k < 1.4 else cv2.GaussianBlur(kit.big, (0, 0), 4 / k * .36); p['get'] = lambda a, get=get: get(a.astype(np.float32), K); p['k'] = k; p['box'] = (x0, y0); col, mt, bump = G['tex'](kit, p, get(src, 4).astype(np.float32), p['get']); ok = p['get'](t) > .9; ok2 = cv2.dilate(ok.astype(np.uint8), np.ones((3, 3))) > 0; col = np.where(ok2[..., None], col, spread(col, ok)); mt = np.where(ok2, mt, spread(np.dstack([mt] * 3), ok)[..., 0])
        h = p.get('HT', p['H']); h = cv2.GaussianBlur(p['get'](h), (0, 0), max(.6, .5 * k)) + (0 if bump is None else bump); s = k * ppu; dx, dy = cv2.Sobel(h, cv2.CV_32F, 1, 0) / 8 * s, cv2.Sobel(h, cv2.CV_32F, 0, 1) / 8 * s; l = np.sqrt(1 + dx * dx + dy * dy); ny, nz = dy / l, -dx / l  # y는 화소와 반대
        W1 = p.get('whole'); W1 = p['m'] if W1 is None else W1; i1 = id(W1); E1 = EDGE.get(i1) or EDGE.setdefault(i1, (lambda sd: (sd, cv2.GaussianBlur(sd, (0, 0), 3.2 * K)))(kit.dist(W1) - kit.dist(~W1))); sd, sm_ = p['get'](E1[0]), cv2.GaussianBlur(p['get'](E1[1]), (0, 0), 1); gx, gy = cv2.Sobel(sm_, cv2.CV_32F, 1, 0), cv2.Sobel(sm_, cv2.CV_32F, 0, 1); gl = np.hypot(gx, gy) + 1e-6; w1 = ss(p.get('edge', 6), 1.5, sd); mag = cv2.GaussianBlur(np.hypot(ny, nz).astype(np.float32), (0, 0), 1.6); ny, nz = ny * (1 - w1) + w1 * mag * gy / gl, nz * (1 - w1) - w1 * mag * gx / gl  # 윤곽 가까이는 화소 계단 대신 매끈한 윤곽의 방향을 쓴다
        p['b'] = (np.clip(col, 0, 255), np.dstack([np.clip(mt, 0, 1), nz * .5 + .5, ny * .5 + .5])); print(p['n'], n)
    AH = int(np.ceil(pack(parts, W) / 4) * 4); print('atlas', W, AH); col, nor, have = np.zeros((AH, W, 3), np.float32), np.full((AH, W, 3), .5, np.float32), np.zeros((AH, W), bool)
    for p in parts: (x, y), (c, n) = p['at'], p['b']; h, w = c.shape[:2]; col[y:y + h, x:x + w] = c; nor[y:y + h, x:x + w] = n; have[y:y + h, x:x + w] = 1
    col = np.where(have[..., None], col, spread(col, have)); art = f'{ROOT}/public/art'; cv2.imwrite(f'{art}/gun-{kit.name}.webp', np.clip(col + .5, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, G.get('q', 88)]); ns = G.get('ns', 1); nor = cv2.resize(nor, (int(W * ns), int(AH * ns)), interpolation=cv2.INTER_AREA) if ns != 1 else nor; cv2.imwrite(f'{art}/gun-{kit.name}-n.webp', np.clip(nor * 255 + .5, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, G.get('nq', 101)])
    enc = lambda a, t: base64.b64encode(np.ascontiguousarray(a).astype(t).tobytes()).decode(); out = dict(w=W, h=AH, hi=[], lo=[]); tot = [0, 0]
    for lod, dst in enumerate((out['hi'], out['lo'])):
        for p in parts:
            if lod and p.get('hionly'): continue
            f = p.get('dense', 1) * (1, .42)[lod]; V, F, h = mesh(p['m'], (p['H'] * ppu * K).astype(np.float32), (.7, 2.4)[lod], (26, 60)[lod] / p.get('dense', 1), p.get('rings') or [(a, max(q / f, a * 1.1)) for a, q in ((2.6, 16), (8, 18), (18, 22), (34, 28), (60, 36))] if not lod else [(5, 46), (22, 60)], int(p.get('gap', 44) / f), p.get('whole'), p.get('keep')); h = np.maximum(0, h / ppu / K); u, v = (V[:, 0] + .5) / K, (V[:, 1] + .5) / K; x0, y0 = p['box']; X, Y = ((u - x0) * p['k'] + p['at'][0]) / W, ((v - y0) * p['k'] + p['at'][1]) / AH; off = p.get('off', 0)
            dst.append(dict(n=p['n'], v=enc(np.c_[(h + off) * 3000, (V0 - v) / ppu * 3000, (u - U0) / ppu * 3000, X * 32767, Y * 32767].round(), '<i2'), f=enc(F, '<u2'), **{k: p[k] for k in ('o', 'g', 'q', 'i') if k in p}, **({'r': [round((V0 - p['root'][1]) / ppu, 3), round((p['root'][0] - U0) / ppu, 3)]} if 'root' in p else {}))); tot[lod] += len(F) * 2
    out.update(apex=1, **{kit.name: 1}, cam=[U0, V0, ppu], maps={p['n']: [round(float(a), 7) for a in (p['k'] / W, (p['at'][0] - p['box'][0] * p['k']) / W, p['k'] / AH, (p['at'][1] - p['box'][1] * p['k']) / AH)] for p in parts if p.get('map')}); print('삼각형(양쪽)', tot)
    js = f'{ROOT}/public/apex.js'; db = dict(l.split('=', 1) for l in open(js).read().splitlines() if '=' in l); db['RELIEF.' + kit.name] = json.dumps(out, separators=(',', ':')) + ';'; open(js, 'w').write('\n'.join(k + '=' + v for k, v in db.items()) + '\n'); print({k: len(v) for k, v in db.items()})
    if os.environ.get('SHOW'): cv2.imwrite(f'{kit.work}/{kit.name}_atlas.jpg', col.astype(np.uint8)); cv2.imwrite(f'{kit.work}/{kit.name}_atlasn.jpg', (nor * 255).astype(np.uint8))

if __name__ == '__main__': kit = Kit(sys.argv[1], sys.argv[2]); build(kit, importlib.import_module('side_' + sys.argv[2]).parts(kit))
