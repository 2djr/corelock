# 원화 뒤쪽 풍경에서 총을 지우고 마무리의 배경 그림(public/art/form-*.webp)을 만든다
# python3 tools/finback.py docs/skins/corelock-16/art public/art
import sys, os, numpy as np, cv2
A, OUT = sys.argv[1], sys.argv[2]
# 이름: 원화, 자를 곳 [x0, y0, x1, y1], 총이 가린 곳(원화 좌표 다각형들)
S = {
  'museum': ('02-leviathan', (503, 528, 987, 792), [[(728,792),(728,716),(752,692),(790,690),(800,722),(846,724),(850,696),(892,696),(896,738),(925,770),(987,792)]]),
  'theatre': ('03-mad-house', (490, 550, 1001, 790), [[(742,790),(742,738),(782,716),(812,722),(828,742),(850,712),(872,694),(896,712),(918,742),(940,792)]]),
  'garden': ('04-carnivora', (473, 568, 1006, 772), [[(708,772),(708,728),(730,710),(770,716),(800,742),(812,716),(858,716),(872,746),(882,712),(912,730),(918,772)]]),
}
def fill(im, m, mirror): # 가린 곳: 둘레 색이 부드럽게 번지게 하고, 정원은 왼쪽 풀숲을 뒤집어 얹는다
  g = cv2.inpaint(im, m, 5, cv2.INPAINT_TELEA).astype(np.float32); on = (m > 0)[..., None]; w = im.astype(np.float32)
  for r in (41, 31, 21, 15, 9, 5) * 12: g = np.where(on, cv2.blur(g, (r, r)), w)
  if mirror: a = cv2.GaussianBlur(cv2.erode(m, np.ones((13, 13), np.uint8)), (0, 0), 6)[..., None] / 255 * .85 * (cv2.GaussianBlur(cv2.erode(255 - m[:, ::-1], np.ones((9, 9), np.uint8)), (0, 0), 4)[..., None] / 255); g = g * (1 - a) + cv2.GaussianBlur(im[:, ::-1], (0, 0), .8) * a
  return np.clip(g, 0, 255).astype(np.uint8)
for n, (f, (a, b, c, d), P) in S.items():
  im = cv2.imread(f'{A}/{f}.png')[b:d, a:c]; k = 2; m = np.zeros(im.shape[:2], np.uint8)
  for p in P: cv2.fillPoly(m, [np.array([(x - a, y - b) for x, y in p])], 255)
  m = cv2.dilate(m, np.ones((5, 5), np.uint8)); im = fill(im, m, n == 'garden')
  im = cv2.resize(cv2.bilateralFilter(im, 5, 18, 3), None, fx=k, fy=k, interpolation=cv2.INTER_LANCZOS4); cv2.imwrite(f'{OUT}/form-{n}.webp', im, [cv2.IMWRITE_WEBP_QUALITY, 72]); print(n, im.shape, os.path.getsize(f'{OUT}/form-{n}.webp'))
