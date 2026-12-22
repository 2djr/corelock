"""클랜 전용 배너 3장(깃발)을 셈으로 그린다: python3 tools/clanbanners.py <scenes.py 경로>
scenes.py는 희귀 배너의 풍경 도구(공유 폴더 corelock-대기중/프로필-카드/도구)이고, 그 앞쪽 함수(하늘, 산, 빛)만 빌려 쓴다."""
import sys, os
src = open(sys.argv[1]).read(); exec(src[:src.index('\ndef pine')])
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'art')

def hexd(u, v): a, b = np.abs(u), np.abs(v); return np.maximum(a * .5 + b * .866, a) # 육각형 거리
def flag(im, x, base, h, w, fh, col, trim, seed, k=1., sun=1.):
    """x, base: 깃대 밑. h 깃대 높이, w x fh 천의 크기. 천은 깃대에서 멀수록 크게 물결치고, 물결의 기울기로 밝기를 준다"""
    top = base - h; g = np.random.default_rng(seed); ph = g.uniform(0, 6); u = (X - x) / w; amp = fh * .13 * np.clip(u, 0, 1) ** .7
    wave = np.sin(u * 7.2 - ph + (Y - top) / fh * .9) * amp + np.sin(u * 13 - ph * 2.1) * amp * .28; v = (Y - top - fh * .06 - wave - u * fh * .10) / fh
    slope = np.cos(u * 7.2 - ph + (Y - top) / fh * .9) + .35 * np.cos(u * 13 - ph * 2.1); edge = 1 - .16 * np.abs(((v * 2) % 1) * 2 - 1) - .03 * noise(v * 14, v * 0, seed) # 끝은 제비 꼬리
    px = 1.2 / fh; m = sm(u, 0, .004) * (1 - sm(u, edge - .006, edge)) * sm(v, 0, px * 2) * (1 - sm(v, 1 - px * 2, 1))
    weave = .94 + .06 * np.sin(X * 1.9) * np.sin(Y * 1.9) + .10 * (fbm(u * 9, v * 5, seed + 3, 4) - .5); lit = np.clip(.66 + .42 * slope * sun, .16, 1.35) * weave * (1 - .22 * sm(v, .7, 1))
    e = np.minimum(np.minimum(v, 1 - v) * fh, (edge - u) * w); gold = ((e > fh * .055) & (e < fh * .095)).astype(np.float32); a = (u * w - w * .42) / (fh * .30); b = (v * fh - fh * .5) / (fh * .30); d = hexd(b, a)
    gold = np.maximum(gold, (sm(d, .56, .60) * (1 - sm(d, .96, 1.0))) * (np.abs(a + b * .58) > .13)); gold = np.maximum(gold, 1 - sm(d, .33, .37)) # 가운데의 코어 무늬
    c = C(col) * (1 - gold[..., None]) + C(trim) * gold[..., None]; c = c * lit[..., None] + C('fff2d0') * (np.clip(slope - .75, 0, 1) * .22 * sun + gold * np.clip(slope, 0, 1) * .25)[..., None]
    pole = np.clip(h * .009 + 1 - np.abs(X - x), 0, 1) * ((Y > top - 4) & (Y < base)); pc = C('3a2a24') * (1 + 1.6 * np.clip(1 - np.abs(X - x + h * .003) / (h * .006 + 1), 0, 1))[..., None]
    im = over(im, pc, pole * k); im = over(im, C(trim), (1 - sm(np.hypot((X - x) * 1.3, Y - top + h * .02), h * .014, h * .014 + 2)) * k); return over(im, c, m * k)
def hill(im, top, col, rim, seed): # 앞 언덕: 가장자리에 빛, 풀 결
    d = Y - top[None]; n = fbm(X * .03, Y * .06, seed); im = over(im, C(col) * (.6 + .8 * n)[..., None], np.clip(d + .5 + 3 * noise(X * .25, X * 0, seed), 0, 1)); return im + C(rim) * (np.exp(-np.abs(d) / 5) * (d > -1) * .55 * n)[..., None]
def save(im, name):
    im = im * (1 - .3 * sm(np.hypot((X / W - .55) * 1.1, Y / H - .45), .45, .95))[..., None]; im += np.random.default_rng(1).normal(0, .006, im.shape); Image.fromarray((np.clip(im, 0, 1) ** .98 * 255).astype(np.uint8)).resize((800, 250), Image.LANCZOS).save(f'{OUT}/card-{name}.webp', quality=86, method=6)

