// 대회 상품: 챔피언 권총은 우승팀, 싱크 검은 팀에 든 참가자 모두. 관리자가 대회방에서 "상품 주기"를 눌러야 나가므로 연습 대회에서는 나가지 않는다
// 우승 배너와 칭호는 권총, 참가 배너와 칭호는 검을 받으면 저절로 열린다(cards.js의 prize)
// 누가 받았는지는 화면이 덮어쓸 수 있는 bag이 아니라 prizes 표에만 적는다. 표에 없는 사람은 화면을 고쳐도 끼울 수 없다(rules.js wears)
const { kin } = require('./shop');
const CHAMP = '65pistol', ALL = '66knife';
// 6-2 vs 5-2 반 대항전(2027-01-04): 참가 권총, 승리 돌격소총, 패배 칼. 배너와 칭호도 함께 열린다. 팀 대진표가 없는 경기라 아이디로 직접 준다
const DUEL = '95pistol', TRIUMPH = '96rifle', AGAIN = '97knife', CLASS = [DUEL, TRIUMPH, AGAIN], KEYS = [CHAMP, ALL, ...CLASS];
const PAPER = { cd: { 301: CHAMP, 302: ALL, 303: DUEL, 304: TRIUMPH, 305: AGAIN }, tt: { 911: ALL, 912: CHAMP, 913: DUEL, 914: TRIUMPH, 915: AGAIN } }; // 상품을 받아야 끼울 수 있는 배너와 칭호. 번호는 rules.js의 CUP_PAPER와 같다(test.js)
const ZERO = '83sniper', WINS = 10, END = '2026-12-30'; // 시즌 보상 제로: 시즌이 끝나기 전(한국 시간 END 0시 전)에 시즌 1의 승리 수(WON)가 WINS면 prizes 표에 저절로 적힌다. 끝난 뒤에는 새로 적지 않고, 적힌 사람은 계속 가진다. END는 화면의 SKINS till 다음 날이다(test.js)
const INVERSE = '84shotgun', DUSK = '85lmg', BREATH = '86rifle', HANDGUN = '94dmr', SEASON = [ZERO, INVERSE, DUSK, BREATH, HANDGUN]; // 시즌 2부터의 마지막 보상은 pass.js가 적는다
const WON = '(SELECT id, w FROM stats UNION ALL SELECT id, w FROM pass WHERE sn = 0) z'; // 시즌 1의 승리: 순위표 + AI를 이긴 수(pass 표의 sn 0, pass.js addAi)
const earn = who => `INSERT INTO prizes (id, k) SELECT id, '${ZERO}' FROM ${WON} WHERE ${who} AND now() < '${END}T00:00:00+09:00' GROUP BY id HAVING sum(w) >= ${WINS} ON CONFLICT DO NOTHING`, SEAL = earn('true'); // SEAL: 서버가 켜질 때 이미 WINS승인 사람을 모두 적는다
// 졸업(93번): 요청한 사람 가운데 관리자가 허락한 사람만 받는다. prizes 표에 'ask93'이면 기다리는 중, '93'이면 허락받아 마크스맨 반자동 저격총을 가진 것
const GRAD = ['93dmr'];
const HELD = [...KEYS, ...SEASON, ...GRAD]; // prizes 표에만 있는 상품 모두
const CLASS_OPEN = '2027-01-04'; // 반 대항전 날. 이날 0시 전에는 관리자도 못 준다
const OPEN = '2026-12-28'; // 대회 날. 한국 시간으로 이날 0시부터 저절로 줄 수 있다. 화면의 SKINS from과 같아야 한다(test.js)
const TABLE = 'CREATE TABLE IF NOT EXISTS prizes (id text NOT NULL, k text NOT NULL, cup bigint NOT NULL DEFAULT 0, at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (id, k))';
const prizeStore = q => ({
  prizesOf: async id => (await q(`WITH z AS (${earn('id = $1')} RETURNING k) SELECT k FROM prizes WHERE id = $1 UNION SELECT k FROM z ORDER BY k`, [id])).rows.flatMap(r => r.k === '93' ? GRAD : r.k === 'ask93' ? [] : [r.k]),
  grads: async id => (await q(`SELECT z.id, z.k, p.nm FROM prizes z LEFT JOIN profiles p ON p.id = z.id WHERE z.k IN ('93', 'ask93')${id ? ' AND z.id = $1' : ''} ORDER BY z.at`, id ? [id] : [])).rows, // nm: 친구 창에서 쓰는 이름
  prizes: async () => (await q(`SELECT id, k, cup::float8 AS cup FROM prizes WHERE k NOT IN ('${[...SEASON, '93', 'ask93'].join("', '")}') ORDER BY cup DESC, k, id`)).rows,
  addPrize: (id, k, cup) => q('INSERT INTO prizes (id, k, cup) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING', [id, k, cup]),
  dropPrize: (id, k) => q('DELETE FROM prizes WHERE id = $1 AND k = $2', [id, k]),
});
// 저장된 bag에 받은 상품을 얹는다. 안 받은 상품을 끼우고 있으면 뺀다
function withPrizes(bag, won) {
  for (const k of won) bag.own[k] = 1;
  for (const w in bag.eq) if (HELD.includes(bag.eq[w] + kin(w)) && !won.includes(bag.eq[w] + kin(w))) delete bag.eq[w];
  for (const f in PAPER) if (PAPER[f][bag[f]] && !won.includes(PAPER[f][bag[f]])) bag[f] = 1;
  return bag;
}
const due = (c, m) => m.tm < 0 || !m.acct ? [] : m.tm === c.paid ? [ALL, CHAMP] : [ALL];

