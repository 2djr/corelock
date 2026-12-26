// 주간 신문: 두 팀 모두 사람인 경기가 끝날 때마다 그 주(월요일 0시, 한국 시각)의 기록과 장면을 모은다. 모으는 것은 rules.js weekNews(), 기사 글은 public/paper.js
// 한 줄은 (주, 종류 k, 사람 id). 장면(x)이 없으면 한 주 동안 더하고, 있으면 가장 극적인 것(v가 큰 것) 하나만 남는다. id가 빈 줄은 경기 전체의 것(n 판 수, m_맵)
const { weekOf, weekAt } = require('./social');
const FIRST = weekOf(Date.parse('2026-12-28T00:00:00+09:00')), TTL = 60000; // 제1호의 주
const TABLE = "CREATE TABLE IF NOT EXISTS weekly (wk integer NOT NULL, k text NOT NULL, id text NOT NULL, nm text NOT NULL, v integer NOT NULL, x jsonb, at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (wk, k, id))";
const weeklyStore = q => ({
  addWeek: (wk, rows) => q(`INSERT INTO weekly (wk, k, id, nm, v, x) SELECT $1, r.k, r.id, r.nm, r.v, r.x FROM jsonb_to_recordset($2::jsonb) AS r(k text, id text, nm text, v integer, x jsonb)
    ON CONFLICT (wk, k, id) DO UPDATE SET nm = excluded.nm, at = now(), x = excluded.x, v = excluded.v + CASE WHEN excluded.x IS NULL THEN weekly.v ELSE 0 END WHERE excluded.x IS NULL OR excluded.v > weekly.v`, [wk, JSON.stringify(rows)]),
  weekRows: async wk => (await q('SELECT k, id, nm, v, x FROM weekly WHERE wk = $1 ORDER BY v DESC, at, id', [wk])).rows,
});

const TOPS = ['w', 'k', 'hs', 'dm', 'a', 'fb']; // 이기기, 킬, 머리 킬, 피해, 도움, 첫 킬
function weekly(store, whois, refuse, clock = Date.now) {
  const kept = new Map(); // 주 -> { at, rows }. 여럿이 한꺼번에 펼쳐도 1분에 한 번만 읽는다
  const read = async wk => { let c = kept.get(wk); if (!c || clock() - c.at > TTL) { c = { at: clock(), rows: await store.weekRows(wk) }; if (kept.size > 20) kept.clear(); kept.set(wk, c); } return c.rows; };
  return {
    addWeek: rows => rows.length ? store.addWeek(weekOf(clock()), rows) : null,
    async weekly(d) { // no: 몇 호. 없으면 이번 주 것, 이번 주에 아직 경기가 없으면 지난주 것. 아이디는 내보내지 않는다
      const id = await whois(d.tok); if (!id) throw refuse(401, '다른 기기에서 로그인했거나 로그인이 끝났습니다.');
      const last = Math.max(1, weekOf(clock()) - FIRST + 1), at = n => read(FIRST + n - 1);
      let no = Number.isInteger(d.no) && d.no > 0 && d.no <= last ? d.no : last, rows = await at(no); if (!d.no && !rows.length && last > 1) rows = await at(--no);
      const of = k => rows.filter(r => r.k === k), show = r => ({ nm: r.nm, v: r.v, me: r.id === id }), sums = p => { const by = {}; for (const r of rows) if (r.k.startsWith(p)) by[r.k.slice(2)] = (by[r.k.slice(2)] || 0) + r.v; return Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 3); };
      return { no, last, from: +weekAt(FIRST + no - 1), n: of('n')[0]?.v || 0, men: of('g').length, tops: TOPS.map(k => [k, of(k).slice(0, 3).map(show)]).filter(t => t[1].length),
        acts: [...new Set(rows.filter(r => r.x).map(r => r.k))].map(k => { const r = of(k)[0]; return { ...show(r), k, x: r.x }; }), chs: sums('c_'), maps: sums('m_') }; // 장면은 종류마다 하나, 극적인 것부터
    },
  };
}
module.exports = { weekly, weeklyStore, TABLE, FIRST };
