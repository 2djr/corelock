# 요원의 얼굴만 모은 작은 그림 public/art/thumb-face-a~g.webp를 만든다: python3 tools/faces.py
# 원본(art/1.webp...)을 모두 받으면 2.1MB, 펼친 메모리 약 57MB라서 화면에는 이것만 쓴다
# 새 요원을 더하면 HEAD 끝에 넣고 다시 돌린 뒤 src/lobby.js의 FACES를 늘린다
import numpy as np
from PIL import Image
CELL = 250
# 이름: (머리 꼭대기 y, 턱 끝 y, 얼굴 가운데 x). 원본 그림의 좌표. src/char-looks.js의 SUIT와 같은 순서
# 누구든 머리가 칸의 가운데에 같은 크기로 온다: 위에서 6%에서 시작해 높이의 66%
HEAD = {
    'bolt': (5, 138, 130), 'spark': (5, 122, 489), 'iron': (8, 120, 880), 'blink': (4, 133, 1255),
    'sona': (8, 135, 147), 'arc': (4, 148, 502), 'veil': (7, 143, 879), 'scout': (5, 148, 1265),
    'haze': (6, 123, 108), 'mist': (6, 123, 509), 'frost': (6, 135, 882), 'grav': (8, 124, 1255),
    'gard': (8, 134, 117), 'warden': (8, 128, 499), 'hawk': (8, 126, 902), 'lumi': (8, 130, 1250),
    'ember': (5, 134, 115), 'fuse': (8, 144, 505), 'howser': (12, 140, 822), 'mirror': (8, 137, 1250),
    'pleat': (57, 148, 186), 'tally': (40, 124, 532), 'nacre': (55, 148, 885), 'spindle': (35, 128, 1287), 'kiln': (42, 137, 1560),
    'ratchet': (30, 128, 200), 'chime': (16, 112, 555), 'ink': (38, 135, 915), 'keel': (14, 110, 1258), 'moth': (62, 152, 1630),
    'zero': (45, 158, 122), 'haru': (30, 210, 146), 'ferro': (30, 206, 142), 'ordo': (30, 198, 144), 'sumbi': (22, 150, 202), 'simji': (26, 240, 140),
    'dan': (12, 198, 140), 'geumeum': (18, 214, 145), 'kael': (10, 166, 144), 'justia': (14, 192, 142), 'tempo': (14, 216, 140), 'ieum': (24, 180, 135), 'volto': (22, 222, 155),
    'peony': (22, 190, 155), 'tundra': (18, 178, 165), 'lumen': (22, 180, 162), 'mint': (17, 202, 151), 'vega': (17, 201, 150), 'rivet': (17, 202, 149), 'morrow': (14, 200, 140), 'echo': (24, 182, 152),
    'palette': (12, 176, 140), 'rift': (42, 186, 150), 'solene': (14, 165, 140), 'nix': (18, 180, 148), 'vanta': (18, 176, 155), 'ciel': (12, 178, 135), 'anchor': (14, 182, 145), 'haven': (18, 170, 135),
    'hanul': (15, 180, 147), 'corvin': (6, 140, 125)}
SHEETS = [1, 2, 3, 4, 5, 9, 10, *range(11, 42)]
NAMES = [234, 592, 988, 1365, 236, 622, 991, 1371, 206, 604, 978, 1370, 221, 596, 1005, 1368, 206, 602, 925, 1350]  # 1~5번 그림에서 이름 글자가 시작하는 x
END = [188, 188, 186, 169, 172]  # 1~5번 그림에서 얼굴 그림이 끝나는 y


def face(n, top, chin, x):
    im = np.asarray(Image.open(f'public/art/{SHEETS[n // 4 if n < 20 else 5 + (n - 20) // 5 if n < 30 else n - 23]}.webp').convert('RGB')); H, W = im.shape[:2]
    s = min((chin - top) / .66, 300); y = top - .06 * s
    if n < 20:  # 넷이 한 장: 테두리 줄, 이름 글자, 아래쪽 전신을 종이색으로 덮고 모자란 위도 종이로 잇는다
        s = min(s, 188); y = top - .06 * s; im = im.copy(); paper = np.median(im[:190][im[:190].min(-1) > 215], 0).astype(np.uint8)
        im[:7][im[:7].min(-1) > 150] = paper; im[END[n // 4]:] = paper; im[:188, NAMES[n]:NAMES[n] + 150] = paper
        if n == 18: im[158:, :1100] = paper  # 하우저는 대포가 얼굴 바로 밑에 있다
        im = np.concatenate([np.full((20, W, 3), paper), im]); y += 20
    else: y = max(y, 12 if n < 30 else 0)  # 9, 10번 그림은 칸마다 흰 테두리가 있다
    l = x - s / 2
    if n >= 30: l = min(max(l, 0), W - s)
    return Image.fromarray(im).resize((CELL, CELL), Image.LANCZOS, (l, y, l + s, y + s))


if __name__ == '__main__':
    ids = list(HEAD)
    for s in range(0, len(ids), 10):
        out = Image.new('RGB', (CELL * len(ids[s:s + 10]), CELL))
        for i, c in enumerate(ids[s:s + 10]): out.paste(face(s + i, *HEAD[c]), (i * CELL, 0))
        out.save(f'public/art/thumb-face-{"abcdefg"[s // 10]}.webp', quality=86, method=6)
