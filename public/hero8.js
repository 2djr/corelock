// 영웅 총 여덟 종(서리결정, 용암굴, 태엽공방, 단청, 청자, 독버섯, 로켓 발사, 해적선): relief8.js의 부품을 총 종류에 맞게 골라 끼우고, 핵심 장치를 움직인다
// 부품은 tools/hero.py가 블렌더로 빚어 옆, 위, 뒤에서 구운 것. 좌표는 게임 단위 [가운데에서 바깥, 높이, 앞뒤(앞이 -)]
window.hero8 = (THREE, H) => {
  const { pm, gmat, pulseMat } = H, TAU = Math.PI * 2, P2 = Math.PI / 2, cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sm = (T, a, b) => { const u = cl((T - a) / (b - a)); return u * u * (3 - 2 * u); }, hump = (T, a, b, c, d) => sm(T, a, b) * (1 - sm(T, c, d)), back = (T, a, b, k = 1.5) => { const u = cl((T - a) / (b - a)) - 1; return 1 + (k + 1) * u * u * u + k * u * u; }, after = (T, k) => T >= 0 ? Math.exp(-T * k) : 0;
  const fine = {}, skin2 = k => fine[k] ||= Object.assign(new THREE.MeshLambertMaterial(), { userData: { gloss: .3, pat: 2 } }); // pat 2: 법선을 그림에서 통째로 읽는 면
  const read = t => { const o = [], c = i => { const v = t.charCodeAt(i); return v - (v > 92 ? 36 : 35); }; for (let i = 0; i < t.length; i++) { const v = c(i); o.push(v < 43 ? v : 43 + (v - 43) * 91 + c(++i)); } return o; }; // tools/hero_mesh.py의 text
  // 부품 하나 → [그림이 정면으로 닿는 면, 늘어난 그림이 닿는 옆면]
  function mod(R, name, lo) {
    const p = R[lo ? 'lo' : 'hi'].find(p => p.n === name), key = lo ? 'G0' : 'G1'; if (p[key]) return p[key];
    const [xs, ys, hs] = p.v.map(t => { let a = 0; return read(t).map(d => a += d & 1 ? -(d + 1) / 2 : d / 2); }), k = read(p.k), q = read(p.q), f = [], e = [], es = new Set(); let top = 0; for (const c of read(p.f)) f.push(c ? top - c : top++);
    for (let i = 0; i < f.length; i++) es.add(f[i] * 4096 + f[i % 3 < 2 ? i + 1 : i - 2]); for (const c of es) { const a = Math.floor(c / 4096), b = c % 4096; if (!es.has(b * 4096 + a)) e.push(a, b); }
    const u = R.u, A = p.at, out = [0, 1].map(() => ({ P: [], N: [], U: [], I: [], id: new Map() }));
    const vert = (g, i, s, view, flat, n) => { // s 왼쪽 -1 오른쪽 1, view 0 옆 1 위 2 뒤, flat 가운데로 내린 점
      const id = n ? -1 : i * 12 + (s + 1) * 3 + view * 2 + flat; if (!n && g.id.has(id)) return g.id.get(id);
      const x = xs[i] / 2, y = ys[i] / 2, d = flat ? 0 : hs[i] / 2, j = g.P.length / 3; g.P.push(s * d / u, p.o[1] - y / u, p.o[0] + x / u); g.N.push(...(n || (view ? view > 1 ? [0, 0, 1] : [0, 1, 0] : [s, 0, 0])));
      const [a, b] = view ? view > 1 ? [A[4] + d, A[5] + y] : [A[2] + x, A[3] + d] : [A[0] + x, A[1] + y]; g.U.push(a / R.w, 1 - b / R.h); if (!n) g.id.set(id, j); return j; };
    for (const s of [-1, 1]) {
      const tri = (g, a, b, c) => s < 0 ? g.I.push(a, b, c) : g.I.push(a, c, b);
      for (let i = 0; i < k.length; i++) tri(out[0], ...[0, 1, 2].map(j => vert(out[0], f[i * 3 + j], s, k[i], 0)));
      for (let i = 0; i < e.length / 2; i++) { const a = e[i * 2], b = e[i * 2 + 1], w = q[i], g = out[w ? 0 : 1], dz = xs[b] - xs[a], dy = ys[a] - ys[b], l = Math.hypot(dz, dy) || 1, n = w ? 0 : [0, -dz / l, dy / l], c = [[b, 0], [a, 0], [a, 1], [b, 1]].map(([i, t]) => vert(g, i, s, w, t, n)); tri(g, c[0], c[1], c[2]); tri(g, c[0], c[2], c[3]); }
    }
    return p[key] = out.map(g => { const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(g.P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(g.N, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(g.U, 2)); o.setIndex(g.I); o.userData.uv = 1; return o; });
  }
  // 총마다 [앞손잡이 부품, 그 길이, 총열 굵기, 소염기 크기, 탄창 크기(폭, 길이, 앞뒤)]
  const LONG = { smg: ['foreS', 1.9, .17, .92, [.9, 1.12, .62]], carbine: ['foreS', 1.9, .17, 1, [1, .94, 1]], rifle: ['foreL', 3.2, .17, 1, [1, 1, 1]], dmr: ['foreL', 3.2, .17, 1.08, [1, .66, 1.06]], sniper: ['foreL', 3.2, .2, 1.25, [1.05, .56, 1.12]], lmg: ['foreL', 3.2, .22, 1.22, 0], shotgun: [0, 0, .24, 0, 0] };
  // 테마마다 [총열 색, 장식 색, 핵심 장치]. q.dev(이름, 자리, 움직임, 더할 것): 부품 하나를 따로 움직인다
  const MORE = {
    gear(q) { // 큰 바퀴와 작은 바퀴가 맞물려 돌고, 이은 팔이 끄덕인다. 쏘면 한 칸씩 튄다
      const tick = (t, st) => { const a = t * 1.1, n = Math.floor(a), f = a - n; return (n + sm(f, .55, .8)) * .32 + st.turn + (1 - st.eq) ** 2 * 8 + .5 * after(st.since, 14) + 5 * sm(st.sec, .4, 3.2) + 4 * sm(st.kill, 0, 1.2); };
      const c = q.big ? [0, .1, -2.08] : q.at;
      q.dev('wheel', c, (o, t, st) => { o.rotation.x = tick(t, st); }, q.k); if (q.big) { q.dev('wheel2', [0, .46, -1.22], (o, t, st) => { o.rotation.x = -tick(t, st) * 20 / 14; }); q.dev('arm', c, (o, t, st) => { o.rotation.x = -.1 + .09 * Math.sin(tick(t, st) * 2); }); }
      if (q.fore) q.dev('bal', [0, .3, q.L > 2 ? -3.95 : -3.72], (o, t, st) => { o.rotation.x = .9 * Math.sin(t * 5.2) * (1 - .6 * st.ads) + st.turn; });
      if (q.big) q.dev('key', [0, .88, q.scoped ? .42 : .2], (o, t, st) => { o.rotation.y = P2 * .0 + (st.rl > 0 ? TAU * 1.5 * sm(st.rl, .6, .95) : 0) + TAU * 2 * sm(st.sec, .5, 2.6) - (1 - st.eq) ** 2 * 6 + .04 * Math.sin(t * 2); o.position.y -= .72 * st.ads; }); // 조준할 때는 총 속으로 들어가 시야를 가리지 않는다
    },
    ice(q) { // 고리 안의 얼음 핵: 천천히 돌고, 쏘거나 처치하면 부풀었다 가라앉는다
      q.dev('orb', q.big ? [0, .1, -2.08] : q.at, (o, t, st) => { o.rotation.x = t * .5 + st.turn + 5 * sm(st.sec, .5, 3) + 3 * (1 - st.eq) ** 2; o.scale.multiplyScalar(back(st.eq, .3, .8, 1.6) * (1 + .03 * Math.sin(t * 2.2) + .12 * after(st.since, 9) + .22 * hump(st.sec, .9, 1.6, 2.6, 3.2) + .25 * hump(st.kill, 0, .15, .4, 1.1))); }, q.k, q.big ? 0 : q.rim);
    },
    lava(q) { // 끓는 웅덩이와 그 둘레의 돌판: 쏘면 돌판이 벌어졌다 다시 물린다
      const c = q.big ? [0, .1, -2.08] : q.at, open = (t, st) => .02 * Math.sin(t * 1.6) + .1 * after(st.since, 8) + .2 * hump(st.sec, .6, 1.4, 2.6, 3.2) + .3 * (1 - back(st.eq, .35, .85, 1.4)) + .2 * hump(st.kill, 0, .12, .5, 1.2) + .12 * (st.rl > 0 ? hump(st.rl, .1, .3, .6, .8) : 0);
      q.dev('pool', c, (o, t, st) => { const p = .5 + .5 * Math.sin(t * 1.9); o.scale.x *= 1 + .05 * p + .4 * open(t, st); o.rotation.x = .25 * Math.sin(t * .7); }, q.k); q.dev('plate', c, (o, t, st) => { const u = open(t, st); o.scale.x *= 1 + u * .5; o.scale.y *= 1 + u * .5; o.scale.z *= 1 + u * .5; }, q.k);
    },
    eaves(q) { // 가운데 연꽃: 느리게 돌고, 둘러볼 때 한 바퀴 피었다 오므린다
      q.dev('lotus', q.big ? [0, .1, -2.08] : q.at, (o, t, st) => { o.rotation.x = t * .35 + st.turn + TAU * sm(st.sec, .6, 2.8) + 1.05 * Math.round(st.shots) * .2 - .2 * after(st.since, 12) + 3 * (1 - st.eq) ** 2 + TAU * sm(st.kill, 0, 1); const b = back(st.eq, .3, .8, 1.5) * (1 + .1 * hump(st.sec, 1, 1.8, 2.6, 3.2) + .1 * hump(st.kill, 0, .2, .5, 1.2)); o.scale.y *= b; o.scale.z *= b; }, q.k);
    },
    celadon(q) { // 향로: 뚜껑이 숨 쉬듯 들썩이고, 쏘면 달그락거린다
      const c = q.big ? [0, -.04, -2.08] : q.at, s = q.big ? 1.22 : q.k, m = Array.isArray(s) ? s[1] : s, sway = (o, t, st) => { o.rotation.y = .25 * Math.sin(t * .6) + st.turn + TAU * sm(st.sec, .5, 2.6); o.rotation.x = .05 * Math.sin(st.since * 38) * after(st.since, 7); };
      q.dev('burner', c, sway, s); q.dev('lid', [c[0], c[1] + .23 * m, c[2]], (o, t, st) => { sway(o, t, st); o.position.y += m * (.012 + .012 * Math.sin(t * 1.7) + .1 * after(st.since, 10) * Math.abs(Math.sin(st.since * 24)) + .26 * hump(st.sec, .9, 1.4, 2.4, 3) + .3 * hump(st.kill, 0, .12, .5, 1.1)); }, s);
    },
    shroom(q) { // 버섯: 숨 쉬듯 갓을 폈다 오므린다. 조준하면 시야를 비켜 움츠린다
      const grow = (i, f = 0) => (o, t, st) => { const p = .025 * Math.sin(t * 1.8 + i) - .22 * after(st.since, 11) + .14 * hump(st.sec, .7 + i * .12, 1.2 + i * .12, 2.6, 3.2) + .22 * hump(st.kill, 0, .12, .4, 1), g = Math.max(.001, back(st.eq, .3 + i * .08, .75 + i * .08, 1.8)) * (1 - f * st.ads); o.scale.x *= g * (1 + p); o.scale.z *= g * (1 + p); o.scale.y *= g * (1 - p * .8); o.rotation.z = .02 * Math.sin(t * 1.1 + i * 2); };
      const one = (s, x, y, z) => { q.put('stemA', x, y, z, s); q.put('capA', x, y, z, s); }; // y: 갓의 밑단
      if (!q.big) { const [, y, z] = q.at, s = q.knife ? .3 : .42; q.dev(null, [0, y - .1, z], grow(0), 1, () => q.both(e => one(s, e * (q.knife ? .2 : .42), y + .1, z))); return; }
      q.dev(null, [0, -.4, -2.05], grow(0), 1, () => q.both(e => one(1.05, e * .56, .26, -2.05)));
      if (!q.scoped) q.dev(null, [.12, .95, -1.35], grow(1, .8), 1, () => one(1.35, .12, 1.72, -1.35)); else q.dev(null, [0, .5, -.2], grow(1, .5), 1, () => q.both(e => one(.45, e * .42, .74, -.3)));
      const z0 = q.fore ? -3.35 : -2.75; q.dev(null, [-.1, .85, z0], grow(2, .8), 1, () => { one(1.06, -.1, 1.5, z0); one(.34, .24, 1.12, z0 + .62); }); { const z = q.w === 'smg' ? 1.6 : 2.05; q.dev(null, [0, .85, z], grow(3, .97), 1, () => one(.54, 0, 1.2, z)); } if (q.fore) { const z = q.front + .55; q.put('stemA', .1, 1.02, z, .62); q.put('capA', .1, 1.02, z, .62); q.put('capA', -.16, .86, z + .55, .3); q.put('stemA', -.16, .86, z + .55, .3); }
    },
    rocket(q) { // 발사대의 로켓: 쏠 때마다 꼬리에 불이 붙고, 둘러보거나 처치하면 일어서서 날아올랐다가 돌아온다
      const c = q.big ? [0, .24, -1.95] : q.at, m = q.big ? 1.16 : q.knife ? .34 : .5, X = q.big ? .33 : q.knife ? .16 : .34, up = st => hump(st.sec, .7, 1.3, 2.7, 3.3), fly = st => sm(st.sec, 1.2, 2) * (1 - sm(st.sec, 2.1, 2.9)) + 1.6 * hump(st.kill, 0, .35, .7, 1.5), pose = (o, t, st) => { const u = up(st), f = fly(st); o.position.x += 0; o.scale.x *= 1 + .9 * Math.max(u, Math.min(1, hump(st.kill, 0, .12, 1, 1.5))); o.position.z += (.02 * Math.sin(t * 30) * after(st.since, 9) - .07 * after(st.since, 12) - (1 - st.eq) ** 2 * 3 - 1.6 * hump(st.kill, 0, .4, .7, 1.5)) * m; o.position.y += u * .3 * m + f * .8 * m * (st.sec > 0 ? 1 : 0); o.rotation.x = u * P2 * .92; };
      q.dev(null, c, pose, 1, () => q.both(e => q.put('ship', e * X, c[1], c[2], [m * .88, m * .88, m * 1.1])));
      if (q.fore || !q.big) q.dev(null, c, (o, t, st) => { pose(o, t, st); const f = Math.max(after(st.since, 7), Math.min(1, fly(st) * 1.4)); o.visible = f > .03; if (o.visible) o.scale.multiplyScalar(.75 + .25 * f + .08 * Math.sin(t * 40)); }, 1, () => q.both(e => q.put('flame', e * X, c[1], c[2] + .73 * m, m)));
      if (q.fore && !q.scoped && q.L > 2) q.put('fgrip', 0, -.7, -3.62, .8);
    },
    pirate(q) { // 조타륜이 흔들리고, 돛대는 조준할 때 앞으로 접힌다
      q.dev('helm', q.big ? [0, .1, -2.08] : q.at, (o, t, st) => { o.rotation.x = .16 * Math.sin(t * .7) + .06 * Math.sin(t * 1.9) + st.turn + .55 * after(st.since, 5) * Math.sin(st.since * 11) + TAU * 1.5 * sm(st.sec, .5, 2.8) + 4 * (1 - st.eq) ** 2 + TAU * sm(st.kill, 0, 1); }, q.k);
      if (!q.big || !q.fore) return; const down = (o, t, st, i) => { o.rotation.x = -1.5 * Math.max(st.ads, 1 - sm(st.eq, .35 + i * .12, .8 + i * .1)) + .025 * Math.sin(t * 1.3 + i) + .16 * after(st.since, 7) * Math.sin(st.since * 17); o.rotation.z = .02 * Math.sin(t * .9 + i); };
      const M = q.L > 2 ? [[-5.35, 1.04], [-4.2, 1.25]] : [[-4.05, 1]]; M.forEach(([z, s], i) => q.dev(null, [0, .86, z], (o, t, st) => down(o, t, st, i), 1, () => { q.put('mast', 0, .86, z, s); if (i === M.length - 1) q.put('flag', 0, .86 + 1.55 * s, z, s); }));
      if (q.L > 2) q.dev('stay', [0, .86, -4.2], (o, t, st) => { const k = Math.max(st.ads, 1 - sm(st.eq, .6, .9)); o.visible = k < .5; o.scale.y *= 1 - k; });
    },
  };
  const LOOK = { gear: { bar: ['#9a7440', .55, .9], trim: ['#d2a657', .6, 1] }, ice: { bar: ['#3d4e62', .4, .5], trim: ['#5d7f9c', .5, .8] }, lava: { bar: ['#3a3331', .35, .5], trim: ['#9a4a22', .5, .8] }, eaves: { bar: ['#6b3826', .3, .2], trim: ['#c29a4c', .55, .95] }, celadon: { bar: ['#aab2b2', .55, .9], trim: ['#d0d6d6', .6, 1] }, shroom: { bar: ['#43304c', .35, .2], trim: ['#6fe0bb', .3, 0] }, rocket: { bar: ['#4a4e54', .45, .8], trim: ['#e0672a', .35, .1] }, pirate: { bar: ['#5d4a38', .45, .85], trim: ['#a98646', .5, .95] } };
  function gun(w, R, k, detail, { g, part, tube, moving, end, grip }, deco) {
    const lo = detail < 2, skin = [skin2(k), H.castSkin(k)], C = LOOK[deco], bar = pm(...C.bar), trim = pm(...C.trim), dark = pm('#17191d', .3, .5);
    const put = (n, x = 0, y = 0, z = 0, s = 1, rx = 0) => mod(R, n, lo).map((geo, i) => { const o = part(geo, skin[i], x, y, z); Array.isArray(s) ? o.scale.set(...s) : o.scale.setScalar(s); o.rotation.x = rx; return o; });
    const has = n => R.hi.some(p => p.n === n), lathe = (rows, m, y = .13) => part(new THREE.LatheGeometry(rows.map(([z, r]) => new THREE.Vector2(r, z)).reverse(), detail > 1 ? 28 : detail ? 14 : 8).rotateX(P2), m, 0, y, 0);
    const barrel = (a, b, r, y) => lathe([[a, 0], [a, r], [b, r], [b, 0]].map(([z, q]) => [z, q]), bar, y);
    const both = f => [1, -1].forEach(f), kit = { w, R, both, knife: w === 'knife', rim: (p, s) => both(e => { const o = part(new THREE.TorusGeometry(.3, .045, 6, 24).rotateY(P2), trim, e * .33, p[1], p[2]); o.userData.still = 1; }), part, put, has, moving, detail, lo, bar, trim, dark, k: 1, big: 0, fore: 0, L: 0, dx: 0, lathe, mover: null,
      dev: (n, p, f, s = 1, more = 0) => moving(kit.mover ? (o, t, st) => { kit.mover(o, t, st); f(o, t, st); } : f, p, () => { if (n) put(n, ...p, s); more && more(p, s); }) };
    if (w === 'knife') { put('knife'); g.userData.at = (X, Y, e) => [e * .2, .05, (X - 600) / 170]; if (detail) { kit.at = C.knife || [0, .02, .1]; kit.k = [.5, .3, .3]; MORE[deco](kit); } return; }
    if (!grip) { // 권총: 개머리판 없이 손잡이 속에 탄창이 든다
      g.userData.at = (X, Y, e) => [e * .38, .13 + (150 - Y) / 150, (X - 600) / 150 - 1.4];
      if (w === 'magnum') { put('mframe'); barrel(-6.62, -6.2, .2, .2); moving('drum', [0, -.05, -1.35], () => put('cyl')); for (const e of [-1, 1]) put('ears', .17 * e, .34, .02, [.5, .3, .5]); part(new THREE.BoxGeometry(.07, .22, .16), trim, 0, .72, -5.95); kit.at = C.mag6 || [0, .1, -3.3]; }
      else {
        put('pframe'); const long = w === 'burst'; barrel(long ? -4.9 : -4.2, -3.7, .15, .28); if (long) for (const o of put('muz', 0, .165, end, .88)) o.scale.x = 1.05;
        moving('slide', [0, .3, 0], () => { put('pslide'); for (const e of [-1, 1]) put('ears', .17 * e, .34, .02, [.5, .3, .5]); part(new THREE.BoxGeometry(.07, .2, .16), trim, 0, .72, -3.6); });
        moving('mag', [0, -2.2, .2], () => { put('pmag', 0, long ? -.52 : 0, long ? .13 : 0); if (long) { const o = part(new THREE.BoxGeometry(.44, .6, .84), bar, 0, -2.55, .42); o.rotation.x = -.22; } });
        kit.at = C.pist || [0, .28, -1.6]; kit.mover = (o, t, st) => H.PARTS.slide(o, t, st);
      }
      if (detail) { kit.k = [.85, .5, .5]; MORE[deco](kit); } return;
    }
    const [fore, L, r, mz, ms] = LONG[w], front = -3 - L, scoped = w === 'sniper' || w === 'dmr';
    g.userData.at = (X, Y, e) => [e * .42, .13 + (150 - Y) / 83, (X - 700) / 83];
    put('core'); if (w !== 'shotgun') put('well', 0, 0, 0, w === 'lmg' ? [1.15, 1, 1] : 1);
    if (fore) { put(fore, 0, 0, -3); if (!scoped) put('fs', 0, 0, front); barrel(end + 1.15 * mz, front + .1, r); for (const o of put('muz', 0, .13 * (1 - mz), end, mz)) o; if (end + 1.25 * mz < front - .4) lathe([[front - .5, 0], [front - .5, r + .07], [front - .3, r + .07], [front - .3, 0]], trim); }
    else { // 산탄총: 굵은 총열과 그 밑의 탄창 관, 앞뒤로 당기는 덮개
      lathe([[end, .15], [end, .27], [end + .06, .3], [end + .5, .3], [end + .56, .25], [-2.9, .25], [-2.9, 0]], bar, .22); lathe([[end, .15], [end + 1, .15], [end + 1, 0]], dark, .22); lathe([[end + 1, 0], [end + 1, .18], [end + 1.1, .23], [-2.9, .23]], bar, -.34); for (const z of [end + 1.35, end + 1.7]) { lathe([[z, 0], [z, .3], [z + .16, .3], [z + .16, 0]], trim, -.34); lathe([[z, 0], [z, .33], [z + .16, .33], [z + .16, 0]], trim, .22); }
      part(new THREE.BoxGeometry(.14, .08, -2.95 - end - .3), dark, 0, .5, (end - 2.95) / 2); part(new THREE.BoxGeometry(.08, .2, .14), trim, 0, .6, end + .4); moving('pump', [0, 0, grip], () => put('pump', 0, 0, grip)); }
    put(w === 'smg' ? 'stocks' : 'stock');
    if (w === 'lmg') { moving('mag', [0, -.5, -2.1], () => put('drum')); if (detail) for (const e of [-1, 1]) { const o = part(new THREE.CylinderGeometry(.06, .05, 1.9, 8), bar, e * .42, -1.0, -5.7); o.rotation.z = e * .42; o.rotation.x = .1; part(new THREE.BoxGeometry(.2, .1, .34), dark, e * .82, -1.88, -5.6); } if (detail) part(new THREE.BoxGeometry(.5, .2, .4), dark, 0, -.42, -5.75); }
    else if (ms) moving('mag', [0, -.5, -2.1], () => put('mag', 0, -.8 + .8 * ms[1], -2.1 + 2.1 * ms[2], ms));
    if (scoped) put('scope'); else for (const e of [-1, 1]) put('ears', .27 * e, 0, -.5); if (!detail) return;
    if (!scoped) { const o = part(new THREE.TorusGeometry(.2, .035, 6, 24), trim, 0, 1.36, -.5); o.scale.y = 1.05; }
    if (w !== 'shotgun') moving('bolt', [.4, .5, -.55], () => { const s = w === 'sniper' ? 1.5 : 1, o = part(new THREE.CylinderGeometry(.06 * s, .06 * s, .42 * s, 10), bar, .42 + .1 * s, .6, -.12); o.rotation.z = P2; part(new THREE.SphereGeometry(.11 * s, 12, 8), trim, .54 + .28 * s, .6, -.12); });
    Object.assign(kit, { big: 1, fore: fore ? 1 : 0, L, scoped, front, at: [0, .1, -2.08] }); MORE[deco](kit);
  }
  return { gun, MORE, own: 0 };
};
