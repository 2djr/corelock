"""시즌 2 화면 배경을 만든다: public/art/season2-{key,in,room}.webp
key 첫 화면과 로그인, in 안쪽 화면(미리 흐려 두어 화면이 흐림을 계산하지 않는다), room 방 참여와 대기방
필요한 것: numpy pillow. python3 tools/season2_art.py <원화 폴더: 시즌-2-분위기.png, 매달린-도시.png, 켜진-창문.png>"""
import os, sys
import numpy as np
from PIL import Image, ImageFilter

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
