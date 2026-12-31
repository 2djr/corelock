// ---- 스킬 합체 ---- 같은 편 두 사람의 스킬이 만나면 새 효과가 터진다. 규칙과 판정은 rules.js의 MIX와 mixAt
const MIX = { ember: '00-0', fuse: '00-0', howser: '0--0', solene: '-0--', bolt: '3--3', gard: '-1--', pleat: '-1--', moth: '--1-', hanul: '1---', mist: '2222', keel: '---2', sumbi: '--22', spark: '3--3', nix: '--3-', tally: '---3' };
const MIX_EL = ['불', '바람', '물', '번개'], MIX_C = ['#ff8a2a', '#c8f5e4', '#4fb8ff', '#ffe45c'], MIX_N = ['불 회오리', '감전 웅덩이'], MIX_A = ['#ff8a2a', '#7ad4ff'];
for (const c in MIX) [...MIX[c]].forEach((e, k) => { if (e === '-') return; const ab = c === 'hanul' ? TWINAB.Q[1] : CHARS[c].ab['QECX'[k]]; ab[2] += `. [${MIX_EL[e]}] 우리 편의 ${MIX_EL[e ^ 1]} 스킬과 만나면 ${MIX_N[e >> 1]}`; });
const funnelGeo = new THREE.LatheGeometry(Array.from({ length: 15 }, (_, i) => new THREE.Vector2(.2 + .8 * (i / 14) ** 1.5, i / 14)), 28); { const p = funnelGeo.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = y * 7; p.setX(i, p.getX(i) + Math.cos(a) * .16 * y); p.setZ(i, p.getZ(i) + Math.sin(a) * .16 * y); } } // 휘어진 깔때기: 돌리면 기둥이 꿈틀거린다
const mixMat = MIX_C.map(c => tm(c, .7));
Object.assign(KITDRAW, {
  el(o) { if (o.r > 5e3) return; const [e, x2, y2] = o.to, c = MIX_C[e], k = 1 + .08 * Math.sin(o.t * 4); // 짝을 기다리는 자국: 우리 편에게만 보이는 얇은 고리
    for (const [x, y] of x2 === o.x && y2 === o.y ? [[x2, y2]] : [[o.x, o.y], [(o.x + x2) / 2, (o.y + y2) / 2], [x2, y2]]) { const m = reMesh(rimGeo, mixMat[e]); m.scale.setScalar(Math.min(46, o.r * .5) * k * o.g); m.position.set(x, fl0(x, y) + 2.6, y); m.renderOrder = 2; dyn.add(m); }
    for (let i = o.n(9); i > 0; i--) { const u = Math.random(); emit('spark', 1, { x: o.x + (x2 - o.x) * u, y: o.y + (y2 - o.y) * u, h: 4, r: 40, up: [24, 60], life: [.5, .9], s: [2.4, 1], c: [c, '#ffffff'] }); } },
  whirl(o) { const k = o.g * Math.min(1, Math.max(0, 5 - o.t) * 2.5), { x, y } = o; if (k <= 0) return; // 위로 갈수록 넓어지며 도는 불기둥. 바닥의 테두리가 판정 범위
    disc('burn', x, y, o.r * k, '#ff5a1f', '#ffd27a', .75, .5, 1.5);
    for (const [R, H, v, c1, c2, op, cut] of [[52, 215, 8, '#ffb030', '#fff6c0', .95, .34], [82, 250, 5.5, '#ff4a12', '#ffa83a', .85, .5]]) { const m = fxMesh(funnelGeo, 'vol', newVol, VOLK.fire, c1, c2, op, cut, 4); m.scale.set(R * k, H * k, R * k); m.rotation.y = -o.t * v; m.position.set(x, o.f, y); }
    for (let i = o.n(110); i > 0; i--) { const u = Math.random(), a = o.t * 9 + u * 9 + (i % 3) * 2.1, R = (14 + u * 58) * k; emit('flame', 1, { x: x + Math.cos(a) * R, y: y + Math.sin(a) * R, h: 6 + u * 165 * k, vx: -Math.sin(a) * 190, vy: Math.cos(a) * 190, up: [30, 70], life: [.25, .45], s: [20, 8], c: ['#ff5a1f', '#ff9a2e', '#ffd27a'] }); }
    for (let i = o.n(26); i > 0; i--) { const a = Math.random() * TAU; emit('wind', 1, { x: x + Math.cos(a) * o.r, y: y + Math.sin(a) * o.r, h: 8, vx: -Math.cos(a) * 130 - Math.sin(a) * 90, vy: -Math.sin(a) * 130 + Math.cos(a) * 90, up: [10, 40], life: [.4, .6], s: [12, 20], c: ['#ffe0b0', '#ffffff'], a: .6 }); } },
  shock(o) { const k = o.g * Math.min(1, Math.max(0, 5.5 - o.t) * 2.5), { x, y } = o; if (k <= 0) return; // 물 위로 번개가 튄다
    disc('slow', x, y, o.r * k, '#1d6fb8', '#9fe4ff', .85, .5, 1.4); disc('scan', x, y, o.r * k, '#7ad4ff', '#fff6b0', .5, o.t * 1.3 % 1, 2);
    for (let i = o.n(20); i > 0; i--) { const a = Math.random() * TAU, b = a + 1.2 + Math.random() * 3, R = o.r * k * .92, p = [x + Math.cos(a) * R, 0, y + Math.sin(a) * R], q = [x + Math.cos(b) * R * Math.random(), 0, y + Math.sin(b) * R * Math.random()]; p[1] = fl0(p[0], p[2]) + 6; q[1] = fl0(q[0], q[2]) + 10 + Math.random() * 26; zigzag(p, q, 3.2, i % 2 ? '#7ad4ff' : '#ffe45c', .2, { n: 6 }); }
    o.P('zap', 34, { h: 4, hr: 40, r: o.r * k * .9, life: [.08, .18], s: [12, 7], c: ['#ffe45c', '#dff6ff'], w: .1 }); o.P('ring', 5, { h: 2, r: o.r * k * .8, life: [.4, .7], s: [4, 22], c: ['#9fe4ff'], a: .6 }); }
});
const inShock = q => (S.tools || []).some(o => o[3] === 'shock' && o[4] !== (q === me ? S.my?.t : q.t) && Math.hypot(q.x - o[0], q.y - o[1]) < o[2] + 20 && M.same(q.z, o[9])); // 감전돼 굳은 사람에게는 얼음을 그리지 않는다
function mixSeen([k, x, y, a, b], now) { // 터진 순간: 빛, 소리, 흔들림, 그리고 우리 편에게는 이름
  const d = Math.hypot(x - me.x, y - me.y), A = MIX_A[k], f = fl0(x, y); at(k ? 'mixbolt' : 'mixfire', { x, y }, 2200, 1); if (d < 1000) shake = Math.max(shake, .8 * (1 - d / 1000));
  if (d < 1800) { emit('glow', 3, { x, y, h: 40, life: [.25, .4], s: [320, 80], c: [A, '#ffffff'] }); emit(k ? 'zap' : 'flame', 46, { x, y, h: 20, hr: 30, r: 24, v: 260, up: [40, 260], life: [.4, .8], s: [22, 6], c: [A, k ? '#ffe45c' : '#ffd27a', '#ffffff'] }); emit('ring', 3, { x, y, h: 4, life: [.4, .7], s: [30, k ? 300 : 230], c: [A] });
    if (k) for (let i = 0; i < 5; i++) zigzag([x + (Math.random() - .5) * 120, f + 330, y + (Math.random() - .5) * 120], [x + Math.cos(i * 1.3) * 90, f + 4, y + Math.sin(i * 1.3) * 90], 4, '#ffe45c', .4, { n: 9, fork: 1, dl: i * .05 }); }
  const men = [a, b].map(id => S.roster.find(o => o.id === id)), el = $('spree'), mine = a === myId || b === myId; if (S.my?.t != null && men[0]?.t !== S.my.t || finNow || featQ || featNow || !mine && now - spreeT < 2000) return;
  const row = document.createElement('div'), word = document.createElement('em'), p = document.createElement('p'); word.textContent = MIX_N[k] + '!'; row.append(word); p.textContent = men.filter(Boolean).map(o => CHARS[o.c]?.name).join(' + '); el.className = ''; el.replaceChildren(row, p); void el.offsetWidth; el.className = `on m${k}${mine ? ' me' : ''}`; if (mine) spreeT = now;
}
const mixReady = i => { const k = 'QECX'[i], c = S.my.c === 'corvin' ? S.loot?.[0] : S.my.c; if (!MIX[c] || c === 'hanul' && !me.tw) return -1; // 지금 이 칸으로 보탤 수 있는 성질. 코빈의 훔친 스킬은 E 칸에 있다
  const j = S.my.c === 'corvin' ? i === 1 ? S.loot[1] : -1 : i, e = '0123'.indexOf(MIX[c][j] ?? '-'); return e < 0 || (i > 2 ? S.my.u < ULT : !(S.sk[i] > 0) || me.cds[k] > 0) ? -1 : e; };
