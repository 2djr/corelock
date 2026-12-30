function zone(p, kind, r, d) { toss(p, p => send({ t: 'zone', x: Math.round(p.x), y: Math.round(p.y), z: p.z, kind, r, d })); }
const here = () => ({ x: me.x, y: me.y, z: M.boxes ? M.floor(me.x, me.y, me.z) : undefined }); // 내가 선 자리
function cannon(p) { toss(p, p => { send({ t: 'boom', x: Math.round(p.x), y: Math.round(p.y), z: p.z, c: 1 }); ring('boom', p, 150); }); } // 하우저의 포탄
const decoys = leveled([]); // 미러의 분신: 각자 화면에서 같은 방향으로 달리게 그린다. 총이나 칼에 한 대 맞으면 사라진다
let decoyN = 0;
function decoy(da = 0) { const d = { x: Math.round(me.x), y: Math.round(me.y), a: +(yaw + da).toFixed(2) }, n = ++decoyN; send({ t: 'decoy', n, ...d }); decoys.push({ ...d, z: me.z, t: performance.now(), team: S.my.t, c: S.my.c, id: 'd' + myId + '-' + n, mine: 1 }); }
const targets = () => [...others, ...decoys.map(d => [d.id, { x: d.x, y: d.y, z: d.z || 0, t: d.team, vis: true }]), ...shadeTargets()]; // 내 총과 칼이 맞힐 수 있는 것: 사람과 분신, 그믐의 그림자
function popDecoy(id) { // 분신이 거울 조각으로 깨진다
  const i = decoys.findIndex(d => d.id === id); if (i < 0) return false;
  const [d] = decoys.splice(i, 1), g = models.get(id); at('shard', d, 1100, .8);
  if (g?.visible) emit('shard', 26, { x: d.x, y: d.y, h: 22, hr: 34, r: 10, v: 110, up: [20, 140], life: [.4, .8], s: [5, 3], c: ['#e6ccff', '#ffffff', '#c9c4dc'], g: 480, spin: 9 });
  return true;
}
const hitDecoy = (id, melee) => hitShade(id, melee) || popDecoy(id) && (send({ t: 'dhit', id: id.slice(1) }), true);
function pulse(type, p, r) { toss(p, p => { send({ t: type, ...p }); ring(type, p, r); }); }
function wallRect(r, d, fake) { // 사람 위에는 못 세움. fake = 미러의 가짜 벽
  const z = M.boxes ? M.floor(me.x, me.y, me.z) : undefined;
  if ([...others.values()].some(q => circRect(q.x, q.y, R + 2, r) && M.same(q.z, z)) || circRect(me.x, me.y, R + 2, r)) return false;
  send({ t: 'wall', r, z, d, fake }); if (z != null) { r = [...r]; r[8] = z; } if (!fake) extra.push({ r, until: performance.now() + 1500 });
}
function wallAhead(len, d, fake) {
  const cx = Math.cos(yaw), cy = Math.sin(yaw), horiz = Math.abs(cy) > Math.abs(cx), w = horiz ? len : 18, h = horiz ? 18 : len;
  return wallRect([Math.round(me.x + cx * 70 - w / 2), Math.round(me.y + cy * 70 - h / 2), w, h], d, fake);
}
function fortress() {
  const x = Math.round(me.x), y = Math.round(me.y);
  for (const r of [[x - 70, y - 70, 140, 16], [x - 70, y + 54, 140, 16], [x - 70, y - 70, 16, 140], [x + 54, y - 70, 16, 140]]) wallRect(r, 8);
}
function pickMate(range) { // 조준선에 가장 가까운 팀원 (수호 고리, 치유 광선, 생명 나눔)
  let best = null, bo = 0.5;
  for (const [id, q] of others) { if (q.t !== S.my.t) continue; const off = Math.atan2(q.y - me.y, q.x - me.x) - yaw, a = Math.abs(Math.atan2(Math.sin(off), Math.cos(off))); if (dist(me, q) < range && a < bo && !blocked(me, q)) { best = id; bo = a; } }
  if (!best) note('바라보는 곳 가까이에 팀원이 없습니다');
  return best;
}
const myBomb = () => (S.ob || []).some(o => o[1] === 'bomb' && o[7] === myId); // 내가 던져 둔 원격 폭탄이 있는가
const handTex = cvTex(256, (x, n) => { // 바닥을 기는 그림자 손: 손가락이 오른쪽(뻗는 쪽)
  x.lineCap = x.lineJoin = 'round'; const line = (w, col) => { x.strokeStyle = col; for (const [p, k] of [[[[0, 128], [70, 128], [96, 128]], 1.5], [[[100, 104], [150, 66], [196, 70], [236, 92]], .62], [[[108, 118], [166, 104], [206, 104], [248, 116]], .62], [[[108, 136], [166, 142], [206, 144], [246, 140]], .62], [[[100, 150], [146, 178], [186, 184], [224, 166]], .55], [[[76, 150], [92, 196], [122, 222], [152, 214]], .6], [[[84, 116], [104, 128], [84, 140]], 2.4]]) { x.lineWidth = 28 * k + w - 28; x.beginPath(); p.forEach(q => x.lineTo(q[0] * n / 256, q[1] * n / 256)); x.stroke(); } };
  x.shadowColor = '#ff8fd0'; x.shadowBlur = 14; line(38, '#ffacdd'); x.shadowBlur = 0; line(28, '#14061c'); });
