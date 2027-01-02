// 로비 음악(만드는 곳은 season.js의 lay): 로비에서만, 창이 보일 때만 흐른다. 다른 소리가 나면 뒤로 물러나고 예고 영상 때는 멈춘다
let tuneBuf, tunePlay = null;
function lobbyMusic() {
  const on = ac?.state === 'running' && lobbyOpen && !ADMIN && !document.hidden && loud('bgm') > 0;
  if (on && !tunePlay) {
    if (tuneBuf === undefined) { tuneBuf = null; SEASON.tune().then(b => { tuneBuf = b; }, () => {}); }
    if (!tuneBuf) return;
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = tuneBuf; s.loop = true; s.loopStart = SEASON.TAIL; s.loopEnd = SEASON.LOOP + SEASON.TAIL; g.gain.value = 0; s.connect(g).connect(field); s.onended = () => g.disconnect(); s.start(); tunePlay = { s, g, v: 0 };
  }
  if (!tunePlay) return;
  const back = performance.now() < hushT || $('reveal').classList.contains('open') || document.querySelector('.scene'), v = !on || document.querySelector('.trailer') ? 0 : loud('bgm') * (back ? 0.3 : 1);
  if (v !== tunePlay.v) tunePlay.g.gain.setTargetAtTime(tunePlay.v = v, ac.currentTime, v ? 0.4 : 0.2);
  if (!on) { tunePlay.s.stop(ac.currentTime + 1.5); tunePlay = null; }
}
setInterval(lobbyMusic, 250);
const panOf = p => Math.sin(Math.atan2(p.y - me.y, p.x - me.x) - yaw) * Math.min(1, Math.hypot(p.x - me.x, p.y - me.y) / 60); // 소리 난 곳이 내 왼쪽인지 오른쪽인지
// 총마다 다른 소리. 가까우면 날카롭고, 멀면 메아리만 남아 먹먹하다. 내 산탄총과 저격총은 쏜 뒤 장전 손잡이 소리가 이어진다
let gunN = 0;
const gunSound = (d, w, pan, k, rq = 0) => { if (!GUNS[w]) w = 'pistol'; const v = Math.max(0, 1 - d / 1600), near = Math.max(0, 1 - d / 900) ** 1.4, s = SKINS[k - 1]?.snd;
  play((gunN++ & 1 ? 'g_' : 'h_') + w, 0.95 * near, pan, { rate: jit(0.035), lp: d ? 15000 * near + 900 : 0 }); if (d > 150) play('f_' + w, 0.9 * v * Math.min(1, d / 700), pan, { rate: jit(0.04) });
  if (!d && w === 'shotgun') play('pump', 0.7, 0, { at: 0.36 }); if (!d && kin(w) === 'sniper') play('bolt', 0.8, 0, { at: w === 'sniper' ? 0.65 : 0.36, rate: w === 'sniper' ? 1 : 1.2 });
  const x = 'x_' + SKINS[k - 1]?.deco + 'shot' + (grows(k) ? rq : ''); if (SB[x]) play(x, .55 * near, pan, { rate: x === 'x_organshot' ? [1, 1.26, 1.5, 2, 1.5, 1.26][gunN % 6] : jit(.05) }); else if (s) tone(0.16 * v, s[3], s[0], s[1], s[2], pan); };
