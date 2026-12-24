"""구운 두께 그림을 삼각형으로 바꾼다. 윤곽을 지키고 두께가 많이 틀린 자리부터 점을 더한다 (tools/hero.py가 쓴다)"""
import cv2, numpy as np, triangle

def simplify(o, budget, eps, lines=True):
    a = o['sidea'] > .5; n, lb, st, _ = cv2.connectedComponentsWithStats(a.astype(np.uint8)); a = np.isin(lb, [i for i in range(1, n) if st[i, 4] > 40]); H = np.maximum(-o['sidep'][..., 1], 0) * a * 143.; H = cv2.medianBlur(H.astype(np.float32), 3) * a
    fill = H.copy(); m = a.copy()
    for _ in range(4): d = cv2.dilate(fill, np.ones((3, 3))); fill = np.where(m, fill, d); m = cv2.dilate(m.astype(np.uint8), np.ones((3, 3))) > 0  # 윤곽선의 점은 바깥으로 반 화소 나가므로 두께를 번지게 해 둔다
    H = fill; pts, seg, holes = [], [], []
    big = cv2.resize(a.astype(np.uint8), None, fx=2, fy=2, interpolation=cv2.INTER_NEAREST); cs, hi = cv2.findContours(big, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    for c, h in zip(cs, hi[0]):
        if cv2.contourArea(c) < (60 if eps < 2 else 500): continue
        c = cv2.approxPolyDP(c, eps * 2, True)[:, 0].astype(np.float64) / 2
        if len(c) < 3: continue
        out = []; step = 46 if eps < 2 else 160
        for p, q in zip(c, np.roll(c, -1, 0)): k = max(1, int(np.hypot(*(q - p)) // step)); out += [p + (q - p) * i / k for i in range(k)]
        s = len(pts); pts += out; seg += [[s + i, s + (i + 1) % len(out)] for i in range(len(out))]
        if h[3] >= 0: q = np.zeros(big.shape, np.uint8); cv2.fillPoly(q, [np.round(c * 2).astype(np.int32)], 1); dt = cv2.distanceTransform(q, cv2.DIST_L2, 3); holes.append(np.array(np.unravel_index(dt.argmax(), dt.shape)[::-1]) / 2)
    # 두께가 뚝 끊기는 자리(고리의 안쪽, 톱니, 관)는 양쪽 가장자리를 따라 선을 심어 벽을 곧게 세운다
    j = 8. if eps < 2 else 16.; inn = cv2.erode(a.astype(np.uint8), np.ones((3, 3)), iterations=2); E = (cv2.dilate(H, np.ones((3, 3))) - cv2.erode(H, np.ones((3, 3)))) > j; n, lb, st, _ = cv2.connectedComponentsWithStats(((inn > 0) & ~E).astype(np.uint8), connectivity=4); left = budget * (.62 if eps < 2 else .4)
    for i in sorted(range(1, n), key=lambda i: -st[i, 4]):
        if st[i, 4] < (45 if eps < 2 else 500) or n == 2 or left < 0 or not lines: break
        cs, _ = cv2.findContours((lb == i).astype(np.uint8), cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
        for c in cs:
            if len(c) < 14: continue
            L = cv2.arcLength(c, True); c = cv2.approxPolyDP(c, 1.1 if eps < 2 else 3., True)[:, 0].astype(float)
            if len(c) < 3: continue
            s = len(pts); pts += list(c); seg += [[s + q, s + (q + 1) % len(c)] for q in range(len(c))]; left -= len(c)
    P, ix = np.unique(np.round(np.array(pts), 3), axis=0, return_inverse=True); seg = np.unique(np.sort(ix.ravel()[np.array(seg)], axis=1), axis=0); seg = seg[seg[:, 0] != seg[:, 1]]; base = dict(segments=np.array(seg)); 
    if holes: base['holes'] = np.array(holes, float)
    h_, w_ = H.shape; get = lambda V: H[np.clip(V[:, 1].round().astype(int), 0, h_ - 1), np.clip(V[:, 0].round().astype(int), 0, w_ - 1)]; inner = cv2.erode(a.astype(np.uint8), np.ones((3, 3))) > 0
    while True:
        try: T = triangle.triangulate(dict(vertices=P, **base), 'p')
        except RuntimeError:
            if not lines: raise
            return simplify(o, budget, eps, False)  # 선끼리 너무 바짝 만나면 윤곽만 지키고 점으로 채운다
        V, F = T['vertices'], T['triangles']; h = get(V)
        if lines and len(V) > 3 * budget and len(P) < 2 * budget: return simplify(o, budget, eps, False)  # 엇갈린 선이 점을 수없이 만들었다
        if len(V) >= max(budget, len(pts) + budget // 5): return V, F, h
        cand = []
        for f in F:
            A, B, C = V[f]; x0, y0 = np.floor(np.minimum(np.minimum(A, B), C)).astype(int); x1, y1 = np.ceil(np.maximum(np.maximum(A, B), C)).astype(int)
            if (x1 - x0) * (y1 - y0) < 12: continue
            s = max(1, int(np.sqrt((x1 - x0) * (y1 - y0) / 500))); X, Y = [q.ravel() for q in np.meshgrid(np.arange(x0, x1 + 1, s), np.arange(y0, y1 + 1, s))]; d = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1])
            if abs(d) < 1e-6: continue
            l1 = ((B[1] - C[1]) * (X - C[0]) + (C[0] - B[0]) * (Y - C[1])) / d; l2 = ((C[1] - A[1]) * (X - C[0]) + (A[0] - C[0]) * (Y - C[1])) / d; l3 = 1 - l1 - l2; k = (l1 > .06) & (l2 > .06) & (l3 > .06) & (X >= 0) & (Y >= 0) & (X < w_) & (Y < h_)
            if not k.any(): continue
            X, Y = X[k], Y[k]; e = np.abs(H[Y, X] - (l1[k] * h[f[0]] + l2[k] * h[f[1]] + l3[k] * h[f[2]])) * inner[Y, X]; j = e.argmax()
            if e[j] > (1.2 if eps < 2 else 4): cand.append((e[j] * np.sqrt(k.sum()), X[j], Y[j]))
        cand.sort(reverse=True); room = budget - len(V)
        if not cand or room < 3: return V, F, h
        P = np.concatenate([V, np.unique(np.array([[x, y] for _, x, y in cand[:max(6, min(room, len(cand) // 2 + 1))]], float), axis=0)])

def enc(name, o, R, V, F, h):
    """v 점(반 화소, 앞 점과의 차이), f 삼각형(새 점이면 0), k 면마다 0 옆 1 위 2 뒤 그림, q 테두리마다 0 1 2. 테두리는 삼각형에서 다시 찾는다. 글자로 적어 gzip이 잘 줄인다"""
    H = h.astype(np.float64); z0, y1 = o['o']; W = np.c_[V[:, 0], -V[:, 1], H]; top, back = o['topp'], o['backp']; a, b, c = W[F[:, 0]], W[F[:, 1]], W[F[:, 2]]; n = np.cross(b - a, c - a); s = np.sign(n[:, 2] + 1e-9); F = np.where((s > 0)[:, None], F, F[:, [0, 2, 1]]); n = n * s[:, None]; l = np.linalg.norm(n, axis=1) + 1e-9; n /= l[:, None]
    def seen(x, y, d, v):  # 그 자리가 위(뒤)에서 본 그림에 그대로 보이는가
        if v == 1: P = top; i, j = d, x; val = lambda q: (y1 - q[..., 2]) * 143. - y
        else: P = back; i, j = y, d; val = lambda q: x - (q[..., 0] - z0) * 143.
        i = np.clip(np.round(i).astype(int), 0, P.shape[0] - 1); j = np.clip(np.round(j).astype(int), 0, P.shape[1] - 1); return np.abs(val(P[i, j])) < 7
    ctr = lambda *p: sum(p) / len(p); m = ctr(V[F[:, 0]], V[F[:, 1]], V[F[:, 2]]); d = ctr(H[F[:, 0]], H[F[:, 1]], H[F[:, 2]]); k = np.zeros(len(F), int); k[(n[:, 1] > .8) & seen(m[:, 0], m[:, 1], np.maximum(d, 1), 1)] = 1; k[(n[:, 0] > .8) & seen(m[:, 0], m[:, 1], np.maximum(d, 1), 2)] = 2
    es = {}; 
    for f in F:
        for i in range(3): es[(int(f[i]), int(f[(i + 1) % 3]))] = 1
    E = np.array([e for e in es if (e[1], e[0]) not in es and max(H[e[0]], H[e[1]]) > .8], int).reshape(-1, 2); q = np.zeros(len(E), int)
    if len(E): p0, p1 = V[E[:, 0]], V[E[:, 1]]; t = p1 - p0; t /= np.linalg.norm(t, axis=1)[:, None] + 1e-9; nx, ny = -t[:, 1], -t[:, 0]; nx, ny = -t[:, 1], t[:, 0]; mm = (p0 + p1) / 2; dd = np.maximum((H[E[:, 0]] + H[E[:, 1]]) / 2 * .5, 1); up = -ny if True else ny; out = o['sidea']; 
    if len(E):  # 바깥쪽을 그림으로 확인
        g = lambda s: out[np.clip((mm[:, 1] + ny * 2.5 * s).round().astype(int), 0, out.shape[0] - 1), np.clip((mm[:, 0] + nx * 2.5 * s).round().astype(int), 0, out.shape[1] - 1)]; s = np.where(g(1) <= g(-1), 1, -1); nx, ny = nx * s, ny * s; q[(ny < -.5) & seen(mm[:, 0], mm[:, 1], dd, 1)] = 1; q[(nx > .75) & seen(mm[:, 0], mm[:, 1], dd, 2)] = 2
    # 이웃한 삼각형끼리 줄 세우고, 처음 나온 순서로 점 번호를 다시 매긴다
    adj = {}; [adj.setdefault(tuple(sorted((int(f[i]), int(f[(i + 1) % 3])))), []).append(j) for j, f in enumerate(F) for i in range(3)]; left = set(range(len(F))); order = []; cur = 0
    while left:
        if cur not in left: cur = min(left)
        left.discard(cur); order.append(cur); nx_ = [j for i in range(3) for j in adj[tuple(sorted((int(F[cur][i]), int(F[cur][(i + 1) % 3]))))] if j in left]; cur = min(nx_, key=lambda j: sum(g in left for i in range(3) for g in adj[tuple(sorted((int(F[j][i]), int(F[j][(i + 1) % 3]))))])) if nx_ else -1
    new, code, vs = {}, [], []
    for j in order:
        for i in F[j]:
            i = int(i)
            if i not in new: new[i] = len(new); vs.append(i); code.append(0)
            else: code.append(len(new) - new[i])
    zig = lambda a: [int(2 * d if d >= 0 else -2 * d - 1) for d in np.diff(a, prepend=0)]; X = np.round(np.c_[V, H][vs] * 2).astype(int); side = {(int(a), int(b)): int(t) for (a, b), t in zip(E, q)}; es2 = [(int(F[j][i]), int(F[j][(i + 1) % 3])) for j in order for i in range(3)]
    return dict(n=name, N=len(vs), o=[round(float(z0), 4), round(float(y1), 4)], at=[*map(int, R['side'] + R['top'] + R['back'])], v=[text(zig(X[:, i])) for i in range(3)], f=text(code), k=text(k[order]), q=text([side.get(e, 0) for e in es2 if (e[1], e[0]) not in es]))
ABC = [chr(c) for c in range(35, 127) if c != 92]
def text(a):  # 43보다 작으면 한 글자, 크면 두 글자
    a = [int(v) for v in a]; assert max(a, default=0) < 43 + 48 * 91, max(a); return ''.join(ABC[v] if v < 43 else ABC[43 + (v - 43) // 91] + ABC[(v - 43) % 91] for v in a)
