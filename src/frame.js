// ---- 총알의 빛줄기 ---- 판정은 눈에서 바로 하고, 보이는 빛줄기는 총구에서 맞은 자리까지 날아간다
const tracerGeo = new THREE.CylinderGeometry(.5, .06, 1, 4).rotateZ(-P2), MUZ = new THREE.Vector3(); // 앞(+x)이 굵고 총구 쪽은 가늘다
// 손에 든 총의 총구 (세상 좌표). 총구는 모든 총과 스킨에서 GUNX의 끝, 높이 .15
const heldMuzzle = key => { const gun = vm.children[0].userData.gun; gun.updateWorldMatrix(true, false); return MUZ.set(0, .15, held1P?.st?.tip || vm.children[0].userData.end).applyMatrix4(gun.matrixWorld); };
function muzzleAt(f, h1, key) { // key: 지금 손에 든 총. 쏜 사람의 총구 [x, 높이, y]. 모습이 없으면 서버가 준 자리
  const v = f.v, m = models.get(f.by);
  if (key && (eyeId ? f.by === eyeId : f.own)) return heldMuzzle(key).toArray();
  if (m?.visible && m.userData.flash) { const p = m.userData.flash.getWorldPosition(MUZ); if (Math.hypot(p.x - v[1], p.z - v[2]) < 60) return p.toArray(); }
  return [v[1], h1, v[2]];
}
function drawShot(f, age, h1, h2, now, key) {
  const v = f.v; M.ref = f.z;
    if (!f.m || age < .07) f.m = muzzleAt(f, h1, key); // 꼬리가 총구에 붙어 있는 동안은 반동으로 움직이는 총구를 따라간다
  const [x0, h0, y0] = f.m, ahead = (v[3] - x0) * (v[3] - v[1]) + (v[4] - y0) * (v[4] - v[2]) > 0, len = Math.hypot(v[3] - x0, v[4] - y0), fly = len / 3000, first = !f.seen, late = age >= fly && first && ahead, fat = key && !aiming() && (eyeId ? f.by === eyeId : f.own) ? 2.4 : 1; if (age > .004) f.seen = 1; // late: 느린 기기나 가까운 벽이라 날아가는 장면이 없었으면 한 번은 그린다. fat: 1인칭에서는 총구 바로 뒤에서 보아 짧고 가늘게 보이므로 굵게 그린다(조준 중에는 겨눈 자리를 가리니 그대로)
  const k = late ? .999 : Math.min(1, age / (fly || 1e-3)), sk = SKINS[f.k - 1], T = sk ? sk.t : 0, hot = T > 1 && k >= 1, m = new THREE.Mesh(hot ? flareGeo(f.k) : k < 1 ? tracerGeo : unitBox, hot ? heldMaterial : sk ? gmat(sk.c[3]) : k < 1 ? tracerMat : sparkMat); // 영웅부터는 맞은 자리에 스킨 빛깔 별이 터진다
  if (k < 1) { if (!ahead) return; // 날아가는 빛줄기. 총구보다 가까운 벽에 맞으면 없다
    const sl = Math.min(late || first || age < .07 ? 1e9 : 60 + T * 15, len * k), c = k - sl / 2 / (len || 1); // 앞 끝이 총알 자리라서 맞은 벽 너머로 안 나온다
    m.scale.set(sl, (.6 + T * .12) * fat, (.6 + T * .12) * fat); m.rotation.y = -Math.atan2(v[4] - y0, v[3] - x0);
    m.position.set(x0 + (v[3] - x0) * c, h0 + (h2 - h0) * c, y0 + (v[4] - y0) * c); m.rotation.z = Math.atan2(h2 - h0, len);
    if (T > 1) { const w = reMesh(tracerGeo, gmat('#fffef4')); w.scale.set(sl * .6, (.4 + T * .05) * fat, (1.2 + T * .12) * fat); w.position.copy(m.position); w.rotation.copy(m.rotation); dyn.add(w); } // 흰 심지
    if (T > 4) for (let j = 0; j < 10; j++) { const d = c - (j / 10 - .5) * sl / (len || 1), g = Math.min(1, d * len / 90), a = d * len * .09 + (j % 2) * Math.PI, o = reMesh(octGeo, gmat(sk.c[j % 2 ? 2 : 3])); if (g < .15) continue; o.scale.set(6 * g, .5 * g, .5 * g); o.rotation.copy(m.rotation); o.position.set(x0 + (v[3] - x0) * d - Math.sin(m.rotation.y) * -Math.cos(a) * 2.5 * g, h0 + (h2 - h0) * d + Math.sin(a) * 2.5 * g, y0 + (v[4] - y0) * d + Math.cos(m.rotation.y) * Math.cos(a) * 2.5 * g); dyn.add(o); } // 쌍룡처럼 감아 나가는 두 줄기
  } else { if (T > 2 && !f.own) { const w = addM(unitBox, null, sk.c[3], .5 * (1 - (age - fly) / .25)); w.scale.set(len, .5, .5); w.rotation.set(0, -Math.atan2(v[4] - y0, v[3] - x0), Math.atan2(h2 - h0, len)); w.position.set((x0 + v[3]) / 2, (h0 + h2) / 2, (y0 + v[4]) / 2); dyn.add(w); } // 남이 쏜 길에 남는 빛
    if (h2 > WALLH) return; // 담 위 하늘로 나간 탄은 맞은 자리가 없다
    m.scale.setScalar((hot ? 2 + T * .35 : 3.5) * Math.max(0, 1 - (age - fly) / 0.25)); m.position.set(v[3], h2, v[4]); m.rotation.y = now / 50; // 맞은 자리의 불꽃
    if (!f.hole) { f.hole = 1; const wl = WALLS.some(r => circRect(v[3], v[4], 4, r)) || (BOXES || []).some(b => circRect(v[3], v[4], 4, b) && h2 > b[4] - 3 && h2 < b[5] + 3); { const at = { x: v[3], y: v[4], h: h2 - fl0(v[3], v[4]) }; emit('spark', 5, { ...at, v: 170, up: [20, 180], life: [.12, .3], s: [1.4, .7], c: ['#ffd27a', '#ffffff'], g: 500, st: 1 }); if (wl) emit('puff', 1.5, { ...at, v: 30, up: [5, 25], life: [.4, .8], s: [4, 11], c: ['#a59f94'], a: .5 }); } if (wl) { const h = holes.children.length >= 40 ? holes.children[0] : new THREE.Mesh(unitBox, holeMat); h.scale.setScalar(1.3); h.position.set(v[3], h2, v[4]); holes.add(h); } } } // 벽에 맞았으면 탄흔을 남긴다
  dyn.add(m);
}
function frame() {
  if (world && !wdNow()) setWorld(0); // 시상대와 대기방은 원래 모습으로
  requestAnimationFrame(frame);
  if (!S) { if (lobbyOpen) armoryFrame(); return; } // 서버의 첫 답이 오기 전에도 무기고, 상점, 내 방의 그림은 보여 준다
  if (ctlOn()) return ctlFrame(performance.now());
  watchUI(performance.now());
  if (!playing() || S.qk?.k === 'dm' && S.my && !S.my.al) warmModels();
  if (tvOn() && S.ph === 'lobby') { lastT = performance.now(); return; } // 대진표가 덮고 있다
  if (lobbyOpen) {
    armoryFrame();
    fpsStart = null;
    document.body.classList.remove('play');
    lastT = performance.now();
    return;
  }
  seat(); rideTick(performance.now()); const now = performance.now(), raw = (now - lastT) / 1000, dt = Math.min(0.25, raw); lastT = now;
  if (podiumNow(now)) { fpsStart = null; return podiumFrame(now); }
  for (const c of keys) if (TURN[c]) yaw += TURN[c] * 2.5 * dt;
  if (Math.abs(mouse.nx) > 0.8 && !lobbyOpen && !locked) yaw += Math.sign(mouse.nx) * (Math.abs(mouse.nx) - 0.8) / 0.2 * 2.5 * dt;
  for (let i = extra.length - 1; i >= 0; i--) if (extra[i].until < now) extra.splice(i, 1);
  if (S.ph !== 'live' && S.ph !== 'planted' || !keys.has('KeyF') && !keys.has('Digit4')) me.done = false; // 키를 떼면 다시 할 수 있다: 서버가 받아 주지 않았을 때
  holeSync(); for (let rem = dt; rem > 1e-4; rem -= 0.05) simulate(Math.min(0.05, rem)); // 느린 기기에서도 실제 시간만큼 움직인다 (한 번에 0.05초씩 나눠 계산)
  mySound();
  const my = S.my; let alive = my && my.al && my.t != null;
  // 카메라: 살아 있으면 1인칭, 죽으면 위에서 내려다보기
  if (spec && follow && !others.has(follow) && now - camAt > 1400 && specView !== 'free') follow = null; // 고른 선수가 쓰러지면 중계로 돌아간다
  const view = seeing() ? watchView() : 'eye', roam = view === 'free' && S.ph !== 'lobby', far = view === 'top' || view === 'free'; if (roam) freeStep(now, dt);
  let watch = seeing() ? far ? null : watchId() : ADMIN ? follow : null; // 누구 눈으로 보는가: 관리자가 고른 학생, 또는 죽은 뒤 살아 있는 팀원
  if (!ADMIN && !alive && my && my.t != null && (playing() || finNow && !finNow.apex)) {
    if (others.get(follow)?.t !== my.t) {
      follow = null;
      for (const [id, q] of others) if (q.t === my.t) { follow = id; break; }
    }
    watch = follow;
  }
  const watched = !alive || seeing() ? others.get(watch) : null;
  for (const q of others.values()) {
    if (q === watched && watchPose(q, now)) continue;
    q.eyeCrouch = undefined;
    walkOn(q, now, dt); q.a = q.ta; q.pi = (q.pi || 0) + (q.tpi - (q.pi || 0)) * Math.min(1, dt * 14); q.va = (q.va ?? q.a) + Math.atan2(Math.sin(q.a - (q.va ?? q.a)), Math.cos(q.a - (q.va ?? q.a))) * Math.min(1, dt * 14); if (M?.boxes || M?.guns) q.z += (q.tz - q.z) * Math.min(1, dt * 14); }
  if (S.tools?.length) for (const [id, q] of others) { const h = fallAt(id); if (h) q.z = q.tz + h; else if (q.fell) q.z = q.tz; q.fell = h; } // 이음의 끝없는 낙하
  lastTape(now);
  gtFrame(dt, now); const viewer = alive ? me : others.get(watch);
  const sightWalls = extra.length ? S.br.concat(extra.filter(o=>o.r).map(o=>o.r)) : S.br;
  for (const q of others.values()) {
    q.covered = behindBarrier(viewer,q,sightWalls) && !gateSpied(q);
    q.detected = !!(!q.covered && revealed(q)); // undefined면 three.js가 그려 버린다
    q.vis = visible(q);
  }

  for (const [id, q] of others) {
    let g = models.get(id); if (q.mon === 4) { if (g) { dropModel(g); models.delete(id); } if (q.spd > 100 && now - (q.step || 0) > 330) { q.step = now; stepSound(dist(me, q), panOf(q), q); } continue; } // 물건으로 숨은 사람은 props.js가 그린다
    const look = maskLook(id, q), o = look ? { ...held3(q), ...look } : q.c === 'hanul' && sisOf(id) ? { ...held3(q), c: 'hanulb' } : held3(q); // 그믐의 빌린 모습, 한울의 누이
    if (g && g.userData.sig !== sigOf(o)) { dropModel(g); g = null; }
    if (!g) { g = makeModel({ ...o, id }); models.set(id, g); }
    g.position.set(q.x, q.z, q.y); g.rotation.y = -q.a; g.rotation.z = 0; g.userData.dieT = 0; g.visible = q.vis && !q.covered; g.userData.sil.visible = q.detected; g.userData.tag.visible = !S.my || S.my.t == null || (look || q.t === S.my.t) && !forgot(); if (q.mon) monPose(g, q, now); if (grows(q.sk) && id !== eyeId && !q.mon && !look) zeroWear(id, q, now); if (g.visible) {
      // 먼 인형의 관절만 낮은 빈도로 계산한다. 이동, 방향, 판정과 가까운 교전은 매 프레임 유지.
      const u = g.userData, elapsed = now - (u.poseAt || 0);
      if (!leanEffects || elapsed >= 48 || g.position.distanceToSquared(camera.position) < 700*700 || now - q.shotT < 120 || now - q.slashT < 500 || now - q.hitT < 120) {
        u.poseAt = now;
        detailFor(g); animModel(g, { spd: q.spd > 20 ? q.spd : 0, fwd: q.fwd, side: q.side, cz: q.cz, air: (q.z || 0) - M.floor(q.x, q.y, q.z) > 3, shotT: q.shotT, slashT: q.slashT, rlT: q.rlT, rlMs: q.rlMs, hitT: q.hitT, castT: q.castT, pi: q.pi }, now, Math.max(dt, Math.min(.08, elapsed / 1000))); if (q.mon) monAnim(u, q, now);
      }
    } // 상대 팀 이름표는 숨긴다 (관리자와 관전자는 모두 봄)
    if (q.spd > 100 && now - (q.step || 0) > (q.mon === 3 ? 620 : q.mon === 1 ? 460 : 330) && !hushed(q, q.fl) && !muted(q) && !palOn(q.id, 1)) { q.step = now; if (bigMon(q.mon)) gtStep(q); else stepSound(dist(me, q), panOf(q), q); } // 뛰는 사람의 발소리 (걸으면 안 남)
    if (wield() === 'sona' && q.t !== my.t) { q.trail = q.trail || []; if (q.spd > 20 && now - (q.trT || 0) > 350) { q.trT = now; q.trail.push([q.tx, q.ty, now, q.z]); } while (q.trail.length && now - q.trail[0][2] > 8000) q.trail.shift(); } // 소나의 발자국 추적용: 적이 지나간 자리
  }
  for (let i = decoys.length - 1; i >= 0; i--) { // 분신: 벽에 닿을 때까지 달리고 6초 뒤 사라진다
    const d = decoys[i]; d.z = M.boxes ? M.floor(d.x, d.y, d.z) : 0; if (now - d.t > 6000) { decoys.splice(i, 1); continue; }
    const nx = d.x + Math.cos(d.a) * 130 * dt, ny = d.y + Math.sin(d.a) * 130 * dt; d.mov = !solids(d.z).concat(PITS).some(r => circRect(nx, ny, R, r)) && (M.boxes ? M.top(nx, ny, d.z) <= d.z + 1 && M.floor(nx, ny, d.z) > d.z - 1 : M.top(nx, ny) <= 0); if (d.mov) { d.x = nx; d.y = ny; }
    let g = models.get(d.id); if (!g) { g = makeModel({ n: '분신', t: d.team, c: d.c }); models.set(d.id, g); }
    const mine = !S.my || S.my.t == null || d.team === S.my.t;
    g.position.set(d.x, d.z, d.y); g.rotation.y = -d.a; g.visible = !behindBarrier(viewer,d,sightWalls) && (mine || (alive && dist(me, d) < 1300 && !blocked(me, d))); g.userData.tag.visible = mine; detailFor(g); animModel(g, { spd: d.mov ? 130 : 0, fwd: 1 }, now, dt);
    if (d.mov && now - (d.step || 0) > 330) { d.step = now; stepSound(dist(me, d), panOf(d), d); }
  }
  for (const [id, g] of models) if (!others.has(id) && !decoys.some(d => d.id === id)) { // 죽은 사람은 바로 사라지지 않고 뒤로 넘어져 3초간 누워 있다 (안 보이던 적은 그냥 지움)
    const u = g.userData, dead = g.visible && S.roster.some(o => o.id === id && !o.al && o.t != null);
    if (dead && !u.dieT) { u.dieT = now; u.y0 = g.position.y; u.tag.visible = u.sil.visible = false; }
    if (dead && now - u.dieT < 3000) { dieAnim(g, now - u.dieT); g.position.y = u.y0 + Math.min(1, (now - u.dieT) / 680) * 3; }
    else { dropModel(g); models.delete(id); }
  }

  for (const k in poolN) poolN[k] = 0; // 임시 재질을 처음부터 다시 돌려 쓴다
  dyn.clear(); gateLive.length = 0; SECRETS.tick(me, dt); fxFrame(dt, now, my); energyTex.offset.y = now / 4000;
  for (const [x, y, , z = 0, a] of smokes()) if (a != null) { // 불장벽: 한 칸씩 이어 선 불의 판이 바닥에서 솟는다
    const at = fireAt[x + ',' + y] ||= [now, 0]; if (now - at[1] > 500) at[0] = now; at[1] = now;
    const h = (M.boxes ? 64 : 100) * (1 - (1 - Math.min(1, (now - at[0]) / 350 + .1)) ** 3), m = fxMesh(unitBox, 'wal', newWal, 4, '#ff5a12', '#ffd45e', 1, x * Math.cos(a) + y * Math.sin(a), -10);
    m.scale.set(60, h, 6); m.position.set(x, M.floor(x, y, z) + h / 2, y); m.rotation.y = -a; m.material.uniforms.sz.value.set(60, h, 6);
  }
  for (const o of smokes()) { const [x, y, r, z, fa, team, hold] = o; if (fa != null || fogMine(o)) continue; M.ref = z || 0; rim(x, y, r + 1, team); const zs = hold != null, m = fxMesh(M.boxes ? puffCap : puffGeo, zs ? 'smz' : 'smk', zs ? newSmz : newSmk, 0, zs ? '#ad9c86' : '#8d98a8', zs ? '#fffaf0' : '#e9eef5', 1, 0, 0); if (zs) zeroSmoke(m, x, y, r, z || 0, hold, dt, now); if (M.boxes) { m.scale.set(r, smokeH(M, x, y, r, z || 0), r); m.position.set(x, z || 0, y); } else { m.scale.setScalar(r); m.position.set(x, 10, y); } m.material.uniforms.sz.value.set(r % 7, r % 5, 0); } // 연막: 빈틈없이 가리는 공 겉면에서 구름이 천천히 흐른다
  kitFields(dt, my); kitStates(now, dt); rainFall(dt); zeroFrame(now, dt); haruFrame(now, dt); ferroFrame(now, dt); ordoFrame(now); bossFrame(now, dt); danFrame(now); geumeumFrame(now, dt); kaelFrame(now, dt); justiaFrame(); tempoFrame(now, dt); ieumFrame(now); voltoFrame(now, dt); new1Frame(); new2Frame(now); new3Frame(now, dt); new4Frame(now); corvinFrame(now); sumbiFrame(now, dt); simjiFrame(now, dt); prFrame(now);
  for (const [x, y, r, kind, team, z, all] of S.zn) { M.ref = z || 0; rim(x, y, r, kind === 'burn' || all ? HARM : team); const [a, b] = ZONEHUE[kind]; disc(kind, x, y, r, a, b, 1, 0, 1); // 장판: 종류마다 다른 바닥 무늬
    if (kind === 'grav') vol('dome', x, y, 0, r, r * .55, a, b, .6, 0).rotation.y = now / 4000; else if (kind === 'ward') vol('col', x, y, 0, r, 34, a, b, .5, 0, .6); }
  M.ref = me.z;
  for (const [x, y, w, h, id, hp, , fold, bz = 0, team, left = 20, mir] of sightWalls) { if (mir || fold === 'anchor0' || fold === 'cwall') continue; /* 앵커의 벽판은 char-new4.js가 그린다 */ if (fold === 'ferro3') { jaws(9, [x, y, w, h, w > h], M.boxes ? bz : M.floor(x + w / 2, y + h / 2), foeOf(team)); if (Math.random() < .02 + .1 * (1 - hp / 250)) emit('spark', 2, { x: x + w / 2, y: y + h / 2, h: 40, r: Math.max(w, h) / 2, v: 60, up: [-20, 60], life: [.2, .5], s: [2.4, 1], c: [HOT, '#e6f1ff'], g: 300, st: 1 }); continue; } const K = WALK[fold], ice = !K && (w === 180 || h === 180), [kind, a, b, full] = K || (ice ? [1, '#5fb4e6', '#f2fbff', 250] : foeOf(team) ? [0, '#b03a48', '#ffd6d6', 250] : [0, '#1fa890', '#c8fff0', 250]), m = fxMesh(unitBox, 'wal', newWal, kind, a, b, 1, hp < full / 2 ? 1 - hp / full * 2 : 0, -10), rise = K ? 1 - (1 - Math.min(1, (now - (wallAt[id] ??= now)) / 260 + .15)) ** 3 : 1, height = (M.boxes ? 66 : WALLH + M.floor(x+w/2,y+h/2)) * rise; m.scale.set(w,height,h); m.position.set(x+w/2,(M.boxes ? bz : 0)+height/2,y+h/2); m.material.uniforms.sz.value.set(w, height, h); { const e = reMesh(unitBox, rimMat[foeOf(team)]), k = left / 20; e.scale.set(w > h ? w * k : w + .6, 1.6, w > h ? h + .6 : h * k); e.position.set(x + w / 2, (M.boxes ? bz : 0) + height + .4, y + h / 2); dyn.add(e); } } // 위쪽 띠: 우리 편은 초록, 적은 빨강이고 남은 시간만큼 짧아진다. 길이 180은 프로스트의 빙벽, 종이와 방파제는 플리트와 킬, 나머지는 육각 무늬 방벽. 절반 넘게 닳으면 금이 간다
  const aim = S.my && S.my.al && playing() && !nearDev() ? nearGun() : null;
  for (const [x, y, w, k0, z] of S.dr || []) { // 떨어진 총: 그 총 모양이 노란 고리 위에서 돈다 (그 칸이 비어 있을 때 밟으면 줍고, F로 바꿔 든다). 지금 F로 들 수 있는 총은 고리가 크다
    floorGun(x, y, z, w, k0, x === aim?.[0] && y === aim[1], now);
  }
  const device=(x,y,lit,z)=>{
    const base=M.floor(x,y,z);
    const module=(geo,m,dx,h,dz)=>{const part=reMesh(geo,m);part.position.set(x+dx,base+h,y+dz);dyn.add(part);return part;};
    const core=module(unitCyl,lit,0,9,0);core.rotation.x=P2;core.scale.set(6,6,15);
    for(const height of [2,6,14]){const rim=module(unitCyl,mc('#2c3543'),0,height,0);rim.rotation.x=P2;rim.scale.set(height===2?14:9,height===2?14:9,2);}
    for(let j=0;j<4;j++){
      const a=j*P2;
      const fin=module(rbox(3,14,3,.12),mc('#d6ad5b'),Math.sin(a)*5,8,Math.cos(a)*5);
      fin.rotation.set(.25,a,0,'YXZ');
    }
  };
  if (S.dev) { device(S.dev.x, S.dev.y, devMat[Math.floor(now / 250) % 2], S.dev.z); const f = M.floor(S.dev.x, S.dev.y, S.dev.z), k = (now / 900) % 1, w = addM(flatGeo, ringTex, '#ff3b3b', 1 - k); w.scale.setScalar(20 + k * 120); w.position.set(S.dev.x, f + 1, S.dev.y); dyn.add(w); const c = addM(colGeo, scanTex, '#ff3b3b', 0.3); c.material.map.offset.y = -now / 1200; c.scale.set(10, 160, 10); c.position.set(S.dev.x, f, S.dev.y); dyn.add(c); } // 설치된 장치: 빨간 빛기둥과 퍼지는 고리
  { const ud = mapGroup.userData; // 맵 장치 움직임: 셔터 오르내림, 점프 패드 빛, 바다 물결
    (ud.doors || []).forEach((d, i) => { const want = S.dw && S.dw[i] ? 1 : 0, gap = want - d.cur; d.cur += Math.sign(gap) * Math.min(Math.abs(gap), dt * 2.5);
      const h = Math.max(0.5, d.cur * WALLH); d.panel.scale.y = h; d.panel.position.y = WALLH - h / 2; d.edge.position.y = WALLH - h + 3; d.edge.visible = d.cur > 0.02;
      d.lamp.userData.off = d.lamp.userData.off || d.lamp.material; d.lamp.material = Math.abs(gap) > 0.01 && Math.floor(now / 140) % 2 ? doorLampOn : d.lamp.userData.off; });
    for (const p of ud.pads || []) p.material.opacity = 0.65 + Math.sin(now / 180) * 0.35;
    if (ud.water) { ud.water.offset.x = now / 90000; ud.water.offset.y = Math.sin(now / 4000) * 0.02; }
    for (const [o, b] of ud.sway || []) o.rotation.z = Math.sin(now / 1300 + b) * 0.06;
    for (const [o, k] of ud.spin || []) o.rotation.z = now / 1000 * k; liveMove(now); if (ud.tower) { hangTick(now); TOWER.frame(ud.tower, { now, dt, k: hang.k ?? 0, left: hang.left, at: hang.at, eye: { x: camera.position.x, y: camera.position.z }, gt: S?.gt }); } if (ud.market) MARKET.frame(ud.market, { now, dt, hand: S.pz ? { i: bigH.i, at: 0 } : bigH }); if (ud.isle) ISLE.frame(ud.isle, { now, dt, u: seaIn(), S, fired: ride.gun, lean: leanEffects }); if (ud.well) WELL.frame(ud.well, { now, dt, on: palmH.on, at: palmH.at, lm: S?.lm || [], fired: ride.gun, pz: S?.pz, lean: leanEffects }); if (ud.yard) YARD.frame(ud.yard, { now, ball: ballPos(now), gd: S?.gd || [], lean: leanEffects, cam: camera, rd: S?.rd, hide: !!world, up: gvUp(now), wait: gvC.at && !gvC.on && playing() ? Math.max(0, 1 - (gvC.at - now) / GVW) : 0 }); if (ud.park) PARK.frame(ud.park, { now, dt, S, rect: ride.box, ms: rideMs(now), eye: me, fired: ride.gun }); }
  for (const [x, y] of S.tp || []) { const m = reMesh(zoneGeo, padMat); m.scale.setScalar(30 + Math.sin(now / 250) * 3); m.position.set(x, 1.5, y); dyn.add(m); const c = addM(colGeo, scanTex, '#b04dff', 0.35); c.material.map.offset.y = -now / 1500; c.scale.set(26, 70, 26); c.position.set(x, M.floor(x, y, 0), y); dyn.add(c); } // 순간이동 통로: 바닥 원 + 보랏빛 기둥
  for (const [x, y] of S.orb || []) { const m = reMesh(smokeGeo, orbMat); m.scale.setScalar(7 + Math.sin(now / 200)); m.position.set(x, M.floor(x, y, 0) + 18 + Math.sin(now / 400) * 3, y); dyn.add(m); if (leanEffects) continue; const h = addM(flatGeo, glowTex, '#c77dff', 0.8); h.scale.setScalar(16); h.position.copy(m.position); h.quaternion.copy(camera.quaternion); h.rotateX(Math.PI / 2); dyn.add(h); } // 필살기 구슬
  if (S.dd) device(S.dd[0], S.dd[1], devMat[1], S.dd[2]); // 바닥에 떨어진 장치
  if (saga) { saga.frame(now, SAGA3D); if (saga.busy) warmModels(); }
  const bar = (a, b, mat, h) => { const m = reMesh(unitBox, mat); m.scale.set(Math.hypot(b.x - a.x, b.y - a.y), 0.8, 0.8); m.position.set((a.x + b.x) / 2, h, (a.y + b.y) / 2); m.rotation.y = -Math.atan2(b.y - a.y, b.x - a.x); dyn.add(m); }; // 두 점을 잇는 줄
  for (const [, k, x, y, team, x2, y2, own, z, hp, ms, a] of S.ob || []) { if (k === 'throne') { throneDraw(x, y, z, team, a, hp, ms, now); continue; } // 설치물: 감지기, 원격 폭탄, 지뢰, 경보선
    const mine = !my || my.t == null || team === my.t, f = M.floor(x, y, z);
    if (k === 'mine' && !mine && dist(me, { x, y }) > 120) continue; // 적의 지뢰는 가까이 가야 보인다
    if (k === 'wire') { bar({ x, y }, { x: x2, y: y2 }, wireMat[mine ? 0 : 1], M.floor((x + x2) / 2, (y + y2) / 2, z) + 9); prop('spool', x, f, y); prop('spool', x2, M.floor(x2, y2, z), y2); continue; } // 양 끝에 붉은 실패
    const kind = k === 'sensor' && S.roster.find(o => o.id === own)?.c === 'scout' ? 'stake' : k, hh = { sensor: 20, stake: 25, bomb: 7, mine: 4 }[kind]; prop(kind, x, f, y, (x + y) % 6);
    if (Math.floor(now / 300) % 2) { const l = reMesh(smokeGeo, mine ? orbMat : devMat[1]); l.scale.setScalar(1.6); l.position.set(x, f + hh + 2, y); dyn.add(l); }
  }
  if (S.qk) for (const id of S.qk.sh) { const q = others.get(id); if (q && q.vis && !q.covered) for (const h of [2, 20, 38]) { const m = reMesh(ringGeo, linkMat); m.scale.setScalar(13); m.position.set(q.x, q.z + h, q.y); dyn.add(m); } } // 막 태어나 맞지 않는 사람: 고리 세 겹
  for (const q of others.values()) { if (!q.vis || q.covered) continue; // 다른 사람에게 걸린 상태: 방패, 불붙음, 얼어붙음
    if (q.fl & FL.shd) { const m = reMesh(guardGeo, shieldMaterial), x = q.x + Math.cos(q.a) * 15, y = q.y + Math.sin(q.a) * 15; m.position.set(x, q.z + 21, y); m.rotation.y = -q.a; dyn.add(m); prop('guard', x, q.z + 21, y, q.a); }
    if (q.fl & FL.root && !(q.fl & FL.tst) && !q.fell && !wrapOn(q.id) && !inShock(q)) for (let i = 0; i < 7; i++) { const a = i * .9, d = 9 + (i % 3) * 3, m = vol('ice', q.x + Math.cos(a) * d, q.y + Math.sin(a) * d, q.z - fl0(q.x, q.y) - 1, 4.5 + i % 2 * 1.6, 22 + (i * 7) % 18, '#4aa6e8', '#f0fbff', 1, 0); m.rotation.set(Math.sin(a) * .3, 0, -Math.cos(a) * .3); } // 얼어붙은 사람: 발밑에서 얼음 결정이 감싼다
  }
  for (let i = links.length - 1; i >= 0; i--) { // 수호 고리(노랑)와 치유 광선(초록)
    const L = links[i]; if (L.until < now) { links.splice(i, 1); continue; }
    const P = id => id === myId ? (alive ? me : null) : others.get(id), a = P(L.a), b = P(L.b);
    if (a && b) { const h = ((a.z || 0) + (b.z || 0)) / 2 + 16; bar(a, b, L.k ? wireMat[0] : linkMat, h); const g = addM(unitBox, null, L.k ? '#6de38b' : '#ffe08a', 0.25 + 0.1 * Math.sin(now / 90)); g.scale.set(Math.hypot(b.x - a.x, b.y - a.y), 4, 4); g.position.set((a.x + b.x) / 2, h, (a.y + b.y) / 2); g.rotation.y = -Math.atan2(b.y - a.y, b.x - a.x); dyn.add(g); }
  }
  for (let i = ghosts.length - 1; i >= 0; i--) { const gh = ghosts[i], age = (now - gh.t) / 1000; if (age > 0.7) { ghosts.splice(i, 1); continue; } if (age < 0) continue; // 블링크의 잔상: 빛나는 사람 모양이 흩어진다
    const op = 0.55 * (1 - age / 0.7), f = M.floor(gh.x, gh.y, gh.z), b = reMesh(cap(4.5, 18), pooled('ghost', () => ghostMat.clone())); b.material.opacity = op; b.position.set(gh.x, f + 15 + age * 6, gh.y); dyn.add(b);
    const hd = reMesh(smokeGeo, b.material); hd.scale.setScalar(3.4); hd.position.set(gh.x, f + 35 + age * 6, gh.y); dyn.add(hd); if (Math.random() < 0.5) emit('clock', 1, { x: gh.x, y: gh.y, h: 4, hr: 36, r: 6, up: [10, 40], life: [.3, .5], s: [5, 2], c: HUE.blink }); }
  if (alive && my && wield() === 'blink' && me.hist && me.hist.length) { const p = me.hist[0], f = M.floor(p.x, p.y, p.z); const m = reMesh(ringGeo, ghostMat); m.scale.setScalar(12 + Math.sin(now / 180) * 2); m.position.set(p.x, f + 1.2, p.y); dyn.add(m); const c = addM(colGeo, scanTex, '#7df9ff', 0.3); c.material.map.offset.y = now / 1200; c.scale.set(8, 40, 8); c.position.set(p.x, f, p.y); dyn.add(c); } // 되감기로 돌아갈 자리 (나에게만)
  if (me.drone && alive) drawDrone(me.drone.x, me.drone.y, M.floor(me.drone.x, me.drone.y, me.drone.z) + 34, me.drone.a, now);
  for (const [id, d] of drones) { const k = (now - d.t) / 500; if (k > 1.4) { drones.delete(id); continue; } const x = d.px + (d.x - d.px) * Math.min(1, k), y = d.py + (d.y - d.py) * Math.min(1, k); drawDrone(x, y, M.floor(x, y, d.z) + 34, Math.atan2(d.y - d.py, d.x - d.px), now); }
  for (const q of others.values()) { if (!q.vis || q.covered) continue; // 그래비의 무게 추에 맞은 사람(발목에 보랏빛 추), 시간이 멈춘 사람(시계 고리)
    if (q.fl & FL.hvy) { const m = reMesh(spikeGeo, weightMat); m.scale.set(5, 5, 5); m.position.set(q.x, q.z + 8, q.y); m.rotation.x = Math.PI; dyn.add(m); const r = addM(flatGeo, runeTex, '#8f6bff', 0.7); r.scale.setScalar(16); r.rotation.y = now / 400; r.position.set(q.x, q.z + 1, q.y); dyn.add(r); }
    if (q.flipEnd > now) { const r = addM(flatGeo, runeTex, '#ffacdd', .9); r.scale.setScalar(15); r.rotation.y = -now / 300; r.position.set(q.x, q.z + 1, q.y); dyn.add(r); // 꼭두각시: 머리 위에서 내려온 실 네 가닥
      for (let i = 0; i < 4; i++) { const b = q.a + .8 + i * Math.PI / 2, c = addM(colGeo, scanTex, '#ffc4e6', 1); c.scale.set(.5, 62, .5); c.position.set(q.x + Math.cos(b) * 8, q.z + 24, q.y + Math.sin(b) * 8); dyn.add(c); } }
    if (q.fl & FL.tst) { for (const hh of [8, 20, 32]) { const r = addM(flatGeo, runeTex, '#7df9ff', 0.9); r.scale.setScalar(12); r.position.set(q.x, q.z + hh, q.y); r.rotation.y = now / (hh * 40); dyn.add(r); } const c = addM(colGeo, scanTex, '#7df9ff', 0.35); c.scale.set(11, 42, 11); c.position.set(q.x, q.z, q.y); dyn.add(c); } // 멈춘 사람: 시계 문양 고리 셋과 푸른 빛 기둥
  }
  if (me.anchor && alive) { const m = reMesh(ringGeo, padMat); m.scale.setScalar(13 + Math.sin(now / 200) * 2); m.position.set(me.anchor.x, M.floor(me.anchor.x, me.anchor.y, me.anchor.z) + 1.2, me.anchor.y); dyn.add(m); } // 스파크의 귀환 표식 (나에게만 보임)
  if (me.trackT > 0) for (const q of others.values()) for (const [x, y, , z] of q.trail || []) if (Math.hypot(x - me.x, y - me.y) < 1200) { const m = reMesh(zoneGeo, trailMat); m.scale.setScalar(4); m.position.set(x, M.floor(x, y, z) + 0.7, y); dyn.add(m); } // 발자국
  const shots = [];
  for (let i = fx.length - 1; i >= 0; i--) {
    const { v, t } = fx[i], age = (now - t) / 1000; M.ref = fx[i].z;
    const len = Math.hypot(v[3] - v[1], v[4] - v[2]), fly = len / 3000; // 총알은 초속 3000으로 날아가는 것처럼 보인다 (판정은 즉시)
    const h1 = v[0] === 'shot' && v[5] != null ? v[5] : M.floor(v[1], v[2], fx[i].z0 ?? fx[i].z) + 24, h2 = v[0] === 'shot' && v[6] != null ? v[6] : Math.max(M.floor(v[3], v[4]), M.floor(v[3] - (v[3] - v[1]) / (len || 1) * 20, v[4] - (v[4] - v[2]) / (len || 1) * 20)) + 22; // 쏜 사람과 맞은 자리의 높이
    const life = v[0] === 'shot' ? fly + 0.25 : v[0] === 'toss' ? 0.3 : v[0] === 'fuse' ? 1 : v[0] === 'mark' ? 4 : v[0] === 'warn' ? v[4] || 3 : v[0] === 'bolt' ? 0.35 : v[0] === 'boom' ? 0.9 : v[0] === 'crush' ? 1.5 : v[0] === 'stop' ? 2 : v[0] === 'flip' ? 1.1 : v[0] === 'scan' ? 1.2 : v[0] === 'kfx' ? KFX_LIFE[SKINS[v[3] - 1].t] : 0.6;
    if (!fx[i].go) { fx[i].go = 1; if (FXHUE[v[0]]) { fxStart(v, fx[i].c); if (v[0] === 'boom') scorch(v[1], v[2], v[3] * .8, boomKind(v[3], fx[i].c) === 'sky' ? ['#4fa8ff', '#e6f6ff'] : v[3] === 170 ? ['#7a1fff', '#e0c8ff'] : ['#ff5a14', '#ffd27a']); } } // 처음 나타날 때 입자를 뿜는다
    if (age > life) { fx.splice(i, 1); continue; }
    if (v[0] === 'shot' && !fx[i].tape) { fx[i].tape = 1; LAST.shot(t, fx[i].own ? myId : fx[i].by, v.slice(1), fx[i].k); }
    if (v[0] === 'shot') shots.push([fx[i], age, h1, h2]); // 총을 이 장면의 자리에 놓은 뒤에 그린다
    else if (v[0] === 'kfx') skinKill(v[1], v[2], v[3], age, life, fx[i]);
    else if (v[0] === 'mark') { // 위치 핑: 벽 너머로도 보이는 노란 표시 (멀수록 크게 그려 같은 크기로 보인다)
      const k = Math.max(1, Math.hypot(v[1] - me.x, v[2] - me.y) / 300), f = M.floor(v[1], v[2]);
      const m = reMesh(unitBox, markMat); m.scale.setScalar(9 * k); m.rotation.set(Math.PI / 4, now / 400, Math.PI / 4); m.position.set(v[1], f + 34 * k + Math.sin(now / 200) * 2, v[2]); m.renderOrder = 9; dyn.add(m);
      const b = reMesh(unitBox, markMat); b.scale.set(1.5 * k, 22 * k, 1.5 * k); b.position.set(v[1], f + 11 * k, v[2]); b.renderOrder = 9; dyn.add(b);
    } else if (v[0] === 'fuse') { // 곧 터질 섬광탄: 바닥에서 점점 빨리 깜박인다
      if (Math.floor(age * (4 + age * 10)) % 2 === 0) { const m = reMesh(smokeGeo, tracerMat); m.scale.setScalar(5); m.position.set(v[1], M.floor(v[1], v[2]) + 6, v[2]); dyn.add(m); emit('star', 1, { x: v[1], y: v[2], h: 7, life: [.06, .08], s: [26 + age * 26, 20], c: HUE[fx[i].c] || ['#fffbe0'] }); }
      emit('spark', age * 1.4, { x: v[1], y: v[2], h: 7, r: 34, edge: 1, v: -120, up: [-4, 20], life: [.2, .26], s: [1.8, 1], c: HUE[fx[i].c] || ['#fff2c0'], st: 1 }); // 터지기 전에 빛이 모여든다
    } else if (v[0] === 'toss') { // 던진 스킬이 포물선으로 날아간다
      const k = age / life, m = reMesh(smokeGeo, tossMat), bz = (a, c, b) => c == null ? a + (b - a) * k : (1 - k) * (1 - k) * a + 2 * k * (1 - k) * c + k * k * b; // 가운데 점이 있으면 휘어서 난다
      m.scale.setScalar(2.6); m.position.set(bz(v[1], v[5], v[3]), h1 + (h2 - h1) * k + Math.sin(Math.PI * k) * 45, bz(v[2], v[6], v[4])); dyn.add(m);
const at = { x: m.position.x, y: m.position.z, h: m.position.y - fl0(m.position.x, m.position.z) }, hue = HUE[fx[i].c] || ['#9ad0ff', '#e8f6ff'], dv = [(v[3] - v[1]) / life * .4, (v[4] - v[2]) / life * .4]; m.material = gmat(hue[1]);
      emit('spark', 3, { ...at, r: 2, vx: dv[0], vy: dv[1], up: [-20, 20], life: [.18, .36], s: [2.6, 1], c: hue, st: 1 }); emit(hue[3] || 'glow', .5, { ...at, r: 3, life: [.25, .45], s: [5, 2], c: hue, w: .3, er: 0, spin: 5 }); emit('glow', 1, { ...at, life: [.04, .05], s: [17, 13], c: hue }); // 캐릭터 빛깔 구슬과 꼬리
    } else if (v[0] === 'flip') handDraw(v, age, life);
    else if (v[0] === 'bolt') boltDraw(v, age);
    else if (FXHUE[v[0]] || v[0] === 'kit') fxDraw(v, fx[i].c, age, life);
  }
  M.ref = me.z;

  let inEye = true; const hold = seeing() && !far && !others.has(watch) && now - camAt < 1600;
  if (alive) {
    camera.position.set(me.x, eye(), me.y); camera.userData.foot = me.z;
    camera.lookAt(me.x + Math.cos(yaw) * Math.cos(pitch), eye() + Math.sin(pitch), me.y + Math.sin(yaw) * Math.cos(pitch));
    if (myMon() === 4) prCam();
    { const k = 1 - (now - slip.t) / 130; if (k > 0) { camera.position.x += slip.x * k; camera.position.z += slip.y * k; } } // 단: 베고 지나가는 길을 눈이 훑는다
    if (me.fly && M.hang && !calmEye) { const u = Math.min(1, me.fly.u); camera.rotateZ(Math.PI * 2 * u * u * (3 - 2 * u)); } // 거꾸로 샘: 하늘을 건너는 동안 몸이 한 바퀴 뒤집힌다
    if (hurt > 0.05) camera.rotateZ((Math.random() - 0.5) * 0.06 * hurt); // 맞으면 화면이 잠깐 흔들린다
    if (shake > 0.02 && !stationary()) { camera.rotateX((Math.random() - 0.5) * 0.05 * shake); camera.rotateY((Math.random() - 0.5) * 0.05 * shake); } // 가까운 폭발에 화면이 흔들린다
  } else if (watch && seeing() && others.has(watch)) { camAt = now; inEye = watchCam(watch, others.get(watch), view, dt, sightWalls);
  } else if (hold) { // 방금 쓰러진 자리를 잠깐 더 비춘다
  } else if (others.has(watch)) {
    const q = others.get(watch), qe = EYE - 10 * (q.eyeCrouch ?? +!!q.cz) + gtTall(q) + q.z;
    camera.position.set(q.x, qe, q.y); camera.lookAt(q.x + Math.cos(q.va), qe + Math.tan(q.pi), q.y + Math.sin(q.va));
  } else if (roam) { const [x, y, z, a, p] = freeC; camera.position.set(x, z, y); camera.lookAt(x + Math.cos(a) * Math.cos(p), z + Math.sin(p), y + Math.sin(a) * Math.cos(p)); Object.assign(me, { x, y, z: Math.max(0, z - EYE), vz: 0 }); yaw = a; // 소리도 그 자리에서
  } else { camera.position.set(W / 2, Math.max(H, W / camera.aspect) / 1.45, H / 2 + 1); camera.lookAt(W / 2, 0, H / 2); }
  const hourT = finNow?.sky ? (now - finNow.t) / 1000 : 0, hourFx = hourT && zeroSky(finNow.k); if (hourFx?.shoot && !alive && !others.has(watch)) { camera.position.copy(finNow.eye.position); camera.quaternion.copy(finNow.eye.quaternion); }
  const last = lastTick(now), cine = hourT ? hourFx.shoot ? hourFx.shoot(finNow, hourT, camera) : hourT > HOUR_IN && hourT < HOUR_OUT : !!finNow && (now - finNow.t > FIN_CUT && apexT(now) < (finNow.apex === 'requiem' ? 5.2 : 5.5) || !finNow.apex && !alive && !others.has(watch)) || last; if (cine) alive = false; // 어디에 있든 모두 같은 장면으로 본다. 볼 눈이 없는 사람은 처음부터
  finFrame(now, !cine); const fp = alive || others.has(watch) || hold || roam || !!finNow || last;
  scene.fog.far = fp ? 3200 : 1e6; scene.fog.near = fp ? 900 : 1e6 - 1; liveSky(now, dt, fp && !cine); seasonMove(now);
  for (const o of mapGroup.children) if (o.name === 'site') o.visible = !S?.qk && !cine && !finNow?.apex && !finNow?.sky; // 거점 글자가 마무리를 가리지 않게
  if (mapGroup.userData.roofs) mapGroup.userData.roofs.visible = fp && !(roam && freeC[2] > WALLH); // 위에서 내려다볼 때는 집 지붕을 걷어 안이 보이게 한다
  if (!alive && inEye && others.has(watch) && models.has(watch)) models.get(watch).visible = false;
  if (seeing() && !cine && others.has(watch)) { // 관전: 카메라와 비추는 선수 사이에 선 같은 편은 화면을 가리니 그리지 않는다
    const w = others.get(watch), c = camera.position, d = Math.hypot(w.x - c.x, w.y - c.z), ux = d > 1 ? (w.x - c.x) / d : Math.cos(camEye.a), uy = d > 1 ? (w.y - c.z) / d : Math.sin(camEye.a);
    for (const [id, q] of others) { if (id === watch || q.t !== w.t || !models.has(id) || Math.abs(q.z - w.z) > 40) continue; const dx = q.x - c.x, dy = q.y - c.z, on = dx * ux + dy * uy; if (on > -30 && on < Math.max(d - 12, 20) && Math.abs(dx * uy - dy * ux) < 30) models.get(id).visible = false; }
  }
  const seen = !alive && !cine && inEye && others.get(watch) || null; if (eyeId !== (seen && watch)) { eyeId = seen && watch; kick = 0; insT = 0; } // 관전: 이 사람의 손과 총을 그린다
  const hand = seen ? { w: seen.w, knife: seen.knife, ads: !!(seen.hs & 1), sk: seen.knife ? seen.kk : seen.sk, t: seen.t, c: seen.c, k: seen.k, rq: seen.rq, id: watch, mov: seen.spd > 20, gnd: true, rl: seen.rlT && now >= seen.rlT && now - seen.rlT < seen.rlMs ? 1 - (now - seen.rlT) / seen.rlMs : 0 }
    : { w: me.w, knife: me.knife, ads: alive && aiming(), sk: my && (me.knife ? bag.eq.knife : my.sk), t: my?.t, c: my?.c, k: my?.k, rq: my?.rq, id: myId, mov: me.mov, gnd: me.gnd, rl: Math.max(0, me.rl) / WEAPONS[me.w].rl };
  if (hand.c === 'hanul' && sisOf(hand.id)) hand.c = 'hanulb';
  const zoom = seen ? hand.ads && hasScope(hand.w) : scoped(), ads = hand.ads, rush = alive && (me.dashT > 0 || me.launchT > 0) ? 8 : 0, fov = last ? 52 : cine && finNow?.lens || (ads ? AIMFOV[hand.w] : 75 + rush); // 돌진할 때 시야가 살짝 넓어져 빨라 보인다
  const near = finNow?.f?.q && cine ? 55 * finNow.s : insT && kitOf(+vmKey.slice(-2)) || +vmKey.slice(-2) > 66 ? .7 : 2; /* 초월을 둘러볼 때 손과 까마귀가 눈앞에서 잘리지 않게 */ // 마무리를 찍는 카메라 코앞에 걸리는 등이나 난간은 건너뛴다
  if (camera.fov !== fov || camera.near !== near) { camera.fov = fov; camera.near = near; camera.updateProjectionMatrix(); }
  const gkey = hand.knife ? 'knife' : hand.w, gk = SKINS[hand.sk - 1] ? hand.sk : 0; if (hand.c && gkey + hand.t + hand.c + gk !== vmKey) { viewGun(gkey, hand.t, gk, hand.c); if (seen && eyeGun !== eyeId) drawT = -1e9; } eyeGun = eyeId; // 다른 사람으로 막 바꿨을 때는 꺼내는 동작을 건너뛴다
  gtHands(now, me.mov && me.gnd); if (!alive) gtVm.visible = false; vm.visible = !!(alive || seen) && !(seen ? seen.mon : myMon()) && !zoom && !(finNow?.apex && apexT(now) > 1 && apexT(now) < (finNow.apex === 'sync' && finNow.by === myId ? 5.44 : 5.86)); danHand.visible &&= vm.visible || zoom; vm.visible &&= !danHand.visible && !bowHand.visible; bowHand.visible &&= !zoom; /* 초월의 마무리가 도는 동안 총을 내린다 */ const ez = k => 1 - Math.pow(1 - k, dt * 60); /* 60프레임에서 한 장면에 k만큼 다가가는 빠르기. 느린 기기에서도 걸리는 시간이 같다 */ kick *= Math.max(shotAt, slashAt) >= now ? .8 : 1 - ez(.2); // 쏜 장면에서는 총구 불꽃이 보이게 조금만 줄인다
  const bob = hand.mov && hand.gnd ? Math.sin(now / 110) * 0.08 : 0; // 걸을 때 총이 살짝 흔들린다
  vm.position.x += ((ads ? 0 : 1.56) - vm.position.x) * ez(.3); if (me.gnd && !wasGnd) landT = now; wasGnd = me.gnd;
  const land = Math.max(0, 1 - (now - landT) / 180), tier = gk ? SKINS[gk - 1].t : 0, busy = ads || kick > .3; // 조준하거나 쏘면 꺼내기와 살펴보기를 바로 멈춘다
  if (busy || hand.rl > 0) insT = 0; if (showing && !insT) { showing.stop(); showing = null; } if (busy) drawT = -1e9; if (insT && now - insT > insOf(tier) * 1000) insT = 0;
  sway += (Math.max(-0.12, Math.min(0.12, (yaw - vmYaw) * 2.5)) - sway) * ez(.2); vmYaw = yaw; // 몸을 돌리면 총이 조금 늦게 따라온다
  vm.position.y += ((ads ? (GUNX[gkey][1]?-.87:-.53) - (!hand.knife && kitOf(gk)?.aim || 0) * (GUNX[gkey][1] ? 1 : .6) : hourT && hourT < HOUR_OUT ? -10 : -1.53) + bob - land * 0.25 - vm.position.y) * ez(.3);
  const zev = zeroOf(hand.id, hand.knife ? 0 : gk, hand.rq, now, ads); if (zev && zeros.get(hand.id).up && !ads) { zeros.get(hand.id).up = 0; insT = 0; zeroUp(zev, 1, 0); } // 둘러보는 중에 단계가 오르면 진화가 먼저다
  if (vm.visible && vm.children[0]) {
    const mo = gunMotion(gkey, tier, { ev: zev, zh: zev && zeroHour(hand.id), k: gk, eq: Math.min(1, (now - drawT) / 1000 / EQ[tier]), ins: insT ? (now - insT) / 1000 / insOf(tier) : 0, rl: hand.rl > 0 && !hand.knife ? 1 - hand.rl : 0, since: (now - shotAt) / 1000, shots: shotN, kick, ads: ads ? 1 : 0, pow: hand.k || 0, sk: SKINS[gk - 1]?.deco, kill: (now - killT) / 1000, ammo: seen || hand.knife ? undefined : me.ammo / WEAPONS[me.w].mag });
    if (finNow?.apex === 'sync' && finNow.by === myId && kitOf(gk)?.own) { const T = apexT(now), e = Math.min(1, Math.max(0, (T - 5.5) / .3)), g = e * e * (3 - 2 * e) * Math.min(1, Math.max(0, (6 - T) / .2)); mo.st.glow = 1.2 * g; mo.st.whirl = (mo.st.whirl || 0) + e * 2; } // 별빛이 돌아와 검 속 은하가 한 번 세게 빛난다
    held1P = mo; { const e = ez(.45); gunPose = gunPose.map((v, i) => v + (mo.pose[i] - v) * e); } moveGun(vm.children[0], gk, now / 1000, gkey, mo);
  } else skinTime.value = now / 1000;
  const gp = gunPose, kit = kitOf(gk), tilt = kit?.hold?.[hand.knife ? 2 : +!GUNX[gkey][1]] || hand.knife && KNIFE_UP; holdK += ((ads || !tilt || insT && !kit?.own ? 0 : 1) - holdK) * ez(.3); vm.children[0]?.position.set(gp[0], gp[1], gp[2]);
  vm.position.z = -4.3 + kick * 0.4; vm.rotation.set(kick * 0.05 + gp[3], (ads ? 0 : HIP + sway) + gp[4], (hand.knife ? -kick * 0.3 : 0) + gp[5]);
  if (tilt) { const h = tilt.map(v => v * holdK), o = vm.children[0]; if (o) { o.position.x += h[0]; o.position.y += h[1]; o.position.z += h[2]; if (hand.knife) o.rotation.set(h[3], h[4], h[5]); } } // 초월과 시즌 총은 자리만 조금 옮겨 든다. 기울기는 칼만 받는다: 총구는 언제나 앞을 본다. 조준하면 제자리
  if (vm.children[0] && hand.knife) { const s = (now - slashAt) / 1000; if (s < SLASH) { vm.position.z = -4.3; vm.rotation.x -= kick * .05; vm.rotation.z += kick * .3; } vm.updateMatrix(); if (!insT) kit?.swing ? kit.swing(vm.children[0], s, slashN, slashAt === slashHit, vm.matrix, tilt) : knifeSwing(vm.children[0], s, slashN, tilt); } // 싱크 검은 제 동작으로 벤다. 간격과 판정은 다른 칼과 같다
  if (vm.visible && vm.children[0]) poseHands(vm.children[0], gkey, held1P);
  if (vm.children[0]) showFrame(vm.children[0], gk, gkey, insT && vm.visible ? (now - insT) / 1000 : 0, camera);
  flashM.visible = kick > 0.55 && !hand.knife && !seen?.mon; if (gk) { flashM.scale.setScalar(kick * (.3 + tier * .05)); flashM.rotation.z = shotN * 2.4; } else flashM.scale.setScalar(classic() ? .14 + kick*.12 : .4 + kick*.5); if (TWIN[gkey]) flashM.scale.multiplyScalar(gk ? 1.6 : 2.6); // 새 총은 총구 장치가 굵어 불꽃이 그 뒤에 가린다
  // 쏘는 순간의 총구 불꽃
  const grip = vm.children[0] && !hand.knife && (alive || seen) ? gkey : null; if (grip) flashM.position.copy(vm.worldToLocal(heldMuzzle(grip))); // 불꽃은 반동으로 움직인 총구를 따라간다
  for (const [f, age, h1, h2] of shots) drawShot(f, age, h1, h2, now, grip); M.ref = me.z;
  if (last) lastFrame(now);
  camera.userData.sky.position.copy(camera.position);
  mapGroup.userData.sortWalls?.(camera.position); VX.flush();
  worldStep(now); if (apexT(now)) APEX.lean = leanEffects, APEX.draw(finNow, apexT(now), scene, camera); else if (finNow?.sky) hourDraw(finNow, Math.max(.001, hourT)); else if (last) lastDraw(); else { gateRender(); renderer.render(scene, camera); }
  worldPost(now); warpK += ((alive && S.kit?.warp ? 1 : 0) - warpK) * (1 - Math.exp(-dt * 7)); if (warpK > .02) drawWarp(warpK, now / 1000);
  rallyShow(now); featShow(now); if (featNow) FEAT.draw(featNow.kind, featNow.n, (now - featNow.t) / 1000, renderer.domElement.width, renderer.domElement.height);

  // ---- HUD (2D 캔버스를 위에 겹침) ----
  const CW = hud.width, CH = hud.height;
  ctx.clearRect(0, 0, CW, CH);
  if (rainOn(0) || rainOn(1)) { ctx.fillStyle = 'rgba(38,72,98,.2)'; ctx.fillRect(0, 0, CW, CH); } // 폭우: 날이 흐려진다
  if (alive && isSlowed()) { // 빙결(둔화): 화면 가장자리가 얼어붙는다
    const g = ctx.createRadialGradient(CW / 2, CH / 2, CH * 0.25, CW / 2, CH / 2, CW * 0.6); g.addColorStop(0, 'rgba(120,200,255,0)'); g.addColorStop(1, 'rgba(120,200,255,.8)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, CW, CH);
    text(me.slowT > 0 ? `빙결! 이동 속도 절반 · ${me.slowT.toFixed(1)}초` : '둔화 지대 안: 이동 속도 절반', CW / 2, CH * 0.3, 24, '#bfe6ff');
  }
  if (alive && S.kit?.ink) { // 잉크의 먹구름과 잉크폭풍: 먹물 얼룩이 화면 가운데를 가린다
    ctx.fillStyle = '#200923'; ctx.beginPath(); const X = CW / 2, Y = CH / 2, blob = (x, y, r) => { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, Math.PI * 2); };
    blob(X, Y, CH * .23); for (let n = 0; n < 13; n++) { const a = n * .4833 + Math.sin(now * .0006 + n) * .05, d = CH * (.22 + .05 * Math.sin(n * 7)), r = CH * (.075 + .035 * Math.sin(n * 5 + 1)); blob(X + Math.cos(a) * d * 1.15, Y + Math.sin(a) * d, r); if (n % 3 === 0) blob(X + Math.cos(a) * d * 1.75, Y + Math.sin(a) * d * 1.4, r * .4); }
    for (const [x, l, r] of [[-.15, .37, .011], [-.03, .43, .015], [.12, .34, .009]]) { ctx.rect(X + (x - r) * CH, Y, r * 2 * CH, l * CH); blob(X + x * CH, Y + l * CH, r * 1.35 * CH); } ctx.fill(); // 흘러내리는 줄기
  }
  if(alive && S.kit?.prism){
    ctx.save();
    for(let n=0;n<12;n++){
      const angle=n*Math.PI/6+now*.0004, rad=.43+.07*Math.sin(n*7+now*.003);
      ctx.save();ctx.translate(CW*(.5+Math.cos(angle)*rad),CH*(.5+Math.sin(angle)*rad));ctx.rotate(angle*2+Math.sin(n*5+now*.001)*.5); // 진주빛 유리 조각. 가리는 넓이는 예전 원과 같다
      const kite=(p,q,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(p*CH,0);ctx.lineTo(0,q*CH);ctx.lineTo(-p*CH,0);ctx.closePath();ctx.fill();},hue=[['#c7b2f5d8','#9a86dcd8'],['#a5e2efd8','#6fb4d6d8'],['#f6c3e6d8','#cf8fc6d8']][n%3];
      kite(.24,.17,hue[0]);kite(.24,-.17,hue[1]);ctx.strokeStyle='#ffffffcc';ctx.lineWidth=CH*.003;ctx.beginPath();ctx.moveTo(-.24*CH,0);ctx.lineTo(.24*CH,0);ctx.moveTo(.24*CH,0);ctx.lineTo(0,.17*CH);ctx.lineTo(-.24*CH,0);ctx.lineTo(0,-.17*CH);ctx.closePath();ctx.stroke();ctx.restore();
    }
    ctx.restore();
  }
  if (alive && S.kit?.warp) { ctx.fillStyle = 'rgba(5,23,32,.72)'; ctx.fillRect(CW / 2 - 250, CH * .3 - 30, 500, 44); text('화면이 일그러집니다! 렌즈에서 눈을 떼세요', CW / 2, CH * .3, 24, '#fff'); }
  if (alive && S.kit?.coil) { const x = CW / 2 + Math.tan(BENT) * CH / 2 / Math.tan(camera.fov * Math.PI / 360), y = CH / 2; ctx.strokeStyle = '#7ab8ff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 9, 0, TAU); ctx.moveTo(CW / 2 + 14, y); ctx.quadraticCurveTo((CW / 2 + x) / 2, y - 14, x - 12, y); ctx.stroke(); // 총알이 진짜로 가는 자리
    ctx.fillStyle = 'rgba(12,18,28,.78)'; ctx.fillRect(CW / 2 - 230, CH * .3 - 30, 460, 44); text('총열이 휘었습니다! 왼쪽으로 겨눠 맞추세요', CW / 2, CH * .3, 24, '#e6f1ff'); }
  if (healed > 0.02) { ctx.fillStyle = `rgba(80,230,120,${healed * 0.3})`; ctx.fillRect(0, 0, CW, CH); healed *= Math.pow(.93, dt * 60); }
  if (alive && playing()) { // 내가 걸린 효과를 글자와 화면 가장자리 색으로 알려 준다
    const edge = (rgb, msg, row) => { const g = ctx.createRadialGradient(CW / 2, CH / 2, CH * 0.3, CW / 2, CH / 2, CW * 0.6); g.addColorStop(0, `rgba(${rgb},0)`); g.addColorStop(1, `rgba(${rgb},.45)`); ctx.fillStyle = g; ctx.fillRect(0, 0, CW, CH); text(msg, CW / 2, CH * (0.3 + row * 0.05), 24, `rgb(${rgb})`); };
    if (inZone('burn')) edge('255,140,60', '불 위에 있습니다! 밖으로 나가세요', 1);
    if (inZone('heal')) edge('110,230,140', '치유 장판 위: 체력 회복 중', 2);
    if (S.rv.some(([x, y, r, team]) => team !== S.my.t && dist(me, { x, y }) < r)) text('적에게 위치가 드러났습니다', CW / 2, CH * 0.45, 22, '#ffd166');
  }
  if (hurt > 0.02) { ctx.fillStyle = `rgba(255,0,0,${hurt * 0.35})`; ctx.fillRect(0, 0, CW, CH); hurt *= Math.pow(.9, dt * 60); }
  if (alive && playing()) { // 스킬을 쓴 순간 캐릭터 색 빛, 돌진할 때 속도선, 체력이 낮을 때 심장 박동
    const edgeGlow = (col, a, inner = 0.3) => { const g = ctx.createRadialGradient(CW / 2, CH / 2, CH * inner, CW / 2, CH / 2, CW * 0.62), c = new THREE.Color(col), rgbS = `${c.r * 255 | 0},${c.g * 255 | 0},${c.b * 255 | 0}`; g.addColorStop(0, `rgba(${rgbS},0)`); g.addColorStop(1, `rgba(${rgbS},${a})`); ctx.fillStyle = g; ctx.fillRect(0, 0, CW, CH); };
    const ck = (now - castT) / (now - ultT < 900 ? 900 : 380); if (ck < 1) { castPulse(ck); edgeGlow(castCol,(1-ck)*(castKey==='X' ? .45 : .22)); }
    if (now - ultT < 1200) text(CHARS[castId].ab.X[0] + '!', CW / 2, CH * 0.28 - (now - ultT) * 0.02, 46 + Math.max(0, 1 - (now - ultT) / 200) * 30, castCol);
    if (me.dashT > 0 || me.launchT > 0 || me.slideT > 0.3) { ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2; ctx.beginPath(); for (let i = 0; i < 28; i++) { const a = i * 2.39996 + now / 37, r0 = CH * (0.32 + Math.random() * 0.1); ctx.moveTo(CW / 2 + Math.cos(a) * r0, CH / 2 + Math.sin(a) * r0); ctx.lineTo(CW / 2 + Math.cos(a) * CW, CH / 2 + Math.sin(a) * CW); } ctx.stroke(); }
    if (my.hp <= 30) { const beat = Math.max(0, Math.sin(now / 140)) ** 6 * 0.25 + 0.2 + (30 - my.hp) / 100; edgeGlow('#ff1a1a', beat, 0.25); if (now - (lowHpT || 0) > 850) { lowHpT = now; play('heart', 0.8); } }
  }
  if ((alive || seen) && zoom) { // 조준경: 가운데 원만 보이고 바깥은 가린다
    const rad = Math.min(CW, CH) * 0.42;
    ctx.fillStyle = '#05070c'; ctx.beginPath(); ctx.rect(0, 0, CW, CH); ctx.arc(CW / 2, CH / 2, rad, 0, Math.PI * 2, true); ctx.fill();
    ctx.strokeStyle = '#05070c'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(CW / 2 - rad, CH / 2); ctx.lineTo(CW / 2 + rad, CH / 2); ctx.moveTo(CW / 2, CH / 2 - rad); ctx.lineTo(CW / 2, CH / 2 + rad); ctx.stroke();
  } else if (alive || seen) { // 조준점: 설정에서 고른 그림
    ctx.globalAlpha = featNow ? 0 : OPT.alpha; ctx.drawImage(xhair, (CW >> 1) - 40, (CH >> 1) - 40); ctx.globalAlpha = 1;
  }

  // 미니맵
  const lost = forgot(); if (!pickOn() || lost) pickMap = null; document.body.classList.toggle('picking', !!(pickMap || plan)); document.body.classList.toggle('planning', !!plan); // 쓰러지거나 라운드가 끝나면 닫힌다
  const big = (bigMap && !(me.darkT > 0) && !lost || !!(pickMap || plan)) && !seeing(), ms = view === 'top' || lost ? 0 : big ? bigMs() : seeing() ? Math.min(CW * .26 / W, CH * .27 / H) : Math.min(.125, CW*.2/W,CH*.21/H); // M: 화면 가운데 큰 지도
  if (pickMap || plan) { ctx.fillStyle = 'rgba(4,14,22,.72)'; ctx.fillRect(0, 0, CW, CH); } // 고르는 동안 지도가 잘 보이게 뒤를 어둡게
  ctx.save(); if (big) ctx.translate((CW - W * ms) / 2, (CH - H * ms) / 2); else ctx.translate(14, 14); ctx.scale(ms, ms);
  if (ms) miniMap(ctx, ms, now, alive, seeing() ? watch : null); if (seeing()) { if (!ctlOn()) ctlBox = [14, 14, ms]; if (ms && roam) freeMark(ctx); }
  ctx.restore();
  if (seeing() && view === 'top' && !cine) topMarks(CW, CH);
  drawBend(CW, CH); drawIeum(CW, CH);
  if (plan) drawPlanUI(CW, CH, ms);
  if (pickMap) { // 자리 고르기: 커서 둘레에 효과가 미치는 만큼 원. 쓸 수 없는 자리면 빨강
    const boom = pickMap.k === 'X', what = CHARS[pickMap.c].ab[pickMap.k][0]; ctx.save(); ctx.strokeStyle = pickPt().ok ? '#fff' : '#ff5a5a'; ctx.fillStyle = boom ? 'rgba(255,122,47,.28)' : 'rgba(200,208,220,.35)'; ctx.lineWidth = 2;
    for (const [dx, dy] of boom && pickMap.c !== 'ieum' ? SHELLS : [[0, 0]]) { ctx.beginPath(); ctx.arc(pickMap.x + dx * ms, pickMap.y + dy * ms, (boom ? 150 : 90) * ms, 0, 7); ctx.fill(); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(pickMap.x - 8, pickMap.y); ctx.lineTo(pickMap.x + 8, pickMap.y); ctx.moveTo(pickMap.x, pickMap.y - 8); ctx.lineTo(pickMap.x, pickMap.y + 8); ctx.stroke(); ctx.restore();
    text(TOUCH ? `${what}: 지도를 누르세요 · ${pickMap.key} 단추를 다시 누르면 닫기` : `${what}: 지도를 클릭하세요 · 우클릭이나 ${pickMap.key}로 닫기`, CW / 2, (CH - H * ms) / 2 - 12, 17, '#ffe7a8');
  }
  if (me.darkT > 0) { ctx.fillStyle = `rgba(0,0,0,${Math.min(1, me.darkT / .4)})`; ctx.fillRect(0, 0, CW, CH); text(`암전! ${me.darkT.toFixed(1)}초`, CW / 2, CH * 0.36, 24, '#c9b6ff'); } // 베일의 암전: 섬광과 같은 방식으로 완전히 깜깜하다
  if (me.blindT > 0) { ctx.fillStyle = `rgba(255,255,255,${Math.min(1, me.blindT / .4)})`; ctx.fillRect(0, 0, CW, CH); text(`섬광! ${me.blindT.toFixed(1)}초`, CW / 2, CH * 0.36, 24, '#555'); } // 섬광과 눈부심: 조준점과 미니맵까지 완전히 하얗고, 끝나기 0.4초 전부터 돌아온다

  if (inPr()) prCover(CW, CH);
  const role = my && my.t != null ? (my.t === S.atk ? '공격' : '수비') : '';
  const tm = Math.max(0, Math.ceil((S.left - (S.hold ? 0 : now - leftAt)) / 1000));
  if (!seeing() && !SAGA) { // 대회 관전은 큰 점수판(#tv)이, 스토리 모드는 할 일 칸이 대신한다
  ctx.save();
  ctx.translate(CW/2,12);
  const scoreScale=Math.min(1,CW/850);
  ctx.scale(scoreScale,scoreScale);
  ctx.fillStyle=hued('#051720eb');ctx.beginPath();ctx.moveTo(-222,0);ctx.lineTo(222,0);ctx.lineTo(194,46);ctx.lineTo(-194,46);ctx.closePath();ctx.fill();
  for(const team of [0,1]){
    const side=team?1:-1;
    ctx.fillStyle=COL[hue(team)];ctx.fillRect(side*109,0,side*113,3);
    text(sideName(team),side*169,29,14,COL[hue(team)]);
    text(inBs()?team?'':String(S.roster.filter(o=>o.t===0&&o.al).length):String(S.sc[team]),side*122,33,27,'#fff9ed'); // 보스전은 서 있는 사람 수
  }
  text(String(Math.floor(tm/60))+':'+String(tm%60).padStart(2,'0'),0,32,25,tm<=10?'#ff776c':'#f7fffc');
  text(S.qk?S.qk.k==='gg'?'릴레이':inBs()?`${S.qk.n}단계`:inTag()?`${S.qk.n} / 3판`:'난전':'R '+String(S.rd).padStart(2,'0'),-74,28,13,'#b9d7da');
  text(S.qk?S.qk.ot?'연장':'':S.ph==='planted'?'설치됨':role,73,28,14,S.qk||S.ph==='planted'?'#ff7668':'#82ebda');
  if (S.qk && !inBs()) quickHud(my);
  ctx.restore(); if (inGt()) gtHud(my, CW, CH, now); if (inPr()) prHud(my, CW, CH, now); if (inBs()) bossHud(my, CW, CH, now);
  }
  if (!seeing() && (!my || my.t == null || my.al)) S.bt?.forEach(([id, n], i) => { const o = S.roster.find(o => o.id === id); if (o) newsLine(id === myId ? `내게 걸린 현상금 ${n}` : `현상금 ${n} · ${o.n}`, 174 + i * 26, id === myId ? '#ffd166' : COL[hue(o.t)], '#ffe7a8', CW); }); // 쓰러지면 받은 피해 칸이 이 자리에 뜬다
  if (!seeing()) S.feed.forEach((s, i) => newsLine(s, 24 + i * 26, '#ffd166', '#ffe7a8', CW));
  if (S.ph === 'planted' && S.dev) { const rem = S.left - (S.hold ? 0 : now - leftAt), gap = Math.max(110, Math.min(1000, rem / 35)); if (now - beepT > gap) { beepT = now; play(rem < 8000 ? 'beep2' : 'beep', 0.85 * Math.max(0.15, 1 - dist(me, S.dev) / 1800), panOf(S.dev), { rate: 1 + Math.max(0, 1 - rem / 35000) * 0.12 }); } } // 장치 삐 소리: 터질 때가 가까울수록 빨라진다
  while (chat.length && now - chat[0].t > 5000) chat.shift();
  chat.forEach((c, i) => text(c.s, 18, CH * 0.36 + i * 22, 16, '#9be7ff', 'left')); // 빠른 말 (우리 팀)
  if (radio) ['팀 신호 (숫자 키)', ...SAYS.map((s, i) => `${i + 1}. ${s}`)].forEach((s, i) => text(s, 18, CH * 0.52 + i * 24, 17, i ? '#ffffff' : '#ffd166', 'left'));
  if (S.ff && S.ff[0] > 0) text(`항복 투표 ${S.ff[0]}/${S.ff[1]} · P로 ${S.ff[2] ? '취소' : '찬성'}`, CW - 20, 160, 15, '#ff9a9a', 'right');
  if (my && my.t != null) {
    const c = CHARS[my.c];
    const sy=CH-91, gc=mySuit()[2], compact=CW<850, pad=compact?10:28;
    const sw=Math.min(CW-(compact?16:468),520), cw=sw/4;
    const baseline=compact?sy-12:CH-27;
    const height = compact ? 220 : 145;
    paintStrip({ mix: mixHint(CW, CH), c: my.c, al: my.al, mon: myMon(), pp: prKind(myId), max: myMon() === 1 ? S.qk.hp?.[1] : 100, hp: my.hp, ar: my.ar, owe: me.owe, u: my.u, sk: S.sk, loot: S.loot, cds: me.cds, knife: me.knife, w: me.w, slot: slotNow(), guns: [gunIn(1), gunIn(2)], ammo: me.ammo, rl: me.rl > 0, lost }, CW, CH);
    if (!cine) { ctx.drawImage(statusStrip,0,CH-height);
    text(S.qk?'':my.cr+' CR',CW-pad,baseline+10,16,'#ffd166','right'); if(!compact)text(Math.round(ping)+' ms',CW-pad-76,baseline+10,12,'#9fb6c0','right'); }
    if (my.u >= ULT && (me.lastU ?? ULT) < ULT) { ultReadyT = now; play('ready'); } me.lastU = my.u; // 필살기가 막 준비됨
    if (now - ultReadyT < 2000) text(`필살기 준비 완료: [X] ${c.ab.X[0]}`, CW / 2, sy - 18, 22, gc);
    if (me.invT > performance.now()) { ctx.fillStyle = 'rgba(150,120,255,.16)'; ctx.fillRect(0, 0, CW, CH); text(`투명 ${((me.invT - performance.now()) / 1000).toFixed(1)}초: 적에게 안 보임 (총을 쏘면 풀림, 코앞에서는 보임)`, CW / 2, CH * 0.3, 22, '#d9ccff'); } // 내가 투명한지 내 화면에서 알 수 있게. me.invT = 끝나는 실제 시각(서버의 4초와 맞추려고 화면 프레임 시간을 안 씀)
    if (me.shieldT > 0) { ctx.fillStyle = 'rgba(127,176,255,.28)'; ctx.fillRect(CW * 0.3, CH * 0.45, CW * 0.4, CH * 0.55); text(`방패 ${me.shieldT.toFixed(1)}초: 앞 총알을 막음, 총 못 쏨 (Q로 내리기)`, CW / 2, CH * 0.62, 20, '#dbe8ff'); }
    if (me.debtAt && my.al) { // 제로의 밀린 3초: 남은 시간과, 끝나면 한꺼번에 들어올 피해
      const sec = Math.max(0, 3 - (now - me.debtAt) / 1000), bad = me.owe >= my.hp + (my.ar || 0), hot = Math.max(0, 1 - (now - me.oweT) / 260), g = ctx.createRadialGradient(CW / 2, CH / 2, CH * .36, CW / 2, CH / 2, CW * .62), c = me.owe ? '255,143,120' : '255,236,206'; g.addColorStop(0, `rgba(${c},0)`); g.addColorStop(1, `rgba(${c},${.3 + hot * .3})`); ctx.fillStyle = g; ctx.fillRect(0, 0, CW, CH);
      ctx.fillStyle = 'rgba(22,17,14,.78)'; ctx.fillRect(CW / 2 - 190, CH * .3 - 30, 380, bad ? 74 : 48); ctx.fillStyle = bad ? '#ff8f78' : '#fff0d4'; ctx.fillRect(CW / 2 - 190, CH * .3 + (bad ? 44 : 18), 380 * sec / 3, 4);
      text(`밀린 3초 ${sec.toFixed(1)}  ·  밀린 피해 ${me.owe}`, CW / 2, CH * .3, 22 + hot * 5, me.owe ? '#ffb3a1' : '#fff0d4'); if (bad) text('끝나면 쓰러집니다! 쏜 적을 먼저 쓰러뜨리세요', CW / 2, CH * .3 + 28, 16, '#ffd9cc');
    }
    for (const [k, ms, y, line, tip] of [['knl', 2000, .3, '굴복! 일어설 수 없습니다', '문양이 뜨면 미리 앉거나 벗어나면 걸리지 않습니다'], ['fgt', 4000, me.knlAt ? .44 : .3, '기억이 지워졌습니다', '지도, 탄약 수, 이름표가 안 보입니다']]) if (me[k + 'At'] && my.al) { // 오르도에게 걸린 동안: 가장자리가 돌빛으로 굳고, 남은 시간과 피하는 법을 알린다
      const left = Math.max(0, 1 - (now - me[k + 'At']) / ms), g = ctx.createRadialGradient(CW / 2, CH / 2, CH * .4, CW / 2, CH / 2, CW * .62), Y = CH * y; g.addColorStop(0, 'rgba(255,214,120,0)'); g.addColorStop(1, `rgba(${k === 'knl' ? '176,124,34' : '213,218,224'},.5)`); ctx.fillStyle = g; ctx.fillRect(0, 0, CW, CH);
      ctx.fillStyle = 'rgba(30,24,12,.82)'; ctx.fillRect(CW / 2 - 210, Y - 30, 420, 74); ctx.fillStyle = GILT; ctx.fillRect(CW / 2 - 210, Y + 44, 420 * left, 4); text(`${line} ${(left * ms / 1000).toFixed(1)}초`, CW / 2, Y, 22, MARBLE); text(tip, CW / 2, Y + 28, 16, '#f0dca8'); }
    if (me.wakeT && now - me.wakeT < 900) { const k = 1 - (now - me.wakeT) / 900; ctx.fillStyle = `rgba(255,247,226,${.85 * k * k})`; ctx.fillRect(0, 0, CW, CH); } // 왕좌에서 일어난 순간
    { const w = S.pz ? 0 : now - leftAt, d = my.al && (S.tools || []).find(o => o[3] === 'ordo1' && o[6] === myId && o[5] + w < 3000), o = my.al && (S.ob || []).find(o => o[1] === 'throne' && o[4] === my.t && Math.hypot(o[2] - me.x, o[3] - me.y) < 300); let y = CH * .165; // 내 막과 우리 편 왕좌의 남은 시간
      if (d) { text(`불가침 ${((3000 - d[5] - w) / 1000).toFixed(1)}초 · 총을 쏘면 꺼집니다`, CW / 2, y, 20, '#fff2cf'); y += 28; } if (o) text(`왕좌가 지켜 주는 중 ${(Math.max(0, o[10] - w) / 1000).toFixed(1)}초`, CW / 2, y, 20, '#fff2cf'); }
    { const line = my.al && (danText() || geumeumText() || justiaText() || kaelText() || tempoText() || ieumText() || voltoText() || new1Text() || new2Text() || new3Text() || new4Text() || corvinText()); if (line) { ctx.fillStyle = 'rgba(14,8,18,.74)'; const w = Math.max(230, line.length * 9 + 20); ctx.fillRect(CW / 2 - w, CH * .37 - 26, w * 2, 40); text(line, CW / 2, CH * .37, 20, line[0] === '붉' ? '#ff9aa0' : '#f0e6ff'); } } // 단, 그믐, 카엘, 유스티아
    for (const o of swaps) if (my.al && (o.a === myId || o.b === myId)) { // 자리 맞바꾸기: 걸린 사람에게는 피할 방법을 알린다
      const left = Math.max(0, 1 - (now - o.t) / 1000), foe = o.b === myId, y = CH * .36, who = S.roster.find(q => q.id === (foe ? o.a : o.b)); ctx.fillStyle = 'rgba(22,17,14,.78)'; ctx.fillRect(CW / 2 - 210, y - 30, 420, foe ? 74 : 48); ctx.fillStyle = foe ? '#ff8f78' : '#fff0d4'; ctx.fillRect(CW / 2 - 210, y + (foe ? 44 : 18), 420 * left, 4);
      text(foe ? `${left.toFixed(1)}초 뒤 상대와 자리가 바뀝니다` : `${left.toFixed(1)}초 뒤 ${who?.n || '적'} 님과 자리를 바꿉니다`, CW / 2, y, 22, foe ? '#ffb3a1' : '#fff0d4'); if (foe) text('벽 뒤로 숨으면 끊깁니다', CW / 2, y + 28, 16, '#ffd9cc'); }
    if (me.knock && me.knock !== 1) text(me.knock === 'thick' ? '너무 두꺼운 벽' : '벽 뒤에 설 자리가 없음', CW / 2, CH / 2 + 118, 16, '#ffb3a1'); else if (me.knock) text('[E] 똑똑똑', CW / 2, CH / 2 + 118, 16, HGOLD);
    if (my.al && (S.tie || []).some(o => o[0] === myId || o[1] === myId)) { const o = S.tie.find(o => o[0] === myId || o[1] === myId), sec = Math.max(0, o[2] - (now - leftAt)) / 1000, tug = now - (me.tug || 0) < 250; ctx.fillStyle = 'rgba(30,12,16,.78)'; ctx.fillRect(CW / 2 - 210, CH * .41 - 30, 420, 48); ctx.fillStyle = '#ff5a4c'; ctx.fillRect(CW / 2 - 210, CH * .41 + 18, 420 * sec / 5, 4); text(tug ? `끈이 팽팽합니다! ${sec.toFixed(1)}초` : `우리 편과 묶임 ${sec.toFixed(1)}초`, CW / 2, CH * .41, 22, tug ? '#ffffff' : '#ffb3a1'); }
    if (me.sub && me.dirt) { ctx.fillStyle = `rgba(24,14,8,${.94 * me.sub})`; ctx.fillRect(0, 0, CW, CH); if (myFl() & FL.dive) text('땅굴을 지나는 중', CW / 2, CH * .3, 22, '#ffd9a0'); }
    else if (me.sub) { const g = ctx.createLinearGradient(0, 0, 0, CH); g.addColorStop(0, `rgba(168,255,224,${.3 * me.sub})`); g.addColorStop(.3, `rgba(8,74,64,${.55 * me.sub})`); g.addColorStop(1, `rgba(2,26,24,${.86 * me.sub})`); ctx.fillStyle = g; ctx.fillRect(0, 0, CW, CH); if (myFl() & FL.dive) text('잠수 중: 맞지 않고 쏠 수 없음', CW / 2, CH * .3, 22, '#d8fff0'); }
    else if (tideIn(me.x, me.y, me.z)) { ctx.fillStyle = 'rgba(10,96,80,.2)'; ctx.fillRect(0, 0, CW, CH); }
    if (!S.tide && M.sea) { const u = seaIn(); if (u > -4000) text(u < 0 ? `고래가 숨을 들이쉽니다 ${Math.ceil(-u / 1000)}` : `밀물 ${((SEA_LEN - u) / 1000).toFixed(0)}초: 웅덩이 속에서는 총알이 10m까지만 날아감`, CW / 2, CH * .165, 20, u < 0 ? '#ffd0a0' : '#a8ffe0'); }
    if (S.tide) { const foe = S.tide[3] !== my.t, wait = Math.max(0, S.tide[4] - now0()) / 1000, left = Math.max(0, S.tide[5] - now0()) / 1000; text(wait ? '물이 차오릅니다' : foe ? `만조 ${left.toFixed(1)}초: 물속에서 내 총알은 13m까지만 날아감` : `만조 ${left.toFixed(1)}초: 물속에서 적 총알은 13m까지만 날아옴`, CW / 2, CH * .165, 20, foe ? '#ffb3a1' : '#a8ffe0'); }
    if (my.al && nearMouth()) text('앉으면 땅굴로 들어갑니다', CW / 2, CH / 2 + 118, 16, '#ffd9a0');
    if (S.hole) { const [x, y, r, , wait] = S.hole, sec = Math.max(0, wait - now0()) / 1000, left = Math.max(0, S.hole[5] - now0()) / 1000, inside = my.al && Math.hypot(me.x - x, me.y - y) < r; if (sec || inside) text(sec ? inside ? `발밑이 꺼집니다! ${sec.toFixed(1)}초` : '땅이 꺼지려 합니다' : `${left.toFixed(1)}초 뒤 땅이 솟아 올려 줍니다`, CW / 2, CH * .3, sec && inside ? 26 : 20, sec && inside ? '#ff8f78' : '#ffd9a0'); }
    if (S.roll > now0() && my.al) text(`점호 중 ${((S.roll - now0()) / 1000).toFixed(1)}초: 우리 편을 쓰러뜨린 적이 드러남`, CW / 2, CH / 2 + 172, 16, '#ffd9a0');
    { const o = my.al && (S.flo || []).find(o => o[0] === myId); if (o) { const sec = Math.max(0, o[2] - now0()) / 1000; ctx.fillStyle = 'rgba(30,16,6,.78)'; ctx.fillRect(CW / 2 - 210, CH * .41 - 30, 420, 48); ctx.fillStyle = '#ff7a1f'; ctx.fillRect(CW / 2 - 210, CH * .41 + 18, 420 * sec / 5, 4); text(`머리 위 테왁 ${sec.toFixed(1)}초: 쏘면 터집니다`, CW / 2, CH * .41, 22, '#ffd0a0'); } }
    if (S.hold) text(`바늘이 멈췄습니다 ${(Math.max(0, S.hold[1] - (now - leftAt)) / 1000).toFixed(1)}초`, CW / 2, S.song ? CH * .3 + 66 : CH * .3, 22, HGOLD);
    if (S.song) { // 무궁화 꽃이 피었습니다: 노래하는 동안은 글자가 하나씩 켜지고, 다 부르면 걸리는 2초가 시작된다
      const foe = S.song[1] !== my.t, wait = Math.max(0, S.song[2] - (now - leftAt)) / 1000, left = Math.max(0, S.song[3] - (now - leftAt)) / 1000, line = '무궁화 꽃이 피었습니다', y = CH * .3, stop = foe && my.al && !wait, n = Math.ceil((1 - wait / 3) * line.length);
      if (stop) { const v = ctx.createRadialGradient(CW / 2, CH / 2, CH * .4, CW / 2, CH / 2, CW * .62); v.addColorStop(0, 'rgba(255,60,50,0)'); v.addColorStop(1, 'rgba(255,60,50,.5)'); ctx.fillStyle = v; ctx.fillRect(0, 0, CW, CH); }
      ctx.fillStyle = 'rgba(28,18,40,.8)'; ctx.fillRect(CW / 2 - 230, y - 34, 460, 78); ctx.fillStyle = wait ? HGOLD : '#ff5a4c'; ctx.fillRect(CW / 2 - 230, y + 40, 460 * (wait ? 1 - wait / 3 : left / 2), 4);
      text(wait ? line.slice(0, n) : foe ? '멈추세요!' : '움직이는 적이 보입니다', CW / 2, y, wait ? 28 : 32, wait ? '#fff3cf' : foe ? '#ff8f78' : HGOLD); text(foe ? wait ? '노래가 끝나면 2초 동안 움직이거나 쏘지 마세요' : `움직이거나 쏘면 들킵니다 ${left.toFixed(1)}초` : wait ? '노래가 끝나면 움직이는 적이 드러나고 멈춥니다' : `${left.toFixed(1)}초 남음`, CW / 2, y + 28, 16, '#e6dcf5'); }
    if (me.swapT && now - me.swapT < 420) { const k = 1 - (now - me.swapT) / 420, g = ctx.createRadialGradient(CW / 2, CH / 2, CH * .1, CW / 2, CH / 2, CW * .6); g.addColorStop(0, `rgba(255,240,212,${.25 * k})`); g.addColorStop(1, `rgba(255,143,120,${.75 * k})`); ctx.fillStyle = g; ctx.fillRect(0, 0, CW, CH); } // 자리가 바뀐 순간
    if (S.open && my.al && me.x > S.open[0] - 260 && me.x < S.open[2] + 260 && me.y > S.open[1] - 260 && me.y < S.open[3] + 260) { const left = Math.max(0, S.open[5] - (now - leftAt)) / 1000, on = S.open[4]; text(on ? `모두 열림: 벽이 ${left.toFixed(1)}초 뒤 돌아옵니다` : '자물쇠가 풀립니다. 곧 벽이 사라집니다', CW / 2, CH * .165, 20, on && left < 1 ? '#ff8f78' : '#fff0d4'); }
    if (me.flipT > 0) { // 베일의 꼭두각시: 위에서 내려온 실이 두 손을 당기고, 가장자리가 물든다
      const o = Math.min(1, me.flipT * 2), g = ctx.createRadialGradient(CW / 2, CH / 2, CH * .4, CW / 2, CH / 2, CW * .62); g.addColorStop(0, 'rgba(60,10,60,0)'); g.addColorStop(1, `rgba(60,10,60,${.8 * o})`); ctx.fillStyle = g; ctx.fillRect(0, 0, CW, CH);
      ctx.strokeStyle = `rgba(255,172,221,${.75 * o})`; ctx.lineWidth = 2; for (const k of [-.3, -.18, .18, .3]) { const sw = Math.sin(now / 210 + k * 20) * 14; ctx.beginPath(); ctx.moveTo(CW * (.5 + k * .5), 0); ctx.quadraticCurveTo(CW * (.5 + k * .8) + sw * 2, CH * .5, CW * (.5 + k) + sw, CH); ctx.stroke(); }
      ctx.fillStyle = 'rgba(20,6,28,.75)'; ctx.fillRect(CW / 2 - 235, CH * .3 - 30, 470, 44); text(`꼭두각시! ${me.flipT.toFixed(1)}초 동안 앞뒤와 좌우가 거꾸로`, CW / 2, CH * .3, 24, '#ffacdd');
    }
    const fl = myFl(), fxText = [S.kit?.jam && '총기 잠김', S.kit?.tar && '끈끈이', S.kit?.run && '프리러닝', plated() && `철판 딛기 ${((S.kit.plate - (performance.now() - leftAt)) / 1000).toFixed(1)}초 (앉기로 내려오기)`,
      ...(S.kit?.buffs||[]).map(k=>({shell:'백자 갑옷',plate:'보강판',gear:'과열',chorus:'합주',hull:'선체장갑',paint:'형광표식',echo:'잔향',reflect:'반사광',trail:'흔적 노출',flow:'물길 (빨라짐)',rain:'폭우 (먼 총알 피해 절반)',debt:'',knl:'',fgt:''})[k]), rainOn(1 - my.t) && '상대의 폭우 (내 먼 총알 피해 절반)',me.speedT > 0 && '질주', me.rapidT > 0 && '연사 강화', me.aimT > 0 && '정밀 조준', me.armT > 0 && `철갑 ${me.armT.toFixed(1)}초 (받는 피해 절반)`, me.slowT > 0 && '둔화됨',
      me.overT > 0 && `과부하${me.freeQ ? ' (돌진 +' + me.freeQ + ')' : ''}`, me.trackT > 0 && '발자국 추적', me.xrayT > 0 && '벽 투시', me.fireT > 0 && '불타는 탄환', me.markT > 0 && '표식 사격 준비', me.braced && `거치 중 (${myKey('C')}로 풀기)`, me.anchor && '귀환 표식 있음 (E로 귀환)',
      fl & FL.und && '불굴', pressed(me) && '깊은 수압 (앉은 채로만 움직임)', fl & FL.hsh && '연막 은신', fl & FL.sil && '스킬 봉인됨', fl & FL.tst && '시간 정지됨', fl & FL.root && !(fl & FL.tst) && !me.fall && !wrapOn(myId) && (inShock(me) ? '감전됨' : '얼어붙음'), fl & FL.hvy && '무게 추 (느려짐, 점프 불가)', fl & FL.brn && '불붙음', fl & FL.mk && '표식 찍힘 (위치 노출)'].filter(Boolean).join(' · ');
    if (fxText) text(fxText, CW / 2, CH / 2 + 150, 18, '#9ad0ff');
    if (me.prog > 0) {
      ctx.fillStyle = '#222'; ctx.fillRect(CW / 2 - 150, CH / 2 + 60, 300, 16);
      ctx.fillStyle = '#ffd166'; ctx.fillRect(CW / 2 - 150, CH / 2 + 60, 300 * Math.min(1, me.prog), 16);
      text(my.t === S.atk ? '장치 설치 중' : '장치 해체 중', CW / 2, CH / 2 + 50);
    }
    if (!my.al && !inPr() && !SAGA && !finNow && !featNow && S.ph !== 'prep' && S.ph !== 'lobby') { // 사망 요약: 누구에게, 무슨 총으로, 어디를, 얼마나
      if (!bestOn()) text(S.qk ? S.ph === 'end' ? '경기 끝' : inBs() ? '쓰러졌습니다. 동료가 옆에 2.5초 동안 서 있으면 일어납니다' : `${(Math.max(0, S.qk.rs - now + leftAt) / 1000).toFixed(1)}초 뒤 ${inGt() && S.qk.hp ? '작은 괴물로 돌아옵니다' : '다시 태어납니다'}${S.qk.k === 'dm' ? '　/　[B] 총 고르기' : ''}` : '사망. 다음 라운드를 기다리는 중', CW / 2, CH - 100, 22, '#ff8a8a');
      const rows = new Map(); let total = 0;
      for (const [by, w, part, dmg] of S.log) {
        const k = by + '|' + w + '|' + part, r = rows.get(k) || { by, w, part, dmg: 0, n: 0 };
        r.dmg += dmg; r.n++; total += dmg; rows.set(k, r);
      }
      const list = [...rows.values()], x = CW - 380, y = 150;
      ctx.fillStyle = 'rgba(0,0,0,.7)'; ctx.fillRect(x - 16, y - 34, 380, 60 + list.length * 26);
      text(`받은 피해 합계 ${total}`, x, y, 20, '#ff8a8a', 'left');
      list.forEach((r, i) => text(`${r.by} · ${WEAPONS[r.w] ? WEAPONS[r.w].name : SRC[r.w]} · ${PARTN[r.part]} ${r.n}발 · ${r.dmg}`, x, y + 30 + i * 26, 16, r.part === 'head' ? '#ffd166' : '#e8edf5', 'left'));
    }
    if (keys.has('Tab') && (!SAGA || saga?.duel) || S.ph === 'over') { const gt = inTag(), bs = inBs(); // 점수판. 경기가 끝나면 자동으로 뜨고 최우수 선수와 내 기록을 함께 보여 준다
      const oy = S.ph === 'over' ? Math.max(0, CH / 2 - 100) : 0, mvp = bestOf();
      if (S.ph === 'over' && mvp) text(bs ? bossEnd() : gt ? `1등 ★ ${mvp.n} ${mvp.k}점 · 내 점수 ${my.k}점` : `최우수 선수 ★ ${mvp.n} (${mvp.k}킬 ${mvp.d}데스 ${mvp.as}도움) · 내 기록 ${my.k}킬 ${my.d}데스 ${my.as}도움`, CW / 2, 70 + oy, 20, '#ffd166');
      if (S.ph === 'over' && S.rw && S.rw[3]) text('상대가 항복한 경기는 승리 보상 코어가 없습니다', CW / 2, oy - 45, 24, '#8dfff0');
      else if (S.ph === 'over' && gain) text(`경기 승리 보상 코어 +${gain}${['', ' (같은 상대는 하루 3번까지 100)', ' (상대가 거의 싸우지 않은 경기)'][gainWhy] || ''} · 모은 코어 ${bag.c}`, CW / 2, oy - 45, 24, '#8dfff0');
      if (S.ph === 'over' && S.mp) text(`${CHARS[my.c].name} 숙련도 +${S.mp}`, CW / 2, oy - 78, 24, '#ffd984');
      ctx.fillStyle = hued('#051720f2'); ctx.fillRect(CW / 2 - 330, 90 + oy, 660, 60 + S.roster.length * 26);
      if (S.ph === 'over' && S.rr) text(rrText(S.rr), CW / 2, 184 + oy + S.roster.length * 26, 24, S.rr[0] < 0 ? '#ff9a9a' : '#8fd0ff'); // 점수판 바로 아래
      text('이름 · 캐릭터', CW / 2 - 310, 118 + oy, 15, '#a6b1c4', 'left'); text(bs ? '준 피해' : gt ? '점수 / 잡힘 / 도움' : '킬 / 데스 / 도움', CW / 2 + 60, 118 + oy, 15, '#a6b1c4'); text(!S.qk ? '크레딧' : S.qk.k === 'gg' ? '총' : gt ? '지금' : bs ? '쓰러짐' : '', CW / 2 + 170, 118 + oy, 15, '#a6b1c4'); text('핑', CW / 2 + 280, 118 + oy, 15, '#a6b1c4');
      S.roster.filter(o => o.t != null && !(bs && o.t)).sort((p, q) => p.t - q.t || (bs ? S.qk.dm[q.id] - S.qk.dm[p.id] : q.k - p.k)).forEach((o, i) => {
        const y = 148 + oy + i * 26, foe = S.riv?.[0] === o.id; ctx.fillStyle = COL[hue(o.t)]; ctx.globalAlpha = o.id === myId ? .3 : .1; ctx.fillRect(CW / 2 - 330, y - 18, 660, 25); ctx.globalAlpha = 1; ctx.fillRect(CW / 2 - 330, y - 18, 4, 25); if (foe) { ctx.fillStyle = RIVC + '40'; ctx.fillRect(CW / 2 - 330, y - 18, 660, 26); }
        text(`${foe ? '[라이벌] ' : ''}${o.al ? '' : '✕ '}${o.id === S.car ? '◆ ' : ''}${S.ph === 'over' && o === mvp ? '★ ' : ''}${o.n} · ${CHARS[o.c].name}${bountyOf(o.id) ? ` · 현상금 ${bountyOf(o.id)}` : ''}`, CW / 2 - 310, y, 17, COL[hue(o.t)], 'left', 300);
        text(bs ? (S.qk.dm[o.id] || 0).toLocaleString('ko-KR') : `${o.k} / ${o.d} / ${o.as}`, CW / 2 + 60, y, 17); text(!S.qk ? o.t === my.t ? String(o.cr) : '-' : S.qk.k === 'gg' ? `${Math.min(S.qk.g.length, S.qk.st[o.id] + 1)} / ${S.qk.g.length}` : gt ? gtRow(o) : bs ? String(o.d) : '', CW / 2 + 170, y, 17, '#9ad0ff'); text(o.pg + 'ms', CW / 2 + 280, y, 15, '#a6b1c4');
      });
    }
    if (hitMark && now - hitMark.t < 250) { const k = 1 - (now - hitMark.t) / 250, g = 7 + 6 * k; ctx.strokeStyle = hitMark.part === 'head' ? '#ffd166' : '#ffffff'; ctx.lineWidth = 3; ctx.globalAlpha = k; ctx.beginPath(); // 명중 표시: 조준선 둘레의 X
      for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { ctx.moveTo(CW / 2 + sx * g, CH / 2 + sy * g); ctx.lineTo(CW / 2 + sx * (g + 10), CH / 2 + sy * (g + 10)); } ctx.stroke(); ctx.globalAlpha = 1; }
    if (dmgNum && now - dmgNum.t < 700) text(dmgNum.v + (dmgNum.head ? isBig(others.get(hitMark?.id)) ? ' 등' : ' 머리' : ''), CW / 2 + 50, CH / 2 - 22 - (now - dmgNum.t) * 0.03, 20, dmgNum.head ? '#ffd166' : '#ffffff');
    if (killT && now - killT < 1200 && !featNow) text((inBs() ? '' : inTag() ? `+${me.got}점` : '처치') + (prize && now - prize.t < 1200 ? ` · 현상금 +${prize.v}` : ''), CW / 2, CH / 2 + 74, 26, '#ff6b6b');
    if (hitDir && now - hitDir.t < 1000 && alive) { const a = hitDir.a - yaw - Math.PI / 2; ctx.strokeStyle = '#ff3b3b'; ctx.lineWidth = 12; ctx.globalAlpha = 1 - (now - hitDir.t) / 1000; ctx.beginPath(); ctx.arc(CW / 2, CH / 2, CH * 0.22, a - 0.3, a + 0.3); ctx.stroke(); ctx.globalAlpha = 1; } // 맞은 방향: 화면 위쪽이 앞
    // 장치 설치 / 해체 안내
    if (alive && playing() && me.prog === 0) {
      const atk = my.t === S.atk, inSite = onSite();
      const carrier = S.roster.find(o => o.id === S.car);
      const tip = inBs() ? bossTip() : inGt() ? gtTip(my) : inPr() ? prTip(my) : S.qk ? '' : atk && S.ph === 'live' ? (S.dd ? '장치 회수　/　미니맵의 노란 표식으로 이동'
          : S.car !== myId ? `장치는 ${carrier ? carrier.n : '팀원'} 님이 들고 있습니다. 함께 거점으로 가세요`
          : inSite ? '[4] 또는 [F] 길게 눌러 장치 설치' : '장치 운반 중　/　거점 ' + SITES.map(s => s.n).join(', ') + ' 중 한 곳에 설치　/　[T] 버리기')
        : atk ? '장치가 터질 때까지 지키세요'
        : S.ph === 'planted' ? (eyeing() ? '인형으로는 장치를 못 만집니다　/　Q로 몸에 돌아가세요' : atDev() ? '[F] 길게 눌러 장치 해체' : nearDev() ? '[F] 장치에 더 다가가서 길게 눌러 해체' : '장치가 설치됐습니다! 미니맵의 깜빡이는 곳으로 가서 해체하세요')
        : '거점 방어　/　장치 설치 저지';
      const di = nearDoor(), gi = nearCannon(), fg = nearGun(); let tip2 = tip[0] === '[' ? tip : fg ? `[F] ${WEAPONS[fg[2]].name} ${[undefined, 'pistol'].includes(gunIn(isSide(fg[2]) ? 2 : 1)) ? '줍기' : '바꿔 들기'}` : me.fly ? '날아가는 중　/　내리면 바로 싸울 수 있습니다' : gi >= 0 ? S.gt?.[gi] ? `${M.hang ? '샘이 다시 차오르는 중' : M.sea ? '숨구멍이 물을 모으는 중' : M.pit ? '열기구가 돌아오는 중' : '대포 준비 중'}　${Math.ceil(S.gt[gi] / 1000)}초` : `[F] ${M.hang ? '거꾸로 샘에 들어가기' : M.sea ? '숨구멍 타기' : M.pit ? '등불 열기구 타기' : '인간 대포 타기'} (${M.gunN[gi]})` : M.turn?.includes(di) && !S.dw[di] && circRect(me.x, me.y, R, M.doors[di]) ? '문턱에서 비키면 회전목마를 돌릴 수 있습니다' : M.turn?.includes(di) ? '[F] 회전목마 돌리기 (열린 문과 닫힌 문이 바뀝니다)' : nearKnock() ? palmH.on ? `황제의 왼손이 펴져 있습니다${palmH.at ? '　' + Math.max(0, Math.ceil((palmH.at - now) / 1000)) + '초' : ''}` : palmH.at ? '손이 펴지는 중' : now < palmH.ok ? `다시 두드리기까지 ${Math.ceil((palmH.ok - now) / 1000)}초` : '[F] 똑똑똑 두드리기 (황제의 왼손이 펴져 다리가 됩니다)' : nearBall() ? ballC.at ? '공이 굴러가는 중' : now < ballC.ok ? `다시 밀기까지 ${Math.ceil((ballC.ok - now) / 1000)}초` : M.ball[ballTo()] ? `[F] 큰 공 밀기 (${ballTo() > ballC.i ? '거점 B' : '거점 A'} 쪽으로 굴러가 길을 막습니다)` : '반대쪽에서 밀어야 굴러갑니다' : nearLamp() >= 0 ? '[F] 등불 다시 켜기' : nearKey() ? now < bigH.ok || bigH.at - now <= HANDW ? '태엽이 풀리는 중입니다　/　잠시 뒤에 다시 감을 수 있습니다' : `[F] 태엽 감기 (3초 뒤 큰 바늘이 ${M.handN[(bigH.i + 1) % 4]} 길을 막습니다)` : M.snap?.includes(di) ? S.dw[di] ? '[F] 3초 문 열기 (3초 뒤 저절로 닫힙니다)' : '3초 문이 곧 저절로 닫힙니다' : di >= 0 ? `[F] 셔터 ${S.dw && S.dw[di] ? '열기' : '닫기'}` : nearSecret() ? '[F] 낯선 물건 살펴보기' : me.rope ? (M.ropes[me.rope.i].zip ? '[W] 바라보는 쪽으로 이동　[Space] 놓기' : '[W] 오르기　[S] 내려가기　[Space] 놓기') : nearRope() ? '[F] 로프 타기' : S.br.some(b => b[11] && Math.hypot(b[0] + b[2] / 2 - me.x, b[1] + b[3] / 2 - me.y) < 130) ? '요술 거울　/　총으로 깨면 길이 열립니다' : tip;
      if ((tut || LAB || SAGA && !saga?.duel) && tip2[0] !== '[') tip2 = ''; // 튜토리얼에서는 할 일을 카드가 알려 준다
      const active=tip2[0]==='[',y=active?CH*.63:(locked||TOUCH?80:123)+(inGt()||inBs()?36:inPr()&&TOUCH?52:0);
      const width=Math.min(CW-24,tip2.length*13+25);
      ctx.fillStyle=hued('#041621c7');if(tip2)ctx.fillRect((CW-width)/2,y-19,width,29);
      text(tip2,CW/2,y+1,active?17:14,active?'#ffd166':'#e8edf5','center',width-14);
    }
  }
  if (!alive && !cine && !inPr() && !seeing() && others.has(watch)) text('관전 중: ' + others.get(watch).n + (ADMIN ? '' : ' (클릭하면 다음 팀원)'), CW / 2, inBs() ? 170 : inGt() ? 122 : 84, 20, '#ffd166');
  if (seen && seeing() && view === 'eye') { // 개인 화면: 그 선수의 화면 아래 칸을 그대로. 큰 TV에서는 멀리서도 읽히게 키운다
    const z = Math.max(1, CH / 760), vw = Math.round(CW / z), vh = Math.round(CH / z), o = S.roster.find(o => o.id === watch), sl = hand.knife ? 3 : isSide(hand.w) ? 2 : 1, cd = i => Math.max(0, ((seen.cd?.[i] || 0) - now) / 1000);
    if (o) { paintStrip({ c: o.c, al: o.al, hp: o.hp, ar: o.ar, u: o.u, sk: o.sk3 || [0, 0, 0], cds: { Q: cd(0), E: cd(1), C: cd(2) }, knife: hand.knife, w: hand.w, slot: sl, guns: isSide(hand.w) ? [0, hand.w] : [hand.w, 0], ammo: seen.hs == null ? '-' : seen.hs >> 4, rl: !!hand.rl }, vw, vh);
      ctx.drawImage(statusStrip, 0, CH - statusStrip.height * z, CW, statusStrip.height * z); text(`${o.n} 님의 화면`, CW / 2, CH - 106 * z, 19 * z, '#ffd166'); text(o.cr + ' CR', CW - (vw < 850 ? 10 : 28) * z, CH - 19 * z, 12 * z, '#9ff3de', 'right'); }
  } else if (seen && !inPr()) text(`체력 ${seen.hp} · ${hand.knife ? '근접 무기' : WEAPONS[hand.w].name + (hand.rl ? ' 재장전' : seen.hs == null ? '' : ' ' + (seen.hs >> 4))}`, CW / 2, seeing() ? CH - 150 : inBs() ? 192 : 110, 17, '#dcf2ff');
  document.body.classList.toggle('play', !ADMIN && !spec && !lobbyOpen);
  if (!ADMIN && !lobbyOpen && !locked && !shopOn() && !pickMap && !plan && alive && !TOUCH && S.ph !== 'over') { ctx.fillStyle = 'rgba(0,0,0,.6)'; const y=inGt()||inBs()?104:S.qk?.k==='gg'?112:70;ctx.fillRect(CW/2-149,y,298,30);text('클릭하여 조준　 /　 ESC 메뉴 · 나가기',CW/2,y+20,13,'#d5f6f0'); }
  if (S.pz) { ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(0, CH / 2 - 60, CW, 90); text('일시정지', CW / 2, CH / 2, 44, '#ffd166'); }
  if (S.ph === 'prep' && !seeing() && !plan && !worldTurn()) { if (!shopOn()) text(`${S.qk ? modeOf()[0] : role} 준비! ${tm}`, CW / 2, CH / 2 - 80, 44, '#ffd166'); if (S.qk) text(S.qk.k === 'dm' ? '5분 동안 더 많이 쓰러뜨린 팀이 이깁니다' : inBs() ? '한 명이 끌고 나머지가 등을 쏘는 싸움입니다. 총을 고르고 누가 끌지 정하세요' : inGt() ? '10초 동안 흩어진 뒤 한 명이 거인이 됩니다. 총을 고르고 도망칠 준비를 하세요' : inPr() ? my?.t ? '이번 판의 술래입니다. 20초 동안 눈을 가렸다가 권총으로 물건을 찾습니다' : `물건으로 변신했습니다: ${PROPS[prKind(myId)]?.[0] || ''}. 20초 안에 숨고 2분을 버티세요` : '처치할 때마다 총이 바뀝니다. 마지막 칼까지 먼저 처치하세요', CW / 2, CH / 2 - 16, 18, '#e8edf5', 'center', CW * .9); if (LV.op >= 0) text(`이번 라운드에 뚫린 벽: ${M.brkN[LV.op]}`, CW / 2, CH / 2 - 44, 18, '#7dffb0'); } worldHud(now, CW, CH); liveHud(now, CW, CH);
  if (S.msg !== msgWas) { msgWas = S.msg; msgT = now; }
  if (!finNow?.apex && (my?.al || others.has(watch))) for (const t of [FIN_CUT, finLife * 1000]) { const a = 1 - Math.abs(now - finT - t) / 170; if (a > 0) { ctx.fillStyle = `rgba(4,12,20,${a})`; ctx.fillRect(0, 0, CW, CH); } } // 보던 눈과 마무리 장면을 오갈 때 잠깐 어두워진다
  const stay = finNow && !finNow.apex ? Math.max(0, Math.min(1, (1500 - now + msgT) / 300)) : featNow ? Math.max(0, 1 - (now - featNow.t) / 200) : 1; // 마무리나 에이스가 피어나면 알림 띠가 비켜 준다
  if (S.msg && stay) { ctx.globalAlpha = stay; const CH = finNow ? 392 : hud.height, k = Math.min(1, (now - msgT) / 250), bw2 = CW * (0.3 + 0.7 * k); const g = ctx.createLinearGradient(CW / 2 - bw2 / 2, 0, CW / 2 + bw2 / 2, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, 'rgba(10,14,24,.78)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(CW / 2 - bw2 / 2, CH / 2 - 128, bw2, 76); ctx.fillStyle = 'rgba(255,209,102,.8)'; ctx.fillRect(CW / 2 - bw2 * 0.3, CH / 2 - 128, bw2 * 0.6, 2); ctx.fillRect(CW / 2 - bw2 * 0.3, CH / 2 - 54, bw2 * 0.6, 2); ctx.globalAlpha = k * stay; text(S.cup ? S.msg : S.msg.replace(/(레드|블루) 팀/g, m => sideName(+(m[0] === '블'))), CW / 2, CH / 2 - 76, 40 + (1 - k) * 16, my?.t != null && !S.cup && /^(레드|블루) 팀.*승리/.test(S.msg) ? COL[hue(+(S.msg[0] === '블'))] : '#ffd166', 'center', CW * 0.9); ctx.globalAlpha = 1; } // 라운드 알림: 가운데 띠가 펼쳐지며 글자가 들어온다
  if (tut) tutMark(); saga?.draw(ctx, CW, CH, text, goalMark);
  if (!tvOn()) drawFps(now, Math.round(20 + H * ms));
}

