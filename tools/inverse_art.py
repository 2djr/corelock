# 시즌 2 샷건 "인버스"의 그림. 원본은 Figma로 그린 그림과 하늘 사진(docs/skins/inverse): python3 tools/inverse_art.py
# 마무리: gun-inverse.webp(위 절반 노을 하늘, 아래 절반 밤하늘), gun-inverse-n.webp(고딕 벽 2x2칸, 창문의 따뜻한 색이 곧 불빛)
# 총: gun-inverse-s.webp(유리 몸통에 비치는 하늘, 위 절반 노을, 아래 절반 밤). 총의 나머지 그림은 inverse_wall.py와 inverse_city.py가 굽고 inverse_pack.py가 묶는다
from PIL import Image
import numpy as np, os
R = os.path.join(os.path.dirname(__file__), '..'); D = R + '/docs/skins/inverse/'; O = R + '/public/art/'
def wrap(im, n=64):  # 왼쪽과 오른쪽 끝을 섞어 이음매를 없앤다
    a = np.asarray(im.convert('RGB')).astype(float); w = a.shape[1]; k = np.linspace(0, 1, n)[None, :, None]
    a[:, :n] = a[:, :n] * k + a[:, w - n:] * (1 - k); return Image.fromarray(a[:, :w - n].astype('uint8'))
def half(im, night=0):  # 사진(Poly Haven CC0)의 수평선 위 하늘을 위쪽에, 뒤집어 어둡게 한 것을 아래쪽(구름 바다)에
    a = np.asarray(wrap(im, 220).resize((1024, 256), Image.LANCZOS)).astype(float) / 255; l = (a @ [.35, .5, .15])[..., None]
    f = l - .75 * l.mean(1, keepdims=True); q = np.linspace(0, 1, 65); f = np.interp(f, np.quantile(f, q), q); a *= (.12 + .88 * (.75 * f + .25 * l / l.max()) ** 1.3) / (l + .03)  # 수평선만 하얗게 뜨지 않게 밝기를 고르게 펴서 구름이 보이게
    if night:  # 낮 하늘을 달밤으로: 파란 하늘은 검게, 구름의 밝은 가장자리만 남기고 별을 뿌린다
        r = a[..., :1] / (a[..., 2:] + .02); L = (a @ [.35, .5, .15])[..., None]; c = np.clip((r - .5) / .4, 0, 1) * np.clip((L - .3) / .65, 0, 1) ** 1.2; g = np.linspace(0, 1, 256)[:, None, None] ** 4; a = c * [.6, .74, 1.] + np.array([.02, .05, .17]) + g * [.06, .14, .34]
        R = np.random.default_rng(7); y, x = R.integers(0, 190, 420), R.integers(0, 1024, 420); a[y, x] += (R.random(420) ** 3 * (1 - c[y, x, 0]).clip(0, 1))[:, None] * [.9, .95, 1.]
    d = a[::-1] * np.linspace(.9, .35, 256)[:, None, None]; return Image.fromarray((np.concatenate([a, d]).clip(0, 1) * 255).astype('uint8'))
sky = Image.new('RGB', (1024, 1024))
for i, n in enumerate(['dawn', 'night']): sky.paste(wrap(Image.open(D + n + '.jpg')).resize((1024, 512), Image.LANCZOS), (0, 512 * i))
sky.save(O + 'gun-inverse.webp', quality=80, method=6)
Image.open(D + 'wall.jpg').convert('RGB').crop((0, 0, 512, 512)).save(O + 'gun-inverse-n.webp', quality=84, method=6)  # 2x2칸이면 되풀이된다
for i, n in enumerate(['sky-dusk', 'sky-day']): sky.paste(half(Image.open(D + n + '.jpg'), i), (0, 512 * i))
sky.save(O + 'gun-inverse-s.webp', quality=80, method=6)
