// ---- 오르도 ----
const MARBLE = '#fffaf0', GILT = '#ffc83d', stoneMat = shadeMat('#ffc83d', .45), statues = []; { const k = stoneMat.onBeforeCompile; stoneMat.customProgramCacheKey = () => 'stone'; stoneMat.onBeforeCompile = sh => { k(sh); sh.vertexShader = sh.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb = vec3( .8, .77, .7 ) * ( .5 + .5 * dot( vColor.rgb, vec3( .333 ) ) );'); }; } // 석상: 옷 색을 지우고 돌빛만 남긴다
const forgot = () => !!(S?.my?.al && myFl() & FL.fgt); // 기억 지우기에 걸렸는가: 지도, 탄약 수, 이름표를 못 본다
function domeCut(dx, dy, slope, far) { // 내 탄이 적의 불가침 막에 닿는 거리. rules.js의 domeOf와 같은 셈: 막 밖에서 쏜 탄만 막힌다
  const wait = S.pz ? 0 : performance.now() - leftAt; let best = Infinity;
  for (const [x, y, r, key, team, age, , , , z = 0] of S.tools || []) { if (key !== 'ordo1' || team === S.my.t || age + wait > 3000 || Math.hypot(me.x - x, me.y - y) < r) continue; const d = rayCircle(me.x, me.y, dx, dy, x, y, r), h = eye() + slope * d - z; if (d < far && h > -20 && h < 95) best = Math.min(best, d); }
  return best;
}
function ordoSeen({ t, v, z }, now) {
  const [x, y] = v, p = { x, y }, h = z - fl0(x, y);
  if (t === 'dome') { const a = Math.atan2(v[3] - y, v[2] - x), o = (S.tools || []).filter(o => o[3] === 'ordo1').sort((a, b) => Math.hypot(a[0] - x, a[1] - y) - Math.hypot(b[0] - x, b[1] - y))[0]; if (!o) return; // 막에 맞은 총알
    const n = Math.hypot(v[2] - x, v[3] - y) || 1, d = rayCircle(v[2], v[3], (x - v[2]) / n, (y - v[3]) / n, o[0], o[1], o[2]), k = d < n ? d : n - 30, q = { x: v[2] - Math.cos(a) * k, y: v[3] - Math.sin(a) * k, h: h + 26 };
    at('odome', q, 1100, .9, { rate: jit() }); emit('ring', 2, { ...q, life: [.25, .4], s: [4, 34], c: [MARBLE, GILT] }); emit('shard', 9, { ...q, v: 110, up: [-20, 90], life: [.25, .5], s: [4, 1.4], c: [MARBLE, GILT], g: 300, spin: 8 }); return; }
  if (t === 'crumble') { at('ofall', p, 1500); emit('shard', 46, { ...p, h: 4, hr: 80, r: 20, v: 110, up: [20, 190], life: [.6, 1.2], s: [9, 3], c: [MARBLE, '#b5afa5', GILT], g: 520, spin: 7 }); emit('puff', 9, { ...p, h: 6, hr: 30, r: 18, v: 60, up: [8, 40], life: [.6, 1.2], s: [16, 44], c: ['#e8e4da', '#b5afa5'], a: .5, dr: 2 }); return; }
  const [, , a, id, tx, ty, tz] = v, who = S.roster.find(o => o.id === id), q = others.get(id), T = { x: tx, y: ty }, mine = id === myId; // 가짜 최후: 쓰러진 자리에는 석상이 남고, 진짜는 왕좌에서 일어난다
  if (who) { const g = makeModel({ n: '', t: who.t, c: who.c, w: who.w }), u = g.userData; for (const m of g.children) if (m.isSkinnedMesh && m !== u.sil) m.material = stoneMat; u.gun.clear(); u.gun.material = stoneMat; if (u.head) u.head.material = stoneMat; u.tag.visible = false; g.position.set(x, z, y); g.rotation.y = -a; animModel(g, { spd: 0, cz: q?.cz }, now, .016); statues.push({ g, x, y, h, t: now }); }
  if (q) Object.assign(q, { x: tx, y: ty, z: tz, tx, ty, tz }); if (mine) { me.x = tx; me.y = ty; me.rope = null; if (M.boxes) { me.z = tz; me.vz = 0; } me.wakeT = now; shake = Math.max(shake, .6); play('owake', 1); note('석상이 대신 쓰러졌습니다. 왕좌에서 다시 일어났습니다'); } else { at('owake', T, 1600); at('ofall', p, 1200, .7); }
  kitWave(tx, ty, 120, 'ordo', now); M.ref = tz; const f = fl0(tx, ty); beam([tx, f, ty], [tx, f + 260, ty], 16, GILT, .7, { w1: 4 }); emit('shard', 40, { ...T, h: 2, hr: 60, r: 26, edge: 1, v: 60, up: [40, 200], life: [.5, 1.1], s: [7, 2], c: [MARBLE, '#b5afa5', GILT], g: 260, spin: 6 }); M.ref = z;
}
function ordoFrame(now) {
  for (let i = statues.length - 1; i >= 0; i--) { const o = statues[i], k = (now - o.t) / 1000, p = { x: o.x, y: o.y }; // 석상: 금이 가다가 1초 뒤 부서진다
    if (k < 1) { if (k > .25 && Math.random() < .3) { const t = Math.random() * TAU, y0 = o.g.position.y + 6 + Math.random() * 24; zigzag([o.x + Math.cos(t) * 7, y0, o.y + Math.sin(t) * 7], [o.x + Math.cos(t + .5) * 6, y0 + 12, o.y + Math.sin(t + .5) * 6], 1.3, '#ffcf5a', .16, { n: 4 }); } o.g.rotation.x = k > .7 ? (k - .7) * .5 : 0; continue; }
    statues.splice(i, 1); dropModel(o.g); emit('shard', 44, { ...p, h: o.h + 2, hr: 38, r: 9, v: 80, up: [10, 120], life: [.5, 1], s: [6, 2], c: [MARBLE, '#b5afa5', '#dedad0', GILT], g: 520, spin: 8 }); emit('puff', 6, { ...p, h: o.h + 4, hr: 20, r: 8, v: 40, up: [6, 24], life: [.5, 1], s: [10, 30], c: ['#e8e4da', '#b5afa5'], a: .5, dr: 2 }); }
}
function throneDraw(x, y, z, team, a, hp, ms, now) { // 가짜 최후의 왕좌. 테두리가 지켜 주는 범위이고, 위의 막대는 내구도와 남은 시간이다
  const left = Math.max(0, ms - (S.pz ? 0 : now - leftAt)), up = 1 - (1 - Math.min(1, (8000 - left) / 450)) ** 3, f = M.floor(x, y, z), foe = foeOf(team); M.ref = z || 0; prop('throne', x, f - 90 * (1 - up), y, a); rim(x, y, 300 * up, team);
  if (Math.random() < .3) emit('shard', 1, { x, y, h: 4, hr: 70, r: 28, edge: 1, up: [16, 46], life: [.7, 1.2], s: [3.4, 1.2], c: [hp < 75 ? '#ff9c86' : MARBLE, GILT], spin: 3 }); if (up < 1) emit('puff', 1, { x, y, h: 3, r: 26, v: 50, up: [4, 20], life: [.4, .7], s: [10, 26], c: ['#e8e4da', '#b5afa5'], a: .5 });
  for (const [k, h, t, c] of [[1, 108, 4.4, '#0b1430'], [hp / 150, 108, 3.2, foe ? '#ff4657' : '#6de38b'], [left / 8000, 103.6, 1.4, MARBLE]]) { const m = addM(unitBox, null, c, c === '#0b1430' ? .6 : .95); m.scale.set(46 * k + (t > 4 ? 1.4 : 0), t, .4); m.position.set(x, f + h, y); m.quaternion.copy(camera.quaternion); m.renderOrder = t > 4 ? 4 : 5; dyn.add(m); }
}
const kitWave = (x, y, r, c, t) => fx.push({ v: ['kit', x, y, r], t, c });
