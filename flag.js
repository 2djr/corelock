// 우리 반이 그린 깃발: 6-2와 5-2 학생이 자기 반 깃발(가로 50칸, 세로 35칸)을 함께 칠하고, 관리자가 완성을 누르면 모든 경기장에 걸린다. 화면은 src/flag.js, 주소는 /api/flag 하나
// 로그인 열쇠(tok)가 없으면 걸린 깃발만 준다. 로그인 아이디는 관리자에게만 보인다. 다 그리기 전에는 다른 반 깃발을 볼 수 없다. 한 사람은 25구역 가운데 하나를 골라 그 안에만 칠한다
const W = 50, H = 35, N = W * H, ZX = 10, ZY = 7, ZONES = N / ZX / ZY, zoneOf = i => Math.floor(i / W / ZY) * (W / ZX) + Math.floor(i % W / ZX), COLORS = 16, INK = 64, FILL = 1000, CLASSES = ['6-2', '5-2']; // INK: 모아 둘 수 있는 물감(한 칸에 하나), FILL: 물감 하나가 다시 차는 시간(ms)
const TABLE = `CREATE TABLE IF NOT EXISTS flags (f text PRIMARY KEY, hung boolean NOT NULL DEFAULT false); CREATE TABLE IF NOT EXISTS flagers (id text PRIMARY KEY, f text NOT NULL, no boolean NOT NULL DEFAULT false); ALTER TABLE flagers ADD COLUMN IF NOT EXISTS z smallint;
CREATE TABLE IF NOT EXISTS flagpx (f text, i integer, c smallint NOT NULL, who text NOT NULL, pc smallint NOT NULL DEFAULT 0, pw text NOT NULL DEFAULT '', at timestamptz NOT NULL DEFAULT clock_timestamp(), PRIMARY KEY (f, i))`; // pc, pw: 그 칸을 다른 사람이 칠하기 전의 색과 사람. 되돌릴 때 쓴다
// 저장소의 칸 번호: 처음(2026-12-29)에는 가로 48칸, 세로 32칸이었다. 그때 칠한 그림을 옮기지 않고 살리려고, 가운데 48x32칸은 그때 번호를 그대로 쓰고 새로 생긴 가장자리는 1536번 뒤에 둔다
const OLD = 48, keyOf = i => { const x = i % W - 1, y = Math.floor(i / W) - 1; return x >= 0 && x < OLD && y >= 0 && y < 32 ? y * OLD + x : OLD * 32 + i; }, cellOf = k => k < OLD * 32 ? (Math.floor(k / OLD) + 1) * W + k % OLD + 1 : k - OLD * 32, cells = r => r.rows.map(o => ({ ...o, i: cellOf(o.i) }));
const OUT = 'RETURNING i, c, who, extract(epoch from at)::float8 AS t';
const flagStore = q => ({
  flagHung: async () => (await q('SELECT f FROM flags WHERE hung', [])).rows.map(r => r.f),
  hangFlag: (f, on) => q('INSERT INTO flags (f, hung) VALUES ($1, $2) ON CONFLICT (f) DO UPDATE SET hung = excluded.hung', [f, on]),
  flager: async id => (await q('SELECT f, no FROM flagers WHERE id = $1', [id])).rows[0],
  setFlager: (id, f) => q('INSERT INTO flagers (id, f) VALUES ($1, $2) ON CONFLICT (id) DO UPDATE SET f = excluded.f, z = NULL', [id, f]),
  zones: async f => (await q('SELECT id, z FROM flagers WHERE f = $1 AND z IS NOT NULL', [f])).rows,
  setZone: (id, z) => q('UPDATE flagers SET z = $2 WHERE id = $1', [id, z]), // z: 0~24(A1~E5), 없으면 null
  freeZones: f => q('UPDATE flagers SET z = NULL WHERE f = $1', [f]),
  stopFlager: (id, no) => q('UPDATE flagers SET no = $2 WHERE id = $1', [id, no]),
  flagers: async f => (await q('SELECT g.id, g.no, p.nm FROM flagers g LEFT JOIN profiles p ON p.id = g.id WHERE g.f = $1', [f])).rows,
  flagPx: async (f, t) => cells(await q('SELECT i, c, who, extract(epoch from at)::float8 AS t FROM flagpx WHERE f = $1 AND at > to_timestamp($2)', [f, t])), // t: 이 때(초) 뒤에 바뀐 칸만
  paintFlag: async (f, who, px) => cells(await q(`INSERT INTO flagpx (f, i, c, who) SELECT $1, i, c, $2 FROM unnest($3::int[], $4::int[]) AS u(i, c) ORDER BY i ON CONFLICT (f, i) DO UPDATE SET pc = CASE WHEN flagpx.who = excluded.who THEN flagpx.pc ELSE flagpx.c END, pw = CASE WHEN flagpx.who = excluded.who THEN flagpx.pw ELSE flagpx.who END, c = excluded.c, who = excluded.who, at = clock_timestamp() ${OUT}`, [f, who, px.map(p => keyOf(p[0])), px.map(p => p[1])])),
  undoFlager: async (f, who) => cells(await q(`UPDATE flagpx SET c = pc, who = pw, pc = 0, pw = '', at = clock_timestamp() WHERE f = $1 AND who = $2 ${OUT}`, [f, who])),
  wipeFlag: async f => cells(await q(`UPDATE flagpx SET c = 0, who = '', pc = 0, pw = '', at = clock_timestamp() WHERE f = $1 ${OUT}`, [f])),
});
function flag(store, whois, isBoss, refuse, clock = Date.now) {
  const boot = Math.random().toString(36).slice(2, 10); // 이 서버의 이름. 서버가 바뀌면 화면이 가진 번호(r)는 쓸모없어 전체를 다시 준다
  const V = Object.fromEntries(CLASSES.map(f => [f, { px: Array.from({ length: N }, () => ({ c: 0, who: '', t: 0, r: 0 })), r: 0, t: 0, at: 0, z: new Map(), zAt: 0, pick: Promise.resolve() }])), ink = new Map(), known = new Map();
  let hung = [], hungAt = 0;
  function put(v, rows) { for (const { i, c, who, t } of rows) { const p = v.px[i]; if (p && t > p.t) Object.assign(p, { c, who, t, r: ++v.r }); if (t > v.t) v.t = t; } }
  // 저장소를 다시 읽는 것은 깃발마다 0.7초에 한 번뿐이라 한 반이 함께 봐도 가볍다. 늦게 끝난 저장을 놓치지 않게 5초를 겹쳐 읽는다
  const fresh = f => { const v = V[f], now = clock(); return v.busy || (now - v.at < 700 ? null : v.busy = store.flagPx(f, Math.max(0, v.t - 5)).then(rows => { put(v, rows); v.at = clock(); }).finally(() => { v.busy = null; })); };
  const zones = async (f, must) => { const v = V[f]; if (must || clock() - v.zAt > 5000) { const rows = await store.zones(f); v.z = new Map(rows.map(o => [o.id, o.z])); v.zAt = clock(); } return v.z; }; // 누가 어느 구역을 맡았나
  const freshHung = async () => { if (clock() - hungAt > 2000) { hungAt = clock(); try { hung = await store.flagHung(); } catch (e) { hungAt = 0; throw e; } } };
  const text = f => V[f].px.map(p => p.c.toString(16)).join('');
  const inkOf = id => { const now = clock(), o = ink.get(id) || { n: INK, at: now }, k = Math.floor((now - o.at) / FILL); o.n = Math.min(INK, o.n + k); o.at += k * FILL; if (o.n === INK) o.at = now; ink.set(id, o); return o; };
  async function person(tok) { // 1~2초마다 오는 물음이라 누구인지는 15초 동안 기억한다
    let o = known.get(tok); if (o && clock() - o.at < 15000) return o;
    const id = await whois(tok); if (!id) throw refuse(401, '다른 기기에서 로그인했거나 로그인이 끝났습니다.');
    if (known.size > 500) known.clear(); const g = await store.flager(id); o = { id, boss: isBoss(id), f: g?.f || null, no: !!g?.no, at: clock() }; known.set(tok, o); return o;
  }
  const forget = id => { for (const [k, o] of known) if (o.id === id) known.delete(k); };
  return {
    async flag(d) { // d: { tok, join: 반, f: 볼 반, b, r: 화면이 가진 판의 서버 이름과 번호, px: [[칸, 색]], z: 고른 구역, op, id: 관리자가 하는 일과 그 대상 }
      await freshHung(); const hang = async () => { await Promise.all(hung.map(fresh)); return Object.fromEntries(hung.map(f => [f, text(f)])); };
      if (!d.tok) return { hung: await hang() };
      let me = await person(String(d.tok)); const sum = (f, id) => V[f].px.reduce((n, p) => n + (p.who === id), 0), sumZ = (f, id, z) => V[f].px.reduce((n, p, i) => n + (p.who === id && zoneOf(i) === z), 0);
      if (CLASSES.includes(d.join) && d.join !== me.f && !me.boss) {
        if (me.f) { await fresh(me.f); if (me.no || sum(me.f, me.id)) throw refuse(403, '이미 칠한 뒤에는 반을 바꿀 수 없습니다.'); }
        await store.setFlager(me.id, d.join); forget(me.id); me = await person(String(d.tok));
      }
      const f = CLASSES.includes(d.f) && (me.boss || d.f === me.f || hung.includes(d.f)) ? d.f : me.f || (me.boss ? CLASSES[0] : null), out = { me: me.f, boss: me.boss || undefined, done: hung };
      if (!f) return out;
      if (d.op) {
        if (!me.boss) throw refuse(403, '관리자만 할 수 있습니다.'); const id = String(d.id || '');
        if (d.op === 'hang' || d.op === 'open') { await store.hangFlag(f, d.op === 'hang'); hung = out.done = await store.flagHung(); hungAt = clock(); }
        else if (d.op === 'undo') put(V[f], await store.undoFlager(f, id)); else if (d.op === 'wipe') { put(V[f], await store.wipeFlag(f)); await store.freeZones(f); await zones(f, true); }
        else if (d.op === 'zone') { if ((await store.flager(id))?.f === f) await store.setZone(id, null); await zones(f, true); } // 칠한 것은 두고 구역만 다시 고르게
        else if (d.op === 'stop' || d.op === 'free') { await store.stopFlager(id, d.op === 'stop'); forget(id); }
      }
      await fresh(f); const v = V[f], o = inkOf(me.id), mine = !me.boss && f === me.f; let again = false;
      if (mine && !me.no && !hung.includes(f) && Number.isInteger(d.z) && d.z >= 0 && d.z < ZONES) await (v.pick = v.pick.catch(() => {}).then(async () => { // 한 명씩 차례로: 동시에 눌러도 한 구역에 두 명이 들어가지 않는다
        const all = await zones(f, true), was = all.get(me.id); if (was === d.z) return;
        if (was != null && sumZ(f, me.id, was)) throw refuse(403, '이미 칠한 뒤에는 구역을 바꿀 수 없습니다. 선생님께 말해 주세요.');
        const taken = new Set([...all].filter(([id]) => id !== me.id).map(o => o[1])); if (taken.has(d.z) && taken.size < ZONES) throw refuse(409, '다른 친구가 맡은 구역입니다. 빈 구역을 골라 주세요.'); // 25곳이 모두 차면 함께 맡을 수 있다
        await store.setZone(me.id, d.z); await zones(f, true);
      }));
      const zs = await zones(f), z = mine ? zs.get(me.id) : undefined;
      if (Array.isArray(d.px) && d.px.length && d.w === W) { // w: 화면이 아는 가로 칸 수. 크기가 바뀌기 전에 켜 둔 화면이 엉뚱한 칸을 칠하지 않게
        const all = new Map(d.px.slice(0, 300).filter(p => Array.isArray(p) && Number.isInteger(p[0]) && p[0] >= 0 && p[0] < N && Number.isInteger(p[1]) && p[1] >= 0 && p[1] < COLORS)), want = [...all].filter(([i, c]) => v.px[i].c !== c);
        const ok = !me.boss && (f !== me.f || me.no) || hung.includes(f) ? [] : me.boss ? want : want.filter(([i]) => zoneOf(i) === z).slice(0, o.n);
        if (!me.boss) o.n -= ok.length; again = ok.length < want.length; // 못 칠한 칸이 있으면 화면을 서버의 것으로 되돌린다
        if (ok.length) try { put(v, await store.paintFlag(f, me.id, ok)); } catch (e) { if (!me.boss) o.n += ok.length; throw e; }
      }
      Object.assign(out, { f, no: me.no || undefined, b: boot, r: v.r, ink: me.boss ? INK : o.n, n: new Set(v.px.map(p => p.who).filter(Boolean)).size, k: sum(f, me.id), z, zk: z == null ? undefined : sumZ(f, me.id, z), zs: [...new Set([...zs].filter(([id]) => id !== me.id).map(o => o[1]))] });
      if (again || d.b !== boot || !(d.r >= 0 && d.r <= v.r)) out.s = text(f); else { const ch = []; v.px.forEach((p, i) => { if (p.r > d.r) ch.push([i, p.c]); }); if (ch.length) out.d = ch; }
      if (me.boss && d.who) out.ppl = (await store.flagers(f)).map(g => ({ id: g.id, nm: g.nm || g.id, no: g.no, k: sum(f, g.id), z: zs.get(g.id) })).sort((a, b) => b.k - a.k);
      return out;
    },
  };
}
module.exports = { flag, flagStore, TABLE, W, H, COLORS, INK, CLASSES, keyOf, cellOf, ZX, ZY, zoneOf };
