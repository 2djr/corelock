# 반 대항전 운동장의 하늘: 부딪치러 다가오는 두 세계(public/art/yard-worlds.webp, 2048x1024)와 하늘의 틈(yard-rift.webp, 512x1024).
# 두 세계는 같은 땅 모양을 거울로 뒤집어 색만 바꾼다: 어느 반의 세계도 더 크거나 더 멋지지 않다. 실행: python3 tools/yard_worlds.py
import numpy as np
from PIL import Image
N = 1024
def noise(x, y, z, seed):  # 3차원 값 잡음(이음매 없이 구 위에 얹는다)
    def h(i, j, k):
        v = np.sin(i * 127.1 + j * 311.7 + k * 74.7 + seed * 53.3) * 43758.5453
        return v - np.floor(v)
    i, j, k = np.floor(x), np.floor(y), np.floor(z)
    f = [t - np.floor(t) for t in (x, y, z)]
    u, v, w = [t * t * t * (t * (t * 6 - 15) + 10) for t in f]
    m = lambda a, b, t: a + (b - a) * t
    return m(m(m(h(i, j, k), h(i+1, j, k), u), m(h(i, j+1, k), h(i+1, j+1, k), u), v), m(m(h(i, j, k+1), h(i+1, j, k+1), u), m(h(i, j+1, k+1), h(i+1, j+1, k+1), u), v), w)
def fbm(p, f, n, seed):
    s = a = 0; g = .5
    for o in range(n):  # 겹마다 축을 돌려 네모난 자국을 없앤다
        s = s + g * noise(p[0] * f + o * 7.3, p[1] * f + o * 3.1, p[2] * f, seed + o); a += g; g *= .53; f *= 2.03
        p = (.6 * p[0] - .64 * p[1] + .48 * p[2], .8 * p[0] + .48 * p[1] - .36 * p[2], .8 * p[1] * .75 + .8 * p[2])
    return s / a
def ridge(p, f, n, seed):  # 갈라진 금
    s = a = 0; g = .5
    for o in range(n): s = s + g * (1 - np.abs(2 * noise(p[0] * f, p[1] * f, p[2] * f + o * 5, seed + o) - 1)); a += g; g *= .5; f *= 2.1
    return s / a
st = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
hx = lambda c: np.array([int(c[i:i+2], 16) / 255 for i in (1, 3, 5)]) ** 2.2
mix = lambda a, b, t: a + (b - a) * t[..., None]
yy, xx = np.mgrid[0:N, 0:N]; R0 = .9  # 원반 둘레의 .1은 대기의 빛
u, v = (xx + .5) / N * 2 - 1, 1 - (yy + .5) / N * 2; u, v = u / R0, v / R0
r = np.hypot(u, v); q = np.clip(r, 0, .9995); z = np.sqrt(1 - q * q); s = np.where(r > .9995, .9995 / np.maximum(r, 1e-6), 1); P = (u * s, v * s, z)
W = [fbm(P, 2.2, 4, k) - .5 for k in (40, 50, 60)]; Q = tuple(P[i] + W[i] * .5 for i in range(3))
land = fbm(Q, 1.7, 9, 3); hill = fbm(Q, 6, 7, 11); W2 = tuple(P[i] + W[(i + 1) % 3] * 1.1 for i in range(3)); cloud = fbm((W2[0], W2[1] * 1.9, W2[2]), 2.6, 9, 23)
isl = st(.5, .515, land); coast = st(.47, .505, land) * (1 - isl); cl = st(.52, .68, cloud) * .92; shade = st(.52, .68, np.roll(cloud, (5, -7), (0, 1))) * .4
relief = np.clip((hill - np.roll(hill, (2, 2), (0, 1))) * 9, -.5, .5)
face = np.clip(u, -1, 1)  # 오른쪽이 부딪치는 쪽(왼쪽 세계 기준)
crk = ridge(Q, 2.3, 4, 71); near = st(-.15, .95, face); vein = st(.865 - .06 * near, .93 - .04 * near, crk) * near; halo = st(.7, .92, crk) * near ** 1.5
lit = np.clip(P[0] * .62 + P[1] * .42 + P[2] * .5, 0, 1); lum = .1 + 1.05 * lit ** .85
town = st(.62, .8, noise(P[0] * 90, P[1] * 90, P[2] * 90, 5)) * st(.5, .62, fbm(P, 9, 3, 88)) * isl * (1 - st(.12, .4, lit))
def world(sea, shore, low, high, snow, cloudc, glow, core, air):
    c = mix(np.broadcast_to(hx(sea), (N, N, 3)), hx(shore), coast * .8); g = mix(np.broadcast_to(hx(low), (N, N, 3)), hx(high), st(.4, .62, hill)); g = mix(g, hx(snow), st(.66, .74, hill)); g = g * (1 + relief)[..., None]
    c = mix(c, g, isl) * (1 - shade)[..., None]; c = mix(c, hx(cloudc), cl); c = c * lum[..., None]
    c = c + hx('#ffd98a') * (town * (1 - cl) * 1.4)[..., None]
    rim = (1 - z) ** 2.6; c = c + hx(air) * (rim * (.35 + 1.1 * lit))[..., None]
    c = c * (1 - .55 * halo * (1 - vein))[..., None] + hx(glow) * (halo * .75 + vein * 1.7)[..., None] + hx(core) * (vein ** 3 * 1.8)[..., None]
    a = np.clip((1 - r) * N * R0 / 2 / 1.4 + .5, 0, 1); out = np.exp(-np.maximum(0, r - 1) / .03) * st(1.105, 1.0, r) * (.3 + .7 * st(-1, 1, face))
    rgb = c * a[..., None] + hx(air) * ((1 - a) * 1.15)[..., None]; al = np.clip(a + (1 - a) * out * .9, 0, 1)
    rgb = rgb / (1 + rgb * .22); return np.dstack([np.clip(rgb, 0, 1) ** (1 / 2.2), al])
