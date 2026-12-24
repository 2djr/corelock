// 시즌 패스: 시즌 동안 사람을 상대로 이긴 수만큼 칸이 열리고, 열린 칸을 누르면 보상을 받는다. 보상표는 여기에만 있고 화면은 서버가 준 것을 그린다
// 시즌 1의 승리 수는 순위표(stats의 w 합)와 같다. 시즌이 끝날 때까지 pass 표에 옮겨 적고, 끝난 뒤에는 그대로 멈춘다
// 받은 칸은 계정의 bag.sp에 { 시즌 번호: 비트 }로 적어, 보상과 표시가 한꺼번에 저장된다. 두 번 받거나 표시만 남는 일이 없다
const P = require('./prize');
const S1 = { sn: 1, end: P.END, R: [ // k: 종류, n: 코어나 횟수, t: 뽑기권의 등급, id: 칭호·배너 번호(cards.js)
  { k: 'core', n: 100 }, { k: 'draw', n: 2 }, { k: 'title', id: 921 }, { k: 'core', n: 200 }, { k: 'card', id: 311 },
  { k: 'draw', n: 3 }, { k: 'tick', t: 2 }, { k: 'core', n: 300 }, { k: 'title', id: 922 }, { k: 'draw', n: 10 },
  { k: 'core', n: 400 }, { k: 'draw', n: 5 }, { k: 'card', id: 312 }, { k: 'draw', n: 20 }, { k: 'gun', id: P.ZERO }] }; // 총은 prize.js가 15승이 되는 순간 저절로 준다
const TABLE = 'CREATE TABLE IF NOT EXISTS pass (id text NOT NULL, sn integer NOT NULL, w integer NOT NULL DEFAULT 0, PRIMARY KEY (id, sn))';
const copy = who => `INSERT INTO pass (id, sn, w) SELECT id, 1, sum(w) FROM stats WHERE ${who} AND now() < '${S1.end}T00:00:00+09:00' GROUP BY id HAVING sum(w) > 0 ON CONFLICT (id, sn) DO UPDATE SET w = excluded.w`, SEAL = copy('true'); // SEAL: 서버가 켜질 때 모두 옮겨 적는다
const passStore = q => ({
  copyPass: id => q(copy('id = $1'), [id]),
  passWins: async (id, sn) => (await q('SELECT w FROM pass WHERE id = $1 AND sn = $2', [id, sn])).rows[0]?.w || 0,
});
const over = (s, now) => now >= Date.parse(s.end + 'T00:00:00+09:00');
function give(bag, r) {
  if (r.k === 'core') bag.c = Math.min(1e7, bag.c + r.n);
  if (r.k === 'draw') bag.dr += r.n;
  if (r.k === 'tick') bag.tg[r.t] = (bag.tg[r.t] || 0) + 1;
  if (r.k === 'title') bag.cs['t' + r.id] = 1;
  if (r.k === 'card') bag.cs['c' + r.id] = 1;
}
// change: accounts.js의 change(계정의 bag을 바꾸는 단 하나의 길), full: bag에 받은 상품을 얹어 화면에 줄 모양으로 만든다
function pass(store, whois, change, full, refuse, clock = Date.now) {
  return {
    async pass(d) { // i가 있으면 그 칸(0부터)의 보상 받기
      const s = S1, view = (w, bits, more) => ({ w, sn: s.sn, over: over(s, clock()), R: s.R.map((r, i) => ({ ...r, got: r.k === 'gun' ? w > i : !!(bits >> i & 1) })), ...more });
      if (!d.tok) return view(0, 0); const id = await whois(d.tok); if (!id) throw refuse(401, '다른 기기에서 로그인했거나 로그인이 끝났습니다.');
      if (!over(s, clock())) await store.copyPass(id); const w = await store.passWins(id, s.sn), i = d.i;
      if (i == null) return view(w, (await store.byId(id)).bag?.sp?.[s.sn] || 0);
      if (!Number.isInteger(i) || !s.R[i] || s.R[i].k === 'gun' || i >= w) throw refuse(400, '아직 열리지 않았습니다.');
      let ok = false; const b = await change(id, b => { ok = !((b.sp[s.sn] || 0) >> i & 1); if (!ok) return false; b.sp[s.sn] = (b.sp[s.sn] || 0) | 1 << i; give(b, s.R[i]); });
      if (!ok) throw refuse(400, '이미 받았습니다.');
      return view(w, b.sp[s.sn], { bag: await full(id, b) });
    },
  };
}
module.exports = { pass, passStore, TABLE, SEAL, S1 };