function mixHint(CW, CH) { // 우리 편의 짝이 남아 있으면 그 자리에 어떤 칸을 누르면 되는지 띄우고, 스킬 칸도 빛낸다. 돌려주는 값은 빛낼 칸
  if (!S.my?.al || S.my.t == null) return; const on = [0, 0, 0, 0], tools = (S.tools || []).filter(o => o[3] === 'el' && o[4] === S.my.t && o[10] !== myId); if (!tools.length) return;
  for (const o of tools) { const i = [0, 1, 2, 3].find(i => mixReady(i) === (o[6][0] ^ 1)); if (i == null) continue; on[i] = 1; if (o[2] > 5e3) continue;
    const [, x2, y2] = o[6], dx = x2 - o[0], dy = y2 - o[1], u = Math.max(0, Math.min(1, ((me.x - o[0]) * dx + (me.y - o[1]) * dy) / (dx * dx + dy * dy || 1))), x = o[0] + dx * u, y = o[1] + dy * u; if (Math.hypot(x - me.x, y - me.y) > 900) continue;
    const p = spot4(x, (o[9] || 0) + 62, y, CW, CH); if (p) text(`${'QECX'[i]}  ${MIX_N[o[6][0] >> 1]}!`, p[0], p[1], Math.max(18, 27 * CH / 900), MIX_C[o[6][0] ^ 1], 'center'); }
  return on.some(Boolean) ? on : undefined;
}
