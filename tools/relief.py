"""신화 총 다섯 자루의 옆모습 그림을 입체 모델로 바꾼다 (게임이 도는 데는 필요 없고, 모델을 고칠 때만 쓴다).

    pip install opencv-python-headless numpy scipy triangle
    python3 tools/relief.py <그림 폴더> [fox orrery ...]

그림 폴더: 이름.png (기준 사진에서 한 자루씩 잘라 낸 1186폭 그림), 이름4.png (그것을 네 배로 키운 것)
결과: public/art/gun-이름.webp (색), public/art/gun-이름-n.webp (요철과 금속), public/relief.js, relief16.js (모양)
좌표는 모두 1186폭 그림의 픽셀. 83픽셀이 게임 총의 길이 1이다.
"""
import base64, json, os, sys
import cv2, numpy as np, scipy.sparse as sp, scipy.sparse.linalg as spl, triangle

SRC, ROOT, PX = sys.argv[1], os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 83.0

# m: 두께의 절반을 이만큼까지만 (길이 단위). side: 양옆에 한 쌍으로 달리는 조각 (off 가운데에서 떨어진 거리)
from relief_parts import GUNS

TOP = 0  # 그림 위에 덧댄 줄 수. 자리는 모두 덧대기 전 그림의 픽셀로 적는다
def poly(shape, pts, k=1.0):
    m = np.zeros(shape, np.uint8); cv2.fillPoly(m, [np.round((np.array(pts, np.float32) + [0, TOP]) * k * 16).astype(np.int32)], 255, cv2.LINE_AA, 4); return m > 127

