"""배너 59~76, 321~327번: 새로 그리지 않고 전에 만든 그림(맵 소개, 스킨 원화, 마무리 배경)에서 800x250으로 잘라 쓴다(재혁 2026-12-26)
pip install pillow numpy scipy rembg onnxruntime;  python3 tools/banners25.py"""
import os
import numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import gaussian_filter
from rembg import new_session, remove
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); A, S, N = 'public/art/', 'docs/skins/corelock-16/art/', 'docs/skins/new-6/'
# 총이나 주인공이 잘리지 않게(재혁 2026-12-26 "사진이 중요한 부분을 짜르네", "특히 총을") 원화에서 총을 떼어, 총을 지운 같은 원화의 배경 위에 총구부터 개머리판까지 줄여 놓는다.
# 게임이 배너를 1.07배까지 키우므로 양옆 38, 위아래 8 안쪽에 총이 있어야 한다. 배너 열쇠: (원본, 원본에서 쓸 높이, 겹치는 빛)
GUN = {
    'gorgon': (N + '1-medusa.png', 554, 1), 'ironeater': (N + '2-ironeater.png', 572, 1), 'nightexpress': (N + '3-nightexpress.png', 590, 1), 'venom': (S + '06-venom-strike.png', 533, 1), 'organ': (S + '07-grand-organ.png', 581, 1),
    'stitches': (N + '5-stitches.png', 572, 1), 'redline': (N + '4-redline.png', 545, 1), 'claw': (S + '14-claw-machine.png', 542, 0), 'vending': (S + '10-vending-rush.png', 548, 0), 'kickflip': (S + '15-kickflip.png', 545, 0),
    'genesis': (S + '16-genesis-lab.png', 556, 0), 'honey': (S + '12-honeycomb.png', 514, 0), 'finalcut': (S + '13-final-cut.png', 517, 1), 'strike': (S + '11-strike-ten.png', 544, 1), 'relic': (S + '08-lost-relic.png', 520, 1),
}
VIEW = {'eclipse': (A + 'fin-moonstill.webp', 1), 'reaper': (A + 'fin-requiemstill.webp', 1)}  # 통째로 줄여 오른쪽에 놓고, 왼쪽은 원본의 왼쪽 끝을 거울처럼 이어 붙인다
# 장소 그림은 너비를 다 쓰고 위아래만 자른다: (원본, 위, 겹치는 빛)
WIDE = {'classroom': (A + 'fin-graduationstill.webp', 120, 0), 'summit': (A + 'intro/summit.webp', 180, 0), 'cross': (A + 'intro/cross.webp', 160, 0), 'harbor': (A + 'intro/harbor.webp', 180, 0), 'garden': (A + 'intro/garden.webp', 160, 0), 'depot': (A + 'intro/depot.webp', 120, 1), 'swordgrave': (A + 'form-swordgrave.webp', 90, 1), 'spiral': (A + 'fin-syncstill.webp', 20, 1)}

def spread(a, m):  # m이 0인 곳을 가까운 그림 색으로 부드럽게 채운다
    out, w = np.zeros_like(a), np.zeros(m.shape)
    for r in (3, 8, 20, 60):
        k = gaussian_filter(m, r); f = np.stack([gaussian_filter(a[..., c] * m, r) for c in range(3)], 2) / np.maximum(k, 1e-6)[..., None]
        q = (1 - w) * (np.clip(k * 3, 0, 1) if r < 60 else 1); out += f * q[..., None]; w += q
    s = np.clip(gaussian_filter(m, 3) * 2 - 1, 0, 1)[..., None]
    return a * s + out * (1 - s)

ses = new_session('isnet-general-use')
def gun(f, bot):
    im = Image.open(os.path.join(ROOT, f)).convert('RGB').crop((0, 0, 1536, bot))
    al = np.clip((np.asarray(remove(im, session=ses, only_mask=True)) / 255 - .1) * 3, 0, 1); al[:, 1520:] = 0
    h = round(800 * bot / 1536); m = 1 - np.asarray(Image.fromarray((al * 255).astype(np.uint8)).resize((800, h))) / 255; m = (gaussian_filter(m, 3) > .985).astype(float); m[:54, :324] = 0  # 왼쪽 위는 제목 글자
    y = (h - 250) // 2; bg = gaussian_filter(spread(np.asarray(im.resize((800, h), Image.LANCZOS)).astype(float), m), (1.2, 1.2, 0))[y:y + 250]
    ys, xs = np.where(al > .5); b = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1); k = min(522 / (b[2] - b[0]), 200 / (b[3] - b[1])); w, h = round((b[2] - b[0]) * k), round((b[3] - b[1]) * k)
    x, y = 762 - w, round(112 - h / 2); assert x >= 38 and y >= 8 and y + h <= 242, f
    c = Image.fromarray(bg.clip(0, 255).astype(np.uint8)); sh = Image.new('L', (800, 250)); g = Image.fromarray((al * 255).astype(np.uint8)).crop(b).resize((w, h), Image.LANCZOS)
    sh.paste(g, (x, y + 6)); c.paste((0, 0, 0), (0, 0), sh.filter(ImageFilter.GaussianBlur(9)).point(lambda v: v * .55)); c.paste(im.crop(b).resize((w, h), Image.LANCZOS), (x, y), g)
    return c

def view(f):
    a = np.asarray(Image.open(os.path.join(ROOT, f)).convert('RGB').resize((500, 250), Image.LANCZOS)); e = a[:, :75]
    return Image.fromarray(np.concatenate([e, e[:, ::-1]] * 2 + [a], 1))

def wide(f, y):
    im = Image.open(os.path.join(ROOT, f)).convert('RGB'); im = im.crop((0, y, im.width, y + round(im.width / 3.2))).resize((800, 250), Image.LANCZOS)
    return Image.fromarray((np.asarray(im) * (.42 + .58 * np.clip(np.linspace(0, 1, 800) / .5, 0, 1))[None, :, None]).astype(np.uint8))  # 왼쪽은 칭호와 이름 자리라 어둡게

ALL = {n: (gun(f, b), g) for n, (f, b, g) in GUN.items()} | {n: (view(f), g) for n, (f, g) in VIEW.items()} | {n: (wide(f, y), g) for n, (f, y, g) in WIDE.items()}
for n, (im, glow) in ALL.items():
    im = im.filter(ImageFilter.UnsharpMask(1, 45, 2)); out = os.path.join(ROOT, A, 'card-' + n); im.save(out + '.webp', quality=86, method=6)
    if not glow: continue
    c = np.asarray(im.resize((400, 125), Image.LANCZOS)).astype(np.float32) / 255; q = c * np.clip((c.max(2) - .66) / .34, 0, 1)[..., None] ** 1.3
    q = sum(gaussian_filter(q, (r, r, 0)) * k for r, k in ((1.2, .8), (6, .8), (17, .6))); al = np.clip(q.max(2), 0, .72)
    Image.fromarray((np.dstack([np.clip(q / np.maximum(q.max(2, keepdims=True), 1e-3), 0, 1) * .6 + .4, al]) * 255).astype(np.uint8)).save(out + '-b.webp', quality=80, method=6)
