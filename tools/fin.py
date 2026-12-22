"""마무리 컨셉아트의 주인공을 조각으로 오려 움직일 수 있는 얇은 입체로 만든다.

실행: python3 tools/fin.py <그림 폴더> [이름 ...]
그림 폴더에는 키운 그림(이름4.png, 그림 1픽셀이 x칸, 보통 4)과 주인공만 남긴 그림(이름_rgba.png, 3배)이 있어야 한다. 조각의 자리는 fin_parts.py에 적는다(그림 픽셀).
결과: public/art/fin-이름.webp (조각을 모은 한 장), public/relief.js의 'fin-이름' (조각의 모양과 관절)
조각: n 이름, poly 테두리(없으면 네모 box), path 뿌리에서 끝까지의 관절, limb 가지 [어느 관절에서, 맡을 자리, 관절들], dome 가운데만 눌리는 판 [가운데 x, y, 반지름 둘], mode cut(주인공만) raw(테두리 그대로) glow(어두운 배경 위의 빛) paint(함수로 그림)
"""
import sys, os, json, base64
import numpy as np, cv2
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); SRC = sys.argv[1] if __name__ == '__main__' else '.'
K = 3  # 그림 1픽셀을 몇 칸으로 다루는지
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fin_parts import ARTS

def mask(shape, pts, soft=1.):
    m = np.zeros(shape[:2], np.uint8); cv2.fillPoly(m, [np.int32(np.array(pts, np.float32) * K * 8)], 255, cv2.LINE_AA, 3); m = m.astype(np.float32) / 255
    return cv2.GaussianBlur(m, (0, 0), soft) if soft else m
def fill(img, w):  # 비어 있는 곳을 둘레의 색으로 번지게 채운다
    pyr = [(img * w[..., None], w)]
    while min(pyr[-1][1].shape) > 2: pyr.append((cv2.pyrDown(pyr[-1][0]), cv2.pyrDown(pyr[-1][1])))
    out = pyr[-1][0] / np.maximum(pyr[-1][1], 1e-4)[..., None]
    for f, a in pyr[-2::-1]: up = cv2.resize(out, (a.shape[1], a.shape[0]), interpolation=cv2.INTER_LINEAR); k = np.minimum(a * 4, 1)[..., None]; out = f / np.maximum(a, 1e-4)[..., None] * k + up * (1 - k)
    return out
def clone(img, pts, dx, dy):  # 가려진 곳을 옆의 결로 메운다: 큰 색은 둘레에서, 결은 (dx, dy)만큼 떨어진 곳에서
    m = mask(img.shape, pts, 4); lo = fill(img, (m < .02).astype(np.float32)); s = 5 * K; hf = img - cv2.GaussianBlur(img, (0, 0), s)
    M = np.float32([[1, 0, -dx * K], [0, 1, -dy * K]]); hf = cv2.warpAffine(hf, M, (img.shape[1], img.shape[0]), borderMode=cv2.BORDER_REFLECT)
    return img * (1 - m[..., None]) + np.clip(lo + hf, 0, 255) * m[..., None]
def near(path, P):  # 점마다 관절 줄에서 어디쯤인지 (0..마디 수)
    path = np.array(path, np.float32); best = np.full(len(P), 1e9); u = np.zeros(len(P))
    for i in range(len(path) - 1):
        a, d = path[i], path[i + 1] - path[i]; t = ((P - a) @ d) / (d @ d); lo = -.5 if i == 0 else 0; hi = 1.5 if i == len(path) - 2 else 1; t = np.clip(t, lo, hi); r = np.linalg.norm(P - a - t[:, None] * d, axis=1); k = r < best; best[k] = r[k]; u[k] = i + t[k]
    return u
def b64(a, t): return base64.b64encode(np.asarray(np.round(a), t).tobytes()).decode()