def prep(big, g):  # 그림 틀에 잘린 총을 잇는다. top: 위로 비춰 덧댈 줄 수, grip: [왼쪽, 오른쪽, 위, 늘이는 배수, 기울기]. 손잡이는 기운 채로 아래로 늘인다
    global TOP
    TOP = g.get('top', 0); big = cv2.copyMakeBorder(big, TOP * 4, 0, 0, 0, cv2.BORDER_REFLECT)
    if not g.get('grip'): return big
    xl, xr, y0, k, sl = g['grip']; h, w = big.shape[:2]; t = (y0 + TOP) * 4; H2 = int(np.ceil((t + (h - t) * k) / 16) * 16); out = cv2.copyMakeBorder(big, 0, H2 - h, 0, 0, cv2.BORDER_REPLICATE)
    Y, X = np.mgrid[t:H2, :w].astype(np.float32); ys = t + (Y - t) * (h - 2 - t) / (H2 - 1 - t); xs = X - sl * (Y - ys); st = cv2.remap(big, xs, ys, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    y1 = H2 / 4 - TOP; g['gz'] = [(xl, y0), (xr, y0), (xr + sl * (y1 - y0), y1), (xl + sl * (y1 - y0), y1)]; m = poly(out.shape[:2], g['gz'], 4)[t:]; out[t:][m] = st[m]; return out

def cutout(big, g, name=''):  # 가림판(이름m.png)이 있으면 그것을 쓰고, 없으면: 배경은 가로로 고르다: 줄마다 양 끝의 색과 얼마나 다른가
    if os.path.exists(f'{SRC}/{name}m.png'):
        m = cv2.imread(f'{SRC}/{name}m.png', 0)[:big.shape[0] // 2]; solid = (cv2.GaussianBlur(m, (0, 0), 1) > 120)
        for p in g.get('drop', []) + g.get('void', []): solid &= ~poly(solid.shape, p, 2)
        for p in g.get('keep', []): solid |= poly(solid.shape, p, 2)
        solid = cv2.morphologyEx(solid.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)); n, lb, st, _ = cv2.connectedComponentsWithStats(solid)
        return np.isin(lb, [i for i in range(1, n) if st[i, 4] > g.get('blob', 900)])
    im = cv2.resize(big, (1186 * 2, big.shape[0] // 2), interpolation=cv2.INTER_AREA); lab = cv2.cvtColor(im, cv2.COLOR_BGR2LAB).astype(np.float32)
    bg = np.median(np.concatenate([lab[:, 8:70], lab[:, -70:-8]], 1), 1)[:, None]; bg = cv2.GaussianBlur(np.repeat(bg, 3, 1), (1, 61), 0)[:, :1]
    d = np.sqrt((((lab - bg) * np.array([1, 1.4, 1.4])) ** 2).sum(2)); hv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV); haze = (hv[..., 0] > 96) & (hv[..., 0] < 128) & (hv[..., 1] > 105) & (hv[..., 2] < g.get('haze', 118))  # 빛이 번진 둘레는 총이 아니다
    solid = (d > g.get('th', 26)) & ~haze & (hv[..., 2] > g.get('dark', 74))
    if g.get('trace'):  # 배경도 총도 어두운 그림: 손으로 딴 윤곽 가까이에서만 배경과 견준다
        T = np.any([poly(solid.shape, p, 2) for p in g['trace']], 0).astype(np.uint8); solid = (solid & (cv2.dilate(T, np.ones((5, 5), np.uint8)) > 0)) | (cv2.erode(T, np.ones((9, 9), np.uint8)) > 0)
    if g.get('only'): solid &= np.any([poly(solid.shape, p, 2) for p in g['only']], 0)
    if g.get('gz'): solid |= poly(solid.shape, g['gz'], 2)
    for p in g.get('drop', []): solid &= ~poly(solid.shape, p, 2)
    for p in g.get('keep', []): solid |= poly(solid.shape, p, 2)
    solid = cv2.morphologyEx(solid.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    n, lb, st, _ = cv2.connectedComponentsWithStats(solid); solid = np.isin(lb, [i for i in range(1, n) if st[i, 4] > g.get('blob', 900)])
    n, lb, st, _ = cv2.connectedComponentsWithStats((~solid).astype(np.uint8), connectivity=4); holes = [i for i in range(1, n) if st[i, 4] < 60000 and not (st[i, 0] == 0 or st[i, 1] == 0 or st[i, 0] + st[i, 2] == lb.shape[1] or st[i, 1] + st[i, 3] == lb.shape[0])]
    fill = np.isin(lb, holes); open_ = np.zeros_like(fill)
    for p in g['holes']: open_ |= poly(solid.shape, p, 2)
    solid = (solid | fill) & ~(open_ & ((d < g.get('th', 26)) | haze))
    for p in g.get('void', []): solid &= ~poly(solid.shape, p, 2)
    return cv2.GaussianBlur(solid.astype(np.float32), (0, 0), 1.1) > .5

def patch(big, g):  # fill: 떼어 낸 부품의 뒤를 메운다. c가 있으면 그 색(BGR), 없으면 둘레에서 번져 온다. pick이면 그 안의 뼈나 빛나는 선만
    for f in g.get('fill', []):
        h, w = big.shape[:2]; s = cv2.resize(big, (w // 2, h // 2), interpolation=cv2.INTER_AREA); m = poly(s.shape[:2], f['at'], 2)
        if f.get('pick'): m &= picked(s, f['pick'], 5)
        m = cv2.dilate(m.astype(np.uint8), np.ones((5, 5), np.uint8)); r = np.random.default_rng(1).normal(0, 1, s.shape[:2]).astype(np.float32); r = cv2.GaussianBlur(r, (0, 0), 3) * 60 + cv2.GaussianBlur(r, (0, 0), 12) * 160
        if 'c' in f: o = np.clip(np.array(f['c'], np.float32) * (1 + r[..., None] * .025), 0, 255).astype(np.uint8); o = np.broadcast_to(o, s.shape)
        else: o = np.clip(cv2.inpaint(s, m, 6, cv2.INPAINT_TELEA) * (1 + r[..., None] * f.get('n', .012)), 0, 255).astype(np.uint8)
        a = cv2.GaussianBlur(cv2.resize(m * 255, (w, h)), (0, 0), 2)[..., None] / 255.; big = (cv2.resize(o, (w, h), interpolation=cv2.INTER_CUBIC) * a + big * (1 - a)).astype(np.uint8)
    return big
def picked(im, kind, k=3):
    v = cv2.cvtColor(im, cv2.COLOR_BGR2HSV).astype(int); m = (v[..., 1] < 150) & (v[..., 2] > 88) if kind == 'bone' else (v[..., 1] < 205) & (v[..., 2] > 118); return cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((k, k), np.uint8)) > 0

def puff(mask):  # 테두리에서 0이고 안으로 갈수록 둥글게 부푸는 높이. 폭이 w인 띠는 지름 w인 원통이 된다
    ys, xs = np.nonzero(mask); idx = -np.ones(mask.shape, np.int64); idx[ys, xs] = np.arange(len(ys)); I, J = [], []
    for dy, dx in ((0, 1), (1, 0)):
        a = idx[:mask.shape[0] - dy, :mask.shape[1] - dx]; b = idx[dy:, dx:]; k = (a >= 0) & (b >= 0); I += [a[k], b[k]]; J += [b[k], a[k]]
    n = len(ys); A = sp.csr_matrix((-np.ones(sum(map(len, I))), (np.concatenate(I), np.concatenate(J))), (n, n)) + sp.identity(n) * 4
    u = spl.cg(A, np.full(n, 2.0), rtol=1e-4, maxiter=3000, M=sp.diags(np.full(n, .25)))[0]; h = np.zeros(mask.shape, np.float32); h[ys, xs] = np.sqrt(np.maximum(u, 0)); return h

def mesh(mask, H, edge, budget, eps):  # 윤곽을 지키며, 오차가 큰 곳부터 점을 더한다. 두 배로 키운 격자 좌표
    pts, seg, holes = [], [], []
    cs, hi = cv2.findContours(mask.astype(np.uint8), cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    for c, h in zip(cs, hi[0] if hi is not None else []):
        if cv2.contourArea(c) < 60: continue
        c = cv2.approxPolyDP(c, eps, True)[:, 0].astype(np.float64); out = []
        if len(c) < 3: continue
        for a, b in zip(c, np.roll(c, -1, 0)):
            k = max(1, int(np.hypot(*(b - a)) // 40)); out += [a + (b - a) * i / k for i in range(k)]
        s = len(pts); pts += out; seg += [[s + i, s + (i + 1) % len(out)] for i in range(len(out))]
        if h[3] >= 0:  # 뚫린 구멍: 안쪽 한 점
            q = np.zeros(mask.shape, np.uint8); cv2.fillPoly(q, [c.astype(np.int32)], 1); dt = cv2.distanceTransform(q, cv2.DIST_L2, 3); holes.append(np.unravel_index(dt.argmax(), dt.shape)[::-1])
    nb = len(pts); P = np.array(pts); base = dict(segments=np.array(seg)); 
    if holes: base['holes'] = np.array(holes, float)
    inner = cv2.erode(mask.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0; HS = cv2.GaussianBlur(H, (0, 0), 1.2)
    while True:
        T = triangle.triangulate(dict(vertices=P, **base), 'p' if len(P) == nb else 'p'); V, F = T['vertices'], T['triangles']
        h = HS[np.clip(V[:, 1].round().astype(int), 0, H.shape[0] - 1), np.clip(V[:, 0].round().astype(int), 0, H.shape[1] - 1)].copy()
        nv = min(len(V), nb); vi = V[:nv].round().astype(int); h[:nv] = edge[np.clip(vi[:, 1], 0, H.shape[0] - 1), np.clip(vi[:, 0], 0, H.shape[1] - 1)]
        if len(V) >= budget: return V, F, h
        A = np.zeros(H.shape, np.float32); 
        a, b, c = V[F[:, 0]], V[F[:, 1]], V[F[:, 2]]; ha, hb, hc = h[F[:, 0]], h[F[:, 1]], h[F[:, 2]]; cand = []
        for i in range(len(F)):  # 삼각형마다 가장 틀린 자리 하나
            x0, x1 = int(np.floor(min(a[i, 0], b[i, 0], c[i, 0]))), int(np.ceil(max(a[i, 0], b[i, 0], c[i, 0]))); y0, y1 = int(np.floor(min(a[i, 1], b[i, 1], c[i, 1]))), int(np.ceil(max(a[i, 1], b[i, 1], c[i, 1])))
            if (x1 - x0) * (y1 - y0) < 14: continue
            st = max(1, int(np.sqrt((x1 - x0) * (y1 - y0) / 400))); X, Y = np.meshgrid(np.arange(x0, x1 + 1, st), np.arange(y0, y1 + 1, st)); X, Y = X.ravel(), Y.ravel()
            d = (b[i, 1] - c[i, 1]) * (a[i, 0] - c[i, 0]) + (c[i, 0] - b[i, 0]) * (a[i, 1] - c[i, 1])
            if abs(d) < 1e-6: continue
            l1 = ((b[i, 1] - c[i, 1]) * (X - c[i, 0]) + (c[i, 0] - b[i, 0]) * (Y - c[i, 1])) / d; l2 = ((c[i, 1] - a[i, 1]) * (X - c[i, 0]) + (a[i, 0] - c[i, 0]) * (Y - c[i, 1])) / d; l3 = 1 - l1 - l2
            k = (l1 > .08) & (l2 > .08) & (l3 > .08) & (X >= 0) & (Y >= 0) & (X < H.shape[1]) & (Y < H.shape[0])
            if not k.any(): continue
            X, Y = X[k], Y[k]; e = np.abs(HS[Y, X] - (l1[k] * ha[i] + l2[k] * hb[i] + l3[k] * hc[i])) * inner[Y, X]; j = e.argmax()
            if e[j] > .5: cand.append((e[j], X[j], Y[j]))
        cand.sort(reverse=True); room = budget - len(V)
        if not cand or room < 4: return V, F, h
        P = np.concatenate([V, np.array([[x, y] for _, x, y in cand[:max(8, min(room, len(cand) // 2 + 1))]], float)])

def enc(V, F, h, off=0, uv=None):  # 앞면만 적는다. 뒷면과 옆면은 게임이 만든다 (index.html의 castGeo). off: 가운데에서 떨어진 거리
    v = np.c_[V * 8, h / 2 / PX * 4096].round().astype('<i2'); d = dict(v=base64.b64encode(v.tobytes()).decode(), f=base64.b64encode(F.astype('<u2').tobytes()).decode()); 
    if uv: d['s'] = list(uv)  # 그림의 다른 자리에 옮겨 둔 원래 색
    return dict(d, o=off) if off else d

def build(name, g, art):
    big = prep(cv2.imread(f'{SRC}/{name}4.png'), g); TW = g.get('tw', 2048); alpha = cutout(big, g, name); orig = big.copy(); big = patch(big, g); shape = alpha.shape; base2 = cv2.resize(orig, (shape[1], shape[0]), interpolation=cv2.INTER_AREA); cut = np.zeros(shape, bool); parts = []
    for p in g['parts']:
        m = poly(shape, p['at'], 2); m = m if p.get('raw') else m & alpha; m = m & picked(base2, p['pick'], 7) if p.get('pick') else m; p['mask'] = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)) > 0
        if p.get('cut', 1): cut |= poly(shape, p.get('hole', p['at']), 2)
    for c in g.get('cut', []): cut |= poly(shape, c, 2)
    for p in g['parts']:
        if p.get('pick'): n, lb, st, _ = cv2.connectedComponentsWithStats(p['mask'].astype(np.uint8)); p['mask'] = lb == 1 + st[1:, 4].argmax()
    body = alpha & ~cut; band = cv2.dilate(cut.astype(np.uint8), np.ones((19, 19), np.uint8)) > 0; body &= ~(band & (cv2.morphologyEx(body.astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5), np.uint8)) == 0))  # 잘린 자리에 남은 실오라기
    n, lb, st, _ = cv2.connectedComponentsWithStats(body.astype(np.uint8)); body = np.isin(lb, [i for i in range(1, n) if st[i, 4] > min(600, g.get('blob', 900))])
    if g.get('tidy'):  # 탄창을 떼어 낸 자리의 테두리: 탄창이 없는 총에서 떠 보인다
        rim = cv2.dilate(poly(shape, g['parts'][0]['at'], 2).astype(np.uint8), np.ones((29, 29), np.uint8)) > 0; rim[:np.nonzero(rim)[0].min() + 60] = 0
        body &= ~(rim & (cv2.morphologyEx(body.astype(np.uint8), cv2.MORPH_OPEN, np.ones((9, 9), np.uint8)) == 0)); n, lb, st, _ = cv2.connectedComponentsWithStats(body.astype(np.uint8)); body &= np.bincount(lb[rim], minlength=n)[lb] < .5 * st[:, 4][lb]
    half = lambda a: cv2.resize(a.astype(np.uint8), (1186, shape[0] // 2), interpolation=cv2.INTER_AREA) > 0
    def height(m, lim):
        h = cv2.resize(puff(half(m)), (shape[1], shape[0]), interpolation=cv2.INTER_LINEAR) * 2; L = np.full(shape, lim * PX * 2, np.float32); return h, L
    H, L = height(body, .52); edge = np.zeros(shape, np.float32)
    for pts, m in g.get('limit', []): L[poly(shape, pts, 2)] = m * PX * 2
    L = cv2.GaussianBlur(L, (0, 0), 9); H = L * np.tanh(H / L)
    x0, x1, yc = [int(v * 2) for v in g['lathe']]; yc += TOP * 2  # 총열은 돌려 깎은 모양
    for x in range(x0, x1):
        col = body[:, x]
        if not col[yc]: continue
        a = yc; b = yc
        while a > 0 and col[a - 1]: a -= 1
        while b < shape[0] - 1 and col[b + 1]: b += 1
        R = int(g.get('lr', 32) * 2); a, b = max(a, yc - R), min(b, yc + R); r = (b - a + 1) / 2; y = np.arange(a, b + 1); H[a:b + 1, x] = np.sqrt(np.maximum(r * r - (y - (a + b) / 2) ** 2, 0))
    zone = np.zeros(shape, bool); zone[:, x0:x1] = 1
    for cx, cy, r, up in g.get('raise', []):
        Y, X = np.mgrid[:shape[0], :shape[1]]; d = np.hypot(X - cx * 2, Y - cy * 2 - TOP * 2) / (r * 2); k = np.clip((1.04 - d) * r * .5, 0, 1); H += k * up * PX * 2 * (1 - .35 * np.clip(d, 0, 1) ** 2); zone |= d < 1.1
    for pts, r, up in g.get('coil', []):  # 총을 감은 뱀: 그림에 그려진 길을 따라 둥글게 돋운다. up: 돋우는 높이(길이 단위)
        q = np.zeros(shape, np.uint8); cv2.polylines(q, [np.round((np.array(pts, np.float32) + [0, TOP]) * 2).astype(np.int32)], False, 1); d = cv2.distanceTransform(1 - q, cv2.DIST_L2, 5) / (r * 2); H = np.where((d < 1) & body, H * (.8 + .2 * d) + np.sqrt(np.clip(1 - d * d, 0, 1)) * up * PX * 2, H)
    for pts, up in g.get('plate', []):  # 겉에 덧댄 판이나 자물쇠: 모양대로 돋우고 가장자리만 깎는다
        d = cv2.distanceTransform((poly(shape, pts, 2) & body).astype(np.uint8), cv2.DIST_L2, 5); H += np.minimum(d / 8, 1) * up * PX * 2
    for cx, cy, r in g.get('ball', []):
        Y, X = np.mgrid[:shape[0], :shape[1]]; H = np.maximum(H, np.sqrt(np.maximum((r * 2) ** 2 - (X - cx * 2) ** 2 - (Y - cy * 2 - TOP * 2) ** 2, 0)))
    H *= body; near = cv2.dilate(H, np.ones((5, 5), np.uint8)); edge[zone] = near[zone]; edge[:, :x0 + 4] = cv2.dilate(H, np.ones((1, 9), np.uint8))[:, :x0 + 4]
    out = []; lo = []
    for bud, eps, dst in ((g.get('budget', 2300), 1.0, out), (420, 3.2, lo)):
        V, F, h = mesh(body, H, edge, bud, eps); dst.append(dict(n='body', **enc(V, F, h))); print(name, 'body', len(V), len(F) * 2)
        for p in g['parts']:
            h0, l0 = height(p['mask'], p.get('m', .2)); h0 = l0 * np.tanh(h0 / l0); z = np.zeros(shape, np.float32)
            if p.get('slab'): z = np.where(p['mask'], h0 * 0 + p['slab'] * PX * 2, 0).astype(np.float32); h0 = np.maximum(h0, z)
            if p.get('round'):  # v: 세운 원통, h: 눕힌 원통(yc가 축), b: 공
                Y, X = np.mgrid[:shape[0], :shape[1]].astype(np.float32); ys, xs = np.nonzero(p['mask']); cx, cy, r = (xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2, (xs.max() - xs.min() + 1) / 2
                if p['round'] == 'h': cy = p['yc'] * 2; r = np.array([max(1, np.abs(np.nonzero(c)[0] - cy).max()) if c.any() else 1 for c in p['mask'].T], np.float32)[None]
                q = np.abs(X - cx) if p['round'] == 'v' else np.abs(Y - cy) if p['round'] == 'h' else np.hypot(X - cx, Y - cy); h0 = np.sqrt(np.maximum(r * r - q * q, 0)) * p['mask'] * p.get('k', 1); z = h0 if p['round'] != 'b' else z
            # 끝
            V, F, h = mesh(p['mask'], h0, cv2.dilate(z, np.ones((3, 3), np.uint8)), p.get('budget', 260) if dst is out else min(60, p.get('budget', 60)), eps); dst.append(dict(n=p['n'], **enc(V, F, h, p.get('off', 0), p.get('uv')))); print(name, p['n'], len(V), len(F) * 2)
    mk = g.get('mark')  # 글씨: 그림의 빈 곳으로 옮겨 두고 몸통에서는 지운 뒤, 얇은 판을 양옆에 덧대어 오른쪽에서도 뒤집히지 않게 읽힌다. at=[왼쪽, 위, 오른쪽, 아래], to=[옮길 왼쪽, 위], tilt 글줄의 기울기
    if mk:
        ax, ay, bx, by = mk['at']; tl, tr, br, bl = np.array(mk['quad'], float); q = np.array([(1 - b) * ((1 - a) * tl + a * tr) + b * ((1 - a) * bl + a * br) for b in np.linspace(0, 1, 5) for a in np.linspace(0, 1, 15)]); HS = cv2.GaussianBlur(H, (0, 0), 1.2); h = HS[(q[:, 1] * 2).astype(int), (q[:, 0] * 2).astype(int)] + .012 * PX * 2
        F = np.array([t for j in range(4) for i in range(14) for a in [j * 15 + i] for t in ((a, a + 1, a + 16), (a, a + 16, a + 15))]); d = dict(n='mark', t=[tl[0] + tr[0], mk['tilt'], mk['to'][0] - ax, mk['to'][1] - ay], **enc(q * 2, F, h)); out.append(d); lo.append(d)
        c4 = big[ay * 4:by * 4, ax * 4:bx * 4].copy(); lab = cv2.cvtColor(c4, cv2.COLOR_BGR2LAB).astype(int); ink = ((lab[..., 0] < 175) | (abs(lab[..., 1] - 128) > 16)).astype(np.uint8); m0 = np.zeros(big.shape[:2], np.uint8); m0[ay * 4:by * 4, ax * 4:bx * 4] = ink; m0 &= poly(big.shape[:2], mk['ink'], 4).astype(np.uint8)
        sm, sk = cv2.resize(big, None, fx=.25, fy=.25, interpolation=cv2.INTER_AREA), cv2.dilate(cv2.resize(m0, None, fx=.25, fy=.25, interpolation=cv2.INTER_AREA) | (cv2.resize(m0.astype(np.float32), None, fx=.25, fy=.25, interpolation=cv2.INTER_AREA) > .02).astype(np.uint8), np.ones((5, 5), np.uint8)); fixed = cv2.resize(cv2.inpaint(sm, sk, 5, cv2.INPAINT_TELEA), (big.shape[1], big.shape[0]), interpolation=cv2.INTER_CUBIC)
        m1 = cv2.GaussianBlur(cv2.resize(sk * 255, (big.shape[1], big.shape[0])), (0, 0), 3)[..., None] / 255.; big = (fixed * m1 + big * (1 - m1)).astype(np.uint8)
        out4 = (~poly(big.shape[:2], mk['quad'], 4)[ay * 4:by * 4, ax * 4:bx * 4]).astype(np.uint8); small4 = lambda a: cv2.resize(a, None, fx=.25, fy=.25, interpolation=cv2.INTER_AREA)
        clean = cv2.GaussianBlur(cv2.resize(cv2.inpaint(small4(big[ay * 4:by * 4, ax * 4:bx * 4]), cv2.dilate(small4(out4), np.ones((3, 3), np.uint8)), 4, cv2.INPAINT_TELEA), (c4.shape[1], c4.shape[0]), interpolation=cv2.INTER_CUBIC), (0, 0), 6); m2 = cv2.GaussianBlur(cv2.dilate(m0[ay * 4:by * 4, ax * 4:bx * 4] * 255, np.ones((9, 9), np.uint8)), (0, 0), 2)[..., None] / 255.; tx, ty = mk['to']; MARK = (c4 * m2 + clean * (1 - m2)).astype(np.uint8)
    # 색 그림: 총 바깥은 가장자리 색을 번지게 해서 멀리서 배경색이 비치지 않게 한다
    TH = int(np.ceil(big.shape[0] / 4 * TW / 1186 / 4) * 4); col = big.copy()
    for p in g['parts']: alpha = alpha | p['mask'] if not p.get('uv') else alpha
    a4 = cv2.resize(alpha.astype(np.uint8), (big.shape[1], big.shape[0]), interpolation=cv2.INTER_NEAREST); a4 = cv2.erode(a4, np.ones((5, 5), np.uint8))
    small = cv2.resize(col, (TW, TH), interpolation=cv2.INTER_AREA); am = cv2.resize(a4, (TW, TH), interpolation=cv2.INTER_NEAREST)
    k = TW / 1186
    for s0, s1, d0, y0, y1 in g.get('clone', []):  # 따로 만들어 붙일 장식은 옆의 무늬를 뒤집어 덮어 그림에서 지운다
        src = small[int(y0 * k):int(y1 * k), int(s0 * k):int(s1 * k)][:, ::-1].copy(); x = int(d0 * k); w = np.clip(np.minimum(np.arange(src.shape[1]), np.arange(src.shape[1])[::-1]) / 10, 0, 1)[None, :, None]; dst = small[int(y0 * k):int(y1 * k), x:x + src.shape[1]]; dst[:] = dst * (1 - w) + src * w; am[int(y0 * k):int(y1 * k), x:x + src.shape[1]] |= am[int(y0 * k):int(y1 * k), int(s0 * k):int(s1 * k)][:, ::-1]
    f, w = small.astype(np.float32) * am[..., None], am.astype(np.float32); pyr = [(f, w)]
    while min(pyr[-1][1].shape) > 2: pyr.append((cv2.pyrDown(pyr[-1][0]), cv2.pyrDown(pyr[-1][1])))
    fill = pyr[-1][0] / np.maximum(pyr[-1][1], 1e-4)[..., None]
    for f, w in pyr[-2::-1]: up = cv2.resize(fill, (w.shape[1], w.shape[0]), interpolation=cv2.INTER_LINEAR); k = np.minimum(w * 4, 1)[..., None]; fill = f / np.maximum(w, 1e-4)[..., None] * k + up * (1 - k)
    soft = am[..., None].astype(np.float32); tex = np.clip(small * soft + fill * (1 - soft), 0, 255).astype(np.uint8); 
    if mk: kk = TW / 1186; cw, ch = round((bx - ax) * kk), round((by - ay) * kk); X, Y = round(tx * kk), round(ty * kk); pad = cv2.copyMakeBorder(cv2.resize(MARK, (cw, ch), interpolation=cv2.INTER_AREA), 8, 8, 8, 8, cv2.BORDER_REPLICATE); tex[Y - 8:Y + ch + 8, X - 8:X + cw + 8] = pad
    for c in g.get('copy', []):  # 떼어 낸 부품의 원래 색을 빈 자리로 옮긴다
        kk = TW / 1186; x0, y0, x1, y1, X, Y = c[:6]; o = cv2.resize(orig, (TW, TH), interpolation=cv2.INTER_AREA)
        if len(c) > 6: cx, cy, q = c[6]; bad = cv2.dilate(poly((TH, TW), q, kk).astype(np.uint8), np.ones((3, 3), np.uint8)) > 0; yy, xx = np.nonzero(bad); o[yy, xx] = o[np.clip((2 * cy * kk - yy).astype(int), 0, TH - 1), np.clip((2 * cx * kk - xx).astype(int), 0, TW - 1)]  # 가려진 곳은 반 바퀴 돌린 자리에서
        a, b, e, f = [round(v * kk) for v in (x0, y0, x1, y1)]; U, V = round(X * kk), round(Y * kk); tex[V:V + f - b, U:U + e - a] = o[b:f, a:e]
    cv2.imwrite(f'{art}/gun-{name}.webp', tex, [cv2.IMWRITE_WEBP_QUALITY, 86])
    # 요철: 그림의 밝기를 높이로 본다. 파랑은 .5보다 크면 금속, 작으면 스스로 빛나는 곳
    t2 = cv2.resize(tex, (TW // 2, TH // 2), interpolation=cv2.INTER_AREA); lum = cv2.cvtColor(t2, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255; b = lum - cv2.GaussianBlur(lum, (0, 0), 7); b = cv2.GaussianBlur(b, (0, 0), .8)
    nx, ny = -cv2.Sobel(b, cv2.CV_32F, 1, 0) * g.get('bump', .55), cv2.Sobel(b, cv2.CV_32F, 0, 1) * g.get('bump', .55); l = np.sqrt(nx * nx + ny * ny + 1); nx, ny = nx / l, ny / l
    hsv = cv2.cvtColor(cv2.GaussianBlur(t2, (0, 0), 1), cv2.COLOR_BGR2HSV).astype(np.float32); hu, sa, va = hsv[..., 0] * 2, hsv[..., 1] / 255, hsv[..., 2] / 255; ss = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1)
    metal = ss(18, 26, hu) * ss(62, 50, hu) * ss(.18, .34, sa) * ss(.12, .3, va); lamp = np.zeros_like(metal)
    for lo_, hi_, s0, v0 in g['lamp']: lamp = np.maximum(lamp, ss(lo_ - 8, lo_, hu) * ss(hi_ + 8, hi_, hu) * ss(s0, s0 + .2, sa) * ss(v0, v0 + .25, va))
    for p in g.get('glow', []): lamp[poly(lamp.shape, p, TW / 2 / 1186)] = 1; metal[poly(lamp.shape, p, TW / 2 / 1186)] = 0
    for p in g.get('soft', []): metal[poly(metal.shape, p, TW / 2 / 1186)] = 0
    for p in g.get('dull', []): lamp[poly(lamp.shape, p, TW / 2 / 1186)] = 0
    mk = cv2.GaussianBlur(np.clip(.5 + metal * .5 - lamp * .5, 0, 1), (0, 0), .8)
    cv2.imwrite(f'{art}/gun-{name}-n.webp', np.clip(np.dstack([mk, ny * .5 + .5, nx * .5 + .5]) * 255 + .5, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 88])
    if os.environ.get('SHOW'):
        s = cv2.resize(big, (shape[1], shape[0]), interpolation=cv2.INTER_AREA); s[~alpha] = (90, 0, 90); s[alpha & ~body] = s[alpha & ~body] // 2 + 60; cv2.imwrite(f'{SRC}/{name}_mask.jpg', s); hh = H / H.max() * 255; cv2.imwrite(f'{SRC}/{name}_h.jpg', hh.astype(np.uint8))
    ex = {k: g[k] for k in ('u', 'rail') if k in g}  # u: 길이 1이 몇 픽셀인지(없으면 83). foot: 손잡이 밑동의 [가운데, 폭]
    if g.get('foot'): ex['foot'] = [round((g['gz'][2][0] + g['gz'][3][0]) / 2), g['gz'][2][0] - g['gz'][3][0]]
    return dict(ex, w=1186, h=TH * 1186 / TW, a=g['a'], y=g['lathe'][2] + TOP, hi=out, lo=lo)

if __name__ == '__main__':
    art = f'{ROOT}/public/art'; read = lambda js, a, b: json.loads(open(js).read().split(a, 1)[1].rsplit(b, 1)[0])
    FILES = [(f'{ROOT}/public/relief.js', 'var RELIEF=', ';'), (f'{ROOT}/public/relief16.js', 'Object.assign(RELIEF, ', ');')]; dbs = [read(*f) for f in FILES]
    for n in sys.argv[2:] or GUNS: dbs[n not in dbs[0]][n] = build(n, GUNS[n], art)  # 컨셉아트 16장과 그 뒤의 총은 relief16.js
    for (js, a, b), db in zip(FILES, dbs): open(js, 'w').write(a + json.dumps(db, separators=(',', ':')) + b + '\n')
    print({k: len(json.dumps(v)) for db in dbs for k, v in db.items()})
