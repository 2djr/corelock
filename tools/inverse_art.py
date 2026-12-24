# 시즌 2 샷건 "인버스"의 그림 두 장. 원본은 Figma로 그린 그림(docs/skins/inverse): python3 tools/inverse_art.py
# gun-inverse.webp: 위 절반 노을 하늘, 아래 절반 밤하늘(거울 유리 속 세상). gun-inverse-n.webp: 고딕 벽 2x2칸(창문의 따뜻한 색이 곧 불빛)
from PIL import Image
import numpy as np, os
R = os.path.join(os.path.dirname(__file__), '..'); D = R + '/docs/skins/inverse/'; O = R + '/public/art/'
def wrap(im, n=64):  # 왼쪽과 오른쪽 끝을 섞어 이음매를 없앤다
    a = np.asarray(im.convert('RGB')).astype(float); w = a.shape[1]; k = np.linspace(0, 1, n)[None, :, None]
    a[:, :n] = a[:, :n] * k + a[:, w - n:] * (1 - k); return Image.fromarray(a[:, :w - n].astype('uint8'))
sky = Image.new('RGB', (1024, 1024))
for i, n in enumerate(['dawn', 'night']): sky.paste(wrap(Image.open(D + n + '.jpg')).resize((1024, 512), Image.LANCZOS), (0, 512 * i))
sky.save(O + 'gun-inverse.webp', quality=80, method=6)
Image.open(D + 'wall.jpg').convert('RGB').crop((0, 0, 512, 512)).save(O + 'gun-inverse-n.webp', quality=84, method=6)  # 2x2칸이면 되풀이된다
