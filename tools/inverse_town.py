# 거꾸로 매달린 도시: 초록 배경 그림에서 초록을 빼고 public/art/gun-inversetown.webp로. 쓰는 법: python3 tools/inverse_town.py 그림.png
import sys
import numpy as np
from PIL import Image, ImageFilter
a = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(float) / 255; a = a[:int(len(a) * .905)]
r, g, b = a[..., 0], a[..., 1], a[..., 2]; m = np.maximum(r, b); k = np.clip(1 - (g - m) / .55, 0, 1); a[..., 1] = np.minimum(g, m * .95)
c = a / np.maximum(k, .05)[..., None]; w = k > .9; flat = a[w].mean(0); c[~w] = np.where(k[~w, None] > .35, np.clip(c[~w], 0, 1), flat); c = np.where(k[..., None] > .35, np.minimum(c, 1), flat)
im = Image.fromarray((np.dstack([c, k]) * 255).astype('uint8'), 'RGBA').resize((1024, 512), Image.LANCZOS); im.save('public/art/gun-inversetown.webp', quality=74, alpha_quality=80, method=6)
