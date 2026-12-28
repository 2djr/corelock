"""등불 우물 맵 그림: python3 tools/well_art.py <원화 폴더: facade wall floor crate intro .png>
- art/season5-well.webp: 집, 담, 바닥, 상자 무늬 네 칸. 칸 자리는 public/well.js의 CELL과 같다
- art/intro/well.webp, art/season-well.webp, art/thumb-well.webp: 소개 그림"""
import sys
from PIL import Image, ImageOps
A, S = 'public/art/', sys.argv[1] + '/'
get = lambda n, size: ImageOps.fit(Image.open(f'{S}{n}.png').convert('RGB'), size, Image.LANCZOS)
out = Image.new('RGB', (2048, 1664))
for n, at, size in ('facade', (0, 0), (1024, 624)), ('floor', (1024, 0), (1024, 1024)), ('wall', (0, 624), (640, 800)), ('crate', (640, 1024), (640, 640)): out.paste(get(n, size), at)
out.save(A + 'season5-well.webp', quality=82, method=6)
for name, size, q in ('intro/well', (1920, 1080), 82), ('season-well', (1280, 720), 80), ('thumb-well', (320, 180), 78): get('intro', size).save(f'{A}{name}.webp', quality=q, method=6)
