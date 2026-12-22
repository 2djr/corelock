"""마무리 주인공을 코드로 빚는다: 둥근 덩어리(SDF)를 매끄럽게 이어 붙이고, 면을 줄이고, 결과 무늬를 한 장의 그림으로 굽는다.

실행: python3 tools/sculpt.py [이름 ...]   (필요한 것: numpy scipy opencv-python pillow scikit-image bpy)
결과: public/forms.js (모양, 뼈, 털 다발), public/art/form-이름.webp (색)
모양은 tools/sculpt_이름.py에 적는다. 좌표는 x 앞, y 위, z 오른쪽. 1칸은 마무리 장면의 1칸
"""
import sys, os, json, base64, importlib
import numpy as np, cv2
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, os.path.join(ROOT, 'tools'))
A = lambda *v: np.array(v, np.float32)
norm = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-6)

# ---- 덩어리: 점 P(N,3)에서 겉면까지의 거리 ----
def rc(a, b, ra, rb, sz=1.):  # 양 끝 굵기가 다른 막대. sz: 옆으로 납작한 정도
    a, b = A(*a), A(*b)
    def f(P):
        ab = b - a; q = P - a; t = np.clip(q @ ab / (ab @ ab), 0, 1); d = q - t[:, None] * ab; r = ra + (rb - ra) * t
        return (np.sqrt(d[:, 0] ** 2 + d[:, 1] ** 2 + (d[:, 2] / sz) ** 2) - r) * min(1, sz ** .5)
    f.c = (a + b) / 2; f.r = np.linalg.norm(a - b) / 2 + max(ra, rb); return f
def ell(c, r, rot=None):  # 타원 공. rot: 세 축
    c, r = A(*c), A(*r)
    def f(P):
        q = P - c; q = q @ rot.T if rot is not None else q; k0 = np.linalg.norm(q / r, axis=1); k1 = np.linalg.norm(q / (r * r), axis=1); return k0 * (k0 - 1) / np.maximum(k1, 1e-5)
    f.c = c; f.r = r.max(); return f
def tube(pts, rad, sz=1.):  # 여러 마디 막대
    fs = [rc(pts[i], pts[i + 1], rad[i], rad[i + 1], sz) for i in range(len(pts) - 1)]
    f = lambda P: np.min([g(P) for g in fs], axis=0); f.c = np.mean([g.c for g in fs], axis=0); f.r = max(np.linalg.norm(g.c - f.c) + g.r for g in fs); return f
def smin(a, b, k): h = np.maximum(k - np.abs(a - b), 0) / max(k, 1e-6); return np.minimum(a, b) - h * h * k * .25
class Clay:
    """덩어리를 차례로 붙이거나(add) 파낸다(cut). bone: 그 덩어리를 움직이는 뼈"""
    def __init__(s): s.p = []
    def add(s, f, bone, k=6.): s.p.append((f, bone, k, 1)); return s
    def cut(s, f, k=1.5): s.p.append((f, None, k, -1)); return s
    def both(s, f, bones, k=6., cut=False):  # f(좌우): 양쪽에 하나씩
        for q, b in zip((1, -1), bones): s.cut(f(q), k) if cut else s.add(f(q), b, k)
        return s
    def d(s, P):
        P = np.asarray(P, np.float32); o = np.full(len(P), 1e3, np.float32)
        for f, _, k, op in s.p:
            far = np.linalg.norm(P - f.c, axis=1) - f.r; m = far < o + k + 1 if op > 0 else far < 6
            if not m.any(): continue
            v = f(P[m]); o[m] = smin(o[m], v, k) if op > 0 else -smin(-o[m], v, k)
        return o
    def grad(s, P, e=.6): return norm(np.stack([s.d(P + v) - s.d(P - v) for v in np.eye(3, dtype=np.float32) * e], 1))
    def snap(s, P, n=2):
        for _ in range(n): P = P - s.d(P)[:, None] * s.grad(P)
        return P
    def ao(s, P, N): return np.prod([1 - w * np.clip((h - s.d(P + N * h)) / h, 0, 1) for h, w in ((2, .25), (5, .35), (11, .4), (22, .4))], axis=0)
    def skin(s, P, nb, soft=3.5):  # 점마다 가까운 뼈 셋과 그 힘
        D = np.full((len(P), nb), 1e3, np.float32)
        for f, b, k, op in s.p:
            if op > 0: D[:, b] = np.minimum(D[:, b], f(P))
        w = np.exp(-(D - D.min(1, keepdims=True)) / soft); i = np.argsort(-w, 1)[:, :3]; w = np.take_along_axis(w, i, 1); w[w < .02] = 0; return i, w / w.sum(1, keepdims=True)

