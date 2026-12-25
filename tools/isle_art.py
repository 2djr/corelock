"""고래섬 맵 그림: python3 tools/isle_art.py <원화 폴더: isle-facade isle-wall isle-floor isle-crate isle-intro .png>
- art/season4-isle.webp: 집, 담, 바닥, 상자 무늬 네 칸. 칸 자리는 public/isle.js의 CELL과 같다
- art/intro/isle.webp, art/season-isle.webp, art/thumb-isle.webp: 소개 그림"""
import sys
from PIL import Image
A, S = 'public/art/', sys.argv[1] + '/isle-'
get = lambda n: Image.open(f'{S}{n}.png').convert('RGB')
out = Image.new('RGB', (2048, 1664))
for n, at in dict(facade=(0, 0), floor=(1024, 0), wall=(0, 624), crate=(640, 1024)).items(): out.paste(get(n), at)
out.save(A + 'season4-isle.webp', quality=82, method=6)
im = get('intro')
for name, size, q in ('intro/isle', (1920, 1080), 82), ('season-isle', (1280, 720), 80), ('thumb-isle', (320, 180), 78): im.resize(size, Image.LANCZOS).save(f'{A}{name}.webp', quality=q, method=6)
