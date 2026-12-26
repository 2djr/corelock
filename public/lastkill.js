// 결승점 느린 화면: 경기를 끝낸 마지막 처치를 느리게 다시 보여 준다. 규칙은 rules.js의 endRound(이벤트 last), 그리는 일은 index.html의 lastFrame
// 여기에는 셈만 있다: 지난 2.6초의 자리를 적어 두는 테이프, 느려지는 시계, 카메라가 가는 길. 시각은 모두 밀리초(performance.now), T는 장면이 시작된 뒤의 초
window.lastKill = (() => {
  const KEEP = 2600, STEP = 30, HIT = 1.55, FLY = 100, TAU = Math.PI * 2; // HIT: 맞는 때(초). FLY: 총알이 날아가는 시간(느려지기 전)
  const SPEED = [[0, 1], [.5, .9], [.85, .12], [1.9, .12], [2.4, .4]], lerp = (a, b, k) => a + (b - a) * k, sm = (x, a, b) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
  const run = T => { let sum = 0; for (let i = 0; i < SPEED.length; i++) { const [a, v] = SPEED[i], [b, w] = SPEED[i + 1] || [1e9, v]; if (T <= a) break; const e = Math.min(T, b); sum += (v + lerp(v, w, (e - a) / (b - a))) / 2 * (e - a); } return sum; };
  const ZERO = run(HIT), clock = T => (run(T) - ZERO) * 1000; // 맞은 순간이 0
  let film = [], shots = [];
  const due = now => !film.length || now - film[film.length - 1].t >= STEP;
  function rec(now, men) { film.push({ t: now, m: men }); while (now - film[0].t > KEEP) film.shift(); while (shots.length && now - shots[0].t > KEEP) shots.shift(); } // men: { 번호: [x, y, 높이, 방향, 위아래, 앉음, 총, 스킨] }
  const shot = (now, by, v, k) => shots.push({ t: now, by, v, k });
  const clear = () => { film = []; shots = []; };
  function look(id, t) { // 그 순간의 자리. 두 장면 사이는 잇고, 걷는 빠르기도 여기서 구한다. 테이프에 없으면 null
    let a = null, b = null; for (const f of film) { if (!f.m[id]) continue; if (f.t <= t) a = f; else { b = f; break; } }
    if (!a && !b) return null; if (!a) return b.t - t < 200 ? { p: b.m[id], spd: 0 } : null; if (!b || b.t - a.t > 500) return { p: a.m[id], spd: 0 };
    const p = a.m[id], q = b.m[id], k = (t - a.t) / (b.t - a.t), turn = Math.atan2(Math.sin(q[3] - p[3]), Math.cos(q[3] - p[3])), dx = q[0] - p[0], dy = q[1] - p[1], far = Math.hypot(dx, dy), o = p.slice(); if (far > 60) return { p: k < .5 ? p : q, spd: 0 }; // 순간이동은 미끄러지지 않는다
    for (const i of [0, 1, 2, 4]) o[i] = lerp(p[i], q[i], k); o[3] = p[3] + turn * k; const d = far || 1;
    return { p: o, spd: Math.min(200, far / (b.t - a.t) * 1000), fwd: (dx * Math.cos(o[3]) + dy * Math.sin(o[3])) / d, side: (dy * Math.cos(o[3]) - dx * Math.sin(o[3])) / d };
  }
  function cut(by, who, at) { // 쓰러뜨린 총알을 찾는다. 없으면(스킬, 칼) 쓰러졌다고 들은 때가 맞은 때다. 테이프에 쓰러진 사람이 없으면 null
    const seen = film.filter(f => f.m[who] && f.t <= at + 200).pop(); if (!seen || at - seen.t > 1500) return null;
    const hit = shots.filter(s => { if (s.by !== by || s.t < at - 700 || s.t > at + 60) return false; const p = look(who, s.t)?.p, [x0, y0, x1, y1] = s.v; if (!p) return false;
      const dx = x1 - x0, dy = y1 - y0, L = dx * dx + dy * dy || 1, k = Math.max(0, Math.min(1, ((p[0] - x0) * dx + (p[1] - y0) * dy) / L)); return Math.hypot(x0 + dx * k - p[0], y0 + dy * k - p[1]) < 60; }).pop() || null;
    return { t: hit ? hit.t : Math.min(at, seen.t), hit, ids: [...new Set(film.flatMap(f => Object.keys(f.m)))] };
  }
  // 카메라: 총알을 따라 날아가거나(멀리서 총으로), 두 사람 곁을 천천히 돈다(칼, 스킬, 코앞). a, b: 쏜 자리와 맞은 자리 [x, y, 높이], foot: 쓰러진 사람의 발 높이, open(x, y, 방향, 멀리) = 벽까지의 거리
  function path(a, b, foot, open, calm) {
    const dx = a ? b[0] - a[0] : 0, dy = a ? b[1] - a[1] : 0, L = Math.hypot(dx, dy), g = Math.atan2(dy, dx);
    if (a && a[3] && L >= 150 && !calm) {
      const room = s => Math.min(...[0, .25, .5, .75, .95].map(k => open(a[0] + dx * k, a[1] + dy * k, g + s * Math.PI / 2, 44))), l = room(-1), r = room(1), s = r >= l ? 1 : -1, off = Math.max(0, Math.min(26, Math.max(l, r) - 8)), back = Math.max(4, Math.min(62, open(a[0], a[1], g + Math.PI, 70) - 8)), ux = dx / L, uy = dy / L;
      const turn = [1, .75, .5, .25, -1, -.75, -.5, -.25].map(k => k * s).find(e => [.2, .4, .6, .8, 1].every(k => open(b[0], b[1], g + Math.PI - e * k, 100) >= 92)) || 0; // 맞은 뒤에는 쓰러지는 모습이 옆으로 보이게 돌아간다. 트인 쪽이 없으면 그대로
      return T => { const k = sm(clock(T), -FLY, 0), d = lerp(lerp(-back, -back * .75, sm(T, 0, .8)), L - 95, k), h = lerp(a[2] + (off < 14 ? 27 : 13), b[2] + 9, k) + 5 * sm(T, HIT, 2.6);
        const e = turn * sm(T, HIT, 3.3), z = 1 - .16 * sm(T, HIT, 3), X = (d - L) * z, Y = off * s * z, p = [ux * X - uy * Y, uy * X + ux * Y], c = Math.cos(e), n = Math.sin(e);
        return { p: [b[0] + p[0] * c + p[1] * n, h, b[1] - p[0] * n + p[1] * c], at: [b[0], lerp(b[2], foot + 14, sm(T, HIT + .3, 2.8)), b[1]] }; };
    }
    const near = a && L < 260, cx = near ? (a[0] + b[0]) / 2 : b[0], cy = near ? (a[1] + b[1]) / 2 : b[1]; let best = null; // 가운데에서 가장 트이고, 두 사람이 옆으로 나란히 보이는 쪽
    for (let i = 0; i < 24; i++) { const v = i * TAU / 24, d = Math.min(...[-.25, 0, .25].map(e => open(cx, cy, v + e, 170))), n = d * (a ? .65 + .35 * Math.abs(Math.sin(v - g)) : 1); if (!best || n > best.n) best = { n, d, v }; }
    const far = Math.max(30, Math.min(150, best.d - 8, near ? 78 + L * .7 : 105));
    return T => { const v = best.v + (calm ? 0 : (T - HIT) * .1), d = far * (calm ? 1 : 1 - .16 * sm(T, .5, HIT + .2)); return { p: [cx + Math.cos(v) * d, foot + 40, cy + Math.sin(v) * d], at: [cx, lerp(foot + 25, foot + 14, sm(T, HIT + .3, 2.8)), cy] }; };
  }
  return { HIT, FLY, clock, due, rec, shot, shots: () => shots, clear, look, cut, path };
})();
