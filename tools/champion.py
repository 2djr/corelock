# 챔피언 권총의 재료: 글자 윤곽(public/champion.js의 GLYPH)과 사파이어 속 무늬 두 장(public/art/gun-champion*.webp)
# python3 tools/champion.py Pretendard-Black.ttf   (pip install fonttools numpy pillow. 글꼴은 npm의 pretendard)
import json, re, sys, os
import numpy as np
from PIL import Image
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
ROOT = os.path.join(os.path.dirname(__file__), '..', 'public')

# 글자마다 [너비, 윤곽들]. 윤곽은 x, y를 번갈아 적은 정수(글자 높이의 천분의 일)
def glyphs(path, text):
    f = TTFont(path); G, cmap, out = f.getGlyphSet(), f.getBestCmap(), {}; k = 1000 / f['head'].unitsPerEm
    for ch in sorted(set(text)):
        g = G[cmap[ord(ch)]]; pen = DecomposingRecordingPen(G); g.draw(pen); cs, cur = [], []
        for op, a in pen.value:
            if op == 'moveTo': cur = [a[0]]
            elif op == 'lineTo': cur.append(a[0])
            elif op == 'qCurveTo':
                pts = list(a); p0 = cur[-1]
                for i in range(len(pts) - 1):
                    c = pts[i]; e = pts[i + 1] if i == len(pts) - 2 else ((c[0] + pts[i + 1][0]) / 2, (c[1] + pts[i + 1][1]) / 2)
                    bend = abs((c[0] - p0[0]) * (e[1] - p0[1]) - (c[1] - p0[1]) * (e[0] - p0[0])) / (np.hypot(e[0] - p0[0], e[1] - p0[1]) + 1)
                    n = 1 if bend < 6 else 2 if bend < 40 else 3
                    for j in range(1, n + 1): t = j / n; cur.append(tuple((1 - t) ** 2 * p0[d] + 2 * t * (1 - t) * c[d] + t * t * e[d] for d in (0, 1)))
                    p0 = e
            elif op in ('closePath', 'endPath'):
                q = []
                for p in cur:
                    p = (round(p[0] * k), round(p[1] * k))
                    if not q or p != q[-1]: q.append(p)
                if q[0] == q[-1]: q.pop()
                cs.append([v for p in q for v in p])
        out[ch] = [round(g.width * k), cs]
    return out

# 사파이어 속: 겹겹의 조각면(가까운 점까지의 거리)과 물결. art: 색, art-n: 빨강 금 간 선, 초록 구름, 파랑 조각마다 다른 밝기
def art():
    N, rng = 512, np.random.default_rng(62)
    y, x = np.mgrid[0:N, 0:N] / N
    def cells(n, sx=1.0):
        p = rng.random((n * n, 2)); i, j = np.meshgrid(np.arange(n), np.arange(n)); q = np.stack([(i.ravel() + .1 + .8 * p[:, 0]) / n, (j.ravel() + .1 + .8 * p[:, 1]) / n], 1)
        a = np.full((N, N), 9.); b = a.copy(); idx = np.zeros((N, N), int)
        for k, (u, v) in enumerate(q):
            dx = np.abs(x - u); dx = np.minimum(dx, 1 - dx) * sx; dy = np.abs(y - v); dy = np.minimum(dy, 1 - dy); d = (dx + dy * .6 + np.hypot(dx, dy)) * n * .6
            m = d < a; b = np.where(m, a, np.minimum(b, d)); idx = np.where(m, k, idx); a = np.minimum(a, d)
        return b - a, rng.random(n * n)[idx]
    def fbm(n):
        s = np.zeros((N, N)); a = .5
        for _ in range(5):
            g = rng.random((n, n)); u, v = x * n, y * n; i, j = u.astype(int), v.astype(int); fu, fv = u - i, v - j; fu, fv = fu * fu * (3 - 2 * fu), fv * fv * (3 - 2 * fv)
            q = lambda a_, b_: g[(j + b_) % n, (i + a_) % n]
            s += a * ((q(0, 0) * (1 - fu) + q(1, 0) * fu) * (1 - fv) + (q(0, 1) * (1 - fu) + q(1, 1) * fu) * fv); n *= 2; a *= .5
        return s
    e1, h1 = cells(5, .7); e2, h2 = cells(11, .8); f = fbm(4); crack = np.clip(1 - e1 / .045, 0, 1) * .9 + np.clip(1 - e2 / .05, 0, 1) * .35
    tone = np.clip(.18 + .5 * h1 + .28 * h2 * h1 + .35 * (f - .5), 0, 1)[..., None]
    c = (1 - tone) * np.array([4, 14, 66]) + tone * np.array([34, 96, 238]); c = c + np.clip(tone - .72, 0, 1) * 2.2 * np.array([70, 130, 60]); c += (np.clip(crack, 0, 1) * (.35 + .65 * f))[..., None] * np.array([70, 120, 110])
    Image.fromarray(np.clip(c, 0, 255).astype('uint8')).save(f'{ROOT}/art/gun-champion.webp', quality=86)
    n = np.stack([np.clip(crack, 0, 1), np.clip((f - .2) * 1.6, 0, 1), np.clip(h1 * .65 + h2 * .35, 0, 1)], -1)
    Image.fromarray((n * 255).astype('uint8')).save(f'{ROOT}/art/gun-champion-n.webp', quality=88)

if __name__ == '__main__':
    g = json.dumps(glyphs(sys.argv[1], 'CHAMPION2026MUNSANCLASS6-2신재혁배e스포츠대회'), ensure_ascii=False, separators=(',', ':')); p = f'{ROOT}/champion.js'
    if os.path.exists(p): s = open(p).read(); open(p, 'w').write(re.sub(r'const GLYPH = \{.*?\};', lambda m: f'const GLYPH = {g};', s, count=1))
    print(len(g)); open('/tmp/glyph.json', 'w').write(g); art()
