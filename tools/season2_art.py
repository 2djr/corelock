"""시즌 2 그림을 만든다: public/art/season2-*.webp
key 첫 화면과 로그인, in 안쪽 화면(미리 흐려 두어 화면이 흐림을 계산하지 않는다), room 방 참여와 대기방, newyear carousel sea dinner door window(이야기와 예고 영상), city 맵 하늘에 매달린 도시(투명 배경)
dawn(0번 전신)은 tools/season3_art.py가 만드는 season3-dawn과 같은 그림이다
필요한 것: numpy pillow scipy. python3 tools/season2_art.py <원화 폴더: 시즌-2-분위기, 매달린-도시, 켜진-창문, 새해-3초, 회전목마, 내려오는-하늘, 멈춘-저녁, 하늘의-문>"""
import os, sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as ndi

ART = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'art')
arr = lambda im: np.asarray(im).astype(np.float32) / 255
pic = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8))
key, city, room = (Image.open(f'{sys.argv[1]}/{n}.png').convert('RGB') for n in ('시즌-2-분위기', '매달린-도시', '켜진-창문'))
save = lambda im, n, q: im.save(f'{ART}/season2-{n}.webp', quality=q, method=6)
W, H = key.size; y, x = np.mgrid[:H, :W].astype(np.float32); y /= H; x /= W

save(key, 'key', 78)

base = arr(key.filter(ImageFilter.GaussianBlur(60)))
ink = np.array([.062, .064, .108], np.float32)
glow = np.exp(-(((x - .72) / .42) ** 2 + ((y - .16) / .5) ** 2))[..., None]  # 노을은 오른쪽 위에만 남긴다
a = ink * (1 - .1 * y[..., None]) + base * (.05 + .42 * glow)
c = arr(city); green = np.clip((c[..., 1] - np.maximum(c[..., 0], c[..., 2])) * 4, 0, 1)
m = arr(pic(1 - green).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(.7)))
c[..., 1] = np.minimum(c[..., 1], np.maximum(c[..., 0], c[..., 2]))
k = .62; w, h = round(W * k), round(H * k)  # 도시를 작게 줄여 좌우로 두 번 매단다
layer = np.zeros((H, W, 4), np.float32); small = arr(pic(np.dstack([c, m])).resize((w, h), Image.LANCZOS))
for ox, flip, s in ((W - w + 40, False, 1.), (-90, True, .55)):
    t = small[:, ::-1] if flip else small; t = t.copy(); t[..., 3] *= s
    x0, x1 = max(0, ox), min(W, ox + w); part = t[:, x0 - ox:x1 - ox]; at = layer[:h, x0:x1]; on = part[..., 3] > at[..., 3]; at[on] = part[on]
al = (layer[..., 3] * np.clip(1.1 - y * 1.5, 0, 1) * .8)[..., None]
save(pic(a * (1 - al) + (layer[..., :3] * .34 + ink * .5) * al), 'in', 74)

r = arr(room); v = np.clip(1.15 - ((x - .5) / .75) ** 2 - ((y - .45) / .8) ** 2, .45, 1)[..., None]
save(pic(r * v), 'room', 74)

for n, f in ('newyear', '새해-3초'), ('carousel', '회전목마'), ('sea', '내려오는-하늘'), ('dinner', '멈춘-저녁'), ('door', '하늘의-문'), ('window', '켜진-창문'): save(Image.open(f'{sys.argv[1]}/{f}.png').convert('RGB').resize((1280, 720), Image.LANCZOS), n, 74)

# 맵 하늘의 도시: 밝은 노을 앞에서 또렷하게 짙은 자줏빛 돌로, 불 켜진 창문과 시계판은 노랗게. 위와 옆은 구름 속으로
c = arr(city); c[..., 1] = np.minimum(c[..., 1], np.maximum(c[..., 0], c[..., 2])); lum = c.mean(-1, keepdims=True); lit = np.clip((c[..., :1] - c[..., 2:] - .22) * 4, 0, 1)
c = (lum * np.array([.78, .5, .74], np.float32) * .8 + np.array([.05, .03, .075], np.float32)) * (1 - lit) + np.clip(c * np.array([1.5, 1.25, .95], np.float32), 0, 1) * lit
yy, xx = np.mgrid[:H, :W].astype(np.float32); halo = np.exp(-(np.hypot(xx - 785, yy - 305) / 60) ** 2)
c += halo[..., None] * np.array([1, .72, .42], np.float32) * .55; m = np.maximum(m, halo * .5)
n = ndi.gaussian_filter(np.random.default_rng(2).standard_normal((H, W)), 34); n /= np.abs(n).max(); m *= np.clip((yy + n * 90) / 90, 0, 1) * np.clip(np.minimum(xx, W - xx) / 170 + n * .5, 0, 1)
pic(np.dstack([c, m])).resize((1024, 576), Image.LANCZOS).save(f'{ART}/season2-city.webp', quality=80, alpha_quality=80, method=6)