# ---- 결 ----
_rng = np.random.default_rng(5); _N = cv2.GaussianBlur(_rng.random((64, 64 * 64), np.float32), (0, 0), .01).reshape(64, 64, 64)
def noise(P, f):  # 셋 방향으로 이어지는 잡음 0..1
    from scipy.ndimage import map_coordinates
    return map_coordinates(_N, (np.asarray(P) * f).T % 64, order=1, mode='grid-wrap')
def strands(P, flow, f=.9, L=11, n=9):  # 털의 흐름을 따라 문지른 잡음
    o = sum(noise(P + flow * t, f) for t in np.linspace(-L, L, n)) / n; return np.clip((o - .5) * 3.2 + .5, 0, 1)
def spline(pts, n=48):
    p = np.array(pts, np.float32); m = len(p) - 1; q = np.linspace(0, m, n); i = np.minimum(q.astype(int), m - 1); t = (q - i)[:, None]; g = lambda j: p[np.clip(j, 0, m)]; a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2)
    return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)
def stroke(Q, pts, w):  # Q(점들의 평면 자리)에서 붓 자국까지의 거리(안쪽이 음수). w: 굵기 [시작, 가운데, 끝]
    c = spline(pts); W = np.interp(np.linspace(0, 1, len(c)), np.linspace(0, 1, len(w)), w); o = np.full(len(Q), 1e3, np.float32)
    lo, hi = c.min(0) - 8, c.max(0) + 8; m = ((Q > lo) & (Q < hi)).all(1); q = Q[m]
    if len(q): o[m] = np.min([np.linalg.norm(q - (c[i] + c[i + 1]) / 2, axis=1) - (W[i] + W[i + 1]) / 2 for i in range(len(c) - 1)], axis=0)
    return o

# ---- 면 ----
def mesh(clay, lo, hi, h, faces):
    from skimage.measure import marching_cubes
    ax = [np.arange(a, b + h, h, np.float32) for a, b in zip(lo, hi)]; G = np.empty([len(a) for a in ax], np.float32); yz = np.stack(np.meshgrid(ax[1], ax[2], indexing='ij'), -1).reshape(-1, 2)
    for s in range(0, len(ax[0]), 16):
        xs = ax[0][s:s + 16]; P = np.concatenate([np.repeat(xs, len(yz))[:, None], np.tile(yz, (len(xs), 1))], 1); G[s:s + 16] = clay.d(P).reshape(len(xs), len(ax[1]), len(ax[2]))
    v, f, _, _ = marching_cubes(G, 0.); return decimate(v * h + A(*lo), f, faces)
def _obj(v, f):
    import bpy
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    m = bpy.data.meshes.new('m'); m.from_pydata(v.tolist(), [], f.tolist()); o = bpy.data.objects.new('m', m); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active = o; o.select_set(True); return bpy, o
def decimate(v, f, n):
    bpy, o = _obj(v, f); d = o.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, n / len(f)); d.use_collapse_triangulate = True; bpy.ops.object.modifier_apply(modifier='d'); m = o.data
    V = np.empty(len(m.vertices) * 3, np.float32); m.vertices.foreach_get('co', V); F = np.empty(len(m.polygons) * 3, np.int32); m.polygons.foreach_get('vertices', F); return V.reshape(-1, 3), F.reshape(-1, 3)
def unwrap(v, f, grow=None, margin=.004):  # 펼친 자리(면마다 세 꼭짓점). grow: 자리를 넓게 줄 곳을 미리 키운다
    bpy, o = _obj(grow(v) if grow else v, f); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=np.radians(62), island_margin=margin, area_weight=.4); bpy.ops.object.mode_set(mode='OBJECT')
    u = o.data.uv_layers.active.data; U = np.empty(len(u) * 2, np.float32); u.foreach_get('uv', U); return U.reshape(-1, 3, 2)