base = lambda a, b, s, f=.004: a + b * np.sin(np.arange(W) * f + s) + 6 * noise(np.arange(W, dtype=np.float32) * .03, np.zeros(W, np.float32), int(s * 10))
im = ramp(Y / H, (0, '274a7c'), (.3, '6f7fb0'), (.55, 'f0a584'), (.72, 'ffd9a0'), (1, 'ffe9c4')); im = over(im, C('ffcfae'), sm(fbm(X * .003, Y * .012, 31), .5, .74) * .6); im = glow(im, 620, 330, 170, 'ffdc9a', 1.)
im = mount(im, ridge(12, 420, 150, .0036), '6a6f9c', 'ffb894', 'ffd2a8', 12, 'ffd6a8'); im = mount(im, ridge(18, 470, 130, .005), '3d4a78', 'c98a90', 'e8a890', 18, 'ffb890'); top = base(420, 26, 1.2); im = hill(im, top, '2a3448', 'ffc890', 5)
for x, h, w, fh, s in ((420, 120, 90, 46, 4), (560, 150, 110, 58, 5), (1450, 230, 170, 92, 6)): im = flag(im, x, top[x] + 8, h, w, fh, '2f7f8c', 'ffe2a6', s)
save(flag(im, 960, 470, 440, 400, 215, '1f8a94', 'ffe6ae', 11), 'clan-dawn')

im = ramp(Y / H, (0, '050b24'), (.5, '0b2850'), (.8, '14506a'), (1, '1a5a68')); im = stars(im, 8, 420, .8, .9)
for s, c, x0 in ((3, '2ee6b0', 0), (9, '5a7dff', 300), (14, 'b05cff', 700)): # 오로라 커튼
    f = 170 + 70 * np.sin(X * .004 + s) + 60 * (fbm(X * .004 + s, X * 0, s, 4) - .5) * 2; d = f - Y; im = im + C(c) * (np.exp(-np.maximum(d, 0) / 120) * (1 - sm(-d, 0, 26)) * (.35 + .65 * fbm(X * .03, X * 0, s + 20, 3)) * sm(X, x0 - 200, x0 + 300) * .62)[..., None]
im = mount(im, ridge(21, 430, 170, .0042), '0f2a4c', '3a8fa8', '1a5a6c', 21, '6fe0d0'); top = base(425, 22, 2.4); im = hill(im, top, '0a1a2c', '7ff0dc', 6)
for x, h, w, fh, s in ((360, 130, 95, 50, 14), (640, 170, 120, 66, 15), (790, 130, 95, 50, 16), (1480, 210, 150, 84, 17)): im = flag(im, x, top[x] + 8, h, w, fh, '2a3f8c', 'a8fff0', s, sun=.8)
save(flag(im, 980, 470, 445, 400, 220, '3346a8', 'b4fff0', 23, sun=.9), 'clan-night')

im = ramp(Y / H, (0, '2a0d1c'), (.35, '7a2418'), (.6, 'e0701c'), (.8, 'ffc04a'), (1, 'ffe08a')); im = over(im, C('ffb04a'), sm(fbm(X * .0035, Y * .013, 44), .5, .72) * .6); im = glow(im, 1130, 250, 230, 'ffd870', 1.05)
ang = np.arctan2(Y - 250, X - 1130); im = im + C('ffcf6a') * (sm(noise(np.cos(ang) * 6 + 40, np.sin(ang) * 6 + 40, 5), .5, .9) * .20 * np.exp(-np.hypot(X - 1130, Y - 250) / 700))[..., None] # 해에서 뻗는 빛
im = mount(im, ridge(33, 440, 160, .0045), '6a2418', 'ff9a3c', 'ffb050', 33, 'ffd070'); top = base(430, 20, .6); im = hill(im, top, '2a0f10', 'ffd070', 7)
for x, h, w, fh, s in ((250, 130, 95, 50, 24), (400, 170, 120, 66, 25), (560, 200, 140, 78, 26), (720, 170, 120, 66, 27), (1440, 250, 170, 100, 28)): im = flag(im, x, top[x] + 8, h, w, fh, 'a01c24', 'ffd46a', s)
save(flag(im, 950, 475, 455, 430, 232, 'b81e28', 'ffdc78', 31, sun=1.05), 'clan-gold')
