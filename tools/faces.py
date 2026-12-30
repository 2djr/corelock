# 요원의 얼굴만 모은 작은 그림 public/art/thumb-face-a~g.webp를 만든다: python3 tools/faces.py
# 원본(art/1.webp...)을 모두 받으면 2.1MB, 펼친 메모리 약 57MB라서 화면에는 이것만 쓴다. 새 요원을 더하면 ORDER 끝에 넣고 다시 돌린 뒤 src/lobby.js의 FACES를 늘린다
import re
from PIL import Image
ORDER = 'bolt spark iron blink sona arc veil scout haze mist frost grav gard warden hawk lumi ember fuse howser mirror pleat tally nacre spindle kiln ratchet chime ink keel moth zero haru ferro ordo sumbi simji dan geumeum kael justia tempo ieum volto peony tundra lumen mint vega rivet morrow echo palette rift solene nix vanta ciel anchor haven hanul corvin'.split() # src/char-looks.js의 SUIT와 같은 순서
SHEETS = [1, 2, 3, 4, 5, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41]
page = open('src/lobby.js', encoding='utf8').read(); page = page[page.index('const portraitFrames='):]
frames = {k: (int(a), int(b)) for k, a, b in re.findall(r'(\w+):\[(\d+),(\d+)\]', page[:page.index('};')])}
for s in range(0, len(ORDER), 10):
    ids = ORDER[s:s + 10]; out = Image.new('RGB', (250 * len(ids), 280))
    for i, c in enumerate(ids):
        n = s + i; im = Image.open(f'public/art/{SHEETS[n // 4 if n < 20 else 5 + (n - 20) // 5 if n < 30 else n - 23]}.webp').convert('RGB'); left, _ = frames[c]
        out.paste(im.crop((left, 0, min(left + 250, im.width), 280)), (i * 250, 0))
    out.save(f'public/art/thumb-face-{"abcdefg"[s // 10]}.webp', quality=86, method=6)