function prizes(store, whois, live, refuse, now = Date.now) {
  const soon = () => now() < Date.parse(OPEN + 'T00:00:00+09:00');
  const tell = async id => live.won(id, await store.prizesOf(id));
  async function settle(q = live.cup()) { // 상품을 준 뒤에 로그인한 참가자도 받는다. 서버가 몇 초마다 부른다
    if (soon() || !q || q.c.paid == null || q.c.paid !== q.champ) return;
    for (const m of q.c.men) { const ks = due(q.c, m), had = m.got || 0; if (ks.length <= had) continue;
      m.got = ks.length; try { for (const k of ks) await store.addPrize(m.acct, k, q.c.id); await tell(m.acct); } catch (e) { m.got = had; throw e; } }
  }
  const drop = async rows => { for (const r of rows) await store.dropPrize(r.id, r.k); for (const id of new Set(rows.map(r => r.id))) await tell(id); };
  async function grad(d) { // 졸업: my 내 상태(관리자에게는 모두의 목록), ask 요청, ok 허락, no 거절(다시 요청할 수 있다), back 거두기
    const me = await whois(d.tok), boss = !!me && me === live.boss; if (!me) throw refuse(401, '로그인하면 요청할 수 있습니다.');
    if (d.op !== 'my' && !live.grad()) throw refuse(403, '아직 열리지 않았습니다.');
    if (d.op === 'ask') { if (!(await store.grads(me)).length) await store.addPrize(me, 'ask93', 0); }
    else if (d.op !== 'my') {
      if (!boss) throw refuse(403, '관리자만 할 수 있습니다.');
      const id = String(d.id || ''), has = (await store.grads(id)).map(r => r.k); if (!has.includes(d.op === 'back' ? '93' : 'ask93')) throw refuse(400, '이미 처리한 요청입니다.');
      if (d.op === 'ok') await store.addPrize(id, '93', 0); await store.dropPrize(id, d.op === 'back' ? '93' : 'ask93'); if (d.op !== 'no') await tell(id);
    }
    const mine = (await store.grads(me)).map(r => r.k); return { st: mine.includes('93') ? 'ok' : mine.length ? 'ask' : '', ...boss && { list: await store.grads() } };
  }
  return {
    settle, wonOf: id => store.prizesOf(id),
    async prize(d) {
      if (['my', 'ask', 'ok', 'no', 'back'].includes(d.op)) return grad(d);
      if (await whois(d.tok) !== live.boss) throw refuse(403, '대회 관리자만 할 수 있습니다.');
      if (soon() && (d.op === 'pay' || d.op === 'give')) throw refuse(400, '대회 상품은 12월 28일부터 줄 수 있습니다.');
      const q = live.cup();
      if (d.op === 'pay') {
        if (!q || q.champ == null) throw refuse(400, '우승팀이 정해진 뒤에 줄 수 있습니다.');
        q.c.paid = q.champ; for (const m of q.c.men) m.got = 0;
        const keep = new Set(q.c.men.flatMap(m => due(q.c, m).map(k => m.acct + ' ' + k)));
        await drop((await store.prizes()).filter(r => r.cup === q.c.id && !keep.has(r.id + ' ' + r.k))); await settle(q); // 결과를 고쳐 다시 주면 앞의 것은 거둔다
      } else if (d.op === 'undo') {
        const cup = +d.cup; if (!(cup > 0)) throw refuse(400, '잘못된 요청입니다.');
        if (q && q.c.id === cup) { q.c.paid = null; for (const m of q.c.men) m.got = 0; }
        await drop((await store.prizes()).filter(r => r.cup === cup));
      } else if (d.op === 'give' || d.op === 'take') {
        const id = String(d.id || '').normalize('NFC').trim().toLowerCase(); if (!KEYS.includes(d.k)) throw refuse(400, '잘못된 요청입니다.');
        if (d.op === 'give' && CLASS.includes(d.k) && now() < Date.parse(CLASS_OPEN + 'T00:00:00+09:00')) throw refuse(400, '반 대항전 상품은 1월 4일부터 줄 수 있습니다.');
        if (d.op === 'take') await drop([{ id, k: d.k }]);
        else { if (!await store.byId(id)) throw refuse(400, '없는 아이디입니다: ' + id.slice(0, 12)); await store.addPrize(id, d.k, 0); await tell(id); }
      }
      return { rows: await store.prizes() };
    },
  };
}
module.exports = { prizes, prizeStore, withPrizes, TABLE, SEAL, KEYS, HELD, CHAMP, ALL, CLASS, CLASS_OPEN, SEASON, GRAD, OPEN, ZERO, INVERSE, DUSK, BREATH, HANDGUN, WINS, END, WON };
