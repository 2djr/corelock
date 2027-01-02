// ---- 상태 ----
let hitMark = null;
const SRV = location.hostname === '2djr.github.io' ? '__SRV__' : location.origin; // 게임 서버: 화면은 GitHub Pages에 있고, 서버 주소는 where.js가 정한다(build-site.js가 적는다). 다른 곳에서는 화면을 준 서버가 게임 서버다
const VER = '__VER__'; let newVer = VER; // 이 화면의 버전(server.js가 적는다)과 서버가 알려 준 버전
const cameBack = (() => { try { const b = JSON.parse(sessionStorage.getItem('back')); return b && b.v === VER && Date.now() - b.at < 60000 ? b : null; } catch { return null; } })(); // 저절로 새로고침하기 직전에 있던 자리
const seatBack = (() => { try { const b = JSON.parse(sessionStorage.getItem('seat')); sessionStorage.removeItem('seat'); return b && b.q === location.search && Date.now() - b.at < 40000 ? b : null; } catch { return null; } })(); // 경기 중에 새로고침했으면 앉아 있던 자리
addEventListener('pagehide', () => { try { if (!local && !ADMIN && S?.my?.t != null && !left) sessionStorage.setItem('seat', JSON.stringify({ q: location.search, at: Date.now(), id: myId, char: S.my.c })); } catch {} });
let left = false, S = null, myId = cameBack && Date.now() - cameBack.at < 7000 ? cameBack.id : seatBack?.id || '', room = 'main', sel = { team: null, char: (cameBack || seatBack)?.char || 'bolt' }; // 서버는 8초 동안 자리를 남겨 둔다
let yaw = 0, pitch = 0, lastT = 0, kick = 0, hurt = 0, healed = 0, lastHp = 100, lastSeq, leftAt = 0;
const me = { bag: {}, x: 0, y: 0, sp: -1, w: 'pistol', held: false, ammo: 12, rl: 0, fire: 0, cds: { Q: 0, E: 0, C: 0 }, dashT: 0, speedT: 0, rapidT: 0, aimT: 0, slowT: 0, blindT: 0, armT: 0, z: 0, vz: 0, gnd: true, prog: 0, done: false, heat: 0, burst: 0, run: false, slideT: 0, overT: 0, shieldT: 0, trackT: 0, xrayT: 0, flipT: 0, darkT: 0, fireT: 0, markT: 0, launchT: 0, ramT: 0, freeQ: 0, braced: false, anchor: null, pvx: 0, pvy: 0, drone: null, blinkN: 0, blinkUntil: 0, hist: [], histT: 0, debtAt: 0, owe: 0, oweT: 0 };
const NEWROUND = { invT: 0, slideT: 0, overT: 0, shieldT: 0, trackT: 0, xrayT: 0, flipT: 0, darkT: 0, fireT: 0, markT: 0, launchT: 0, ramT: 0, freeQ: 0, braced: false, anchor: null, drone: null, blinkN: 0, hist: null, histT: 0, rope: null, fly: null, bend: false, bow: false, bowAt: 0, gust: 0, side: 0, orb: null, beat: null, law: null, dollOn: false, eyeT: 0, twCd: null, bd4: null }; // 라운드가 바뀌면 지우는 스킬 상태
const FL = { inv: 1, shd: 2, und: 4, sil: 8, root: 16, brn: 32, hsh: 64, mk: 128, hvy: 256, tst: 512 }, myFl = () => S && S.my ? S.my.fl || 0 : 0; // 서버가 알려 주는 상태(rules.js의 flags)
const KIT_ST = ['reflect', 'shell', 'gear', 'plate', 'echo', 'chorus', 'paint', 'hull', 'freeRun', 'jammed', 'prism', 'stain', 'dazzle', 'tar', 'warp', 'flow', 'rain', 'debt', 'coil', 'knl', 'fgt', 'dive']; KIT_ST.forEach((k, i) => FL[k] = 1024 << i); // 신규 요원의 상태. 순서는 rules.js의 KIT_ST와 같아야 한다
const links = []; // 두 사람을 잇는 줄: 수호 고리, 치유 광선
const others = new Map(), models = new Map(), fx = [], keys = new Set(), mouse = { down: false, nx: 0 }, outbox = [], extra = [];
const leveled = a => { a.push = (...o) => { for (const e of o) e.z ??= M ? M.ref : 0; return Array.prototype.push.apply(a, o); }; return a; }; // 넣는 순간의 높이를 기억해 그 층에 그린다
leveled(fx);
const playing = () => S && (S.ph === 'live' || S.ph === 'planted');
// 놀이공원의 놀이기구. at: 열차 예고가 울린 순간(없으면 null), box: 열차가 지금 막은 자리, gun: 대포마다 마지막으로 쏜 순간
const BELTV = 95, ride = { at: null, box: null, gun: [], rang: 0, went: 0 }; // BELTV는 rules.js의 BELT_V와 같다
const rideMs = now => ride.at == null || !M?.train ? -1 : S.pz ? S.tn ?? -1 : now - ride.at;
// 종탑: k 내려와 있는 묶음, at 마지막으로 바뀐 순간, end 다음 종(모르면 null), left 남은 ms
const hang = { k: null, at: -1e9, end: null, left: null, rang: 0 };
function hangTick(now) { // 매 장면 한 번. 서버는 묶음 번호를 늘, 남은 시간은 종이 울릴 때만 알려 준다
  if (!M?.hang || !S?.hg) { hang.k = hang.end = hang.left = null; return; }
  const [k, ms] = S.hg; if (S.hg !== hang.of) { hang.of = S.hg; if (ms != null) hang.end = now + ms; }
  if (k !== hang.k) { const live = hang.k != null && playing(); hang.k = k; hang.at = live ? now : -1e9; hang.end = live ? now + 22000 : null; hang.rang = 0; if (live) for (const r of M.hang[k]) at('collapse', { x: r[0] + r[2] / 2, y: r[1] + r[3] / 2 }, 1100); }
  if (!playing()) hang.end = null; else if (hang.end == null && now - LV.live < 400) hang.end = LV.live + 15000; // 라운드의 첫 종
  if (S.pz && hang.left != null) hang.end = now + hang.left; hang.left = !playing() || hang.end == null ? null : Math.max(0, hang.end - now);
  if (hang.left != null && hang.left < 3000 && !hang.rang) { hang.rang = 1; play('bigbell', .8); }
}
const calmEye = matchMedia('(prefers-reduced-motion:reduce)').matches; // 어지러움을 줄이도록 켠 사람에게는 화면을 뒤집지 않는다
const HANDW = 3000, HANDCD = 8000, bigH = { i: null, at: 0, ok: 0 }, nearKey = () => !!M.key && M.same(me.z, M.key[2]) && Math.hypot(M.key[0] - me.x, M.key[1] - me.y) < 100; // 저녁 시장의 큰 바늘: i 막은 길, at 다음에 옮기는 때, ok 태엽을 감을 수 있는 때(이 화면의 시각)
// 등불 우물: palmH = 황제의 왼손(on 펴짐, at 다음에 바뀌는 때, ok 다시 두드릴 수 있는 때. 이 화면의 시각), S.lm = 꺼진 골목 등불. LAMP_SEE와 LAMP_H는 rules.js와 같다
const LAMP_SEE = 380, LAMP_H = 78, palmH = { on: 0, at: 0, ok: 0 }, nearKnock = () => (M.knock || []).some(k => Math.hypot(k[0] - me.x, k[1] - me.y) < 90), lampPos = l => ({ x: l[0] + l[2] / 2, y: l[1] + l[3] / 2 });
const nearLamp = () => (M.lamps || []).findIndex((l, i) => S?.lm?.[i] && dist(me, lampPos(l)) < 90), inDark = p => (M.lamps || []).some((l, i) => S?.lm?.[i] && p.x > l[0] && p.x < l[0] + l[2] && p.y > l[1] && p.y < l[1] + l[3]), farOf = (a, b) => M.lamps && (inDark(a) || inDark(b)) ? LAMP_SEE : 1300;
// 운동장의 중력 역전: gvC = { on 떠오름, at 다음에 바뀌는 때(이 화면의 시각) }. gvUp = 담과 공이 떠오른 정도 0~1: 0.9초에 오르고, 내려올 때는 땅에 닿는 때에 맞춘다
const GVW = 3000, gvC = { on: 0, at: 0 }, gvUp = now => { if (!gvC.on) return 0; const l = gvC.at - now, u = Math.max(0, Math.min(1, (8000 - l) / 900, l / 350)); return u * u * (3 - 2 * u); };
// 운동장: ballC = 큰 공(i 자리, to 갈 자리, at 닿는 때(0이면 멈춤), ok 다시 밀 수 있는 때. 이 화면의 시각), S.gd = 박마다 남은 발. BALL_MS와 GOURD_H는 rules.js와 같다
const BALL_MS = 900, GOURD_H = 84, ballC = { i: 1, to: 1, at: 0, ok: 0 }, nearBall = () => !!M.ball && !gvC.on && Math.hypot(M.ball[ballC.i][0] - me.x, M.ball[ballC.i][1] - me.y) < 105, ballTo = () => ballC.i + (me.x < M.ball[ballC.i][0] ? 1 : -1);
const ballPos = now => { const a = M.ball[ballC.i], b = M.ball[ballC.to], u = ballC.at ? Math.max(0, Math.min(1, 1 - (ballC.at - now) / BALL_MS)) : 0, k = u * u * (3 - 2 * u); return { x: a[0] + (b[0] - a[0]) * k, y: a[1], u }; };
const nearCannon = () => myMon() ? -1 : (M.guns || []).findIndex(g => Math.hypot(g[0] - me.x, g[1] - me.y) < 90);
// 고래섬의 밀물: seaIn = 물이 찬 지 몇 ms(음수면 찰 때까지 남은 시간), 다른 맵에서는 -1e9. SEA_LEN은 rules.js와 같다
const SEA_LEN = 14000, seaIn = () => { if (!M?.sea || S?.sea == null) return -1e9; const u = (S.pz ? 0 : performance.now() - leftAt) - S.sea; return u < SEA_LEN ? u : -1e9; };
const seaPool = () => seaIn() > 0 ? [M.sea[0], M.sea[1], M.sea[2], null, 0, 1, 0] : null;
let seaRang = 0;
function seaSound() { // 숨을 들이쉬는 소리(예고) → 차오르는 물 → 빠지는 물
  const u = seaIn(), k = !playing() || u < -4000 ? 0 : u < 0 ? 1 : 2; if (k === seaRang) return; const p = { x: M.sea?.[0], y: M.sea?.[1] };
  if (k === 1 && !S.pz) { play('inhale', .9); note('고래가 숨을 들이쉽니다. 곧 심장 웅덩이에 물이 차고 물살이 바뀝니다'); } if (k === 2 && u < 1500) at('stide', p, 3000); if (!k && seaRang === 2 && playing()) at('sdrain', p, 2600); seaRang = k;
}
function rideTick(now) { // 매 장면 한 번: 열차의 자리와 소리
  if (M?.sea) seaSound(); if (!M?.train) { ride.box = null; return; }
  const ms = rideMs(now), T = M.train, p = { x: T.x, y: Math.max(T.y, Math.min(T.end, me.y)) }; ride.box = M.trainAt(M, ms);
  if (ms < 0) ride.rang = ride.went = 0; else if (playing() && !S.pz) { if (!ride.rang) { ride.rang = 1; if (ms < 1500) at('trainbell', p, 900); } if (!ride.went && ms > M.TRAIN_WARN - 500) { ride.went = 1; if (ms < M.TRAIN_WARN + 1500) at('train', p, 1100); } }
}
const barriers = () => ride.box ? barriers0().concat([ride.box]) : barriers0();
const ownGlass = b => b[7] === 'cwall' && S.my?.t != null && b[9] === S.my.t; // 스킬 합체 '수정 벽': 우리 편은 지나가고 너머로 쏜다
const barriers0 = () => !extra.length && !S.br.length ? S.br : S.br.filter(b => !b[6] && !ownGlass(b)).concat(extra.filter(o => o.r).map(o => o.r)); // 미러의 가짜 벽(7번째 값)은 아무것도 막지 않는다
const fogMine = o => o[7] && S.my?.t != null && o[5] === S.my.t; // 스킬 합체 '비치는 안개': 우리 편은 너머를 본다
const hushed = (q, fl) => fl & FL.hsh && smokes().some(([x, y, r, , f]) => f == null && Math.hypot(q.x - x, q.y - y) < r); // 헤이즈의 연막 은신: 연막 안에서는 소리도 탐지도 없다
const steady = () => me.aimT > 0 || me.slideT > 0 || me.braced; // 총알이 퍼지지 않는 상태
const smokes = () => !extra.length ? S.sm : S.sm.concat(extra.filter(o => o.s).map(o => o.s));
const eye = () => EYE - (me.cr ? 10 : 0) - (me.sub || 0) * 21 + (me.tall || 0) + (me.lift3 || 0) + me.z; // 내 눈높이
// 층이 있는 맵(M.boxes)에서는 바닥 높이도 막는 것도 어느 높이에서 묻느냐에 달렸다. M.ref = 지금 다루는 것이 있는 높이 (평소에는 내 높이)
const onLv = (z, fn) => { const r = M.ref; M.ref = z ?? r; const v = fn(); M.ref = r; return v; };
const onIt = (x, y, r, z) => dist(me, { x, y }) < r && M.same(me.z, z); // 내가 그 범위 안에, 같은 층에 있는가
const hard = (z = M.ref) => M.boxes ? WALLS.concat(M.at(z, BOXES)) : WALLS; // 높이 z에 선 사람을 막는 벽 (방벽 빼고)
const solids = (z = M.ref) => { const w = hard(z); return !extra.length && !S.br.length && !ride.box ? w : w.concat(M.boxes ? barriers().filter(b => M.same(z, b[8])) : barriers()); };
// 두 자루 들기: S.my.w가 손에 든 총, S.g2가 넣어 둔 총 [총, 스킨, 총에 뜨는 킬수나 단계]. 칸은 1 주무기, 2 권총, 3 칼
const isSide = w => w === 'pistol' || w === 'burst' || w === 'magnum', gunIn = n => S?.my && [S.my.w, S.g2?.[0]].find(w => w && isSide(w) === (n === 2)), haveGun = w => gunIn(isSide(w) ? 2 : 1) === w;
const DRAW = 0.4; // 총을 바꾼 뒤 쏠 수 있을 때까지(초). 스킨과 상관없이 같다
const keepGun = () => { me.bag[me.w] = [me.ammo, me.fire]; }; // 넣는 총의 남은 탄과, 다음 발까지 남은 시간
function drawGun(w) { const [ammo, wait] = me.bag[w] || [WEAPONS[w].mag, 0]; Object.assign(me, { w, ammo, fire: Math.max(DRAW, wait), rl: 0, bq: 0, heat: 0, burst: 0 }); }
const flipMine = () => { [S.my.w, S.my.sk, S.my.rq, S.g2] = [S.g2[0], S.g2[1], S.g2[2] || 0, [S.my.w, S.my.sk, S.my.rq]]; }; // 서버의 답을 기다리지 않고 화면에서 먼저 바꾼다
const lastBlade = () => S?.qk?.k === 'gg' && S.qk.st[myId] === S.qk.g.length - 1; // 총 릴레이의 마지막: 칼만 쓴다
function hold(n) {
  if (!S?.my?.al || S.pz || myMon()) return; if (inPr()) return note('술래는 권총만 씁니다'); if (lastBlade()) { me.knife = true; return note('마지막은 칼로 처치해야 합니다'); } if (n === 3) { me.knife = true; return; }
  const w = gunIn(n) || me.knife && me.w; // 주무기가 없어도 1을 누르면 칼은 넣는다
  if (!w) return note(S.qk?.k === 'gg' ? '총 릴레이에서는 지금 총과 칼만 씁니다' : '주무기가 없습니다');
  me.knife = false; if (w === me.w || S.g2?.[0] !== w) return; if (numbed()) return note('해파리가 총에 붙어 바꿀 수 없습니다');
  keepGun(); drawGun(w); flipMine(); insT = 0; send({ t: 'sw', w, v: me.gn ?? 0 });
}
const slotNow = () => me.knife ? 3 : isSide(me.w) ? 2 : 1;
const nearGun = () => { // 바꿔 들 수 있는 바닥의 총: 손 닿는 거리에서 바라보는 쪽에 있는 것 (발밑은 어느 쪽을 봐도 된다)
  let best = null, bs = 1; for (const g of (S && !myMon() && S.dr) || []) { const d = dist(me, { x: g[0], y: g[1] }), a = Math.atan2(g[1] - me.y, g[0] - me.x) - yaw, off = d < 22 ? 0 : Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) / 0.8, sc = Math.max(off, d / 75); if (sc < bs && Math.abs(M.floor(g[0], g[1], g[4]) - me.z) < 40 && !(d > 1 && solids().some(r => rayRect(me.x, me.y, (g[0] - me.x) / d, (g[1] - me.y) / d, r) < d))) { bs = sc; best = g; } }
  return best;
};
const nearSecret = () => S?.my?.al && !seeing() ? SECRETS.near(me, yaw, (dx, dy, d) => solids().some(r => rayRect(me.x, me.y, dx, dy, r) < d)) : null; // 앞에 놓인 숨은 물건
const nearDoor = () => { let best = -1, bd = 110; (M.doors || []).forEach(([x, y, w, h], i) => { const d = Math.hypot(me.x - x - w / 2, me.y - y - h / 2); if (d < bd) { bd = d; best = i; } }); return best; };
// 벽이 없고, 한 걸음에 오를 수 있는 높이. 단에서 옆으로 떨어져 단에 바짝 붙어 있을 때는(둘레 높이가 이미 높음) 더 높아지지 않는 쪽으로는 움직일 수 있다: 안 그러면 계단 옆에 낀다.
// 층이 있는 맵의 바닥판과 난간도 같다: 이미 닿아 있으면(난간에서 떨어지는 중) 더 파고들지만 않으면 된다.
const gap = (x, y, r) => Math.hypot(x - Math.max(r[0], Math.min(x, r[0] + r[2])), y - Math.max(r[1], Math.min(y, r[1] + r[3])));
const free = (x, y) => { const z = me.z, bx = M.boxes ? M.at(z, BOXES) : []; if (solids().some(r => circRect(x, y, R, r) && !(bx.includes(r) && gap(x, y, r) >= gap(me.x, me.y, r))) || PITS.some(r => circRect(x, y, R, r))) return false; const t = M.top(x, y, z), lim = z + STEP; return t <= lim || (M.floor(x, y, z) <= lim && t <= M.top(me.x, me.y, z)); };
// 화면에 보이는 맵 구조물(처마, 난간, 계단 턱, 장식까지)에 탄이 닿는 수평 거리. 비치는 것은 지나간다
const mapRay = new THREE.Raycaster();
function mapHit(x, y, z, dx, dy, slope, far) {
  const k = Math.hypot(1, slope); mapRay.set(new THREE.Vector3(x, z, y), new THREE.Vector3(dx / k, slope / k, dy / k)); mapRay.far = far * k;
  const ms = []; mapGroup.traverseVisible(m => { if (m.isMesh && ![m.material].flat()[0].transparent) ms.push(m); });
  const h = mapRay.intersectObjects(ms, false)[0]; return h ? h.distance / k : Infinity;
}
function blocked(a, b, ub = 0, ua = 0) { // ub, ua: 눈높이보다 얼마나 더 높은 곳끼리 보는가 (거인)
  const len = dist(a, b); if (len < 1) return false;
  const dx = (b.x - a.x) / len, dy = (b.y - a.y) / len;
  if (M.boxes) { // 층이 있는 맵: 높이까지 따져서 가린다
    const p = [a.x, a.y, (a.z || 0) + EYE + ua], q = [b.x, b.y, (b.z ?? M.floor(b.x, b.y)) + EYE + ub];
    return WALLS.some(r => rayRect(a.x, a.y, dx, dy, r) < len) || barriers().some(r => barCut(...p, q[0] - p[0], q[1] - p[1], q[2] - p[2], r) < 1) || !M.over(...p, ...q, BOXES) || smokes().some(o => !fogMine(o) && smokeCut(M, o, p, q));
  }
  for (const r of solids()) if (rayRect(a.x, a.y, dx, dy, r) < len && !clearGlass(r, a)) return true;
  if (!M.over(a.x, a.y, (a.z || 0) + EYE + ua, b.x, b.y, (b.z ?? M.floor(b.x, b.y)) + EYE + ub)) return true; // 단이나 건물에 가림
  for (const o of smokes()) { if (fogMine(o)) continue; const [sx, sy, sr] = o;
    const t = Math.max(0, Math.min(len, (sx - a.x) * dx + (sy - a.y) * dy));
    if (Math.hypot(a.x + dx * t - sx, a.y + dy * t - sy) < sr) return true;
  }
  return false;
}

