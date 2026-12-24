// 업데이트할 때 온라인 경기를 새 서버로 넘기기. Render는 새 서버를 켜고 손님을 그쪽으로 돌리면서 옛 서버에 끄라는 신호(SIGTERM)를 보낸다.
// 옛 서버: 신호를 받자마자 방을 통째로 저장소(handoff 표)에 적고 화면에 옮겨 가라고(mv) 한다. 새 서버: 그 줄을 가져가 멈춘 데서 이어 돌린다.
// 무료 요금제에서는 손님이 새 서버로 넘어가는 순간 옛 서버가 답을 멈춘다(2026-12-24에 잼). 그래서 라운드가 끝나기를 기다리지 않고 바로 넘기고, 화면은 라운드가 끝난 뒤에 바꾼다.
const v8 = require('v8');
const TABLE = 'CREATE TABLE IF NOT EXISTS handoff (k text PRIMARY KEY, s bytea NOT NULL, at timestamptz NOT NULL DEFAULT now())';
const handStore = q => ({
  putRoom: (k, s) => q('INSERT INTO handoff (k, s) VALUES ($1, $2) ON CONFLICT (k) DO UPDATE SET s = excluded.s, at = now()', [k, s]),
  takeRooms: async () => (await q("DELETE FROM handoff RETURNING k, s, at > now() - interval '3 minutes' AS ok")).rows.filter(r => r.ok), // 가져가면서 지운다: 두 서버가 같은 방을 맡지 않는다. 오래된 것은 버린다
});
// 로그인 열쇠(tok)는 적지 않는다. JSON 대신 v8: Infinity와, 여러 곳에서 함께 가리키는 것을 그대로 둔다
function pack(s, now) {
  const toks = Object.values(s.pl).filter(p => p.tok).map(p => { const t = p.tok; delete p.tok; return [p, t]; });
  try { return v8.serialize({ s, at: now }); } finally { for (const [p, t] of toks) p.tok = t; }
}
function unpack(b, now) { // 옮기는 동안 흐른 시간만큼 방 안의 모든 시각을 민다: 남은 시간이 그대로다. gid와 id는 시각처럼 생긴 번호라 두어야 한다
  const { s, at } = v8.deserialize(b), seen = new Set();
  (function walk(o) { seen.add(o); for (const k in o) { const v = o[k]; if (typeof v === 'number') { if (v > 1e12 && v < 1e13 && k !== 'gid' && k !== 'id') o[k] = v + now - at; } else if (v && typeof v === 'object' && !seen.has(v)) walk(v); } })(s);
  for (const p of Object.values(s.pl)) if (!p.bot) p.seen = now;
  return s;
}
module.exports = { TABLE, handStore, pack, unpack };
