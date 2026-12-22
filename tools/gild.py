# 불새의 그림을 금빛 봉황으로 다시 칠한다: python3 tools/gild.py → public/art/form-jade.webp
import colorsys, numpy as np
from PIL import Image
a = np.asarray(Image.open('public/art/form-bird.webp').convert('RGB')).astype(float) / 255
H, W, _ = a.shape; v = a.max(2); lum = a @ [.35, .5, .15]
def ramp(t, stops): t = np.clip(t, 0, 1); return np.stack([np.interp(t, [s[0] for s in stops], [s[1][c] for s in stops]) for c in range(3)], 2)
gold = ramp(lum * 1.25, [(0, (.1, .05, .02)), (.2, (.46, .26, .07)), (.42, (.84, .57, .2)), (.7, (1, .82, .44)), (1, (1, .96, .8))])
jade = ramp(lum * 1.3, [(0, (.01, .1, .08)), (.25, (.03, .36, .27)), (.5, (.14, .68, .5)), (.8, (.6, .95, .76)), (1, (1, 1, .9))])
y, x = np.mgrid[0:H, 0:W]; k = np.zeros((H, W)); fe = (y >= 648) & (y < 972); u = np.where(y < 860, (x % 512) / 512, x / 1024)  # 깃: 뿌리는 금, 끝은 비취
k[fe] = np.clip((u[fe] - .42) / .34, 0, 1)
shaft = np.zeros((H, W))
for c in (699, 807, 915): shaft = np.maximum(shaft, np.clip(1 - abs(y - c) / 5, 0, 1))
k *= 1 - shaft; o = gold * (1 - k[..., None]) + jade * k[..., None]
keep = (v < .13) | (a.min(2) > .93); o[keep] = a[keep]
Image.fromarray((o * 255).clip(0, 255).astype('uint8')).save('public/art/form-jade.webp', quality=88, method=6)
