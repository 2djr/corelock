"""단청과 청자의 겉에 입히는 무늬를 그린다 (1칸 = 170화소, 가로로 되풀이된다)"""
import cv2, numpy as np
K = 170
def bgr(h): h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (4, 2, 0))
C = dict(red='#b23a2c', dk='#6e241c', green='#2f7f6b', jade='#4fa88e', navy='#22466b', blue='#3f78a4', ochre='#d9a441', white='#f1e6cf', pink='#e08d7c', line='#1c1714')
def spl(p, k=10):
    P = [np.array(q, float) for q in p]; o = []
    for i in range(len(P) - 1):
        a, b, c, d = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, len(P) - 1)]
        for t in np.linspace(0, 1, k, endpoint=False): o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(o + [P[-1]])
def dancheong(W=2.4, H=1.8):  # 녹색 바탕, 양 끝에서 물결치며 겹치는 휘, 사이사이의 연꽃 머리초
    S = 2; w, h = int(W * K * S), int(H * K * S); a = np.zeros((h, w, 3), np.uint8); a[:] = bgr(C['green']); yy, xx = np.mgrid[:h, :w]; z, y = xx / K / S, yy / K / S; rng = np.random.default_rng(4)
    row = .45; r = np.floor(y / row); v = y / row - r; bend = np.abs(v - .5) * .5 + .05 * np.sin(v * 12.6)
    u = np.mod((z + bend * np.where(r % 2, 1, -1) + (r % 2) * .6), 1.2)
    bands = [(.0, 'line'), (.022, 'white'), (.05, 'red'), (.12, 'pink'), (.155, 'line'), (.17, 'white'), (.2, 'blue'), (.28, 'navy'), (.33, 'line'), (.345, 'white'), (.375, 'ochre'), (.44, 'red'), (.47, 'line'), (.49, 'jade'), (.56, 'green')]
    for t, c in bands: a[(u >= t)] = bgr(C[c])
    a[u > .62] = bgr(C['green']); 
    for j in range(int(H / row) + 1):  # 연꽃 머리초와 덩굴
        for i in range(-1, int(W / 1.2) + 2):
            cz = i * 1.2 + .92 - (j % 2) * .6; cy = (j + .5) * row; q = lambda dz, dy: (int((cz + dz) * K * S), int((cy + dy) * K * S))
            for s in (-1, 1): cv2.polylines(a, [np.array([q(*p) for p in spl([(-.24, .02 * s), (-.12, .15 * s), (.02, .17 * s), (.1, .1 * s), (.04, .06 * s)])], np.int32)], False, bgr(C['ochre']), 5, cv2.LINE_AA)
            for k, (r0, c) in enumerate(((.145, 'line'), (.132, 'white'), (.115, 'red'), (.07, 'pink'))):
                for e in range(7): t = e / 7 * 6.283 + .2; cv2.ellipse(a, q(np.cos(t) * r0 * .55, np.sin(t) * r0 * .55), (int(r0 * .55 * K * S), int(r0 * .4 * K * S)), np.degrees(t), 0, 360, bgr(C[c]), -1, cv2.LINE_AA)
            cv2.circle(a, q(0, 0), int(.045 * K * S), bgr(C['line']), -1, cv2.LINE_AA); cv2.circle(a, q(0, 0), int(.035 * K * S), bgr(C['ochre']), -1, cv2.LINE_AA)
    for j in range(int(H / row) + 2): y0 = int(j * row * K * S); cv2.line(a, (0, y0), (w, y0), bgr(C['line']), 14); cv2.line(a, (0, y0), (w, y0), bgr(C['white']), 5)
    a = cv2.resize(a, (w // S, h // S), interpolation=cv2.INTER_AREA).astype(float); a *= 1 + rng.normal(0, .035, a.shape[:2])[..., None]; return np.clip(a, 0, 255).astype(np.uint8), W, H
def crane(a, cx, cy, s, flip, S):  # 상감한 학: 흰 몸과 날개, 검은 꽁지와 다리
    f = -1 if flip else 1; q = lambda p: np.array([(int((cx + f * x * s) * K * S), int((cy - y * s) * K * S)) for x, y in p], np.int32); wh, bk = (232, 240, 236), (38, 44, 40)
    cv2.fillPoly(a, [q(spl([(-.5, .02), (-.2, .1), (.1, .08), (.32, .0), (.1, -.08), (-.2, -.06), (-.5, .02)]))], wh, cv2.LINE_AA)
    for w in ([(-.12, .06), (-.3, .34), (-.24, .62), (-.05, .86), (.02, .6), (.1, .34), (.14, .05)], [(.02, .05), (.12, .3), (.34, .52), (.6, .62), (.44, .36), (.28, .14), (.16, .02)]):
        cv2.fillPoly(a, [q(spl(w + w[:1]))], wh, cv2.LINE_AA); t = np.array(w); m = t.mean(0)
        for e in w[1:5]: cv2.line(a, tuple(map(int, q([tuple(m)])[0])), tuple(map(int, q([e])[0])), (170, 190, 180), 2, cv2.LINE_AA)
    cv2.polylines(a, [q(spl([(-.48, .02), (-.66, .1), (-.84, .06)]))], False, wh, 9, cv2.LINE_AA); cv2.polylines(a, [q([(-.84, .06), (-.98, .0)])], False, bk, 4, cv2.LINE_AA); cv2.circle(a, tuple(map(int, q([(-.82, .08)])[0])), 4, (60, 70, 170), -1)
    for d in (-.05, .02): cv2.polylines(a, [q([(.28, d), (.72, d - .06)])], False, bk, 4, cv2.LINE_AA)
    cv2.fillPoly(a, [q([(.24, .06), (.46, .06), (.4, -.03), (.24, -.06)])], bk, cv2.LINE_AA)
def cloud(a, cx, cy, s, S, c=(208, 222, 214)):  # 여의두 구름: 말린 머리와 길게 흐르는 꼬리
    q = lambda p: np.array([(int((cx + x * s) * K * S), int((cy - y * s) * K * S)) for x, y in p], np.int32)
    for p in ([(-.9, -.1), (-.5, .02), (-.2, .2), (.08, .24), (.2, .08), (.06, -.04), (-.04, .06)], [(-.1, .22), (.16, .4), (.42, .3), (.42, .1), (.28, .08)], [(.4, .24), (.64, .24), (.68, .04), (.4, -.08), (0, -.12), (-.5, -.1)], [(.62, .0), (.86, -.06), (1.1, .02)]): cv2.polylines(a, [q(spl(p))], False, c, max(3, int(9 * s * S * .5)), cv2.LINE_AA)
def cranes(W=3.4, H=1.7):
    S = 2; w, h = int(W * K * S), int(H * K * S); a = np.zeros((h, w, 3), np.uint8); a[:] = bgr('#9fcbb5'); rng = np.random.default_rng(9)
    for x, y, s, f in ((.7, .62, .34, 0), (1.62, 1.0, .4, 0), (2.6, .56, .36, 0)): crane(a, x, y, s, f, S)
    for x, y, s in ((.35, 1.15, .24), (1.05, 1.42, .2), (1.18, .3, .2), (2.05, .42, .22), (2.3, 1.38, .26), (3.05, 1.08, .24), (3.1, .24, .18), (.25, .28, .16)): cloud(a, x, y, s, S)
    return cv2.resize(a, (w // S, h // S), interpolation=cv2.INTER_AREA), W, H
if __name__ == '__main__': cv2.imwrite('/tmp/w/d.png', dancheong()[0]); cv2.imwrite('/tmp/w/c.png', cranes()[0])
