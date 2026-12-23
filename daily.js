// 오늘의 퀘스트: 날마다(한국 시각 0시) 셋이 새로 나오고, 다 채우면 코어를 받는다. 한 일은 서버가 세므로(rules.js daily) 화면을 고쳐도 늘지 않고, 하루에 한 계정이 받는 코어는 최대 200이다
// k: rules.js ct()가 세는 것. 여럿이면 더한다. 순서와 개수가 날짜로 고르는 데 쓰인다
const EASY = [{ k: ['g'], n: '경기 2판 끝까지 하기', to: 2 }, { k: ['sk'], n: '스킬 30번 쓰기', to: 30 }, { k: ['r'], n: '라운드 8번 이기기', to: 8 }, { k: ['dm'], n: '상대에게 피해 1500 주기', to: 1500 }];
const MID = [{ k: ['k'], n: '킬 15번 하기', to: 15 }, { k: ['hs'], n: '머리를 맞혀 5번 쓰러뜨리기', to: 5 }, { k: ['a'], n: '도움 5번 하기', to: 5 }, { k: ['ul'], n: '필살기 3번 쓰기', to: 3 }, { k: ['pl', 'df'], n: '장치를 설치하거나 해체하기 3번', to: 3 }];
const HARD = [{ k: ['w'], n: '경기 2판 이기기', to: 2 }, { k: ['k'], n: '킬 30번 하기', to: 30 }, { k: ['dm'], n: '상대에게 피해 4000 주기', to: 4000 }];
const CORE = [30, 50, 70], ALL = 50; // 셋을 모두 채우면 ALL을 더 받는다
const DAY = 86400000, KST = 9 * 3600000, dayOf = t => Math.floor((t + KST) / DAY);
const questsOf = day => [EASY, MID, HARD].map((L, i) => ({ ...L[day % L.length], core: CORE[i] }));

const TABLE = 'CREATE TABLE IF NOT EXISTS daily (id text NOT NULL, day integer NOT NULL, a integer NOT NULL DEFAULT 0, b integer NOT NULL DEFAULT 0, c integer NOT NULL DEFAULT 0, got integer NOT NULL DEFAULT 0, PRIMARY KEY (id, day))';
const dailyStore = q => ({
  day: async (id, day) => (await q('SELECT a, b, c, got FROM daily WHERE id = $1 AND day = $2', [id, day])).rows[0],
  addDay: (id, day, n) => q('INSERT INTO daily (id, day, a, b, c) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (id, day) DO UPDATE SET a = daily.a + excluded.a, b = daily.b + excluded.b, c = daily.c + excluded.c', [id, day, ...n]),
  takeDay: async (id, day, bit) => (await q('UPDATE daily SET got = got | $3 WHERE id = $1 AND day = $2 AND got & $3 = 0', [id, day, bit])).rowCount > 0, // 한꺼번에 여러 번 눌러도 한 번만 된다
});

function daily(store, whois, live, refuse, clock = Date.now) {
  async function view(id, day) {
    const r = await store.day(id, day) || { a: 0, b: 0, c: 0, got: 0 }, goals = questsOf(day).map((g, i) => ({ n: g.n, to: g.to, core: g.core, at: Math.min(g.to, r['abc'[i]]) }));
    goals.push({ n: '오늘의 퀘스트 모두 끝내기', to: 3, core: ALL, at: goals.filter(g => g.at >= g.to).length });
    goals.forEach((g, i) => { g.got = !!(r.got >> i & 1); }); return { goals, left: (day + 1) * DAY - KST - clock() };
  }
  return {
    async daily(d) { // i가 있으면 그 퀘스트의 보상 받기. 코어는 accounts.js의 paid가 더한다
      const id = await whois(d.tok), day = dayOf(clock()); if (!id) throw refuse(401, '다른 기기에서 로그인했거나 로그인이 끝났습니다.');
      const v = await view(id, day); if (d.i == null) return v;
      const g = Number.isInteger(d.i) && v.goals[d.i]; if (!g || g.at < g.to) throw refuse(400, '아직 다 채우지 못했습니다.');
      if (!await store.takeDay(id, day, 1 << d.i)) throw refuse(400, '이미 받았습니다.');
      return { ...await view(id, day), core: g.core };
    },
    async addDaily(rows) { // 끝난 경기에서 한 일. rows: rules.js daily()
      const day = dayOf(clock()), Q = questsOf(day);
      for (const r of rows) try { await store.addDay(r.id, day, Q.map(g => g.k.reduce((n, k) => n + (r.n[k] || 0), 0))); live.poke(r.id); } catch (e) { console.error('오늘의 퀘스트 저장 실패:', e.message); }
    },
  };
}
module.exports = { daily, dailyStore, TABLE, questsOf, dayOf };
