# 초월 총의 조각마다 두께를 정한다. 좌표는 1672폭 사진의 픽셀, 두께와 길이는 게임 단위
def at(o, box):  # 원판의 자리 → 사진 좌표
    np = o['np']; Mi = np.linalg.inv(np.vstack([o['M0'], [0, 0, 1]])); y, x = np.mgrid[box] + .5; return Mi[0, 0] * x + Mi[0, 1] * y + Mi[0, 2], Mi[1, 0] * x + Mi[1, 1] * y + Mi[1, 2]
def hsv(o, img): h = o['cv2'].cvtColor(o['np'].clip(img, 0, 255).astype('uint8'), o['cv2'].COLOR_BGR2HSV).astype('float32'); return h[..., 0] * 2, h[..., 1] / 255, h[..., 2] / 255
def bright(o, a, k): return lambda img, box: k * o['np'].clip((hsv(o, img)[2] - a) / (1 - a), 0, 1)
def requiem(o):
    np, cv2, uu, vv, poly, blur, dist, M = [o[k] for k in ('np', 'cv2', 'uu', 'vv', 'poly', 'blur', 'dist', 'masks')]; gun = M['gun']; full = lambda h: np.full(uu.shape, h, np.float32); PX = 128
    def curve(x, ks): return np.interp(x, [k[0] for k in ks], [k[1] for k in ks]).astype(np.float32)
    def plate(m, h, r=.05, e=.3): d = np.clip(dist(m) / PX / r, 0, 1); return h * (e + (1 - e) * np.sqrt(1 - (1 - d) ** 2))
    dark = lambda m, k: lambda img, box: img * (1 - (1 - k) * np.clip(cv2.GaussianBlur(o['warp'](m.astype(np.float32), o['K'])[box], (0, 0), 2), 0, 1)[..., None])
    Q = {n: poly(p) & gun for n, p in QUILLS.items()}; J = dict(start=9.)
    crow = gun & (poly([(990, 140), (990, 100), (1040, 40), (1500, 30), (1520, 350), (1484, 345), (1462, 306), (1440, 262), (1424, 246), (1398, 224), (1388, 222), (1340, 205), (1306, 197), (1270, 190), (1230, 184), (1178, 184), (1176, 164), (1140, 156), (1120, 168), (1100, 172), (1060, 130)]) | Q['r9'] | Q['r8'])
    claw = gun & poly([(1100, 176), (1112, 170), (1128, 172), (1146, 157), (1156, 170), (1162, 160), (1176, 162), (1174, 176), (1166, 186), (1160, 200), (1152, 196), (1152, 182), (1140, 182), (1136, 202), (1126, 196), (1122, 182), (1112, 184), (1106, 190)])
    head = crow & poly([(990, 140), (990, 90), (1040, 40), (1120, 40), (1124, 90), (1116, 128), (1090, 136), (1060, 120)])
    glass = poly([(812, 138), (938, 138), (938, 296), (812, 296)]); grip = gun & poly([(985, 312), (1000, 296), (1034, 290), (1042, 300), (1110, 420), (1100, 430), (1020, 470), (1008, 462)]) & ~poly([(980, 290), (1000, 290), (1000, 312), (985, 316)])
    ring = gun & ~crow & (uu > 590) & (uu < 1392) & ~(glass & ~poly([(865, 137), (884, 137), (877, 160), (872, 160)]) & ~poly([(866, 296), (870, 282), (874, 270), (880, 282), (886, 296)])) & ~grip
    wing = gun & (uu < 800) & ~(poly([(715, 110), (810, 110), (810, 196), (760, 200), (715, 140)]))
    arch = poly([(590, 150), (690, 136), (760, 108), (866, 108), (870, 70), (880, 70), (892, 108), (950, 112), (1000, 150), (1000, 168), (1012, 290), (990, 320), (1000, 330), (1000, 360), (985, 356), (980, 325), (945, 355), (930, 355), (928, 326), (890, 326), (878, 360), (870, 360), (860, 328), (800, 340), (740, 362), (690, 384), (694, 376), (735, 352), (738, 342), (700, 338), (760, 322), (800, 312), (770, 294), (740, 290), (700, 255), (686, 244), (660, 254), (646, 290), (642, 322), (634, 300), (640, 260), (660, 222), (700, 194), (750, 190), (730, 176), (690, 164), (590, 156)])
    rim = arch | poly([(1000, 165), (1400, 165), (1400, 310), (1376, 300), (1340, 272), (1190, 268), (1194, 285), (1160, 262), (1120, 252), (1060, 262), (1000, 300)]); body = ring & rim
    sil = (lambda h, s, v: (np.clip((v - .3) / .15, 0, 1) * np.clip((.42 - s) / .15, 0, 1)).astype(np.float32))(*hsv(o, cv2.resize(o['big'], (uu.shape[1], uu.shape[0]), interpolation=cv2.INTER_AREA))); sil = blur(sil, 1.6)
    step = lambda a, b: np.clip((uu - a) / (b - a), 0, 1)
    box = curve(uu, [(590, .2), (650, .25), (700, .27), (870, .27), (1000, .28), (1120, .33), (1400, .33)]); T = plate(body, 1, .07, .35) * box * (.8 + .2 * sil); cross = poly([(874, 70), (884, 112), (930, 124), (884, 140), (875, 160), (866, 140), (820, 124), (864, 112)]) | poly([(874, 268), (884, 298), (920, 306), (884, 322), (874, 358), (866, 322), (830, 306), (866, 298)]); T = np.where(cross & body, np.maximum(T * np.clip((vv - 76) / 40, .15, 1) * np.clip((358 - vv) / 36, .15, 1), .02 + .3 * np.clip(dist(cross & body) / 9, 0, 1) ** 1.3), T)
    face = poly([(1156, 235), (1180, 209), (1347, 209), (1373, 235), (1347, 260), (1180, 260)]); T = np.where(face, .3, T); inn = poly([(1162, 235), (1182, 213), (1345, 213), (1367, 235), (1345, 256), (1182, 256)]); T = np.where(inn, .265, T)
    def paint(img, bx): a = np.clip(cv2.GaussianBlur(o['warp'](poly([(1184, 216), (1343, 216), (1362, 235), (1343, 253), (1184, 253)]).astype(np.float32), o['K'])[bx], (0, 0), 1), 0, 1)[..., None]; return img * (1 - a) + np.array([14, 8, 9]) * a # 숫자 자리는 비운다: 게임이 진짜 숫자를 적는다
    P = [dict(n='body', m=body, T=blur(T, 1.1), bulge=.05, open=1, paint=paint, tex=body & ~claw, bud=(2300, 420), **J)]
    over = lambda c: np.any([Q[n] for n in Q if n[0] in c], 0)
    P.append(dict(n='wing', m=wing & ~(uu < 420), T=blur(plate(wing, .13, .2, .3) * curve(uu, [(420, .55), (600, 1), (720, .6)]), 2), tex=wing & ~arch & (uu > 400), open=3, bulge=.02, paint=dark(over('pq'), .45), bud=(260, 70), **J))
    under = gun & ~crow & ~grip & (poly([(1000, 246), (1100, 240), (1400, 240), (1400, 300), (1380, 330), (1300, 300), (1190, 290), (1180, 330), (1150, 300), (1060, 280), (1036, 300), (1000, 312)])); P.append(dict(n='tail', m=under | (poly([(1040, 236), (1390, 236), (1400, 300), (1300, 290), (1040, 262)])), T=blur(plate(under, .17, .16, .35), 1.5), tex=under & ~body, open=3, paint=dark(over('t'), .5), bud=(130, 40), **J))
    P.append(dict(n='grip', m=grip, T=blur(plate(grip, .3, .2, .45), 1.5), bulge=.1, open=3, bud=(200, 60), **J))
    # 까마귀: 머리, 몸통, 발. 접은 날개는 몸통 바깥에 겹겹이 얹는다. 날아갈 때 날개를 걷어도 몸이 있도록 가려진 자리까지 채운다
    beak = curve(uu, [(1000, .03), (1012, .055), (1040, .1), (1052, .17), (1075, .25), (1110, .31), (1130, .33)]); P.append(dict(n='head', m=head, T=blur(plate(head, 1, .27, .1) * beak, 1.1), bulge=.02, open=1, lamp=lambda img, bx: (lambda h, s, v, u, w: np.clip((v - .55) / .25, 0, 1) * np.exp(-((u - 1061) ** 2 + (w - 90) ** 2) / 60))(*hsv(o, img), *at(o, bx)), bud=(460, 120), **J))
    bm = crow & (uu < 1345) & ~poly([(990, 140), (990, 90), (1040, 40), (1088, 40), (1092, 90), (1084, 128), (1060, 120)]) | poly([(1100, 70), (1240, 70), (1350, 140), (1345, 165), (1250, 182), (1160, 160)]); wingtop = poly([(1136, 100), (1150, 78), (1210, 62), (1300, 90), (1500, 150), (1500, 345), (1300, 200), (1200, 165), (1150, 125)])
    P.append(dict(n='crow', m=bm, T=blur(plate(bm, 1, .46, .08) * curve(uu, [(1085, .3), (1130, .37), (1190, .41), (1270, .33), (1345, .14)]), 2), tex=bm & crow & ~wingtop & ~claw, bulge=.02, open=3, paint=dark(over('r'), .8), bud=(420, 110), **J))
    P.append(dict(n='fold', m=crow & wingtop & (uu < 1440), T=blur(plate(crow & wingtop, .1, .12, .1) + curve(uu, [(1136, .3), (1190, .36), (1270, .31), (1345, .2), (1440, .1)]), 2), off=0, open=3, bulge=.02, paint=dark(over('r'), .55), bud=(260, 70), **J)); P.append(dict(n='claw', m=claw, T=blur(plate(claw, .1, .05, .1) + .2, .5), open=1, bud=(150, 36), **J))
    P += [dict(n='glass', m=poly([(826, 141), (924, 141), (924, 293), (826, 293)]), T=full(.2), open=1, map=1, bud=(0, 0), lamp=bright(o, .8, .6), **J)]
    lay = dict(p=lambda i, d: .1 + .012 * (i % 5) + .012 * (9 - i), q=lambda i, d: .17 + .012 * (i % 3), t=lambda i, d: .14 + .012 * (i % 4), r=lambda i, d: 0); rh = curve(uu, [(1136, .34), (1190, .41), (1270, .37), (1345, .27), (1440, .17), (1495, .12)])
    for n, m in Q.items(): # 겉면만 쓴다
        i = int(n[1]); p = QUILLS[n]; d = np.hypot(uu - p[0][0], vv - p[0][1]) / PX; base = rh + .012 * (i % 4) if n[0] == 'r' else full(lay[n[0]](i, d)); hidden = np.any([Q[k] for k in Q if k[0] == 'q'], 0) if n[0] == 'p' else np.zeros_like(m); P.append(dict(n=n, m=m, T=np.maximum(.02, blur(base, 3) - .05 * np.clip(1 - d / .4, 0, 1) + plate(m, .05, .09, .0)), tex=m & ~hidden & ~arch if n[0] in 'pq' else m & ~body & ~claw if n[0] == 't' else m, open=1, root=p[0], lamp=bright(o, .88, .22), bud=(54, 16), **J))
    return P
requiem_metal = lambda hu, sa, va, ss: ss(.44, .26, sa) * ss(.26, .46, va)
GUNS = {
    'requiem': dict(src='reqb', cam=(22, 253, 128, 0, 0, -128, 1e-6, 0), z0=-8.3, ppu=250, parts=requiem, gold=requiem_metal),
}