let stepN = 0;
const stepSound = (d, pan = 0, p = me) => { const v = Math.max(0, 1 - d / 500), k = M && M.floor(p.x, p.y, p.z) > 10 ? M.boxes ? 'step' : 'metal' : curMap === 'summit' ? 'snow' : seaIn() > 0 && Math.hypot(p.x - M.sea[0], p.y - M.sea[1]) < M.sea[2] ? 'puddle' : curMap === 'garden' ? 'grass' : 'step'; play(k + (1 + stepN++ % (k === 'step' ? 3 : 2)), 1.1 * v, pan, { rate: jit(0.07), lp: d > 260 ? 4000 : 0 }); }; // 바닥에 따라 다른 발소리: 콘크리트, 눈, 풀, 2층 철판
const at = (name, p, far = 1400, vol = 1, o) => muted(p) ? null : play(name, vol * Math.max(0, 1 - dist(me, p) / far), panOf(p), { lp: 16000 * (1 - dist(me, p) / far / 1.15), ...o }); // 그 자리에서 나는 소리
const FXS = { heal: 'heal', ping: 'ping', flash: 'flash', slowp: 'slowp', sil: 'sil', root: 'root', push: 'push', warn: 'warn', block: 'block', pull: 'pull', hvy: 'hvy', crush: 'crush', stop: 'stop', scan: 'scan' };
function fxSound([type, x, y, r = 100, sec]) { // 스킬이 터지는 소리: 그 자리에서 모두에게 들린다
  if (sec > 3) return; // 집중 포격의 경고음은 첫 발 것만
  const p = { x, y }, far = 900 + r * 3;
  if (type === 'boom') { at('boom', p, 1500, 1, { rate: r > 180 ? 0.72 : r > 160 ? 0.8 : r > 130 ? 0.88 : r > 90 ? 1 : 1.2 }); if (r > 180) at('chain', p, 1500); else if (r > 160) at('pull', p, 1500, 0.8); } // 낙뢰, 중력 붕괴의 끝, 대포, 폭탄, 폭발 점프
  else if (type === 'ping' && r <= 70) at('tele', p, 900); // 순간이동, 되감기
  else if (type === 'ping' && r === 300) at('ping', p, 800, 0.4, { rate: 1.5 }); // 정찰 드론이 훑는 소리
  else if (FXS[type] && !(type === 'sil' && r === 130)) at(FXS[type], p, far, type === 'warn' ? 0.8 : 1);
}
const castSound = () => play('c_' + castId + (S.my.c === 'hanul' && me.tw ? { Q: 'R', C: 'T' }[castKey] || castKey : castKey), castKey === 'X' ? 1 : 0.85); // 내가 스킬을 쓴 순간
const ZNS = { slow: 'slowp', heal: 'heal', burn: 'burn', ice: 'ice', ward: 'ward', grav: 'grav' }; let had = null, works = new Map(), castsOf = '', wasAl = false, lastCr = 0, lastAr = 0;
function worldSound(now) { // 서버에서 새 상태가 올 때마다: 새로 생긴 연막, 장판, 벽, 설치물과 라운드의 흐름
  const my = S.my, cur = { sp: S.sp, sm: S.sm, zn: S.zn, br: S.br, ob: S.ob || [] };
  if (my && ac && wield() !== castsOf) bakeCasts(castsOf = wield()); bakeKits();
  if (had && had.sp === S.sp && playing()) {
    const fresh = (now2, old, same, name, far) => { const n = now2.filter(o => !old.some(q => same(o, q))).map(o => [o, name(o)]).filter(o => o[1]).sort((a, b) => dist(me, a[1][1]) - dist(me, b[1][1]))[0]; if (n) at(n[1][0], n[1][1], far); }; // 한꺼번에 여럿 생기면 가장 가까운 하나만
    fresh(cur.sm, had.sm, (a, b) => a[2] === b[2] && Math.hypot(a[0] - b[0], a[1] - b[1]) < 40, o => [o[4] == null ? 'smoke' : 'burn', { x: o[0], y: o[1] }], 1100); // 불장벽은 불 소리가 난다
    fresh(cur.zn, had.zn, (a, b) => a[0] === b[0] && a[1] === b[1] && a[3] === b[3], o => [ZNS[o[3]] || 'trap', { x: o[0], y: o[1] }], 1100);
    fresh(cur.br, had.br, (a, b) => a[4] === b[4], o => ['wall', { x: o[0] + o[2] / 2, y: o[1] + o[3] / 2 }], 1100);
    fresh(had.br.filter(o => o[5] < 70), cur.br, (a, b) => a[4] === b[4], o => ['crash', { x: o[0] + o[2] / 2, y: o[1] + o[3] / 2 }], 1100);
    fresh(cur.ob.filter(o => my && o[4] === my.t), had.ob, (a, b) => a[0] === b[0], o => ['place', { x: o[2], y: o[3] }], 700); // 숨긴 덫의 자리가 새지 않게 우리 팀 것만
  }
  had = cur;
  if (my) {
    if (wasAl && !my.al && playing()) play('death', 0.9); wasAl = my.al;
    if (S.ph === 'prep' && phWas === 'prep' && my.cr !== lastCr) play('buy', 0.9); lastCr = my.cr;
  }
  if (phWas && phWas !== S.ph && !S.pz) {
    const won = seeing() ? true : /^무승부/.test(S.msg || '') || !my || my.t == null ? null : inTag() && S.ph === 'over' ? my.t === 0 : inBs() ? !/실패/.test(S.msg) : (S.msg || '').startsWith(teamCall(my.t) + ' '), /* 관전하는 화면에서는 어느 팀이 이겨도 이긴 소리 */ mine = won && !seeing(), boom = /폭발/.test(S.msg || '');
    if (S.ph === 'live' && phWas === 'prep') play('round', 0.8);
    if (S.ph === 'planted' && S.dev) play('planted', devVol(S.dev), panOf(S.dev));
    if (S.ph === 'end') { const d = devWas || me; if (phWas === 'planted' && /해체/.test(S.msg || '')) play('defused', devVol(d), panOf(d)); if (boom) play('blast', Math.max(0.35, devVol(d)), panOf(d)); if (won != null) { if (!((featQ || won && rally && !$('spree')?.className) && !finNow) && !lastQ) play(won ? 'win' : 'lose', 0.6, 0, { at: phWas === 'planted' ? 2 : 0.6, rate: 1.12 }); if (mine) CHAMP.win(); } }
    if (S.ph === 'over' && won != null) { play(won ? 'win' : 'lose', 1, 0, { rate: 0.94 }); if (mine) CHAMP.win(); }
  }
  for (const [id, w] of works) { const q = others.get(id); if (!q || S.ph !== w.ph || Math.hypot(q.tx - w.x, q.ty - w.y) > 25) { w.s?.stop(); works.delete(id); } } // 하다가 죽거나 자리를 뜨면 끊긴다
}
const devVol = p => Math.max(0.3, 1 - dist(me, p) / 1800); // 설치 완료, 해체 완료는 맵 어디서나 들린다
function workSound(id, [x, y, def, on, half]) { // 다른 사람이 장치를 설치하거나 해체하는 소리: 가까이 있으면 들린다
  works.get(id)?.s?.stop(); works.delete(id); if (!on) return;
  works.set(id, { x, y, ph: S.ph, s: at(def ? 'defusing' : 'planting', { x, y }, 1300, 1, { from: def && half ? 2.5 : 0 }) });
}
let workOn = '', workS = null, rlS = [], heldWas = '';
function mySound() { // 매 장면: 내 손에서 나는 소리(설치·해체, 장전, 총 꺼내기)
  const w = me.prog > 0 && !me.done ? S.ph === 'planted' ? 'defusing' : 'planting' : '';
  if (w !== workOn) { workS?.stop(); workS = w ? play(w, 1, 0, { from: w === 'defusing' ? me.prog * 5 : me.prog * 3 }) : null; send({ t: 'work', on: w ? 1 : 0 }); workOn = w; }
  if (me.rl > 0 !== rlOn) { rlOn = me.rl > 0; if (rlOn) { const T = me.rl, one = kin(me.w) === 'shotgun'; rlS = one ? [0.15, 0.32, 0.49, 0.66, 0.83].map(u => play('shell', 0.8, 0, { at: T * u, rate: jit() })) : [play('magout', 0.8, 0, { at: T * 0.14 }), play('magin', 0.9, 0, { at: T * 0.58 })]; rlS.push(play(one ? 'pump' : 'slide', 0.8, 0, { at: T - (one ? 0.05 : 0.16) })); } else if (me.ammo < WEAPONS[me.w].mag) rlS.forEach(s => s?.stop()); } // 탄창 빼기, 끼우기, 노리쇠. 장전이 끊기면 소리도 끊는다
  const h = !S.my || !S.my.al ? '' : me.knife ? 'knife' : me.w; if (h !== heldWas) { if (h && heldWas) play(h === 'knife' ? 'blade' : 'draw', 0.7, 0, { rate: kin(h) === 'sniper' || kin(h) === 'lmg' ? 0.85 : jit() }); heldWas = h; }
}
function flySound(v, foe) { // 적의 총알이 귀 옆을 스치거나 가까운 벽에 박히는 소리
  const dx = v[2] - v[0], dy = v[3] - v[1], L = dx * dx + dy * dy || 1, k = Math.max(0, Math.min(1, ((me.x - v[0]) * dx + (me.y - v[1]) * dy) / L)), p = { x: v[0] + dx * k, y: v[1] + dy * k }, end = { x: v[2], y: v[3] };
  if (foe && k > 0.05 && dist(me, p) < 60 && dist(me, { x: v[0], y: v[1] }) > 120) play('whiz', 0.8, panOf(p) || (Math.random() - 0.5), { rate: jit(0.15) });
  if (Math.random() < 0.6) at('rico', end, 340, 0.6, { rate: jit(0.2) });
}
addEventListener('click', e => { if (e.target.closest?.('button')) { audio(); play('ui', 0.8); } }, true);
const bountyOf = id => S.bt?.find(b => b[0] === id)?.[1] || 0; // 걸린 현상금
let prize = null, lastHitSnd = 0, dmgNum = null, killT = 0, lastShot = null, hitDir = null, rlOn = false; // 타격감: 명중음, 피해 숫자, 처치 표시, 맞은 방향
const hitSound = part => { const t = performance.now(); if (t - lastHitSnd < 40) return; lastHitSnd = t; play(part === 'head' ? 'head' : 'hit', part === 'head' ? 0.9 : 0.8, 0, { rate: jit(0.03) }); };
let lastGun = 0, myStep = 0;
