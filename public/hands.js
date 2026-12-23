// 둘러보기에서 쓰는 왼손과 팔: 손가락 마디가 따로 굽는다. 평소의 손(makeHeldModel)은 그대로 두고, 손을 총에서 떼는 동안만 대신 보인다
// 손의 좌표: 손목이 원점, 손가락은 -z, 손등은 +y, 엄지는 +x 쪽. pose({ p 손목, q 손의 방향(쿼터니언), elbow 팔꿈치의 자리, up 팔의 위쪽, curl [엄지, 검지, 나머지] 0 폄 ~ 1 쥠 })
window.hands = (THREE, { pm, rbox, bake, mat }) => {
  const V = (...a) => new THREE.Vector3(...a), Y = V(0, 1, 0), x = V(), y = V(), z = V(), M = new THREE.Matrix4();
  return colors => {
    const leather = pm('#17202b', .75, 0), guard = pm('#3b4b57', .48, .35), trim = pm(colors[2], .42, .2), cloth = pm(colors[0], .78, 0), root = new THREE.Group();
    const piece = (fill, parent = root) => { const g = new THREE.Group(); fill((geo, m, a, b, c) => { const o = new THREE.Mesh(geo, m); o.position.set(a, b, c); g.add(o); return o; }); const o = new THREE.Mesh(bake(g), mat); o.renderOrder = -3; parent.add(o); return o; };
    const box = (put, m, a, b, c, w, h, d) => put(rbox(w, h, d, .32), m, a, b, c), tube = (put, m, r1, r2, len, d) => put(new THREE.CylinderGeometry(r1, r2, len, 12), m, 0, d, 0);
    // 소매: +y가 팔꿈치 쪽, +z가 위쪽
    const arm = piece(p => { tube(p, cloth, .85, .56, 6.6, 3.9); tube(p, guard, .79, .76, .46, 2.75); tube(p, trim, .82, .82, .09, 3.02); tube(p, leather, .82, .84, .15, 3.78); tube(p, guard, .86, .81, .12, 4.1); for (let j = 0; j < 4; j++) box(p, j === 2 ? trim : guard, 0, 1.95 + j * .48, .6, .72, .36, .19); tube(p, leather, .62, .47, .95, .46); tube(p, trim, .72, .7, .18, 1); tube(p, guard, .73, .73, .23, 1.23); for (let i = 0; i < 3; i++) tube(p, leather, .76, .71, .17, 1.77 + .32 * i); p(new THREE.SphereGeometry(.46, 12, 8), leather, 0, 0, 0); });
    const palm = piece(p => { box(p, leather, 0, 0, -.52, .98, .52, 1.12); box(p, guard, 0, .25, -.5, .82, .16, .74); box(p, trim, 0, .345, -.52, .5, .05, .1); box(p, leather, .3, -.12, -.36, .46, .46, .62); });
    // 마디 하나: 관절이 원점이고 -z로 뻗는다
    const bone = (xs, len, w, plate, parent, at) => { const o = piece(p => xs.forEach(a => { box(p, leather, a, 0, -len / 2, w, w * 1.05, len + .1); if (plate) box(p, guard, a, w * .5, -len / 2, w * .74, .08, len * .66); }), parent); o.position.set(...at); return o; };
    const chain = (xs, k, at, w) => { const a = bone(xs, .46 * k, w, 1, palm, at), b = bone(xs, .35 * k, w * .94, 1, a, [0, 0, -.46 * k]), c = bone(xs, .27 * k, w * .86, 0, b, [0, 0, -.35 * k]); return [a, b, c]; };
    const index = chain([0], 1.04, [.36, .04, -1.02], .245), rest = chain([-.24, 0, .24], 1, [-.13, .04, -1.04], .235), thumb = [bone([0], .5, .29, 1, palm, [.44, -.1, -.3]), null]; thumb[1] = bone([0], .4, .26, 0, thumb[0], [0, 0, -.5]);
    const reach = V(.36, .02, -2.2); // 편 검지의 끝
    return { root, reach, pose({ p, q, elbow, up = Y, curl, thumb: th }) { const [t, i, r] = curl; root.position.set(0, 0, 0); palm.position.copy(p); palm.quaternion.copy(q);
      y.copy(elbow).sub(p).normalize(); x.crossVectors(y, up).normalize(); z.crossVectors(x, y); arm.quaternion.setFromRotationMatrix(M.makeBasis(x, y, z)); arm.position.copy(p);
      for (const [f, c] of [[index, i], [rest, r]]) { f[0].rotation.x = .06 - 1.35 * c; f[1].rotation.x = -.1 - 1.5 * c; f[2].rotation.x = -.08 - 1.1 * c; } thumb[0].rotation.set(-.15 - .55 * t, -.75 + .95 * t, 0, 'YXZ'); thumb[1].rotation.set(-.1 - .5 * t, .15 + .5 * t, 0, 'YXZ'); if (th) { thumb[0].rotation.set(th[0], th[1], 0, 'YXZ'); thumb[1].rotation.set(th[2], th[3], 0, 'YXZ'); } } };
  };
};
