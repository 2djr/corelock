// ---- 클랜 보스전: 코어 거신이 하는 일의 그림과 소리, 발판과 함께 막기 같은 표시, 화면 안내. 규칙은 rules.js의 "클랜 보스전" 묶음(BS). 모형은 giant.js의 골렘(괴물 번호 3) ----
const BSHARE = 140, BPAD = 60, BSN = '코어 거신'; // rules.js BS.SHARE, BS.PAD, BS_NAME과 같아야 한다 (test.js가 본다)
const inBs = () => S?.qk?.k === 'bs', bsQ = () => inBs() ? S.qk : null, bsLeft = ms => Math.max(0, ms - (S.pz ? 0 : performance.now() - leftAt)), bsWho = id => id === myId ? me : others.get(id), bsNm = id => id === myId ? '나' : S.roster.find(o => o.id === id)?.n || '동료';
const bsRocks = [], clockOf = ms => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`; let bsBan = null, bsPadN = 0, bsBlockT = 0;
const bsSay = (a, b, c = '#ffb27a') => { bsBan = { a, b, c, t: performance.now() }; };
function bossSeen([what, x, y, n], now) { // 서버가 알린 일
  const Q = S.qk, b = [...others.values()].find(q => q.mon === 3), id = x, mine = id === myId, nm = bsNm(id), hot = ['#ff7a33', '#ffd08a'], cool = ['#6ff5e0', '#e0fff8'];
  const quake = (v, far = 1500) => { shake = Math.max(shake, v * (b ? Math.max(.25, 1 - dist(me, b) / far) : 1)); };
  if (what === 'wake') { play('groar', 1, 0, { rate: .72 }); quake(.7); bsSay(BSN + '이 깨어났습니다', '한 명이 앞에서 끌고 나머지는 등의 코어를 쏘세요. 앞에서는 피해가 3분의 1입니다'); }
  if (what === 'block') { if (now - bsBlockT > 900) { bsBlockT = now; at('block', { x, y }, 1100, .6); } }
  if (what === 'shield') { play('groar', .9, 0, { rate: .85 }); quake(.6); bsPadN = 0; bsSay('보호막이 켜졌습니다', '빛나는 발판을 한 명씩 나눠 밟고 3초 동안 함께 버티세요', cool[0]); }
  if (what === 'break') { play('crash', 1); play('ready', .8, 0, { at: .25 }); quake(.9); if (b) { emit('shard', 60, { x: b.x, y: b.y, h: 60, hr: 80, r: 90, v: 260, up: [20, 220], life: [.7, 1.4], s: [7, 3], c: cool, g: 380, spin: 9 }); fx.push({ v: ['push', b.x, b.y, 260], t: now }); }
    bsSay('보호막이 깨졌습니다! 지금 쏘세요', '6초 동안 어디를 맞혀도 다 아픕니다. 스킬과 필살기도 다시 찼습니다', '#ffd166'); }
  if (what === 'burst') { play('blast', .8); quake(.9); if (b) fx.push({ v: ['push', b.x, b.y, 620], t: now }); bsSay('발판을 함께 밟지 못했습니다', '보호막이 터져 모두 다쳤습니다. 발판을 하나씩 맡으세요'); }
  if (what === 'down') { at('ghit', bsWho(id) || me, 1500, .8); if (!mine) bsSay(`${nm} 님이 쓰러졌습니다`, '옆에 2.5초 동안 서 있으면 일으킬 수 있습니다', '#ff8f78'); }
  if (what === 'rise') { play('heal', mine ? 1 : .6); if (mine) bsSay('동료가 일으켜 주었습니다', '체력 60으로 다시 싸웁니다', cool[0]); }
  if (what === 'reach') { at('gclaw', b || me, 1500, .9, { rate: .7 }); if (mine) bsSay('거신이 나를 붙잡으려 합니다', '붉은 원 밖으로 피하세요', '#ff8f78'); }
  if (what === 'grab') { play('groar', .8, 0, { rate: 1.1 }); quake(.5); bsSay(mine ? '붙잡혔습니다!' : `${nm} 님이 붙잡혔습니다!`, mine ? '동료가 거신을 쏘면 풀려납니다' : '7초 안에 거신을 쏘아 구하세요', '#ff8f78'); }
  if (what === 'free') { play('ready', .8); const q = bsWho(id); if (q) emit('rock', 24, { x: q.x, y: q.y, h: 20, r: 16, v: 170, up: [60, 220], life: [.5, 1.1], s: [7, 3], c: ['#474b57', '#5d626f'], g: 460, spin: 8 }); bsSay(mine ? '풀려났습니다' : `${nm} 님을 구했습니다`, '거신이 잠깐 비틀거립니다', cool[0]); }
  if (what === 'crush') { play('ghit', 1); quake(.6); }
  if (what === 'share') { play('warn', .9); bsSay(mine ? '내게 큰 공격이 옵니다. 동료 곁으로!' : `${nm} 님 곁으로 모이세요`, '초록 원 안에 많이 모일수록 나눠 맞아 덜 아픕니다', cool[0]); }
  if (what === 'crash') { at('blast', { x, y }, 1800, .9); quake(.6); fx.push({ v: ['push', x, y, BSHARE], t: now }); emit('glow', 30, { x, y, h: 6, r: BSHARE * .8, v: 40, up: [80, 260], life: [.4, .9], s: [9, 3], c: n > 1 ? cool : hot }); }
  if (what === 'rock') { at('groar', b || me, 1600, .7, { rate: 1.4 }); }
  if (what === 'land') { const big = n > 150; at('blast', { x, y }, 1600, big ? .9 : .5); if (me.al && Math.hypot(me.x - x, me.y - y) < n * 2) shake = Math.max(shake, big ? .8 : .45); fx.push({ v: ['push', x, y, n], t: now }); if (big) emit('rock', 40, { x, y, h: 4, r: n * .8, v: 120, up: [90, 260], life: [.5, 1.1], s: [7, 3], c: ['#5d626f', '#474b57', '#8d97a8'], g: 460, spin: 8 }); }
  if (what === 'win') { play('groar', .8, 0, { rate: .55 }); quake(1); if (b) { emit('rock', 90, { x: b.x, y: b.y, h: 20, hr: 90, r: 50, v: 260, up: [80, 380], life: [1, 2], s: [16, 5], c: ['#474b57', '#5d626f', '#262931'], g: 420, spin: 7 }); emit('glow', 60, { x: b.x, y: b.y, h: 70, r: 30, v: 180, up: [60, 320], life: [.8, 1.8], s: [12, 3], c: hot }); } bsBan = null; }
  if (what === 'lose') bsBan = null;
}
// ---- 매 장면: 바닥 표시와 돌손, 보호막 ----
function bossFrame(now, dt) {
  const Q = bsQ(); if (!Q) { bsRocks.length = 0; return; } const b = [...others.values()].find(q => q.mon === 3), T = now / 1000;
  if (Q.pd) { const [ps, p] = Q.pd, on = ps.filter(o => o[2]).length; if (on > bsPadN) play('ready', .5, 0, { rate: 1 + on * .12 }); bsPadN = on;
    for (const [x, y, up] of ps) { const A = up ? '#38ffd0' : '#ffc14a', B = up ? '#e8fff8' : '#fff0cc'; disc('ward', x, y, BPAD, A, B, 1, .5, 1.6); if (up) disc('warn', x, y, BPAD * Math.max(.05, p), A, B, 1, 1, 2); vol('col', x, y, 0, BPAD * .8, up ? 70 : 150, A, B, up ? .7 : .45, 0, 1.2); }
    if (b) { const d = vol('dome', b.x, b.y, 0, 105, 165, '#ff7a33', '#ffe0b0', .75 - .4 * p, .5); d.rotation.y = T * .5; } }
  if (Q.mk) { const q = bsWho(Q.mk[0]); if (q) { const k = 1 - bsLeft(Q.mk[1]) / 4000; disc('ward', q.x, q.y, BSHARE, '#38ffd0', '#e8fff8', 1, .5, 1.8); disc('warn', q.x, q.y, Math.max(8, BSHARE * (1 - k)), '#38ffd0', '#ffffff', 1, k, 2.2); vol('col', q.x, q.y, 0, 10 + 14 * k, 420, '#38ffd0', '#ffffff', .4 + .4 * k, 0, -1.5); } }
  if (Q.gr) { const q = bsWho(Q.gr[0]); if (q) { const z = q === me ? me.z : q.z || 0, sq = .92 + .06 * Math.sin(T * 9); disc('warn', q.x, q.y, 46, '#ff5a3c', '#ffd0a8', .9, 1 - Q.gr[1] / 7000, 1.8); // 땅에서 솟은 돌손이 움켜쥔다
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + .4; for (let j = 0; j < 3; j++) { const m = reMesh(rockGeo, bsStone[j]), r = [25, 27, 19][j] * sq; m.position.set(q.x + Math.cos(a) * r, z + 5 + j * 11, q.y + Math.sin(a) * r); m.scale.set(6.5 - j, 8, 6.5 - j); m.rotation.set(0, -a, [.1, .35, .8][j]); dyn.add(m); } } } }
  if (S.ph === 'live') for (const [id, x, y, k] of Q.dn || []) if (id !== myId) { disc('heal', x, y, 75, '#4fe88a', '#eafff0', .8, .5, 1.5); if (k) disc('warn', x, y, Math.max(6, 75 * k), '#4fe88a', '#ffffff', 1, 1, 2); vol('col', x, y, 0, 12, 170, '#4fe88a', '#eafff0', .5, 0, 1); }
  for (let i = bsRocks.length - 1; i >= 0; i--) { const o = bsRocks[i], left = (o.end - now) / 1000; if (left < 0) { bsRocks.splice(i, 1); emit('rock', 16, { x: o.x, y: o.y, h: 6, r: 24, v: 190, up: [70, 230], life: [.5, 1.1], s: [8, 3], c: ['#5d626f', '#474b57', '#8d97a8'], g: 460, spin: 8 }); continue; } if (left > .55) continue; const m = reMesh(rockGeo, bsStone[1]); m.position.set(o.x, fl0(o.x, o.y) + 22 + left * 900, o.y); m.scale.set(26, 24, 28); m.rotation.set(o.x + left * 3, left * 2, 0); dyn.add(m); }
  if (b && Q.fr && !leanEffects) { const n = rate(9, dt); if (n) emit('spark', n, { x: b.x, y: b.y, h: 90, r: 34, v: 60, up: [40, 120], life: [.5, .9], s: [4, 1], c: ['#ffd166', '#fff0c8'], g: 160 }); }
}
const bsStone = ['#30343f', '#474b57', '#5d626f'].map(c => new THREE.MeshLambertMaterial({ color: c }));
function bossPose(u, q, now) { // monAnim 뒤에 얹는 거신의 자세: 보호막 안에서 웅크리고, 힘이 빠지면 무릎을 꿇고, 붙잡는 동안 한 손을 뻗는다
  const Q = bsQ(); if (!Q) return; const to = (k, v) => u[k] = (u[k] || 0) + (v - (u[k] || 0)) * .12, g = to('bsG', Q.pd ? 1 : 0), f = to('bsF', Q.fr || S.ph === 'end' && !Q.dn && Q.hp[0] <= 0 ? 1 : 0), r = to('bsR', Q.gr ? 1 : 0), low = Math.max(f, g * .6);
  u.ub.rotation.z -= f * .55 + g * .3; u.body.position.y -= low * 7.5; u.legs.forEach((l, i) => { l.rotation.z += low * 1.1; l.userData.kn.rotation.z -= low * 1.9; });
  u.arms.forEach((a, i) => { const s = i ? 1 : -1; a.rotation.z = mixN(a.rotation.z, -1.35, f); a.rotation.y = mixN(mixN(a.rotation.y, -s * 1.15, g), 0, f); a.rotation.z = mixN(a.rotation.z, -.35, g); a.userData.el.rotation.z = mixN(a.userData.el.rotation.z, 1.1, g); if (i) { a.rotation.z = mixN(a.rotation.z, .35, r); a.userData.el.rotation.z = mixN(a.userData.el.rotation.z, .1, r); } });
}
// ---- 화면 안내 ----
const pinV = new THREE.Vector3();
function bsPin(p, h, label, col, k, CW, CH) { // 있는 곳을 가리키는 글자. 화면 밖이면 가장자리에 붙는다. k: 채워진 정도 0~1
  pinV.set(p.x, (p.z || 0) + h, p.y).project(camera); let x = (pinV.x + 1) * CW / 2, y = (1 - pinV.y) * CH / 2; if (pinV.z > 1) { x = CW - x; y = CH * .7; x = x < CW / 2 ? 0 : CW; } const w = Math.min(180, label.length * 13 + 24), off = x < w / 2 + 10 || x > CW - w / 2 - 10 || y < 150 || y > CH - 190; x = Math.max(w / 2 + 10, Math.min(CW - w / 2 - 10, x)); y = Math.max(150, Math.min(CH - 190, y));
  ctx.globalAlpha = .92; ctx.fillStyle = '#051720d9'; ctx.fillRect(x - w / 2, y - 15, w, 23); if (k != null) { ctx.fillStyle = col; ctx.fillRect(x - w / 2, y + 8, w * k, 4); } text(label, x, y + 2, 14, col, 'center', w - 10); if (!off) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x - 6, y + 13); ctx.lineTo(x + 6, y + 13); ctx.lineTo(x, y + 21); ctx.fill(); } ctx.globalAlpha = 1;
}
function bossHud(my, CW, CH, now) {
  const Q = S.qk, z = Math.min(1, CW / 850), bar = (y, k, col, h = 18) => { const w = 440 * z, x = CW / 2 - w / 2; ctx.fillStyle = '#051720d9'; ctx.fillRect(x - 3, y - 3, w + 6, h + 6); ctx.fillStyle = col; ctx.fillRect(x, y, w * Math.max(0, Math.min(1, k)), h); return [x, w]; };
  if (S.ph === 'over') return; const top = 12 + 54 * z, hp = Q.hp[0] / Q.hp[1], [x, w] = bar(top, hp, Q.pd ? '#8a93a5' : Q.fr ? '#ffd166' : '#ff7a33'); ctx.fillStyle = '#ffffff'; for (const c of [.7, .35]) ctx.fillRect(x + w * c - 1, top - 3, 2, 24); // 흰 금: 보호막이 켜지는 체력
  text(BSN, x + 8, top + 14.5, 14, '#ffffff', 'left'); text(`${Q.pd ? '보호막　' : Q.fr ? '힘이 빠짐　' : ''}${Math.ceil(hp * 100)}%`, x + w - 8, top + 14.5, 14, '#ffffff', 'right');
  if (S.ph !== 'live') return; let y = top + 30;
  if (Q.pd) { const [ps, p, ms] = Q.pd, left = bsLeft(ms), on = ps.filter(o => o[2]).length; bar(y, p, '#38ffd0', 10); text(`발판 ${on} / ${ps.length}　${on === ps.length ? '함께 버티세요!' : '한 명씩 나눠 밟으세요'}　터지기까지 ${Math.ceil(left / 1000)}초`, CW / 2, y + 31, 16 * Math.max(.8, z), left < 6000 ? '#ff8f78' : '#c8fff0', 'center', CW * .94); }
  else if (Q.gr) { const [id, ms, k] = Q.gr, left = bsLeft(ms); bar(y, k, '#ff5a3c', 10); text(id === myId ? `붙잡혔습니다. 동료가 구하러 옵니다　${Math.ceil(left / 1000)}초` : `거신을 쏘아 ${bsNm(id)} 님을 구하세요　${Math.ceil(left / 1000)}초`, CW / 2, y + 31, 16 * Math.max(.8, z), '#ffb3a1', 'center', CW * .94); }
  if (Q.pd) for (const [px, py, on] of Q.pd[0]) if (!on) bsPin({ x: px, y: py, z: 0 }, 60, '발판', '#ffc14a', null, CW, CH);
  if (Q.mk) { const q = bsWho(Q.mk[0]), s = Math.ceil(bsLeft(Q.mk[1]) / 1000), n = q ? S.roster.filter(o => o.t === 0 && o.al && Math.hypot((o.id === myId ? me : o).x - q.x, (o.id === myId ? me : o).y - q.y) < BSHARE).length : 0; if (q && Q.mk[0] !== myId) bsPin(q, 66, `모이세요 ${s}`, '#38ffd0', null, CW, CH); text(`함께 막기 ${s}　지금 ${n}명`, CW / 2, CH * .62, 20, '#a8ffe8'); }
  if (Q.gr && Q.gr[0] !== myId) { const q = bsWho(Q.gr[0]); if (q) bsPin(q, 62, '붙잡힘', '#ff8f78', Q.gr[2], CW, CH); }
  for (const [id, px, py, k] of Q.dn || []) if (id !== myId) bsPin({ x: px, y: py, z: 0 }, 34, k ? '일으키는 중' : bsNm(id) + ' 일으키기', '#7dffb0', k, CW, CH);
  if (Q.tg === myId && my?.al && !Q.pd && !Q.fr && !Q.gr) text('거신이 나를 노립니다. 등을 동료 쪽으로 돌리게 끄세요', CW / 2, CH * .68, 15, '#ffb27a', 'center', CW * .9);
  if (bsBan) { const T = now - bsBan.t, cy = CH * (CH < 560 ? .5 : .33); if (T > 3200) bsBan = null; else { ctx.globalAlpha = Math.min(1, T / 200, (3200 - T) / 400); ctx.fillStyle = 'rgba(5,16,24,.8)'; const bw = Math.min(CW - 16, 660 * z); ctx.fillRect(CW / 2 - bw / 2, cy - 40, bw, 82); ctx.fillStyle = bsBan.c; ctx.fillRect(CW / 2 - bw / 2, cy - 40, bw, 3); text(bsBan.a, CW / 2, cy, 30 * z, bsBan.c, 'center', bw - 24); text(bsBan.b, CW / 2, cy + 27, 16 * Math.max(.8, z), '#e8edf5', 'center', bw - 24); ctx.globalAlpha = 1; } }
}
function bossMap(ms) { // 미니맵: 발판, 모일 곳, 쓰러진 사람
  const Q = bsQ(); if (!Q) return; const ring = (x, y, r, c, fill) => { ctx.strokeStyle = ctx.fillStyle = c; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); fill ? ctx.fill() : ctx.stroke(); };
  for (const [x, y, on] of Q.pd?.[0] || []) ring(x, y, BPAD, on ? '#38ffd0' : '#ffc14a', on); if (Q.mk) { const q = bsWho(Q.mk[0]); if (q) ring(q.x, q.y, BSHARE, '#38ffd0'); } for (const [, x, y] of Q.dn || []) ring(x, y, 34, '#7dffb0', 1);
}
const bossTip = () => S.ph === 'live' && S.left > 395000 && !bsBan && !S.qk.pd && !S.qk.gr && !keys.has('Tab') ? '흰 금까지 깎으면 보호막이 켜집니다　/　쓰러진 동료는 옆에 서서 일으키세요' : '';
const bossEnd = () => { const Q = S.qk, me1 = Q.dm?.[myId]; return (Q.w ? '도전 실패' : `걸린 시간 ${clockOf(Q.ms || 0)}`) + (me1 != null ? ` · 내가 준 피해 ${me1.toLocaleString('ko-KR')}` : ''); };
// 경기장 「코어 심장부」의 모습: 식은 바위 사이로 코어의 빛이 스며 나오는 지하 (map-paint.js의 OWN)
const ARENA_LOOK = (() => {
  const R = i => { const v = Math.sin(i * 91.7 + 3.1) * 43758.5; return v - Math.floor(v); };
  const slabs = (x, w, h, sw, sh, base, seed) => { x.fillStyle = '#2a3038'; x.fillRect(0, 0, w, h); for (let j = 0; j * sh < h; j++) for (let i = -1; i * sw < w; i++) { const v = R(j * 31 + (i + 9) % Math.round(w / sw) * 7 + seed) * 26 - 13, px = i * sw + (j % 2) * sw / 2; x.fillStyle = `rgb(${base.map(c => c + v | 0)})`; x.fillRect(px + .5, j * sh + .5, sw - 1, sh - 1); x.fillStyle = 'rgba(255,255,255,.13)'; x.fillRect(px + .5, j * sh + .5, sw - 1, .7); x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect(px + .5, j * sh + sh - 1.3, sw - 1, .8); } };
  const vein = (x, px, py, len, a, seed, wd = 1) => { x.lineCap = 'round'; for (const [c, w] of [['rgba(70,235,215,.22)', 5 * wd], ['rgba(150,255,240,.85)', 1.1 * wd]]) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); let X = px, Y = py, A = a; x.moveTo(X, Y); for (let i = 0; i < 6; i++) { A = a + (R(seed + i) - .5) * 1.5; X += Math.cos(A) * len / 6; Y += Math.sin(A) * len / 6; x.lineTo(X, Y); } x.stroke(); } };
  const wall = x => { slabs(x, 80, 100, 26.7, 12.5, [116, 126, 142], 5); vein(x, 22, 96, 60, -1.5, 40, .8); vein(x, 58, 60, 40, -1.7, 90, .6); x.fillStyle = '#39414e'; x.fillRect(0, 0, 80, 5); x.fillStyle = '#6fe8d6'; x.fillRect(0, 5, 80, 1); };
  return { tint: [.42, .5, .72], wall, facade: x => { wall(x); x.save(); x.translate(80, 0); wall(x); x.restore(); x.fillStyle = '#39414e'; x.fillRect(160, 0, 4, 100); },
    floor: x => { slabs(x, 128, 128, 32, 32, [142, 150, 163], 11); vein(x, 16, 40, 46, .5, 7); vein(x, 74, 92, 40, -.6, 23); },
    crate: x => { slabs(x, 50, 50, 25, 12.5, [128, 138, 154], 3); x.strokeStyle = '#7ff0de'; x.lineWidth = 1.2; x.strokeRect(6, 6, 38, 38); },
    skyline: ({ i, x, z, s, cyl, add }) => { const r = (70 + i % 3 * 24) * s, h = (300 + i % 5 * 90) * s, col = ['#3a4252', '#4a5366', '#2f3644'][i % 3]; for (const [k, dx, dz, a] of [[1, 0, 0, .06], [.62, r * .8, r * .3, -.2], [.45, -r * .7, r * .5, .24]]) add(new THREE.ConeGeometry(r * k, h * k, 5, 3).rotateY(i + k * 9).rotateZ(a), col, x + dx, h * k / 2 - 6, z + dz); /* 기운 바위 셋이 한 봉우리 */ if (i % 4 === 1) add(new THREE.OctahedronGeometry(1).scale(26 * s, 120 * s, 26 * s), '#5fe0d0', x + 60, 110 * s, z + 30); } };
})();
