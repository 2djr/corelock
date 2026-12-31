// ---- 템포 ---- 규칙은 rules.js의 템포
const TBLUE = '#5fc8ff', TPINK = '#ff7ad0', TWHITE = '#eefaff', TEMPO = 500, TEMPO_OK = 170, GAZE_S = 2, MUTE_S = 8, SHOW_AT = 1, SHOW_V = 500; // 피날레의 고리는 1초에 SHOW_V만큼 퍼진다
const muteAt = p => (S?.tools || []).some(o => o[3] === 'tempo2' && toolAge(o) < MUTE_S && Math.hypot(p.x - o[0], p.y - o[1]) < o[2] && Math.abs((p.z ?? o[9]) - o[9]) < 60), muted = p => !!S?.tools?.length && muteAt(p) && !muteAt(me); // 음소거 안에서 난 소리는 밖에서 안 들린다
function beatDash() { // 걷는 쪽으로, 서 있으면 바라보는 쪽으로 6.5m
  me.dashT = .1; me.dashA = Math.hypot(me.wvx, me.wvy) > 20 ? Math.atan2(me.wvy, me.wvx) - yaw : 0; play('tbeat', .9, 0, { rate: [1, 1.19, 1.5][me.beat.n - 1] });
  emit('ring', 1, { x: me.x, y: me.y, h: 2, life: [.35, .4], s: [10, 60], c: [TBLUE], a: .7, w: 0 });
}
function beatEnd() { me.beat = null; me.cds[myKey('Q')] = CHARS.tempo.ab.Q[1]; }
function beatKey() { // Q: 처음에는 한 걸음, 박자에 맞춰 다시 누르면 세 걸음까지 이어진다. 거짓을 돌려주면 cast()가 횟수와 재사용 시간을 건드리지 않는다
  const now = performance.now(), b = me.beat; if (!b) { me.beat = { n: 1, t: now }; beatDash(); return true; }
  const off = now - b.t - TEMPO; if (Math.abs(off) > TEMPO_OK) { note(off < 0 ? '박자보다 빨랐습니다' : '박자보다 늦었습니다'); play('tmiss', .7); beatEnd(); return false; }
  b.n++; b.t = now; send({ t: 'beat' }); beatDash(); if (b.n > 2) beatEnd(); return false;
}
function drawBeat(CW, CH) { // 조준점 둘레로 좁혀 오는 고리가 작은 고리와 겹칠 때 누른다
  if (!me.beat || !S.my?.al) return; const u = (performance.now() - me.beat.t) / TEMPO, on = Math.abs(u - 1) * TEMPO < TEMPO_OK, r = 34;
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(238,250,255,.75)'; ctx.beginPath(); ctx.arc(CW / 2, CH / 2, r, 0, TAU); ctx.stroke(); ctx.lineWidth = on ? 6 : 3; ctx.strokeStyle = on ? TPINK : TBLUE; ctx.beginPath(); ctx.arc(CW / 2, CH / 2, Math.max(r * .7, r + 90 * (1 - u)), 0, TAU); ctx.stroke();
}
function tempoSeen({ t, v, z = 0 }, now) {
  if (t === 'beat') { const [id, n, x, y] = v; if (id === myId) return; at('tbeat', { x, y }, 1000, .9, { rate: [1, 1.19, 1.5][n - 1] }); const q = others.get(id); if (q?.vis && !q.covered) { emit('ring', 1, { x, y, h: 2, life: [.35, .4], s: [10, 60], c: [TBLUE], a: .7, w: 0 }); emit('spark', 10, { x, y, h: 4, hr: 30, r: 12, life: [.2, .4], s: [2.4, 1], c: [TBLUE, TWHITE], w: .3 }); } return; }
  const [id, i, x, y] = v; at('thit', { x, y }, 1200, 1); emit('spark', 20, { x, y, h: z - fl0(x, y) + (i === 1 ? 32 : 6), v: 140, up: [10, 140], life: [.2, .45], s: [2.6, 1], c: [i === 1 ? TPINK : TBLUE, '#ffffff'], g: 420, st: 1 });
  if (id === myId) { shake = Math.max(shake, .6); note(i === 1 ? '높은 고리에 맞았습니다. 앉으면 피합니다' : '낮은 고리에 맞았습니다. 뛰면 피합니다'); }
}
const gazed = () => { const o = (S.tools || []).find(o => o[3] === 'tempo1' && o[6][0] === myId && toolAge(o) < GAZE_S); return o && others.get(o[10]); };
function tempoFrame(now, dt) {
  if (me.beat) { if (wield() !== 'tempo' || !S.my.al) me.beat = null; else if (now - me.beat.t > TEMPO + TEMPO_OK) beatEnd(); else me.cds[myKey('Q')] = 0; }
  const q = S.my?.al && gazed(); if (!q) return; const a = Math.atan2(q.y - me.y, q.x - me.x) - yaw, d = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(d) > .05) yaw += Math.sign(d) * Math.min(Math.abs(d), 1.8 * dt); // 마우스로 버틸 수 있을 만큼만 돌린다
}
function tempoText() {
  let line; for (const o of S.tools || []) { const t = toolAge(o), k = o[3];
    if (k === 'tempo3' && Math.hypot(me.x - o[0], me.y - o[1]) < o[2] + 40 && t < 4) { if (o[10] === myId) return `피날레 · ${Math.min(3, Math.max(1, Math.ceil(t)))}번째 고리`; const i = foeOf(o[4]) ? [0, 1, 2].find(i => t < SHOW_AT + i + Math.hypot(me.x - o[0], me.y - o[1]) / SHOW_V + .1) : null; if (i != null) return i === 1 ? '높은 고리가 옵니다 · 앉으세요!' : '낮은 고리가 옵니다 · 뛰어넘으세요!'; }
    if (k === 'tempo1' && o[6][0] === myId && t < GAZE_S) line = '상대에게 시선이 끌립니다 · 마우스로 버티거나 벽 뒤로 숨으세요'; }
  if (line) return line; if (me.beat) return `박자 걸음 ${me.beat.n}/3 · 고리가 겹칠 때 ${myKey('Q')}를 누르세요`;
  if (muteAt(me)) return '음소거 · 여기서 난 소리는 밖에서 안 들립니다';
}
