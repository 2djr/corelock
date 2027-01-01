// 움직임: 서버에서 받은 것(속도, 방향, 높이, 앉기, 쏨, 체력 줄어듦, 스킬 사용)으로 자세를 만든다. 위치를 미리 짐작하지는 않는다
const LEG1 = 8.6, LEG2 = 10.45, ease = t => t * t * (3 - 2 * t), win = (now, t0, ms) => t0 && now >= t0 && now - t0 < ms ? (now - t0) / ms : -1;
function legPose(u, hip, knee) { // 엉덩이·무릎 각도를 넣고, 발이 땅에 닿도록 몸이 내려갈 높이를 돌려준다
  let down = 0; u.legs.forEach((l, i) => { l.rotation.z = hip[i]; l.userData.kn.rotation.z = knee[i]; down = Math.max(down, LEG1 * Math.cos(hip[i]) + LEG2 * Math.cos(hip[i] + knee[i])); });
  return LEG1 + LEG2 - down;
}
const STRIDE = run => 30 + 40 * run; // 한 바퀴(두 걸음)에 나아가는 거리
function gait(p, run) { // 걸음 한 바퀴(p 0~1)에서 두 다리의 각도. 디딘 발은 땅에 붙어 있고, 골반은 낮고 고르게 가며 발을 디딜 때마다 살짝 눌린다. run 0 걷기, 1 뛰기
  const on = 0.56 - 0.3 * run, half = STRIDE(run) * on / 2, dip = (0.35 + 0.45 * run) * Math.sin(Math.PI * Math.min(1, (p * 2 % 1) / 0.7)), H = Math.sqrt(18.9 ** 2 - half * half) - dip, hip = [], knee = [];
  for (const i of [0, 1]) {
    const q = (p + i / 2) % 1, t = (q - on) / (1 - on), x = t < 0 ? half - 2 * half * q / on : half * (2 * ease(t) - 1) - 6 * run * Math.sin(Math.PI * t) * (1 - t), y = H - (t < 0 ? 0 : (1.6 + 2.8 * run) * Math.sin(Math.PI * t ** 0.75)); // 뻗은 발은 뒤에 남았다가 낮게 앞으로 온다
    const d = Math.min(18.95, Math.hypot(x, y)), k = Math.acos((d * d - LEG1 ** 2 - LEG2 ** 2) / (2 * LEG1 * LEG2));
    knee.push(-k); hip.push(Math.atan2(x, y) + Math.atan2(LEG2 * Math.sin(k), LEG1 + LEG2 * Math.cos(k)));
  }
  return { hip, knee, down: LEG1 + LEG2 - H, dip };
}
function animModel(g, st, now, dt) {
  const u = g.userData, sp = Math.min(1.4, (st.spd || 0) / 130), lerp = (k, v, r = 10) => (u[k] = (u[k] || 0) + (v - (u[k] || 0)) * Math.min(1, dt * r));
  const run = Math.max(0, Math.min(1, (sp - 0.35) / 0.55)), back = (st.fwd ?? 1) < -0.3 ? -1 : 1; // 발걸음은 실제로 움직인 거리에 맞춘다 (뒷걸음이면 거꾸로)
  u.ph = ((u.ph || 0) + back * Math.min(st.spd || 0, 200) * dt / (STRIDE(run) * g.scale.y) + 1) % 1;
  const k = lerp('mv', sp > 0.12 ? 1 : 0, 8), c = lerp('cz', st.cz ? 1 : 0, 9), a = lerp('air', st.air ? 1 : 0, 14), rest = (1 - k) * (1 - c) * (1 - a), P = u.pose; // rest: 가만히 서 있을 때만 캐릭터마다 다른 자세를 섞는다
  const acc = k * sp - lerp('sv', k * sp, 4.5), side = lerp('side', Math.max(-0.8, Math.min(0.8, Math.atan2((st.side || 0) * back, Math.abs(st.fwd ?? 1)))) * k, 7); // 출발하면 앞으로 숙이고 멈추면 버틴다. 옆으로 가면 골반이 가는 쪽을 본다
  if (u.wasAir && !st.air) u.landT = now; u.wasAir = st.air;
  const ld = win(now, u.landT, 420), sink = (ld < 0 ? 0 : Math.sin(Math.PI * Math.sqrt(ld))) + Math.max(0, -acc) * 0.5, G = gait(u.ph, run), wave = Math.sin(u.ph * Math.PI * 2) * k * (1 - a), go = k * (1 - c * 0.45);
  const mix = (still, move) => (still * (1 - go) + move * go) * (1 - a);
  const hip = [0, 1].map(i => mix(P.hip[i] * rest + 0.9 * c, G.hip[i] + 0.5 * c) + 0.35 * sink + (i ? 0.25 : 0.75) * a);
  const knee = [0, 1].map(i => mix(P.kn[i] * rest - 1.55 * c, G.knee[i] - 0.85 * c) - 0.75 * sink - (i ? 0.7 : 1.3) * a);
  const stand = legPose(u, hip, knee); u.body.position.y = -(stand + (G.down - stand) * go * (1 - c) * (1 - Math.min(1, sink))) * (1 - a); u.body.position.z = -wave * 0.45; u.body.rotation.y = -side;
  const fire = Math.max(0, 1 - (now - (st.shotT || 0)) / 140), hitK = win(now, st.hitT, 320), rl = win(now, st.rlT, st.rlMs || 1500), cast = win(now, st.castT, 550);
  const flinch = hitK < 0 ? 0 : Math.sin(Math.PI * Math.min(1, hitK * 2.2)) * (1 - hitK) * 0.45;
  const lean = P.lean * rest - (0.07 + 0.09 * run) * k * back - 0.22 * c - 0.3 * acc - 0.12 * sink - 0.025 * G.dip * k; // 몸이 기울어도 총구는 앞을 본다
  const pi = Math.max(-1, Math.min(1, st.pi || 0)), up = pi * .65; // 위아래로 보면 허리가 조금, 팔과 총이 나머지를 따라간다
  u.ub.rotation.z = lean + pi * .35 + 0.07 * fire + flinch + Math.sin(now / 720 + u.sig.length) * 0.012; u.ub.rotation.x = P.sway * rest + wave * 0.03; // 뛰면 앞으로 숙이고, 쏘면 뒤로 튀고, 맞으면 젖혀진다. 서 있으면 숨쉬기
  u.ub.rotation.y = side - wave * 0.05 + (hitK < 0 ? 0 : Math.sin(hitK * 9) * 0.06 * (1 - hitK));
  u.ub.position.y = 20 + Math.sin(now / 650) * 0.12;
  const [L, Rt] = u.arms, w = rl < 0 ? 0 : Math.sin(Math.PI * rl), lift = cast < 0 ? 0 : Math.sin(Math.PI * Math.min(1, cast * 1.6)), swing = -0.03 * G.dip * k;
  L.rotation.z = up - 1.05 - 0.55 * w + 0.95 * lift + swing; L.userData.el.rotation.z = 1.1 + 0.5 * w - 1.0 * lift; L.rotation.y = -Rt.rotation.y - 0.3 * w + 0.25 * lift; // 장전하면 왼손이 탄창으로, 스킬을 쓰면 왼팔을 앞으로 뻗는다
  Rt.rotation.z = up - 1.05 + 0.12 * fire + swing; Rt.userData.el.rotation.z = 1.1;
  const gun = u.gun; gun.position.set(7.4 - 1.3 * fire - 1.2 * w, 6.61 - 3.4 * w + 0.4 * fire, 0); if (up) { const o = Rt.position, x = gun.position.x - o.x, y = gun.position.y - o.y, c = Math.cos(up), s = Math.sin(up); gun.position.set(o.x + x * c - y * s, o.y + x * s + y * c, 0); } gun.rotation.set(up + 0.06 * fire - 0.35 * w - lean, -P2, -1.0 * w, 'YXZ'); // 반동은 뒤로, 장전은 총을 기울여 내린다
  if (u.knife) knifeHold(u, win(now, st.slashT, 420), up, lean, swing);
  u.flash.visible = !u.knife && now - (st.shotT || 0) < 55; if (u.flash.visible) { const r = gun.rotation.x; u.flash.scale.setScalar(0.7 + Math.random() * 0.7); u.flash.position.set(gun.position.x + u.muz * Math.cos(r), gun.position.y + 0.2 + u.muz * Math.sin(r), 0); }
}
// 칼을 든 팔: [때, 오른팔을 안쪽으로 돌림, 오른팔 높이, 팔꿈치 굽힘, 날 끝을 세움, 날을 안쪽으로 돌림, 허리 돌림]. 오른쪽 위로 젖혔다가 왼쪽 아래로 벤다
const STAB3 = [[0, .1, -.95, 1.45, .85, .25, 0], [.22, -.55, -.1, 1.25, 1.25, -.5, -.3], [.48, .75, -.6, .3, -.1, 1, .35], [.62, .8, -.75, .4, -.25, 1.2, .35], [1, .1, -.95, 1.45, .85, .25, 0]], KFIST = new THREE.Vector3();
function knifeHold(u, t, up, lean, swing) { // 칼자루는 늘 오른 주먹 안에 있다
  const [L, R] = u.arms, el = R.userData.el, [yaw, arm, bend, tip, turn, waist] = glide(Math.max(0, t), STAB3);
  u.ub.rotation.y += waist; R.rotation.set(0, yaw, up + arm + swing); el.rotation.z = bend; L.rotation.z += .1; L.userData.el.rotation.z += .35;
  R.updateMatrix(); el.updateMatrix(); u.gun.position.copy(KFIST.set(5.5, 0, 0).applyMatrix4(el.matrix).applyMatrix4(R.matrix)); u.gun.rotation.set(up + tip - lean, turn - P2, 0, 'YXZ');
}
function zeroWear(id, q, now) { const e = zeroOf(id, q.sk, q.rq, now); if (!e) return; const z = zeros.get(id); if (z.up) { z.up = 0; zeroUp(e, Math.max(0, 1 - dist(me, q) / 700) * .5, panOf(q)); } kitOf(q.sk).wear(castMat(q.sk, 'of' + id).userData.u, e, zeroHour(id)); }
const zeroUp = (e, v, pan) => { if (v > .02) play('x_' + SKINS[e.k - 1].deco + 'up' + e.to, v, pan); }; // 단계마다 한 음씩 높아지는 진화 소리
function dieAnim(g, t) { // 무릎이 꺾이며 주저앉다가 뒤로 쓰러진다. 팔은 벌어지고 총은 떨군다
  const u = g.userData, k1 = ease(Math.min(1, t / 260)), k2 = ease(Math.max(0, Math.min(1, (t - 160) / 520)));
  u.body.position.y = -legPose(u, [0.55 * k1 - 0.3 * k2, 0.75 * k1 - 0.2 * k2], [-1.3 * k1 + 0.6 * k2, -1.6 * k1 + 0.7 * k2]) * (1 - k2 * 0.6);
  u.ub.rotation.z = -0.35 * k1 * (1 - k2) + 0.35 * k2; u.ub.rotation.y = 0.25 * k2;
  for (const [i, arm] of u.arms.entries()) { arm.rotation.z = -1.05 + 1.6 * k2; arm.rotation.y = (i ? 1 : -1) * (0.35 + 0.9 * k2); arm.userData.el.rotation.z = 1.1 - 0.9 * k2; }
  u.gun.position.y = 8.6 - 9 * k2; u.gun.rotation.set(0, -P2, -1.2 * k2, 'YXZ'); u.flash.visible = false;
  g.rotation.z = k2 * Math.PI / 2;
}

