// ---- 팀 작전 그리기 ---- 준비 시간에 M을 누르면 큰 지도가 열리고, 끌어서 선을 긋는다. 선은 우리 팀에게만 보이고 라운드가 끝날 때까지 지도에 남는다
let plan = null, planLines = []; // plan: 지도가 열려 있는 동안의 { 커서 자리(화면 좌표), 긋는 중인 선의 점들 }. planLines: 우리 팀의 선 [누가, x, y, x, y, ...] (서버가 준다)
const planSeen = new Set(), PLANCOL = ['#ffd84a', '#7af6e3', '#ff9be0', '#b8ff5c', '#ffffff']; // 사람마다 다른 색
const planCol = id => PLANCOL[S.roster.filter(o => o.t === S.my?.t).findIndex(o => o.id === id)] || '#ffffff';
const planPt = () => { const ms = bigMs(), f = (v, max) => Math.round(Math.max(0, Math.min(max, v))); return [f((plan.x - hud.width / 2) / ms + W / 2, W), f((plan.y - hud.height / 2) / ms + H / 2, H)]; };
function planOpen() { // 열 수 있으면 열고 true
  if (S?.ph !== 'prep' || S.my?.t == null || tut || seeing() || performance.now() <= lineEnd) return false;
  const ms = bigMs(); plan = { x: hud.width / 2 + (me.x - W / 2) * ms, y: hud.height / 2 + (me.y - H / 2) * ms }; bigMap = false; mouse.down = mouse.right = false; mouse.nx = 0; shopUI(); return true;
}
function planClose() { plan = null; shopUI(); }
function planDown() { plan.pts = [planPt()]; }
function planMove() { if (!plan?.pts) return; const p = planPt(), q = plan.pts[plan.pts.length - 1]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 20) plan.pts.push(p); }
function planUp() {
  const a = plan?.pts; if (!a) return; plan.pts = null; if (a.length < 2) return;
  const n = Math.min(24, a.length), p = Array.from({ length: n }, (_, i) => a[Math.round(i * (a.length - 1) / (n - 1))]).flat(); // 24점까지만 보낸다 (rules.js의 PLAN_PTS)
  send({ t: 'plan', p }); planLines.push([myId, ...p]); play('mark', .5);
}
function planGot(lines) {
  planLines = lines;
  if (S.ph === 'prep') for (const [id] of lines) if (id !== myId && !planSeen.has(id)) { planSeen.add(id); note(`${S.roster.find(o => o.id === id)?.n || '팀원'} 님이 지도에 작전을 그렸습니다 (M)`); play('radio', .9); }
}
function drawPlan(ctx, ms) { // 지도 좌표로 그린다. 끝에는 화살표
  if (S.my?.t == null || S.ph === 'lobby') return;
  ctx.save(); ctx.lineCap = ctx.lineJoin = 'round';
  for (const [id, ...v] of plan?.pts?.length > 1 ? [...planLines, [myId, ...plan.pts.flat()]] : planLines) {
    const n = v.length, X = v[n - 2], Y = v[n - 1], k = Math.max(0, n - 6), a = Math.atan2(Y - v[k + 1], X - v[k]), r = 11 / ms;
    ctx.beginPath(); ctx.moveTo(v[0], v[1]);
    for (let i = 2; i < n - 2; i += 2) ctx.quadraticCurveTo(v[i], v[i + 1], (v[i] + v[i + 2]) / 2, (v[i + 1] + v[i + 3]) / 2);
    ctx.lineTo(X, Y); for (const s of [-1, 1]) { ctx.moveTo(X, Y); ctx.lineTo(X - Math.cos(a + s * .5) * r, Y - Math.sin(a + s * .5) * r); }
    ctx.strokeStyle = '#04141ecc'; ctx.lineWidth = 5.5 / ms; ctx.stroke(); ctx.strokeStyle = planCol(id); ctx.lineWidth = 2.5 / ms; ctx.stroke();
  }
  ctx.restore();
}
function drawPlanUI(CW, CH, ms) { // 안내, 누가 무슨 색인지, 커서
  const y = (CH + H * ms) / 2 - 10, who = [...new Set([myId, ...planLines.map(l => l[0])])].map(id => [id === myId ? '나' : S.roster.find(o => o.id === id)?.n || '팀원', planCol(id)]);
  text(TOUCH ? '팀 작전 그리기: 지도를 끌어서 그리세요' : '팀 작전 그리기: 끌어서 그리기 · 우클릭으로 지우기 · M으로 닫기', CW / 2, (CH - H * ms) / 2 - 12, 17, '#ffe7a8');
  who.forEach(([n, c], i) => text('● ' + n, CW / 2 + (i - (who.length - 1) / 2) * 120, y, 15, c, 'center', 112));
  if (TOUCH) return;
  ctx.save(); for (const [c, w] of [['#04141e', 5], [planCol(myId), 2]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(plan.x - 9, plan.y); ctx.lineTo(plan.x + 9, plan.y); ctx.moveTo(plan.x, plan.y - 9); ctx.lineTo(plan.x, plan.y + 9); ctx.stroke(); } ctx.restore();
}
$('planB').onclick = planOpen; $('planX').onclick = planClose; $('planU').onclick = () => send({ t: 'plan' });
