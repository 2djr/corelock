// 빠른 매칭과 랭크. 첫 화면(main)에서 단추를 누른 사람을 비슷한 랭크 점수끼리 묶고, 그 방에서 이기고 지는 것만 랭크 점수를 바꾼다
// (친구끼리 여는 방은 짜고 이길 수 있어 세지 않는다). 방 안의 규칙은 rules.js의 s.mm, 점수 계산은 rules.js의 ranked()
const FULL = 10, WAIT = 30, SETTLE = 8; // 10명이 차면 바로, 아니면 30초를 기다린 사람이 있고 마지막 사람이 온 지 8초가 지나면 있는 사람끼리 (2명부터)
const NEAR = 200, WIDEN = 20; // 처음에는 점수 차 200 안에서만 찾고, 기다릴수록 1초에 20씩 넓힌다
const START = 1000, FLOOR = 800; // rules.js의 RATE0, 화면의 TIER0와 짝

const TABLE = `CREATE TABLE IF NOT EXISTS ranked (id text PRIMARY KEY, nm text NOT NULL, rt integer NOT NULL DEFAULT ${START}, g integer NOT NULL DEFAULT 0, w integer NOT NULL DEFAULT 0, at timestamptz NOT NULL DEFAULT now())`;
const rankStore = q => ({
  rankOf: async id => (await q('SELECT rt, g, w FROM ranked WHERE id = $1', [id])).rows[0] || null,
  addRank: async (id, nm, d, win) => (await q(`INSERT INTO ranked (id, nm, rt, g, w) VALUES ($1, $2, greatest(${FLOOR}, ${START} + $3::int), 1, $4) ON CONFLICT (id) DO UPDATE SET nm = excluded.nm, rt = greatest(${FLOOR}, ranked.rt + $3::int), g = ranked.g + 1, w = ranked.w + excluded.w, at = now() RETURNING rt`, [id, nm, d, win ? 1 : 0])).rows[0].rt,
  ranks: async id => (await q('WITH o AS (SELECT *, rank() OVER (ORDER BY rt DESC)::int AS n FROM ranked) SELECT n, nm, rt, g, w, id = $1 AS me FROM o WHERE id = $1 OR n <= 50 ORDER BY n, nm LIMIT 100', [id])).rows,
});

// 기다리는 사람들 [{ at, rate, acct, dev }]에서 지금 시작할 묶음을 뽑는다. 묶음마다 [레드, 블루]
function pair(queue, now) {
  const left = [...queue].sort((a, b) => a.at - b.at), out = [];
  for (const o of [...left]) {
    if (!left.includes(o)) continue;
    const waited = (now - o.at) / 1000, got = [o];
    for (const x of left.filter(x => x !== o && Math.abs(x.rate - o.rate) <= NEAR + WIDEN * waited).sort((a, b) => Math.abs(a.rate - o.rate) - Math.abs(b.rate - o.rate)))
      if (got.length < FULL && !got.some(g => g.dev === x.dev || g.acct && g.acct === x.acct)) got.push(x); // 창 둘을 켠 한 사람은 한 경기에 한 번만
    if (got.length < 2 || got.length < FULL && (waited < WAIT || got.some(x => now - x.at < SETTLE * 1000))) continue;
    const teams = [[], []], sum = t => t.reduce((n, x) => n + x.rate, 0), cap = Math.ceil(got.length / 2);
    for (const x of got.sort((a, b) => b.rate - a.rate)) { // 센 사람부터 점수 합이 낮은 팀에 넣어 두 팀을 비슷하게 만든다
      const [a, b] = teams; (b.length >= cap || a.length < cap && sum(a) <= sum(b) ? a : b).push(x); left.splice(left.indexOf(x), 1);
    }
    out.push(teams);
  }
  return out;
}
module.exports = { pair, rankStore, TABLE, START };