A = world('#2b1412', '#ff7a1f', '#7a3f1c', '#d8a258', '#fff0d0', '#ffdfb0', '#ff7a1f', '#fff2c0', '#ffa75e')  # 대항전 영상과 같은 세계: 검은 바위와 주황 용암, 금빛 구름
B = world('#0c4a66', '#35b8b4', '#1f7a68', '#7cc79a', '#eafff6', '#e2fbff', '#19d3e6', '#e8ffff', '#5fe6f2')[:, ::-1]
Image.fromarray((np.hstack([A, B]) * 255 + .5).astype('uint8'), 'RGBA').save('public/art/yard-worlds.webp', quality=84, alpha_quality=90, method=6)
# 하늘의 틈: 가운데가 하얗고 왼쪽은 주황, 오른쪽은 청록. 번개처럼 꺾이고 옆으로 잔금이 뻗는다
h, w = 1024, 512; yy, xx = np.mgrid[0:h, 0:w]; X = (xx + .5) / w * 2 - 1; Y = yy / h; zz = np.zeros_like(X)
c = (fbm((Y * 5, zz, zz), 1, 6, 9) - .5) * .42; d = X - c; wd = .012 + .05 * fbm((Y * 9, zz + 3, zz), 1, 4, 19) * (1 - Y) ** .3; core = np.exp(-(d / wd) ** 2); hal = np.exp(-np.abs(d) / .13) * .85
br = ridge((X * 1.5 + c, Y * 5, zz), 1.6, 4, 31); br = st(.86, .95, br) * np.exp(-np.abs(d) / .3); edge = st(1, .6, np.abs(X)) * st(0, .1, Y)
i = np.clip(core + hal * .7 + br * .9, 0, 1) * edge; side = np.where(d < 0, 1., 0.); side = st(.03, -.03, d); col = mix(np.broadcast_to(hx('#19d3e6'), (h, w, 3)), hx('#ff7a1f'), side); col = mix(col, np.ones(3), np.clip(core * 1.1 + br * .35, 0, 1))
Image.fromarray((np.dstack([np.clip(col, 0, 1) ** (1 / 2.2), i]) * 255 + .5).astype('uint8'), 'RGBA').save('public/art/yard-rift.webp', quality=82, alpha_quality=88, method=6)
