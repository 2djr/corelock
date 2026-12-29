# 대기방 맵 고르기의 작은 그림: public/art/intro/<맵>.webp에서 thumb-<맵>.webp와 일곱 맵을 비스듬히 이은 thumb-random.webp를 만든다. 실행: python3 tools/mapthumbs.py
from PIL import Image, ImageDraw
A, S = 'public/art/', (320, 180)
ims = {k: Image.open(f'{A}intro/{k}.webp').convert('RGB').resize(S, Image.LANCZOS) for k in ['depot', 'cross', 'garden', 'harbor', 'summit', 'mill', 'park', 'tower', 'market', 'isle', 'well', 'yard']}
for k, im in ims.items(): im.save(f'{A}thumb-{k}.webp', quality=78)
for k in ('tower', 'market', 'isle', 'well', 'yard'): ims.pop(k)  # 시즌 맵은 열리기 전에 '랜덤' 그림으로 새어 나가지 않게 뺀다
out, w, lean = Image.new('RGB', S), S[0] / len(ims), 24
for i, im in enumerate(ims.values()):
    m, l, r = Image.new('L', S), -99 if i == 0 else i * w, 999 if i == len(ims) - 1 else (i + 1) * w
    ImageDraw.Draw(m).polygon([(l + lean, 0), (r + lean, 0), (r - lean, S[1]), (l - lean, S[1])], fill=255)
    full = Image.new('RGB', S); full.paste(im, (round((i + .5) * w - S[0] / 2), 0)); out.paste(full, (0, 0), m)
out.save(f'{A}thumb-random.webp', quality=78)