def part(p, art, cut):
    mode = p.get('mode', 'cut')
    if mode == 'paint': img = p['paint'](); a = img[..., 3] / 255.; rgb = img[..., :3].astype(np.float32); x0, y0 = p['at']; k = p.get('k', K)
    else:
        k = K
        if mode == 'cut': rgb, a = cut[..., :3].astype(np.float32), cut[..., 3] / 255.
        else: rgb, a = art.astype(np.float32), np.ones(art.shape[:2], np.float32)
        if 'key' in p: a = a * cv2.GaussianBlur(p['key'](cv2.GaussianBlur(art.astype(np.float32), (0, 0), .8)).astype(np.float32), (0, 0), .7)  # 배경 빛깔을 걸러 낸다
        for z, key in p.get('zone', []): w = mask(a.shape, z, 3); a = a * (1 - w * (1 - cv2.GaussianBlur(key(cv2.GaussianBlur(art.astype(np.float32), (0, 0), .8)).astype(np.float32), (0, 0), .7)))  # 한쪽만 거른다
        for c in p.get('clone', []): rgb = clone(rgb, *c); a = np.maximum(a, mask(a.shape, c[0], 1)) if mode == 'cut' else a
        if 'keep' in p: g = mask(a.shape, p['keep'], 1.5); w = (g * np.clip(3 * (.95 - a), 0, 1))[..., None]; rgb = rgb * (1 - w) + art * w if mode == 'cut' and 'clone' not in p else rgb; a = np.maximum(a, g)
        m = mask(a.shape, p['poly'], p.get('soft', 1.2)); hid = p.get('under')
        if hid: # 앞 조각에 가려진 곳까지 색을 번지게 해서 넓힌다
            g = mask(a.shape, hid, 2); rgb = np.where((m < .6)[..., None], fill(rgb, ((m > .9) & (a > .9)).astype(np.float32)), rgb); a = np.maximum(a * m, g)
        else: a = a * m
        for v in p.get('void', []): a = a * (1 - mask(a.shape, v, 1.5))
        if p.get('fg'): from pymatting import estimate_foreground_ml; q = np.where(a > .01); bx = slice(max(0, q[0].min() - 8), q[0].max() + 9), slice(max(0, q[1].min() - 8), q[1].max() + 9); rgb = rgb.copy(); rgb[bx] = estimate_foreground_ml(rgb[bx].astype(np.float64) / 255, a[bx].astype(np.float64)) * 255  # 가장자리에 섞인 배경색을 뺀다
        if mode == 'glow': # 어두운 배경을 빼고 빛만: 가장 밝은 색이 불투명도
            bg = np.array(p['bg'], np.float32); c = np.maximum(rgb - bg, 0); v = np.clip(c.max(-1) / (255 - bg.min()) * p.get('gain', 1.15), 0, 1); a = a * v; rgb = np.clip(rgb * (1 + .1 * v[..., None]), 0, 255)
        if 'tone' in p: rgb = np.clip(p['tone'](rgb), 0, 255)
        if 'line' in p: # 굽은 몸통을 등뼈(line)를 따라 곧게 편다. more: 꼬리 쪽에 거울처럼 이어 붙일 길이
            L = np.float32(p['line']); n0 = 40; q = np.linspace(0, len(L) - 1, (len(L) - 1) * n0 + 1); i = np.minimum(q.astype(int), len(L) - 2); t = (q - i)[:, None]; G = lambda j: L[np.clip(j, 0, len(L) - 1)]; a0, a1, a2, a3 = G(i - 1), G(i), G(i + 1), G(i + 2)
            C = .5 * (2 * a1 + (a2 - a0) * t + (2 * a0 - 5 * a1 + 4 * a2 - a3) * t * t + (3 * a1 - a0 - 3 * a2 + a3) * t ** 3); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; n = int(d[-1] * K); e = np.linspace(0, d[-1], n); C = np.dstack([np.interp(e, d, C[:, 0]), np.interp(e, d, C[:, 1])])[0]; g = np.gradient(C, axis=0); g = cv2.GaussianBlur(np.float32(g), (1, 61), 1, sigmaY=18, borderType=cv2.BORDER_REPLICATE); g /= np.linalg.norm(g, axis=1, keepdims=True); nr = np.dstack([-g[:, 1], g[:, 0]])[0]
            lo, hi = p['half']; o = np.arange(-lo * K, hi * K) / K; mx = np.float32((C[None, :, 0] + o[:, None] * nr[None, :, 0]) * K); my = np.float32((C[None, :, 1] + o[:, None] * nr[None, :, 1]) * K); rgb = cv2.remap(fill(rgb, (a > .5).astype(np.float32)) * (1 - a[..., None]) + rgb * a[..., None], mx, my, cv2.INTER_CUBIC).clip(0, 255); a = cv2.remap(a, mx, my, cv2.INTER_LINEAR)
            for m in [int(q * K) for q in np.atleast_1d(p.get('more', 0)) if q]: b = 14 * K; w = np.clip(np.arange(b) / b, 0, 1)[None]; rr, ra = rgb[:, ::-1][:, :m + b], a[:, ::-1][:, :m + b]; j = rgb.shape[1] - b; rgb = np.hstack([rgb[:, :j], rgb[:, j:] * (1 - w[..., None]) + rr[:, :b] * w[..., None], rr[:, b:]]); a = np.hstack([a[:, :j], a[:, j:] * (1 - w) + ra[:, :b] * w, ra[:, b:]])
            tp = p.get('taper', 0) * K; a = a * np.clip((a.shape[1] - np.arange(a.shape[1])) / max(1, tp), 0, 1)[None] if tp else a; LEN = a.shape[1] / K; p = dict(p, path=[[LEN * i / p['seg'], 0] for i in range(p['seg'] + 1)]); OFF = lo
        ys, xs = np.where(a > .02); X0, Y0, X1, Y1 = max(xs.min() - 3, 0), max(ys.min() - 3, 0), xs.max() + 4, ys.max() + 4
        rgb, a = rgb[Y0:Y1, X0:X1], a[Y0:Y1, X0:X1]; x0, y0 = X0 / K, Y0 / K - (OFF if 'line' in p else 0)
    s = p.get('s', 1) * 1.  # 이 조각을 얼마나 줄여 담을지
    if s != 1: a2 = cv2.resize(a, None, fx=s, fy=s, interpolation=cv2.INTER_AREA); rgb = cv2.resize(rgb * a[..., None] + rgb * 1e-3, (a2.shape[1], a2.shape[0]), interpolation=cv2.INTER_AREA) / (a2 + 1e-3)[..., None]; a = a2; k = k * s
    rgb = np.where((a > .02)[..., None], rgb, fill(rgb, (a > .25).astype(np.float32))); tex = np.dstack([rgb, a * 255]).clip(0, 255).astype(np.uint8); H, W = a.shape
    # 그물: 그림이 있는 칸만
    c = p.get('cell', 9) * k; nx, ny = max(1, round(W / c)), max(1, round(H / c)); gx, gy = np.linspace(0, W, nx + 1), np.linspace(0, H, ny + 1); idx = {}; V = []; F = []
    solid = (a > .5).astype(np.uint8); d = cv2.distanceTransform(cv2.copyMakeBorder(solid, 1, 1, 1, 1, cv2.BORDER_CONSTANT), cv2.DIST_L2, 5)[1:-1, 1:-1] / k; D = max(1, d.max() * .9); z = np.sqrt(np.maximum(0, 1 - (1 - np.minimum(d / D, 1)) ** 2)) * D * p.get('puff', .5); z = cv2.GaussianBlur(z.astype(np.float32), (0, 0), 2 * k)
    def vid(i, j):
        if (i, j) not in idx: idx[i, j] = len(V); V.append((x0 + gx[i] / k, y0 + gy[j] / k, z[min(H - 1, int(gy[j])), min(W - 1, int(gx[i]))], gx[i] / W, gy[j] / H))
        return idx[i, j]
    for j in range(ny):
        for i in range(nx):
            if a[int(gy[j]):int(np.ceil(gy[j + 1])), int(gx[i]):int(np.ceil(gx[i + 1]))].max() > .03: q = [vid(i, j), vid(i + 1, j), vid(i, j + 1), vid(i + 1, j + 1)]; F += [q[0], q[2], q[1], q[1], q[2], q[3]]
    V = np.array(V); P = V[:, :2].astype(np.float32); path = p.get('path') or [[x0 + W / k / 2, y0 + H / k / 2]] ; bones = [[*map(float, q), i - 1] for i, q in enumerate(path[:-1] if len(path) > 1 else path)]
    if len(path) > 1:
        n = len(path) - 1; u = near(path, P); q = np.clip(u - .5, 0, n - 1); b0 = np.floor(q); f = q - b0; w = f * f * (3 - 2 * f); b1 = np.minimum(b0 + 1, n - 1); t = np.clip(u / n, 0, 1)
    else: b0 = b1 = w = np.zeros(len(P)); t = np.clip(np.linalg.norm(P - np.array(path[0]), axis=1) / (max(W, H) / k), 0, 1)
    for up, zone, lp in p.get('limb', []):
        zm = np.array([cv2.pointPolygonTest(np.float32(zone), (float(x), float(y)), False) >= 0 for x, y in P]); n = len(lp) - 1; at = len(bones); bones += [[*map(float, q), up if i == 0 else at + i - 1] for i, q in enumerate(lp[:-1])]
        u = near(lp, P); q = np.clip(u - .5, -1, n - 1); f0 = np.floor(q); f = q - f0; f = f * f * (3 - 2 * f); lb0 = np.where(f0 < 0, max(up, 0), at + f0); lb1 = at + np.minimum(f0 + 1, n - 1); b0, b1, w = np.where(zm, lb0, b0), np.where(zm, lb1, b1), np.where(zm, f, w)
    if 'dome' in p: x, y, rx, ry = p['dome']; r = np.clip(1 - ((P[:, 0] - x) / rx) ** 2 - ((P[:, 1] - y) / ry) ** 2, 0, 1); bones = [[x, y, -1], [x, y, 0]]; b0, b1, w = np.zeros(len(P)), np.ones(len(P)), r * r * (3 - 2 * r)  # 북 가죽처럼 가운데만 움직이는 판
    if 'line' in p or 'flat' in p: bones = [[b[0], b[1], -1] for b in bones]
    return tex, dict(n=p['n'], b=bones, x=[round(x0, 2), round(y0, 2), round(x0 + W / k, 2), round(y0 + H / k, 2)], v=np.dstack([V[:, 0], V[:, 1], V[:, 2], V[:, 3], V[:, 4]])[0], sk=np.dstack([b0, b1, w, t])[0], f=F)

