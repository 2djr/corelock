"""반 대항전 배너 세 장: 새로 그리지 않고 있던 그림(참가자 배너, 시즌 2 축제, 시상대)을 다시 맞춘다
pip install pillow numpy;  python3 tools/classbanners.py Pretendard-Black.otf [나갈 폴더]"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'art'); OUT = sys.argv[2] if len(sys.argv) > 2 else A
im = lambda n: Image.open(os.path.join(A, n + '.webp')).convert('RGB')
FIRE, BOLT = ((26, 7, 4), (255, 112, 24), (255, 232, 190)), ((3, 14, 26), (20, 196, 222), (222, 253, 255))  # 6-2, 5-2: 어두운 곳, 중간, 밝은 곳

def tone(a, c, k=.86):  # 밝기는 그대로 두고 색만 한 반의 색으로
    a = np.asarray(a).astype(float); l = (a @ [.3, .5, .2]) / 255; q = np.stack([np.interp(l, (0, .5, 1), [v[i] for v in c]) for i in range(3)], -1)
    return a * (1 - k) + q * k
def text(a, s, x, y, h, box, fill, ink='white'):  # box를 둘레 색으로 지우고 기울인 글자를 쓴다
    if box: g = Image.new('L', a.size); ImageDraw.Draw(g).polygon(box, fill=255); a.paste(fill, mask=g.filter(ImageFilter.GaussianBlur(.7)))
    f = ImageFont.truetype(sys.argv[1], h * 8); w = int(f.getlength(s)); t = Image.new('L', (w + h * 4, h * 10)); ImageDraw.Draw(t).text((h * 3, 0), s, 255, f)
    t = t.transform(t.size, Image.AFFINE, (1, .2, 0, 0, 1, 0)); t = t.crop(t.getbbox()); t = t.resize((round(t.width * h * .73 / t.height), round(h * .73)), Image.LANCZOS)
    a.paste(ink, (round(x - t.width / 2), round(y - t.height / 2)), t)
def dim(a, lo=.35, to=.5): t = np.clip(np.linspace(0, 1, 800) / to, 0, 1); return a * (lo + (1 - lo) * t * t * (3 - 2 * t))[None, :, None]
def save(n, a): Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).filter(ImageFilter.UnsharpMask(1, 40, 2)).save(os.path.join(OUT, 'card-' + n + '.webp'), quality=88, method=6)

# 참가: 같은 무대의 두 문장이 마주 선다
def crest(s, c):
    a = im('card-together'); text(a, s, 567, 121, 40, [(566, 69), (614, 94), (614, 149), (567, 174), (521, 149), (521, 94)], (8, 14, 74))
    text(a, s, 754, 54, 22, [(730, 40), (775, 40), (775, 68), (730, 68)], (24, 62, 142)); a = np.asarray(a).astype(float) / 255; return tone(a ** 1.25 * 255, c)
R = np.random.RandomState(62); mid = 530 + np.interp(np.arange(250), np.linspace(0, 249, 15), R.uniform(-13, 13, 15)) + (125 - np.arange(250)) * .16  # 두 반이 부딪히는 금
d = np.arange(800)[None] - mid[:, None]
two = np.where(d[..., None] < 0, np.roll(crest('6-2', FIRE), -162, 1), np.roll(crest('5-2', BOLT), 86, 1))  # 문장 가운데를 405, 653으로 옮긴다(왼쪽은 이름 자리)
two *= (1 - .55 * np.exp(-np.abs(d) / 40))[..., None]; g = np.abs(d)
two += (np.exp(-g / 1.6) * 330)[..., None] + np.exp(-g / 13)[..., None] * np.where(d[..., None] < 0, (255, 120, 30), (30, 200, 240)) * .95
save('classduel', dim(two, .3, .42))

# 승리: 축제의 밤
a = np.asarray(im('season2-newyear').crop((150, 8, 1280, 361)).resize((800, 250), Image.LANCZOS)).astype(float); m = a.mean(2, keepdims=True); a = (m + (a - m) * 1.25) * 1.12
save('classwin', dim(a, .4, .45))

# 패배: 비어 있는 시상대. 다음에 설 자리
b = im('fin-championstill'); text(b, '5-2', 697, 223, 30, [(664, 206), (727, 206), (727, 240), (664, 240)], (9, 24, 70), (120, 214, 255))
b = b.crop((0, 130, 1024, 450)).resize((800, 250), Image.LANCZOS); a = np.asarray(b); b = np.concatenate([a[:, :110][:, ::-1], a[:, :690]], 1); x = np.linspace(0, 1, 800)[None, :, None]
warm = tone(b, ((22, 8, 24), (226, 104, 58), (255, 236, 200)), .8); cool = tone(b, ((8, 10, 34), (70, 96, 176), (214, 236, 255)), .75); k = np.exp(-((x - .655) / .2) ** 2)
save('classagain', dim((cool * (1 - k) + warm * k) * (1 + .5 * k), .45, .32))
