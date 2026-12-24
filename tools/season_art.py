"""시즌 1 그림을 만든다: public/art/season-*.webp
- season-<캐릭터>: art/full-*.webp에서 종이를 지운 전신(투명 배경)
- season-<맵>, season-core: art/intro 그림을 예고 영상과 이야기에 쓸 크기로 줄인 것
- season-key: 첫 화면(art/6.webp를 정전된 밤과 코어의 빛기둥으로 다시 칠한 것), season-cliff와 season-beam: 볼트가 없는 왼쪽 풍경(빛기둥이 솟기 전과 뒤)
필요한 것: numpy pillow scipy onnxruntime, 그리고 배경 지우는 모델 둘(github.com/danielgatis/rembg 릴리스의 isnet-anime.onnx, isnet-general-use.onnx)
python3 tools/season_art.py <모델이 있는 폴더>"""
import os, sys
import numpy as np, onnxruntime as ort
from PIL import Image
from scipy import ndimage as ndi

ART = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'art')
NET = {k: ort.InferenceSession(f'{sys.argv[1]}/isnet-{k}.onnx', providers=['CPUExecutionProvider']) for k in ('anime', 'general-use')}
ANIME = {'frost', 'ratchet'}  # 얼음벽과 배경 줄무늬는 이쪽 모델이 더 깨끗하다
LEAD = {'ember', 'warden', 'blink', 'sona'}  # 예고 영상에서 크게 나온다
arr = lambda im: np.asarray(im).astype(np.float32) / 255
pic = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8))


def mask(im, net):
    n = 1024; r = n / max(im.size); q = im.resize((round(im.width * r), round(im.height * r)), Image.LANCZOS)
    c = Image.new('RGB', (n, n), (250, 238, 220)); ox, oy = (n - q.width) // 2, (n - q.height) // 2; c.paste(q, (ox, oy))
    a = arr(c) - (np.array([.485, .456, .406], np.float32) if net == 'anime' else .5); s = NET[net]
    o = s.run(None, {s.get_inputs()[0].name: a.transpose(2, 0, 1)[None].astype(np.float32)})[0][0, 0]
    return arr(pic((o - o.min()) / (o.max() - o.min())).crop((ox, oy, ox + q.width, oy + q.height)).resize(im.size, Image.LANCZOS))


def figure(name):
    im = Image.open(f'{ART}/full-{name}.webp').convert('RGB'); a = arr(im)
    m = np.clip((mask(im, 'anime' if name in ANIME else 'general-use') - .12) / .8, 0, 1)
    paper = np.array([.98, .94, .87], np.float32)
    f = np.clip((a - (1 - m[..., None]) * paper) / np.maximum(m[..., None], .25), 0, 1)  # 가장자리에 밴 종이색을 뺀다
    f[m < .02] = 0; out = pic(np.dstack([f, m])); box = out.getchannel('A').point(lambda v: 255 * (v > 20)).getbbox(); out = out.crop((0, 0, out.width, box[3]))
    if name not in LEAD: out = out.resize((round(out.width * .76), round(out.height * .76)), Image.LANCZOS)
    out.save(f'{ART}/season-{name}.webp', quality=80, alpha_quality=80, method=6)


def key():
    im = Image.open(f'{ART}/6.webp').convert('RGB'); a = arr(im); H, W = a.shape[:2]; y, x = np.mgrid[:H, :W].astype(np.float32); rng = np.random.default_rng(1)
    m = np.clip((mask(im, 'anime') - .1) / .8, 0, 1); al = m[..., None]
    lum = a @ np.array([.3, .59, .11], np.float32); warm = np.clip(a[..., 0] - a[..., 2] - .12, 0, 1)[..., None]
    night = (lum[..., None] ** 1.35) * np.array([.2, .4, .6], np.float32) * .95 + np.array([.008, .02, .04], np.float32)  # 불 꺼진 밤
    night += warm * np.array([.9, .42, .12], np.float32) * .55 * (x < 700)[..., None]
    bx, by = 748, 452  # 둥근 승강장에서 빛기둥이 솟는다
    noise = ndi.gaussian_filter(rng.standard_normal((H, W)), (60, 5)); noise /= np.abs(noise).max()
    d = np.abs(x - bx) / (1 + .25 * np.clip((by - y) / by, 0, 1)); up = np.clip((by + 8 - y) / 16, 0, 1)
    beam = (np.exp(-(d / 7) ** 2) * 1.5 + np.exp(-(d / 24) ** 2) * (.62 + .5 * noise) + np.exp(-d / 80) * .3) * up
    glow = np.exp(-np.hypot(x - bx, (y - by) * 2.2) / 95) * 1.1 + np.exp(-np.hypot(x - bx, (y - 40) * 1.5) / 330) * (.2 + lum * 1.25) * np.clip((by + 260 - y) / 260, 0, 1)  # 승강장 둘레와 구름
    sea = np.exp(-np.abs(x - bx) / 60) * np.clip((y - by) / 30, 0, 1) * np.exp(-np.clip(y - by, 0, None) / 130) * (.15 + lum * 1.6)
    light = (beam + glow * .75 + sea * .8)[..., None]
    back = 1 - (1 - np.clip(night, 0, 1)) * np.exp(-light * np.array([.32, 1.05, 1.12], np.float32)) * (1 - np.clip(beam, 0, 1)[..., None] * np.array([.55, .9, .92], np.float32))
    body = a ** 1.18 * np.array([.8, .8, .92], np.float32)  # 볼트는 또렷하게 두고 왼쪽 가장자리에만 코어 빛을 받는다
    edge = np.clip(ndi.gaussian_filter(m, 1.2) - np.roll(ndi.gaussian_filter(m, 5), 9, 1), 0, 1) * m
    body += edge[..., None] * np.array([.25, 1.0, .98], np.float32) * (1.15 * np.exp(-np.clip(x - 700, 0, None) / 520))[..., None]
    pic(back * (1 - al) + body * al).save(f'{ART}/season-key.webp', quality=84, method=6)
    for n, b in ('cliff', np.clip(night, 0, 1)), ('beam', back): pic(b).crop((0, 0, 980, 551)).resize((1280, 720), Image.LANCZOS).save(f'{ART}/season-{n}.webp', quality=80, method=6)


if __name__ == '__main__':
    for f in sorted(os.listdir(ART)):
        if f.startswith('full-'): figure(f[5:-5])
    for m in ('depot', 'cross', 'garden', 'harbor', 'summit', 'mill', 'park', 'tower', 'market', 'isle', 'lobby'):
        Image.open(f'{ART}/intro/{m}.webp').convert('RGB').resize((1280, 720), Image.LANCZOS).save(f'{ART}/season-{"core" if m == "lobby" else m}.webp', quality=74, method=6)
    key()
