// ---- 숨비 ----
const BUOY_H = 100, seaMats = [['#ff7a1f', .5], ['#ffe2c0', .95]].map(([color, opacity]) => new THREE.MeshBasicMaterial({ color, opacity, transparent: true, depthTest: false, depthWrite: false, fog: false })), subs = {}; let tideOn = 0; // BUOY_H는 rules.js와 같다
function buoySeen({ v: [, id, x, y], z }) { const p = { x, y }; if (id === myId) { play('spop', 1); note('테왁이 떨어졌습니다'); } else at('spop', p, 1200, .9); emit('spark', 26, { ...p, h: z - fl0(x, y) + BUOY_H, v: 170, up: [-40, 160], life: [.3, .6], s: [3, 1.2], c: ['#ff7a1f', '#ffd0a0'], g: 420 }); emit('puff', 5, { ...p, h: z - fl0(x, y) + BUOY_H, r: 6, v: 40, life: [.4, .7], s: [8, 22], c: ['#dffcf2'], a: .5 }); }
const tideIn = (x, y, z) => seaIn() > 0 && Math.hypot(x - M.sea[0], y - M.sea[1]) < M.sea[2] && z < 60 || S.tide && S.tide[4] <= now0() && Math.hypot(x - S.tide[0], y - S.tide[1]) < S.tide[2] && z < S.tide[6] + 80, now0 = () => S.pz ? 0 : performance.now() - leftAt;
function sumbiFrame(now, dt) {
  for (const [id, team] of S.flo || []) { const q = manOf(id); if (!q) continue; const z = q.z || 0, bob = Math.sin(now / 260) * 3, ours = S.my?.t == null || team === S.my.t; if (!ours && q !== me && !q.vis) continue; // 띄운 편은 벽 너머로도 본다
    if (!subs['b' + id]) { subs['b' + id] = 1; if (id === myId) { play('sbuoy', 1); note('테왁이 걸렸습니다. 머리 위 부표를 쏘면 터집니다'); } else at('sbuoy', q, 1300, .9); }
    if (id === myId) { const m = addM(unitBox, null, '#efe4c8', .8); m.scale.set(.9, 62, .9); m.position.set(q.x - Math.cos(yaw) * 5, z + 62, q.y - Math.sin(yaw) * 5); dyn.add(m); } else { const m = addM(unitBox, null, '#efe4c8', .95); m.scale.set(1.1, 48, 1.1); m.position.set(q.x, z + 67 + bob / 2, q.y); dyn.add(m); }
    prop('buoy', q.x, z + BUOY_H + bob, q.y, now / 900); if (ours) for (const [i, s] of [[0, 9.4], [1, 3]]) { const m = reMesh(ballGeo, seaMats[i]), far = Math.max(1, Math.hypot(q.x - camera.position.x, q.y - camera.position.z) / 420); m.scale.setScalar(s * far); m.position.set(q.x, z + BUOY_H + bob, q.y); m.renderOrder = 9 + i; dyn.add(m); } }
  for (const k in subs) if (k[0] === 'b' && !(S.flo || []).some(o => 'b' + o[0] === k)) delete subs[k];
  for (const [id, q] of [...others, [myId, me]]) { const f0 = q === me ? myFl() : q.fl, dirt = dug(id, f0), on = !!(f0 & FL.dive) && !dirt, mine = q === me; if (mine && f0 & FL.dive) me.dirt = dirt; if (on !== !!subs['d' + id]) { // 물에 들 때와 숨을 내쉴 때
      if (on) subs['d' + id] = 1; else delete subs['d' + id]; if (mine) play(on ? 'sdive' : 'sbreath', 1); else at(on ? 'sdive' : 'sbreath', q, on ? 900 : 2000, 1);
      const h = (q.z || 0) - fl0(q.x, q.y); emit('spark', 26, { x: q.x, y: q.y, h: h + 4, r: 14, v: 80, up: [60, on ? 170 : 300], life: [.35, .7], s: [2.8, 1.2], c: ['#e8fff6', '#8dffd6'], g: 460, st: 1.2 }); emit('ring', 3, { x: q.x, y: q.y, h: h + 2, life: [.5, .9], s: [12, 80], c: ['#c8fff0'], a: .8 }); }
    if (on && !mine) { const f = (q.z || 0) - fl0(q.x, q.y), P = (k, n, o) => { const m = rate(n, dt); if (m) emit(k, m, { x: q.x, y: q.y, out: false, ...o, h: f + (o.h || 0) }); }; decal('sumbi3', q.x, q.y, 30, now / 900, .85, f + 1.5); P('ring', 5, { h: 2, r: 5, life: [.6, .9], s: [6, 40], c: ['#e8fff6'], a: .9 }); P('spark', 30, { h: 1, r: 15, up: [20, 90], life: [.25, .5], s: [2.6, 1], c: ['#ffffff', '#a8ffe0'], g: 260 }); } }
  me.sub = (me.sub || 0) + ((myFl() & FL.dive ? 1 : 0) - (me.sub || 0)) * Math.min(1, dt * 12); if (me.sub < .01) me.sub = 0;
  const o = S.tide; if (!o) { if (tideOn > 1) play('sdrain', .9); tideOn = 0; return; } const [x, y, r, team] = o, wait = Math.max(0, o[4] - now0()) / 1000, left = Math.max(0, o[5] - now0()) / 1000; M.ref = o[6];
  if (!tideOn) { tideOn = 1; play('stide', 1); } if (!wait && tideOn < 2) { tideOn = 2; shake = Math.max(shake, .35); }
  const up = wait ? 0 : Math.min(1, (7 - left) / .5, left / .6), f = fl0(x, y), H = 78 * (1 - (1 - Math.max(0, up)) ** 3) + 2; // 물이 차오르고, 끝에 빠진다
  if (wait) disc('warn', x, y, r, '#5fe0b8', '#e8fff6', .8, 1 - wait); else {
    decal('sumbi3', x, y, r, now / 14000, .8, H + Math.sin(now / 700) * 1.5); const m = decal('sumbi3', x, y, r * .985, -now / 11000, .5, H - 2 + Math.sin(now / 500) * 1.5); m.scale.z = -r * .985; // 물낯 두 겹이 서로 어긋나 일렁인다
    const w = addM(seaWall, null, '#0f7a68', .3); w.scale.set(r, H, r); w.position.set(x, f, y); w.renderOrder = 3; dyn.add(w); rim(x, y, r, team);
    const P = (k, n, q) => { const c = rate(n, dt); if (c) emit(k, c, { x, y, out: false, ...q }); }; P('ring', 5, { h: H, r: r * .9, life: [.8, 1.3], s: [6, 34], c: ['#e8fff6'], a: .6 }); P('glow', leanEffects ? 10 : 22, { h: 6, hr: 60, r: r * .9, up: [14, 34], life: [1, 1.8], s: [2.4, 1.4], c: ['#d8fff0', '#c8ff9a'], w: .3 }); }
}
const seaWall = new THREE.CylinderGeometry(1, 1, 1, 48, 1, true).translate(0, .5, 0);