def bake(v, f, uv, W, H, paint, clay):  # paint(P, N) → 색 0..1. 그림의 칸마다 겉면의 점을 찾아 칠한다
    pos = np.zeros((H, W, 3), np.float32); hit = np.zeros((H, W), bool); T = uv * A(W, H)
    for t, q in zip(T, f):
        lo = np.maximum(np.floor(t.min(0) - 1), 0).astype(int); hi = np.minimum(np.ceil(t.max(0) + 1), [W - 1, H - 1]).astype(int); d = (t[1, 0] - t[0, 0]) * (t[2, 1] - t[0, 1]) - (t[2, 0] - t[0, 0]) * (t[1, 1] - t[0, 1])
        if abs(d) < 1e-9: continue
        x, y = np.meshgrid(np.arange(lo[0], hi[0] + 1), np.arange(lo[1], hi[1] + 1)); X, Y = x + .5 - t[0, 0], y + .5 - t[0, 1]; b = (X * (t[2, 1] - t[0, 1]) - (t[2, 0] - t[0, 0]) * Y) / d; c = ((t[1, 0] - t[0, 0]) * Y - X * (t[1, 1] - t[0, 1])) / d; e = .08
        m = (b >= -e) & (c >= -e) & (b + c <= 1 + e); a = v[q]; pos[y[m], x[m]] = a[0] + b[m][:, None] * (a[1] - a[0]) + c[m][:, None] * (a[2] - a[0]); hit[y[m], x[m]] = True
    P = clay.snap(pos[hit]); img = np.zeros((H, W, 3), np.float32); img[hit] = paint(P, clay.grad(P)); return bleed(img, hit)
def bleed(img, hit):  # 빈 곳을 둘레 색으로
    from scipy.ndimage import distance_transform_edt
    i = distance_transform_edt(~hit, return_distances=False, return_indices=True); return img[i[0], i[1]]
def scatter(v, f, n, seed=3):  # 겉면에 고르게 뿌린 점들
    r = np.random.default_rng(seed); a, b, c = v[f[:, 0]], v[f[:, 1]], v[f[:, 2]]; w = np.linalg.norm(np.cross(b - a, c - a), axis=1); i = r.choice(len(f), n, p=w / w.sum()); s, t = np.sqrt(r.random((n, 1))), r.random((n, 1)); return a[i] * (1 - s) + b[i] * s * (1 - t) + c[i] * s * t
def thin(P, R, keep):  # 서로 R보다 가까운 점은 버린다(R은 점마다)
    from scipy.spatial import cKDTree
    T = cKDTree(P); dead = np.zeros(len(P), bool); out = []
    for i in np.flatnonzero(keep):
        if dead[i]: continue
        out.append(i); dead[T.query_ball_point(P[i], R[i])] = True
    return np.array(out)
b64 = lambda a, t: base64.b64encode(np.asarray(np.round(a), t).tobytes()).decode()
def pack(v, n, uv, f, bi, bw):  # 펼친 자리가 갈라지는 곳에서만 꼭짓점을 나눈다
    key = np.concatenate([f.reshape(-1, 1), np.round(uv.reshape(-1, 2) * 8192).astype(np.int64)], 1); u, inv = np.unique(key, axis=0, return_inverse=True); q = u[:, 0]; uvs = u[:, 1:] / 8192
    return dict(v=b64(v[q] * 64, np.int16), n=b64(n[q] * 127, np.int8), u=b64(uvs * 65535, np.uint16), k=b64(bi[q], np.uint8), w=b64(bw[q] * 255, np.uint8), f=b64(inv.reshape(-1), np.uint16)), len(q)

if __name__ == '__main__':
    from PIL import Image
    out = os.path.join(ROOT, 'public/forms.js'); D = json.loads(open(out).read().split('=', 1)[1].rstrip().rstrip(';')) if os.path.exists(out) else {}
    for k in sys.argv[1:]:
        d, img = importlib.import_module('sculpt_' + k).make(); D[k] = d
        if img is not None: Image.fromarray(np.uint8(np.clip(img, 0, 1) * 255 + .5)).save(os.path.join(ROOT, f'public/art/form-{k}.webp'), quality=88, method=6)
    open(out, 'w').write('window.FORMS=' + json.dumps(D, separators=(',', ':')) + ';\n'); print({k: len(json.dumps(v)) for k, v in D.items()})
