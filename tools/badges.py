# 배지 원본(public/art/badges, 512x512 48장, 10MB)을 게임이 쓰는 한 장(8칸 x 6줄, 한 칸 128)으로 모은다. 차례는 이름순이고 cards.js의 BADGES와 같다
from pathlib import Path
from PIL import Image
A = Path(__file__).resolve().parent.parent / 'public/art'
names = sorted(p.stem for p in (A / 'badges').glob('*.png'))
o = Image.new('RGBA', (1024, 768))
for i, n in enumerate(names):
    im = Image.open(A / 'badges' / (n + '.png')).convert('RGBA'); im = im.crop(im.getchannel('A').point(lambda v: 255 * (v > 24)).getbbox()); im.thumbnail((120, 120), Image.LANCZOS)
    o.paste(im, (i % 8 * 128 + (128 - im.width) // 2, i // 8 * 128 + (128 - im.height) // 2))
o.save(A / 'card-badges.webp', quality=86, method=6); print(' '.join(names))
