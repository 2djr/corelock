// 같은 종류의 두 번째 총 다섯(TWIN). 기본 모습과 일반 스킨은 여기서 새로 만든 몸을, 희귀부터는 짝이 되는 총의 스킨 모형에 이 총의 총구 장치(tip)를 단 것을 쓴다
// 좌표는 index.html의 gunModel과 같다: 앞이 -z, 위가 y, 총열 가운데 y .13, 조준하는 눈높이 y 1.36(가운데를 비워 둔다)
window.twinGuns = THREE => {
  const P2 = Math.PI / 2, TAU = Math.PI * 2;
  return (w, { part, slab, tube, moving, end, grip, detail, m }) => {
    const { paint, dark, steel, mark, rubber, light, brass } = m, seg = detail > 1 ? 26 : detail ? 16 : 8, both = fn => { fn(-1); fn(1); };
    // 옆모습을 그대로 깎은 판. pts와 hole은 [z, y]
    const plate = (mat, pts, wide, x = 0, hole, r = .07) => {
      const path = (o, ps) => { ps.forEach(([a, b], i) => i ? o.lineTo(a, b) : o.moveTo(a, b)); o.closePath(); return o; }, s = path(new THREE.Shape(), pts); if (hole) s.holes.push(path(new THREE.Path(), hole));
      const b = detail ? r : 0, g = new THREE.ExtrudeGeometry(s, { depth: wide - b * 2, bevelEnabled: b > 0, bevelSize: b, bevelOffset: -b, bevelThickness: b, bevelSegments: detail > 1 ? 3 : 1 }).translate(0, 0, b - wide / 2).rotateY(-P2); return part(g, mat, x, 0, 0);
    };
    // 총열 둘레로 돌려 깎은 조각. pts는 앞에서 뒤로 [z, 반지름]
    const turned = (mat, pts, y = .13, x = 0) => part(new THREE.LatheGeometry(pts.map(([z, r]) => new THREE.Vector2(r, z)), seg).rotateX(P2), mat, x, y, 0);
    const bore = (z, r = .2) => tube(dark, r * 2, .06, 0, .13, z);
    const tip = { // 총구 장치: a = 총구 끝. 뒤쪽은 총열 속으로 조금 들어간다
      rifleb: a => { // 긴 소음기
        turned(dark, [[a, .2], [a, .4], [a + .1, .49], [a + .62, .5], [a + .66, .45], [a + .74, .45], [a + .78, .5], [a + 2.1, .5], [a + 2.14, .45], [a + 2.22, .45], [a + 2.26, .5], [a + 3.3, .5], [a + 3.5, .4], [a + 3.8, .36]]); turned(mark, [[a + .3, .49], [a + .31, .525], [a + .43, .525], [a + .44, .49]]); turned(steel, [[a + 3.05, .49], [a + 3.07, .54], [a + 3.28, .54], [a + 3.3, .49]]); bore(a - .01);
        if (detail > 1) for (let i = 0; i < 12; i++) { const t = i * TAU / 12; slab(steel, .07, .07, .9, Math.cos(t) * .485, .13 + Math.sin(t) * .485, a + 1.44, .02); }
      },
      smgb: a => { // 위로 구멍 난 보정기가 달린 긴 총열
        turned(steel, [[a + .9, .2], [a + 1, .23], [a + 2.6, .23]]); turned(dark, [[a, .16], [a, .29], [a + .06, .34], [a + .86, .34], [a + 1, .24]]); bore(a - .01, .15); if (detail) for (let i = 0; i < 3; i++) { slab(steel, .44, .1, .12, 0, .43, a + .2 + i * .24, .03); both(s => slab(steel, .1, .24, .12, s * .31, .2, a + .2 + i * .24, .03)); } turned(mark, [[a + 1.02, .23], [a + 1.03, .29], [a + 1.13, .29], [a + 1.14, .23]]);
      },
      shotgunb: a => { // 톱니 난 넓은 총구
        turned(dark, [[a, .3], [a, .42], [a + .12, .47], [a + .75, .47], [a + 1, .4], [a + 1.4, .38]]); bore(a - .01, .29); turned(mark, [[a + .5, .46], [a + .51, .5], [a + .63, .5], [a + .64, .46]]); if (detail) for (let i = 0; i < 8; i++) { const t = i * TAU / 8; slab(steel, .17, .17, .3, Math.cos(t) * .36, .13 + Math.sin(t) * .36, a - .02, .05).rotation.z = t; }
      },
      sniperb: a => { // 옆으로 가스를 뿜는 제동기
        turned(steel, [[a + .8, .18], [a + .9, .2], [a + 1.9, .22]]); slab(dark, .74, .46, .86, 0, .13, a + .45, .12); bore(a - .01, .14); if (detail) both(s => { for (let i = 0; i < 2; i++) slab(steel, .08, .26, .2, s * .36, .13, a + .26 + i * .36, .04); }); slab(mark, .3, .06, .7, 0, .37, a + .45, .02);
      },
      lmgb: a => { // 나팔꼴 소염기
        turned(dark, [[a, .24], [a, .42], [a + .08, .44], [a + .66, .27], [a + .95, .27], [a + 1.3, .26]]); bore(a - .01, .23); turned(mark, [[a + .72, .26], [a + .73, .32], [a + .86, .32], [a + .87, .26]]); if (detail) for (let i = 0; i < 6; i++) { const t = i * TAU / 6 + .5; slab(steel, .07, .07, .46, Math.cos(t) * .37, .13 + Math.sin(t) * .37, a + .32, .02).rotation.set(0, 0, 0); }
      },
    };
    tip[w](end); if (!paint) return; // 희귀부터: 몸은 짝이 되는 총의 스킨

    // ---- 여기부터 새로 만든 몸 ----
    const handle = (mat = rubber, z = 0) => { plate(mat, [[.12 + z, -.35], [.52 + z, -2.1], [-.34 + z, -2.2], [-.78 + z, -.5]], .74, 0, null, .16); if (detail > 1) both(s => { for (let i = 0; i < 5; i++) slab(dark, .05, .07, .56, s * .37, -.85 - i * .24, -.22 + i * .05 + z, .02).rotation.x = -.2; }); };
    const guard = () => { slab(dark, .2, .12, 1.2, 0, -1.2, -1.08, .05); slab(dark, .2, .7, .16, 0, -.88, -1.66, .05).rotation.x = -.3; if (detail) slab(steel, .12, .5, .13, 0, -.82, -1, .05).rotation.x = .25; };
    const rail = (a, b, y = .69) => { slab(dark, .56, .12, a - b, 0, y - .06, (a + b) / 2, .04); if (detail > 1) for (let z = a - .1; z > b; z -= .24) slab(dark, .64, .1, .12, 0, y + .02, z, .03); };
    const curved = (mat, x, d, len, n, z0, bend) => { let y = -.45, z = z0; for (let i = 0; i < n; i++) { const q = bend * (i + .5) / n, h = len / n; y -= Math.cos(q) * h / 2; z -= Math.sin(q) * h / 2; const last = i === n - 1; slab(last ? mark : mat, last ? x + .08 : x, h + .07, d, 0, y, z, .1).rotation.x = q; if (detail && !last) both(s => slab(dark, .05, h * .5, d * .5, s * x / 2, y, z, .02).rotation.x = q); y -= Math.cos(q) * h / 2; z -= Math.sin(q) * h / 2; } };
    const bolt = (x, z) => moving('bolt', [x, .3, z], () => { slab(dark, .08, .2, .9, x, .3, z - .3, .04); slab(steel, .42, .15, .19, x + .2, .3, z, .06); part(new THREE.SphereGeometry(.14, 10, 8), mark, x + .44, .3, z); });
    const ring = (z, R = .44, mat = dark) => { part(new THREE.TorusGeometry(R, .075, detail > 1 ? 8 : 5, seg), mat, 0, 1.36, z).scale.z = 2.6; both(s => slab(mat, .11, .4, .36, s * .34, .86, z, .04).rotation.z = -.35 * s); slab(light, .4, .05, .04, 0, .87, z + .2, 0); };
    const post = (z, y = .62) => { slab(dark, .3, .16 + .62 - y, .36, 0, .62 - (.62 - y) / 2, z, .05); slab(mark, .1, .36, .13, 0, .84, z, .03); };

    if (w === 'rifleb') { // 매끈하게 감싼 몸에 굵은 소음기
      plate(paint, [[.75, .62], [.75, .1], [-2.9, 0], [-3.3, -.42], [-6.1, -.34], [-6.55, -.05], [-6.55, .44], [-6.2, .62]], 1.02, 0, null, .13); plate(dark, [[.7, .2], [.55, -.5], [-1.4, -.62], [-2.95, -.72], [-3.15, -.1]], .86, 0, null, .08);
      plate(paint, [[.6, .52], [2.9, .62], [3.3, .5], [3.4, -1], [2.7, -1.08], [1.6, -.4], [.6, -.36]], .82, 0, [[2.75, .1], [2.85, -.62], [1.9, -.06]], .13); plate(rubber, [[3.3, .6], [3.62, .5], [3.68, -1.02], [3.34, -1.12]], .9, 0, null, .1);
      handle(); guard(); rail(.4, -5.8); turned(steel, [[-6.9, .3], [-6.4, .34]]);
      moving('mag', [0, -.5, -2.1], () => curved(steel, .6, 1, 2.5, 4, -2.05, .28)); bolt(.52, -1.1);
      if (detail) both(s => { for (let i = 0; i < 4; i++) slab(dark, .06, .17, .42, s * .5, .22, -3.7 - i * .64, .05).rotation.x = -.5; slab(mark, .05, .1, 1.5, s * .5, .4, -1.4, .02); slab(steel, .06, .3, 1.1, s * .5, -.02, -1.75, .05); slab(light, .04, .05, .5, s * .52, .5, -5.6, 0); slab(steel, .06, .12, .5, s * .41, .3, 1.35, .03); });
      ring(-1.7); post(-5.6);
    } else if (w === 'smgb') { // 둥근 몸통, 고정 개머리판, 앞으로 휜 탄창
      turned(paint, [[-3.9, .3], [-3.9, .44], [-3.8, .5], [.5, .5], [.66, .44], [.7, .2]], .22); plate(dark, [[.6, .1], [.5, -.52], [-1.5, -.6], [-2.7, -.68], [-2.8, .1]], .74, 0, null, .08);
      plate(paint, [[-2.85, .3], [-2.85, -.36], [-3.2, -.56], [-5.2, -.44], [-5.5, -.2], [-5.5, .28]], .98, 0, null, .16); plate(dark, [[.6, .5], [2.5, .42], [2.62, -.98], [2.1, -1], [1.5, -.38], [.6, -.4]], .7, 0, null, .13); plate(rubber, [[2.5, .5], [2.8, .42], [2.86, -1], [2.54, -1.1]], .78, 0, null, .1);
      handle(paint); guard(); rail(.2, -2.6, .82); turned(dark, [[-5.75, .24], [-5.75, .34], [-5.4, .36]]);
      moving('mag', [0, -.5, -2.2], () => curved(steel, .46, .72, 2.9, 5, -2.1, .62)); bolt(.5, -1.1);
      if (detail) both(s => { for (let i = 0; i < 5; i++) slab(dark, .07, .42, .13, s * .47, -.06, -3.35 - i * .42, .04); for (let i = 0; i < 3; i++) slab(dark, .05, .12, .34, s * .47, .3, -3.2 - i * .24, .03); slab(mark, .05, .09, 1.4, s * .5, .26, -1.6, .02); slab(steel, .05, .3, .8, s * .38, -.2, -1.8, .04); for (const z of [-.2, -2.4]) tube(steel, .16, .1, s * .37, -.28, z).rotation.y = P2; });
      ring(-1.4, .4); post(-5.1, .3);
    } else if (w === 'shotgunb') { // 두 줄 탄창관, 구멍 난 방열판
      plate(paint, [[.6, .6], [.6, -.42], [-2.7, -.62], [-3.1, -.4], [-3.1, .6]], 1.06, 0, null, .13); plate(paint, [[.5, .42], [2.7, .34], [2.86, -1.16], [2, -1.08], [1.2, -.36], [.5, -.4]], .84, 0, null, .18); plate(rubber, [[2.74, .42], [3.12, .34], [3.2, -1.16], [2.86, -1.26]], .92, 0, null, .12); turned(steel, [[-7.5, .36], [-7.4, .38], [-3, .38]]);
      both(s => { turned(dark, [[-7.3, .06], [-7.3, .24], [-7.16, .29], [-3, .29]], -.44, s * .29); turned(mark, [[-7.05, .28], [-7.04, .315], [-6.9, .315], [-6.89, .28]], -.44, s * .29); }); plate(dark, [[-3, .74], [-6.7, .74], [-6.9, .6], [-6.9, .5], [-3, .5]], .72, 0, null, .06); slab(steel, 1.12, .26, .3, 0, -.12, -6.6, .08);
      handle(); guard(); if (detail) for (let i = 0; i < 7; i++) slab(steel, .34, .06, .22, 0, .73, -3.4 - i * .46, .03);
      moving('pump', [0, 0, grip], () => { plate(rubber, [[grip + 1, -.05], [grip + .9, -.86], [grip - 1, -.86], [grip - 1.15, -.05]], 1.2, 0, null, .16); if (detail) both(s => { for (let i = 0; i < 6; i++) slab(dark, .07, .5, .12, s * .59, -.42, grip + .72 - i * .3, .03); }); });
      if (detail) { for (let i = 0; i < 4; i++) { tube(mark, .34, .62, -.68, .06, -.7 - i * .42).rotation.x = P2; tube(brass, .36, .2, -.68, -.32, -.7 - i * .42).rotation.x = P2; } slab(dark, .1, .3, 1.8, -.56, -.02, -1.33, .04); slab(dark, .08, .34, 1.2, .53, .16, -1.6, .05); slab(steel, .3, .14, .2, .7, .2, -1.2, .05); both(s => slab(mark, .05, .1, 1, s * .54, .42, -.2, .02)); }
      rail(.3, -2.8); ring(-1.6, .46); post(-6.5);
    } else if (w === 'lmgb') { // 구멍 난 덮개를 두른 총열, 접은 두 다리, 작은 탄통
      plate(paint, [[.8, .62], [.8, -.3], [.3, -.58], [-3, -.66], [-3.4, -.3], [-3.4, .62]], 1.08, 0, null, .12); plate(dark, [[.1, .8], [-2.9, .8], [-3.2, .6], [.4, .6]], .9, 0, null, .07); turned(steel, [[-9.6, .22], [-9.5, .25], [-3.2, .25]]);
      turned(paint, [[-8.3, .3], [-8.3, .46], [-8.15, .5], [-3.4, .5], [-3.3, .3]]); plate(dark, [[-3.3, -.2], [-3.4, -.62], [-6, -.56], [-6.3, -.3], [-6.3, -.2]], .86, 0, null, .12);
      plate(dark, [[.8, .5], [2.9, .56], [3.05, -.95], [2.5, -1], [1.9, -.2], [.8, -.24]], .72, 0, [[2.55, .22], [2.62, -.45], [2.15, .16]], .1); plate(rubber, [[2.95, .68], [3.3, .6], [3.36, -.95], [3.05, -1.05]], .94, 0, null, .1); handle(); guard();
      both(s => { const a = tube(steel, .17, 3.1, s * .36, -.34, -8.02); a.rotation.x = -.03; slab(rubber, .24, .24, .42, s * .36, -.36, -9.5 + .1, .08); slab(steel, .3, .34, .36, s * .3, -.24, -6.5, .08); });
      moving('mag', [0, -.5, -2.2], () => { slab(paint, 1.5, 1.42, 1.5, 0, -1.42, -2.16, .26); slab(dark, 1.56, .18, 1.56, 0, -.86, -2.16, .08); slab(mark, .7, .3, .05, 0, -1.5, -2.93, .02); if (detail) for (let i = 0; i < 5; i++) tube(brass, .19, .52, -.5 - i * .06, -.62 + i * .13, -2.2, 0).rotation.y = 0; if (detail) both(s => slab(dark, .05, .8, .9, s * .75, -1.46, -2.16, .02)); });
      bolt(.55, -1.1); if (detail) { for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) { const t = i * TAU / 6 + (j % 2) * TAU / 12; slab(dark, .2, .06, .46, Math.sin(t) * .49, .13 + Math.cos(t) * .49, -3.95 - j * .74, .03).rotation.z = -t; } both(s => { slab(mark, .05, .1, 1.9, s * .55, .36, -1.4, .02); slab(steel, .05, .34, 1, s * .55, -.1, -.7, .04); }); }
      ring(-1.7, .47); post(-7.9, .6);
    } else { // sniperb: 엄지 구멍이 뚫린 가벼운 개머리판, 가는 총열, 짧은 조준경
      plate(paint, [[.5, .3], [2.2, .48], [3.3, .4], [3.42, -1.02], [2.7, -1.1], [1.9, -.72], [.95, -1.5], [.3, -1.62], [-.3, -1.5], [-.2, -.55], [-2.8, -.6], [-6, -.36], [-6.3, -.1], [-6.2, .12], [-1, .16]], .84, 0, [[1.62, -.02], [1.6, -.44], [.92, -.92], [.55, -.66], [.62, -.12]], .15); plate(rubber, [[3.34, .5], [3.66, .42], [3.74, -1.04], [3.4, -1.14]], .8, 0, null, .1); slab(dark, .6, .3, 1.3, 0, .56, 2.4, .13);
      turned(steel, [[-3.4, .2], [-3.3, .36], [.4, .36], [.5, .2]], .25); turned(steel, [[-10.5, .19], [-10.4, .21], [-5, .26], [-3.2, .3]]); guard(); if (detail) for (let i = 0; i < 3; i++) turned(dark, [[-6.9 - i * .5, .2], [-6.89 - i * .5, .27], [-6.72 - i * .5, .27], [-6.71 - i * .5, .2]]);
      moving('mag', [0, -.5, -2.2], () => { slab(steel, .5, .9, 1.15, 0, -.86, -2.2, .1); slab(mark, .56, .14, 1.22, 0, -1.33, -2.2, .05); }); bolt(.42, -.7);
      turned(dark, [[-3.6, .3], [-3.6, .5], [-3.5, .54], [-2.9, .54], [-2.6, .34], [-1, .34], [-.75, .44], [-.1, .44], [0, .36]], 1.5); for (const z of [-3.62, .02]) turned(m.glass, [[z - .01, .01], [z, .4], [z + .01, .01]], 1.5); for (const z of [-2.35, -1.2]) { turned(steel, [[z - .16, .34], [z - .15, .42], [z + .15, .42], [z + .16, .34]], 1.5); slab(steel, .34, .62, .3, 0, .92, z, .05); }
      if (detail) { tube(dark, .36, .4, 0, 1.94, -1.78).rotation.x = P2; tube(dark, .36, .4, .4, 1.5, -1.78).rotation.y = P2; turned(mark, [[-3.45, .53], [-3.44, .565], [-3.32, .565], [-3.31, .53]], 1.5); both(s => { for (let i = 0; i < 5; i++) slab(dark, .05, .09, .4, s * .42, -.18, -3.5 - i * .5, .02).rotation.x = .5; tube(steel, .2, .08, s * .4, -.25, -.9).rotation.y = P2; slab(mark, .05, .5, .1, s * .41, -.2, 2.9, .02); }); }
    }
  };
};
