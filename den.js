// 내 방: 얻은 총과 트로피를 진열하면 친구와 같은 클랜 사람이 구경 온다. 화면은 public/den.js, 주소는 /api/den 하나
// d.code가 있으면 그 사람의 방을 보기만 하고, 없으면 내 방. 내 방에 d.v를 보내면 저장한다. 로그인 아이디는 내보내지 않는다(social.js와 같다)
const S = require('./shop'), P = require('./prize');
const SLOTS = 6, THEMES = 4; // 총 여섯 자리, 트로피 여섯 자리, 방 분위기의 수(public/den.js의 THEMES와 같다. test.js가 본다)
const TABLE = 'CREATE TABLE IF NOT EXISTS dens (id text PRIMARY KEY, v jsonb NOT NULL)';
const denStore = q => ({
  denOf: async id => (await q('SELECT v FROM dens WHERE id = $1', [id])).rows[0]?.v,
  setDen: (id, v) => q('INSERT INTO dens (id, v) VALUES ($1, $2) ON CONFLICT (id) DO UPDATE SET v = excluded.v', [id, JSON.stringify(v)]),
});
const row = (a, ok) => Array.from({ length: SLOTS }, (_, i) => Array.isArray(a) && typeof a[i] === 'string' && ok(a[i]) && a.indexOf(a[i]) === i ? a[i] : null); // 같은 것을 두 자리에 놓을 수 없다
// 가진 것만 남긴다. 저장할 때도 볼 때도 거르므로, 거둔 상품이나 없앤 스킨은 진열장에서 저절로 빠진다
const tidy = (v, bag) => ({ g: row(v.g, k => Object.hasOwn(bag.own, k)), t: row(v.t, k => /^[a-z]{1,8}$/.test(k)), ch: S.CHARS.includes(v.ch) && (S.FREE_CHARS.includes(v.ch) || Object.hasOwn(bag.ch, v.ch)) ? v.ch : S.FREE_CHARS[0], th: Number.isInteger(v.th) && v.th >= 0 && v.th < THEMES ? v.th : 0 });
// bagOf(id): 받은 상품까지 얹은 bag
function den(store, whois, bagOf, refuse) {
  const near = async (me, code) => { // 구경할 수 있는 사람: 친구와 같은 클랜 사람. 그 밖에는 코드가 있는지조차 알려 주지 않는다
    const o = await store.byCode(String(code).trim().toUpperCase()), p = o && await store.prof(me);
    if (!p || o.id !== me && !(p.clan && p.clan === o.clan) && !(await store.links(me)).some(l => l.id === o.id && l.st === 1)) throw refuse(403, '친구나 같은 클랜 사람의 방만 구경할 수 있습니다.');
    return o.id;
  };
  return {
    async den(d) {
      const me = await whois(d.tok); if (!me) throw refuse(401, '다른 기기에서 로그인했거나 로그인이 끝났습니다.');
      const id = d.code ? await near(me, d.code) : me, bag = await bagOf(id);
      if (id === me && !d.code && d.v && typeof d.v === 'object') { await store.setDen(me, tidy(d.v, bag)); return {}; }
      const [saved, rows, rk, p] = await Promise.all([store.denOf(id), store.stats(id), store.rankOf(id), store.prof(id)]), sum = k => rows.reduce((n, r) => n + r[k], 0), own = Object.keys(bag.own), lack = S.lack(bag, S.stat(rows));
      const worn = [...new Set(Object.entries(bag.eq).map(([w, k]) => k + S.kin(w)))].sort((a, b) => S.SKINS[parseInt(b) - 1].t - S.SKINS[parseInt(a) - 1].t); // 아직 꾸미지 않은 방에는 끼운 스킨을 건다
      return { nm: p?.nm || '', mine: id === me, new: !saved, ...tidy(saved || { g: worn }, bag), cd: lack['c' + bag.cd] ? 1 : bag.cd, tt: lack['t' + bag.tt] ? 1 : bag.tt,
        // 트로피를 정하는 기록. 전적은 서버가 센 것, 에이스와 클러치는 도전 과제에서 센 것이다
        rec: { w: sum('w'), k: sum('k'), a: sum('a'), pt: Math.max(0, ...rows.map(r => r.pt)), rt: rk?.g ? rk.rt : 0, cl: bag.n.cl || 0, mv: bag.n.mv || 0, sk: own.length, sn: P.SEASON.filter(k => bag.own[k]).length, cup: bag.own[P.CHAMP] ? 2 : bag.own[P.ALL] ? 1 : 0 } };
    },
  };
}
module.exports = { den, denStore, TABLE, SLOTS, THEMES };
