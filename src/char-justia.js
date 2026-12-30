// ---- 유스티아 ---- 규칙은 rules.js의 유스티아
const JSILVER = '#dfe6f4', JDARK = '#20242f', JGOLD = '#ffe6b0', COURT_S = 10, LAWS = ['뛰기', '점프', '장전'], LAW_TIP = ['걸어서만 움직이세요', '점프하지 마세요', '장전하지 마세요'];
const courts = () => (S?.tools || []).filter(o => o[3] === 'justia3' && o[6].length > 1), courtMine = () => courts().find(o => o[10] === myId || o[6][0] === myId); // 열린 법정: [6]은 [상대, 돌아갈 자리 x, y, 상대의 x, y, 0 준비 1 재판 2 판결 뒤, 유스티아의 남은 방어막]
// 금지령 고르기: E를 누를 때마다 뛰기, 점프, 장전, 닫기 차례로 바뀌고, 쏘기 단추를 누르면 그 자리에 세운다
const lawing = () => !!me.law && playing() && S.my?.al && ['justia', 'palette'].includes(wield());
function lawKey() { if (me.law?.go) return true; const k = lawing() ? me.law.k + 1 : 0; me.law = k < 3 ? { k } : null; return false; }
function lawGo(ok) { if (ok && lawing()) { me.law.go = 1; cast(myKey(wield() === 'palette' ? 'Q' : 'E')); } me.law = null; }
function lawSign(i, x, y, f, op) { // 낮은 눈높이에서는 바닥 글자가 눕기 때문에 머리 위에도 세워 보여 준다
  const m = decal('justia1' + 'abc'[i], x, y, 46, 0, op); m.position.y = f + 74; m.rotation.set(P2, Math.atan2(camera.position.x - x, camera.position.z - y), 0, 'YXZ'); m.renderOrder = 3;
}
function drawLaw(CW, CH) {
  if (!lawing()) return; const y = CH * .64, w = 116; ctx.fillStyle = 'rgba(14,16,24,.6)'; ctx.fillRect(CW / 2 - 210, y - 64, 420, 126); const pal = wield() === 'palette'; text(pal ? '무슨 색을 깔까요?' : '무엇을 금지할까요?', CW / 2, y - 40, 18, JSILVER);
  (pal ? PALN : LAWS).forEach((n, i) => { const x = CW / 2 + (i - 1) * (w + 10), on = i === me.law.k; ctx.fillStyle = on ? pal ? PAL3[i] : 'rgba(223,230,244,.94)' : 'rgba(14,16,24,.78)'; ctx.fillRect(x - w / 2, y - 22, w, 42); text(TOUCH ? n : `${i + 1} ${n}`, x, y + 6, 20, on ? '#12151f' : JSILVER); });
  if (pal) text(PALT[me.law.k], CW / 2, y + 34, 15, PAL3[me.law.k]); const K = myKey(pal ? 'Q' : 'E'), go = pal ? '깔기' : '세우기'; text(TOUCH ? `${K}: 바꾸기 · 쏘기 단추: ${go}` : `${K}: 바꾸기 · 왼쪽 클릭: ${go} · 오른쪽 클릭: 취소`, CW / 2, y + 52, 15, '#ffffff');
}
function justiaSeen({ t, v, z = 0 }, now) {
  if (t === 'weigh') { const [ok, a, b, hp] = v, p = manOf(a), q = manOf(b), mine = a === myId || b === myId, c = p || q; if (!c) return; at(ok ? 'jweigh' : 'kbreak', c, 1300, ok ? 1 : .5); if (mine) note(ok ? `이제 두 사람의 체력은 ${hp}입니다` : '저울의 사슬이 끊겼습니다');
    for (const m of [p, q]) if (m) emit(ok ? 'plus' : 'shard', 14, { x: m.x, y: m.y, h: m.z - fl0(m.x, m.y) + 20, hr: 20, r: 12, edge: 1, v: 40, up: [20, 90], life: [.4, .8], s: [4, 2], c: [JSILVER, '#ffffff'], rot: ok ? 0 : undefined, w: .3 }); if (ok && mine) shake = Math.max(shake, .3); return; }
  if (t === 'breach') { const [id, x, y, pick, n] = v, h = z - fl0(x, y); at('jbreach', { x, y }, 1200, 1); beam([x, z + 190, y], [x, z + 4, y], 11, JSILVER, .26, { w1: 5 }); emit('spark', 22, { x, y, h: h + 6, r: 8, v: 130, up: [20, 170], life: [.2, .5], s: [2.4, 1], c: ['#ffffff', JSILVER, '#ff8a80'], g: 420, st: 1 }); if (id === myId) { shake = Math.max(shake, .5); note(`금지령을 어겼습니다: ${LAWS[pick]} (${n}번째, 피해 20)`); } return; }
  if (t === 'penal') { const [a, b, x0, y0, x1, y1] = v, z0 = manOf(a)?.z ?? z; at('jpenal', { x: x1, y: y1 }, 1200, 1, { rate: jit() }); beam([x0, z0 + 52, y0], [x1, z + 26, y1], 5, JSILVER, .3, { w1: 1.4 }); emit('spark', 14, { x: x1, y: y1, h: z - fl0(x1, y1) + 26, v: 110, up: [-10, 110], life: [.2, .4], s: [2.2, 1], c: ['#ffffff', JSILVER], g: 380, st: 1 }); if (b === myId) { shake = Math.max(shake, .4); note('같은 벌: 준 피해의 절반을 되받았습니다'); lastShot = { x: x0, y: y0, t: now }; } return; }
  if (t === 'court') { const [a, b, x, y, ...out] = v, mine = a === myId || b === myId; if (b && mine) { at('jcourt', { x, y }, 2200, 1); shake = Math.max(shake, .7); if (S.my?.al) { yaw = a === myId ? 0 : Math.PI; pitch = 0; } }
    for (let i = 0; i < out.length; i += 2) { const p = { x: out[i], y: out[i + 1] }; if (!mine || !b) at(b ? 'jcourt' : 'jweigh', p, 1500, b ? .8 : .6); M.ref = z; const f = fl0(p.x, p.y); M.ref = me.z; for (const o of [-14, 0, 14]) beam([p.x + o, f + 260, p.y], [p.x + o, f, p.y], 5, JSILVER, .45, { w1: 2 }); emit('puff', 8, { ...p, h: 3, r: 16, v: 60, up: [6, 40], life: [.5, .9], s: [9, 24], c: ['#c9d0de', '#8d95a6'], a: .55 }); } return; } // 사라진 자리와 돌아온 자리의 빛기둥
  const [how, x, y, win, lose] = v, mine = win === myId || lose === myId; at(how ? 'jgavel' : 'kbreak', { x, y }, how ? 2200 : 900, how ? 1 : .6); if (!how) { if ((S.tools || []).some(o => o[3] === 'justia3' && (o[10] === myId || o[6][0] === myId))) note('재판이 열리지 않았습니다'); return; }
  const w = manOf(win), l = manOf(lose); if (how < 3) { for (const [m, c] of [[w, JGOLD], [l, '#ff8a80']]) if (m) { beam([m.x, m.z + 260, m.y], [m.x, m.z, m.y], how === 2 && m === l ? 22 : 12, c, .5, { w1: 6 }); emit('star', 5, { x: m.x, y: m.y, h: m.z - fl0(m.x, m.y) + 30, r: 10, life: [.3, .6], s: [20, 4], c: [c, '#ffffff'] }); } }
  emit('shard', 30, { x, y, h: 20, hr: 60, r: 130, edge: 1, v: 40, up: [10, 90], life: [.5, 1], s: [5, 2], c: [JSILVER, '#8d95a6'], g: 260, spin: 7 }); if (mine) { shake = Math.max(shake, .5); note(how === 3 ? '최후의 재판: 무승부입니다' : win === myId ? how === 1 ? '최후의 재판에서 이겨 체력을 모두 회복했습니다' : '최후의 재판: 상대가 피해 40을 받습니다' : how === 2 ? '최후의 재판: 덜 맞혀 피해 40을 받습니다' : '최후의 재판에서 졌습니다'); }
}
function justiaFrame() {
  if (me.law && !lawing()) me.law = null; if (!lawing() || wield() !== 'justia') return; const p = aimPt(420); M.ref = p.z ?? me.z; decal('justia1', p.x, p.y, 140, 0, .45); decal('justia1' + 'abc'[me.law.k], p.x, p.y, 84, yaw + P2, .85, 1.8); lawSign(me.law.k, p.x, p.y, fl0(p.x, p.y), .9); rim(p.x, p.y, 140, HARM); M.ref = me.z; // 서버가 받는 것과 같은 자리(kitRange)
}
function justiaText() {
  const name = id => S.roster.find(r => r.id === id)?.n || '적'; let own, law;
  for (const o of S.tools || []) { const t = toolAge(o), k = o[3]; if (!k.startsWith('justia')) continue; const on = o[6][0] === myId, by = o[10] === myId;
    if (k === 'justia3' && (on || by)) { const who = name(on ? o[10] : o[6][0]), n = o[6][5], g = o[6][6] ? ` · ${by ? '내' : '상대'} 방어막 ${o[6][6]}` : ''; return n == null ? `${Math.max(0, 1 - t).toFixed(1)}초 뒤 ${who} 님과 최후의 재판${on ? ' · 벽 뒤로 숨으세요' : ''}` : n === 2 ? '재판이 끝났습니다 · 있던 자리로 돌아갑니다' : n ? `최후의 재판 ${Math.max(0, 2 + COURT_S - t).toFixed(1)}초 · ${who} 님을 더 많이 맞히세요${g}` : `곧 재판이 시작됩니다 · 기둥 뒤로 숨을 수 있습니다${g}`; }
    if (k === 'justia0' && t < 1 && (on || by)) own = `저울질 ${(1 - t).toFixed(1)}초 뒤 ${name(on ? o[10] : o[6][0])} 님과 체력을 나눕니다${on ? ' · 벽 뒤로 숨으세요' : ''}`;
    if (k === 'justia2' && o[6] === myId && t < 3) own ||= `같은 벌 ${(3 - t).toFixed(1)}초 · 나를 쏜 적이 절반을 되받습니다`;
    if (k === 'justia1' && t < 5.7 && Math.hypot(me.x - o[0], me.y - o[1]) < o[2] && Math.abs((o[9] || 0) - me.z) < 60) law = `${LAWS[o[6][0]]} 금지 ${(5.7 - t).toFixed(1)}초 · ${LAW_TIP[o[6][0]]}`; }
  return own || law;
}