const armTex = cvTex(128, (x, n) => { const g = x.createLinearGradient(0, 0, 0, n); for (const [k, c] of [[0, '#ff8fd000'], [.2, '#ff8fd066'], [.27, '#ffacdd'], [.33, '#14061c'], [.67, '#14061c'], [.73, '#ffacdd'], [.8, '#ff8fd066'], [1, '#ff8fd000']]) g.addColorStop(k, c); x.fillStyle = g; x.fillRect(0, 0, n, n); x.globalCompositeOperation = 'destination-in'; const h = x.createLinearGradient(0, 0, n, 0); h.addColorStop(0, '#0000'); h.addColorStop(.2, '#000'); x.fillStyle = h; x.fillRect(0, 0, n, n); });
function handDraw([, x, y, a], age, life) { // 팔은 길어지고 손은 앞에서 기어간다
  const d = 800 * (1 - (1 - Math.min(1, age / .4)) ** 2), o = Math.min(1, (life - age) * 2.5), put = (tex, at, len, w, col, h) => { const m = addM(flatGeo, tex, col, o); m.scale.set(len / 2, 1, w / 2); m.rotation.y = -a; const px = x + Math.cos(a) * at, py = y + Math.sin(a) * at; m.position.set(px, (tex === handTex ? fl0(px, py) : fl0(x, y)) + h, py); m.renderOrder = 2; dyn.add(m); };
  put(glowTex, d * .5, d * 1.2, 190, '#14061c', 1.6); put(armTex, d * .5 - 70, Math.max(1, d - 140), 62, '#ffffff', 2); put(handTex, d - 60, 190, 170 + 14 * Math.sin(age * 22), '#ffffff', 2.4);
}
function puppet([x, y, a, by, ...ids], now) { // 베일의 꼭두각시: 그림자가 바닥을 훑으며 달려 나가고, 스친 사람에게 실이 걸린다
  for (let i = 3; i < 20; i++) { const d = 30 + i * 40, p = { x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, dl: i * .018, dlr: .04 }; if (p.x > -3000 && (p.x < 0 || p.y < 0 || p.x > W || p.y > H)) break;
    emit('puff', 5, { ...p, h: 4, hr: 8, r: 45, vx: Math.cos(a) * 60, vy: Math.sin(a) * 60, up: [4, 24], life: [.6, 1.1], s: [14, 24], c: ['#14061c', '#3a1242'], a: .95 });
    emit('petal', 3, { ...p, h: 6, hr: 30, r: 60, vx: Math.cos(a) * 160, vy: Math.sin(a) * 160, up: [10, 50], life: [.4, .8], s: [5, 2], c: HUE.veil, spin: 5 }); }
  fx.push({ z: M.ref, v: ['flip', x, y, a], t: now });
  for (const id of ids) { const q = others.get(id); if (q) q.flipEnd = now + 3000; }
  if (ids.includes(myId) && S.my?.al) { me.flipT = 3; play('pull', 1); }
  if (by === myId) note(ids.length ? `꼭두각시: 적 ${ids.length}명의 걸음이 거꾸로 됨` : '꼭두각시: 스친 적 없음');
}
const fakeSteps = p => { for (let i = 0; i < 6; i++) setTimeout(() => stepSound(dist(me, p), panOf(p), p), i * 330); }; // 베일의 가짜 발소리
function bounceFlash() { // 아크의 튕기는 섬광: 벽에 닿으면 한 번 튕겨 남은 거리만큼 더 간다
  let dx = Math.cos(yaw), dy = Math.sin(yaw), t = 600, wall = null;
  for (const r of solids()) { const tr = rayRect(me.x, me.y, dx, dy, r); if (tr < t) { t = tr; wall = r; } }
  if (!wall) return flash(ahead(600));
  const hx = me.x + dx * (t - 16), hy = me.y + dy * (t - 16), ex = me.x + dx * t;
  if (dist(land({ x: hx, y: hy }), { x: hx, y: hy }) > 3) return flash({ x: hx, y: hy }); // 벽에 닿기 전에 건물 옆면에 막힘
  if (Math.abs(ex - wall[0]) < 1.5 || Math.abs(ex - wall[0] - wall[2]) < 1.5) dx = -dx; else dy = -dy; // 세로 면에 맞으면 좌우가, 가로 면이면 앞뒤가 뒤집힌다
  let p = { x: Math.round(hx), y: Math.round(hy) };
  for (let d = 20; d <= 600 - t; d += 20) { const x = hx + dx * d, y = hy + dy * d; if (!free(x, y)) break; p = { x: Math.round(x), y: Math.round(y) }; }
  flash(p, { x: hx, y: hy });
}
function tripwire() { // 워든의 경보선: 내 자리에서 좌우로 벽에 닿을 때까지 (길어도 300씩)
  const end = sgn => { const dx = -Math.sin(yaw) * sgn, dy = Math.cos(yaw) * sgn; let t = 300; for (const r of hard()) t = Math.min(t, rayRect(me.x, me.y, dx, dy, r)); return { x: Math.round(me.x + dx * t), y: Math.round(me.y + dy * t) }; };
  const a = end(1), b = end(-1); send({ t: 'put', k: 'wire', x: a.x, y: a.y, x2: b.x, y2: b.y });
}
function swapDecoy() { // 미러의 자리 바꾸기: 서버가 나를 분신 자리로 옮기고, 분신은 내가 있던 자리에서 반대로 달린다
  const d = decoys.filter(d => d.mine).pop(); if (!d) { note('먼저 분신(Q)을 보내야 합니다'); return false; }
  send({ t: 'swap', id: d.id.slice(1), x: Math.round(d.x), y: Math.round(d.y) }); d.x = me.x; d.y = me.y; d.a += Math.PI;
}
function blinkStep() { // 블링크의 순간 도약: 바라보는 쪽으로 최대 210. 벽과 방벽은 못 넘는다 (서버의 이동 검사도 같은 거리를 받아 준다)
  const dx = Math.cos(yaw), dy = Math.sin(yaw); let t = 210;
  for (const r of solids()) t = Math.min(t, rayRect(me.x, me.y, dx, dy, r) - R - 2);
  let p = null; for (let d = 12; d <= t; d += 12) { const x = me.x + dx * d, y = me.y + dy * d; if (!free(x, y)) break; p = { x, y }; }
  if (!p || dist(me, p) < 40) { note('도약할 자리가 없습니다'); return false; }
  const from = { x: Math.round(me.x), y: Math.round(me.y) }; me.x = p.x; me.y = p.y; me.rope = null;
  send({ t: 'step', x1: from.x, y1: from.y, x2: Math.round(p.x), y2: Math.round(p.y) }); ring('ping', from, 70); ring('ping', p, 70); ghosts.push({ x: from.x, y: from.y, a: yaw, t: performance.now() });
  return true;
}
const drones = new Map(); // 다른 스카우트의 드론
const droneMats = [new THREE.MeshStandardMaterial({ color: '#3b4230', roughness: 0.5, metalness: 0.6 }), new THREE.MeshBasicMaterial({ color: '#9dff5a', fog: false }), new THREE.MeshBasicMaterial({ color: '#cfd6c8', transparent: true, opacity: 0.35 })];
function drawDrone(x, y, h, a, now) { // 쿼드콥터: 몸통, 팔 넷, 도는 날개 원판, 빛나는 눈
  const g = new THREE.Group(); g.position.set(x, h + Math.sin(now / 160) * 1.5, y); g.rotation.y = -a; g.scale.setScalar(1.5);
  const add = (geo, mat, px, py, pz, sx, sy, sz) => { const m = new THREE.Mesh(geo, mat); m.position.set(px, py, pz); m.scale.set(sx, sy, sz); g.add(m); };
  add(smokeGeo, droneMats[0], 0, 0, 0, 4.5, 1.8, 3.2); add(smokeGeo, droneMats[1], 4.2, 0, 0, 1, 1, 1.2);
  for (const [dx, dz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { add(unitBox, droneMats[0], dx * 3, 0.6, dz * 3, 6, 0.6, 0.8); add(unitCyl, droneMats[2], dx * 5, 1.4, dz * 5, 5.5, 5.5, 0.3); }
  g.children.forEach((m, i) => { if (i > 1 && i % 2) m.rotation.x = Math.PI / 2, m.rotation.z = now / 30; });
  dyn.add(g); emit('glow', 1, { x, y, h: h - fl0(x, y), life: [.05, .06], s: [22, 18], c: ['#8dff4a'], a: .6 });
}
const ghostMat = new THREE.MeshBasicMaterial({ color: '#7df9ff', transparent: true, opacity: 0.5, depthWrite: false });
const ghosts = leveled([]); // 블링크의 잔상: 떠난 자리에 잠깐 남는 빛나는 내 모습 (나에게만)
function afterDash() { // 잔상 돌진: 돌진하며 지나간 자리마다 둔화 잔상을 깐다
  let t = 240; for (const r of hard()) t = Math.min(t, rayRect(me.x, me.y, Math.cos(yaw), Math.sin(yaw), r));
  me.dashT = 0.18; const a = yaw;
  for (let d = 30; d <= Math.max(30, t - 20); d += 50) { const p = { x: Math.round(me.x + Math.cos(a) * d), y: Math.round(me.y + Math.sin(a) * d) }; send({ t: 'zone', ...p, kind: 'slow', r: 45, d: 2 }); ghosts.push({ ...p, a, t: performance.now() + d * 0.7 }); }
}
function droneStep(dt) { // 스카우트의 정찰 드론: 내가 바라보는 쪽으로 천천히 방향을 틀며 날고, 0.5초마다 둘레를 훑는다
  const D = me.drone; if (!D) return;
  if ((D.t -= dt) <= 0 || !S.my || !S.my.al) { me.drone = null; return; }
  const da = Math.atan2(Math.sin(yaw - D.a), Math.cos(yaw - D.a)); D.a += Math.max(-2.2 * dt, Math.min(2.2 * dt, da));
  const nx = D.x + Math.cos(D.a) * 300 * dt, ny = D.y + Math.sin(D.a) * 300 * dt;
  if (!solids(D.z).some(r => circRect(nx, ny, 6, r))) { D.x = nx; D.y = ny; }
  if ((D.ping -= dt) <= 0) { D.ping = 0.5; send({ t: 'rv', x: Math.round(D.x), y: Math.round(D.y), z: M.boxes ? D.z : undefined, r: 300, d: 1.5, dr: 1 }); ring('ping', D, 300); }
}
function cast(k) {
  if (!playing() || !S.my || !S.my.al || me.fly) return; if (myMon()) return gtCast(k);
  const a = k === 'E' && thief() ? S.loot && lootAb(S.loot) : CHARS[S.my.c].ab[k];
  if (myFl() & FL.sil) { note(idle2() ? '지금은 스킬을 쓸 수 없습니다' : performance.now() - (me.lateT ?? -1e9) < 5000 ? '지각 때문에 아직 스킬을 쓸 수 없습니다' : '방해 전파에 걸려 스킬을 쓸 수 없습니다'); return; }
  if (k === 'E' && thief() && eyeing()) { if (me.cds.E <= 0) { eyeKey(); me.cds.E = .5; } return; } // 훔친 인형의 눈과 커튼콜: 훔친 뒤에는 E 하나로 돌아온다
  const before = { x: me.x, y: me.y };
  if (k === 'X') { if (S.my.u < ULT || a[3]() === false) return; S.my.u = 0; send({ t: 'ult', range:kitRange(a), at: me.ultAt || undefined }); me.ultAt = null; castFx(k, before); }
  else { // Q, E, C: 남은 횟수가 있고 재사용 시간이 지났을 때만
    const i = 'QEC'.indexOf(k);
    if (k === myKey('Q') && me.freeQ > 0 && wield() === 'bolt') { me.freeQ--; CHARS.bolt.ab.Q[3](); castFx(k, before); return; } // 과부하로 얻은 돌진은 횟수도 재사용 시간도 안 쓴다
    if (k === 'E' && thief() && !(a && (S.sk[1] > 0 || a[4] && a[4]()))) { note('훔친 기술이 없습니다. 적을 쓰러뜨리면 그 적의 스킬을 빼앗습니다'); return; }
    if (a[4] && a[4]()) { if (me.cds[k] <= 0 && a[3]() !== false) { me.cds[k] = a[1]; castFx(k, before); } } // 이어지는 두 번째 누름: 횟수를 또 쓰지 않고, 여기서부터 재사용 시간이 돈다
    else if (S.sk[i] > 0 && me.cds[k] <= 0 && a[3]() !== false) { me.cds[k] = a[4] ? 0.5 : a[1]; S.sk[i]--; send({ t: 'use', k: i, range:kitRange(a), pick: me.law?.k, kn: me.knife || undefined, at: me.ultAt || undefined }); me.ultAt = null; castFx(k, before); }
  }
}
Object.assign(me, { wvx: 0, wvy: 0, still: 0 }); // 걷고 뛰는 속도(walkVel), 정확해지는 속도
