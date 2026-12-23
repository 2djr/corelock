"""초월 총 패러독스의 돌 무늬 한 장(되풀이되는 512칸). 빨강 = 흰 대리석, 초록 = 검은 화강암, 파랑 = 금이 간 자리의 깊이.
    python3 tools/paradox_art.py  ->  public/art/gun-paradox.webp   (게임이 도는 데는 필요 없고 무늬를 고칠 때만 쓴다)"""
import os, numpy as np, cv2
N = 512; rng = np.random.default_rng(7)
def noise(f, seed, pw=1.0):  # 끝과 끝이 이어지는 잡음
    r = np.random.default_rng(seed); k = np.fft.fftfreq(N) * N; q = np.hypot(*np.meshgrid(k, k)); s = np.fft.fft2(r.normal(size=(N, N))) * np.exp(-((q - f) / (f * .6)) ** 2) * (q > 0); a = np.fft.ifft2(s).real; return a / a.std()
cloud = sum(noise(f, i) * w for i, (f, w) in enumerate([(3, .5), (8, .35), (22, .3), (60, .22), (150, .2)]))
crack = np.zeros((N * 3, N * 3), np.float32)
def vein(p, a, n, w, deep):  # 금: 꺾이며 가다가 가지를 친다. 아홉 칸에 똑같이 그려 이음매를 없앤다
    for i in range(n):
        a += rng.normal() * .33; q = p + np.array([np.cos(a), np.sin(a)]) * rng.uniform(7, 17)
        for dx in (0, N, 2 * N):
            for dy in (0, N, 2 * N): cv2.line(crack, tuple(int(v * 16) for v in p + (dx, dy)), tuple(int(v * 16) for v in q + (dx, dy)), float(deep), w, cv2.LINE_AA, 4)
        if rng.random() < .16 and n > 6: vein(q, a + rng.choice([-1, 1]) * rng.uniform(.5, 1.1), int(n * .5), 1, deep * .7)
        p = q; deep *= .985
for i in range(7): vein(rng.uniform(0, N, 2), rng.uniform(-1.2, .2), int(rng.uniform(14, 30)), 1, rng.uniform(.6, 1))
for i in range(26): vein(rng.uniform(0, N, 2), rng.uniform(0, 6.3), int(rng.uniform(3, 7)), 1, rng.uniform(.25, .5))
crack = crack[N:2 * N, N:2 * N]; soft = np.clip(np.roll(crack, 1, 0) * .5 + cv2.GaussianBlur(np.tile(crack, (3, 3)), (0, 0), 3)[N:2 * N, N:2 * N] * 1.2, 0, 1)
marble = np.clip(.80 + cloud * .045 - soft * .16 - crack * .42, 0, 1); speck = np.maximum(0, noise(170, 31) - 2.1) * .3
granite = np.clip(.40 + cloud * .06 + noise(120, 33) * .035 + speck, 0, 1)
im = np.dstack([1 - np.clip(crack + soft * .4, 0, 1), granite, marble]); out = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'public/art/gun-paradox.webp')
cv2.imwrite(out, np.round(im * 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 82]); print(os.path.getsize(out))
