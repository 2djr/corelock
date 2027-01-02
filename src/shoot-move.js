const RECOIL = [[0, 0], [0, 0.010], [0, 0.018], [0.004, 0.024], [-0.006, 0.024], [-0.014, 0.020], [-0.012, 0.016], [0.008, 0.016], [0.018, 0.014], [0.014, 0.012]]; // 연사 n번째 탄의 [좌우, 위] 반동
// 머리 판정: 화면에 보이는 머리를 감싸는 공. 크기는 모든 캐릭터가 같고, 자리는 모형의 상체 뼈를 따라가서 앉거나 뛰어도 보이는 머리와 맞는다. 안 보이는 적은 어림한 자리
const HEADR = 3.6, HEADUP = 16.9, BODYR = 8; // BODYR: 몸통과 다리의 반지름
const headOf = (id, q) => { const g = models.get(id), e = g?.visible && !g.userData.bent && g.userData.ub.matrixWorld.elements; return e ? [e[4] * HEADUP + e[12], e[6] * HEADUP + e[14], e[5] * HEADUP + e[13] + (g.userData.lift || 0)] : [q.x, q.y, q.z + (q.cz ? 32 : 36) + floatUp(id)]; };
// 걷고 뛰는 속도 [vx, vy]를 원하는 속도 [tx, ty]로 옮긴다. 키를 놓으면 0.2초쯤 밀리다 서고(뛰던 속도 130 기준), 반대 키로 브레이크를 걸면 두 배 빨리 선다
const walkVel = (vx, vy, tx, ty, dt) => { const dx = tx - vx, dy = ty - vy, d = Math.hypot(dx, dy), t2 = tx * tx + ty * ty, k = (t2 && vx * tx + vy * ty <= t2 ? 1300 : 650) * dt; return d <= k ? [tx, ty] : [vx + dx / d * k, vy + dy / d * k]; };
const BENT = .07, plated = () => !!S.kit?.plate && S.kit.plate > performance.now() - leftAt; // 페로: 휜 총열이 총알을 비끼게 하는 각도, 철판을 딛고 있는가
const stationary = () => (me.gnd || plated() || hanging() || aloft()) && Math.hypot(me.pvx, me.pvy) < me.still; // 거의 멈춘 속도(최대 35, 느리게 걸을 때는 그 속도의 1/4)부터 정확하다
function shoot() {
  const wp = WEAPONS[me.w], y0 = yaw, p0 = pitch;
  me.invT = 0; // 쏘면 투명이 풀린다 (서버도 같다)
  if (orbOpen()) return orbShot();
  // 정지 상태에서는 산탄총 말고 모든 총이 화면 중앙으로 발사한다. 반동은 정지해도 있다 (steady()만 없음).
  const exact = stationary() || steady() || S.kit?.run && me.gnd || midair(); // 스핀들 프리러닝: 땅에서는 달려도 정확하다
  const pel = wp.n > 1 ? wp.spread * (exact ? 1 : !(me.gnd || plated()) ? 3 : me.run ? 2.2 : 1.35) : 0, turn = Math.random() * 6.283; // 산탄이 퍼지는 원의 반지름(라디안): 멈춰도 퍼지고, 조준하거나 앉아도 그대로다
  const sp = exact ? 0 : Math.max(0.2, (me.mov && wp.mv ? wp.mv : 1) * (wp.settle ? 1 - me.heat * 0.1 : 1)) * ((wp.spread * (1 + (me.run ? 2 : me.mov ? 0.5 : 0) + (me.gnd || plated() ? 0 : 3)) + (me.run ? 0.1 : me.mov ? 0.03 : 0) + (me.gnd || plated() ? 0 : inZone('grav') ? 0.45 : 0.2)) * (me.cr ? 0.7 : 1) * (aiming() ? 0.5 : 1) + me.heat * 0.003);
  for (let i = 0; i < wp.n; i++) {
    const r = pel * Math.sqrt((i + Math.random()) / wp.n), q = turn + i * 2.4; // 알마다 원 안의 다른 자리로: 한쪽에 몰리지 않는다
    const a = (pel ? yaw + r * Math.cos(q) : exact ? yaw : yaw + (Math.random() - 0.5) * 2 * sp) + (S.kit?.coil ? BENT : 0), dx = Math.cos(a), dy = Math.sin(a);
    const slope = Math.tan(pel ? pitch + r * Math.sin(q) : exact ? pitch : pitch + (Math.random() - 0.5) * 2 * sp); // 위아래 조준: 맞는 높이로 부위를 정한다
    pellet(a, dx, dy, slope, i, wp.range);
  }
  function pellet(a, dx, dy, slope, i, range, back) { // 탄 하나. back: 이음의 문을 지난 뒤(그동안 me는 문 너머에 있다)
    let t = range, hit = null, part, wallId = null;
    for (const r of WALLS) t = Math.min(t, rayRect(me.x, me.y, dx, dy, r));
    for (const r of barriers()) { const tb = M.boxes ? barCut(me.x, me.y, eye(), dx, dy, slope, r) : rayRect(me.x, me.y, dx, dy, r); if (tb < t) { t = tb; wallId = r[4] || null; } } // 방벽은 맞으면 닳는다
    for (const b of BOXES || []) { const tb = rayBox(me.x, me.y, eye(), dx, dy, slope, b); if (tb < t) { t = tb; wallId = null; } } // 2층 바닥, 난간, 1층 벽
    let end = soilEnd(dx, dy, slope); // 보이는 끝: 바닥, 단, 계단에 닿은 바로 그 자리
    for (const p of M.plats) end = Math.min(end, rayPlat(me.x, me.y, eye(), dx, dy, slope, p));
    if (end < t) { t = end; wallId = null; }
    const block = Math.min(t, end); // 벽이나 바닥에 막히는 자리
    for (const [id, q] of targets()) {
      if (q.t === S.my.t || edgeOn(id, q)) continue; if (q.mon === 4) { const d = prRay(dx, dy, slope, q.x, q.y, q.z || 0, prKind(id)); if (d < t) { t = d; hit = id; wallId = null; part = 'body'; } continue; } const loose = scatOn(id); // 리프트: 흩어진 몸은 머리만 맞는다
      const tc = (q.x - me.x) * dx + (q.y - me.y) * dy; // 몸 한가운데를 지나는 거리
      const at = d => eye() + slope * d - q.z, [hx, hy, hz] = headOf(id, q), rise = hz - eye(), th = ((hx - me.x) * dx + (hy - me.y) * dy + rise * slope) / (1 + slope * slope); // th: 머리 한가운데에 가장 가까운 거리
      const big = q.mon === 1 || q.mon === 3, G1 = big ? models.get(id)?.userData.gs || GSCALE[q.mon] : 1, head = !big && th > 0 && block >= th && Math.hypot(me.x + dx * th - hx, me.y + dy * th - hy, slope * th - rise) <= HEADR;
      if (loose && !head) continue; const te = head ? th : rayCircle(me.x, me.y, dx, dy, q.x, q.y, BODYR * G1);
      const hgt = Math.max(at(tc), Math.min(0, at(te))); // 높이는 몸 한가운데에서 잰다: 둘레에서 재면 내려다볼 때 머리가 빗나간다. 발 앞 바닥에 닿은 탄은 다리
      if (te < t && (head || !(at(tc) >= 0 && block < tc) && hgt >= 0 && hgt <= (big ? 42 * G1 : hz - q.z - 3))) { t = te; hit = id; wallId = null; part = big ? backHit(q) ? 'head' : 'body' : head ? 'head' : hgt < (q.cz ? 6.3 : 9) ? 'legs' : 'body'; } // 다리, 그 위로 턱까지 몸통
    }
    if (hit || !i) { const c = mapHit(me.x, me.y, eye(), dx, dy, slope, Math.min(t, end)); if (c < Math.min(t, end) - 1) { t = end = c; hit = wallId = null; } } // 산탄은 첫 알과 사람에게 닿을 알만 잰다
    { const d = prStop(dx, dy, slope); if (d < Math.min(t, end)) { t = end = d; hit = wallId = null; } }
    let broke = null; // 적의 설치물: 맞으면 부서지고 탄은 거기서 멈춘다. 위로 넘어간 탄은 맞지 않는다
    for (const [id, k, x1, y1, team, x2, y2, , z] of S.ob || []) if (team !== S.my.t) for (const [x, y] of k === 'wire' ? [[x1, y1], [x2, y2]] : [[x1, y1]]) {
      const big = k === 'throne', d = rayCircle(me.x, me.y, dx, dy, x, y, big ? 20 : 7), h = eye() + slope * d - M.floor(x, y, z);
      if (d < Math.min(t, end) + 7 && h > -8 && h < (big ? 92 : k === 'sensor' ? 26 : 12) && !(hit && t < d)) { t = end = d; hit = wallId = null; broke = id; }
    }
    const ice = iceAt(dx, dy, slope), door = back ? null : gateRay(dx, dy, slope, Math.min(t, end, ice, domeCut(dx, dy, slope, Math.min(t, end)))); if (door) { t = end = door.d; hit = wallId = broke = null; }
    const pr = back ? 1e9 : prismAt(dx, dy, slope, Math.min(t, end, ice)); if (pr < 1e9) { t = end = pr; hit = wallId = broke = null; } // 루멘의 프리즘: 꺾여서 맞는 것은 서버가 정한다
    const iced = ice < Math.min(t, end), dome = Math.min(domeCut(dx, dy, slope, Math.min(t, end)), pushCut(dx, dy, slope, Math.min(t, end)), truceStop(dx, dy, slope, Math.min(t, end), hit)), domed = dome < 1e9; // 멈춘 연막에 걸린 탄: 화면만 거기서 멈추고, 끝까지 가는 길은 서버에 그대로 알린다 (멈췄는지는 서버가 정한다)
    end = Math.min(t, end, dome); const v = [Math.round(me.x), Math.round(me.y), Math.round(me.x + dx * end), Math.round(me.y + dy * end), Math.round(eye() - 6), +Math.max(M.hole ? -HOLE_D : 1, eye() + slope * end).toFixed(1)]; // 끝 둘은 탄이 지나간 높이: 탄흔이 조준점 자리에 남는다
    fx.push({ v: ['shot', ...(iced ? [v[0], v[1], me.x + dx * ice, me.y + dy * ice, v[4], eye() + slope * ice] : v)], t: performance.now(), k: S.my?.sk, ...(back ? { z: M.ref, tape: 1 } : { own: 1 }) });
    if (!back) send({ t: 'shot', x1: v[0], y1: v[1], x2: v[2], y2: v[3], z1: v[4], z2: v[5], i });
    if (broke && !iced) { send({ t: 'ohit', id: broke }); if (S.ob.some(o => o[0] === broke && o[1] === 'throne')) hitSound('body'); }
    if (wallId) send({ t: 'bhit', id: wallId });
    if (hit && (iced || domed || iceHeld(hit) || truceSafe(hit))) send({ t: 'hit', target: hit, part }); else if (hit && !hitDecoy(hit)) { send({ t: 'hit', target: hit, part, mk: me.markT > 0 ? 1 : 0, fb: me.fireT > 0 ? 1 : 0 }); me.markT = 0; hitMark = { part, id: hit, t: performance.now() }; hitSound(part); }
    if (door) door.go(r => pellet(a + r, Math.cos(a + r), Math.sin(a + r), slope, i, range - door.d, 1));
  }
  kick = 1; shotAt = performance.now(); shotN++; insT = 0; gunSound(0, me.w, 0, S.my?.sk, S.my?.rq); if (wp.kick && !steady()) pitch = Math.min(1.3, pitch + wp.kick); // 대구경 권총처럼 한 발마다 총구가 튀는 총
  if (wp.auto && !steady()) { // 연사 반동: 총마다 늘 같은 모양으로 튄다 (위로 솟은 뒤 왼쪽, 오른쪽으로 흔들림). 마우스를 반대로 당기면 잡을 수 있다
    const n = me.burst++, r = RECOIL[n] || [(Math.floor((n - RECOIL.length) / 4) % 2 ? -0.012 : 0.012), 0.006], k = wp.rec || [1, 1];
    yaw += r[0] * k[0]; pitch = Math.min(1.3, pitch + r[1] * k[1]); me.heat = Math.min(8, me.heat + 1);
  }
  if (LAB) labShot(y0, p0, yaw - y0, pitch - p0);
}
function armor() { send({ t: 'armor' }); me.armT = 3; } // 철갑: 효과는 서버가 계산하고, 여기서는 남은 시간만 보여 준다
const inZone = kind => S.zn.find(([x, y, zr, k, team, z]) => k === kind && (kind === 'burn' || (kind === 'heal') === (team === S.my.t)) && onIt(x, y, zr, z)); // 나에게 영향을 주는 장판 위인가
const isSlowed = () => me.slowT > 0 || S.zn.some(([x, y, zr, kind, team, z, all]) => kind === 'slow' && (all || team !== S.my.t) && onIt(x, y, zr, z)); // 빙결탄에 맞았거나 둔화 지대 안
// 내 캐릭터는 내 브라우저에서 바로 움직인다 (서버 응답을 기다리면 너무 느림)
const onSite = () => !(M.boxes && me.z > 40) && SITES.some(s => me.x > s.x && me.x < s.x + s.w && me.y > s.y && me.y < s.y + s.h); // 설치할 수 있는 자리인가 (2층에서는 안 됨)
const atDev = () => S.dev && !eyeing() && onIt(S.dev.x, S.dev.y, 55, S.dev.z); // 서버는 60까지 받아 준다
const nearDev = () => S.ph === 'planted' && S.my.t !== S.atk && !me.rope && onIt(S.dev.x, S.dev.y, 110, S.dev.z); // 해체하러 온 수비팀: 이 안에서 F는 해체에만 쓴다 (장치 위에 떨어진 총, 문, 대포가 가로채지 않게)
const nearRope = () => M.ropes && !me.rope ? ropeNear(M, me.x, me.y, me.z) : null;
const floats = () => playing() && S.my?.al && me.prog === 0 && !me.braced && !(myFl() & (FL.root | FL.hvy | FL.knl)) && !['ControlLeft', 'KeyV', 'KeyF', 'Digit4'].some(k => keys.has(k)); // 무중력 구역에서 떠오르는가. 앉기나 설치·해체 키를 누르고 있으면 내려온다
function simulate(dt) {
  if (!M || (S && S.pz)) return; // 맵을 받기 전, 일시정지
  const rope = me.rope && M.ropes && S.my?.al ? M.ropes[me.rope.i] : null; if (!rope) me.rope = null;
  const fl = M.floor(me.x, me.y, me.z), lowG = plated() ? [0, 0, 0, 0, 0, fl] : S.zn && S.zn.find(([x, y, zr, k, , z]) => k === 'grav' && onIt(x, y, zr, z)), roof = M.boxes ? M.ceil(me.x, me.y, me.z) - 36 : gvC.on ? Math.max(fl, me.gf || 0) + 66 : 1e9; if (rope) me.vz = 0; else if (hanging()) { me.vz = 0; me.z += (Math.min(fl + 56, roof) - me.z) * Math.min(1, dt * 7); if (keys.has('ControlLeft') || keys.has('KeyV')) me.unh = 1; } else if (aloft()) { me.vz = 0; me.z += (Math.min(fl + 60, roof) - me.z) * Math.min(1, dt * 5); } else { me.vz -= (lowG ? 170 : gvC.on ? 200 : 500) * dt; if (lowG && floats()) { const up = Math.max(-40, Math.min(110, (Math.min(fl + 50, (lowG[5] || 0) + 56, roof) + Math.sin(performance.now() / 400) * 4 - me.z) * 3)); if (me.gnd && up > 60) play('jump', 0.4, 0, { rate: 0.7 }); me.vz = Math.max(me.vz, up); } if (onWall() && keys.has('Space')) me.vz = Math.max(me.vz, Math.max(-40, Math.min(110, (Math.min(fl + 48, roof) - me.z) * 6))); me.z += me.vz * dt; if (me.z > roof && me.vz > 0) { me.z = Math.max(fl, roof); me.vz = 0; } } // 점프와 중력 (그래비의 무중력 구역에서는 저절로 떠올라 머문다. 구역이 닿는 높이 62를 넘지 않게 한다)
  me.gnd = !rope && !hanging() && !aloft() && (me.z <= fl || me.gnd && me.vz <= 0 && me.z - fl < 14); M.ref = me.z; // 계단을 내려갈 때는 바닥에 붙어 간다
  if (me.gnd) { if (me.vz < -110) play('land', Math.min(1, me.vz / -260)); me.z = me.gf = fl; me.vz = 0; }
  for (const k in me.cds) me.cds[k] = Math.max(0, me.cds[k] - dt);
  for (const k of ['speedT', 'rapidT', 'aimT', 'slowT', 'blindT', 'armT', 'slideT', 'overT', 'shieldT', 'trackT', 'xrayT', 'flipT', 'darkT', 'fireT', 'markT']) me[k] = Math.max(0, me[k] - dt);
  if (gripT > performance.now()) for (const k of ['slowT', 'blindT', 'flipT', 'darkT']) me[k] = 0; // 심지의 손 내밀기
  me.fire -= dt; for (const k in me.bag) me.bag[k][1] -= dt; me.heat = Math.max(0, me.heat - dt * 5); if (me.heat <= 0) me.burst = 0;
  const wp = WEAPONS[me.w], trig = mouse.down, fresh = trig && !me.held;
  me.held = trig;
  if (me.rl > 0 && (me.rl -= dt) <= 0) me.ammo = wp.mag;
  if (!playing() || !S.my || !S.my.al) { me.prog = me.wvx = me.wvy = me.pvx = me.pvy = 0; return; }
  if ((me.histT -= dt) <= 0) { me.histT = 0.2; (me.hist = me.hist || []).push({ x: me.x, y: me.y, z: me.z }); if (me.hist.length > 15) me.hist.shift(); } // 블링크의 되감기 자리 (3초 전)
  droneStep(dt);
  if (me.fly) { // 인간 대포로 나는 중: 정해진 길을 따라가고, 쏘거나 스킬을 쓸 수 없다. 규칙은 rules.js의 flyTick
    const F = me.fly; F.u += dt * 1000 / M.FLY; [me.x, me.y, me.z] = M.flyAt(F.a, Math.min(1, F.u)); me.gnd = me.mov = me.run = me.cr = false; me.prog = me.vz = me.wvx = me.wvy = me.pvx = me.pvy = 0; me.fWas = keys.has('KeyF'); M.ref = me.z;
    if (F.u >= 1) { me.fly = null; me.hist = null; play('land'); emit('puff', 12, { x: me.x, y: me.y, h: 4, r: 10, v: 110, up: [5, 30], life: [.4, .8], s: [8, 22], c: ['#d9cfc8'], a: .5 }); } return;
  }
  if (!me.gnd && inZone('grav')) { yaw += Math.sin(performance.now() / 90) * 0.9 * dt; pitch += Math.cos(performance.now() / 130) * 0.6 * dt; } // 적의 무중력 구역에서 떠 있으면 조준이 흔들린다
  let acting = prBlind();
  const atk = S.my.t === S.atk;
  if ((keys.has('KeyF') || (atk && keys.has('Digit4'))) && !me.done && !idle2()) { // 설치는 4나 F, 해체는 F
    if (atk && S.ph === 'live' && S.car === myId && onSite()) {
      acting = true; if ((me.prog += dt / 3) >= 1) { send({ t: 'plant' }); me.done = true; }
    } else if (!atk && S.ph === 'planted' && atDev()) {
      acting = true; if (me.prog === 0 && S.dev.half) me.prog = 0.5; // 절반 넘게 해체된 장치는 절반부터 이어서
      if ((me.prog += dt / 5) >= 0.5 && !S.dev.half) { S.dev.half = 1; send({ t: 'dhalf' }); }
      if (me.prog >= 1) { send({ t: 'defuse' }); me.done = true; }
    }
  }
  if (!acting) me.prog = 0;
  const fDown = keys.has('KeyF'); if (fDown && !me.fWas && !acting && !nearDev()) { // 짧게 F: 앞에 떨어진 총으로 바꾸기, 없으면 셔터 문 여닫기
    const g = nearGun(); if (g) { const old = gunIn(isSide(g[2]) ? 2 : 1); send({ t: 'take', x: g[0], y: g[1], w: g[2], m: old === me.w ? me.ammo : me.bag[old]?.[0] }); if (old === me.w || !isSide(g[2])) me.knife = false; } else if (nearCannon() >= 0) { if (!S.gt?.[nearCannon()] && !me.braced) send({ t: 'gun', i: nearCannon() }); } else if (nearKey()) send({ t: 'wind' }); else if (nearKnock() && !palmH.at && performance.now() > palmH.ok) send({ t: 'palm' }); else if (nearBall() && !ballC.at && performance.now() > ballC.ok && M.ball[ballTo()]) send({ t: 'ball' }); else if (nearLamp() >= 0) send({ t: 'lamp' }); else if (nearDoor() >= 0) send({ t: 'door', i: nearDoor() }); else if (nearSecret()) takeSecret(nearSecret()); else if (me.rope) me.rope = null; else { const n = nearRope(); if (n && !me.braced && !(myFl() & FL.root)) { me.rope = { i: n[0], k: n[1] }; me.vz = 0; me.slideT = 0; play('jump', 0.5, 0, { rate: 1.3 }); } } // 로프는 F로 잡고 놓는다
  }
  me.fWas = fDown;
  let f = 0, r = 0;
  for (const c of keys) if (MOVE[c]) { f += MOVE[c][0]; r += MOVE[c][1]; }
  if (me.flipT > 0) { f = -f; r = -r; } // 베일의 꼭두각시
  const n = Math.hypot(f, r) || 1;
  // 앞 = (cos, sin), 오른쪽 = (-sin, cos)
  const slowed = isSlowed();
  me.cr = ((keys.has('ControlLeft') || keys.has('KeyV')) && me.gnd) || me.slideT > 0 || !!(myFl() & FL.knl) || me.gnd && pressed(me); // 앉기(깊은 수압 안에서는 억지로): 더 느리지만 더 정확하고 몸이 낮아진다
  const walk = keys.has('ShiftLeft') || keys.has('ShiftRight'); // 걷기: 느리지만 발소리가 안 나고 사격이 정확
  const spd = (GSPEED[myMon()] || 130) * (S.kit?.tar ? .45 : 1) * (S.kit?.run ? 1.5 : 1) * (plated() ? .8 : 1) * (onWall() ? 1.35 : 1) * (me.speedT > 0 ? 1.5 : S.kit?.buffs.includes('flow') && !S.kit.run ? 1.35 : 1) * (slowed ? 0.5 : 1) * (me.cr ? 0.4 : walk ? 0.5 : aiming() ? 0.7 : 1) * (myMon() ? 1 : me.knife ? 1.25 : wp.heavy || 1) * (me.shieldT > 0 ? 0.8 : 1) * (myFl() & FL.hvy ? 0.5 : 1); // 근접 무기를 들면 더 빨리 뛴다. 방패를 들면 느리다
  let [vx, vy] = walkVel(me.wvx, me.wvy, (f * Math.cos(yaw) - r * Math.sin(yaw)) / n * spd, (f * Math.sin(yaw) + r * Math.cos(yaw)) / n * spd, dt);
  const cap = Math.max(spd, Math.hypot(vx, vy)); me.still = Math.min(35, spd / 4);
  if (me.dashT > 0) { me.dashT -= dt; const v = me.dashV || 1300; vx = Math.cos(yaw + (me.dashA || 0)) * v; vy = Math.sin(yaw + (me.dashA || 0)) * v; if (me.dashT <= 0) me.dashA = me.dashV = 0; }
  else if (acting) vx = vy = 0;
  if (me.slideT > 0 && me.dashT <= 0) { const v = 180 + 380 * me.slideT / 0.7; vx = Math.cos(me.slideA) * v; vy = Math.sin(me.slideA) * v; } // 볼트의 슬라이딩
  for (const [jx, jy, ja] of M.jp || []) if (me.gnd && me.vz <= 0 && Math.hypot(me.x - jx, me.y - jy) < 30) { me.vz = 280; me.launchT = 0.55; me.launchA = ja; play('pad'); } // 점프 패드: 컨테이너 위로 날려 보낸다
  if (me.launchT > 0) { me.launchT -= dt; vx = Math.cos(me.launchA) * 420; vy = Math.sin(me.launchA) * 420; } // 퓨즈의 폭발 점프
  if (me.braced || myFl() & FL.root || wrapOn(myId) || burrowed(myId) || oneCut() || hanging() || aloft()) vx = vy = 0; // 거치했거나 얼어붙었거나 한 칼을 긋는 중이면 못 움직인다
  if (me.gnd && S.zn.some(([x, y, zr, k, , z]) => k === 'ice' && onIt(x, y, zr, z))) { const k = Math.min(1, dt * 1.3); vx = me.pvx + (vx - me.pvx) * k; vy = me.pvy + (vy - me.pvy) * k; } // 빙판: 가던 방향으로 미끄러진다
  if (me.rope && (me.dashT > 0 || me.launchT > 0)) me.rope = null;
  if (me.rope) { // 로프: W로 오르고 S로 내려간다. 건너가는 줄은 바라보는 쪽으로 간다. 끝에 닿으면 저절로 내린다
    const L = M.ropes[me.rope.i], q = ropeAt(L, me.rope.k), ah = ropeAt(L, Math.min(L.len, me.rope.k + 40)), bk = ropeAt(L, Math.max(0, me.rope.k - 40)), to = L.zip && (ah[0] - bk[0]) * Math.cos(yaw) + (ah[1] - bk[1]) * Math.sin(yaw) < 0 ? -1 : 1, go = vx || vy ? Math.sign(f) * to : 0;
    me.rope.k += go * L.v * (slowed ? .5 : 1) * dt; const p = ropeAt(L, me.rope.k), e = Math.min(1, dt * 20); me.x += (p[0] - me.x) * e; me.y += (p[1] - me.y) * e; me.z += (p[2] - me.z) * e; vx = vy = 0; me.sway = go;
    if (go && (myStep -= dt) <= 0) { myStep = L.zip ? .16 : .3; play('step1', L.zip ? .35 : .55, 0, { rate: L.zip ? 1.9 : 1.35 }); }
    if (go > 0 && me.rope.k >= L.len || go < 0 && me.rope.k <= 0) { [me.x, me.y, me.z] = ropeAt(L, me.rope.k); me.rope = null; }
  }
  me.pvx = vx; me.pvy = vy; const slow = Math.min(1, cap / (Math.hypot(vx, vy) || 1)); me.wvx = vx * slow; me.wvy = vy * slow; // 돌진이 끝나면 뛰던 속도에서부터 멈춘다
  if (me.ramT > 0) { me.ramT -= dt; for (const [id, q] of targets()) if (q.t !== S.my.t && dist(me, q) < 36 && Math.abs(q.z - me.z) < 30) { if (!hitDecoy(id, 1)) send({ t: 'ram', id }); me.ramT = me.dashT = 0; break; } } // 아이언의 들이받기
  const belt = me.gnd && (M.belts || []).find(b => me.x > b[0] && me.x < b[0] + b[2] && me.y > b[1] && me.y < b[1] + b[3]), flow = seaIn() > 0 ? -BELTV : BELTV, bx = belt ? Math.cos(belt[4]) * flow : 0, by = belt ? Math.sin(belt[4]) * flow : 0; // 무빙워크: 서 있어도 옮겨 준다
  for (let i = 0; (vx || vy || belt) && i < 4; i++) { // 벽을 뚫지 않도록 나눠서 이동
    let nx = me.x + (vx + bx) * dt / 4, ny = me.y + (vy + by) * dt / 4;
    if (S.tie) [nx, ny] = tieHold(nx, ny);
    if (S.tools?.length) [nx, ny] = boundStep(nx, ny);
    if (free(nx, me.y)) me.x = nx;
    if (free(me.x, ny)) me.y = ny;
  }
  if (S.tools?.length) gateWalk(vx + bx, vy + by, dt);
  me.run = Math.hypot(vx, vy) > 100 && !acting; me.mov = Math.hypot(vx, vy) > 20 && !acting;
  if (me.run && me.gnd && !hushed(me, myFl()) && !palOn(myId, 1) && (myStep -= dt) <= 0) { if (myMon() === 1) { myStep = .46; gtStep(me); } else { myStep = 0.33; stepSound(250); } }
  if (myMon()) { if (trig && !acting && me.fire <= 0) gtClaw(performance.now()); }
  else if (me.knife) { // 근접 무기: 0.5초에 한 번, 코앞에서 바라보는 적 한 명에게 피해 50 (판정은 서버가 다시 확인)
    if (trig && !acting && me.fire <= 0 && !idle2()) {
      me.fire = 0.5; kick = 2.5; slashAt = performance.now(); slashN++; send({ t: 'slash' }); play('knife', 0.9, 0, { rate: jit() });
      let best = null, bd = 62;
      for (const [id, q] of targets()) { const off = Math.atan2(q.y - me.y, q.x - me.x) - yaw; if (q.t !== S.my.t && q.vis && dist(me, q) < bd && Math.abs(q.z - me.z) < 30 && Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) < 0.8 && !blocked(me, q)) { best = id; bd = dist(me, q); } }
      if (best && hitDecoy(best, 1)) slashHit = slashAt;
      else if (best) { send({ t: 'hit', target: best, melee: 1 }); hitMark = { part: 'body', id: best, t: performance.now() }; slashHit = slashAt; play('stab', 0.95); }
    }
  }
  else if (!S.kit?.jam && !idle2() && (courtMine()?.[6][5] ?? 1) === 1 && ((wp.auto ? trig : fresh) || me.bq > 0) && !acting && me.fire <= 0 && me.rl <= 0 && me.shieldT <= 0) { // me.bq = 점사에서 아직 안 나간 발수 // 연사가 아닌 총은 누를 때마다 한 발
    if (me.ammo > 0) { me.ammo--; me.bq = wp.b ? (me.bq > 0 ? me.bq : wp.b) - 1 : 0; me.fire = me.bq > 0 ? 0.07 : wp.gap * (chilledMe() ? 1.6 : 1) * (me.rapidT > 0 ? 0.65 : 1) * (me.braced ? 0.7 : 1); shoot(); }
    else if (!numbed()) { me.rl = wp.rl * (palOn(myId, 2) ? .6 : 1); me.bq = 0; }
  }
}

