// ---- 유스티아 ---- 규칙은 rules.js의 유스티아
const JSILVER = '#dfe6f4', JDARK = '#20242f', JGOLD = '#ffe6b0', COURT_IN = 126, COURT_S = 8, LAWS = ['뛰기', '점프', '장전'], LAW_TIP = ['걸어서만 움직이세요', '점프하지 마세요', '장전하지 마세요']; // COURT_IN: 법정 반지름 7m에서 몸 두께를 뺀 만큼
const courtMine = () => (S.tools || []).find(o => o[3] === 'justia3' && (o[10] === myId || o[6][0] === myId) && toolAge(o) >= 1 && toolAge(o) < 1 + COURT_S);
// 금지령 고르기: E를 누를 때마다 뛰기, 점프, 장전, 닫기 차례로 바뀌고, 쏘기 단추를 누르면 그 자리에 세운다
const lawing = () => !!me.law && playing() && S.my?.al && S.my.c === 'justia';
function lawKey() { if (me.law?.go) return true; const k = lawing() ? me.law.k + 1 : 0; me.law = k < 3 ? { k } : null; return false; }
function lawGo(ok) { if (ok && lawing()) { me.law.go = 1; cast('E'); } me.law = null; }
function lawSign(i, x, y, f, op) { // 낮은 눈높이에서는 바닥 글자가 눕기 때문에 머리 위에도 세워 보여 준다
  const m = decal('justia1' + 'abc'[i], x, y, 46, 0, op); m.position.y = f + 74; m.rotation.set(P2, Math.atan2(camera.position.x - x, camera.position.z - y), 0, 'YXZ'); m.renderOrder = 3;
}
function drawLaw(CW, CH) {
  if (!lawing()) return; const y = CH * .64, w = 116; ctx.fillStyle = 'rgba(14,16,24,.6)'; ctx.fillRect(CW / 2 - 210, y - 64, 420, 126); text('무엇을 금지할까요?', CW / 2, y - 40, 18, JSILVER);
  LAWS.forEach((n, i) => { const x = CW / 2 + (i - 1) * (w + 10), on = i === me.law.k; ctx.fillStyle = on ? 'rgba(223,230,244,.94)' : 'rgba(14,16,24,.78)'; ctx.fillRect(x - w / 2, y - 22, w, 42); text(TOUCH ? n : `${i + 1} ${n}`, x, y + 6, 20, on ? '#12151f' : JSILVER); });
  text(TOUCH ? 'E: 바꾸기 · 쏘기 단추: 세우기' : 'E: 바꾸기 · 왼쪽 클릭: 세우기 · 오른쪽 클릭: 취소', CW / 2, y + 48, 15, '#ffffff');
}
function justiaSeen({ t, v, z = 0 }, now) {
  if (t === 'weigh') { const [ok, a, b, hp] = v, p = manOf(a), q = manOf(b), mine = a === myId || b === myId, c = p || q; if (!c) return; at(ok ? 'jweigh' : 'kbreak', c, 1300, ok ? 1 : .5); if (mine) note(ok ? `이제 두 사람의 체력은 ${hp}입니다` : '저울의 사슬이 끊겼습니다');
    for (const m of [p, q]) if (m) emit(ok ? 'plus' : 'shard', 14, { x: m.x, y: m.y, h: m.z - fl0(m.x, m.y) + 20, hr: 20, r: 12, edge: 1, v: 40, up: [20, 90], life: [.4, .8], s: [4, 2], c: [JSILVER, '#ffffff'], rot: ok ? 0 : undefined, w: .3 }); if (ok && mine) shake = Math.max(shake, .3); return; }
  if (t === 'breach') { const [id, x, y, pick, n] = v, h = z - fl0(x, y); at('jbreach', { x, y }, 1200, 1); beam([x, z + 190, y], [x, z + 4, y], 11, JSILVER, .26, { w1: 5 }); emit('spark', 22, { x, y, h: h + 6, r: 8, v: 130, up: [20, 170], life: [.2, .5], s: [2.4, 1], c: ['#ffffff', JSILVER, '#ff8a80'], g: 420, st: 1 }); if (id === myId) { shake = Math.max(shake, .5); note(`금지령을 어겼습니다: ${LAWS[pick]} (${n}번째, 피해 20)`); } return; }
  if (t === 'penal') { const [a, b, x0, y0, x1, y1] = v, z0 = manOf(a)?.z ?? z; at('jpenal', { x: x1, y: y1 }, 1200, 1, { rate: jit() }); beam([x0, z0 + 52, y0], [x1, z + 26, y1], 5, JSILVER, .3, { w1: 1.4 }); emit('spark', 14, { x: x1, y: y1, h: z - fl0(x1, y1) + 26, v: 110, up: [-10, 110], life: [.2, .4], s: [2.2, 1], c: ['#ffffff', JSILVER], g: 380, st: 1 }); if (b === myId) { shake = Math.max(shake, .4); note('같은 벌: 준 피해의 절반을 되받았습니다'); lastShot = { x: x0, y: y0, t: now }; } return; }
  if (t === 'court') { const [a, b, x, y] = v; at('jcourt', { x, y }, 2200, 1); kitWave(x, y, 140, 'justia', now); for (let i = 0; i < 12; i++) { const c = i / 12 * TAU, X = x + Math.cos(c) * 138, Y = y + Math.sin(c) * 138; emit('puff', 4, { x: X, y: Y, h: 3, r: 10, v: 50, up: [6, 30], life: [.5, .9], s: [9, 24], c: ['#c9d0de', '#8d95a6'], a: .55 }); beam([X, z + 260, Y], [X, z, Y], 2.6, JSILVER, .4, { w1: 1.2, dl: i * .02 }); } if (a === myId || b === myId) shake = Math.max(shake, .7); return; }
  const [how, x, y, win, lose] = v, mine = win === myId || lose === myId; at(how ? 'jgavel' : 'kbreak', { x, y }, how ? 2200 : 900, how ? 1 : .6); if (!how) { if ((S.tools || []).some(o => o[3] === 'justia3' && (o[10] === myId || o[6][0] === myId))) note('재판이 열리지 않았습니다'); return; }
  const w = manOf(win), l = manOf(lose); if (how < 3) { for (const [m, c] of [[w, JGOLD], [l, '#ff8a80']]) if (m) { beam([m.x, m.z + 260, m.y], [m.x, m.z, m.y], how === 2 && m === l ? 22 : 12, c, .5, { w1: 6 }); emit('star', 5, { x: m.x, y: m.y, h: m.z - fl0(m.x, m.y) + 30, r: 10, life: [.3, .6], s: [20, 4], c: [c, '#ffffff'] }); } }
  emit('shard', 30, { x, y, h: 20, hr: 60, r: 130, edge: 1, v: 40, up: [10, 90], life: [.5, 1], s: [5, 2], c: [JSILVER, '#8d95a6'], g: 260, spin: 7 }); if (mine) { shake = Math.max(shake, .5); note(how === 3 ? '최후의 재판: 무승부입니다' : win === myId ? how === 1 ? '최후의 재판에서 이겨 체력을 모두 회복했습니다' : '최후의 재판: 상대가 피해 40을 받습니다' : how === 2 ? '최후의 재판: 덜 맞혀 피해 40을 받습니다' : '최후의 재판에서 졌습니다'); }
}
function justiaFrame() {
  if (me.law && !lawing()) me.law = null; if (!lawing()) return; const p = aimPt(420); M.ref = p.z ?? me.z; decal('justia1', p.x, p.y, 140, 0, .45); decal('justia1' + 'abc'[me.law.k], p.x, p.y, 84, yaw + P2, .85, 1.8); lawSign(me.law.k, p.x, p.y, fl0(p.x, p.y), .9); rim(p.x, p.y, 140, HARM); M.ref = me.z; // 서버가 받는 것과 같은 자리(kitRange)
}
function justiaText() {
  const name = id => S.roster.find(r => r.id === id)?.n || '적'; let own, law;
  for (const o of S.tools || []) { const t = toolAge(o), k = o[3]; if (!k.startsWith('justia')) continue; const on = o[6][0] === myId, by = o[10] === myId;
    if (k === 'justia3' && t < 9 && (on || by)) { const who = name(on ? o[10] : o[6][0]); return t < 1 ? `${(1 - t).toFixed(1)}초 뒤 ${who} 님과 최후의 재판${on ? ' · 벽 뒤로 숨으세요' : ''}` : `최후의 재판 ${(9 - t).toFixed(1)}초 · ${who} 님을 더 많이 맞히세요`; }
    if (k === 'justia0' && t < 1 && (on || by)) own = `저울질 ${(1 - t).toFixed(1)}초 뒤 ${name(on ? o[10] : o[6][0])} 님과 체력을 나눕니다${on ? ' · 벽 뒤로 숨으세요' : ''}`;
    if (k === 'justia2' && o[6] === myId && t < 3) own ||= `같은 벌 ${(3 - t).toFixed(1)}초 · 나를 쏜 적이 절반을 되받습니다`;
    if (k === 'justia1' && t < 5.7 && Math.hypot(me.x - o[0], me.y - o[1]) < o[2] && Math.abs((o[9] || 0) - me.z) < 60) law = `${LAWS[o[6][0]]} 금지 ${(5.7 - t).toFixed(1)}초 · ${LAW_TIP[o[6][0]]}`; }
  return own || law;
}