def pack(sizes, W):  # 큰 것부터 낮은 자리에
    order = sorted(range(len(sizes)), key=lambda i: -sizes[i][1]); sky = np.zeros(W + 1, int); at = [None] * len(sizes)
    for i in order:
        w, h = sizes[i][0] + 4, sizes[i][1] + 4; best = min(range(0, W - w + 1, 4), key=lambda x: (sky[x:x + w].max(), x)); y = sky[best:best + w].max(); at[i] = (best + 2, y + 2); sky[best:best + w] = y + h
    return at, int(np.ceil(sky.max() / 4) * 4)

def build(name, A):
    n = A['art']; big = cv2.imread(f'{SRC}/{n}4.png')[..., ::-1] if n else None; X = A.get('x', 4); art = cv2.resize(big, (big.shape[1] * K // X, big.shape[0] * K // X), interpolation=cv2.INTER_AREA) if n else None
    cut = np.array(Image.open(f'{SRC}/{n}_rgba.png')) if n and os.path.exists(f'{SRC}/{n}_rgba.png') else None
    done = [part(p, art, cut) for p in A['parts']]; W = A.get('w', 2048); at, H = pack([d[0].shape[1::-1] for d in done], W); atlas = np.zeros((H, W, 4), np.uint8); out = []
    for (tex, d), (x, y) in zip(done, at):
        h, w = tex.shape[:2]; atlas[y:y + h, x:x + w] = tex; v = d.pop('v'); sk = d.pop('sk'); f = d.pop('f')
        d['v'] = b64(np.dstack([v[:, 0] * 16, v[:, 1] * 16, v[:, 2] * 16, (x + v[:, 3] * w) / W * 32767, (y + v[:, 4] * h) / H * 32767])[0], '<i2'); d['k'] = b64(np.dstack([sk[:, 0], sk[:, 1], sk[:, 2] * 255, sk[:, 3] * 255])[0], 'u1'); d['f'] = b64(f, '<u2'); d['b'] = [[round(q, 1) for q in b] for b in d['b']]; d['r'] = [round(q, 5) for q in (x / W, y / H, (x + w) / W, (y + h) / H)]; out.append(d)
    Image.fromarray(atlas).save(f'{ROOT}/public/art/fin-{name}.webp', quality=A.get('q', 86), alpha_quality=92, method=6)
    if os.environ.get('SHOW'): b = np.zeros_like(atlas[..., :3]); b[:] = (70, 110, 80); a = atlas[..., 3:] / 255.; Image.fromarray((atlas[..., :3] * a + b * (1 - a)).astype(np.uint8)).save(f'{SRC}/fin_{name}.jpg', quality=88)
    print(name, (W, H), os.path.getsize(f'{ROOT}/public/art/fin-{name}.webp') // 1024, 'KB', {d['n']: len(d['f']) * 3 // 4 // 2 // 3 for d in out}); return dict(p=out, h=round(H / W, 4))

if __name__ == '__main__':
    js = f'{ROOT}/public/relief.js'
    for n in sys.argv[2:] or ARTS:
        o = build(n, ARTS[n]); db = json.loads(open(js).read().split('=', 1)[1].rstrip(';\n')); db['fin-' + n] = o; open(js, 'w').write('var RELIEF=' + json.dumps(db, separators=(',', ':')) + ';\n'); print(len(json.dumps(o)) // 1024, 'KB')
