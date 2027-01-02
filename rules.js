// 코어록 (CORELOCK) 게임 규칙. server.js가 불러서 쓴다.
// 이동과 사격은 각자 브라우저에서 계산하고, 여기서는 방 상태(팀, 체력, 라운드, 스킬)를 모아서 나눠 준다.

// 관리자가 보낸 것임을 step()에 알리는 말. server.js는 화면이 보낸 것을 버리고 대회 방의 관리자에게만 스스로 붙인다 (구글 Apps Script 버전만 암호로 쓴다)
var ADMIN_KEY = '1234';
// 맵별 시작 위치 [x, y, 바라보는 방향]. 벽과 거점 모양은 index.html의 MAPS에 있다.
var MAPS = {
  depot:  { atk: [312, 702, 0], def: [2808, 702, Math.PI] },
  cross:  { atk: [234, 741, 0], def: [2847, 741, Math.PI] },
  garden: { atk: [1560, 1521, -Math.PI / 2], def: [1560, 117, Math.PI / 2] },
  harbor: { atk: [312, 1014, 0], def: [3120, 1014, Math.PI] },
  summit: { atk: [1716, 1846, -Math.PI / 2], def: [1716, 130, Math.PI / 2] },
  mill: { atk: [234, 962, 0], def: [3198, 962, Math.PI] },
  park: { atk: [234, 962, 0], def: [3172, 962, Math.PI] },
  tower: { atk: [234, 962, 0], def: [3172, 962, Math.PI] },
  market: { atk: [1755, 1963, -Math.PI / 2], def: [1755, 169, Math.PI / 2] },
  isle: { atk: [234, 962, 0], def: [3302, 962, Math.PI] },
  well: { atk: [1716, 137, Math.PI / 2], def: [1716, 1996, -Math.PI / 2] },
  yard: { atk: [1716, 137, Math.PI / 2], def: [1716, 1996, -Math.PI / 2] }
};
Object.defineProperty(MAPS, 'arena', { value: { atk: [182, 688, 0], def: [780, 780, Math.PI] } }); // 클랜 보스전의 경기장: 이름으로만 찾아지고 맵 목록(고르기, 랜덤, 점검)에는 안 나온다
var LINE = 5000; // 첫 라운드 앞에 두 팀의 카드를 보여 주는 시간
var WIN = 6, SWAP = 5, MAXTEAM = 5, PREP = 9000, PREP1 = 12000, PLAN_MAX = 6, PLAN_PTS = 24, SKILL_CR = 200;
function prepMs(s) { return s.qk ? QK.PREP + (s.rd ? 0 : LINE) : s.rd ? PREP : PREP1 + LINE; } // 첫 라운드는 길게 둔다: 느린 기기가 이때 총과 캐릭터를 미리 굽는다
// 총: 가격과 한 발(산탄총은 탄알 하나)당 피해. 연사 속도 등 나머지 성능은 index.html의 WEAPONS에 있다.
// mag = 탄창, rl = 장전하는 초 (index.html의 WEAPONS와 같다). per = 1초에 인정하는 최대 명중 수(연사 2배 스킬까지 감안), range = 사거리. 이보다 빠르거나 먼 명중은 무시한다.
var WEAPONS = { pistol: { mag: 12, rl: 1.4, price: 0, dmg: 26, per: 7, range: 1000 },
  // fo = [거리, 배수]: 그 거리보다 멀면 피해가 줄어든다. wall = 방벽에 주는 피해 배수
  burst: { mag: 18, rl: 1.6, price: 500, dmg: 16, per: 10, range: 800, fo: [500, 0.7] }, magnum: { mag: 6, rl: 2.2, price: 900, dmg: 55, per: 3, range: 1200, fo: [700, 0.6] }, carbine: { mag: 25, rl: 1.7, price: 2050, dmg: 27, per: 22, range: 1000, fo: [600, 0.7] },
  dmr: { mag: 10, rl: 2.2, price: 3200, dmg: 60, per: 5, range: 1600 }, lmg: { mag: 60, rl: 3.6, price: 3600, dmg: 30, per: 22, range: 1200, wall: 2 },
  smg: { mag: 30, rl: 1.8, price: 1600, dmg: 17, per: 28, range: 800 }, shotgun: { mag: 5, rl: 2.2, price: 1850, dmg: 19, per: 20, range: 450, n: 8, fo: [150, 0.7] }, rifle: { mag: 25, rl: 2.0, price: 2900, dmg: 34, per: 20, range: 1200 }, sniper: { mag: 5, rl: 2.6, price: 5000, dmg: 120, per: 2, range: 1800 },
  // 같은 종류의 두 번째 총: 이름은 짝이 되는 총에 b를 붙인다. n = 한 발에 나가는 탄알
  smgb: { mag: 24, rl: 2.0, price: 1100, dmg: 20, per: 20, range: 1000, fo: [650, 0.75] }, shotgunb: { mag: 7, rl: 2.6, price: 2200, dmg: 9, per: 40, range: 400, n: 6 }, rifleb: { mag: 30, rl: 2.2, price: 2900, dmg: 29, per: 22, range: 1200, fo: [600, 0.7] },
  lmgb: { mag: 45, rl: 3.0, price: 1600, dmg: 21, per: 22, range: 1000, fo: [500, 0.75], wall: 1.5 }, sniperb: { mag: 5, rl: 2.4, price: 950, dmg: 80, per: 3, range: 1500 } };
var TWIN = { smgb: 'smg', shotgunb: 'shotgun', rifleb: 'rifle', lmgb: 'lmg', sniperb: 'sniper' }; // 두 번째 총의 짝. 스킨은 짝이 되는 총의 것을 함께 쓰고, 둘에 같은 스킨은 못 끼운다
function kin(w) { return TWIN[w] || w; }
var PARTS = { head: 2.5, body: 1, legs: 0.75 }; // 맞은 부위별 피해 배수
// 방탄복: 수치만큼 피해를 체력 대신 받는다. 죽으면 사라진다. 방벽 내구도: 이만큼 총에 맞으면 깨진다.
var ARMOR = { vest1: { price: 400, ar: 25 }, vest2: { price: 1000, ar: 50 } }, WALL_HP = 250;
var START_CR = 800, WIN_CR = 3000, LOSE_CR = 1900, KILL_CR = 200, MAX_CR = 9000, LOSE_STREAK = 500, PLANT_CR = 300, SAVE_CR = 1000, OT_CR = 5000; // 2연패 +500, 3연패부터 +1000. 설치하면 공격팀 모두 +300. SAVE_CR: 살아서 진 사람(설치 못 한 공격, 폭발을 못 막은 수비). OT_CR: 연장전 라운드마다
function loseCr(n) { return LOSE_CR + Math.min(2, n - 1) * LOSE_STREAK; } // n번째로 연달아 진 팀이 받는 크레딧
var BOUNTY = { from: 3, cr: 100, max: 800 }; // 현상금: 안 쓰러지고 3명째부터, 쓰러뜨린 수 × 100
function bounty(s, p) { return !s.calm && !s.qk && p.run >= BOUNTY.from ? Math.min(BOUNTY.max, p.run * BOUNTY.cr) : 0; } // p를 쓰러뜨린 상대가 더 받는 크레딧. 튜토리얼과 스토리 모드(calm)에는 없다
function freshAt(rd) { return rd === SWAP || rd >= 2 * SWAP; } // 공수가 바뀌는 라운드와 연장전 라운드는 크레딧, 총, 방탄복, 산 스킬이 처음으로 돌아간다
function fresh(s) { s.ls = [0, 0]; for (var i in s.pl) { var p = s.pl[i]; p.cr = s.rd >= 2 * SWAP ? OT_CR : START_CR; p.w = 'pistol'; p.wk = p.o = null; p.ar = 0; p.sk = p.loot = null; p.run = 0; } }
var CD_OK = { bolt: '볼트', haze: '헤이즈', lumi: '루미', sona: '소나', gard: '가드', ember: '엠버', mist: '미스트', scout: '스카우트', keel: '킬', chime: '차임', frost: '프로스트', spark: '스파크', iron: '아이언', veil: '베일', arc: '아크', fuse: '퓨즈', warden: '워든', howser: '하우저', mirror: '미러', hawk: '호크', grav: '그래비', blink: '블링크', moth: '모스', ink: '잉크', ratchet: '래칫', kiln: '킬른', spindle: '스핀들', nacre: '네이커', tally: '탤리', pleat: '플리트', zero: '제로', haru: '하루', ferro: '페로', ordo: '오르도', sumbi: '숨비', simji: '심지' , dan: '단', geumeum: '그믐', kael: '카엘', justia: '유스티아', tempo: '템포', ieum: '이음', volto: '볼토', peony: '피오니', tundra: '툰드라', lumen: '루멘', mint: '민트', vega: '베가', rivet: '리벳', morrow: '모로', echo: '에코', palette: '팔레트', rift: '리프트', solene: '솔렌', nix: '닉스', vanta: '반타', ciel: '시엘', anchor: '앵커', haven: '헤이븐', hanul: '한울 남매' , corvin: '코빈'}; // 앞 열 명은 처음부터 쓰는 캐릭터(index.html의 FREE_CHARS와 짝).  캐릭터 목록. 스킬 내용은 index.html의 CHARS
var ZERO_AT = typeof S2 !== 'undefined' && S2 ? 0 : Infinity; // 제로(시즌 2에서 3승하면 받는다)를 고를 수 있는 때. 화면은 시즌 2 스위치를, 서버는 prize.js END를 따른다(server.js)
var HARU_AT = typeof S3 !== 'undefined' && S3 ? 0 : Infinity; // 하루(시즌 3에서 3승): 서버는 pass.js의 시즌 3 시작을 따른다
var SUMBI_AT = typeof S4 !== 'undefined' && S4 ? 0 : Infinity; // 숨비(시즌 4에서 3승)
var SIMJI_AT = typeof S5 !== 'undefined' && S5 ? 0 : Infinity; // 심지(시즌 5에서 3승)
var TRY_OUT = []; // 계정에 받은 사람(p.ch)에게만 열 캐릭터. 여기, src/chars.js의 TRY_OUT, src/skins.js의 GIFT(99), public/cards.js의 opens(2099년)에 함께 넣고, 모두에게 열 때 함께 뺀다
function charOk(c, p) { return Object.prototype.hasOwnProperty.call(CD_OK, c) && (TRY_OUT.indexOf(c) < 0 && Date.now() >= ({ zero: ZERO_AT, haru: HARU_AT, sumbi: SUMBI_AT, simji: SIMJI_AT }[c] || 0) || !!(p && p.ch && p.ch[c])); } // p.ch: 계정이 가진 캐릭터(server.js가 적는다). 미리 받은 사람은 시즌 전에도 고른다
var ULT = 4; // 필살기 필요 점수(라운드마다 +1, 처치마다 +1, 구슬을 먹으면 +1)
var TEAM = ['레드', '블루'];
function teamN(s, t) { if (prOn(s) && s.ph !== 'over') return ['숨는 편', '술래 편'][t]; if (gtOn(s) && s.ph !== 'over') return ['사람', '괴물'][t]; if (bsOn(s)) return [s.raid.n, BS_NAME][t]; var two = s.cup && cupPair(s.cup, s.cup.now); return two ? s.cup.teams[two[t]] : TEAM[t] + ' 팀'; } // 대회에서는 팀 이름
// 맵의 벽 모양 { 맵: { walls: [[x, y, w, h]...], sites: [...] } }. 화면(index.html)의 MAPS를 server.js가 넣어 준다.
// 있으면 서버가 이동(벽 통과, 속도)과 사격(벽 뒤)을 검사하고 봇이 길을 찾는다. 없으면 그 검사만 건너뛴다.
var GEO = null, NAV = {};

// ---- 게임 규칙 (test.js로 점검) ----
function newRoom() {
  return { map: 'depot', ph: 'lobby', end: 0, sc: [0, 0], rd: 0, sp: 0, dev: null, msg: '', pl: {}, men: [[], []], sm: [], br: [], rv: [], zn: [], ev: [], feed: [], seq: 0, nid: 0 };
}
function atkTeam(s) { return s.rd < SWAP ? 0 : s.rd < 2 * SWAP ? 1 : s.rd % 2; } // 연장전(11라운드째부터)은 라운드마다 공수 교대
function teamOf(s, t) { var a = []; for (var i in s.pl) if (s.pl[i].t === t) a.push(s.pl[i]); return a; }
function say(s, text, now) { s.feed.push({ s: text, end: now + 5000 }); if (s.feed.length > 5) s.feed.shift(); }
function num(v) { return typeof v === 'number' && isFinite(v); }

// 총 스킨: 번호만 나눠 준다 (모양은 index.html의 SKINS). 주운 총은 원래 주인의 스킨 그대로다
var SKIN_GONE = [2, 3, 7, 23, 24, 26, 28, 32, 42, 43, 45, 46, 48, 49, 50, 54, 55, 57, 58]; // 없앤 스킨. 끼고 있던 사람은 기본 총이 된다
function skinNo(eq, w) { var k = eq && eq[w]; k = num(k) && k > 0 && k < 1000 ? Math.floor(k) : 0; return SKIN_GONE.indexOf(k) < 0 ? k : 0; }
function cardNo(n) { return num(n) && n > 0 && n < 2000 ? Math.floor(n) : 1; } // 프로필 카드와 칭호의 번호
function skinOf(p) { return gunSkin(p, [p.w, p.wk]); }
function gunSkin(p, g) { return g[1] && g[1][0] === g[0] ? g[1][1] : wears(p, g[0]); }
// 두 자루 들기: 주무기 한 칸(비어 있을 수 있음)과 권총 한 칸(비면 기본 권총). p.w와 p.wk는 언제나 손에 든 총이고, p.o = [총, 주운 스킨]은 넣어 둔 다른 칸의 총이다
function isSide(w) { return w === 'pistol' || w === 'burst' || w === 'magnum'; }
function stow(p) { return p.one ? null : p.o && isSide(p.o[0]) !== isSide(p.w) ? p.o : isSide(p.w) ? null : ['pistol', null]; }
function gunIn(p, side) { return isSide(p.w) === side ? [p.w, p.wk] : stow(p); }
function hasGun(p, w) { var g = gunIn(p, isSide(w)); return !!g && g[0] === w; }
function gunVer(p) { return p.gn ? p.gn[0] : 0; }
function gunNews(p, w, m, floor) { p.gn = [gunVer(p) + 1, m == null ? null : m, w || '', floor ? 1 : 0]; } // 서버가 총을 바꿨다고 화면에 알린다: [번호, 새 총에 남은 탄(null = 가득), 새 총, 바닥에서 주웠는지]
function swapGun(p) { var o = stow(p); if (!o) return; p.o = [p.w, p.wk]; p.w = o[0]; p.wk = o[1]; }
function giveGun(p, w, wk, m, floor) { // 종류에 맞는 칸에 넣는다. 그 칸의 총은 없어진다. 새 총을 손에 들지만, 주무기를 들고 있을 때 얻은 권총은 넣어 둔다
  var o = stow(p), g = [w, wk || null];
  if (isSide(p.w) !== isSide(w)) { if (isSide(w)) p.o = g; else { p.o = [p.w, p.wk]; p.w = w; p.wk = g[1]; } }
  else { p.o = o; p.w = w; p.wk = g[1]; }
  if (p.clip && p.clip.g) delete p.clip.g[w];
  gunNews(p, w, m, floor);
}
function loseGun(p, w) { // 그 칸을 비운다
  var o = stow(p);
  if (p.w !== w) { if (o && o[0] === w) p.o = isSide(w) ? ['pistol', null] : null; }
  else if (isSide(w)) { p.o = o; p.w = 'pistol'; p.wk = null; }
  else { p.w = o[0]; p.wk = o[1]; p.o = null; }
  gunNews(p);
}
function holdGun(p, w, v) { var o = stow(p); if (v === gunVer(p) && o && o[0] === w) swapGun(p); } // v: 화면이 마지막으로 들은 번호. 그 사이 서버가 총을 바꿨으면 무시하고, 화면이 서버를 따른다
function layGun(s, p, g, o) { if (s.qk) return; o.w = g[0]; o.k = gunSkin(p, g); (s.dr = s.dr || []).push(o); } // 바닥에 놓는다
var PRIZES = [65, 66, 83, 84, 85, 86, 93, 94, 95, 96, 97], LOCK_PRIZE = 0; // 대회 상품(챔피언 권총, 싱크 검)과 시즌 보상(제로, 인버스, 다시 흐르는 물결, 황제의 왼손, 심해왕의 삼지창), 반 대항전 상품(95~97). 진짜 서버는 LOCK_PRIZE를 켜고, 받은 계정(p.won)만 끼울 수 있다
function wears(p, w) { var k = (p.eq && p.eq[w]) || 0, g = k + kin(w); return LOCK_PRIZE && PRIZES.indexOf(k) >= 0 && (p.won || []).indexOf(g) < 0 || p.own && PRIZES.indexOf(k) < 0 && !p.own[g] ? 0 : k; } // p.own: 로그인한 사람이 가진 스킨(server.js가 적는다). 화면이 끼웠다고 해도 없으면 기본 총이다
var CUP_PAPER = { c301: '65pistol', c302: '66knife', c303: '95knife', c304: '96pistol', c305: '97pistol', t911: '66knife', t912: '65pistol', t913: '95knife', t914: '96pistol', t915: '97pistol' }; // 대회 배너와 칭호(cards.js의 prize): 그 상품을 받은 계정만 낄 수 있다
function paper(p, f, key) { var n = p[f] || 1; if (n === 1) return 1; var z = CUP_PAPER[key + n]; return p.no && p.no[key + n] || LOCK_PRIZE && z && (p.won || []).indexOf(z) < 0 ? 1 : n; } // 끼운 배너와 칭호. p.no: 코어로 사는 것 가운데 아직 안 산 것
var GROW = [83, 84, 85, 86, 94], ZERO_RESET = 'match'; // 시즌 총(제로, 인버스, 다시 흐르는 물결, 심해왕의 삼지창, 황제의 왼손): 이 총으로 쓰러뜨린 수만큼 총의 모습이 자란다. 수는 총마다 따로 센다(p.zk = { 스킨 번호: 수 }). 성능에는 쓰지 않는다. ZERO_RESET: 'match' 경기, 'round' 라운드, 'death' 쓰러질 때 처음으로
function tallyOf(p, k) { return k === REQUIEM ? p.rq || 0 : GROW.indexOf(k) >= 0 ? p.zk && p.zk[k] || 0 : 0; } // 이 스킨에 뜨는 킬수나 단계
var REQUIEM = 63; // 옆면에 누적 킬수가 뜨는 총. 이 총으로 쓰러뜨린 수만 센다
var WIN_CORE = 100, WIN_CORE_BOT = 20; // 경기(라운드가 아니라)를 이기면 받는 코어. 봇하고만 한 경기는 적게
// 도전 과제: 이번 경기에서 한 일을 사람마다 센다(이름의 뜻은 cards.js의 과제 표). 화면이 늘어난 만큼 계정(bag.n)에 더한다
function ct(s, p, k, n) { if (!p || p.bot || s.qk && !QK_CT[k]) return; if (!p.cnt || p.cnt.id !== s.gid) p.cnt = { id: s.gid }; p.cnt[k] = (p.cnt[k] || 0) + (n || 1); p.ctN = 1; }
// 한 사람이 창이나 계정 두 개로 양 팀에 들어가 코어를 불리지 못하게: 경기에 있던 사람을 팀마다 적어 두고, 끝날 때 정말 겨룬 경기인지 본다
// 인터넷 주소는 보지 않는다(학교에서는 여럿이 같은 주소를 쓴다). p.dev는 브라우저마다 하나인 번호
var PAIR_MAX = 3, PAIRS = { day: 0, n: {} }; // shortcut: 하루 횟수는 메모리에만 둬 서버가 다시 켜지면 0부터 센다. 그 틈을 쓰는 사람이 생기면 DB로 옮긴다
function sameMan(a, b) { return a.dev === b.dev || !!a.acct && a.acct === b.acct; }
function seat(s, r) { // r: 새로 시작하는 라운드면 1
  for (var i in s.pl) { var p = s.pl[i]; if (p.bot || p.t == null) continue;
    var me = { acct: p.acct, dev: p.dev || '#' + i, r: 0, n: 0 }, m = s.men[p.t].filter(function (o) { return sameMan(o, me); })[0]; if (!m) s.men[p.t].push(m = me);
    m.acct = p.acct || m.acct; m.r += r; m.n = Math.max(m.n, (p.sn || 0) + p.k); } }
function fought(m) { return m.n > 0 && m.n >= m.r; } // 라운드마다 한 발은 쐈나 (가만히 서서 져 주는 계정을 거른다)
function winCore(s, p, i, now) { // [코어, 줄어든 까닭: 1 같은 상대, 2 겨루지 않은 경기]
  if (!s.vs) return [WIN_CORE_BOT, s.cut ? 2 : 0];
  var me = { acct: p.acct, dev: p.dev || '#' + i }, foes = s.men[1 - p.t].filter(function (m) { return fought(m) && !sameMan(m, me); });
  if (!foes.length) return [WIN_CORE_BOT, 2]; if (foes.length > 1) return [WIN_CORE, 0];
  var day = Math.floor((now + 324e5) / 864e5), k = (me.acct || me.dev) + '>' + (foes[0].acct || ''); // 로그인하지 않은 상대는 모두 한 사람으로 센다
  if (PAIRS.day !== day) PAIRS = { day: day, n: {} };
  PAIRS.n[k] = (PAIRS.n[k] || 0) + 1; return PAIRS.n[k] > PAIR_MAX ? [WIN_CORE_BOT, 1] : [WIN_CORE, 0]; }
var POSE_MS = 5000, BOARD_MS = 8000; // 경기가 끝나면 이긴 팀의 승리 포즈, 그다음 점수판
function finish(s, w, why, now) {
  var best = null, i, p; seat(s, 0);
  s.cut = s.vs && !s.men[0].some(function (a) { return fought(a) && s.men[1].some(function (b) { return fought(b) && !sameMan(a, b); }); }); if (s.cut) s.vs = 0;
  for (i in s.pl) { p = s.pl[i]; if (p.t == null) continue;
    if (!best || p.k > best.k || p.k === best.k && ((p.as || 0) > (best.as || 0) || (p.as || 0) === (best.as || 0) && p.d < best.d)) best = p; // 화면의 bestOf와 같은 차례
    ct(s, p, 'g'); if (p.k >= 15) ct(s, p, 'bk'); if (p.t !== w) continue;
    if (!p.bot) { p.rc = winCore(s, p, i, now); if (s.qk) p.rc[0] /= 2; }
    ct(s, p, 'w'); ct(s, p, 'wm_' + s.map); ct(s, p, 'wc_' + p.c); if (!p.d) ct(s, p, 'nd');
    if (s.sc[w] >= WIN && !s.sc[1 - w]) ct(s, p, 'pw'); if (s.gap && s.gap[w] >= 3) ct(s, p, 'cb'); if (s.rd > 2 * SWAP) ct(s, p, 'ot'); }
  ct(s, best, 'mv');
  var two = s.cup && cupPair(s.cup, s.cup.now); if (two) cupWin(s.cup, s.cup.now, w, s.sc.slice()); // 대회: 대진표에 저절로 적는다
  s.ph = 'over'; s.end = now + (w < 0 ? 0 : POSE_MS) + BOARD_MS; s.win = w; s.msg = w < 0 ? '무승부!' : teamN(s, w) + ' 최종 승리!' + why; s.log = [s.sc[0], s.sc[1], TEAM[w]]; }

// 숙련도와 전적: 경기를 이기면 고른 캐릭터의 점수가 오른다. 전적(킬, 데스, 명중률)은 두 팀 모두 사람이 있던 경기만 센다
// 빈자리를 채운 AI와의 킬, 데스, 도움(p.ak, p.ad, p.aa)은 전적에서 뺀다. 경기 화면의 숫자(p.k, p.d, p.as)에는 그대로 있다
// p.acct(로그인한 아이디)는 server.js가 열쇠를 확인하고 적는다. 화면에는 보내지 않는다
var WIN_PT = 100, WIN_PT_BOT = 30;
function winPt(s, p) { return !s.qk && s.ph === 'over' && p.t === s.win ? (s.vs ? WIN_PT : WIN_PT_BOT) : 0; }
// pw: 시즌 패스에서 세는 승리. AI를 이긴 것도 세고, 같은 상대만 되풀이해 이긴 것, 한 사람이 양 팀에 들어간 것, AI 상대로 라운드마다 한 발도 안 쏜 것은 뺀다
function record(s, p) { return { id: p.acct, nm: p.n, ch: p.c, pt: winPt(s, p), g: 1, w: winPt(s, p) ? 1 : 0, pw: winPt(s, p) && p.rc && !p.rc[1] ? 1 : 0, k: p.k - (p.ak || 0), d: p.d - (p.ad || 0), a: (p.as || 0) - (p.aa || 0), sn: p.sn || 0, hn: p.hn || 0, ak: p.ak || 0 }; } // ak: 시즌 승리와 클랜 주간 과제는 AI를 잡은 것도 센다
function tally(s) { // 끝난 경기의 기록: 아이디와 캐릭터마다 한 줄. 중간에 나간 사람(s.gone)의 것도 들어가고, 나갔다 다시 온 사람은 합친다
  if (s.qk) return []; // 빠른 모드는 전적, 숙련도, 시즌 패스에 넣지 않는다
  var rows = {}, list = (s.gone || []).slice();
  for (var i in s.pl) if (s.pl[i].acct && s.pl[i].t != null) list.push(record(s, s.pl[i]));
  list.forEach(function (r) {
    if (!s.vs) r = { id: r.id, nm: r.nm, ch: r.ch, pt: r.pt, g: 0, w: 0, pw: r.pw && r.sn + r.k + r.ak >= s.sc[0] + s.sc[1] ? 1 : 0, k: 0, d: 0, a: 0, sn: 0, hn: 0, ak: 0 };
    var o = rows[r.id + '|' + r.ch]; if (!o) { rows[r.id + '|' + r.ch] = r; return; }
    ['k', 'd', 'a', 'sn', 'hn', 'ak'].forEach(function (f) { o[f] += r[f]; }); o.pt = Math.max(o.pt, r.pt); o.w = Math.max(o.w, r.w); o.pw = Math.max(o.pw, r.pw); o.nm = r.nm;
  });
  return Object.keys(rows).map(function (k) { return rows[k]; }).filter(function (r) { return r.g || r.pt; });
}

// 이긴 사람에게 줄 코어: 로그인한 계정마다 한 번(창 둘로 들어왔어도). 로그인하지 않은 사람 것은 화면이 rw를 보고 더한다
function payout(s) { var by = {}; for (var i in s.pl) { var p = s.pl[i]; if (p.acct && p.t === s.win && p.rc) by[p.acct] = Math.max(by[p.acct] || 0, p.rc[0]); } return by; }

// 라이벌: 지난 경기까지 나를 RIVAL번 넘게 쓰러뜨렸고 내가 아직 다 갚지 못한 상대. 이번 경기의 상대 팀에서 나를 가장 많이 쓰러뜨린 한 명만 정한다
// s.past: 지난 경기까지 { '이긴 아이디>진 아이디': 횟수 } (server.js가 경기를 시작할 때 저장소에서 읽는다), s.du: 이번 경기의 같은 표. 아이디는 화면에 보내지 않는다
var RIVAL = 5;
function duel(s, by, q) { if (s.qk || !by.acct || !q.acct || sameMan(by, q)) return; var k = by.acct + '>' + q.acct; s.du = s.du || {}; s.du[k] = (s.du[k] || 0) + 1; } // 한 사람이 창 둘로 들어온 것은 세지 않는다
function duels(s) { return Object.keys(s.du || {}).map(function (k) { return k.split('>').concat(s.du[k]); }); } // 끝난 경기에서 저장할 것: [이긴 아이디, 진 아이디, 횟수]
function rivalOf(s, p) { // [라이벌의 번호, 내가 쓰러뜨린 횟수, 내가 쓰러진 횟수]. 이번 경기까지 더한 값
  if (!s.past || !p.acct || p.t == null || s.ph === 'lobby') return; var top = 0, id, key = function (a, b) { return a.acct + '>' + b.acct; };
  for (var i in s.pl) { var q = s.pl[i], n = q.acct && q.t === 1 - p.t && s.past[key(q, p)] || 0; if (n >= RIVAL && n > (s.past[key(p, q)] || 0) && n > top) { top = n; id = i; } }
  if (!top) return; var f = s.pl[id], du = s.du || {}; return [id, (s.past[key(p, f)] || 0) + (du[key(p, f)] || 0), top + (du[key(f, p)] || 0)];
}

// 오늘의 퀘스트(daily.js)에 셀 것: 끝까지 있던 로그인한 사람이 이번 경기에서 한 일(ct). AI와 한 경기도 세지만, 한 사람이 양 팀에 들어간 경기(s.cut)와 라운드마다 한 발도 안 쏜 사람은 뺀다
function players(s) { // 아이디 -> 그 사람
  var by = {}; if (s.cut) return by;
  for (var i in s.pl) { var p = s.pl[i]; if (!p.acct || p.t == null || !p.cnt || p.cnt.id !== s.gid || (p.sn || 0) + p.k < (s.qk ? 5 : Math.max(1, s.sc[0] + s.sc[1]))) continue;
    if (!by[p.acct] || p.sn > by[p.acct].sn) by[p.acct] = p; } // 한 계정이 창 둘로 들어왔으면 하나만
  return by;
}
function daily(s) { var by = players(s); return Object.keys(by).map(function (k) { return { id: k, n: by[k].cnt }; }); }

// 주간 신문(weekly.js)에 실을 것: 두 팀 모두 사람인 경기만. x가 있는 줄은 장면이고, v는 얼마나 극적인가(종류가 달라도 견주어 가장 큰 것이 1면에 실린다)
// x: c 캐릭터, m 맵, sc [우리, 상대] 점수, n 상대 수·킬·뒤졌던 점수, vs 1대 몇
function weekNews(s) {
  var by = players(s), out = []; if (!s.vs || !Object.keys(by).length) return out;
  out.push({ k: 'n', id: '', nm: '', v: 1 }, { k: 'm_' + s.map, id: '', nm: '', v: 1 });
  Object.keys(by).forEach(function (id) {
    var p = by[id], c = p.cnt, won = p.t === s.win, gap = s.gap ? s.gap[p.t] : 0, best = {};
    var add = function (k, v, n, vs) { if (!best[k] || v > best[k].v) best[k] = { k: k, id: id, nm: p.n, v: v, x: { c: p.c, m: s.map, sc: [s.sc[p.t], s.sc[1 - p.t]], n: n || 0, vs: vs || 0 } }; };
    ['g', 'w', 'k', 'hs', 'dm', 'a', 'fb'].forEach(function (k) { if (c[k]) out.push({ k: k, id: id, nm: p.n, v: Math.round(c[k]) }); });
    out.push({ k: 'c_' + p.c, id: id, nm: p.n, v: 1 });
    (s.ft || []).forEach(function (f) { if (s.pl[f[0]] !== p) return; if (f[1] !== 2) add('ace', 40 + 8 * f[2] + 8 * f[3], f[2], f[3]); else if (f[3] > 1) add('cl', 20 + 12 * f[3], 0, f[3]); });
    if (c.dl) add('dl', 45); if (p.k >= 10) add('mk', 20 + p.k, p.k);
    if (won) { if (gap >= 3) add('cb', 25 + 8 * gap, gap); if (!p.d && p.k > 2) add('nd', 30 + p.k, p.k); if (s.sc[p.t] >= WIN && !s.sc[1 - p.t]) add('pw', 35); if (s.rd > 2 * SWAP) add('ot', 20 + s.rd, s.rd); }
    for (var i in best) out.push(best[i]);
  });
  return out;
}

// 빠른 매칭 방: s.mm = { men: [{ acct, dev, n 이름, t 팀, rate 랭크 점수, in 뛰었음 }], at 차례(0 들어오기, 1 밴, 2 픽), end 이번 차례가 끝나는 때, ban: 팀마다 막은 캐릭터(없으면 ''), off: 팀마다 사람이 모두 나간 때, st: 0 고르는 중, 1 시작했음, 2 상대가 안 와서 취소 }
// 누구와 한 팀인지는 match.js가 정해 두고, 방장은 없다. 모두 들어오면 밴 10초(팀마다 투표로 한 명), 픽 15초를 거쳐 저절로 시작한다. 막힌 캐릭터는 두 팀 모두 못 쓴다
var MM_IN = 30000, MM_BAN = 10000, MM_PICK = 15000, MM_LEFT = 30000, RATE0 = 1000;
function mmRoom(s, teams, now) { s.free = true; s.mm = { men: [], at: 0, end: now + MM_IN, ban: ['', ''], off: [0, 0], st: 0 }; teams.forEach(function (list, t) { list.forEach(function (o) { s.mm.men.push({ acct: o.acct, dev: o.dev, n: o.n, t: t, rate: o.rate, in: 0 }); }); }); return s; }
function mmMan(s, p) { return s.mm.men.filter(function (m) { return sameMan(m, p); })[0]; }
function mmPid(s, m) { for (var i in s.pl) if (!s.pl[i].bot && s.pl[i].t === m.t && sameMan(m, s.pl[i])) return i; return ''; }
function mmSit(s, id, p, now) { // 정해진 팀에 앉힌다. 새로 고쳐 다시 온 사람은 앞의 자리를 물려받는다
  var m = mmMan(s, p); if (!m || p.t != null || s.mm.st === 2) return;
  for (var i in s.pl) if (i !== id && !s.pl[i].bot && s.pl[i].t != null && sameMan(m, s.pl[i])) { quit(s, s.pl[i], now); s.pl[i].t = null; s.pl[i].al = false; }
  p.t = m.t;
}
function mmTick(s, now) {
  var n = cupHumans(s);
  if (s.ph === 'lobby') {
    var at = s.mm.at; if (s.mm.st || now < s.mm.end && (at === 1 || !s.mm.men.every(function (m) { var i = mmPid(s, m); return i && (!at || s.pl[i].ok); }))) return;
    if (!n[0] || !n[1]) { s.mm.st = 2; return; }
    if (at < 2) { s.mm.at++; s.mm.end = now + (at ? MM_PICK : MM_BAN); if (at) mmBan(s); return; }
    s.mm.st = 1; begin(s, '', now); return;
  }
  for (var t = 0; t < 2; t++) { if (n[t]) s.mm.off[t] = 0; else if (!s.mm.off[t]) s.mm.off[t] = now; else if (s.ph !== 'over' && now - s.mm.off[t] >= MM_LEFT) finish(s, 1 - t, ' (상대가 모두 나갔습니다)', now); }
}
// 학생 방의 밴픽: 방장이 켜 두고(s.bp) 시작을 누르면 매칭과 같은 밴 10초, 픽 15초를 거쳐 시작한다. s.bpk = { at 1 밴, 2 픽, end, ban, st 1이면 경기를 시작했음 }. 막힌 캐릭터는 그 경기 동안만 못 쓴다
function bpOk(s) { return !!s.free && !s.cup && !s.mm && !s.war && !s.raid; }
function bpTick(s, now) {
  var b = s.bpk; if (!b) return; if (s.ph !== 'lobby') { b.st = 1; return; }
  var men = Object.keys(s.pl).map(function (k) { return s.pl[k]; }).filter(function (m) { return !m.bot && m.t != null; }); if (b.st || !men.length) { s.bpk = null; return; }
  if (now < b.end && (b.at === 1 || men.some(function (m) { return !m.ok; }))) return;
  if (b.at === 1) { b.at = 2; b.end = now + MM_PICK; mmBan(s); return; }
  b.st = 1; begin(s, s.pick, now);
}
function voteOf(s, t) { var v = {}; for (var k in s.pl) if (s.pl[k].t === t && s.pl[k].bn) v[k] = s.pl[k].bn; return v; } // 한 팀이 던진 밴 표
function bpView(s, p, now) { // 대기방의 모두와, 경기 중에는 아직 팀에 없는 사람에게만 보낸다
  var b = s.bpk, t = p && p.t != null ? p.t : -1; if (!b || s.ph !== 'lobby' && t >= 0) return;
  return { me: t, st: b.st, at: b.at, ban: b.ban, left: Math.max(0, Math.ceil((b.end - now) / 1000)), v: t >= 0 && b.at === 1 ? voteOf(s, t) : undefined };
}
function mmBan(s) { // 팀마다 표가 가장 많은 한 명을 막는다. 같으면 그중에서 무작위, 표가 없으면 막지 않는다
  (s.mm || s.bpk).ban = [0, 1].map(function (t) {
    var v = {}, top = 0; teamOf(s, t).forEach(function (m) { if (m.bn) top = Math.max(top, v[m.bn] = (v[m.bn] || 0) + 1); });
    var c = Object.keys(v).filter(function (k) { return v[k] === top; }); return c.length ? c[Math.floor(Math.random() * c.length)] : '';
  });
  var no = banned(s); for (var i in s.pl) if (s.pl[i].t != null) { if (!s.pl[i].bot) s.pl[i].c = freeChar(s, s.pl[i].t, s.pl[i].c, s.pl[i]); else if (no[s.pl[i].c]) botChar(s, s.pl[i]); } // 막힌 캐릭터를 골라 둔 사람은 다른 캐릭터로
}
function banned(s) { var o = {}, b = s.mm || s.bpk; if (b) b.ban.forEach(function (c) { if (c) o[c] = 1; }); return o; }
function mmView(s, p, now) { // me: 내 팀(-1은 이 경기의 사람이 아님), n: 두 팀의 사람 수, rt: 아이디로 들어온 사람의 랭크 점수, v: 우리 팀이 던진 밴 표
  var m = p && mmMan(s, p), o = { me: m ? m.t : -1, st: s.mm.st, n: [0, 1].map(function (t) { return s.mm.men.filter(function (m) { return m.t === t; }).length; }) }; if (s.ph !== 'lobby') return o;
  o.at = s.mm.at; o.ban = s.mm.ban; if (m && o.at === 1) o.v = voteOf(s, m.t);
  o.left = Math.max(0, Math.ceil((s.mm.end - now) / 1000)); o.rt = {}; s.mm.men.forEach(function (m) { var i = mmPid(s, m); if (i && m.acct) o.rt[i] = m.rate; }); return o;
}
function rankPt(me, foe, win) { var e = 1 / (1 + Math.pow(10, (foe - me) / 400)); return win ? Math.max(5, Math.round(50 * (1 - e))) : -Math.max(4, Math.round(40 * e)); } // 비슷하면 이겨서 +25, 져서 -20
function ranked(s) { // 끝난 매칭 경기의 랭크 점수 변화. 끝까지 있지 않은 사람은 진 것으로 친다. 정말 겨루지 않았거나 하루에 같은 상대를 너무 여러 번 이긴 경기는 이겨도 안 오른다
  if (!s.mm) return [];
  var men = s.mm.men.filter(function (m) { return m.in; }), avg = [0, 1].map(function (t) { var a = men.filter(function (m) { return m.t === t; }); return a.length ? a.reduce(function (n, m) { return n + m.rate; }, 0) / a.length : RATE0; });
  return men.filter(function (m) { return m.acct; }).map(function (m) {
    var pid = mmPid(s, m), win = !!pid && m.t === s.win, rc = pid && s.pl[pid].rc, d = rankPt(m.rate, avg[1 - m.t], win);
    return { id: m.acct, nm: m.n, pid: pid, win: win, d: win && (!s.vs || rc && rc[1]) ? 0 : d }; });
}

function standUp(p) { // 라운드가 시작되거나 다시 태어날 때: 체력을 채우고 걸린 상태를 모두 지운다
  p.hp = 100; p.al = true; p.log = []; p.dm = p.kb = null; p.rk = p.rdm = p.did = 0; p.arm = 0; p.mb = null; p.cz = p.z = p.gz = 0; p.ff = 0; p.tpT = 0;
  p.fly = null; p.flyE = 0;
  p.jammed=p.reflect=p.prism=p.shell=p.glaze=p.gear=p.plate=p.echo=p.chorus=p.paint=p.hull=p.stain=p.trail=p.tar=p.dazzle=p.warp=p.flow=p.rain=p.freeRun=p.ride=p.lift=p.report=p.moving=p.reshell=p.debt=p.hung=p.ndl=p.coil=p.plateT=p.knl=p.fgt=p.dive=p.press=p.grab=p.tunC=p.law=p.pink=p.hush=p.quick=p.spat=p.numb=p.tw=p.twT=p.airT=0; p.owe=p.lastK=null;
  p.kitCD=[]; p.cdS = []; p.gr = []; p.wkS = p.wkP = p.wkOn = 0;
  p.inv = p.shd = p.und = p.sil = p.root = p.brn = p.hsh = p.mkT = p.hop = p.rg = p.hvy = p.tst = p.flp = 0; p.lk = p.bm = p.anc = p.fx = p.tr = null; // 스킬로 걸린 상태는 라운드마다 지운다
  if (p.c !== 'corvin' || !p.sk) p.loot = null;
  p.sk = (p.sk || [0, 0, 0]).map(function (n, i) { return i === 1 && p.c === 'corvin' ? p.loot ? n : 0 : Math.max(1, n); }); // 스킬(Q, E, C)은 라운드마다 한 번씩은 무료, 더 쓰려면 상점에서 산다 (안 쓴 것은 남는다)
  p.dv = 0; p.bl = []; p.pn = 0; p.ask = null;
}
// 세상이 바뀌는 판(s.md 'wd'): 규칙은 장치 설치전 그대로이고, 라운드마다 화면의 모습만 바뀐다. s.wd 1 블록, 2 연필, 3 네온(0은 원래 모습), s.wq 아직 안 나온 세상
function nextWorld(s) {
  if (s.md !== 'wd' || s.cup || s.mm || s.war || s.raid) { s.wd = 0; return; }
  if (!s.wq || !s.wq.length) { s.wq = [1, 2, 3].sort(function () { return Math.random() - 0.5; }); if (s.wq[0] === s.wd) s.wq.push(s.wq.shift()); } // 셋이 한 번씩 다 나온 뒤에 다시 섞고, 같은 세상이 이어서 나오지 않는다
  s.wd = s.wq.shift();
}
function startRound(s, now) {
  if (gtOn(s)) gtReset(s); if (prOn(s)) prReset(s);
  if (s.cup || s.mm) cupFill(s);
  if (s.mm) s.mm.men.forEach(function (m) { if (mmPid(s, m)) m.in = 1; });
  if ([0, 1].every(function (t) { return teamOf(s, t).some(function (m) { return !m.bot; }); })) s.vs = 1; // 두 팀 모두 사람이 있었던 경기
  seat(s, 1);
  if (ZERO_RESET === 'round') for (var zi in s.pl) s.pl[zi].zk = {};
  s.ph = 'prep'; s.end = now + prepMs(s); s.msg = ''; s.sp++;
  s.tools = []; s.sm = []; s.br = []; s.rv = []; s.zn = []; s.dr = []; s.dev = null; s.dd = null; s.ob = []; s.dl = []; s.pln = []; s.plq = ++s.seq; s.dc = []; s.enc = []; s.ec = []; s.solo = [null, null]; s.open = null; s.swp = []; s.tie = []; s.knk = []; s.hold = s.song = s.tide = s.hole = null; s.flo = []; s.tun = []; s.roll = [];
  var gm0 = GEO && GEO[s.map]; s.dw = gm0 && gm0.doors ? gm0.doors.map(function () { return 0; }) : []; s.dwT = [];
  rideStart(s, gm0, now); handStart(s, gm0, now); wellStart(s, gm0); yardStart(s, gm0);
  liveStart(s); nextWorld(s);
  var atk = atkTeam(s), idx = [0, 0];
  for (var i in s.pl) {
    var p = s.pl[i]; if (p.t == null) continue;
    var def = p.t !== atk, n = idx[p.t]++, at = MAPS[s.map][def || n >= MAXTEAM ? 'def' : 'atk']; // 거인 술래잡기는 모두 한 편이라 다섯 명을 넘으면 반대쪽에서 시작한다
    p.x = at[0]; p.y = at[1] + n % MAXTEAM * 50; p.a = at[2]; p.u = Math.min(ULT, (p.u || 0) + 1); standUp(p);
    if (isSide(p.w)) swapGun(p); gunNews(p); // 라운드는 주무기를 들고 시작한다
    if (p.bot) { p.cq = []; p.cd = 0; p.fs = 0; p.g = (n + s.rd) % (GEO && GEO[s.map] ? GEO[s.map].sites.length : 2); p.rp = null; p.via = !def && gm0 && gm0.via && n % 2 ? gm0.via[p.g % gm0.via.length] : null; p.hold = def && gm0 && gm0.hold && n < gm0.sites.length ? 1 : 0; p.pt = 0; p.dh = 0; p.rt = 0; if (p.w === 'pistol') { var buy = p.cr >= WEAPONS.rifle.price ? 'rifle' : p.cr >= WEAPONS.smg.price ? 'smg' : null; if (buy) { if (Math.random() < 0.5) buy += 'b'; p.cr -= WEAPONS[buy].price; giveGun(p, buy); } } }
    if (s.qk) qkGear(s, p);
  }
  // 필살기 구슬: 두 거점 사이와 맵 한가운데 근처의 빈 땅에 하나씩. 먼저 밟은 사람이 +1
  var g = GEO && GEO[s.map]; s.orb = [];
  if (g) [[(g.sites[0].x + g.sites[0].w / 2 + g.sites[1].x + g.sites[1].w / 2) / 2, (g.sites[0].y + g.sites[0].h / 2 + g.sites[1].y + g.sites[1].h / 2) / 2], [g.W / 2, g.H / 2]].forEach(function (c) { var o = freeSpot(s, c[0], c[1], s.orb); if (o) s.orb.push(o); });
  if (s.rd >= 2 * SWAP && s.sc[0] === s.sc[1]) say(s, '연장전: 2점 차가 나야 끝납니다', now);
  if (s.qk) { if (s.qk.k === 'gg' || prOn(s)) s.orb = []; if (bsOn(s)) bsReset(s); } else giveDevice(s);
}
function freeSpot(s, cx, cy, avoid) { // (cx, cy)에서 가장 가까운 빈 땅 (벽, 상자, 건물이 아니고 avoid의 점들과 200 넘게 떨어진 곳)
  var g = GEO[s.map];
  for (var r = 0; r < 600; r += 40) for (var a = 0; a < 8; a++) {
    var x = Math.round(cx + Math.cos(a * Math.PI / 4) * r), y = Math.round(cy + Math.sin(a * Math.PI / 4) * r);
    if (x > 40 && y > 40 && x < g.W - 40 && y < g.H - 40 && !inWall(s, x, y, 24) && !(g.top && g.top(x, y) > 0) && !avoid.some(function (o) { return Math.hypot(o[0] - x, o[1] - y) < 200; })) return [x, y];
  }
  return null;
}
// 순간이동 통로: 맵마다 한 쌍. 공격과 수비 시작 위치를 잇는 방향과 직각으로, 맵의 양쪽 가장자리 근처에 놓인다. 밟으면 반대쪽으로 가고 6초 동안 다시 못 쓴다
var TELE = {};
function pads(s) {
  var g = GEO && GEO[s.map]; if (!g) return null;
  if (g.tp) return g.tp.length ? g.tp : null; // 맵에 자리가 정해져 있으면 그곳. 빈 목록이면 통로가 없는 맵
  if (!TELE[s.map]) {
    var m = MAPS[s.map], wide = Math.abs(m.def[0] - m.atk[0]) > Math.abs(m.def[1] - m.atk[1]);
    var a = wide ? freeSpot(s, g.W * 0.45, g.H * 0.1, []) : freeSpot(s, g.W * 0.1, g.H * 0.55, []), b = wide ? freeSpot(s, g.W * 0.45, g.H * 0.9, []) : freeSpot(s, g.W * 0.9, g.H * 0.55, []);
    TELE[s.map] = a && b ? [a, b] : [];
  }
  return TELE[s.map].length ? TELE[s.map] : null;
}
function giveDevice(s) { // 장치는 공격팀에서 한 명만 든다. 사람이 있으면 사람에게, 없으면 봇에게.
  var A = teamOf(s, atkTeam(s)), people = A.filter(function (m) { return !m.bot; }), pool = people.length ? people : A;
  if (pool.length) pool[Math.floor(Math.random() * pool.length)].dv = 1;
}
function dropAt(s, q) { return q.ct && q.x < -3000 ? { x: q.ct[0], y: q.ct[1], z: q.ct[2] } : { x: q.x, y: q.y, z: flAt(s, q.x, q.y, q.z) }; } // 유스티아의 법정에서 떨어뜨린 것은 들어가기 전 자리에
function dropDevice(s, q, now) { if (q.fly) flyEnd(q, 0); if (q.dv) { q.dv = 0; s.dd = dropAt(s, q); say(s, '장치가 바닥에 떨어졌습니다', now); } }
var FIN_SEC = { 98: 6, 99: 6, 11: 3.9, 12: 3.9, 13: 3.9, 14: 3.9, 15: 4, 16: 4, 17: 4, 18: 4, 19: 4.5, 20: 4.5, 21: 4.5, 22: 4.5, 33: 3.9, 34: 3.9, 35: 3.9, 36: 3.9, 37: 4.5, 59: 6, 60: 6, 61: 4, 62: 4, 63: 6, 64: 4.5, 65: 6, 66: 6, 67: 6, 68: 4.5, 69: 4.5, 70: 4.5, 71: 4, 72: 4, 73: 4, 74: 4, 75: 4, 76: 3.9, 77: 3.9, 78: 3.9, 79: 3.9, 80: 3.9, 81: 3.9, 82: 3.9, 83: 6.5, 84: 6.5, 85: 6.5, 86: 6.5, 94: 6.5, 87: 3.9, 88: 4.5, 89: 4.5, 90: 4, 91: 4, 92: 4, 93: 6, 95: 6, 96: 6, 97: 6, 100: 4, 101: 4, 102: 4 }; // 막킬 연출이 있는 스킨 번호(영웅부터)와 길이(초). index.html의 SKINS, FIN_LIFE와 짝 (test.js가 확인)
// 에이스: 상대 팀(2명부터)의 마지막 쓰러짐이 모두 한 사람 손에 났다. 라운드를 져도 친다. 클러치: 혼자 남았을 때 상대가 살아 있었는데 팀이 이겼다(s.solo는 step이 적는다)
// [누구, 1 에이스 / 2 클러치 / 3 둘 다, 상대 팀 수(클러치만이면 혼자 남았을 때의 상대 수), 1대 몇]
function feat(s, team) {
  var ace = null, n = 0, cl = s.solo && s.solo[team]; if (cl && !(cl.n && s.pl[cl.id])) cl = null;
  [team, 1 - team].forEach(function (t) {
    var foes = teamOf(s, 1 - t).filter(function (m) { return m.kb !== undefined; }), k = foes.length > 1 && foes[0].kb; // kb가 아예 없으면 라운드 도중에 들어온 사람
    if (ace == null && k && s.pl[k] && s.pl[k].t === t && foes.every(function (m) { return !m.al && m.kb === k; })) { ace = k; n = foes.length; }
  });
  return ace != null ? [ace, cl && cl.id === ace ? 3 : 1, n, cl && cl.id === ace ? cl.n : 0] : cl ? [cl.id, 2, cl.n, cl.n] : null;
}
// 라운드 최고 선수: [누구, 처치, 피해, 0 / 1 설치 / 2 해체]. 피해 + 처치 50 + 설치 50 + 해체 100이 가장 큰 사람이고, 같으면 이긴 팀. 아무도 한 일이 없으면 없다
function best(s, team) {
  var top = 0, v = null;
  for (var i in s.pl) { var p = s.pl[i]; if (p.t == null) continue;
    var n = (p.rdm || 0) + 50 * (p.rk || 0) + 50 * (p.did || 0) + (p.t === team ? .5 : 0); if (n >= 1 && n > top) { top = n; v = [i, p.rk || 0, Math.round(p.rdm || 0), p.did || 0]; } }
  return v;
}
// 맵 밸런스 기록: 두 팀 모두 사람이 있던 라운드만. server.js가 가져가 저장하고 화면에는 보내지 않는다. atk: 공격이 이겼나, bot: AI가 섞였나
function sideWon(s, team) {
  var men = [0, 1].map(function (t) { return teamOf(s, t).filter(function (m) { return !m.bot; }); });
  if (!men[0].some(function (a) { return men[1].some(function (b) { return !(a.dev || a.acct) || !sameMan(a, b); }); })) return null;
  return { map: s.map, atk: team === atkTeam(s), bot: men[0].length + men[1].length < teamOf(s, 0).length + teamOf(s, 1).length };
}
function champOf(s, rd) { // 경기가 끝났으면 이긴 팀, 아니면 -1. 5대5가 되면 연장전: 2점 차가 날 때까지, 길어도 17라운드
  var top = Math.max(s.sc[0], s.sc[1]); return top >= WIN && (Math.abs(s.sc[0] - s.sc[1]) >= 2 || (rd || s.rd) >= 17) ? (s.sc[0] > s.sc[1] ? 0 : 1) : -1;
}
var LAST_MS = 3700; // 결승점 느린 화면의 길이. 그 앞에 0.9초는 진짜 화면이 그대로 돈다(lastkill.js)
function endRound(s, team, why, now) {
  for (var ei in s.pl) eyeHome(s, s.pl[ei], now);
  s.side = sideWon(s, team);
  var win = teamOf(s, team), up = win.filter(function (m) { return m.al; });
  win.forEach(function (m) { ct(s, m, 'r'); if (!m.al) return; ct(s, m, 'sv'); if (m.hp >= 100) ct(s, m, 'fh'); if (win.length > 1 && up.length === win.length) ct(s, m, 'pf'); if (win.length > 1 && up.length === 1) ct(s, m, 'cl'); });
  s.sc[team]++; s.gap = s.gap || [0, 0]; s.gap[1 - team] = Math.max(s.gap[1 - team], s.sc[team] - s.sc[1 - team]); // 가장 크게 뒤졌던 차이
  if (!s.rly && s.gap[team] >= 3 && s.sc[0] === s.sc[1]) { s.rly = 1; s.ev.push({ q: ++s.seq, t: 'rally', by: '', v: [team, s.gap[team], s.sc[team]] }); } // 역전 불꽃: 3점 이상 뒤지다가 동점. 6점이면 끝나니 한 경기에 한 번뿐이다. 보이기만 하고 규칙은 그대로
  var lk = s.lk && now - s.lk.at < 1000 && s.lk.t !== team && !teamOf(s, 1 - team).some(function (m) { return m.al; }) && champOf(s, s.rd + 1) === team ? s.lk : null; // 상대 전멸로 경기가 끝났으면 그 마지막 처치
  var ft = feat(s, team), fin = now - (s.fin || 0) < 1000, bs = ft || lk ? null : best(s, team); if (ft || bs) s.ev.push({ q: ++s.seq, t: ft ? 'feat' : 'best', by: '', v: ft || bs }); if (ft) (s.ft = s.ft || []).push(ft); // 에이스와 클러치는 그 사람의 배너까지 보여 주고, 느린 화면이 나오는 라운드도 있으니 최고 선수를 또 띄우지 않는다
  var pistol = s.rd === SWAP, saved = !pistol && (s.ph !== 'planted' || team === atkTeam(s)); // pistol: 후반 권총전은 진 팀도, 살아서 져도 이긴 팀만큼 받는다. // 진 팀이 할 일을 못 하고 살아남았나. 설치까지 한 공격팀은 아니다
  s.rd++; s.ph = 'end';
  if (lk) s.ev.push({ q: ++s.seq, t: 'last', by: '', v: [lk.by, lk.id] });
  s.end = now + (fin ? s.fsec * 1000 : 0) + (lk ? (ft ? 4700 : fin ? 0 : 900) + LAST_MS : ft ? 4700 : fin && !bs ? 1500 : 4000); // 막킬로 끝났으면 연출을 다 보여 주고, 에이스나 클러치, 최고 선수 배너가 있으면 그것까지 이어서 보여 준 뒤 다음 라운드로
  s.msg = teamN(s, team) + ' 라운드 승리 (' + why + ')';
  s.ls = s.ls || [0, 0]; s.ls[team] = 0; s.ls[1 - team]++;
  var lose = pistol ? WIN_CR : loseCr(s.ls[1 - team]); // 연패 보너스: 연달아 질수록 더 받는다
  for (var i in s.pl) if (s.pl[i].t != null) s.pl[i].cr = Math.min(MAX_CR, s.pl[i].cr + (s.pl[i].t === team ? WIN_CR : saved && s.pl[i].al ? SAVE_CR : lose));
}

function hostOf(s) { return s.free && !s.cup && !s.mm ? Object.keys(s.pl).filter(function (k) { return !s.pl[k].bot && (!s.war && !s.raid || warSide(s, s.pl[k]) >= 0); })[0] || '' : ''; } // 방장: 학생 방에 가장 먼저 들어온 사람. 나가면 그다음 사람 (번호는 들어온 순서라 키도 그 순서로 나온다)
// 클랜전 방: s.war = { no: [레드 클랜, 블루 클랜], n: [이름, 이름] }. 팀은 클랜으로 정해지고, 모자란 자리는 시작할 때 AI가 채운다. p.cl(클랜 번호)은 server.js가 적는다
function warSide(s, p) { if (s.raid) return p.cl === s.raid.no ? 0 : -1; return s.war && p.cl ? s.war.no.indexOf(p.cl) : -1; }
function dropBots(s) { for (var k in s.pl) if (s.pl[k].bot) delete s.pl[k]; }
function addBot(s, t) { var bid = 'b' + (++s.nid); s.pl[bid] = { n: '봇', bot: 1, t: t, c: 'bolt', x: 0, y: 0, a: 0, hp: 0, al: false, k: 0, d: 0, cr: START_CR, w: 'pistol' }; botChar(s, s.pl[bid]); }
function warReady(s) { // 두 클랜 사람이 모두 있어야 시작한다. 그사이 클랜을 나간 사람은 자리에서 뺀다
  dropBots(s); for (var k in s.pl) if (s.pl[k].t != null && s.pl[k].t !== warSide(s, s.pl[k])) s.pl[k].t = null;
  var n = [teamOf(s, 0).length, teamOf(s, 1).length]; if (!n[0] || !n[1]) return false;
  s.war.h = n; [0, 1].forEach(function (t) { while (teamOf(s, t).length < Math.max(n[0], n[1])) addBot(s, t); }); return true;
}
// ---- 대회 방(코드 602): 관리자가 팀을 나누고 대진표를 만들어 한 경기씩 부른다. 누가 관리자인지는 server.js가 로그인 열쇠로 확인한다 ----
// s.cup = { v 바뀔 때마다 커지는 번호, n 대회 이름, teams [이름], seed 대진표 첫 줄(팀 번호, -1은 부전승), win { '라운드-경기': 0 또는 1 }, sc { 같은 키: [점수, 점수] }, now 부른 경기, fill 모자란 자리를 AI로, men [{ no, pid, acct, dev, n, tm, got 받은 상품(1 검, 2 검과 권총) }], id 상품을 적을 때 쓰는 대회 번호, paid 상품을 준 우승팀 }
function newCup(now) { return { v: now, id: now, paid: null, n: '', teams: [], seed: [], win: {}, sc: {}, now: null, fill: 1, men: [], nid: 0, at: 0, sig: '', old: {}, cam: { id: null, v: 'back', auto: 1, at: 0, dead: 0 } }; }
function mix(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
function cupSeed(c, shuffle) { // 팀 순서를 정하고 결과를 비운다. 2, 4, 8...에 모자란 자리는 부전승
  var o = c.teams.map(function (n, i) { return i; }), n = 2; if (shuffle) mix(o); while (n < o.length) n *= 2;
  c.paid = null; c.men.forEach(function (m) { m.got = 0; }); c.seed = []; c.win = {}; c.sc = {}; c.now = null; if (o.length > 1) for (var i = 0; i < n / 2; i++) c.seed.push(o[i], n / 2 + i < o.length ? o[n / 2 + i] : -1);
}
function cupRounds(c) { // 라운드마다 자리에 올라온 팀 번호 (null 아직 모름, -1 부전승)
  var all = [c.seed]; if (!c.seed.length) return [];
  for (var r = 0; all[r].length > 1; r++) { var cur = all[r], next = [];
    for (var i = 0; i < cur.length; i += 2) { var a = cur[i], b = cur[i + 1], w = c.win[r + '-' + i / 2]; next.push(b === -1 ? a : a === -1 ? b : a == null || b == null || w == null ? null : w ? b : a); }
    all.push(next); }
  return all;
}
function cupChamp(c) { var r = cupRounds(c), t = r.length ? r[r.length - 1][0] : null; return t == null ? null : t; } // 우승팀. 아직이면 null
function cupPair(c, k) { var m = /^(\d)-(\d{1,2})$/.exec(k || ''), row = m && cupRounds(c)[m[1]], a = row && row[m[2] * 2], b = row && row[m[2] * 2 + 1]; return a >= 0 && b >= 0 && a != null && b != null ? [a, b] : null; } // 그 경기의 두 팀. 아직 안 정해졌으면 null
function cupWin(c, k, w, sc) { // 결과를 적거나(w 0, 1) 지운다(null). 결과가 바뀌면 그 뒤 라운드는 다시 해야 한다
  if (c.win[k] !== w) for (var o in c.win) if (+o.split('-')[0] > +k.split('-')[0]) { delete c.win[o]; delete c.sc[o]; }
  delete c.win[k]; delete c.sc[k]; if (w != null) { c.win[k] = w; if (sc) c.sc[k] = sc; }
}
function cupTeam(c, m, t) { t = c.teams[t] != null ? t : -1; if (t < 0 || c.men.filter(function (o) { return o !== m && o.tm === t; }).length < MAXTEAM) m.tm = t; }
function cupSync(s, now) { // 들어온 사람을 명단과 맞추고, 부른 경기의 두 팀을 자리에 앉힌다 (0.4초마다)
  var c = s.cup, i, open = s.ph === 'lobby'; c.at = now;
  if (open && c.now && (c.win[c.now] != null || !cupPair(c, c.now))) c.now = null; // 끝난 경기
  if (open) dropBots(s);
  for (i in s.pl) { var p = s.pl[i]; if (p.bot || p.dev == null) continue; // dev(브라우저 번호)는 들어온 직후에 온다
    var m = c.men.filter(function (o) { return p.acct && o.acct === p.acct; })[0] || c.men.filter(function (o) { return o.dev === p.dev && (!o.acct || !p.acct); })[0]; // 새로 고치거나 다른 기기로 와도 같은 팀. 한 기기를 둘이 쓰면 아이디로 나눈다
    if (!m) { m = { no: ++c.nid, dev: p.dev, tm: -1, pid: i }; if (c.old[p.n] != null) { cupTeam(c, m, c.old[p.n]); delete c.old[p.n]; } c.men.push(m); }
    if (m.pid !== i && s.pl[m.pid]) continue; // 창을 두 개 열어도 자리는 하나
    m.pid = i; m.n = p.n; m.acct = p.acct || m.acct; m.dev = p.dev; }
  c.men = c.men.filter(function (o) { if (!s.pl[o.pid]) o.pid = ''; return o.pid || o.tm >= 0; });
  var two = cupPair(c, c.now) || [];
  for (i in s.pl) { p = s.pl[i]; if (p.bot) continue; m = c.men.filter(function (o) { return o.pid === i; })[0]; var t = m && m.tm >= 0 ? two.indexOf(m.tm) : -1;
    if (open && p.t !== (t < 0 ? null : t)) { p.t = null; p.ok = 0; }
    if (t >= 0 && p.t == null && teamOf(s, t).length < MAXTEAM) { p.t = t; p.c = freeChar(s, t, p.c, p); } } // 경기 중에 돌아온 사람은 다음 라운드부터
  var g = JSON.stringify(cupView(c)); if (g !== c.sig) { c.sig = g; c.v++; }
}
var CAMV = ['back', 'eye', 'top', 'free']; // 중계 시점: 등 뒤, 선수의 화면, 위에서, 자유 카메라
function camSync(s, now) { // 중계 화면이 누구를 비출지 (0.4초마다). 관리자가 고른 선수는 쓰러질 때까지 두고, 자동이면 적과 맞붙은 선수를 찾아간다
  var cam = s.cup.cam, cur = s.pl[cam.id], on = Object.keys(s.pl).filter(function (i) { return s.pl[i].t != null && s.pl[i].al; }), go = function (i) { cam.id = i; cam.at = now; cam.dead = 0; };
  if (s.ph === 'lobby') { cam.id = null; cam.dead = 0; return; }
  if (s.pz || !on.length) return;
  if (!cur || cur.t == null || !cur.al) { // 쓰러진 자리를 잠깐 비춘 뒤 쓰러뜨린 선수, 없으면 아래에서 고른다
    if (cur && !cam.dead) { cam.dead = now; return; } if (cur && now - cam.dead < 1400) return;
    if (cur && on.indexOf(cur.kb) >= 0) return go(cur.kb); cur = null;
  } else { cam.dead = 0; if (!cam.auto || now - cam.at < 4000) return; }
  var pts = {}; on.forEach(function (i) { pts[i] = s.pl[i].dv ? 60 : 0; });
  on.forEach(function (i) { on.forEach(function (j) { var p = s.pl[i], q = s.pl[j]; if (p.t !== 0 || q.t !== 1) return; // 서로 다른 팀의 두 사람마다 한 번
    var d = Math.sqrt((p.x - q.x) * (p.x - q.x) + (p.y - q.y) * (p.y - q.y)), v = (d < 1300 && clear(s, p.x, p.y, q.x, q.y, (p.z || 0) + 30, (q.z || 0) + 30) ? 2000 : 0) + Math.max(0, 1500 - d) / 5;
    [[i, p, q], [j, q, p]].forEach(function (o) { var fire = now - (o[1].report || -1e9) < 1500; pts[o[0]] = Math.max(pts[o[0]], v + (fire ? 600 : 0) + (Math.cos(o[1].a - Math.atan2(o[2].y - o[1].y, o[2].x - o[1].x)) > .7 ? 300 : 0)); }); }); });
  var best = on.slice().sort(function (a, b) { return pts[b] - pts[a]; })[0], next = on[(on.indexOf(cam.id) + 1) % on.length];
  if (!cur) go(best); else if (pts[best] > pts[cam.id] + 400) go(best); else if (now - cam.at > 9000 && pts[cam.id] < 2000) go(best === cam.id ? next : best); // 조용하면 9초마다 다른 선수
}
function cupLock(c) { return c.now || Object.keys(c.win).length ? 1 : 0; } // 첫 경기를 부른 뒤로는 관리자만 팀을 바꾼다
function cupView(c) { return { n: c.n, teams: c.teams, rounds: cupRounds(c), win: c.win, sc: c.sc, now: c.now, fill: c.fill, lock: cupLock(c), id: c.id, paid: c.paid, men: c.men.map(function (m) { return [m.no, m.pid, m.n, m.tm, m.acct ? 1 : 0, m.got || 0]; }) }; }
function cupHumans(s) { return [0, 1].map(function (t) { return teamOf(s, t).filter(function (m) { return !m.bot; }).length; }); }
function cupFill(s) { // 라운드마다 두 팀의 수를 맞춘다: 사람이 나가면 AI가 들어오고 돌아오면 빠진다
  var n = cupHumans(s), k = Math.max(n[0], n[1]), fill = !s.cup || s.cup.fill;
  [0, 1].forEach(function (t) { for (var i in s.pl) if (s.pl[i].bot && s.pl[i].t === t && (!fill || teamOf(s, t).length > k)) delete s.pl[i]; while (fill && teamOf(s, t).length < k) addBot(s, t); });
}
function cupReady(s, now) { cupSync(s, now); var n = cupHumans(s); return s.cup.now && n[0] && n[1]; }
function cupDo(s, e, now) { // 관리자가 하는 일
  var c = s.cup, op = e.op, txt = function (v, n) { return String(v == null ? '' : v).trim().slice(0, n); }, names = function (a) { return (Array.isArray(a) ? a : []).map(function (v) { return txt(v, 12); }).filter(Boolean).slice(0, 32); };
  if (op === 'name') c.n = txt(e.n, 40);
  else if (op === 'fill') c.fill = e.on ? 1 : 0;
  else if (op === 'put') { var m = c.men.filter(function (o) { return o.no === e.no; })[0]; if (m) cupTeam(c, m, e.tm); }
  else if (op === 'cam') { var cam = c.cam; if (CAMV.indexOf(e.v) >= 0) cam.v = e.v; if (Array.isArray(e.f) && e.f.length === 5 && e.f.every(num)) cam.f = e.f.map(function (n) { return +clamp(n, -9999, 9999).toFixed(2); }); if (e.auto != null) { cam.auto = e.auto ? 1 : 0; cam.at = 0; } if (typeof e.id === 'string' && s.pl[e.id] && s.pl[e.id].t != null && s.pl[e.id].al) { cam.id = e.id; cam.at = now; cam.dead = 0; cam.auto = 0; } }
  else if (s.ph !== 'lobby') return; // 아래는 경기가 없을 때만
  else if (op === 'split') { // 지금 들어온 사람을 무작위로 고르게 나눈다
    var on = mix(c.men.filter(function (o) { return o.pid; })), k = Math.max(2, Math.ceil(on.length / clamp(Math.floor(+e.size) || 1, 1, MAXTEAM))); if (on.length < 2 || k > 32) return;
    c.teams = []; for (var i = 0; i < k; i++) c.teams.push((i + 1) + '팀');
    c.men.forEach(function (o) { o.tm = -1; }); on.forEach(function (o, i) { o.tm = i % k; }); cupSeed(c, true);
  }
  else if (op === 'teams') { var list = names(e.list); if (list.length < 2) return; c.teams = list; c.men.forEach(function (o) { o.tm = -1; }); cupSeed(c, false); }
  else if (op === 'draw') cupSeed(c, true);
  else if (op === 'call') c.now = cupPair(c, e.m) && c.win[e.m] == null ? e.m : null;
  else if (op === 'win' && cupPair(c, e.m)) cupWin(c, e.m, e.k === 0 || e.k === 1 ? e.k : null);
  else if (op === 'new') { s.cup = newCup(Math.max(now, c.v + 1)); s.cup.men = c.men; s.cup.nid = c.nid; c.men.forEach(function (o) { o.tm = -1; o.got = 0; }); }
  else if (op === 'load' && !c.teams.length) { // 서버가 다시 켜졌을 때 관리자 화면이 갖고 있던 대진표를 되살린다
    var t = names(e.teams), seed = Array.isArray(e.seed) ? e.seed : [], n = seed.length; if (t.length < 2 || n < 2 || n > 32 || n & (n - 1)) return;
    if (seed.filter(function (v) { return v !== -1; }).slice().sort(function (a, b) { return a - b; }).join() !== t.map(function (x, i) { return i; }).join()) return;
    c.teams = t; c.seed = seed; c.n = txt(e.n, 40); c.fill = e.fill ? 1 : 0; if (num(e.id) && e.id > 0) c.id = Math.floor(e.id);
    for (var r = 0; r < 5; r++) for (i = 0; i < 16; i++) { var key = r + '-' + i, w = e.win && e.win[key], z = e.sc && e.sc[key]; if ((w === 0 || w === 1) && cupPair(c, key)) cupWin(c, key, w, Array.isArray(z) && num(z[0]) && num(z[1]) ? [z[0], z[1]] : null); }
    (Array.isArray(e.men) ? e.men.slice(0, 200) : []).forEach(function (q) { if (Array.isArray(q) && t[q[1]] != null) c.old[txt(q[0], 12)] = q[1]; });
    c.men.forEach(function (o) { if (c.old[o.n] != null) { cupTeam(c, o, c.old[o.n]); delete c.old[o.n]; } });
  }
}
function mapIds() { return Object.keys(MAPS).filter(function (k) { return !(GEO && GEO[k] && GEO[k].from > Date.now()); }); } // 지금 열려 있는 맵. 시즌 맵은 index.html MAPS의 from(여는 때)이 지나야 나온다
function begin(s, want, now) { // 경기 시작. 없는 맵이나 빈 값이면 아무 맵이나
  var ids = mapIds(); s.map = s.raid ? 'arena' : ids.indexOf(want) >= 0 ? want : ids[Math.floor(Math.random() * ids.length)];
  s.sc = [0, 0]; s.ls = [0, 0]; s.rd = 0; s.gid = now; s.gap = [0, 0]; s.rly = 0; s.vs = 0; s.gone = []; s.ft = []; s.men = [[], []]; s.du = {}; s.past = null;
  for (var j in s.pl) { s.pl[j].ok = 0; s.pl[j].rc = null; s.pl[j].k = 0; s.pl[j].zk = {}; s.pl[j].d = 0; s.pl[j].nem = null; s.pl[j].as = 0; s.pl[j].ak = s.pl[j].ad = s.pl[j].aa = 0; s.pl[j].sn = s.pl[j].hn = 0; s.pl[j].hw = 1; s.pl[j].cr = START_CR; s.pl[j].run = 0; s.pl[j].w = 'pistol'; s.pl[j].wk = s.pl[j].o = null; s.pl[j].one = false; s.pl[j].u = 0; s.pl[j].ar = 0; s.pl[j].sk = null; s.pl[j].gl = s.pl[j].rsp = 0; }
  s.wd = 0; s.wq = []; s.qk = s.raid ? { k: 'bs' } : s.md && s.md !== 'wd' && !s.cup && !s.mm && !s.war ? { k: s.md } : null; if (bsOn(s)) bsBegin(s); else if (s.qk) [0, 1].forEach(function (t) { if (!teamOf(s, t).length) while (teamOf(s, t).length < teamOf(s, 1 - t).length) addBot(s, t); }); // 상대가 없으면 AI가 맡는다
  if (tagOn(s)) gtBegin(s);
  startRound(s, now); // 캐릭터는 대기실에서 고르고, 시작하면 바로 1라운드 준비 시간
}
function quit(s, p, now) { eyeHome(s, p, now); if (p.t != null && s.ph !== 'lobby' && s.ph !== 'over') { seat(s, 0); if (p.acct) (s.gone = s.gone || []).push(record(s, p)); } dropDevice(s, p, now); } // 경기 중에 나간 사람: 쏜 횟수와 기록을 남기고 들고 있던 장치를 떨어뜨린다
function waiting(s, id) { return Object.keys(s.pl).filter(function (k) { var m = s.pl[k]; return k !== id && !m.bot && m.t != null && !m.ok; }); } // 방장 말고 아직 캐릭터를 고르는 사람
function freeChar(s, team, want, self) { // 같은 팀에서 캐릭터는 한 명씩만
  var used = banned(s); teamOf(s, team).forEach(function (m) { if (m !== self) used[m.c] = 1; });
  if (!used[want]) return want;
  for (var c in CD_OK) if (!used[c] && charOk(c)) return c;
  return want;
}

function botChar(s, b) { // 봇은 팀에 아직 없는 캐릭터 중 하나를 무작위로 맡는다
  var used = banned(s); teamOf(s, b.t).forEach(function (m) { if (m !== b) used[m.c] = 1; });
  var left = Object.keys(CD_OK).filter(function (c) { return !used[c] && charOk(c); });
  var men = teamOf(s, b.t).filter(function (m) { return m !== b; }), want = Object.keys(MIX_TOOL).map(Number).filter(function (e) { return men.some(function (m) { return !m.bot && mixMate(m, e); }) && !men.some(function (m) { return mixHas(m, e); }); }), pair = left.filter(function (c) { return want.some(function (e) { return MIX[c] && MIX[c].indexOf(e.toString(36)) >= 0; }); });
  if (pair.length) left = pair; // 사람과 스킬을 합칠 수 있는 캐릭터가 팀에 하나는 있게
  b.c = left[Math.floor(Math.random() * left.length)]; b.n = CD_OK[b.c] + ' 봇';
}

function getGun(p, w, cost) { var was = gunIn(p, isSide(w)) || []; (p.bl = p.bl || []).push([w, cost, was[0] || '', was[1]]); if (p.ask && isSide(p.ask) === isSide(w)) p.ask = null; giveGun(p, w); } // 준비 시간에 총을 얻는다. 되팔면(sell) 그 칸에 있던 총으로 돌아간다
function pickUp(p, o) { p.bl = []; p.ask = null; giveGun(p, o.w, [o.w, o.k || 0], o.m, 1); } // 바닥의 총을 종류에 맞는 칸에 넣는다. o.m = 남은 탄(모르면 가득)
function ammoLeft(e) { return num(e.m) ? clamp(Math.floor(e.m), 0, 99) : null; } // 내려놓는 총에 남은 탄
function tok(s, p) { return s.sp * 100 + (p.rs || 0); } // 이 값이 바뀌면 그 사람은 서버가 정한 위치에서 다시 시작
// 피해 주기: 기록을 남기고, 죽으면 처치 처리. by는 가해자(없을 수 있음), src는 총 이름 또는 'burn'/'boom'
var RAIN_FAR = 500; // 폭우: 이보다 멀리서 쏜 총알이 약해진다
function crosses(z, a, b) { // a에서 b로 가는 총알이 물의 장막을 지나는가. 장막은 z를 가운데로 z.a와 직각으로 양쪽 z.r까지, 높이 66
  var c = Math.cos(z.a), n = Math.sin(z.a), da = (a.x - z.x) * c + (a.y - z.y) * n, db = (b.x - z.x) * c + (b.y - z.y) * n;
  if (da * db > 0 || da === db) return false;
  var t = da / (da - db), x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t, h = (a.z || 0) + ((b.z || 0) - (a.z || 0)) * t + 25 - (z.z || 0);
  return Math.abs((y - z.y) * c - (x - z.x) * n) <= z.r && h > -10 && h < 66;
}
function hurt(s, by, q, dmg, src, part, now, noLink) {
  if (q.safe > now) return; // 빠른 모드: 막 다시 태어났다
  if (q.mon === 3 && !(dmg = bsDmg(s, by, q, dmg, src, part, now))) return; // 보스전의 거신: 보호막, 단단한 앞
  if (by && by.t !== q.t && WEAPONS[src] && part !== 'head' && scattered(s, q, now)) return; // 리프트의 흩어진 몸: 머리만 맞는다
  if (brolly(s, by, q, src, now)) return; // 모로의 우산: 스킬 피해만 막는다
  if (wrapped(s, q, now) || src === 'knife' && wrapped(s, by, now) || truceCut(s, by, q, !!WEAPONS[src] || src === 'knife', now)) return; // 리벳의 감싸는 손, 모로의 휴전
  if (courtWall(s, by, q, now)) return; // 유스티아의 법정: 안과 밖은 서로 다치게 할 수 없다
  var room = s.tools && s.tools.length && courtOf(s, q, now); if (room && room.to[5] !== 1) return; // 준비 1초와 판결 뒤
  var shot = by && by.t !== q.t && (WEAPONS[src] || src === 'orbs'); // 총알. 카엘이 날려 보낸 총알도 총알이다
  if (shot && may(q, 'kael') && moonBlock(s, q, by, now)) return; // 카엘의 위성
  if (shot && may(q, 'dan') && parryOf(s, q, by, now)) { haruNews(s, 'parry', q.z || 0, [idOf(s, q), Math.round(q.x), Math.round(q.y), Math.round(by.x), Math.round(by.y)]); return; } // 단의 총알 베기
  if (shot && domeOf(s, q, by, now)) { s.ev.push({ q: ++s.seq, t: 'dome', by: '', z: q.z || 0, v: [Math.round(q.x), Math.round(q.y), Math.round(by.x), Math.round(by.y)] }); return; } // 오르도의 불가침
  if (q.woke && q.woke.at === now && !WEAPONS[src] && src !== 'knife') return; // 볼토: 몸에 맞은 폭발이 방금 깨어난 본인에게 또 닿지 않게
  if (shot && s.tools && s.tools.length && (thinOf(s, q, by, now) || iceBlock(s, q, by, now))) return; // 피오니의 납작 종이, 툰드라가 건넨 방패
  if (shot && wallPush(s, by, q, dmg, now)) return; // 앵커의 밀고 가는 벽
  if(q.dive>now)return; // 숨비의 잠수: 바닥 밑에 있다
  if(q.reshell && q.reshell<=now){q.shell=q.glaze;q.reshell=q.glaze=0;}
  if(q.shell>now){dmg=Math.min(8,dmg);q.shell=0;if(q.glaze>now)q.reshell=now+2200;}
  if(by && by!==q && WEAPONS[src]){
    if((s.tools||[]).some(function(z){return z.key==='mist0' && z.t===q.t && z.end>now && crosses(z,by,q);}))dmg=Math.round(dmg*.75); // 미스트의 물의 장막
    if(by.t!==q.t&&s.br.some(function(b){return ownGlass(b,by.t)&&brHit(s,b,by.x,by.y,(by.z||0)+30,q.x,q.y,(q.z||0)+30);}))dmg=Math.round(dmg*CWALL_THRU); // 수정 벽을 지난 우리 편 총알은 약해진다
    if(by.t!==q.t){splitBeam(s,by,q,dmg,src,now); chillHit(s,by,q,now); if(!noLink){dmg+=mixEdge(s,by,q,now);shockShare(s,by,q,dmg,src,now);mixBond(s,by,q,dmg,src,now);}} // 루멘의 분광막, 툰드라의 언 방아쇠, 닉스의 감전
    if(q.rain>now && !near(by,q.x,q.y,RAIN_FAR))dmg=Math.round(dmg*.5); // 미스트의 폭우
    if(by.pink>now&&by.t!==q.t){dmg+=PINK;by.pink=0;} // 팔레트의 분홍 웅덩이
    if(q.t!==by.t)dmg=Math.round(dmg*backed(s,q,by,now)*pushOwn(s,by,q,now)*spinOf(s,by,q,now)); // 앵커의 등 맞대기와 밀고 가는 벽, 한울 남매의 태극
    if(by.gear>now && ++by.teeth%3===0)dmg+=22;
    if(by.paint>now){q.trail=now+5000;by.paint=0;}
    if(by.echo>now){q.jammed=now+1300;by.echo=0;}
    if(by.chorus>now)teamOf(s,by.t).forEach(function(m){if(m.al&&m!==by&&m.hp<100)m.hp=Math.min(100,m.hp+4);});
    if(q.reflect>now){q.reflect=0;by.dazzle=now+850;}
    if(q.plate>now){q.plate=0;q.ar=Math.min(50,(q.ar||0)+Math.min(25,Math.floor(dmg/2)));}
    if(q.hull>now && Math.cos(q.a-Math.atan2(by.y-q.y,by.x-q.x))<0)dmg=Math.round(dmg*.25);
    if(q.freeRun>now && q.moving>now)dmg=Math.round(dmg*.5);
  }
  if (q.arm > now) dmg = Math.round(dmg / 2);
  if ((s.zn || []).some(function (z) { return z.kind === 'ward' && z.team === q.t && z.end > now && on(s, q, z, z.r); })) dmg = Math.round(dmg / 2); // 워든의 성역 안: 피해 절반
  if (!noLink) for (var gk in s.pl) { var gd = s.pl[gk]; // 워든의 수호 고리: 피해의 절반을 워든이 대신 받는다
    if (gd.lk && gd.lk.end > now && gd.al && gd !== q && s.pl[gd.lk.to] === q) { var half = dmg >> 1; dmg -= half; if (half) hurt(s, by, gd, half, src, 'body', now, 1); break; } }
  if (q.debt > now && dmg > 0) { for (var ok in s.pl) if (s.pl[ok] === by) (q.owe = q.owe || []).push([ok, dmg, src, part]); if (by) return; } // 제로의 밀린 3초: 적어 두었다가 oweTick이 한 번에 준다
  var back = shot && may(q, 'justia') && dmg > 0 && toolOf(s, idOf(s, q), 'justia2', now) ? Math.round(Math.min(dmg, q.hp + (q.ar || 0)) / 2) : 0;
  wound(s, by, q, dmg, src, part, now);
  if (back && by.al) { haruNews(s, 'penal', by.z || 0, [idOf(s, q), idOf(s, by), Math.round(q.x), Math.round(q.y), Math.round(by.x), Math.round(by.y)]); hurt(s, q, by, back, 'justia', 'body', now, 1); } // 유스티아의 같은 벌: 준 피해의 절반을 되받는다
}
function wound(s, by, q, dmg, src, part, now) { // 줄일 것을 다 줄인 피해를 실제로 준다
  if (may(q, 'geumeum') && dmg > 0) maskOff(s, idOf(s, q)); // 맞아도 빌린 모습이 풀린다
  (q.log = q.log || []).push([by ? by.n : '?', src, part, dmg]);
  var byId = null, k; if (by) for (k in s.pl) if (s.pl[k] === by) byId = k;
  if (byId != null && by.t !== q.t) (q.dm = q.dm || {})[byId] = now; // 누가 언제 피해를 줬는지 (도움 계산용)
  var trial = (s.tools || []).filter(function (z) { return z.key === 'justia3' && z.on && z.end > now && s.pl[z.by] === q; })[0], guard = trial ? Math.min(trial.to[6], dmg) : 0; if (guard) trial.to[6] -= guard; // 재판을 연 유스티아의 방어막이 가장 먼저 받는다
  var soak = guard + (bare(s, q, now) ? 0 : Math.min(q.ar || 0, dmg - guard)); q.ar = (q.ar || 0) - soak + guard; // 그다음은 방탄복
  if (byId != null && by.t !== q.t && dmg > 0) { var real = Math.min(dmg, soak + Math.max(1, q.hp)); if (q.mon !== 3) ct(s, by, 'dm', real); /* 보스의 큰 체력으로 과제를 채우지 않게 */ by.rdm = (by.rdm || 0) + real; (s.enc || (s.enc = [])).push([now, idOf(s, q), by.t, real]); if (s.enc.length > 200) s.enc.shift(); courtDeal(s, byId, q, real, now); if (q.mon === 1) gtHarm(by, real); }
  q.hp -= dmg - soak; if (q.und > now && q.hp < 1) q.hp = 1; // 아이언의 불굴: 쓰러지지 않는다
  var doll = q.hp <= 0 && eyed(s, q); if (doll) { doll.body.hp = Math.max(1, doll.body.hp - DOLL_PAIN); dollOut(s, q, doll, now); q.jammed = Math.max(q.jammed || 0, now + 700); return; } // 볼토: 부서진 것은 인형이고, 몸은 조금 다칠 뿐 쓰러지지 않는다
  if (dmg > soak) bleed(s, q, dmg - soak, now); // 헤이븐의 지혈
  if (q.hp <= 0 && mixVigil(s, q, now)) return;
  if (q.hp > 0 || wake(s, by, q, now) || downed(s, byId, q, src, now)) return;
  rollCall(s, by, q, now);
  dropDevice(s, q, now); // 장치를 들고 죽으면 그 자리에 떨어진다
  var dg = gunIn(q, false) || gunIn(q, true); if (dg[0] !== 'pistol') layGun(s, q, dg, Object.assign(dropAt(s, q), { t: now })); // 죽으면 주무기를, 없으면 산 권총을 떨어뜨린다
  q.al = false; q.did0 = s.sp;
  if (by && by.t !== q.t) { // 처치 효과. 이 한 명으로 라운드가 끝나고(공격팀은 장치를 설치하기 전에만) 스킨이 영웅부터면 막킬: [x, y, 스킨 번호, 쏜 사람]
    var gun = WEAPONS[src] || src === 'knife', fk = !gun ? 0 : src === 'knife' ? wears(by, 'knife') : skinOf(by);
    var last = FIN_SEC[fk] && (s.qk ? qkLast(s, by, src) : !teamOf(s, q.t).some(function (m) { return m.al; })) && (s.ph === 'live' || s.ph === 'planted' && q.t !== atkTeam(s));
    var grow = GROW.indexOf(fk) >= 0, kn = tallyOf(by, fk), grown = grow && kn >= 5; if (grow) { by.zk = Object.assign({}, by.zk); by.zk[fk] = Math.min(5, kn + 1); } // 확정된 처치만, 우리 편과 자신은 빼고 센다
    if (last) { s.fin = now; s.fsec = FIN_SEC[fk]; }
    if (fk) s.ev.push({ q: ++s.seq, t: last ? 'fin' : 'kfx', by: '', z: flAt(s, q.x, q.y, q.z), v: [Math.round(q.x), Math.round(q.y), fk].concat(last ? [byId] : []).concat(grow ? [last ? by.zk[fk] : grown ? 1 : 0] : []) }); // 시즌 총: 마무리는 단계를, 처치 효과는 이미 5단계였는지를 함께 보낸다
  }
  if (ZERO_RESET === 'death') q.zk = {};
  q.wk = q.o = null; q.w = 'pistol'; gunNews(q); q.ar = 0; q.d++; if (by && by.bot && by.t !== q.t) q.ad = (q.ad || 0) + 1; q.lk = q.bm = null;
  var prize = by && by.t !== q.t ? bounty(s, q) : 0; q.run = 0; // 우리 편이나 자기 스킬에 쓰러지면 현상금은 그냥 사라진다
  if (prize) s.ev.push({ q: ++s.seq, t: 'bounty', by: '', v: [byId, prize] });
  steal(s, byId, by, q); q.loot = null; if (q.c === 'corvin' && q.sk) q.sk[1] = 0;
  if (by && by.t !== q.t) { by.k++; if (q.bot) by.ak = (by.ak || 0) + 1; if (by.al) by.run = (by.run || 0) + 1; by.cr = Math.min(MAX_CR, by.cr + KILL_CR + prize); by.u = Math.min(ULT, (by.u || 0) + 1); thumbs(s, byId, now); duel(s, by, q); if (s.qk) qkKill(s, by, src, q); }
  var helps = []; // 도움: 쓰러지기 전 10초 안에 피해를 준 다른 사람 (처치한 사람 제외)
  for (k in q.dm || {}) if (k !== byId && s.pl[k] && now - q.dm[k] <= 10000) { s.pl[k].as = (s.pl[k].as || 0) + 1; if (q.bot) s.pl[k].aa = (s.pl[k].aa || 0) + 1; ct(s, s.pl[k], 'a'); helps.push(s.pl[k].n); }
  ct(s, q, 'd');
  if (by && by.t !== q.t) {
    if (fk === REQUIEM) { ct(s, by, 'rq'); by.rq = Math.min(999999, (by.rq || 0) + 1); }
    ct(s, by, 'k'); ct(s, by, gun ? 'k_' + src : 'ks'); if (part === 'head') ct(s, by, 'hs'); if (last) ct(s, by, 'fin'); if (!by.al) ct(s, by, 'gh'); else if (by.hp <= 20) ct(s, by, 'low');
    if (WEAPONS[src] && Math.hypot(q.x - by.x, q.y - by.y) >= 900) ct(s, by, 'far'); var first = s.fb !== s.sp; if (first) { s.fb = s.sp; ct(s, by, 'fb'); }
    for (k in s.pl) if (s.pl[k] === q) break; // k: 쓰러진 사람의 번호
    var back = by.nem === k; if (back) { by.nem = null; ct(s, by, 'rg'); } if (byId != null) q.nem = byId; // 되갚기
    if (by.al && q.won3 && now - q.won3 <= 3000) ct(s, by, 'tr'); by.won3 = now; q.won3 = 0; // 방금 우리 편을 쓰러뜨린 적
    if (s.ph === 'planted') ct(s, by, 'pk'); if (WEAPONS[src] && Math.hypot(q.x - by.x, q.y - by.y) <= 130) ct(s, by, 'nr');
    by.rk = (by.rk || 0) + 1; if (by.rk > 1 && by.rk < 6) ct(s, by, 'm' + by.rk);
    if (byId != null && (first || back || by.rk > 1)) s.ev.push({ q: ++s.seq, t: 'spree', by: '', v: [byId, first || by.rk > 1 ? by.rk : 0, back ? k : ''] }); // [누구, 이번 라운드 몇 번째 처치(1은 라운드의 첫 킬, 0은 복수만), 되갚은 상대]
  }
  q.dm = null; q.kb = by && by !== q ? byId : null;
  for (k in s.pl) if (s.pl[k] === q) s.lk = byId != null && by.t !== q.t ? { id: k, by: byId, t: q.t, at: now } : null; // 마지막으로 쓰러진 사람. 상대가 쓰러뜨린 것만
  say(s, (by ? by.n : '?') + (helps.length ? ' + ' + helps.join(', ') : '') + ' ▸ ' + q.n + (part === 'head' ? q.mon & 1 ? ' (등의 핵)' : ' (머리)' : '') + (by === q ? ' (자기 스킬)' : by && by.t === q.t ? ' (우리 편)' : '') + (prize ? ' · 현상금 +' + prize : ''), now);
  if (by && by.t !== q.t && by.al && by.run === BOUNTY.from && bounty(s, by)) say(s, by.n + ' 님에게 현상금 ' + bounty(s, by), now);
}
function swapMark(s, p, now, far) { // 자리를 바꿀 적: 바라보는 쪽 앞에서 겨눈 선에 가장 가까운, 벽에 안 가린 적
  var best = null, bd = 60;
  for (var k in s.pl) { var q = s.pl[k]; if (!q.al || q.t == null || q.t === p.t || q.fly || q.inv > now || !near(q, p.x, p.y, far || SWAP_FAR)) continue;
    var dx = q.x - p.x, dy = q.y - p.y, ahead = dx * Math.cos(p.a) + dy * Math.sin(p.a), off = Math.abs(dy * Math.cos(p.a) - dx * Math.sin(p.a)); if (ahead > 0 && off < bd && sees(s, p, q)) { bd = off; best = k; } }
  return best;
}
function swapNews(s, how, a, b) { var p = s.pl[a], q = s.pl[b], at = function (o) { return o ? [Math.round(o.x), Math.round(o.y), Math.round(o.gz || 0)] : [0, 0, 0]; }; s.ev.push({ q: ++s.seq, t: 'swp', by: '', v: [how, a, b].concat(at(p), at(q)) }); } // how: 0 걸림, 1 바뀜, 2 끊김. 자리는 바뀌기 전의 것
function swapTick(s, now) { // 1초 동안 서로 보이면 자리를 맞바꾼다. 그 사이 벽에 가리거나 누가 쓰러지면 끊긴다
  s.swp = (s.swp || []).filter(function (o) {
    var p = s.pl[o.a], q = s.pl[o.b], ok = p && q && p.al && q.al && !p.fly && !q.fly && sees(s, p, q); if (ok && o.at > now) return true;
    swapNews(s, ok ? 1 : 2, o.a, o.b); if (!ok) return false;
    var spot = function (o) { return [o.x, o.y, o.gz || 0]; }, was = spot(p); moveTo(p, spot(q)); moveTo(q, was); return false; });
}
function oweTick(s, now) { // 밀린 3초가 끝나면 쌓인 피해가 한 번에 들어온다. 그 사이 쓰러진 적의 피해는 사라진다
  for (var k in s.pl) { var q = s.pl[k], owe = q.owe; if (!owe || q.debt > now) continue;
    q.owe = null; q.debt = 0; var left = q.al ? owe.filter(function (o) { return s.pl[o[0]] && s.pl[o[0]].al; }) : [];
    s.ev.push({ q: ++s.seq, t: 'owe', by: '', z: q.z || 0, v: [Math.round(q.x), Math.round(q.y), left.reduce(function (n, o) { return n + o[1]; }, 0), k] });
    left.forEach(function (o) { if (q.al && s.pl[o[0]]) wound(s, s.pl[o[0]], q, o[1], o[2], o[3], now); }); }
}
// ---- 페로: 휘는 총열은 화면이 총알을 비끼게 하고(index.html shoot), 나머지 셋은 여기서 센다 ----
var PLATE_MS = 4000, BITE_MS = 1200, BITE_DMG = 80, YANK_MS = 1500, YANK_DMG = 40, YANK_R = 26;
function yankTick(s, now) { // 돌아오는 고철: 박힌 고철이 1.5초 뒤, 그때 주인이 선 자리로 곧게 날아온다. 사이에 있으면 우리 편도 맞는다. 벽을 만나면 거기서 멈춘다
  (s.tools || []).forEach(function (z) { var p = s.pl[z.by]; if (z.key !== 'ferro1' || z.bit || !p) return; z.a = Math.atan2(p.y - z.y, p.x - z.x); if (now < z.start + YANK_MS) return; z.bit = 1; z.end = now; if (!p.al) return;
    var L = Math.hypot(p.x - z.x, p.y - z.y) || 1, c = (p.x - z.x) / L, d = (p.y - z.y) / L, up = ((p.z || 0) - (z.z || 0)) / L, h0 = (z.z || 0) + 24, far = 0;
    while (far < L && clear(s, z.x, z.y, z.x + c * Math.min(L, far + 10), z.y + d * Math.min(L, far + 10), h0, h0 + up * Math.min(L, far + 10))) far += 10; far = Math.min(far, L);
    living(s, p).forEach(function (m) { var t = (m.x - z.x) * c + (m.y - z.y) * d, off = Math.abs((m.x - z.x) * d - (m.y - z.y) * c), h = h0 + up * t - (m.z || 0); if (t > -YANK_R && t < far + 8 && off < YANK_R && h > -10 && h < 60) hurt(s, p, m, YANK_DMG, 'ferro', 'body', now); });
    s.ev.push({ q: ++s.seq, t: 'yank', by: '', z: z.z || 0, v: [z.x, z.y, Math.round(h0), Math.round(z.x + c * far), Math.round(z.y + d * far), Math.round(h0 + up * far), z.t] }); });
}
function biteTick(s, now) { // 맞물리는 철벽: 1.2초 뒤 두 벽이 닫히며 사이의 사람을 문다. 닫힌 벽은 남아 길을 막는다
  (s.tools || []).forEach(function (z) { if (z.key !== 'ferro3' || z.bit || now < z.start + BITE_MS) return; z.bit = 1;
    var b = z.to, q = s.pl[z.by], side = b[4], mid = side ? z.y : z.x, at = { x: z.x, y: z.y, z: z.z };
    for (var id in s.pl) { var m = s.pl[id]; if (!m.al || m.t == null || !inRect(m.x, m.y, 14, b) || !on(s, m, at, 1e4)) continue;
      if (inRect(m.x, m.y, 0, b)) hurt(s, q, m, BITE_DMG, 'ferro', 'body', now);
      var d = side ? m.y - mid : m.x - mid; if (m.al && Math.abs(d) < 24) shove(s, m, side ? (d < 0 ? -1 : 1) * Math.PI / 2 : d < 0 ? Math.PI : 0, 40 - Math.abs(d)); } // 벽 끝에 걸친 사람도 비켜 서게 한다. shove는 10씩 민다
    dcHit(s, z.t, at, 60, now, { by: q, dmg: BITE_DMG, src: 'ferro' });
    var w = side ? [b[0], mid - 8, b[2], 16] : [mid - 8, b[1], 16, b[3]]; // 밀려날 틈이 없어 아직 낀 사람이 있으면 벽은 안 남는다
    for (id in s.pl) if (s.pl[id].al && inRect(s.pl[id].x, s.pl[id].y, 14, w) && on(s, s.pl[id], at, 1e4)) return;
    s.br.push({ id: ++s.seq, team: z.t, hp: WALL_HP, r: w, z: z.z, end: now + 5000, fold: 'ferro3' }); });
}
// ---- 제로의 멈춘 연막: 3초 동안 겉면에 닿은 총알(누구 것이든)이 그 자리에 섰다가, 한꺼번에 가던 길을 마저 간다 ----
var SWAP_MS = 1000, SWAP_FAR = 600; // 제로의 C: 이만큼 뒤에, 이만큼 안에서 (index.html의 swapAim과 같다)
var HOLD = 3000, HUNG_MAX = 40, HUNG_CAP = 70; // HUNG_CAP: 한 번에 풀려난 총알들이 한 사람에게 주는 피해의 끝
function hang(s, id, p, x1, y1, z1, x2, y2, z2, now) { // 총알이 멈출 연막이 길에 있으면 거기 세우고 멈춘 자리를 돌려준다. 연막은 높이 10을 가운데로 하는 공이다 (index.html의 그림과 같다)
  var d = [x2 - x1, y2 - y1, z2 - z1], len = Math.hypot(d[0], d[1], d[2]) || 1, at = 1, o = null; p.hung = 0;
  s.sm.forEach(function (m) { if (!(m.hold > now)) return;
    var f = [x1 - m.x, y1 - m.y, z1 - (m.z || 0) - 10], b = (f[0] * d[0] + f[1] * d[1] + f[2] * d[2]) / len / len, c = (f[0] * f[0] + f[1] * f[1] + f[2] * f[2] - m.r * m.r) / len / len, t = c <= 0 ? Math.min(1, 24 / len) : b * b >= c ? -b - Math.sqrt(b * b - c) : 2; // 안에서 쏘면 총구 바로 앞에 선다
    if (t >= 0 && t < at) { at = t; o = m; } });
  if (!o) return null;
  var q = [x1 + d[0] * at, y1 + d[1] * at, z1 + d[2] * at].map(Math.round), w = WEAPONS[p.w]; p.hung = now;
  if (o.hung.length < HUNG_MAX) {
    o.hung.push({ by: id, t: p.t, q: q, d: [d[0] / len, d[1] / len, d[2] / len], w: p.w, dmg: w.dmg, far: Math.max(0, w.range - len * at) });
    s.ev.push({ q: ++s.seq, t: 'hung', by: '', z: o.z, v: q.concat(+Math.atan2(d[1], d[0]).toFixed(3), +(d[2] / Math.max(1, Math.hypot(d[0], d[1]))).toFixed(3), p.t, o.x, o.y) });
  }
  return q;
}
function thaw(s, o, now) { // 멈춰 있던 총알을 모두 놓아 준다
  var took = {}; s.ev.push({ q: ++s.seq, t: 'thaw', by: '', z: o.z, v: [o.x, o.y, o.r, o.hung.length] });
  o.hung.forEach(function (b) {
    var by = s.pl[b.by], flat = Math.hypot(b.d[0], b.d[1]) || 1, best = null, bd = b.far, k; if (!by) return;
    for (k in s.pl) { var m = s.pl[k]; if (!m.al || m.t == null || m.t === b.t) continue;
      var t = ((m.x - b.q[0]) * b.d[0] + (m.y - b.q[1]) * b.d[1]) / flat, off = Math.abs((m.x - b.q[0]) * b.d[1] - (m.y - b.q[1]) * b.d[0]) / flat, h = b.q[2] + b.d[2] / flat * t - (m.z || 0);
      if (t > 0 && t < bd && off < 12 && h > -4 && h < 44 && clear(s, b.q[0], b.q[1], m.x, m.y, b.q[2], (m.z || 0) + 30)) { bd = t; best = k; } }
    if (best == null) return; var dmg = Math.min(b.dmg, HUNG_CAP - (took[best] || 0)); if (dmg <= 0) return;
    took[best] = (took[best] || 0) + dmg; hurt(s, by, s.pl[best], dmg, b.w, 'body', now);
  });
  o.hung = [];
}
// ---- 제로의 모두 열림: 노크 1초 뒤 3초 동안 네모 안의 벽이 사라진다. 맵 둘레와 셔터는 남는다. 자르는 셈은 index.html의 cutWalls ----
var OPEN_R = 220;
function openTick(s, now) { var o = s.open; if (!o) return; if (now >= o.end) shutWalls(s, now); else if (!o.on && now >= o.at) o.on = 1; }
function shutWalls(s, now) { // 벽이 돌아온다. 벽 속이나 길이 닿지 않는 곳에 있던 사람과 물건은 가장 가까운 길로 옮긴다
  s.open = null; var g = GEO && GEO[s.map]; if (!g || !g.sites) return;
  var f = field(s, Math.floor((g.sites[0].x + 45) / CELL), Math.floor((g.sites[0].y + 45) / CELL)), N = f.W * f.H;
  var way = function (o, r) { // 반지름 r 안에서 걸어갈 수 있는 가장 가까운 칸
    var best = null, bd = r; f.d.forEach(function (d, n) { if (d >= 1e9 || Math.abs(f.hs[n] - (o.z || 0)) > 40) return; var x = n % N % f.W * CELL + CELL / 2, y = Math.floor(n % N / f.W) * CELL + CELL / 2, e = Math.hypot(x - o.x, y - o.y); if (e < bd) { bd = e; best = [x, y]; } }); return best; };
  var lost = function (o, rad) { return inWall(s, o.x, o.y, rad, o.z) || !(g.top && g.top(o.x, o.y, o.z || 0) > 12) && !way(o, 75); };
  for (var k in s.pl) { var q = s.pl[k], ft = { x: q.x, y: q.y, z: q.gz || 0 }; if (!q.al || q.t == null || q.fly || !lost(ft, 11)) continue; // 뛰고 있어도 발밑 바닥으로 본다
    var to = way(ft, 1e9); if (to) { q.x = q.ox = to[0]; q.y = q.oy = to[1]; q.fx = to; q.mb = q.tr = q.rp = null; } }
  (s.dr || []).concat(s.dd || [], s.dev || [], (s.ob || []).filter(function (o) { return o.k !== 'wire'; })).forEach(function (o) { if (lost(o, 4)) { var at = way(o, 1e9); if (at) { o.x = at[0]; o.y = at[1]; } } });
}
// ---- 하루 ----
var TIE_FAR = 160, TIE_MS = 5000, LACE_MS = 2500, KNOCK_MS = 1000, NEEDLE_MS = 3000; // TIE_FAR: 묶인 둘이 떨어질 수 있는 거리(index.html의 tieHold와 같다)
function knockAt(s, p) { var g = GEO && GEO[s.map], z = flAt(s, p.x, p.y, p.gz || p.z), o = g && g.knockAt && g.knockAt(g, walls(s), boxes(s, g), p.x, p.y, z, p.a); // 두드릴 수 있는 벽이면 나올 자리까지. 벽을 재는 셈은 index.html의 knockAt
  return o && o.to && !s.br.some(function (b) { return !b.fake && inRect(o.to[0], o.to[1], 14, b.r) && on(s, { x: 0, y: 0, z: b.z }, { x: 0, y: 0, z: o.to[2] }, 1); }) ? o : null; }
function haruOk(s, p, k, now) { return k === 1 ? !!knockAt(s, p) && !(s.knk || []).some(function (o) { return s.pl[o.a] === p; }) : k === 2 ? !p.ndl && !(s.hold && s.hold.end > now) : k === 3 ? !(s.song && s.song.end > now) : true; } // 쓸모없이 스킬이 닳지 않게 먼저 본다
function haruNews(s, t, z, v) { s.ev.push({ q: ++s.seq, t: t, by: '', z: z, v: v }); }
function laceCut(s, p, e, now) { // 총알이 적의 끈을 지나거나 끈 바로 옆 바닥에 박히면 끊긴다
  if (!s.tools || ![e.x2, e.y2].every(num)) return;
  s.tools.forEach(function (o) { if (o.key !== 'haru0' || o.t === p.t || o.end <= now) return;
    var c = -Math.sin(o.a), n = Math.cos(o.a), z0 = num(e.z1) ? e.z1 : 30, z1 = num(e.z2) ? e.z2 : 30, dx = e.x2 - p.x, dy = e.y2 - p.y, side = (p.x - o.x) * n - (p.y - o.y) * c, w = dy * c - dx * n, t = Math.abs(w) > 1e-6 ? side / w : -1, at = t >= 0 && t <= 1 ? [p.x + dx * t, p.y + dy * t, z0 + (z1 - z0) * t] : null, h = o.z || 0;
    if (at && near(o, at[0], at[1], o.r + 4) && at[2] < h + 14 && at[2] > h - 8 || Math.abs(z1 - h) < 14 && segDist(e.x2, e.y2, o.x - c * o.r, o.y - n * o.r, o.x + c * o.r, o.y + n * o.r) < 12) { o.end = now; haruNews(s, 'lace', h, [2, Math.round(o.x), Math.round(o.y)]); } });
}
function haruTick(s, now) {
  (s.tools || []).forEach(function (o) { if (o.key !== 'haru0' || o.end <= now) return; // 신발 끈: 밟은 순간을 놓치지 않게 지난 자리와 이은 선으로 본다
    var c = -Math.sin(o.a) * o.r, n = Math.cos(o.a) * o.r, was = o.was || {}; o.was = {};
    for (var k in s.pl) { var m = s.pl[k], b = was[k]; if (!m.al || m.t == null || m.t === o.t || m.fly || k === o.who || !on(s, m, o, 1e4) || (m.z || 0) - (o.z || 0) > 12) continue; // 뛰어넘으면 안 걸린다
      o.was[k] = [m.x, m.y]; var side = function (x, y) { return (x - o.x) * n - (y - o.y) * c; };
      var hit = segDist(m.x, m.y, o.x - c, o.y - n, o.x + c, o.y + n) < 11 || b && Math.hypot(b[0] - m.x, b[1] - m.y) < 160 && side(b[0], b[1]) * side(m.x, m.y) < 0 && segCross(b[0], b[1], m.x, m.y, o.x - c, o.y - n, o.x + c, o.y + n);
      if (!hit || (s.tie || []).some(function (q) { return q.a === k || q.b === k; })) continue;
      var f = o.who && s.pl[o.who]; if (f && f.al && near(f, m.x, m.y, TIE_FAR)) { (s.tie = s.tie || []).push({ a: o.who, b: k, end: now + TIE_MS }); o.end = now; haruNews(s, 'lace', o.z, [1, Math.round(m.x), Math.round(m.y), o.who, k]); return; }
      if (!o.who) { o.who = k; o.end = Math.min(o.end, now + LACE_MS); m.root = Math.max(m.root || 0, now + 1200); haruNews(s, 'lace', o.z, [0, Math.round(m.x), Math.round(m.y), k]); } } });
  s.tie = (s.tie || []).filter(function (o) { var a = s.pl[o.a], b = s.pl[o.b], d = a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 1e9; if (o.end <= now || !a || !b || !a.al || !b.al || d > TIE_FAR * 2) return false; // 순간이동으로 멀어지면 끊긴다
    if (d > TIE_FAR + 8) { var run = [a, b].filter(function (m) { return m.moving > now + 250; }); (run.length ? run : [a, b]).forEach(function (m, i, l) { var q = m === a ? b : a; shove(s, m, Math.atan2(q.y - m.y, q.x - m.x), (d - TIE_FAR) / l.length + 6); }); } // 화면이 먼저 막고, 넘어선 만큼은 여기서 당긴다
    return true; });
  s.knk = (s.knk || []).filter(function (o) { var p = s.pl[o.a], ok = p && p.al && !p.fly && near(p, o.x, o.y, 60); if (ok && o.at > now) return true; // 1초 안에 쓰러지거나 벽에서 떨어지면 안 나간다
    ok = ok && !inWall(s, o.to[0], o.to[1], 10, o.to[2]) && !s.br.some(function (b) { return !b.fake && inRect(o.to[0], o.to[1], 14, b.r) && Math.abs((b.z || 0) - o.to[2]) < 40; });
    haruNews(s, 'knock', o.to[2], [ok ? 1 : 2, o.a, Math.round(o.x), Math.round(o.y), Math.round(o.to[0]), Math.round(o.to[1]), Math.round(o.to[2])]); if (!ok) return false;
    p.x = p.ox = o.to[0]; p.y = p.oy = o.to[1]; p.z = p.gz = o.to[2]; p.fx = o.to.map(Math.round); p.mb = p.tr = p.rp = p.via = null; return false; });
  if (s.hold && s.hold.end <= now) s.hold = null;
  if (s.hold && !(s.pl[s.hold.by] && s.pl[s.hold.by].al)) { s.end -= s.hold.end - now; s.hold = null; } // 쓰러뜨리면 바늘이 다시 간다
  var g = s.song; if (!g) return; if (g.end <= now || g.at > now && !(s.pl[g.by] && s.pl[g.by].al)) { s.song = null; return; } // 노래하는 동안 쓰러뜨리면 노래가 끊긴다
  if (g.at <= now) foes(s, g.t).forEach(function (m) { var from = g.at + 300; if (g.hit.indexOf(m) >= 0 || m.fly || m.rp || !(m.moving - 550 > from || m.report > from)) return; // 0.3초는 인터넷이 늦은 몫. moving은 움직인 때 + 550
    g.hit.push(m); m.root = Math.max(m.root || 0, now + 1500); kitMark(m, g.t, now + 1500); for (var k in s.pl) if (s.pl[k] === m) haruNews(s, 'seen', m.z || 0, [Math.round(m.x), Math.round(m.y), k]); });
}
function segCross(ax, ay, bx, by, cx, cy, dx, dy) { var f = function (px, py, qx, qy, x, y) { return (qx - px) * (y - py) - (qy - py) * (x - px); }; return f(ax, ay, bx, by, cx, cy) * f(ax, ay, bx, by, dx, dy) <= 0 && f(cx, cy, dx, dy, ax, ay) * f(cx, cy, dx, dy, bx, by) <= 0; } // 두 선분이 만나는가
// ---- 살아 있는 맵: 라운드마다 뚫리는 벽이 바뀌고, 경기 중에 사건이 하나 일어난다 ----
// s.lv = { op: 뚫린 벽 번호(-1 없음), k: 사건(fall 다리 무너짐, dark 정전, storm 눈보라 같은 날씨), i: 무너질 다리 번호, ph: 0 아직 1 예고 2 일어남 3 끝남, at: 다음 단계로 가는 시각 }
// 대회(s.cup)와 튜토리얼(s.calm)에서는 없다. 그때는 뚫리는 벽이 모두 막혀 있어 원래 맵 그대로다
var LIVE_WARN = 4000, LIVE_LONG = { dark: 14000, storm: 18000 }, LIVE_SEE = { dark: 380, storm: 460 }, FALL_DMG = 40; // LIVE_SEE: 이보다 먼 적은 안 보인다 (index.html의 LIVESEE와 같다)
function other(n, not) { var i = Math.floor(Math.random() * (not >= 0 && n > 1 ? n - 1 : n)); return not >= 0 && n > 1 && i >= not ? i + 1 : i; } // 0~n-1 가운데 지난번(not)과 다른 것
function liveStart(s) {
  var g = GEO && GEO[s.map], was = s.rd ? s.lvWas || {} : {}; s.lv = null;
  if (s.cup || s.calm || !g || !g.brk || !g.brk.length) return;
  var ks = ['fall', 'dark', 'storm'], k = ks[other(3, ks.indexOf(was.k))];
  s.lv = { op: other(g.brk.length, was.op == null ? -1 : was.op), k: k, i: k === 'fall' ? other(g.fall.length, was.f == null ? -1 : was.f) : 0, ph: 0, at: 0 };
  s.lvWas = { k: k, op: s.lv.op, f: k === 'fall' ? s.lv.i : was.f };
}
function liveTick(s, now) { // 경기 중일 때만 부른다
  var v = s.lv; if (!v || v.ph === 3) return;
  if (!v.at) v.at = now + 14000 + Math.floor(Math.random() * 18000); // 라운드가 시작되고 14~32초 뒤에 예고
  if (now < v.at) return;
  if (v.ph === 0) { v.ph = 1; v.at = now + LIVE_WARN; }
  else if (v.ph === 1) { v.ph = 2; if (v.k === 'fall') { v.at = Infinity; crush(s, GEO[s.map].fall[v.i], now); } else v.at = now + LIVE_LONG[v.k]; }
  else v.ph = 3;
}
function liveSee(s) { return s.lv && s.lv.ph === 2 && LIVE_SEE[s.lv.k] || 1e9; }
function liveKey(s) { var v = s.lv; return (v ? '|' + v.op + (v.k === 'fall' && v.ph === 2 ? 'f' + v.i : '') : '') + (s.hg ? 'h' + s.hg.k : '') + (s.hd ? 'h' + s.hd.i : '') + (s.pm ? 'p' + s.pm.on : '') + (s.bl ? 'b' + (s.bl.at ? 9 : s.bl.i) : ''); } // 벽 모양이 달라지면 달라지는 이름
function crush(s, r, now, what, most) { // 다리나 건물이 떨어진 자리: 밑에 있던 사람은 다치고(쓰러지지는 않는다) 길 한쪽으로 밀려난다. 떨어져 있던 물건도 비켜난다
  var out = function (o, pad) { // 길을 가로지르는 잔해의 얇은 쪽으로, 가까운 편부터. 양쪽이 다 벽이면 긴 쪽으로, 옆벽에 붙어 있었으면 가운데로 당겨서
    var thin = r[2] < r[3], first;
    for (var n = 0; n < 8; n++) { var w = n < 4 ? thin : !thin, a = w ? 0 : 1, half = r[a + 2] / 2 + pad, c = r[a] + r[a + 2] / 2, side = ((w ? o.x : o.y) < c ? -1 : 1) * (n % 2 ? -1 : 1), e = w ? o.y : o.x; if (n & 2) e = clamp(e, r[1 - a] + 17, r[1 - a] + r[3 - a] - 17);
      var at = [Math.round(w ? c + side * half : e), Math.round(w ? e : c + side * half)]; first = first || at; if (!inWall(s, at[0], at[1], 15)) return at; }
    return first;
  };
  for (var k in s.pl) { var q = s.pl[k]; if (!q.al || q.t == null || q.fly || !inRect(q.x, q.y, 14, r)) continue;
    var dmg = Math.min(most == null ? FALL_DMG : most, q.hp - 1), at = out(q, 20); if (dmg > 0) { q.hp -= dmg; (q.log = q.log || []).push([what || '무너진 다리', 'fall', 'body', dmg]); }
    q.x = q.ox = at[0]; q.y = q.oy = at[1]; q.fx = at; q.mb = null; q.tr = null; }
  (s.dr || []).concat(s.dd || []).forEach(function (o) { if (inRect(o.x, o.y, 10, r)) { var at = out(o, 20); o.x = at[0]; o.y = at[1]; } });
  s.ob = (s.ob || []).filter(function (o) { return !inRect(o.x, o.y, 4, r); });
}
// ---- 놀이공원의 놀이기구. 자리는 index.html의 MAPS.park(turn, train, guns, glass, belts)에 있고, 다른 맵에서는 아무 일도 하지 않는다 ----
var TURN_CD = 2500, TRAIN_GAP = 14000, TRAIN_DMG = 35, GLASS_HP = 60, BELT_V = 95; // BELT_V: 무빙워크가 옮겨 주는 속도 (index.html의 BELTV와 같다)
function rideStart(s, g, now) {
  s.tn = g && g.train ? { at: now + prepMs(s) + 9000 + Math.floor(Math.random() * 5000), hit: {}, r: null } : null; s.gnT = ((g && g.guns) || []).map(function () { return 0; });
  s.hg = g && g.hang ? { k: s.rd % 2, at: now + prepMs(s) + 15000 } : null; // 라운드마다 다른 묶음이 내려온 채로 시작한다
  s.sea = g && g.sea ? { at: now + prepMs(s) + 15000 + Math.floor(Math.random() * 5000) } : null; // 고래섬: 다음 밀물이 차는 시각
  if (g && g.turn) g.turn.forEach(function (d, i) { s.dw[d] = (i < 2) === (s.rd % 2 === 0) ? 0 : 1; }); // 회전목마는 라운드마다 다른 쪽이 열린 채로 시작한다
  if (g && g.glass) g.glass.forEach(function (r, i) { s.br.push({ id: ++s.seq, team: null, hp: GLASS_HP, r: r.slice(0, 4), z: 0, end: now + 1e9, mir: i + 1 }); }); // 요술 거울: 총에 맞으면 깨지고 길이 된다
}
// 종탑: 하늘에 거꾸로 매달린 건물 두 묶음(M.hang)이 종이 울릴 때마다 번갈아 내려와 길을 막는다. s.hg = { k: 내려와 있는 묶음, at: 다음에 바뀌는 때 }
var HANG_GAP = 22000, HANG_WARN = 3000, HANG_DMG = 25;
function hangTick(s, now) { // 경기 중일 때만 부른다. 밑에 있던 사람은 다치고(쓰러지지는 않는다) 옆으로 밀려난다
  var g = GEO && GEO[s.map]; if (!s.hg || !g || !g.hang || now < s.hg.at) return;
  s.hg = { k: 1 - s.hg.k, at: now + HANG_GAP }; g.hang[s.hg.k].forEach(function (r) { crush(s, r, now, '내려온 건물', HANG_DMG); });
}
function trainMs(s, now) { return s.tn ? now - s.tn.at : -1; } // 예고부터 지난 시간 (음수면 아직)
function trainTick(s, now) { // 경기 중일 때만 부른다. 치인 사람은 다치고(쓰러지지는 않는다) 철길 옆으로 밀려난다
  var g = GEO && GEO[s.map]; if (!s.tn || !g || !g.train) return;
  var T = g.train, ms = trainMs(s, now); if (ms > 3000 + g.trainRun(g)) { s.tn = { at: now + TRAIN_GAP, hit: {}, r: null }; return; }
  var r = s.tn.r = g.trainAt(g, ms); if (!r) return;
  for (var k in s.pl) { var q = s.pl[k]; if (!q.al || q.t == null || q.fly || !inRect(q.x, q.y, 4, r)) continue;
    var side = q.x < T.x ? -1 : 1, x = Math.round(T.x + side * (T.w / 2 + 17)); if (inWall(s, x, q.y, 14)) x = Math.round(T.x - side * (T.w / 2 + 17));
    var dmg = s.tn.hit[k] ? 0 : Math.min(TRAIN_DMG, q.hp - 1); s.tn.hit[k] = 1; if (dmg > 0) { q.hp -= dmg; (q.log = q.log || []).push(['꼬마 열차', 'train', 'body', dmg]); }
    q.x = q.ox = x; q.oy = q.y; q.fx = [x, Math.round(q.y)]; q.mb = null; q.tr = null; }
}
function trainNear(s, g, y, now) { var ms = trainMs(s, now) - 3000, T = g.train, at = (y - T.y) / 360 * 1000; return ms > at - 1300 && ms < at + T.len / 360 * 1000 + 150; } // 봇: 곧 그 자리를 열차가 지나가는가
function gunUse(s, id, p, i, now) { // 인간 대포: 사람을 쏘아 올린다. 나는 동안의 자리는 서버가 정한다
  var g = GEO && GEO[s.map], c = g && g.guns && g.guns[i]; if (!c || p.fly || p.root > now || p.tst > now || !near(p, c[0], c[1], 100) || now < (s.gnT[i] || 0)) return false;
  p.fly = { at: now, a: [p.x, p.y, c[2], c[3]] }; p.fx = p.rp = p.via = null; p.inv = 0; s.gnT[i] = now + g.GUN_CD;
  s.ev.push({ q: ++s.seq, t: 'gun', by: '', v: [i, id, Math.round(p.x), Math.round(p.y)] }); return true;
}
function flyEnd(p, now) { p.x = p.ox = p.fly.a[2]; p.y = p.oy = p.fly.a[3]; p.z = p.gz = 0; p.mb = p.fx = p.tr = p.fly = null; p.flyE = now; }
function flyTick(s, now) {
  var g = GEO && GEO[s.map]; if (g && g.guns) for (var k in s.pl) { var p = s.pl[k]; if (!p.fly) continue;
    var u = (now - p.fly.at) / g.FLY; if (u >= 1 || !p.al) { flyEnd(p, now); continue; }
    var q = g.flyAt(p.fly.a, u); p.x = p.ox = q[0]; p.y = p.oy = q[1]; p.z = q[2]; p.fx = null; p.moving = now + 550; }
}
function flying(p, me, now) { // 나는 동안과 내린 직후(화면이 아직 하늘에 있을 때)에는 화면이 보낸 자리를 보지 않는다
  if (!p.fly && !p.flyE) return false;
  p.a = me.a; if (!p.fly && (near(me, p.x, p.y, 60) || now - p.flyE > 1200)) { p.flyE = 0; p.mb = null; p.mt = now; return false; } return true;
}
// 고래섬: 고래가 숨을 내쉬면 가운데 웅덩이에 SEA_LEN 동안 물이 찬다(만조와 같은 물, 두 편 모두에게). 그동안 물살(belts)이 거꾸로 흐른다
var SEA_LEN = 14000, SEA_GAP = 26000;
function seaHigh(s, now) { return !!s.sea && s.sea.at <= now && now < s.sea.at + SEA_LEN; }
function seaTick(s, now) { if (s.sea && now >= s.sea.at + SEA_LEN) s.sea.at = now + SEA_GAP; }
function beltPush(s, p, dt, now) { // 봇만: 사람은 화면이 옮긴다
  var g = GEO[s.map], b = (g.belts || []).filter(function (r) { return inRect(p.x, p.y, 0, r); })[0]; if (!b) return;
  var v = (seaHigh(s, now) ? -1 : 1) * BELT_V * dt / 1000, x = p.x + Math.cos(b[4]) * v, y = p.y + Math.sin(b[4]) * v; if (!inWall(s, x, y, 15) && !s.br.some(function (o) { return !o.fake && inRect(x, y, 14, o.r); })) { p.x = x; p.y = y; }
}
// ---- 저녁 시장의 시계. 자리는 index.html의 MAPS.market(hand, key, snap)에 있고, 다른 맵에서는 아무 일도 하지 않는다 ----
// 큰 바늘: 시계방 둘레의 네 길 가운데 늘 하나를 벽처럼 막는다. s.hd = { i: 막은 길, at: 다음 길로 옮기는 시각, was: 지난번에 옮긴 시각 }
var HAND_GAP = 20000, HAND_WARN = 3000, HAND_CD = 8000, SNAP_MS = 3000; // HAND_WARN과 HAND_CD는 index.html의 HANDW, HANDCD와 같다. SNAP_MS: 3초 문이 열려 있는 시간
function handStart(s, g, now) {
  s.hd = g && g.hand ? { i: s.rd % g.hand.length, at: now + prepMs(s) + HAND_GAP, was: now } : null;
  if (g && g.snap) g.snap.forEach(function (d) { s.dw[d] = 1; });
}
function handTick(s, now) { // 경기 중일 때만 부른다. 내려오는 자리에 있던 사람과 물건은 다치지 않고 옆으로 밀려난다
  var h = s.hd; if (!h || now < h.at) return;
  h.i = (h.i + 1) % GEO[s.map].hand.length; h.at = now + HAND_GAP; h.was = now; crush(s, GEO[s.map].hand[h.i], now, '', 0);
}
function handUse(s, p, now) { // 태엽 열쇠: 3초 예고 뒤에 바늘이 바로 넘어간다
  var h = s.hd, k = h && GEO[s.map].key; if (!k || !on(s, p, { x: k[0], y: k[1], z: k[2] }, 110) || now < h.was + HAND_CD || h.at - now <= HAND_WARN) return false;
  h.at = now + HAND_WARN; s.ev.push({ q: ++s.seq, t: 'wind', by: '', v: [Math.round(k[0]), Math.round(k[1])] }); return true;
}
function snapTick(s, now) { // 3초 문: 연 지 3초가 지나면 저절로 닫힌다. 누가 서 있으면 비킬 때까지 기다린다
  var g = GEO && GEO[s.map]; if (g && g.snap && s.dw) g.snap.forEach(function (i) {
    if (!s.dw[i] && now >= (s.dwT[i] || 0) && !inDoor(s, g.doors[i])) { s.dw[i] = 1; s.ev.push({ q: ++s.seq, t: 'door', by: '', v: [i, 1] }); } });
}
function inDoor(s, d) { for (var k in s.pl) { var q = s.pl[k]; if (q.al && q.t != null && inRect(q.x, q.y, 14, d)) return true; } return false; }
// ---- 등불 우물. 자리는 index.html의 MAPS.well(pit, palm, fist, knock, lamps)에 있고, 다른 맵에서는 아무 일도 하지 않는다 ----
// 황제의 왼손: 두드리면 PALM_WAIT 뒤에 펴져 PALM_MS 동안 우물을 건너는 다리가 된다. s.pm = { on: 펴졌는가, at: 다음에 바뀌는 때(0이면 가만히 쥐고 있음), ok: 다시 두드릴 수 있는 때 }
// 골목 등불: s.lm[i]가 1이면 꺼져 있다. 그 골목 안팎에서는 LAMP_SEE보다 멀리 서로 보이지 않는다(두 팀 똑같이)
var PALM_WAIT = 1500, PALM_MS = 12000, PALM_CD = 8000, LAMP_SEE = 380, LAMP_H = 78; // LAMP_SEE와 LAMP_H는 index.html과 같다
function wellStart(s, g) { s.pm = g && g.palm ? { on: 0, at: 0, ok: 0 } : null; s.lm = ((g && g.lamps) || []).map(function () { return 0; }); }
function palmUse(s, p, now) { // 똑똑똑
  var h = s.pm; if (!h || h.at || now < h.ok || !GEO[s.map].knock.some(function (k) { return near(p, k[0], k[1], 100); })) return false;
  h.at = now + PALM_WAIT; s.ev.push({ q: ++s.seq, t: 'palm', by: '', v: [Math.round(p.x), Math.round(p.y)] }); return true;
}
function palmTick(s, now) { // 경기 중일 때만 부른다. 손가락이 접힐 때 위에 있던 사람과 물건은 다치지 않고 가까운 쪽 끝으로 밀려난다
  var h = s.pm; if (!h || !h.at || now < h.at) return;
  if (!h.on) { h.on = 1; h.at = now + PALM_MS; return; }
  h.on = 0; h.at = 0; h.ok = now + PALM_CD; var r = GEO[s.map].palm, off = function (o) { return inRect(o.x, o.y, 14, r) && [Math.round(o.x), Math.round(o.y < r[1] + r[3] / 2 ? r[1] - 20 : r[1] + r[3] + 20)]; };
  for (var k in s.pl) { var q = s.pl[k], at = q.al && q.t != null && !q.fly && off(q); if (at) { q.x = q.ox = at[0]; q.y = q.oy = at[1]; q.fx = at; q.mb = null; q.tr = null; } }
  (s.dr || []).concat(s.dd || []).forEach(function (o) { var at = off(o); if (at) { o.x = at[0]; o.y = at[1]; } });
}
function pits(s, g) { return g && g.pit ? g.pit[s.pm && s.pm.on ? 1 : 0] : []; } // 못 디디는 자리. 총알과 시야는 지나간다
function lampAt(l) { return [l[0] + l[2] / 2, l[1] + l[3] / 2]; } // 등불은 골목 한가운데 줄에 걸려 있다
function lampShot(s, x1, y1, z1, x2, y2, z2) { // 총알이 켜진 등불을 스치면 꺼진다
  var g = GEO && GEO[s.map]; if (g && g.lamps) g.lamps.forEach(function (l, i) { var c = lampAt(l); if (s.lm[i]) return;
    var dx = x2 - x1, dy = y2 - y1, dz = z2 - z1, t = clamp(((c[0] - x1) * dx + (c[1] - y1) * dy + (LAMP_H - z1) * dz) / (dx * dx + dy * dy + dz * dz || 1), 0, 1);
    if (Math.hypot(x1 + dx * t - c[0], y1 + dy * t - c[1], z1 + dz * t - LAMP_H) > 15 || !clear(s, x1, y1, c[0], c[1], z1, LAMP_H)) return;
    s.lm[i] = 1; s.ev.push({ q: ++s.seq, t: 'lamp', by: '', v: [i, 1] }); });
}
function lampUse(s, p, now) { // 꺼진 등불 밑에서 F: 다시 켠다
  var g = GEO && GEO[s.map]; return !!(g && g.lamps) && g.lamps.some(function (l, i) { var c = lampAt(l); if (!s.lm[i] || !near(p, c[0], c[1], 100)) return false;
    s.lm[i] = 0; s.ev.push({ q: ++s.seq, t: 'lamp', by: '', v: [i, 0] }); return true; });
}
function lampDark(s, a, b) { var g = GEO && GEO[s.map]; return !!(g && g.lamps) && s.lm && g.lamps.some(function (l, i) { return s.lm[i] && (inRect(a.x, a.y, 0, l) || inRect(b.x, b.y, 0, l)); }); }
// ---- 운동장. 자리는 src/maps.js의 MAPS.yard(ball, gourd)에 있고, 다른 맵에서는 아무 일도 하지 않는다 ----
// 큰 공: F로 밀면 민 사람의 반대쪽 다음 자리로 BALL_MS 동안 굴러간다. 구르는 동안에는 막지 않고, 길에 있던 사람은 다치지 않고 옆으로 밀려난다. s.bl = { i: 자리, to: 갈 자리, at: 닿는 때(0이면 멈춰 있음), ok: 다시 밀 수 있는 때 }
// 박: 총알 GOURD_HP발이면 터지고, 밑에 두 팀을 똑같이 가리는 색종이 연막이 깔린다. 라운드마다 한 번. s.gd[i] = 남은 발
var BALL_MS = 900, BALL_CD = 3000, GOURD_HP = 3, GOURD_H = 84, CONFETTI_MS = 7000; // BALL_MS와 GOURD_H는 src/state.js와 같다
// 중력 역전: 두 세계가 서로를 끌어당기는 GV_ON 동안 모두가 높이 뛰고, 뚫리는 벽(brk) 넷과 큰 공이 떠올라 길이 열린다. 라운드 시작 GV_FIRST 뒤부터 GV_GAP마다. 때와 자리에 운이 없어 두 팀에게 똑같다. 봇은 이 지름길을 세지 않는다
// s.gv = { on: 1 떠오름, at: 다음에 바뀌는 때(0이면 아직 라운드 전) }
var GV_FIRST = 25000, GV_GAP = 40000, GV_ON = 8000;
function gvTick(s, now) {
  var v = s.gv; if (!v) return; if (!v.at) v.at = now + GV_FIRST; if (now < v.at) return;
  v.on = v.on ? 0 : 1; v.at = now + (v.on ? GV_ON : GV_GAP - GV_ON); s.ev.push({ q: ++s.seq, t: 'gv', by: '', v: [v.on] });
  if (!v.on) { var g = GEO[s.map]; g.brk.forEach(function (b, i) { if (!s.lv || s.lv.op !== i) crush(s, b, now, '떠오른 담', 0); }); if (!s.bl.at) crush(s, [g.ball[s.bl.i][0] - 50, g.ball[s.bl.i][1] - 50, 100, 100], now, '큰 공', 0); } // 내려온 담과 공은 밑에 있던 사람을 다치지 않게 비켜 놓는다
}
function yardStart(s, g) { s.gv = g && g.ball && !s.calm ? { on: 0, at: 0 } : null; s.bl = g && g.ball ? { i: 1, to: 1, at: 0, ok: 0 } : null; s.gd = ((g && g.gourd) || []).map(function () { return GOURD_HP; }); }
function ballUse(s, p, now) {
  var b = s.bl, L = b && GEO[s.map].ball; if (!b || b.at || s.gv && s.gv.on || now < b.ok || !near(p, L[b.i][0], L[b.i][1], 110)) return false;
  var to = b.i + (p.x < L[b.i][0] ? 1 : -1); if (!L[to]) return false; // 끝까지 간 공은 반대쪽에서 밀어야 한다
  b.to = to; b.at = now + BALL_MS; s.ev.push({ q: ++s.seq, t: 'ball', by: '', v: [b.i, to] }); return true;
}
function ballTick(s, now) {
  var b = s.bl; if (!b || !b.at) return;
  var L = GEO[s.map].ball, u = clamp(1 - (b.at - now) / BALL_MS, 0, 1), x = L[b.i][0] + (L[b.to][0] - L[b.i][0]) * u, y = L[b.i][1];
  if (u >= 1) { b.i = b.to; b.at = 0; b.ok = now + BALL_CD; }
  crush(s, [x - 50, y - 50, 100, 100], now, '큰 공', 0);
}
function gourdShot(s, x1, y1, z1, x2, y2, z2, now) { // 총알이 매달린 박을 스치면 금이 가고, 세 발째에 터진다
  var g = GEO && GEO[s.map]; if (g && g.gourd) g.gourd.forEach(function (c, i) { if (!s.gd[i]) return;
    var dx = x2 - x1, dy = y2 - y1, dz = z2 - z1, t = clamp(((c[0] - x1) * dx + (c[1] - y1) * dy + (GOURD_H - z1) * dz) / (dx * dx + dy * dy + dz * dz || 1), 0, 1);
    if (Math.hypot(x1 + dx * t - c[0], y1 + dy * t - c[1], z1 + dz * t - GOURD_H) > 21 || !clear(s, x1, y1, c[0], c[1], z1, GOURD_H)) return;
    s.gd[i]--; s.ev.push({ q: ++s.seq, t: 'gourd', by: '', v: [i, s.gd[i]] });
    if (!s.gd[i]) s.sm.push({ team: null, x: c[0], y: c[1], z: 0, r: 105, end: now + CONFETTI_MS }); });
}
// ---- 맵 모양을 쓰는 검사 ----
var DWALL = {};
function walls(s) { // 맵 벽 + 지금 열린 유스티아의 법정
  var w = mapWalls(s), on = w && s.tools && s.tools.filter(function (z) { return z.key === 'justia3' && z.on; }); if (!on || !on.length) return w;
  var k = on.map(function (z) { return z.y; }).join(), c = s.ctW; return c && c.of === w && c.k === k ? c.w : (s.ctW = { of: w, k: k, w: w.concat.apply(w, on.map(function (z) { return GEO[s.map].court.walls(z.x, z.y); })) }).w;
}
function mapWalls(s) { // 맵 벽(이번 라운드에 뚫린 곳은 빼고) + 지금 닫혀 있는 셔터 문 + 무너진 다리
  var g = GEO && GEO[s.map]; if (!g) return null;
  var shut = g.doors && s.dw && s.dw.indexOf(1) >= 0, v = s.lv, o = s.open && s.open.on ? s.open : null; if (!shut && !v && !o && !s.hg && !s.hd && !s.pm && !s.bl) return g.walls;
  var up = s.gv && s.gv.on, k = s.map + (shut ? s.dw.join('') : '') + liveKey(s) + (up ? 'g' : ''); if (o) { if (o.k === k) return o.w; } else if (DWALL[k]) return DWALL[k];
  var w = v || up ? g.walls.filter(function (b) { return up ? g.brk.indexOf(b) < 0 : b !== g.brk[v.op]; }) : g.walls; if (o) { w = g.cutWalls(g, w, o.r); o.k = k; } if (v && v.k === 'fall' && v.ph === 2) w = w.concat([g.fall[v.i]]);
  if (s.hg && g.hang) w = w.concat(g.hang[s.hg.k]);
  if (s.hd) w = w.concat([g.hand[s.hd.i]]);
  if (s.pm && !s.pm.on) w = w.concat([g.fist]);
  if (s.bl && !s.bl.at && !up) w = w.concat(g.ballWall(s.bl.i));
  if (shut) w = w.concat(g.doors.filter(function (d, i) { return s.dw[i]; }));
  return o ? o.w = w : DWALL[k] = w;
}
function boxes(s, g) { var o = s.open; return o && o.on && g.boxes ? o.bx || (o.bx = g.cutWalls(g, g.boxes, o.r)) : null; } // 층이 있는 맵의 벽도 함께 열린다. 열려 있지 않으면 null(맵 그대로)
// 셔터 문: F로 여닫는다. 닫히면 사람도 총알도 못 지나간다. 문 안에 누가 서 있으면 안 닫힌다. 한 문은 1.2초에 한 번
function doorUse(s, p, i, now) {
  var g = GEO && GEO[s.map], d = g && g.doors && g.doors[i]; if (!d || !s.dw) return false;
  if (!near(p, d[0] + d[2] / 2, d[1] + d[3] / 2, 130) || now < (s.dwT[i] || 0)) return false;
  if (g.turn && g.turn.indexOf(i) >= 0) return turnUse(s, p, g, now);
  if (!s.dw[i] && inDoor(s, d)) return false;
  s.dw[i] = s.dw[i] ? 0 : 1; s.dwT[i] = now + (g.snap && g.snap.indexOf(i) >= 0 ? SNAP_MS : 1200); ct(s, p, 'dr');
  s.ev.push({ q: ++s.seq, t: 'door', by: '', v: [i, s.dw[i]] }); return true;
}
function turnUse(s, p, g, now) { // 회전목마: 네 문이 함께 돈다. 열린 쌍이 닫히고 닫힌 쌍이 열린다. 닫힐 문에 누가 서 있으면 안 돈다
  if (g.turn.some(function (d) { if (s.dw[d]) return false; for (var k in s.pl) { var q = s.pl[k]; if (q.al && q.t != null && !q.fly && inRect(q.x, q.y, 14, g.doors[d])) return true; } return false; })) return false;
  g.turn.forEach(function (d) { s.dw[d] = s.dw[d] ? 0 : 1; s.dwT[d] = now + TURN_CD; }); ct(s, p, 'dr');
  s.ev.push({ q: ++s.seq, t: 'door', by: '', v: [g.turn[0], s.dw[g.turn[0]], 1] }); return true;
}
function doorAt(s, x, y) { var g = GEO && GEO[s.map]; if (!g || !g.doors || !s.dw) return -1; for (var i = 0; i < g.doors.length; i++) if (s.dw[i] && inRect(x, y, 14, g.doors[i])) return i; return -1; }
function inRect(x, y, rad, r) { return x > r[0] - rad && x < r[0] + r[2] + rad && y > r[1] - rad && y < r[1] + r[3] + rad; }
// 층이 있는 맵(boxes): 바닥 높이는 어느 높이에 있는지까지 말해야 정해진다. 다른 맵에서는 z를 보지 않는다
function flAt(s, x, y, z) { var g = GEO && GEO[s.map]; return g && g.floor ? g.floor(x, y, z || 0) : 0; }
function on(s, a, o, r) { var g = GEO && GEO[s.map]; return !(a.fly && a.z > 60) && near(a, o.x, o.y, r) && (!g || !g.same || g.same(a.z || 0, o.z)); } // 범위 안이고 같은 층인가
function inWall(s, x, y, rad, z) {
  var w = walls(s), i, g = GEO && GEO[s.map]; if (!w) return false;
  for (i = 0; i < w.length; i++) if (inRect(x, y, rad, w[i])) return true;
  if (g.pit) { w = pits(s, g); for (i = 0; i < w.length; i++) if (inRect(x, y, rad, w[i])) return true; }
  if (g.boxes) { w = g.at(z || 0, boxes(s, g)); for (i = 0; i < w.length; i++) if (inRect(x, y, rad, w[i])) return true; }
  return false;
}
function brHit(s, b, x1, y1, z1, x2, y2, z2) { var g = GEO && GEO[s.map]; return g && g.boxes ? g.rayBox(x1, y1, z1, x2 - x1, y2 - y1, z2 - z1, [b.r[0], b.r[1], b.r[2], b.r[3], b.z || 0, (b.z || 0) + 66]) < 1 : segRect(x1, y1, x2, y2, b.r); } // 스킬로 세운 벽은 한 층 높이
function segRect(x1, y1, x2, y2, r) { // 선분이 사각형을 지나는가
  var t0 = 0, t1 = 1, d = [x2 - x1, y2 - y1], o = [x1, y1], lo = [r[0], r[1]], hi = [r[0] + r[2], r[1] + r[3]];
  for (var k = 0; k < 2; k++) {
    if (Math.abs(d[k]) < 1e-9) { if (o[k] < lo[k] || o[k] > hi[k]) return false; }
    else { var a = (lo[k] - o[k]) / d[k], b = (hi[k] - o[k]) / d[k]; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b)); if (t0 > t1) return false; }
  }
  return true;
}
function clear(s, x1, y1, x2, y2, z1, z2, team) { // 두 점 사이에 벽이나 방벽, 높은 바닥이 없는가 (z는 눈높이). team의 수정 벽은 없는 셈 친다
  var w = walls(s), i, g = GEO[s.map];
  z1 = z1 == null ? 30 : z1; z2 = z2 == null ? 30 : z2;
  if (g && g.over && !g.over(x1, y1, z1, x2, y2, z2, boxes(s, g))) return false;
  if (w) for (i = 0; i < w.length; i++) if (segRect(x1, y1, x2, y2, w[i])) return false;
  for (i = 0; i < s.br.length; i++) if (!s.br[i].fake && !ownGlass(s.br[i], team) && brHit(s, s.br[i], x1, y1, z1, x2, y2, z2)) return false;
  return true;
}
function ownGlass(b, team) { return b.fold === 'cwall' && b.team === team; } // 합체 '수정 벽': 세운 편은 지나가고 너머로 쏜다
// 쏜 사람이 맞은 사람을 볼 수 있었는가. 통신 지연과 모서리에서 몸이 반만 보이는 경우를 감안해
// 지금 위치와 조금 전 위치, 몸 중심과 양옆을 모두 본다.
function sees(s, p, q) {
  var dx = q.x - p.x, dy = q.y - p.y, d = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / d * 11, ny = dx / d * 11;
  var pts = [[q.x, q.y], [q.x + nx, q.y + ny], [q.x - nx, q.y - ny]];
  if (q.ox != null) pts.push([q.ox, q.oy]);
  if (may(q, 'rift') && (s.tools || []).some(function (z) { return z.key === 'rift2' && s.pl[z.by] === q; }) && clear(s, p.x, p.y, q.x, q.y, (p.z || 0) + 30, (q.z || 0) + 110)) return true; // 리프트의 떠 있는 머리
  if (q.mon & 1 && clear(s, p.x, p.y, q.x, q.y, (p.z || 0) + 30, (q.z || 0) + 70)) return true; // 거인은 상자 위로 머리가 보인다
  for (var i = 0; i < pts.length; i++) if (clear(s, p.x, p.y, pts[i][0], pts[i][1], (p.z || 0) + 30, (q.z || 0) + 30, p.t)) return true;
  return false;
}
// 명중 보고가 말이 되는지 검사: 연사 속도, 사거리, 바라보는 방향, 벽 뒤 여부
function fair(s, p, q, now) {
  var wp = WEAPONS[p.w], dx = q.x - p.x, dy = q.y - p.y, d = Math.sqrt(dx * dx + dy * dy);
  p.hb = Math.min(wp.per, (p.hb == null ? wp.per : p.hb) + (now - (p.ht || now)) / 1000 * wp.per); p.ht = now;
  if (p.hb < 1) return false;
  p.hb--;
  var off = Math.atan2(dy, dx) - p.a; off = Math.abs(Math.atan2(Math.sin(off), Math.cos(off))); p.gv = null;
  if (d <= wp.range + 150 && (d < 60 || off < 0.8) && sees(s, p, q)) return true;
  var v = gateView(s, p, q, now); if (!v) return false; // 이음의 문 너머로 쏜 총알
  off = Math.atan2(q.y - v.y, q.x - v.x) - v.a; if (Math.hypot(q.x - v.x, q.y - v.y) > wp.range + 150 || Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) > 0.8) return false;
  p.gv = v; return true;
}
// 이동 보고 검사: 벽 안이 아니고, 낼 수 있는 속도 안이어야 한다. 돌진 같은 순간 이동 스킬용 여유분(bb)이 따로 있다.
function moveOk(s, p, x, y, now, z) {
  var dt = Math.min(8000, now - (p.mt || now)); p.mt = now; // 오래 끊기면 나간 사람으로 정리된다
  if (p.mb == null) { p.mb = 330; p.bb = 330; }
  p.mb = Math.min(Math.max(330, 270 * dt / 1000), p.mb + 270 * dt / 1000); p.bb = Math.min(330, p.bb + 110 * dt / 1000);
  gateHop(s, p, x, y, now);
  var d = Math.sqrt((x - p.x) * (x - p.x) + (y - p.y) * (y - p.y));
  // 높이: 서 있던 바닥보다 36(점프 + 한 걸음) 넘게 높은 곳으로는 못 간다. 뛰어내리는 중(점프해서 땅에 닿기까지 0.9초)에는 뛰기 전 높이를 기억해 준다.
  // 계단은 두 보고 사이의 길을 따라가며 본다: 도착점만 보면 계단을 돌진으로 오를 때 거부되어 뒤로 끌려간다.
  var g = GEO[s.map], gz = p.gz || 0, lim = p.hop > now ? 62 : 36;
  if (g && g.boxes) {
    z = num(z) ? z : gz;
    var rope = g.ropeNear(g, x, y, z, 60); if (rope && g.ropeNear(g, p.x, p.y, p.z || 0, 90)) { gz = p.gz = Math.max(0, z); p.gzT = now; } // 로프를 타는 동안은 로프 위 높이를 그대로 믿는다
    else if (d < 60 && z < gz - 12) for (var bi = 0; bi < g.boxes.length; bi++) { var bx = g.boxes[bi]; if (bx[6] === 'deck' && bx[5] <= gz + 1 && bx[5] > z + 14 && inRect(x, y, -8, bx) && inRect(p.x, p.y, -8, bx)) return false; } // 바닥판을 뚫고 떨어질 수는 없다
    z = Math.min(z, gz + lim - 12);
    if (g.at(z, boxes(s, g)).some(function (b) { return inRect(x, y, -2, b); })) return false;
  }
  var f = g && g.floor ? g.floor(x, y, z) : 0, up = gz; if (f < 0 && gz >= 0 && num(z) && z >= 0) f = 0; // 꺼진 땅의 가장자리: 아직 떨어지지 않은 사람은 땅 위에 있다
  if (f > gz + lim) for (var k = 8; k < d; k += 8) { var fk = g.floor(p.x + (x - p.x) * k / d, p.y + (y - p.y) * k / d, z); if (fk > up && fk <= up + lim) up = fk; }
  // 벽은 화면과 같은 방식(원, 반지름 14)으로 보되 조금 너그럽게 12: 네모로 검사하면 모서리를 돌 때 정상 이동이 거부되어 뒤로 끌려간다.
  // 높이는 서 있는 자리의 바닥만 본다: 단 옆에 바짝 붙어 걷는 것은 정상이다.
  var w = (walls(s) || []).concat(pits(s, g));
  for (var i = 0; i < w.length; i++) { var cx = x - clamp(x, w[i][0], w[i][0] + w[i][2]), cy = y - clamp(y, w[i][1], w[i][1] + w[i][3]); if (cx * cx + cy * cy < 144) return false; }
  if (g && g.doors && s.dw) for (var di = 0; di < g.doors.length; di++) if (s.dw[di] && segRect(p.x, p.y, x, y, g.doors[di])) return false; // 닫힌 셔터는 얇아서 건너뛰기도 막는다
  if (s.hd && segRect(p.x, p.y, x, y, g.hand[s.hd.i])) return false; // 큰 바늘도 얇다
  if (f > up + lim) f = Math.min(g.floor(x - 1, y - 1, z), g.floor(x + 1, y - 1, z), g.floor(x - 1, y + 1, z), g.floor(x + 1, y + 1, z)); // 단 옆에 바짝 붙으면 좌표를 반올림하다 단 위로 넘어온다
  if (d > p.mb + p.bb || f > up + lim) return false;
  if (f >= gz || now - (p.gzT || 0) > 900) p.gz = f;
  if (f >= p.gz) p.gzT = now;
  var use = Math.min(p.mb, d); p.mb -= use; p.bb -= d - use;
  return true;
}

// ---- 봇: 거점으로 가서 설치/해체하고, 보이는 적을 쏜다 ----
var CELL = 30;
function field(s, gx, gy, gl) { // 목표 칸에서 각 칸까지의 걸음 수 (맵마다 한 번 계산해 둔다). 봇은 땅으로만 다니고, hold가 있는 맵에서만 계단과 2층도 쓴다
  // 층이 있는 맵은 칸이 두 겹이다: 앞의 W*H칸은 땅과 계단, 뒤의 W*H칸(gl = 1)은 2층. 두 겹은 계단 끝과 로프에서만 이어진다
  var g = GEO[s.map], W = Math.ceil(g.W / CELL), H = Math.ceil(g.H / CELL), N = W * H, mk = s.map + liveKey(s), key = mk + ':' + gx + ',' + gy + (gl ? ',2' : '');
  if (NAV[key]) return NAV[key];
  var pit = g.hole; g.hole = null; // 길은 꺼지지 않은 땅으로 센다
  var open = NAV[mk] || (NAV[mk] = (function () { var o = []; for (var l = 0; l < (g.boxes ? 2 : 1); l++) for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) { var mx = x * CELL + CELL / 2, my = y * CELL + CELL / 2, mf = l ? UP : g.hold ? g.floor(mx, my, 0) : 0;
    o.push(!inWall({ map: s.map, lv: s.lv, hg: s.hg, hd: s.hd, pm: s.pm, bl: s.bl }, mx, my, 17, mf) && !(g.glass && g.glass.some(function (r) { return inRect(mx, my, 17, r); })) && (!l || g.floor(mx, my, UP) === UP && g.ground(mx, my) < UP - 12) && !(g.top && [[0, 0], [-12, -12], [12, 12], [-12, 12], [12, -12]].some(function (k) { return g.top(mx + k[0], my + k[1], mf) - mf > (g.hold ? 12 : 0); }))); } return o; })());
  var hs = NAV[s.map + '^'] || (NAV[s.map + '^'] = open.map(function (o, n) { return n >= N ? UP : g.hold ? g.floor(n % W * CELL + CELL / 2, Math.floor(n / W) * CELL + CELL / 2, 0) : 0; })); // 칸의 높이
  g.hole = pit;
  var f = { W: W, H: H, open: open, hs: hs, d: [], ways: [] };
  if (g.ropes) f.ways = NAV[s.map + '~'] || (NAV[s.map + '~'] = g.ropes.map(function (r, i) { return { i: i, a: cellAt(f, r.p[0]), b: cellAt(f, r.p[r.p.length - 1]), n: Math.ceil(r.len / r.v * 125 / CELL), one: r.drop }; })); // 로프로 이어지는 칸 [아래 칸, 위 칸, 걸음 수]
  var todo = [gx + gy * W + (gl ? N : 0)], head = 0;
  for (var i = 0; i < open.length; i++) f.d.push(1e9);
  f.d[todo[0]] = 0;
  var go = function (n, d) { if (f.d[n] > d) { f.d[n] = d; todo.push(n); } };
  while (head < todo.length) {
    var c = todo[head++], cx = c % N % W, cy = (c % N - cx) / W, nb = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (var k = 0; k < 4; k++) { var x2 = cx + nb[k][0], y2 = cy + nb[k][1]; if (x2 >= 0 && y2 >= 0 && x2 < W && y2 < H) for (var n = x2 + y2 * W; n < open.length; n += N) if (open[n] && (!open[c] || Math.abs(hs[n] - hs[c]) <= 12)) go(n, f.d[c] + 1); }
    for (var wi = 0; wi < f.ways.length; wi++) { var w = f.ways[wi]; if (w.b === c) go(w.a, f.d[c] + w.n); if (w.a === c && !w.one) go(w.b, f.d[c] + w.n); }
  }
  var keys = Object.keys(NAV).filter(function (k) { return k.indexOf(':') > 0; }); if (keys.length > 160) delete NAV[keys[0]]; // 장치 위치마다 늘어나지 않게
  return NAV[key] = f;
}
var FW_SIDE = 64; // 한가운데에서 양옆 불장벽까지
var UP = 76; // 2층 바닥 높이. index.html의 DECK과 같다
function cellAt(f, q) { // [x, y, 높이]에 있는 사람이 서 있는 칸. 두 겹 가운데 높이가 가까운 쪽
  var n = Math.floor(q[0] / CELL) + Math.floor(q[1] / CELL) * f.W, N = f.W * f.H;
  return f.open.length > N && f.open[n + N] && (!f.open[n] || Math.abs(f.hs[n] - (q[2] || 0)) > Math.abs(UP - (q[2] || 0))) ? n + N : n;
}
// 봇이 쓰는 스킬: [칸(0 Q, 1 E, 2 C, 3 필살기), 때, 거리, 실행]. 실행은 사람의 브라우저가 보내는 것과 같은 신호를 돌려주고, 판정도 같은 곳에서 한다.
// 때: foe 적이 보임, hurt 적이 보이고 체력 60 이하, mate 다친 팀원이 보임, go 이동 중, site 목적지 근처, act 설치/해체 중. 없는 스킬은 봇이 쓰지 않는다.
var SHELLS = [[0, 0], [200, 0], [-200, 0], [0, 200], [0, -200]]; // 하우저의 집중 포격이 떨어지는 자리 (index.html의 SHELLS와 같다)
function skAt(e, q, ms) { e.x = Math.round(q.x); e.y = Math.round(q.y); if (q.z != null) e.z = q.z; e.in = ms == null ? 300 : ms; return e; } // 던지는 스킬은 0.3초 날아간다
function skRow(o, from, to, gap, make) { var a = []; for (var d = from; d <= to; d += gap) { var q = o.ahead(d); if (d > from && Math.hypot(q.x - o.p.x, q.y - o.p.y) < d - 1) break; a.push(skAt(make(), q)); } return a; }
function skRun(ms, k) { return function (o) { o.p.fs = o.now + ms; o.p.fm = k; return []; }; }
function skWall(len, d) { return function (o) {
  var c = Math.cos(o.p.a), n = Math.sin(o.p.a), hz = Math.abs(n) > Math.abs(c), w = hz ? len : 18, h = hz ? 18 : len, r = [Math.round(o.p.x + c * 70 - w / 2), Math.round(o.p.y + n * 70 - h / 2), w, h];
  for (var i in o.s.pl) if (o.s.pl[i].al && inRect(o.s.pl[i].x, o.s.pl[i].y, 16, r)) return null;
  return [{ t: 'wall', r: r, d: d }];
}; }
function skOn(e, ms) { return function (o) { return [skAt(Object.assign({}, e), o.foe, ms)]; }; } // 보이는 적의 자리에
function skMe(e) { return function (o) { return [skAt(Object.assign({}, e), o.p, 0)]; }; } // 내 자리에
function skDo(e) { return function () { return e ? [Object.assign({}, e)] : []; }; }
function skMate(t) { return function (o) { return [{ t: t, id: o.mate }]; }; }
var BOTSK = {
  bolt: [[0, 'go', 0, skRun(500, 3)], [3, 'go', 0, skRun(6000, 1.5)]],
  spark: [[0, 'foe', 450, skOn({ t: 'chain' })], [2, 'foe', 450, skOn({ t: 'aoe', k: 'sil' })], [3, 'foe', 600, skOn({ t: 'strike' }, 0)]],
  iron: [[2, 'hurt', 900, skDo({ t: 'regen' })], [3, 'hurt', 900, skDo()]],
  sona: [[1, 'site', 0, skMe({ t: 'put', k: 'sensor' })], [0, 'site', 0, function (o) { return [skAt({ t: 'rv', r: 450, d: 6 }, o.ahead(600))]; }], [3, 'go', 0, skDo({ t: 'rv', r: 9999, d: 8 })]],
  arc: [[0, 'foe', 600, skOn({ t: 'flash' }, 0)], [1, 'foe', 600, skOn({ t: 'flash' }, 0)], [3, 'foe', 700, function (o) { return o.row([200, 400, 600]).map(function (q) { return skAt({ t: 'flash' }, q, 0); }); }]],
  veil: [[3, 'site', 0, skDo({ t: 'st', k: 'cloak' })], [1, 'go', 0, function (o) { return [skAt({ t: 'fstep' }, o.ahead(500), 0)]; }], [0, 'foe', 450, skDo()], [2, 'foe', 700, skDo()]],
  haze: [[0, 'act', 0, skMe({ t: 'smoke', r: 90, d: 7 })], [0, 'hurt', 500, skOn({ t: 'smoke', r: 90, d: 7 })], [3, 'site', 0, function (o) { return skRow(o, 200, 700, 250, function () { return { t: 'smoke', r: 150, d: 9 }; }); }]],
  frost: [[2, 'foe', 400, skOn({ t: 'aoe', k: 'root' })], [1, 'foe', 450, skOn({ t: 'zone', kind: 'ice', r: 150, d: 7 })], [0, 'hurt', 900, skWall(180, 5)], [3, 'foe', 500, skOn({ t: 'zone', kind: 'slow', r: 300, d: 8 })]],
  gard: [[1, 'foe', 170, skMe({ t: 'aoe', k: 'push' })], [2, 'foe', 900, skDo({ t: 'armor' })], [0, 'hurt', 900, skWall(130, 6)], [3, 'act', 0, function (o) { var x = Math.round(o.p.x), y = Math.round(o.p.y); return [[x - 70, y - 70, 140, 16], [x - 70, y + 54, 140, 16], [x - 70, y - 70, 16, 140], [x + 54, y - 70, 16, 140]].map(function (r) { return { t: 'wall', r: r, d: 7 }; }); }]],
  warden: [[0, 'mate', 500, skMate('link')], [2, 'hurt', 900, skMe({ t: 'zone', kind: 'heal', r: 90, d: 4 })], [1, 'site', 0, function (o) { // 경보선: 좌우로 벽까지
    var end = function (k) { var q = o.p; for (var d = 20; d <= 300; d += 20) { var n = { x: Math.round(o.p.x - Math.sin(o.p.a) * k * d), y: Math.round(o.p.y + Math.cos(o.p.a) * k * d) }; if (inWall(o.s, n.x, n.y, 0)) break; q = n; } return q; }, b = end(-1);
    return [skAt({ t: 'put', k: 'wire', x2: b.x, y2: b.y }, end(1), 0)]; }], [3, 'foe', 900, skMe({ t: 'zone', kind: 'ward', r: 150, d: 6 })]],
  hawk: [[0, 'site', 0, function (o) { return [skAt({ t: 'zone', kind: 'slow', r: 120, d: 8 }, o.p, 0), skAt({ t: 'rv', r: 120, d: 8 }, o.p, 0)]; }], [3, 'go', 0, function (o) { return o.p.w === 'sniper' ? null : []; }]],
  ember: [[0, 'foe', 450, skOn({ t: 'zone', kind: 'burn', r: 100, d: 5 })], [1, 'foe', 560, function (o) { return [Object.assign(skAt({ t: 'fwall' }, o.p), { a: o.p.a })]; }], [3, 'foe', 500, skOn({ t: 'zone', kind: 'burn', r: 220, d: 6 })]],
  fuse: [[0, 'foe', 350, function (o) { return [skAt({ t: 'put', k: 'bomb' }, o.foe), { t: 'det', in: 1500 }]; }], [1, 'site', 0, skMe({ t: 'put', k: 'mine' })], [3, 'foe', 650, function (o) { return o.row([200, 400, 600]).map(function (q, i) { return skAt({ t: 'boom' }, q, 300 + i * 100); }); }]],
  howser: [[0, 'foe', 700, skOn({ t: 'boom', c: 1 }, 500)], [1, 'site', 0, function (o) { return [skAt({ t: 'rv', r: 550, d: 4 }, o.ahead(600))]; }], [3, 'foe', 700, skOn({ t: 'strike' }, 0)]],
  lumi: [[3, 'dead', 0, skDo({ t: 'revive' })], [0, 'mate', 450, skMate('beam')], [1, 'mate', 450, function (o) { return o.p.hp > 60 ? [{ t: 'give', id: o.mate }] : null; }], [2, 'foe', 900, skDo({ t: 'heal', amt: 15, over: true })]],
  mirror: [[0, 'go', 0, function (o) { return [skAt({ t: 'decoy', a: o.p.a }, o.p, 0)]; }], [3, 'foe', 900, function (o) { return [-0.35, 0, 0.35].map(function (d) { return skAt({ t: 'decoy', a: o.p.a + d }, o.p, 0); }); }]],
  grav: [[0, 'foe', 450, skOn({ t: 'aoe', k: 'pull' })], [2, 'foe', 450, skOn({ t: 'aoe', k: 'hvy' })], [1, 'foe', 400, skOn({ t: 'zone', kind: 'grav', r: 160, d: 7 })], [3, 'foe', 600, skOn({ t: 'aoe', k: 'crush' }, 0)]],
  blink: [[1, 'go', 0, skRun(500, 3.4)], [2, 'go', 0, function (o) { return skRun(500, 3)(o).concat(skRow(o, 30, 230, 50, function () { return { t: 'zone', kind: 'slow', r: 45, d: 2 }; })); }], [3, 'foe', 250, skMe({ t: 'aoe', k: 'stop' })]],
  scout: [[2, 'foe', 550, skOn({ t: 'flash' }, 0)], [1, 'site', 0, skMe({ t: 'put', k: 'sensor' })], [0, 'site', 0, function (o) { return [150, 300, 450].map(function (d, i) { return skAt({ t: 'rv', r: 300, d: 1.5, dr: 1 }, o.ahead(d), i * 500); }); }], [3, 'go', 0, function () { return [0, 3000, 6000].map(function (ms) { return { t: 'rv', r: 9999, d: 2.5, in: ms }; }); }]]
};
// 신입 요원의 기술은 use/ult 차감 시점에 서버에서 처리한다. 봇도 같은 경로를 쓴다.
// ---- 숨비 ----
var DIVE_MS = 2000, BUOY_MS = 5000, BUOY_H = 100, TIDE_R = 320, TIDE_FAR = 260, TIDE_H = 80; // BUOY_H: 테왁이 뜨는 높이, TIDE_FAR: 적의 총알이 물속에서 가는 거리. index.html과 같다
function sumbiOk(s, p, k, now) { return k === 0 ? !!swapMark(s, p, now) : k === 3 ? !(s.tide && s.tide.end > now) : true; }
function tideCut(s, p, x1, y1, z1, x2, y2, z2, now) { // 만조와 고래섬의 밀물 가운데 먼저 멈추는 쪽
  var g = GEO && GEO[s.map], a = poolCut(s.tide, p, x1, y1, z1, x2, y2, z2, now), b = seaHigh(s, now) ? poolCut({ x: g.sea[0], y: g.sea[1], r: g.sea[2], z: 0, t: null, at: 0, end: 1e15, far: 200 }, p, x1, y1, z1, x2, y2, z2, now) : null;
  return a && b ? Math.hypot(a[0] - x1, a[1] - y1) < Math.hypot(b[0] - x1, b[1] - y1) ? a : b : a || b;
}
function poolCut(o, p, x1, y1, z1, x2, y2, z2, now) { // 상대 편의 물속을 TIDE_FAR(맵의 밀물은 10m) 넘게 지난 총알이 멈추는 자리
  if (!o || o.t === p.t || o.at > now || o.end <= now || (z1 + z2) / 2 - o.z > TIDE_H || (z1 + z2) / 2 < o.z - 10) return null;
  var dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1, fx = x1 - o.x, fy = y1 - o.y, b = (fx * dx + fy * dy) / len, c = fx * fx + fy * fy - o.r * o.r, d = b * b - c; if (d <= 0) return null;
  var a = Math.max(0, -b - Math.sqrt(d)), e = Math.min(len, -b + Math.sqrt(d)); var far = o.far || TIDE_FAR; if (e - a <= far) return null;
  var k = (a + far) / len; return [x1 + dx * k, y1 + dy * k, z1 + (z2 - z1) * k].map(Math.round);
}
function buoyPop(s, p, x1, y1, z1, x2, y2, z2, now) { // 걸린 쪽 편의 총알이 테왁을 맞히면 터진다
  (s.flo || []).forEach(function (o) { var q = s.pl[o.a]; if (!q || o.t === p.t || o.end <= now) return;
    var d = [x2 - x1, y2 - y1, z2 - z1], f = [q.x - x1, q.y - y1, (q.z || 0) + BUOY_H - z1], t = clamp((d[0] * f[0] + d[1] * f[1] + d[2] * f[2]) / (d[0] * d[0] + d[1] * d[1] + d[2] * d[2] || 1), 0, 1);
    if (Math.hypot(f[0] - d[0] * t, f[1] - d[1] * t, f[2] - d[2] * t) < 18) o.end = now; });
}
function sumbiTick(s, now) {
  s.flo = (s.flo || []).filter(function (o) { var q = s.pl[o.a]; if (o.end > now && q && q.al && !(q.dive > now)) return true; if (q) s.ev.push({ q: ++s.seq, t: 'float', by: '', z: q.z || 0, v: [1, o.a, Math.round(q.x), Math.round(q.y)] }); return false; });
  if (s.tide && s.tide.end <= now) s.tide = null;
}
var NEW_KITS = ['mist','pleat','tally','nacre','spindle','kiln','ratchet','chime','ink','keel','moth','zero','haru','ferro','ordo','sumbi','simji','dan','geumeum','kael','justia','tempo','ieum','volto','peony','tundra','lumen','mint','vega','rivet','morrow','echo','palette','rift','solene','nix','vanta','ciel','anchor','haven','hanul','corvin'];
var KIT_ST = ['reflect','shell','gear','plate','echo','chorus','paint','hull','freeRun','jammed','prism','stain','dazzle','tar','warp','flow','rain','debt','coil','knl','fgt','dive']; // 남의 화면에도 보여 줄 상태. 순서는 index.html의 KIT_ST와 같아야 한다 (flags의 1024부터)
function needleBot(o) { var s = o.s, atk = o.p.t === atkTeam(s), left = s.end - o.now; return haruOk(s, o.p, 2, o.now) && (s.ph === 'planted' ? !atk && left < 9000 : atk && left < 12000); } // 시간이 모자란 편만 바늘을 붙잡는다
function skIf(ok) { return function (o) { return ok(o) ? [] : null; }; } // 쓸모가 있을 때만
function mateIn(r) { return function (o) { for (var i in o.s.pl) { var m = o.s.pl[i]; if (m !== o.p && m.t === o.p.t && m.al && near(m, o.p.x, o.p.y, r)) return true; } return false; }; }
// 다섯째 값은 앞으로 얼마나 멀리 놓는지. 없으면 적이 있는 자리까지
Object.assign(BOTSK, {
  mist: [[3,'foe',900,skIf(function(o){return !near(o.p,o.foe.x,o.foe.y,RAIN_FAR);})], [0,'foe',900,skDo(),70], [1,'go',0,skIf(mateIn(300)),400], [2,'foe',420,skIf(function(o){return o.s.sm.some(function(m){return m.f==null&&near(o.foe,m.x,m.y,WASH);});})]],
  pleat: [[3,'act',0,skDo()], [2,'hurt',900,skDo(),75], [1,'site',0,skDo()]],
  tally: [[3,'foe',290,skDo()], [0,'go',0,skIf(function(o){return o.p.w==='pistol' && (o.s.dr||[]).some(function(d){return near(o.p,d.x,d.y,290);});})], [2,'site',0,skIf(function(o){return (o.s.ob||[]).some(function(b){return b.team!==o.p.t && near(o.p,b.x,b.y,150);});})], [1,'foe',900,skIf(mateIn(290))]],
  nacre: [[3,'foe',290,skDo()], [1,'foe',900,skDo()], [2,'foe',700,skDo()], [0,'site',0,skDo(),300]],
  spindle: [[3,'go',0,skDo()], [0,'go',0,skDo(),320], [1,'hurt',900,skDo(),200], [2,'site',0,skIf(mateIn(300)),400]],
  kiln: [[3,'foe',900,skDo()], [2,'foe',900,skDo()], [0,'foe',500,skDo()], [1,'foe',900,skIf(function(o){return o.s.br.some(function(w){return !w.fake && w.hp<WALL_HP && near(o.p,w.r[0]+w.r[2]/2,w.r[1]+w.r[3]/2,250);});})]],
  ratchet: [[3,'foe',500,skDo()], [0,'foe',900,skDo()], [2,'hurt',900,skDo()], [1,'site',0,skDo(),150]],
  chime: [[3,'foe',900,skIf(mateIn(9999))], [1,'mate',450,skIf(mateIn(180)),60], [2,'foe',900,skDo()], [0,'foe',850,skDo()]],
  ink: [[3,'foe',550,skDo()], [2,'foe',900,skDo()], [0,'foe',500,skDo()], [1,'hurt',500,skDo()]],
  keel: [[3,'foe',420,skDo()], [1,'hurt',900,skDo(),75], [0,'foe',500,skDo()], [2,'site',0,skDo()]],
  zero: [[1,'hurt',900,skDo()], [0,'hurt',700,skDo(),130], [2,'foe',SWAP_FAR,function(o){return teamOf(o.s,o.p.t).some(function(m){return m!==o.p&&m.al&&near(m,o.p.x,o.p.y,300);})?[]:null;}], [3,'site',0,skDo()]],
  haru: [[3,'foe',900,skDo()], [0,'site',0,skDo(),150], [0,'foe',420,skDo()], [2,'act',0,skIf(needleBot)], [2,'go',0,skIf(needleBot)]], // shortcut: 봇은 E(벽 두드리기)를 안 쓴다. 길 찾기가 벽 너머를 알게 되면 넣는다
  ferro: [[3,'foe',420,skDo()], [1,'foe',330,skDo()], [0,'foe',SWAP_FAR,skDo()]],
  ordo: [[3,'foe',700,skDo(),60], [0,'foe',420,skDo()], [2,'foe',FORGET_FAR,skDo()], [1,'act',0,skDo()]],
  sumbi: [[3,'site',0,skDo(),200], [1,'hurt',900,skDo()], [2,'foe',420,skDo()], [0,'foe',700,skDo()]],
  simji: [[3,'foe',420,skDo()], [1,'foe',900,skIf(stuckMate)], [2,'foe',900,skIf(mateIn(9999))], [0,'go',0,skDo(),380]], // 봇은 굴을 파면 곧바로 들어간다
  dan: [[3,'foe',ONE_FAR-60,skDo()], [0,'hurt',900,skDo()], [1,'foe',260,skDo()], [1,'site',0,skDo()], [2,'hurt',900,skIf(function(o){var c=cutOf(o.s,o.p,o.now);return c&&!near(o.p,c.x,c.y,150);})]],
  geumeum: [[3,'foe',700,skIf(function(o){return fallen(o.s).length>0;})], [1,'foe',SHADE_FAR,skDo()], [1,'site',0,skDo()], [0,'hurt',900,skIf(function(o){var m=stepMate(o.s,o.p);return m&&!near(o.p,o.s.pl[m].x,o.s.pl[m].y,300);})], [2,'go',0,skIf(function(o){return fallen(o.s,1-o.p.t).length>0;})]],
  kael: [[3,'go',0,skIf(mateIn(300))], [0,'foe',900,skDo()], [2,'foe',SWAP_FAR,skDo()], [1,'foe',700,skDo()]],
  justia: [[3,'foe',COURT_FAR-20,skDo()], [0,'hurt',SWAP_FAR,skIf(function(o){return o.foe.mon!==1&&o.foe.hp>o.p.hp+20;})], [2,'foe',900,skDo()], [1,'foe',420,skDo()]],
  peony: [[3,'hurt',900,skDo(),80], [0,'mate',450,skDo()], [1,'foe',SWAP_FAR,skIf(function(o){return !!swapMark(o.s,o.p,o.now);})], [2,'hurt',900,skDo()], [0,'site',0,skDo()]],
  tundra: [[3,'foe',260,skDo()], [1,'foe',900,skDo()], [2,'foe',500,skDo()], [0,'hurt',900,skDo()]],
  lumen: [[3,'foe',700,skDo()], [2,'foe',900,skDo(),70], [1,'hurt',900,skDo()]], // shortcut: 봇은 프리즘을 겨누지 못해 쓰지 않는다
  vega: [[3,'foe',600,skDo()], [1,'foe',SWAP_FAR,skIf(function(o){return !!swapMark(o.s,o.p,o.now);})], [2,'foe',420,skDo()], [0,'foe',480,skDo()]],
  mint: [[3,'go',0,skDo()], [0,'go',0,skDo()], [1,'hurt',900,skDo(),40], [1,'mate',450,skDo(),60]],
  rivet: [[3,'mate',0,skIf(function(o){var m=o.s.pl[o.mate];if(!m)return false;o.p.a=Math.atan2(m.y-o.p.y,m.x-o.p.x);return m.hp<=45&&new2Ok(o.s,o.p,3,o.now);})], [0,'foe',80,skDo()], [2,'site',0,skDo(),40], [2,'hurt',900,skDo(),40]], // shortcut: 봇은 사람을 함부로 끌어오지 않게 밧줄을 안 쓴다
  morrow: [[3,'hurt',0,skDo(),30], [2,'foe',SWAP_FAR,skIf(function(o){return !!swapMark(o.s,o.p,o.now);})], [1,'hurt',900,skDo()], [0,'foe',700,skDo()]],
  echo: [[3,'foe',900,skIf(function(o){return encoreOf(o.s,o.p.t,o.now).some(function(v,i){return i%2&&v>=30;});})], [0,'foe',800,skDo()], [1,'go',0,skIf(function(o){return new2Ok(o.s,o.p,1,o.now);})], [2,'go',0,skDo()]],
  rift: [[3,'foe',700,skIf(mateIn(ALLSCAT_R))], [1,'hurt',900,skDo()], [0,'foe',700,skDo(),200]], // shortcut: 봇은 머리를 띄워 둘러보지 않는다
  solene: [[3,'foe',840,skIf(mateIn(500))], [1,'foe',500,skDo()], [0,'site',0,skDo(),60], [2,'foe',480,skDo()]],
  nix: [[3,'foe',420,skDo()], [2,'foe',420,skDo()], [0,'foe',SWAP_FAR,skIf(function(o){return !!swapMark(o.s,o.p,o.now);})]], // shortcut: 봇은 벽에 매달리지 않는다
  vanta: [[3,'foe',320,skDo()], [0,'foe',700,skDo(),110], [2,'foe',160,skDo()], [1,'foe',900,skDo()]],
  ciel: [[3,'foe',BIRD_FAR,skIf(function(o){return new4Ok(o.s,o.p,'ciel3',o.now);})], [0,'foe',BIRD_FAR,skIf(function(o){return new4Ok(o.s,o.p,'ciel0',o.now);})], [2,'foe',700,skDo(),150], [1,'site',0,skDo()]],
  anchor: [[3,'foe',700,skDo(),60], [2,'foe',700,skIf(mateIn(500))], [1,'go',0,skIf(mateIn(80))], [0,'hurt',900,skDo(),60]], // shortcut: 봇은 벽판을 세우기만 하고 넘어뜨리지 않는다
  haven: [[3,'foe',600,skIf(mateIn(CODE_R))], [0,'mate',0,skDo()], [0,'hurt',900,skDo()], [2,'hurt',900,skDo()], [1,'foe',900,skDo()]],
  hanul: [[3,'foe',500,skDo()], [2,'foe',560,skDo()], [0,'foe',400,skDo()]], // shortcut: 봇은 남매를 바꾸지 않아서 울의 바람 타기와 까치 표식을 안 쓴다
  palette: [[3,'foe',900,skDo()], [1,'foe',SWAP_FAR,skIf(function(o){return !!swapMark(o.s,o.p,o.now);})], [2,'foe',600,skDo()], [0,'foe',900,skDo(),30]],
  ieum: [[3,'go',0,skIf(mateIn(300))], [2,'foe',420,skDo()], [0,'go',0,skDo()]], // 봇은 문을 이으면 곧바로 지나간다. 창은 쓰지 않는다
  corvin: [[3,'foe',SWAP_FAR,skDo()], [0,'foe',SWAP_FAR,skDo()], [2,'go',0,skDo(),150]],
  tempo: [[3,'foe',200,skDo()], [1,'foe',SWAP_FAR,skIf(mateIn(400))], [2,'act',0,skDo()], [0,'go',0,skDo()]],
  volto: [[3,'foe',700,skIf(function(o){return !eyed(o.s,o.p);})], [0,'go',0,skIf(function(o){return !o.p.dv&&o.s.ph==='live'&&!eyed(o.s,o.p);}),380], [2,'site',0,skDo()], [2,'act',0,skDo()]], // shortcut: 봇은 자리 바꾸기를 안 쓴다
  moth: [[3,'foe',600,skDo()], [0,'foe',550,skDo()], [2,'go',0,skDo()], [1,'site',0,skDo(),60]]
});
// ---- 심지 ----
var TUN_MS = 800, TUN_R = 26, TUN_LIFE = 8000, GRAB_R = 160, GRAB_MS = 3000, ROLL_MS = 10000, ROLL_SEEN = 6000, HOLE_WARN = 1200, HOLE_MS = 6000, HOLE_UP = 1000, HOLE_D = 80; // HOLE_MS에는 다시 솟아오르는 HOLE_UP이 들어 있다. index.html과 같다
var DEBUFF = ['root','tst','brn','hvy','flp','fgt','knl','tar','press','coil','dazzle','warp','stain','trail','prism','sil','jammed']; // 손 내밀기가 풀어 주는 것
function aimSpot(s, p, range, rad) { // 바라보는 쪽 range 앞의, 몸이 설 수 있는 자리
  var d = clamp(num(range) ? range : 220, 30, 420), z = flAt(s, p.x, p.y, p.z), c = Math.cos(p.a), n = Math.sin(p.a);
  while (d > 0 && (!clear(s, p.x, p.y, p.x + d * c, p.y + d * n, z + 30, z + 30) || inWall(s, p.x + d * c, p.y + d * n, rad, z))) d -= 10;
  return [Math.round(p.x + d * c), Math.round(p.y + d * n)];
}
function holeSpot(s, x, y) { var g = GEO && GEO[s.map], o = g && g.holeAt && g.holeAt(g, walls(s), x, y); return o && !(s.dev && near(s.dev, o[0], o[1], o[2] + 20)) ? o : null; } // 꺼질 수 있는 땅 [x, y, 반지름]. 장치 밑은 꺼지지 않는다
function simjiOk(s, p, k, now, range) { var o = k === 0 || k === 3 ? aimSpot(s, p, range, k ? 5 : 18) : null; return k === 0 ? !near(p, o[0], o[1], 80) : k === 3 ? !s.hole && !!holeSpot(s, o[0], o[1]) : true; }
function holeSet(s, now) { // 꺼진 땅의 깊이를 맵에 적는다. 바닥을 묻는 모든 셈(걷기, 시야, 총알)이 이것을 본다. 방마다 다르므로 step이 시작할 때마다 다시 적는다
  var g = GEO && GEO[s.map], o = s.hole, t = s.pz || now; if (g) g.hole = o && o.at <= t && t < o.end ? [o.x, o.y, o.r, HOLE_D * Math.min(1, (o.end - t) / HOLE_UP)] : null;
}
function tunGo(s, id, p, o, now) { // 굴 입구에 들어갔다: 0.8초 동안 땅속에 있다가 반대쪽에서 나온다
  var at = near(p, o.x, o.y, TUN_R) ? 0 : 1, to = at ? [o.x, o.y] : o.to; p.dive = Math.max(p.dive || 0, now + TUN_MS + 150); p.jammed = Math.max(p.jammed || 0, p.dive); p.brn = 0; p.tunC = 1;
  s.tun.push({ a: id, x: p.x, y: p.y, to: [to[0], to[1], flAt(s, to[0], to[1], at ? o.z : p.z)], at: now + TUN_MS }); haruNews(s, 'tun', p.z || 0, [0, id, Math.round(p.x), Math.round(p.y), to[0], to[1]]);
}
function simjiTick(s, now) {
  s.tun = (s.tun || []).filter(function (o) { var p = s.pl[o.a]; if (!p || !p.al || p.fly) return false; if (o.at > now) return true;
    if (near(p, o.x, o.y, 60) && !inWall(s, o.to[0], o.to[1], 10, o.to[2])) { moveTo(p, [o.to[0], o.to[1], flAt(s, o.to[0], o.to[1], o.to[2])]); haruNews(s, 'tun', p.z, [1, o.a, Math.round(o.x), Math.round(o.y), p.x, p.y]); } return false; });
  (s.tools || []).forEach(function (o) { if (o.key !== 'simji0' || o.end <= now) return; // 입구에서 앉으면 누구나 들어간다. 나온 뒤에는 한 번 일어서야 다시 탄다
    for (var k in s.pl) { var m = s.pl[k]; if (!m.al || m.t == null || m.fly || !m.cz || m.tunC || m.root > now || m.dive > now || s.tun.some(function (q) { return q.a === k; }) || m.knl > now || m.press > now) continue;
      if (on(s, m, o, TUN_R) || on(s, m, { x: o.to[0], y: o.to[1], z: flAt(s, o.to[0], o.to[1], o.z) }, TUN_R)) tunGo(s, k, m, o, now); } });
  for (var i in s.pl) { var q = s.pl[i]; if (q.tunC && !q.cz && !(q.dive > now)) q.tunC = 0; if (q.grab > now) ungrip(s, q, now); }
  s.roll = (s.roll || []).filter(function (o) { return o.end > now; });
  var h = s.hole; if (!h) return;
  if (h.at <= now && !h.on) { h.on = 1; s.br = s.br.filter(function (b) { return !circBox(h, b.r); }); haruNews(s, 'hole', 0, [h.x, h.y, h.r]); } // 그 위에 세운 벽은 함께 무너진다
  if (h.end <= now) s.hole = null; holeSet(s, now);
  for (i in s.pl) { q = s.pl[i]; if (q.bot && q.al && s.hole && h.on && !q.fly && !(q.gz > 0) && Math.hypot(q.x - h.x, q.y - h.y) < h.r) q.z = q.gz = flAt(s, q.x, q.y, 0); if (!q.fly && q.gz < 0) { var f = flAt(s, q.x, q.y, 0); if (f > q.gz) { q.gz = f; q.z = Math.max(q.z || 0, f); } } } // 밑에서 밀어 올려 준다
  if (!s.hole) [s.sm, s.zn, s.tools || [], s.ob || [], s.dr || [], s.dev ? [s.dev] : [], s.dd ? [s.dd] : []].forEach(function (l) { l.forEach(function (o) { if (o.z < 0) o.z = 0; }); });
}
function circBox(o, r) { return Math.hypot(o.x - clamp(o.x, r[0], r[0] + r[2]), o.y - clamp(o.y, r[1], r[1] + r[3])) < o.r; }
function ungrip(s, m, now) { DEBUFF.forEach(function (k) { if (k !== 'jammed' || !(m.dive > now) && !(s.hold && s.pl[s.hold.by] === m)) m[k] = 0; }); if (s.tie) s.tie = s.tie.filter(function (o) { return s.pl[o.a] !== m && s.pl[o.b] !== m; }); } // 숨비의 잠수와 하루의 바늘이 스스로 막은 총은 그대로 둔다
function stuckMate(o) { return living(o.s).some(function (m) { return m.t === o.p.t && near(m, o.p.x, o.p.y, GRAB_R) && DEBUFF.some(function (k) { return k !== 'jammed' && m[k] > o.now; }); }); }
function rollCall(s, by, q, now) { if (by && by.t !== q.t && (s.roll || []).some(function (o) { return o.t === q.t && o.end > now; })) { kitMark(by, q.t, now + ROLL_SEEN); for (var k in s.pl) if (s.pl[k] === by) haruNews(s, 'roll', by.z || 0, [k, q.t]); } } // 점호: 빈자리를 만든 사람이 드러난다
// ---- 단 ---- 상태는 모두 s.tools에 둔다(상태 비트가 꽉 찼다): dan0 베는 중, dan1 허공의 칼자국, dan3 한 칼
var PARRY_MS = 1500, PARRY_COS = .4, SLIT_MS = 15000, SLIT_R = 50, SLIT_ARM = 400, SLIT_DMG = 60, ONE_FAR = 1200, ONE_W = 26, ONE_WARN = 1200, ONE_CUT = 1700, ONE_DMG = 600, ONE_BIG = 90; // index.html과 같다. ONE_CUT: 칼을 꽂는 때(그은 선이 보인 뒤부터). ONE_DMG: 방탄복 50에 피해 절반이 두 겹이어도 한 번에 쓰러진다. ONE_BIG: 거인에게는
function toolOf(s, id, key, now) { return (s.tools || []).filter(function (z) { return z.key === key && z.by === id && z.end > now; })[0]; }
function idOf(s, p) { for (var k in s.pl) if (s.pl[k] === p) return k; }
function parryOf(s, q, by, now) { // 총알 베기: 바라보는 쪽에서 날아온 총알만 벤다. 옆과 뒤, 칼과 스킬은 못 막는다
  var z = toolOf(s, idOf(s, q), 'dan0', now), d = Math.hypot(by.x - q.x, by.y - q.y) || 1;
  return !!z && ((by.x - q.x) * Math.cos(q.a) + (by.y - q.y) * Math.sin(q.a)) / d > PARRY_COS;
}
function cutOf(s, p, now) { return toolOf(s, idOf(s, p), 'dan1', now); } // 지금 남아 있는 내 칼자국
function rush(s, p, a, far) { // 벽, 방벽, 단에 닿을 때까지 곧게 달릴 수 있는 거리
  var g = GEO && GEO[s.map], z = flAt(s, p.x, p.y, p.gz || p.z), d = 0;
  for (var k = 10; k <= far; k += 10) { var x = p.x + Math.cos(a) * k, y = p.y + Math.sin(a) * k, f = flAt(s, x, y, z); if (inWall(s, x, y, 15, z) || doorAt(s, x, y) >= 0 || s.hd && segRect(p.x, p.y, x, y, g.hand[s.hd.i]) || g && !clear(s, p.x, p.y, x + 15 * Math.cos(a), y + 15 * Math.sin(a), z + 30, z + 30) || Math.abs(f - z) > 12 || g && g.top && g.top(x, y, z) > z + 12) break; z = f; d = k; }
  return d;
}
function crossed(m, at, z) { // at에서 지금 자리까지 걷는 동안 칼자국 선을 지났는가. 스치기만 해도 베인다
  var c = -Math.sin(z.a), n = Math.cos(z.a), side = function (o) { return (o.x - z.x) * n - (o.y - z.y) * c; }, a = side(at), b = side(m), t = a * b < 0 ? a / (a - b) : 0;
  if (a * b < 0 && Math.abs((at.x + (m.x - at.x) * t - z.x) * c + (at.y + (m.y - at.y) * t - z.y) * n) <= z.r) return true;
  return segDist(m.x, m.y, z.x - c * z.r, z.y - n * z.r, z.x + c * z.r, z.y + n * z.r) < 12;
}
function danTick(s, now) {
  (s.tools || []).slice().forEach(function (z) { var p = s.pl[z.by]; if (z.end <= now || !p) return;
    if (z.key === 'dan1' && now - z.start >= SLIT_ARM) for (var k in s.pl) { var m = s.pl[k], was = z.at[k]; if (!m.al || m.t == null || m === p || z.hit[k]) continue; // 칼자국은 한 사람을 한 번만 벤다
      z.at[k] = { x: m.x, y: m.y }; if (Math.abs((m.z || 0) - (z.z || 0)) > 60 || !crossed(m, was && near(m, was.x, was.y, 90) ? was : m, z)) continue; // 순간이동은 지나간 것이 아니다
      z.hit[k] = 1; haruNews(s, 'slit', z.z || 0, [Math.round(m.x), Math.round(m.y), z.a, k]); hurt(s, p, m, SLIT_DMG, 'dan', 'body', now); }
    if (z.key !== 'dan3') return; if (!p.al) { z.end = now; return; } // 칼을 꽂기 전에 쓰러뜨리면 아무도 안 베인다
    var age = now - z.start, c = Math.cos(z.a), n = Math.sin(z.a);
    if (!z.ran && age >= ONE_WARN) { z.ran = 1; var d = rush(s, { x: z.x, y: z.y, z: z.z, gz: z.z }, z.a, z.r), x = Math.round(z.x + c * d), y = Math.round(z.y + n * d); z.r = d; z.to = [x, y]; haruNews(s, 'dash', z.z || 0, [z.by, z.x, z.y, x, y]); moveTo(p, [x, y, flAt(s, x, y, z.z)]); } // 그 사이 세워진 방벽에는 막힌다
    if (z.ran && !z.bit && age >= ONE_CUT) { z.bit = 1; var got = living(s, p).filter(function (m) { return Math.abs((m.z || 0) - (z.z || 0)) < 60 && segDist(m.x, m.y, z.x, z.y, z.to[0], z.to[1]) < ONE_W; }); haruNews(s, 'sheath', z.z || 0, [z.by, z.x, z.y, z.to[0], z.to[1]].concat(got.map(function (m) { return idOf(s, m); }))); got.forEach(function (m) { hurt(s, p, m, m.mon === 1 ? ONE_BIG : ONE_DMG, 'dan', 'body', now, 1); }); shadeHit(s, z.t, function (o) { return segDist(o.x, o.y, z.x, z.y, z.to[0], z.to[1]) < ONE_W; }, now, 0, { by: p, dmg: ONE_DMG, src: 'dan' }); }
  });
}
// ---- 그믐 ---- geumeum0 건너가는 중, geumeum1 남겨 둔 그림자, geumeum2 빌린 모습, geumeum3 일으킨 그림자 기사
var STEP_MS = 1000, SHADE_MS = 12000, SHADE_FAR = 600, SHADE_DMG = 8, SHADE_GAP = 900, MASK_MS = 6000, ARMY_MS = 10000, ARMY_HP = 100, ARMY_V = 165, ARMY_DMG = 25, ARMY_REACH = 55;
function fallen(s, t) { return Object.keys(s.pl).filter(function (k) { var m = s.pl[k]; return !m.al && m.t != null && m.did0 === s.sp && (t == null || m.t === t); }); } // 이번 라운드에 쓰러져 있는 사람
function stepMate(s, p) { // 조준점에 가장 가까운 우리 편. 벽 너머도 된다
  var best = null, bo = 9; for (var k in s.pl) { var m = s.pl[k]; if (m === p || m.t !== p.t || !m.al || m.fly) continue; var o = Math.atan2(m.y - p.y, m.x - p.x) - p.a, a = Math.abs(Math.atan2(Math.sin(o), Math.cos(o))); if (a < bo) { bo = a; best = k; } } return best;
}
function danOk(s, p, k, now) { var c = cutOf(s, p, now); return k === 2 ? !!c && !inWall(s, c.x, c.y, 13, c.z) && !toolOf(s, idOf(s, p), 'dan3', now) : k === 3 ? rush(s, p, p.a, ONE_FAR) >= 60 : true; }
function geumeumOk(s, p, k) { return k === 0 ? !!stepMate(s, p) : k === 2 ? fallen(s, 1 - p.t).length > 0 : k === 3 ? fallen(s).length > 0 : true; }
function maskOff(s, id) { (s.tools || []).forEach(function (z) { if (z.key === 'geumeum2' && z.by === id && !z.off) { z.off = 1; z.end = 0; var p = s.pl[id]; if (p) haruNews(s, 'unmask', p.z || 0, [id, Math.round(p.x), Math.round(p.y)]); } }); if (s.tools) s.tools = s.tools.filter(function (z) { return !z.off; }); }
function masked(s, id, now) { return !!toolOf(s, id, 'geumeum2', now); }
function shadePop(s, z) { z.end = 0; haruNews(s, 'shade', z.z || 0, [2, z.to[0], Math.round(z.x), Math.round(z.y), z.key === 'geumeum3' ? 1 : 0]); s.tools = s.tools.filter(function (o) { return o !== z; }); }
function isShade(z) { return /^(geumeum[13]|volto[03])$/.test(z.key); } // 쏘고 벨 수 있는 허수아비: 그믐의 그림자와 기사, 볼토의 인형과 두고 온 몸
function shadeHit(s, team, ok, now, dmg, hit) { (s.tools || []).slice().forEach(function (z) { if (!isShade(z) || z.t === team || z.end <= now || !ok(z)) return; if (!z.key.indexOf('volto')) return dollHit(s, z, hit.by, hit.dmg, hit.src, now); if (z.key === 'geumeum1' || (z.to[1] -= dmg || 50) <= 0) shadePop(s, z); }); } // 그림자는 한 대, 기사는 체력이 다하면 흩어진다
function shadeFoe(s, z, p, far, now) { // 그림자가 볼 수 있는 가장 가까운 적
  var best = null, bd = far; foes(s, z.t).forEach(function (m) { var d = Math.hypot(m.x - z.x, m.y - z.y); if (d < bd && !m.fly && !(m.dive > now) && !(m.inv > now) && !(masked(s, idOf(s, m), now)) && clear(s, z.x, z.y, m.x, m.y, (z.z || 0) + 30, (m.z || 0) + 30) && !s.sm.some(function (o) { return d > 100 && segDist(o.x, o.y, z.x, z.y, m.x, m.y) < o.r * .85; })) { bd = d; best = m; } }); return best;
}
function geumeumTick(s, now) {
  (s.tools || []).slice().forEach(function (z) { var p = s.pl[z.by]; if (!p || z.end <= now || !/^geumeum/.test(z.key)) return;
    if (z.key === 'geumeum0' && !z.bit) { var m = s.pl[z.to[0]]; if (!p.al) { z.end = now; return; } if (m && m.al && !m.fly) z.go = [m.x, m.y, m.gz || 0, m.a]; else if (!m || !m.al) { z.bit = 1; z.end = now; haruNews(s, 'shade', p.z || 0, [4, z.by]); return; } // 우리 편이 쓰러지면 그림자도 끊긴다
      if (now < z.start + STEP_MS) return; z.bit = 1; var g = z.go, x = g[0] - Math.cos(g[3]) * 30, y = g[1] - Math.sin(g[3]) * 30; if (inWall(s, x, y, 14, g[2]) || Math.abs(flAt(s, x, y, g[2]) - g[2]) > 12 || !clear(s, g[0], g[1], x, y, g[2] + 30, g[2] + 30)) { x = g[0]; y = g[1]; } // 등 뒤가 막혔으면 바로 그 자리
      haruNews(s, 'shade', g[2], [1, z.by, Math.round(p.x), Math.round(p.y), Math.round(x), Math.round(y)]); moveTo(p, [Math.round(x), Math.round(y), flAt(s, x, y, g[2])]); z.end = now; return; }
    if (z.key === 'geumeum1') { var foe = shadeFoe(s, z, p, SHADE_FAR, now); if (!foe) { z.nf = Math.max(z.nf || 0, now + 500); return; } z.a = Math.atan2(foe.y - z.y, foe.x - z.x); if (now < (z.nf || 0)) return; z.nf = now + SHADE_GAP; // 처음 본 적에게는 0.5초 뒤부터 쏜다
      haruNews(s, 'shade', z.z || 0, [3, z.to[0], Math.round(z.x), Math.round(z.y), Math.round(foe.x), Math.round(foe.y), Math.round(foe.z || 0)]); hurt(s, p, foe, SHADE_DMG, 'shade', 'body', now); return; }
    if (z.key !== 'geumeum3') return; if (!p.al) { shadePop(s, z); return; } // 군주가 쓰러지면 군대도 흩어진다
    var dt = Math.min(250, now - (z.tk || now)); if (dt < 90 && z.tk) return; z.tk = now; if (now - z.start < 800) return; // 일어서는 동안
    var q = shadeFoe(s, z, p, 700, now), to = q || p, d = Math.hypot(to.x - z.x, to.y - z.y);
    if (q && d < ARMY_REACH) { z.a = Math.atan2(q.y - z.y, q.x - z.x); if (now >= (z.nf || 0)) { if (z.up) { z.up = 0; z.nf = now + 700; haruNews(s, 'shade', z.z || 0, [6, z.to[0], Math.round(q.x), Math.round(q.y)]); hurt(s, p, q, ARMY_DMG, 'shade', 'body', now); } else { z.up = 1; z.nf = now + 350; haruNews(s, 'shade', z.z || 0, [5, z.to[0], Math.round(z.x), Math.round(z.y)]); } } return; } // 칼을 든 뒤 0.35초에 내려친다
    z.up = 0; if (!q && d < 110) return; if (!GEO || !GEO[s.map]) return;
    var w = { x: z.x, y: z.y, z: z.z, a: z.a, t: z.t }; botMove(s, w, to.x, to.y, ARMY_V * dt / 1000, now, to.gz || 0); if (w.rp) return; // shortcut: 기사는 로프를 못 탄다
    if (!(s.tools || []).some(function (o) { return o !== z && o.key === 'geumeum3' && o.end > now && near(o, w.x, w.y, 24) && Math.hypot(o.x - w.x, o.y - w.y) < Math.hypot(o.x - z.x, o.y - z.y); })) { z.x = w.x; z.y = w.y; z.z = flAt(s, w.x, w.y, z.z); } z.a = w.a; // 서로 겹쳐 서지 않는다
  });
}
function raise(s, id, p, now) { // 그림자 군대: 가까이 쓰러진 순서로 셋까지, 내 둘레에서 일어난다
  var list = fallen(s).sort(function (a, b) { return Math.hypot(s.pl[a].x - p.x, s.pl[a].y - p.y) - Math.hypot(s.pl[b].x - p.x, s.pl[b].y - p.y); }).slice(0, 3), z = flAt(s, p.x, p.y, p.z);
  list.forEach(function (k, i) { var a = p.a + [0, 1.3, -1.3][i], x = p.x, y = p.y; for (var d = 60; d > 0; d -= 10) { var nx = p.x + Math.cos(a) * d, ny = p.y + Math.sin(a) * d; if (!inWall(s, nx, ny, 14, z) && Math.abs(flAt(s, nx, ny, z) - z) <= 12 && clear(s, p.x, p.y, nx, ny, z + 30, z + 30)) { x = nx; y = ny; break; } }
    s.tools.push({ key: 'geumeum3', by: id, t: p.t, x: Math.round(x), y: Math.round(y), z: z, a: p.a, r: 16, start: now, end: now + ARMY_MS, to: [++s.seq, ARMY_HP, s.pl[k].c], next: null }); });
  return list;
}
// ---- 카엘 ---- 상태는 모두 s.tools에 둔다: kael0 도는 달, kael1 모으는 총알, kael2 궤도에 묶인 적, kael3 지나가는 그림자
var MOON_MS = 8000, MOON_LAP = 4000, MOON_D = 30, MOON_R = 17, ORB_MS = 10000, ORB_MAX = 6, ORB_DMG = 15, ORB_FAR = 1200, ORB_W = 14, RING_MS = 4000, DUSK_MS = 8000, DUSK_R = 120, DUSK_V = 120; // 화면(src/char-kael.js)과 같다
function moonAt(z, p, now) { var a = z.a + (now - z.start) / MOON_LAP * Math.PI * 2; return { x: p.x + Math.cos(a) * MOON_D, y: p.y + Math.sin(a) * MOON_D }; }
function moonBlock(s, q, by, now) { // 총알이 오는 길에 달이 있으면 달이 대신 맞는다. 세 발이면 부서진다
  var id = idOf(s, q), z = toolOf(s, id, 'kael0', now); if (!z) return false;
  var m = moonAt(z, q, now); if (segDist(m.x, m.y, by.x, by.y, q.x, q.y) >= MOON_R) return false;
  if (z.last === now && z.lastBy === by) return true; z.last = now; z.lastBy = by; // 산탄은 여러 알이 맞아도 한 발
  if (--z.to[0] <= 0) z.end = now;
  haruNews(s, 'moon', q.z || 0, [id, Math.round(m.x), Math.round(m.y), z.to[0]]); return true;
}
function orbLoad(s, id, e, now) { // 총알 공전: 쏜 총알이 나가지 않고 둘레를 돈다. 여섯 발이 차면 다음부터는 보통처럼 나간다
  var z = toolOf(s, id, 'kael1', now); if (!z) return false; if (e.i) return z.last === now; // 산탄은 한 번 쏜 것이 한 발
  if (z.to[0] >= ORB_MAX) return false; z.to[0]++; z.last = now; return true;
}
function sling(s, id, p, to, now) { // 돌던 총알을 조준점으로 한꺼번에. 처음 닿는 적 한 사람이 모두 맞는다
  var z = toolOf(s, id, 'kael1', now), n = z ? z.to[0] : 0; if (!n || p.jammed > now || !to.every(num)) return;
  var h0 = (p.z || 0) + 30, L = Math.hypot(to[0] - p.x, to[1] - p.y) || 1, c = (to[0] - p.x) / L, d = (to[1] - p.y) / L, up = clamp((to[2] - h0) / L, -4, 4), far = Math.min(L, ORB_FAR), best = null, bt = far + 20;
  if (L > 30 && c * Math.cos(p.a) + d * Math.sin(p.a) < .7) return; // 바라보는 쪽으로만
  foes(s, p.t).forEach(function (m) { var big = m.mon & 1 ? 3 : 1, t = (m.x - p.x) * c + (m.y - p.y) * d, h = h0 + up * t - (m.z || 0); if (t > 0 && t < bt && Math.abs((m.x - p.x) * d - (m.y - p.y) * c) < ORB_W * big && h > -8 && h < 48 * big && !m.fly && sees(s, p, m)) { bt = t; best = m; } });
  s.tools = s.tools.filter(function (o) { return o !== z; }); p.report = now; p.inv = p.safe = 0; p.kitCD[1] = now + 15000;
  var end = best ? [best.x, best.y, (best.z || 0) + 24] : [p.x + c * far, p.y + d * far, h0 + up * far];
  haruNews(s, 'sling', p.z || 0, [id, n, Math.round(p.x), Math.round(p.y)].concat(end.map(Math.round), best ? [idOf(s, best)] : []));
  shadeHit(s, p.t, function (o) { return segDist(o.x, o.y, p.x, p.y, end[0], end[1]) < ORB_W; }, now, ORB_DMG * n, { by: p, dmg: ORB_DMG * n, src: 'orbs' });
  if (best) hurt(s, p, best, ORB_DMG * n, 'orbs', 'body', now);
}
function ringOf(s, id, now) { return (s.tools || []).filter(function (z) { return z.key === 'kael2' && z.to[0] === id && z.end > now && s.pl[z.by]; })[0]; } // 나를 묶은 궤도
function ringSlip(s, id, p, x, y, now) { // 묶인 사람이 거리를 바꾸려 하는가. 화면이 알아서 지키므로 많이 어긋날 때만 되돌린다
  var z = ringOf(s, id, now); if (!z) return false; var k = s.pl[z.by], d = Math.hypot(x - k.x, y - k.y) - Math.hypot(p.x - k.x, p.y - k.y);
  if (Math.abs((z.slip || 0) + d) > 70) return true; z.slip = (z.slip || 0) + d; return false;
}
function botBound(s, id, p, x0, y0, now) { // 봇도 궤도를 벗어나지 못한다
  var z = ringOf(s, id, now), k = z && s.pl[z.by];
  if (k) { var d0 = Math.hypot(x0 - k.x, y0 - k.y), d = Math.hypot(p.x - k.x, p.y - k.y) || 1, x = k.x + (p.x - k.x) / d * d0, y = k.y + (p.y - k.y) / d * d0; if (inWall(s, x, y, 12, p.gz)) { x = x0; y = y0; } p.x = x; p.y = y; }
}
function duskAt(z, now) { var d = (now - z.start) / 1000 * DUSK_V; return { x: z.x + Math.cos(z.a) * d, y: z.y + Math.sin(z.a) * d }; }
function kaelOk(s, p, k, now) { return k !== 2 || !!swapMark(s, p, now); }
function kaelTick(s, now) {
  (s.tools || []).forEach(function (z) { var p = s.pl[z.by]; if (!p || z.end <= now || z.key.indexOf('kael')) return;
    if (z.key === 'kael3') { var at = duskAt(z, now); if (now - z.start > 600) teamOf(s, z.t).forEach(function (m) { if (m.al && near(m, at.x, at.y, DUSK_R) && !(m.report > now - 1500)) m.inv = Math.max(m.inv || 0, now + 300); }); return; } // 하늘에서 드리운 그림자라 벽과 층을 가리지 않는다
    if (!p.al) { z.end = now; return; }
    if (z.key !== 'kael2') return; var q = s.pl[z.to[0]]; if (!q || !q.al || q.fly || p.fly || !sees(s, p, q)) z.end = now; });
}
// ---- 유스티아 ---- justia0 저울질 사슬, justia1 금지령, justia2 같은 벌, justia3 최후의 재판(z.on: 법정이 섰다)
var WEIGH_MS = 1000, LAW_R = 140, LAW_WARN = 700, LAW_MS = 5000, LAW_DMG = 20, LAW_MAX = 3, LAW_RUN = 95, LAW_GAP = 900, PENAL_MS = 3000, COURT_FAR = 400, COURT_WARN = 1000, COURT_READY = 1000, COURT_MS = 10000, COURT_BYE = 1200, COURT_DMG = 40, COURT_GUARD = 25; // 화면(src/char-justia.js)과 같다
function courtOf(s, p, now) { return (s.tools || []).filter(function (z) { return z.key === 'justia3' && z.on && z.end > now && (s.pl[z.by] === p || s.pl[z.to[0]] === p); })[0]; }
function courtWall(s, a, b, now) { return a !== b && !!s.tools && s.tools.some(function (z) { if (z.key !== 'justia3' || !z.on || z.end <= now) return false; var A = s.pl[z.by], B = s.pl[z.to[0]]; return (a === A || a === B) !== (b === A || b === B); }); }
function courtDeal(s, byId, q, n, now) { (s.tools || []).forEach(function (z) { if (z.key === 'justia3' && z.on && z.end > now && (z.by === byId && s.pl[z.to[0]] === q || z.to[0] === byId && s.pl[z.by] === q)) z.dm[byId] = (z.dm[byId] || 0) + n; }); }
function justiaOk(s, p, k, now) {
  if (k !== 0 && k !== 3) return true; var m = s.pl[swapMark(s, p, now)]; if (!m || m.mon & 1) return false;
  return k === 0 || near(m, p.x, p.y, COURT_FAR) && !(s.tools || []).some(function (z) { return z.key === 'justia3' && z.end > now && [z.by, z.to[0]].some(function (i) { return s.pl[i] === p || s.pl[i] === m; }); });
}
function courtOpen(s, z, p, q, now) { // 둘을 맵 밖의 법정으로 옮긴다. 벽은 walls()가 더하고, 돌아갈 자리는 사람에게 적어 둔다(ct)
  eyeHome(s, p, now); eyeHome(s, q, now); // 재판은 인형이 아니라 본인이 받는다
  var C = GEO[s.map].court, used = s.tools.filter(function (o) { return o.key === 'justia3' && o.on && o.end > now; }).map(function (o) { return o.y; }), c = C.at(0); for (var i = 1; used.indexOf(c[1]) >= 0; i++) c = C.at(i);
  p.ct = [Math.round(p.x), Math.round(p.y), p.gz || 0]; q.ct = [Math.round(q.x), Math.round(q.y), q.gz || 0]; z.to = [z.to[0], p.ct[0], p.ct[1], q.ct[0], q.ct[1], 0, COURT_GUARD];
  z.on = 1; z.dm = {}; z.was = {}; z.x = c[0]; z.y = c[1]; z.z = 0; z.r = C.R; z.end = now + 60000; // 끝은 justiaTick이 정한다
  moveTo(p, [c[0] - C.GATE, c[1], 0]); moveTo(q, [c[0] + C.GATE, c[1], 0]); p.a = 0; q.a = Math.PI; haruNews(s, 'court', 0, [z.by, z.to[0], c[0], c[1]].concat(z.to.slice(1, 5)));
}
function backTo(s, m, o) { // o [x, y, z]로 옮긴다. 그 사이 막혔으면 가장 가까운 빈 자리로
  var ok = function (x, y) { var h = flAt(s, x, y, o[2]); return !inWall(s, x, y, 14, h) && Math.abs(h - o[2]) <= 40 && !s.br.some(function (b) { return inRect(x, y, 14, b.r); }) ? [x, y, h] : null; }, to = ok(o[0], o[1]);
  for (var d = 16; !to && d <= 200; d += 16) for (var i = 0; !to && i < 16; i++) to = ok(Math.round(o[0] + Math.cos(i * Math.PI / 8) * d), Math.round(o[1] + Math.sin(i * Math.PI / 8) * d));
  moveTo(m, to || o);
}
function courtBack(s, m, id) { var o = m.ct || MAPS[s.map].def.slice(0, 2).concat(0); backTo(s, m, o); haruNews(s, 'court', o[2], [id, '', 0, 0, m.x, m.y]); } // 있던 자리로
function courtHunt(s, p, z, dt, now) { // 봇: 길 찾기 표가 없는 방이라 상대 쪽으로 바로 걷고, 기둥은 한쪽으로 돌아간다
  var q = s.pl[z.by] === p ? s.pl[z.to[0]] : s.pl[z.by], a = Math.atan2(q.y - p.y, q.x - p.x), n = botStep(p, dt, now), i, x, y; if (p.root > now) return;
  for (i = 0; i < 6; i++) { x = p.x + Math.cos(a + i * .4) * n; y = p.y + Math.sin(a + i * .4) * n; if (!inWall(s, x, y, 14, 0)) { p.moving = now + 550; p.x = x; p.y = y; p.a = a + i * .4; return; } }
}
function verdict(s, z, how, win, lose, now) { if (z.on && how) { z.bye = now - z.start + COURT_BYE; z.to[5] = 2; } else { z.end = now; z.on = 0; z.to.length = 1; } haruNews(s, 'verdict', z.z || 0, [how, Math.round(z.x), Math.round(z.y), win || '', lose || '']); } // how: 0 끊김, 1 쓰러뜨림, 2 시간이 다 되어 판결, 3 비김
function justiaTick(s, now) {
  (s.tools || []).slice().forEach(function (z) { var p = s.pl[z.by], age = now - z.start; if (!p || z.end <= now || z.key.indexOf('justia')) return;
    if (z.key === 'justia2') { if (!p.al) z.end = now; return; }
    if (z.key === 'justia1') { if (age >= LAW_WARN) living(s).forEach(function (m) { lawCheck(s, z, p, m, now); }); return; }
    var q = s.pl[z.to[0]], ok = q && q.al && p.al && !q.fly && !p.fly;
    if (z.key === 'justia0') { if (ok && (!sees(s, p, q) || courtWall(s, p, q, now))) ok = false; if (ok && age < WEIGH_MS) return; z.end = now;
      if (ok) { var all = p.hp + q.hp, half = Math.ceil(all / 2), lost = q.hp - half; p.hp = q.hp = half; if (lost > 0) { (q.dm = q.dm || {})[z.by] = now; (q.log = q.log || []).push([p.n, 'justia', 'body', lost]); ct(s, p, 'dm', lost); p.rdm = (p.rdm || 0) + lost; } }
      haruNews(s, 'weigh', p.z || 0, [ok ? 1 : 0, z.by, z.to[0], ok ? half : 0]); return; }
    if (z.key !== 'justia3') return;
    if (!z.on) { if (ok && !sees(s, p, q)) ok = false; if (ok) { z.x = (p.x + q.x) / 2; z.y = (p.y + q.y) / 2; if (age < COURT_WARN) return; } return ok ? courtOpen(s, z, p, q, now) : verdict(s, z, 0, '', '', now); }
    if (z.bye) { if (age >= z.bye) { z.end = now; z.on = 0; z.to.length = 1; } return; }
    if (!q || q.fly || p.fly) return verdict(s, z, 0, '', '', now);
    if (living(s).length === 2 && p.al && q.al) s.end += now - (z.tick || now); z.tick = now; // 둘만 남았으면 시계를 멈춘다: 시간이나 장치로 이기는 편이 생기지 않게
    if (!z.to[5] && age >= COURT_WARN + COURT_READY) z.to[5] = 1;
    if (!p.al || !q.al) { var w = p.al ? p : q.al ? q : null; if (w) w.hp = Math.max(w.hp, 100); return verdict(s, z, w ? 1 : 3, w === p ? z.by : w ? z.to[0] : '', w === p ? z.to[0] : w ? z.by : '', now); }
    if (age >= COURT_WARN + COURT_READY + COURT_MS) { var a = z.dm[z.by] || 0, b = z.dm[z.to[0]] || 0, win = a > b ? z.by : z.to[0], lose = a > b ? z.to[0] : z.by; if (a === b) return verdict(s, z, 3, '', '', now); z.to[6] = 0; hurt(s, s.pl[win], s.pl[lose], COURT_DMG, 'justia', 'body', now, 1); if (!s.pl[lose].al) s.pl[win].hp = Math.max(s.pl[win].hp, 100); return verdict(s, z, 2, win, lose, now); }
    [z.by, z.to[0]].forEach(function (k) { var m = s.pl[k]; if (Math.abs(m.x - z.x) < z.r && Math.abs(m.y - z.y) < z.r) z.was[k] = [m.x, m.y, m.gz || 0]; else moveTo(m, z.was[k] || [z.x, z.y, 0]); }); // 순간이동으로도 못 나간다
  });
  for (var id in s.pl) { var m = s.pl[id]; if (m.al && m.x < -3000 && !courtOf(s, m, now)) courtBack(s, m, id); } // 재판이 끝났거나 상대가 방을 나갔다
}
function lawCheck(s, z, p, m, now) { // 금지한 행동을 했는가. to[0]: 0 뛰기, 1 점프, 2 장전
  var k = idOf(s, m), o = z.see[k] || (z.see[k] = { x: m.x, y: m.y, t: now, up: 1, rl: 1, n: 0, at: 0 }), bad = false;
  if (!on(s, m, z, z.r) || m.fly) { o.x = m.x; o.y = m.y; o.t = now; o.up = 1; o.rl = 1; return; }
  if (z.to[0] === 0) { if (m.bot) m.law = now + 300; if (now - o.t < 280) return; bad = Math.hypot(m.x - o.x, m.y - o.y) / (now - o.t) * 1000 > LAW_RUN; o.x = m.x; o.y = m.y; o.t = now; } // 0.28초 동안 옮긴 거리로 잰다: 걷기는 65, 조준하고 걷기는 91까지
  else if (z.to[0] === 1) { var up = (m.z || 0) - (m.gz || 0) > 8 && !(m.lift > now - 1600); bad = up && !o.up; o.up = up ? 1 : 0; }
  else { var rl = m.hs & 2 ? 1 : 0; bad = rl && !o.rl; o.rl = rl; }
  if (!bad || o.n >= LAW_MAX || now - o.at < LAW_GAP) return; o.n++; o.at = now;
  haruNews(s, 'breach', m.z || 0, [k, Math.round(m.x), Math.round(m.y), z.to[0], o.n]); hurt(s, p, m, LAW_DMG, 'justia', 'body', now, 1);
}
// ---- 템포 ---- tempo0 박자 걸음(to: [몇 번째]), tempo1 시선 집중(to: [누구]), tempo2 음소거, tempo3 피날레
var GAZE_MS = 2000, MUTE_R = 140, MUTE_MS = 8000, SHOW_R = 240, SHOW_IN = 1000, SHOW_GAP = 1000, SHOW_V = .5, SHOW_LATE = 150, SHOW_DMG = 35; // 화면(src/char-tempo.js)과 같다. SHOW_LATE: 인터넷이 늦은 몫
function tempoOk(s, p, k, now) { return k !== 1 || !!swapMark(s, p, now); }
function gazeOf(s, id, now) { var z = (s.tools || []).filter(function (o) { return o.key === 'tempo1' && o.to[0] === id && o.end > now; })[0]; return z && s.pl[z.by]; } // 내 시선을 끄는 사람
function beat(s, id, p, now) { // 박자에 맞춘 두 번째, 세 번째 걸음. 옮긴 거리는 moveOk가 본다
  var z = toolOf(s, id, 'tempo0', now); if (!z || z.to[0] > 2 || now - z.last < 250) return;
  z.to[0]++; z.last = now; z.end = now + 1200; haruNews(s, 'beat', p.z || 0, [id, z.to[0], Math.round(p.x), Math.round(p.y)]);
}
function tempoTick(s, now) {
  (s.tools || []).forEach(function (z) { var p = s.pl[z.by]; if (!p || z.end <= now) return;
    if (z.key === 'tempo1') { var q = s.pl[z.to[0]]; if (!p.al || !q || !q.al || q.fly || p.fly || !sees(s, p, q)) z.end = now; return; }
    if (z.key !== 'tempo3') return; if (!p.al) { z.end = now; return; } // 쓰러뜨리면 공연이 끝난다
    foes(s, z.t).forEach(function (m) { var k = idOf(s, m), d = Math.hypot(m.x - z.x, m.y - z.y), age = now - z.start;
      if ((m.z || 0) - (m.gz || 0) > 5) z.air[k] = now; if (m.cz) z.low[k] = now;
      for (var i = 0; i < 3; i++) { var at = SHOW_IN + i * SHOW_GAP + d / SHOW_V; if (z.done[i + k] || d > z.r || age < at + SHOW_LATE) continue; z.done[i + k] = 1;
        if (m.bot ? Math.random() < .5 : now - ((i === 1 ? z.low : z.air)[k] || -1e9) < SHOW_LATE * 2) continue; // 첫째와 셋째는 뛰어넘고, 둘째는 앉아서 피한다
        if (age > at + 700 || !on(s, m, z, z.r) || !clear(s, z.x, z.y, m.x, m.y, (z.z || 0) + 30, (m.z || 0) + 30)) continue;
        haruNews(s, 'sweep', m.z || 0, [k, i, Math.round(m.x), Math.round(m.y)]); hurt(s, p, m, SHOW_DMG, 'tempo', 'body', now, 1); if (!m.al) return; } }); });
}
// ---- 볼토 ---- volto0 인형(to: [번호, 0 서 있음 / 1 조종 중, 체력, 남겨 두거나 조종할 수 있는 시간]), volto2 방울 실, volto3 커튼콜의 남은 인형
// 조종하는 동안에는 사람(p)이 곧 인형이다. 진짜 몸은 volto0에 맡긴다: 자리는 x, y, z, 체력과 방탄복과 장치는 body
var DOLL_HP = 60, DOLL_PAIN = 25, DOLL_MS = 20000, EYE_MS = 10000, LEFT_MS = 8000, BELL_R = 180, BELL_MS = 15000, BELL_SEEN = 2500, BELL_GAP = 4000, CALL_MS = 14000, DOLL_CD = 22000; // 화면(src/char-volto.js)과 같다
function eyed(s, p) { return may(p, 'volto') && (s.tools || []).filter(function (z) { return z.key === 'volto0' && z.to[1] === 1 && s.pl[z.by] === p; })[0] || null; } // 지금 눈이 들어가 있는 인형
function dollNews(s, how, id, from, to) { haruNews(s, 'doll', from.z || 0, [how, id, Math.round(from.x), Math.round(from.y), Math.round(to.x), Math.round(to.y), Math.round(to.z || 0), +(to.a || 0).toFixed(3)]); } // how: 1 눈을 옮김, 2 몸으로 돌아옴, 3 다음 인형으로, 4 몸을 맞아 깨어남, 5 서 있던 인형이 부서짐, 6 자리를 바꿈, 7 몸을 불러옴
function voltoOk(s, p, k, now) {
  if (p.fly || k !== 2 && courtOf(s, p, now)) return false; var z = toolOf(s, idOf(s, p), 'volto0', now);
  return k === 0 ? !z : k === 1 ? !!z : k === 3 ? !eyed(s, p) : true;
}
function eyeIn(s, id, p, z, ms, now) { // 눈을 인형으로 옮긴다
  z.body = { hp: p.hp, ar: p.ar || 0, dv: p.dv || 0 }; var was = { x: Math.round(p.x), y: Math.round(p.y), z: p.gz || 0, a: p.a }, to = [z.x, z.y, z.z || 0], a = z.a;
  z.x = was.x; z.y = was.y; z.z = was.z; z.a = was.a; z.to = [z.to[0], 1, z.to[2], ms]; z.start = now; z.end = now + ms + 5000; // 끝은 voltoTick이 정한다. 5초는 서버가 잠깐 멈춰도 몸을 잃지 않을 여유
  p.hp = z.to[2]; p.ar = p.dv = p.wkS = p.wkP = 0; ungrip(s, p, now); backTo(s, p, to); p.a = a; dollNews(s, 1, id, was, p);
}
function eyeOut(s, id, p, z, how, now) { // 진짜 몸으로 돌아온다. 커튼콜의 남은 인형도 함께 쓰러진다
  var b = z.body, was = { x: p.x, y: p.y, z: p.gz || 0 }; p.hp = b.hp; p.ar = b.ar; p.dv = b.dv; p.fly = null; p.wkS = p.wkP = 0; ungrip(s, p, now);
  s.tools = s.tools.filter(function (o) { return o !== z && (o.key !== 'volto3' || o.by !== id); });
  backTo(s, p, [z.x, z.y, z.z || 0]); p.a = z.a; if (p.c === 'volto') (p.kitCD || (p.kitCD = []))[0] = now + DOLL_CD; dollNews(s, how, id, was, p);
}
function eyeHome(s, p, now) { var z = eyed(s, p); if (z) eyeOut(s, z.by, p, z, 2, now); }
function dollOut(s, p, z, now) { // 조종하던 인형을 잃거나 내려놓았다: 커튼콜이면 남은 인형으로, 없으면 몸으로
  var id = z.by, o = toolOf(s, id, 'volto3', now); if (!o) return eyeOut(s, id, p, z, 2, now);
  var was = { x: p.x, y: p.y, z: p.gz || 0 }; s.tools = s.tools.filter(function (q) { return q !== o; }); z.to[0] = o.to[0]; p.hp = z.to[2] = o.to[2]; p.fly = null; ungrip(s, p, now); backTo(s, p, [o.x, o.y, o.z || 0]); p.a = o.a; dollNews(s, 3, id, was, p);
}
function dollHit(s, z, by, dmg, src, now) { // 가만히 있는 몸이나 서 있는 인형이 맞았다
  var p = s.pl[z.by]; if (!p || !p.al) return;
  if (z.key === 'volto0' && z.to[1] === 1) { eyeOut(s, z.by, p, z, 4, now); p.jammed = Math.max(p.jammed || 0, now + 500); hurt(s, by, p, dmg, src, 'body', now); p.woke = { at: now, n: z.to[0] }; return; } // 몸을 맞으면 눈이 바로 돌아오고 피해도 그대로 받는다
  if ((z.to[2] -= dmg) <= 0) { s.tools = s.tools.filter(function (o) { return o !== z; }); dollNews(s, 5, z.by, z, z); }
}
function voltoSwap(s, id, p, now) { // 자리 바꾸기: 서 있는 인형과는 자리를 바꾸고, 조종 중이면 진짜 몸이 인형 자리로 온다
  var z = toolOf(s, id, 'volto0', now), was = { x: Math.round(p.x), y: Math.round(p.y), z: p.gz || 0, a: p.a }; if (!z) return;
  if (z.to[1] === 1) { var b = z.body; z.to = [z.to[0], 0, p.hp, LEFT_MS]; z.body = null; z.start = now; z.end = now + LEFT_MS; p.hp = b.hp; p.ar = b.ar; p.dv = b.dv; s.tools = s.tools.filter(function (o) { return o.key !== 'volto3' || o.by !== id; }); return dollNews(s, 7, id, z, was); }
  var to = [z.x, z.y, z.z || 0], a = z.a; z.x = was.x; z.y = was.y; z.z = was.z; z.a = was.a; backTo(s, p, to); p.a = a; dollNews(s, 6, id, was, p);
}
function putDoll(s, id, p, key, a, range, ms, now) { // 바라보는 쪽 range 앞에 인형을 세운다
  var at = aimSpot(s, { x: p.x, y: p.y, z: p.z, a: a }, range, 16), z = { key: key, by: id, t: p.t, x: at[0], y: at[1], z: flAt(s, at[0], at[1], p.z), a: a, r: 16, start: now, end: now + ms, to: [++s.seq, 0, DOLL_HP, ms], next: null };
  (s.tools || (s.tools = [])).push(z); return z;
}
function voltoTick(s, now) {
  (s.tools || []).slice().forEach(function (z) { var p = s.pl[z.by]; if (!/^volto/.test(z.key) || !p || z.end <= now) return;
    if (!p.al) { z.end = now; return; }
    if (z.key === 'volto0' && z.to[1] === 1) { if (now >= z.start + z.to[3]) eyeOut(s, z.by, p, z, 2, now); else z.to[2] = p.hp; return; }
    if (z.key === 'volto2') foes(s, z.t).forEach(function (m) { var k = idOf(s, m); if (now < (z.hit[k] || 0) || m.fly || m.dive > now || !on(s, m, z, z.r)) return;
      z.hit[k] = now + BELL_GAP; kitMark(m, z.t, now + BELL_SEEN); haruNews(s, 'bell', m.z || 0, [z.by, Math.round(m.x), Math.round(m.y), k]); }); });
}
// ---- 오르도 ----
var KNEEL_R = 95, KNEEL_IN = 800, KNEEL_MS = 2000, FORGET_FAR = 400, FORGET_COS = .82, FORGET_IN = 400, FORGET_MS = 4000, DOME_R = 110, THRONE_R = 300, THRONE_HP = 150, THRONE_MS = 8000, WAKE_HP = 50; // 화면(index.html)의 그림도 이 크기를 따른다
function domeOf(s, q, by, now) { // 불가침: 밖에서 쏜 총알이 q까지 가는 길을 막아선 우리 편 막. 쏜 사람도 막 안에 있으면 막지 못한다
  return (s.tools || []).filter(function (z) { var o = s.pl[z.by]; return z.key === 'ordo1' && z.t === q.t && z.end > now && o && o.al && on(s, q, o, 1e9) && segDist(o.x, o.y, by.x, by.y, q.x, q.y) < z.r && !on(s, by, o, z.r); })[0];
}
function domeOff(s, id) { if (s.tools) s.tools = s.tools.filter(function (z) { return z.key !== 'ordo1' || z.by !== id; }); } // 총을 쏘면 스스로 꺼진다
function moveTo(o, to) { o.x = o.ox = to[0]; o.y = o.oy = to[1]; o.z = o.gz = to[2]; o.fx = to.map(Math.round); o.mb = o.tr = o.rp = o.via = null; } // 걸어온 것이 아니라 그 자리로 바로 옮긴다
function wake(s, by, q, now) { // 가짜 최후: 왕좌 가까이서 쓰러진 우리 편은 석상이었던 것이 되고, 진짜는 왕좌에서 일어난다
  var o = !q.fly && (s.ob || []).filter(function (o) { return o.k === 'throne' && o.team === q.t && o.end > now && on(s, q, o, THRONE_R); })[0]; if (!o) return false;
  var id = Object.keys(s.pl).filter(function (k) { return s.pl[k] === q; })[0];
  s.ev.push({ q: ++s.seq, t: 'wake', by: '', z: q.gz || 0, v: [Math.round(q.x), Math.round(q.y), +q.a.toFixed(2), id, o.x, o.y, Math.round(o.z || 0)] });
  s.ob = s.ob.filter(function (b) { return b !== o; }); moveTo(q, [o.x, o.y, o.z || 0]);
  q.hp = WAKE_HP; q.brn = q.root = q.tst = q.knl = 0; q.pt = 0;
  say(s, (by ? by.n : '?') + ' ▸ ' + q.n + ' (석상이었다)', now); return true;
}
// ---- 이음 ---- ieum0 잇는 문, ieum1 엿보는 창, ieum3 큰 문. to: [문, 문 또는 null, 열릴 때까지 ms, 열려 있는 ms]. 문의 모양과 셈은 src/maps.js의 GATE. ieum2 끝없는 낙하(to: 떨어지는 사람들)
var GATE_WAIT = 15000, GATE_WARN = 1000, GATE_BIG_WARN = 1500, GATE_MS = { ieum0: 12000, ieum1: 6000, ieum3: 10000 }, GATE_GRACE = 700, FALL_R = 60, FALL_WARN = 800, FALL_MS = 2000; // GRACE: 닫힌 뒤에도 늦게 온 발걸음을 이만큼은 받아 준다. src/char-ieum.js와 같다
function gateAt(s, p, key) { // 바라보는 벽에 놓을 자리 { at, to } 또는 null. 창은 같은 벽의 반대쪽(to)까지 비어 있어야 한다
  var g = GEO && GEO[s.map], w = walls(s); if (!g || !w) return null; var b = boxes(s, g), z = flAt(s, p.x, p.y, p.z), o = g.gateAim(g, w, b, key, p.x, p.y, z, p.a); if (!o.at || !gateFree(s, o.at)) return null;
  if (key === 'ieum1' && (!(o.to = g.gateBack(g, w, b, key, o, z)) || !gateFree(s, o.to))) return null; return o;
}
function gateBig(s, p, at) { // 큰 문 한 쌍: 내 앞의 벽과, 지도에서 고른 자리(봇은 거점 쪽)에서 가장 가까운 벽
  var g = GEO && GEO[s.map], w = walls(s); if (!g || !w) return null; if (p.bot) return gateBot(s, p, 'ieum3'); if (!Array.isArray(at) || !num(at[0]) || !num(at[1])) return null;
  var b = boxes(s, g), z = flAt(s, p.x, p.y, p.z), A = g.gateNear(g, w, b, 'ieum3', p.x + Math.cos(p.a) * 60, p.y + Math.sin(p.a) * 60, z, 400), B = A && g.gateNear(g, w, b, 'ieum3', at[0], at[1], num(at[2]) ? at[2] : 0, 600);
  return B && gateFree(s, A) && gateFree(s, B) && gateApart(A, B) ? [A, B] : null;
}
function gateBot(s, p, key) { // 봇: 바로 옆의 벽과, 거점으로 가는 길에서 45m 안의 벽
  var g = GEO && GEO[s.map], w = walls(s), t = g && g.sites[p.g % g.sites.length]; if (!t || !w) return null; key = key || 'ieum0'; var b = boxes(s, g), dx = t.x + 45 - p.x, dy = t.y + 45 - p.y, d = Math.hypot(dx, dy) || 1, k = Math.min(900, d * .7) / d;
  var A = g.gateNear(g, w, b, key, p.x, p.y, p.z || 0, 130), B = A && g.gateNear(g, w, b, key, p.x + dx * k, p.y + dy * k, 0, 300); return B && gateFree(s, A) && gateFree(s, B) && Math.hypot(A[0] - B[0], A[1] - B[1]) > 300 ? [A, B] : null;
}
function gateApart(A, B) { return A[2] !== B[2] || Math.hypot(A[0] - B[0], A[1] - B[1]) > 110; }
function gateFree(s, o) { // 다른 문과 겹치지 않고, 걸어서 닿는 땅인가 (문이 갇힌 방이나 맵 밖으로 이어지지 않게)
  if ((s.tools || []).some(function (z) { return z.to && GEO[s.map].GATE[z.key] && [z.to[0], z.to[1]].some(function (d) { return d && !gateApart(d, o); }); })) return false;
  var g = GEO[s.map], t = g.sites[0], f = field(s, Math.floor((t.x + t.w / 2) / CELL), Math.floor((t.y + t.h / 2) / CELL)), n = cellAt(f, [o[0] + Math.cos(o[2]) * 20, o[1] + Math.sin(o[2]) * 20, o[3]]);
  return [-1, 0, 1].some(function (a) { return [-1, 0, 1].some(function (b) { return f.d[n + a + b * f.W] < 1e9; }); });
}
function ieumOk(s, p, k, now, at) { return k === 0 ? !!(p.bot ? gateBot(s, p) : gateAt(s, p, 'ieum0')) : k === 1 ? !!gateAt(s, p, 'ieum1') : k === 3 ? !!gateBig(s, p, at) : true; }
function doorPut(s, p, z, to, now) { var warn = z.key === 'ieum3' ? GATE_BIG_WARN : GATE_WARN; z.x = to[0][0]; z.y = to[0][1]; z.z = to[0][3]; z.to = [to[0], to[1] || null, warn, GATE_MS[z.key]]; if (to[1]) { z.start = now; z.end = now + warn + GATE_MS[z.key]; } }
function gateJoin(s, id, p, now) { // 잇는 문의 두 번째 누름: 바라보는 벽에 짝이 되는 문을 놓는다
  var z = toolOf(s, id, 'ieum0', now), o = z && !z.to[1] && !(p.sil > now) && gateAt(s, p, 'ieum0'); if (!o || !gateApart(o.at, z.to[0])) return;
  doorPut(s, p, z, [z.to[0], o.at], now); haruNews(s, 'gate', o.at[3], [0, id, z.to[0][0], z.to[0][1], o.at[0], o.at[1]]);
}
function gates(s, now, late) { return (s.tools || []).filter(function (z) { return z.to && z.to[1] && GEO[s.map].GATE[z.key] && now >= z.start + z.to[2] && now < z.end + (late || 0); }); } // 지금 열려 있는 문
function gateView(s, p, q, now) { // 열린 문 너머로 q가 보이면, 문 너머 쪽에서 본 p의 자리와 방향
  var g = GEO && GEO[s.map], on = s.tools && s.tools.length ? gates(s, now, 300) : []; if (!on.length) return null; var ez = (p.z || 0) + 30, qz = (q.z || 0) + 30;
  for (var i = 0; i < on.length; i++) for (var k = 0; k < 2; k++) { var A = on[i].to[k], B = on[i].to[1 - k], a = Math.atan2(q.y - B[1], q.x - B[0]);
    for (var w = -1; w <= 1; w++) for (var h = 0; h < 2; h++) { var x = q.x - Math.sin(a) * 11 * w, y = q.y + Math.cos(a) * 11 * w, o = g.gateSee(on[i].key, A, B, [p.x, p.y, ez], [x, y, qz - h * 14]);
      if (o && clear(s, p.x, p.y, o.a[0], o.a[1], ez, o.a[2]) && clear(s, o.b[0], o.b[1], x, y, o.b[2], qz)) return { x: o.v[0], y: o.v[1], z: o.v[2] - 30, a: p.a + o.v[3], at: o.a }; } }
  return null;
}
function gateHop(s, p, x, y, now) { // 사람이 보낸 새 자리가 걸어서는 못 갈 거리이고 문으로는 가까우면, 문을 지난 것으로 보고 반대쪽 문 앞에 세운 뒤 나머지 걸음을 잰다
  if (!s.tools || !s.tools.length || p.mon & 1 || near(p, x, y, 40)) return; var d = Math.hypot(x - p.x, y - p.y), on = gates(s, now, GATE_GRACE), best = null;
  on.forEach(function (z) { if (GEO[s.map].GATE[z.key][3]) for (var k = 0; k < 2; k++) { var A = z.to[k], B = z.to[1 - k], e = Math.hypot(A[0] - p.x, A[1] - p.y), f = Math.hypot(B[0] - x, B[1] - y); if (e < 220 && f < 220 && e + f < d && (!best || e + f < best.d) && Math.abs((p.gz || 0) - A[3]) < 40) best = { d: e + f, e: e, A: A, B: B }; } });
  if (best) { gatePass(s, p, best.A, best.B); p.mb = Math.max(0, (p.mb == null ? 330 : p.mb) - best.e); }
}
function gatePass(s, p, A, B) { // 문 B 앞으로 나온다
  p.x = p.ox = B[0] + Math.round(Math.cos(B[2])) * 4; p.y = p.oy = B[1] + Math.round(Math.sin(B[2])) * 4; p.z = p.gz = B[3]; p.gzT = 0; p.rp = p.via = null;
  for (var k in s.pl) if (s.pl[k] === p) haruNews(s, 'gate', B[3], [1, k, A[0], A[1], B[0], B[1]]);
}
function ieumTick(s, now) {
  (s.tools || []).forEach(function (z) { var p = s.pl[z.by];
    if (z.key === 'ieum0' && !z.to[1] && !(p && p.al)) z.end = now;
    if ((z.key === 'ieum0' || z.key === 'ieum3') && p && p.bot && z.to[1] && !z.went && now >= z.start + z.to[2]) { z.went = 1; if (p.al && !p.rp && !(p.root > now) && near(p, z.to[0][0], z.to[0][1], 150)) { gatePass(s, p, z.to[0], z.to[1]); p.a = z.to[1][2]; } }
    if (z.key !== 'ieum2') return; if (!z.fell && now >= z.start + FALL_WARN) { z.fell = 1; for (var k in s.pl) { var m = s.pl[k]; if (m.al && m.t != null && !m.fly && !(m.mon & 1) && !m.rp && !(m.dive > now) && on(s, m, z, FALL_R)) { z.to.push(k); m.root = Math.max(m.root || 0, z.start + FALL_WARN + FALL_MS); m.pt = 0; } } }
    if (z.fell) z.to = z.to.filter(function (k) { var m = s.pl[k]; return m && m.al && m.root > now && near(m, z.x, z.y, FALL_R + 20); }); });
}
// ---- 그림 속 새 요원 1차: 피오니, 툰드라, 루멘, 민트, 베가 ---- 화면(src/char-new1.js)과 같은 값을 쓴다
var RIDE = { peony0: 1, tundra0: 1, peony1: 1, peony2: 0, tundra1: 0, lumen1: 0, mint0: 0, mint2: 0, mint3: 0, vega1: 1, rivet1: 1, rivet3: 1, morrow0: 0, morrow1: 1, echo0: 0, palette1: 1, palette2: 0, rift1: 0, rift2: 0, solene3: 0, nix0: 1, nix1: 0, vanta1: 0, vanta2: 0, ciel1: 0, anchor1: 0, anchor2: 0, haven0: 1, haven1: 0, haven2: 1, haven4: 1, hanul1: 0 }; // 1은 걸린 사람(to[0])을, 0은 쓴 사람을 따라다닌다
var CRANE_MS = 15000, CRANE_AT = 35, CRANE_HP = 30, NOTE_MS = 6000, NOTE_R = 60, NOTE_DMG = 45, NOTE_REST = 1000, THIN_MS = 3000, THIN_COS = .6, FLOCK_MS = 10000, FLOCK_W = 240, FLOCK_HOLE = 16, FLOCK_MAX = 60; // 병풍: 한쪽 길이의 두 배(폭), 구멍 하나의 크기, 구멍의 수
var ICEP_MS = 8000, ICEP_N = 4, ICEP_R = 300, ICEP_FLY = 600, CHILL_ARM = 6000, CHILL_MS = 3000, CHILL = 1.6, BALL_FAR = 600, BALL_V = .26, AGE_R = 280, AGE_WARN = 1000, AGE_MS = 6000, AGE_STILL = 1000, AGE_ROOT = 1500, AGE_REST = 2500;
var PRISM_MS = 10000, PRISM_FAR = 400, PRISM_K = .44, PRISM_N = 6, PRISM_MAX = 90, BEND_MS = 3000, VEIL_MS = 5000, SPLIT_R = 100, RAY_WARN = 1200, RAY_W = 20, RAY_DMG = 85, RAY_LEG = 800;
var CLIMB_MS = 5000, BOX_MS = 20000, BOX_HP = 30, TRICK_MS = 4000, LAP_MS = 8000, LAP_STEP = 50, LAP_DMG = 60;
var ARC_FAR = 500, ARC_WAIT = 1000, ARC_V = .6, ARC_DMG = 30, STAR_MS = 6000, STAR_DMG = 40, TRI_R = 110, TRI_WARN = 800, TRI_MS = 6000, HUNT_WAIT = 1000, HUNT_MS = 7000, HUNT_V = .15, HUNT_DMG = 45;
// ---- 그림 속 새 요원 2차: 리벳, 모로, 에코, 팔레트 ---- 화면은 src/char-new2.js
var FIST_WAIT = 250, FIST_FAR = 90, FIST_FLY = 100, FIST_WALL = 40, ROPE_MS = 700, PATCH_MS = 20000, PATCH_N = 3, PATCH_HP = 25, WRAP_MS = 3000;
var BROLLY_MS = 5000, BROLLY_R = 80, JOT_MS = 4000, JOT_MAX = 60, LATE_MS = 5000, TRUCE_R = 160, TRUCE_WARN = 1000, TRUCE_MS = 4000;
var AGAIN_MS = 5000, AGAIN_WAIT = 800, AGAIN_K = .4, REDO_MS = 10000, HEADS_R = 500, ENCORE_BACK = 5000, ENCORE_WAIT = 800, ENCORE_MAX = 30;
var PUD_R = 45, PUD_MS = 10000, PUD_BUFF = 5000, PINK = 15, QUICK = .6, DAB_MS = 4000, SPLAT_MS = 5000, SPLAT_R = 30, SPLAT_DMG = 10, SPLAT_REST = 200, WANE_MS = 8000;
function new2Ok(s, p, k, now) { // 쓸 데가 없으면 횟수를 안 쓴다
  var key = p.c + k, m;
  if (key === 'rivet1') return mateMark(s, p) !== idOf(s, p);
  if (key === 'morrow2' || key === 'palette1') return !!swapMark(s, p, now);
  if (key === 'rivet3') { m = s.pl[mateMark(s, p)]; return m !== p && !(m.knl > now) && !wrapped(s, m, now); }
  if (key === 'echo1') { m = s.pl[mateMark(s, p)]; return m !== p && !!m.lastK && now - m.lastK[1] < REDO_MS && !(m.c === 'echo' && m.lastK[0] === 1) && !!m.sk && m.sk[m.lastK[0]] < 3; }
  if (key === 'echo3') return encoreOf(s, p.t, now).length > 0;
  return true;
}
function new2Go(s, id, p, k, now) { var ok = new2Ok(s, p, k, now); if (!ok && !p.bot) haruNews(s, 'nope', 0, [id, k]); return ok; } // 못 썼으면 화면이 미리 돌린 대기 시간을 되돌리게 알린다
function encoreOf(s, t, now) { // 지난 5초 동안 우리 팀에게 맞은, 살아 있는 적과 다시 울릴 피해 [누구, 피해, ...]
  var sum = {}; (s.enc || []).forEach(function (o) { if (o[2] === t && now - o[0] <= ENCORE_BACK && s.pl[o[1]] && s.pl[o[1]].al) sum[o[1]] = (sum[o[1]] || 0) + o[3]; });
  return Object.keys(sum).reduce(function (a, k) { return a.concat(k, Math.min(ENCORE_MAX, Math.round(sum[k] / 2))); }, []);
}
function brolly(s, by, q, src, now) { // 우산 아래의 우리 편은 스킬에 안 다친다. 총, 칼, 괴물은 못 막는다
  if (!by || by.mon || WEAPONS[src] || src === 'knife' || src === 'orbs') return false;
  var z = (s.tools || []).filter(function (o) { return o.key === 'morrow0' && o.t === q.t && o.end > now && on(s, q, o, o.r); })[0]; if (!z) return false;
  if (!(now - z.last < 150)) { z.last = now; haruNews(s, 'brolly', q.z || 0, [idOf(s, q), Math.round(q.x), Math.round(q.y)]); } return true;
}
function echoLine(s, id, x1, y1, z1, x2, y2, z2, now) { if (toolOf(s, id, 'echo0', now)) (s.ec || (s.ec = [])).push([now + AGAIN_WAIT, id, x1, y1, z1, x2, y2, z2, s.pl[id].w]); } // 메아리 탄: 0.8초 뒤 같은 길로 한 번 더
function onLine(s, o, x1, y1, z1, x2, y2, z2, r) { // 총알 길이 o의 몸을 지나는가. 지나면 그 자리(0에서 1), 아니면 -1
  var dx = x2 - x1, dy = y2 - y1, t = clamp(((o.x - x1) * dx + (o.y - y1) * dy) / (dx * dx + dy * dy || 1), 0, 1), h = z1 + (z2 - z1) * t - (o.z || 0); return Math.hypot(x1 + dx * t - o.x, y1 + dy * t - o.y) < r && h > -4 && h < 50 ? t : -1;
}
function splatShot(s, id, p, x1, y1, z1, x2, y2, z2, now) { // 튀는 물감: 벽이나 바닥에 맞은 내 총알이 튄다. 사람을 맞힌 총알은 안 튄다
  if (!toolOf(s, id, 'palette2', now)) return; var all = living(s, p).filter(function (o) { return !o.fly; }); if (all.some(function (o) { return onLine(s, o, x1, y1, z1, x2, y2, z2, 14) >= 0; })) return;
  var L = Math.hypot(x2 - x1, y2 - y1) || 1, c = (x2 - x1) / L * 10, n = (y2 - y1) / L * 10, f = flAt(s, x2, y2, z2); if (z2 > f + 8 && clear(s, x2 - c, y2 - n, x2 + c, y2 + n, z2, z2)) return; // 허공에서 끝난 총알
  if (!(now - p.spl < 90)) { p.spl = now; haruNews(s, 'splat', f, [Math.round(x2), Math.round(y2), Math.round(z2), p.t]); }
  all.forEach(function (o) { if (!(o.spat > now) && near(o, x2, y2, SPLAT_R) && z2 > (o.z || 0) - 12 && z2 < (o.z || 0) + 62 && clear(s, x2 - c, y2 - n, o.x, o.y, Math.max(z2, f + 10), (o.z || 0) + 26)) { o.spat = now + SPLAT_REST; hurt(s, p, o, SPLAT_DMG, 'palette', 'body', now, 1); } });
}
function new2Tick(s, z, p, who, age, now) {
  var k = z.to && z.to[0], m, x, y;
  switch (z.key) {
    case 'rivet0': if (z.shot || age < FIST_WAIT) break; z.shot = 1; if (!p.al) break; m = living(s, p).filter(function (o) { return !o.fly && !(o.mon & 1) && on(s, o, p, FIST_FAR) && facing(p, o) > .6 && sees(s, p, o); }).sort(function (a, b) { return Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y); })[0];
      if (!m) { haruNews(s, 'punch', p.z || 0, ['', Math.round(p.x + Math.cos(p.a) * 40), Math.round(p.y + Math.sin(p.a) * 40), 0, 0, 0]); break; }
      x = m.x; y = m.y; for (var fd = 0; fd < FIST_FLY && clear(s, x, y, x + Math.cos(p.a) * (fd + 25), y + Math.sin(p.a) * (fd + 25), (m.z || 0) + 30, (m.z || 0) + 30); fd += 10); shove(s, m, p.a, fd); var wall = Math.hypot(m.x - x, m.y - y) < FIST_FLY - 15; haruNews(s, 'punch', m.z || 0, [idOf(s, m), Math.round(x), Math.round(y), m.x, m.y, wall ? 1 : 0]); if (wall) hurt(s, p, m, FIST_WALL, 'rivet', 'body', now, 1); break;
    case 'rivet1': if (age < ROPE_MS) break; z.end = now; x = who.x; y = who.y; var yes = p.al && !who.cz && !(who.root > now) && sees(s, p, who); if (yes) shove(s, who, Math.atan2(p.y - y, p.x - x), Math.max(0, Math.hypot(p.x - x, p.y - y) - 34)); haruNews(s, 'rope', who.z || 0, [yes ? 1 : 0, z.by, k, Math.round(x), Math.round(y)]); break;
    case 'rivet2': living(s).forEach(function (o) { if (z.to[0] <= 0 || o.t !== z.t || o.fly || o.hp >= 100 || o.mon & 1 || !on(s, o, z, z.r)) return; var id = idOf(s, o); if (z.hit[id]) return; z.hit[id] = 1; o.hp = Math.min(100, o.hp + PATCH_HP); z.to = [z.to[0] - 1]; haruNews(s, 'patch', o.z || 0, [id, Math.round(o.x), Math.round(o.y)]); }); if (z.to[0] <= 0) z.end = now + 30; break;
    case 'rivet3': pinned(who, now); who.hp = Math.max(who.hp, Math.min(100, Math.round(z.to[1] + (100 - z.to[1]) * age / (WRAP_MS - 200)))); kitMark(who, 1 - z.t, now + 250); break; // 손 안: 다치지 않고 낫지만 아무것도 못 하고, 상대에게 자리가 보인다
    case 'morrow3': if (age < TRUCE_WARN) break; living(s).forEach(function (o) { if (o.fly || !on(s, o, z, z.r)) return; if (o.t !== z.t) muffle(o, now); else if (o.pt || o.wkS) truceBreak(s, o, now); }); break;
    case 'morrow1': if (age < JOT_MS) break; z.end = now; m = clamp(z.to[1] - who.hp, 0, JOT_MAX); who.hp += m; haruNews(s, 'jot', who.z || 0, [k, m, Math.round(who.x), Math.round(who.y)]); break;
    case 'echo3': if (age < ENCORE_WAIT) break; z.end = now; for (var i = 0; i < z.to.length; i += 2) { m = s.pl[z.to[i]]; if (!m || !m.al || m.fly) continue; haruNews(s, 'encore', m.z || 0, [z.to[i], z.to[i + 1], Math.round(m.x), Math.round(m.y)]); hurt(s, p, m, z.to[i + 1], 'echo', 'body', now, 1); } break;
    case 'palette0': if (age < PUD_MS) living(s).forEach(function (o) { if (o.t === z.t && !o.fly && (o.z || 0) - (o.gz || 0) < 6 && on(s, o, z, z.r)) o[PUD[k]] = now + PUD_BUFF; }); z.to = [k].concat(Object.keys(s.pl).filter(function (i) { return s.pl[i].al && s.pl[i].t === z.t && s.pl[i][PUD[k]] > now; })); break; // 지금 그 색이 묻은 사람들
  }
}
function muffle(o, now) { o.jammed = Math.max(o.jammed || 0, now + 250); o.sil = Math.max(o.sil || 0, now + 250); o.wkS = o.wkP = o.pt = 0; } // 총, 스킬, 장치를 못 쓴다. 판정마다 다시 걸어서 벗어나면 바로 풀린다
function pinned(o, now) { muffle(o, now); o.root = Math.max(o.root || 0, now + 250); }
function wrapped(s, q, now) { return !!q && (s.tools || []).some(function (z) { return z.key === 'rivet3' && z.end > now && s.pl[z.to[0]] === q; }); } // 리벳의 감싸는 손 안인가
// 모로의 휴전: 안의 적은 못 싸우고, 우리 편은 싸울 수 있지만 먼저 쏘거나 스킬이나 장치를 쓰면 그 사람(z.to)만 보호가 풀린다
function truces(s, q, now) { return q ? (s.tools || []).filter(function (z) { return z.key === 'morrow3' && z.end > now && now - z.start >= TRUCE_WARN && on(s, q, z, z.r); }) : []; } // 지금 들어가 있는 휴전
function truceHeld(s, q, now) { return truces(s, q, now).some(function (z) { return z.t !== q.t; }); } // 적의 휴전 안이라 못 싸우는가
function truceBreak(s, p, now) { var k = idOf(s, p); truces(s, p, now).forEach(function (z) { if (z.t === p.t && z.to.indexOf(k) < 0) z.to = z.to.concat(k); }); }
function truceCut(s, by, q, shot, now) { // 안의 사람은 다치지 않고, 적이 밖에서 쏜 총알은 경계에서 멈춘다. 붕괴처럼 준 사람이 없는 피해는 못 막는다
  if (!by || !(s.tools || []).some(function (z) { return z.key === 'morrow3'; })) return false;
  var k = idOf(s, q), into = truces(s, q, now); if (into.some(function (z) { return z.to.indexOf(k) < 0; })) return true;
  return truceHeld(s, by, now) && (shot || by.jammed > now) || shot && s.tools.some(function (z) { return z.key === 'morrow3' && z.t !== by.t && into.indexOf(z) < 0 && z.end > now && now - z.start >= TRUCE_WARN && Math.abs(((by.z || 0) + (q.z || 0)) / 2 - (z.z || 0)) < 80 && segDist(z.x, z.y, by.x, by.y, q.x, q.y) < z.r; });
}
var PUD = ['pink', 'hush', 'quick'];
// ---- 그림 속 새 요원 3차: 리프트, 솔렌, 닉스, 반타 ---- 화면은 src/char-new3.js
var HAND_MS = 4000, HAND_K = .4, SCAT_MS = 4000, FLOAT_MS = 3000, ALLSCAT_MS = 3000, ALLSCAT_R = 200;
var SUNF_R = 300, SUNF_MS = 10000, FOCUS_MS = 6000, FOCUS_NEED = 3000, FOCUS_FAR = 900, FOCUS_W = 26, FOCUS_BIG = 150, HEAT_R = 140, HEAT_MS = 6000, HEAT_NEED = 700, HEAT_GAP = 350, HEAT_JAM = 1500, PILLAR_R = 60, PILLAR_WARN = 1000, PILLAR_MS = 4000, PILLAR_V = .08, PILLAR_DMG = 6, PILLAR_GAP = 400;
var JELLY_MS = 2500, HANG_MS = 6000, SHOCK_R = 120, SHOCK_MS = 4000, SHOCK_K = .25, SHOCK_LINK = 160, SWARM_N = 12, SWARM_MS = 7000, SWARM_FAR = 400, SWARM_DMG = 12;
var GLASS_W = 80, GLASS_MS = 5000, INK_HP = 3, TRACE_MS = 6000, THIEF_R = 160, THIEF_MS = 6000, THIEF_AR = 15, THIEF_GUN = 2, THIEF_MAX = 20, DARK_R = 300, DARK_MS = 6000, DARK_SEE = 80;
function new3Go(s, id, p, k, now) { // 쓸 데가 없으면 횟수를 안 쓴다
  var key = p.c + k, ok = key === 'nix0' ? !!swapMark(s, p, now) : key === 'nix1' ? [0, 1, 2, 3, 4, 5, 6, 7].some(function (i) { return inWall(s, p.x + Math.cos(i * Math.PI / 4) * 34, p.y + Math.sin(i * Math.PI / 4) * 34, 4, p.gz || 0); }) : true;
  if (!ok && !p.bot) haruNews(s, 'nope', 0, [id, k]); return ok;
}
function scattered(s, q, now) { var id; return (s.tools || []).some(function (z) { return z.end > now && (z.key === 'rift1' ? s.pl[z.by] === q : z.key === 'rift3' && z.to.indexOf(id = id || idOf(s, q)) >= 0) && (now - z.said < 150 || (z.said = now, haruNews(s, 'scat', q.z || 0, [idOf(s, q), Math.round(q.x), Math.round(q.y)]), true)); }); } // 몸 조각 사이로 총알이 지나간다
function regroup(s, id) { (s.tools || []).forEach(function (z) { if (z.key === 'rift3' && z.to.indexOf(id) >= 0) z.to = z.to.filter(function (k) { return k !== id; }); }); } // 모두 흩어지기: 쏘거나 장치를 만진 사람만 끝난다
function gunHeat(s, id, p, now) { // 달아오른 총: 볕 안의 적이 0.35초 안에 이어 쏘기를 0.7초 하면 총이 1.5초 잠긴다
  (s.tools || []).forEach(function (z) { if (z.key !== 'solene2' || z.t === p.t || z.end <= now || !on(s, p, z, z.r)) return; var h = z.hot[id]; if (!h || now - h[1] > HEAT_GAP) h = z.hot[id] = [now, now]; h[1] = now;
    if (now - h[0] >= HEAT_NEED) { delete z.hot[id]; p.jammed = Math.max(p.jammed || 0, now + HEAT_JAM); haruNews(s, 'heat', p.z || 0, [id, Math.round(p.x), Math.round(p.y)]); } });
}
function shotEnds(s, id, p, now) { // 총을 쏘면 끝나는 것들, 총구 불빛을 훔치는 것
  regroup(s, id); truceBreak(s, p, now); gunHeat(s, id, p, now);
  if (may(p, 'rift')) { mine1(s, id, 'rift1'); if (toolOf(s, id, 'rift2', now)) { mine1(s, id, 'rift2'); p.gone = p.hung = now; } } // 떠 있는 머리에서는 못 쏜다
  if (may(p, 'solene')) mine1(s, id, 'solene3'); if (!toolOf(s, id, 'vanta1', now)) thiefEat(s, p, p, THIEF_GUN, now);
}
function handShot(s, id, p, x, y, h, now) { // 따로 쏘는 손: 내 총알이 닿은 자리를 손도 쏜다
  if (p.gone === now) p.hung = now; // hang()이 지운 표시를 다시
  var z = may(p, 'rift') && toolOf(s, id, 'rift0', now); if (!z || p.hung === now) return; var hz = (z.z || 0) + 34, dx = x - z.x, dy = y - z.y, L = Math.hypot(dx, dy) || 1, k = (L + 60) / L, X = z.x + dx * k, Y = z.y + dy * k, H = hz + (h - hz) * k, best = null, bt = 2;
  foes(s, p.t).forEach(function (q) { var t = q.fly || q.inv > now || q.dive > now ? -1 : onLine(s, q, z.x, z.y, hz, X, Y, H, 15); if (t >= 0 && t < bt && clear(s, z.x, z.y, q.x, q.y, hz, (q.z || 0) + 28)) { bt = t; best = q; } });
  if (!(now - z.said < 40) || best) { z.said = now; haruNews(s, 'hand', z.z || 0, [z.x, z.y, Math.round(hz), Math.round(best ? best.x : x), Math.round(best ? best.y : y), Math.round(best ? (best.z || 0) + 26 : h), best ? idOf(s, best) : '', id]); }
  if (best) hurt(s, p, best, Math.max(1, Math.round(WEAPONS[p.w].dmg * HAND_K)), p.w, 'body', now, 1);
}
function podShot(s, id, p, x1, y1, z1, x2, y2, z2, now) { // 총알에 깨지는 것: 적의 해바라기, 누구의 해파리든, 검은 유리
  var at = function (x, y, z, r) { return onLine(s, { x: x, y: y, z: z }, x1, y1, z1, x2, y2, z2, r) >= 0; };
  (s.tools || []).forEach(function (z) { if (z.end <= now) return; var i, o;
    if (z.key === 'solene0' && z.t !== p.t && at(z.x, z.y, z.z || 0, 11)) { z.end = now; haruNews(s, 'wilt', z.z || 0, [z.x, z.y]); }
    else if (z.key === 'nix3') { for (i = 0; i < SWARM_N; i++) if (z.to[0] >> i & 1) { o = jellyAt(z, i, now); if (at(o[0], o[1], (z.z || 0) + 6, 13)) { z.to = z.to.slice(); z.to[0] &= ~(1 << i); haruNews(s, 'jpop', z.z || 0, [Math.round(o[0]), Math.round(o[1]), 0]); } } }
    else if (pod4(s, id, p, z, at, now)) {}
    else if (z.key === 'vanta0' && !(now - z.last < 30) && (o = craneAt(z, x1, y1, z1, x2, y2, z2))) { z.last = now; z.to = [z.to[0] - 1]; haruNews(s, 'glass', z.z || 0, [z.to[0], Math.round(z.x - Math.sin(z.a) * o[0]), Math.round(z.y + Math.cos(z.a) * o[0]), o[1]]); if (z.to[0] <= 0) z.end = now + 30; } });
}
function jellyTurn(i) { return (i / (SWARM_N - 1) - .5) * 1.7; } // 앞으로 부채꼴
function jellyAt(z, i, now) { var d = Math.min(z.to[i + 1], (now - z.start) * (i % 2 ? .06 : .04)), a = z.a + jellyTurn(i); return [z.x + Math.cos(a) * d, z.y + Math.sin(a) * d]; }
function shockShare(s, by, q, dmg, src, now) { // 감전: 이어진 적은 총에 맞은 피해의 40%를 나눠 받는다. 8m 넘게 떨어지면 안 이어진다
  var k = idOf(s, q); (s.tools || []).forEach(function (z) { if (z.key !== 'nix2' || z.t !== by.t || z.end <= now || z.to.indexOf(k) < 0) return;
    z.to.forEach(function (i) { var o = s.pl[i]; if (!o || o === q || !o.al || o.fly || !on(s, o, q, SHOCK_LINK)) return; haruNews(s, 'zap', q.z || 0, [k, i, Math.round(q.x), Math.round(q.y), Math.round(o.x), Math.round(o.y)]); hurt(s, by, o, Math.max(1, Math.round(dmg * SHOCK_K)), src, 'body', now, 1); }); });
}
function vantaHid(s, a, b, now) { // 검은 유리는 반타 편에게만 비친다. 완전한 어둠에서 적은 4m까지만 본다
  return (s.tools || []).some(function (z) { if (z.end <= now) return false; if (z.key === 'vanta0') return z.t !== a.t && !!craneAt(z, a.x, a.y, (a.z || 0) + 30, b.x, b.y, (b.z || 0) + 30);
    return z.key === 'vanta3' && z.t !== a.t && !near(a, b.x, b.y, DARK_SEE) && (on(s, a, z, z.r) || on(s, b, z, z.r)); });
}
function thiefEat(s, o, by, n, now) { // 빛 도둑: 8m 안에서 난 적의 총구 불빛과 누구의 것이든 섬광을 방탄복으로 바꾼다
  (s.tools || []).forEach(function (z) { var p = s.pl[z.by]; if (z.key !== 'vanta2' || z.end <= now || !p || by && by.t === z.t || !on(s, p, o, z.r)) return; n = Math.min(n, THIEF_MAX - z.to[0], 50 - (p.ar || 0)); if (n <= 0) return; p.ar = (p.ar || 0) + n; z.to = [z.to[0] + n]; haruNews(s, 'steal', p.z || 0, [z.by, n, Math.round(o.x), Math.round(o.y)]); });
}
function new3Tick(s, z, p, who, age, now) {
  var k, m, dt;
  switch (z.key) {
    case 'solene0': m = foes(s, z.t).filter(function (o) { return !o.fly && !(o.dive > now) && near(o, z.x, z.y, z.r); }).sort(function (a, b) { return Math.hypot(a.x - z.x, a.y - z.y) - Math.hypot(b.x - z.x, b.y - z.y); })[0]; z.to = [m ? +Math.atan2(m.y - z.y, m.x - z.x).toFixed(1) : -9]; break; // 어느 쪽인지만 안다. -9는 없음
    case 'solene3': dt = Math.min(200, now - (z.last || now)); z.last = now; m = s.pl[swapMark(s, p, now, FOCUS_FAR)]; if (m && Math.abs((m.y - p.y) * Math.cos(p.a) - (m.x - p.x) * Math.sin(p.a)) >= FOCUS_W) m = null; k = m ? idOf(s, m) : '';
      if (m && (k === z.to[1] || !z.sum)) { z.sum = (z.sum || 0) + dt; z.seen = now; z.to = [0, k]; } else if (now - (z.seen || 0) > 200) z.sum = 0; z.to = [Math.min(100, Math.round((z.sum || 0) / FOCUS_NEED * 100)), z.sum ? z.to[1] : '']; // 시선이 벗어나면 처음부터. 신호가 흔들린 0.2초는 봐준다
      if (z.sum >= FOCUS_NEED && m) { z.end = now; haruNews(s, 'focus', m.z || 0, [k, Math.round(m.x), Math.round(m.y), z.by]); hurt(s, p, m, m.mon & 1 || m.mon === 3 ? FOCUS_BIG : 999, 'solene', 'body', now, 1); /* 거인과 거신은 한 번에 안 쓰러진다 */ } break;
    case 'solene2': z.to = []; for (k in z.hot) { m = z.hot[k]; if (now - m[1] > HEAT_GAP) delete z.hot[k]; else z.to.push(k, Math.round((m[1] - m[0]) / HEAT_NEED * 100)); } break; // 누구 총이 얼마나 뜨거운지
    case 'solene1': dt = Math.min(200, now - (z.last || now)); z.last = now; if (!p.al) { z.end = now; break; } if (age < PILLAR_WARN) break;
      var tx = p.x + Math.cos(p.a) * z.d - z.x, ty = p.y + Math.sin(p.a) * z.d - z.y, L = Math.hypot(tx, ty) || 1, st = Math.min(L, dt * PILLAR_V), nx = z.x + tx / L * st, ny = z.y + ty / L * st; if (!inWall(s, nx, ny, 8, z.z) && clear(s, z.x, z.y, nx, ny, (z.z || 0) + 30, (z.z || 0) + 30)) { z.x = nx; z.y = ny; z.z = flAt(s, nx, ny, z.z); }
      if (now >= (z.due || 0)) { z.due = now + PILLAR_GAP; living(s).forEach(function (o) { if (!o.fly && on(s, o, z, z.r)) hurt(s, p, o, PILLAR_DMG, 'solene', 'body', now, 1); }); } break;
    case 'nix3': if (age < 500) break; foes(s, z.t).forEach(function (o) { if (o.fly || o.dive > now || Math.abs((o.z || 0) - (z.z || 0)) > 44) return; for (var i = 0; i < SWARM_N; i++) { if (!(z.to[0] >> i & 1)) continue; var a = jellyAt(z, i, now); if (!near(o, a[0], a[1], 22)) continue; z.to = z.to.slice(); z.to[0] &= ~(1 << i); haruNews(s, 'jpop', z.z || 0, [Math.round(a[0]), Math.round(a[1]), 1]); hurt(s, p, o, SWARM_DMG, 'nix', 'body', now, 1); } }); if (!z.to[0]) z.end = now; break;
  }
}
function ecTick(s, now) { // 때가 된 메아리 총알
  if (!s.ec || !s.ec.length) return; var due = s.ec.filter(function (o) { return o[0] <= now; }); s.ec = s.ec.filter(function (o) { return o[0] > now; });
  due.forEach(function (o) { var p = s.pl[o[1]], best = null, bt = 2, a = o.slice(2, 8); if (!p || !WEAPONS[o[8]]) return; foes(s, p.t).forEach(function (q) { var t = q.fly || q.inv > now || q.dive > now ? -1 : onLine.apply(null, [s, q].concat(a, 15)); if (t >= 0 && t < bt) { bt = t; best = q; } });
    if (best) { a[3] = best.x; a[4] = best.y; } haruNews(s, 'again', 0, a.map(Math.round).concat(best ? idOf(s, best) : '', o[1])); if (best) hurt(s, p, best, Math.max(1, Math.round(WEAPONS[o[8]].dmg * AGAIN_K)), o[8], 'body', now, 1); });
}
function starFly(s, x, y, a, far, z) { // 별이 곧게 날다 벽 앞에서 멈출 자리
  var c = Math.cos(a), n = Math.sin(a), d = 0; while (d < far) { var e = Math.min(far, d + 10); if (inWall(s, x + c * e, y + n * e, 5, z) || !clear(s, x + c * d, y + n * d, x + c * e, y + n * e, (z || 0) + 26, (z || 0) + 26)) break; d = e; }
  return [Math.round(x + c * d), Math.round(y + n * d)];
}
function vegaStar(s, z, p, age, now) { // 부메랑 별: 곧게 갔다가 1초 떠 있고, 그때 주인이 선 자리로 돌아온다. 갈 때 한 번, 올 때 한 번 다친다
  var out = Math.hypot(z.to[2] - z.to[0], z.to[3] - z.to[1]) / ARC_V, back = z.to.length > 4, t = back ? age - out - ARC_WAIT : age, was = z.at || [z.to[0], z.to[1]], leg = z.to.slice(back ? 2 : 0), spot = alongPath(leg, t * ARC_V), here = spot || leg.slice(-2);
  if (was[0] !== here[0] || was[1] !== here[1]) living(s, p).forEach(function (o) { if (o.fly || z.hit.indexOf(o) >= 0 || !on(s, o, { x: o.x, y: o.y, z: z.z }, 1) || segDist(o.x, o.y, was[0], was[1], here[0], here[1]) >= 20) return; z.hit.push(o); z.cut = 1; hurt(s, p, o, ARC_DMG, 'vega', 'body', now, 1); });
  z.at = here; if (spot) return;
  if (back) { var got = p.al && near(p, here[0], here[1], 40), again = got && !z.cut && p.c === 'vega' && !!p.sk && p.sk[0] < 3; if (again) p.sk[0]++; z.end = now; haruNews(s, 'star', z.z || 0, [here[0], here[1], got ? 2 : 0, z.by, again ? 1 : 0]); }
  else if (age >= out + ARC_WAIT) { if (!p.al) { z.end = now; haruNews(s, 'star', z.z || 0, [here[0], here[1], 0]); return; } z.to = z.to.concat(starFly(s, here[0], here[1], Math.atan2(p.y - here[1], p.x - here[0]), Math.hypot(p.x - here[0], p.y - here[1]), z.z)); z.hit = []; }
}
function alongPath(t, d) { for (var i = 0; i + 3 < t.length; i += 2) { var l = Math.hypot(t[i + 2] - t[i], t[i + 3] - t[i + 1]); if (d <= l) return [t[i] + (t[i + 2] - t[i]) * d / (l || 1), t[i + 1] + (t[i + 3] - t[i + 1]) * d / (l || 1)]; d -= l; } return null; } // 길을 따라 d만큼 간 자리. 끝을 넘으면 없음
// ---- 그림 속 새 요원 4차: 시엘, 앵커, 헤이븐, 한울 남매 ---- 화면은 src/char-new4.js. 한울 남매의 칸: 오라비 한은 0과 2, 누이 울은 4와 5, 교체는 1
var BIRD_FAR = 500, BIRD_WAIT = 400, BIRD_V = .7, BIRD_JAM = 900, AIR_H = 60, AIR_MS = 1300, BACK_R = 500, BACK_MS = 10000, FEATHER_MS = 8000;
var BOARD_W = 55, BOARD_HP = 160, PLANK_MS = 8000, BOARD_FALL = 450, BOARD_L = 78, BOARD_DMG = 40, BACKS_MS = 8000, BACKS_R = 50, THUMB_MS = 6000, THUMB_HP = 40, PUSH_W = 80, PUSH_MS = 8000, PUSH_V = .04, PUSH_HP = 500, PUSH_OWN = .2;
var LAMP_MS = 8000, LAMP_GAP = 750, LAMP_HP = 5, LAMP_R = 45, CHECK_MS = 8000, STANCH_MS = 4000, STANCH_MAX = 50, CODE_R = 300, CODE_MS = 8000, DOWN_MS = 5000, DOWN_R = 45, DOWN_NEED = 2000, DOWN_HP = 50;
var TWIN_MS = 900, WAIL_MS = 5000, WAIL_DMG = 40, HOP_DRY = 500, PAIR_FAR = 600, PAIR_W = 16, PAIR_DMG = 20, PAIR_WAIT = 1000, PAIR_R = 40, PAIR_DMG2 = 25, TAE_MID = 20, TAE_R = 200, TAE_MS = 8000, TAE_V = .0006, TAE_K = .2, GUST_D = 160, MAG_W = 24, MAG_V = .7, MAG_MS = 4000, MAG_COS = .5, ARROW_V = .42;
function twinK(p, k) { return p.c === 'hanul' && p.tw && k !== 1 && k < 3 ? k ? 5 : 4 : k; } // 누이 울의 Q와 C는 따로 센다
function twinGo(s, id, p, now) { // 남매 교체: 횟수를 안 쓴다. 울이 나와 있는 동안 hanul1이 남아 모두가 안다
  if (now - (p.twT || 0) < TWIN_MS) return; p.twT = now; p.tw = p.tw ? 0 : 1; mine1(s, id, 'hanul1');
  var ar = p.tw && p.c === 'hanul' && (s.tools || []).filter(function (z) { return z.key === 'hanul0' && z.by === id && z.end > now && now - z.start >= z.fly; })[0];
  if (ar) for (var pull = Math.hypot(ar.to[2] - ar.x, ar.to[3] - ar.y) || 1, back = 0; back < 40 && inWall(s, ar.x, ar.y, 15, ar.z); back += 4) { ar.x += (ar.to[2] - ar.x) / pull * 4; ar.y += (ar.to[3] - ar.y) / pull * 4; } // 벽 바로 앞에 꽂혔으면 몸이 들어갈 만큼 당긴다
  if (ar && !p.fly && !(p.root > now) && !inWall(s, ar.x, ar.y, 15, ar.z)) { ar.end = now; haruNews(s, 'wail', p.z || 0, [Math.round(p.x), Math.round(p.y), 1]); moveTo(p, [ar.x, ar.y, ar.z]); p.jammed = Math.max(p.jammed || 0, now + HOP_DRY); p.wkS = p.wkP = p.pt = 0; haruNews(s, 'wail', ar.z, [ar.x, ar.y, 1]); } // 화살 자리에서 울이 나타난다. 두 자리에서 소리가 나고, 0.5초는 못 쏜다
  if (p.tw) s.tools.push({ key: 'hanul1', by: id, t: p.t, x: p.x, y: p.y, z: p.gz || 0, a: 0, r: 20, start: now, end: now + 1e9, to: [1] }); haruNews(s, 'twin', p.z || 0, [id, p.tw, Math.round(p.x), Math.round(p.y)]);
}
function new4Ok(s, p, key, now) { // 쓸 데가 없으면 횟수를 안 쓴다
  if (key === 'ciel0' || key === 'ciel3') { var q = s.pl[swapMark(s, p, now)]; return !!q && near(q, p.x, p.y, BIRD_FAR); }
  return key === 'anchor1' || key === 'anchor2' ? mateMark(s, p) !== idOf(s, p) : true;
}
function new4Go(s, id, p, k, now) { var ok = new4Ok(s, p, p.c + twinK(p, k), now); if (!ok && !p.bot) haruNews(s, 'nope', 0, [id, k]); return ok; }
function birdAt(s, z, now) { var q = s.pl[z.to[0]] || z, u = clamp((now - z.start - BIRD_WAIT) / (z.to[1] - BIRD_WAIT), 0, 1); return [z.x + (q.x - z.x) * u, z.y + (q.y - z.y) * u, (z.z || 0) + 62 + ((q.z || 0) - 28 - (z.z || 0)) * u + Math.sin(u * Math.PI) * 20]; } // 기계 매가 날아가는 자리
function bowUp(d) { var k = d * d / 840; return Math.atan((d - Math.sqrt(Math.max(0, d * d - 4 * k * (k - 16)))) / (2 * k)); } // 봇: 거리 d에 선 사람의 가슴에 닿는 낮은 각도
function pairShot(s, p, up, now, w) { // 한의 짝화살과 울의 까치: 곧게 날아 처음 닿는 적. w: 닿는 너비
  var c = Math.cos(p.a), n = Math.sin(p.a), t = Math.tan(up), best = null, bd = PAIR_FAR, z0 = (p.z || 0) + 44;
  foes(s, p.t).forEach(function (o) { var u = (o.x - p.x) * c + (o.y - p.y) * n, h = z0 + t * u - (o.z || 0); if (!o.fly && !(o.dive > now) && u > 10 && u < bd && Math.abs((o.y - p.y) * c - (o.x - p.x) * n) < (w || PAIR_W) && h > -4 && h < 62 && clear(s, p.x, p.y, o.x, o.y, z0, (o.z || 0) + 30)) { best = o; bd = u; } }); return best;
}
function homeAt(z, q, ms) { // 까치가 앉은 적 q에게 휘어 드는 화살의 자리: 겨눈 쪽으로 나가다 점점 q에게 끌린다. 화면의 char-new4.js와 같은 셈
  var u = Math.min(1, ms / z.to[1]), w = u * u * (3 - 2 * u), d = z.to[7] * u, c = Math.cos(z.to[5]); return { x: (z.to[2] + Math.cos(z.a) * c * d) * (1 - w) + q.x * w, y: (z.to[3] + Math.sin(z.a) * c * d) * (1 - w) + q.y * w, h: (z.to[4] + 44 + Math.sin(z.to[5]) * d) * (1 - w) + ((q.z || 0) + 30) * w };
}
function pod4(s, id, p, z, at, now) { // 총알에 떨어지거나 깨지는 것
  var o, foe = z.t !== p.t, gone = function (x, y, h, k) { z.end = now; haruNews(s, 'pod4', h, [k, Math.round(x), Math.round(y)]); };
  if ((z.key === 'ciel0' || z.key === 'ciel3') && !z.to[2]) { if (foe && now - z.start < z.to[1] && at((o = birdAt(s, z, now))[0], o[1], o[2] - 22, 16)) gone(o[0], o[1], o[2], 0); return true; }
  if (z.key === 'ciel2') { if (foe && at(z.x, z.y, z.z || 0, 14)) gone(z.x, z.y, z.z || 0, 1); return true; }
  if (z.key === 'hanul0') { if (foe && now - z.start >= z.fly && at(z.x, z.y, z.z || 0, 12)) gone(z.x, z.y, z.z || 0, 2); return true; }
  return false;
}
function boardTip(s, id, p, now) { var z = p.sil > now ? null : toolOf(s, id, 'anchor0', now); if (z && !z.to[0]) { z.to = [1, z.to[1]]; z.start = now; z.end = now + BOARD_FALL + 400; haruNews(s, 'tip', z.z || 0, [z.x, z.y]); } } // 두 번째 누름: 벽판을 앞으로 넘어뜨린다
function wallPush(s, by, q, dmg, now) { // 밀고 가는 벽: 적의 총알만 막고, 막은 만큼 닳는다
  var z = (s.tools || []).filter(function (o) { return o.key === 'anchor3' && o.t === q.t && o.end > now && crosses(o, by, q); })[0]; if (!z) return false;
  z.to = [z.to[0] - dmg]; haruNews(s, 'clang', z.z || 0, [z.to[0] > 0 ? 1 : 0, Math.round(z.x), Math.round(z.y)]); if (z.to[0] <= 0) z.end = now; return true;
}
function pushOwn(s, by, q, now) { return (s.tools || []).some(function (o) { return o.key === 'anchor3' && o.t === by.t && o.end > now && crosses(o, by, q); }) ? PUSH_OWN : 1; } // 우리 편이 벽을 뚫고 쏜 총알
function backed(s, q, by, now) { // 등 맞대기: 2.5m 안에 붙어 있는 두 사람은 뒤에서 온 총알이 절반
  return facing(q, by) < 0 && (s.tools || []).some(function (z) { var a, b; return z.key === 'anchor1' && z.end > now && (a = s.pl[z.by], b = s.pl[z.to[0]], a === q || b === q) && a && b && a.al && b.al && on(s, a, b, BACKS_R); }) ? .5 : 1;
}
function taeAt(s, q, t, now) { // 태극 안에서 선 쪽: 1 푸른 쪽, 2 붉은 쪽, 3 한가운데(둘 다), 0 밖. 쓴 사람의 편만 돕는다. 그림의 휘어진 경계와 같은 셈
  var z = (s.tools || []).filter(function (o) { return o.key === 'hanul3' && o.t === t && o.end > now && on(s, q, o, o.r); })[0]; if (!z) return 0;
  var a = z.a + (now - z.start) * TAE_V, dx = q.x - z.x, dy = q.y - z.y; if (Math.hypot(dx, dy) < TAE_MID) return 3; var u = dx * Math.cos(a) + dy * Math.sin(a), v = dy * Math.cos(a) - dx * Math.sin(a), h = z.r / 2;
  return (Math.hypot(u - h, v) < h ? false : Math.hypot(u + h, v) < h ? true : v > 0) ? 1 : 2;
}
function spinOf(s, by, q, now) { return (taeAt(s, q, q.t, now) & 1 ? 1 - TAE_K : 1) * (taeAt(s, by, by.t, now) & 2 ? 1 + TAE_K : 1); }
function thumbs(s, k, now) { // 엄지척: 둘 가운데 누가 처치해도 둘 다 회복한다
  (s.tools || []).forEach(function (z) { if (z.key !== 'anchor2' || z.end <= now || z.by !== k && z.to[0] !== k) return; [z.by, z.to[0]].forEach(function (i) { var m = s.pl[i]; if (!m || !m.al) return; if (m.hp < 100) m.hp = Math.min(100, m.hp + THUMB_HP); haruNews(s, 'thumb', m.z || 0, [i, Math.round(m.x), Math.round(m.y)]); }); });
}
function bleed(s, q, n, now) { (s.tools || []).forEach(function (z) { if (z.key === 'haven2' && z.end > now && now - z.start < STANCH_MS && s.pl[z.to[0]] === q) z.to = [z.to[0], Math.min(STANCH_MAX, z.to[1] + n / 2), 0]; }); } // 지혈: 받은 피해의 절반을 적어 둔다
function up4(s, m) { return m.al && !(s.tools || []).some(function (z) { return z.key === 'haven4' && s.pl[z.to[0]] === m; }); } // 살아 있고 기어다니지 않는 사람
function downed(s, byId, q, src, now) { // 코드 그린: 쓰러지는 대신 5초 동안 기어다닌다. 한 번뿐이고, 일으킬 사람이 없으면 그대로 쓰러진다
  if (!up4(s, q)) return false; var id = idOf(s, q), z = (s.tools || []).filter(function (o) { return o.key === 'haven3' && o.end > now && o.to.indexOf(id) >= 0; })[0]; if (!z || !teamOf(s, q.t).some(function (m) { return m !== q && up4(s, m); })) return false;
  z.to = z.to.filter(function (k) { return k !== id; }); q.hp = 1; q.brn = 0; q.pt = 0; q.safe = now + 400; q.knl = now + DOWN_MS; q.jammed = Math.max(q.jammed || 0, now + DOWN_MS);
  s.tools.push({ key: 'haven4', by: z.by, t: q.t, x: q.x, y: q.y, z: q.gz || 0, a: 0, r: DOWN_R, start: now, end: now + DOWN_MS + 500, to: [id, 0], k: byId, src: src, sum: 0 }); haruNews(s, 'down', q.z || 0, [id, 0, Math.round(q.x), Math.round(q.y)]); return true;
}
function new4Tick(s, z, p, who, age, now) {
  var m, k, dt, c, n;
  switch (z.key) {
    case 'ciel0': case 'ciel3': if (z.to[2] || age < z.to[1]) break; m = s.pl[z.to[0]]; if (!m || !m.al || m.fly || m.dive > now) { z.end = now; break; }
      if (z.key === 'ciel0') { z.end = now; if (m.bot) m.nf = Math.max(m.nf || 0, now + BIRD_JAM); haruNews(s, 'snatch', m.z || 0, [z.to[0], Math.round(m.x), Math.round(m.y), z.by]); break; } // shortcut: 남은 총알은 그 사람의 화면이 절반으로 줄인다. 봇은 탄을 안 세므로 잠깐 못 쏜다
      z.to = [z.to[0], z.to[1], 1]; z.end = now + AIR_MS; m.airT = z.end; m.root = Math.max(m.root || 0, z.end); m.hop = Math.max(m.hop || 0, z.end + 1200); m.pt = 0; haruNews(s, 'hoist', m.z || 0, [z.to[0], Math.round(m.x), Math.round(m.y)]); break;
    case 'ciel1': z.to = foes(s, z.t).filter(function (o) { return !o.fly && !(o.dive > now) && !(o.inv > now) && facing(p, o) < 0 && on(s, o, p, BACK_R) && clear(s, p.x, p.y, o.x, o.y, (p.z || 0) + 50, (o.z || 0) + 30); }).map(function (o) { return +Math.atan2(o.y - p.y, o.x - p.x).toFixed(1); }); break;
    case 'ciel2': if (foes(s, z.t).some(function (o) { return !o.fly && on(s, o, z, 28); })) { z.end = now; haruNews(s, 'pod4', z.z || 0, [1, z.x, z.y]); } break;
    case 'anchor0': k = s.br.filter(function (b) { return b.id === z.to[1]; })[0]; if (!k) { if (!z.fell) z.end = now; break; } if (!z.to[0] || age < BOARD_FALL || z.fell) break;
      z.fell = 1; s.br = s.br.filter(function (b) { return b !== k; }); c = Math.cos(z.a); n = Math.sin(z.a); haruNews(s, 'thud', z.z || 0, [z.x, z.y, +z.a.toFixed(2)]);
      living(s).forEach(function (o) { var u = (o.x - z.x) * c + (o.y - z.y) * n; if (o.fly || o.dive > now || u < 0 || u > BOARD_L || Math.abs((o.y - z.y) * c - (o.x - z.x) * n) > z.r + 8 || Math.abs((o.z || 0) - (z.z || 0)) > 40) return; hurt(s, p, o, BOARD_DMG, 'anchor', 'body', now, 1); }); break;
    case 'anchor3': dt = Math.min(200, now - (z.last || now)); z.last = now; c = Math.cos(z.a); n = Math.sin(z.a); m = [z.x + c * dt * PUSH_V, z.y + n * dt * PUSH_V]; if (clear(s, z.x, z.y, m[0] + c * 10, m[1] + n * 10, (z.z || 0) + 30, (z.z || 0) + 30) && !inWall(s, m[0], m[1], 6, z.z)) { z.x = m[0]; z.y = m[1]; z.z = flAt(s, z.x, z.y, z.z); }
      foes(s, z.t).forEach(function (o) { var u = (o.x - z.x) * c + (o.y - z.y) * n; if (!o.fly && !(o.mon & 1) && !(o.dive > now) && u > -4 && u < 18 && Math.abs((o.y - z.y) * c - (o.x - z.x) * n) < z.r && Math.abs((o.z || 0) - (z.z || 0)) < 50) shove(s, o, z.a, 20); }); break;
    case 'haven0': if (now >= (z.due || 0)) { z.due = now + LAMP_GAP; if (z.lit && who.hp < 100) who.hp = Math.min(100, who.hp + LAMP_HP); z.lit = 1; } if (now - z.last < 1000) break;
      m = living(s, who).filter(function (o) { return o.t === z.t && !o.fly && o.hp < who.hp && on(s, o, who, LAMP_R); })[0]; if (m) { z.to = [idOf(s, m)]; z.last = now; haruNews(s, 'lamp', m.z || 0, [z.to[0], Math.round(m.x), Math.round(m.y), Math.round(who.x), Math.round(who.y)]); } break; // 더 다친 우리 편을 스치면 그쪽으로 넘어간다
    case 'haven2': if (age < STANCH_MS) break; k = Math.floor(z.to[1] * Math.min(1, (age - STANCH_MS) / (STANCH_MS - 200))); if (k > z.to[2]) { if (who.hp < 100) who.hp = Math.min(100, who.hp + k - z.to[2]); z.to = [z.to[0], z.to[1], k]; } break;
    case 'haven4': dt = Math.min(200, now - (z.last || now)); z.last = now; m = teamOf(s, z.t).filter(function (o) { return o !== who && up4(s, o); }); if (m.some(function (o) { return !o.fly && on(s, o, who, z.r); })) z.sum += dt;
      if (z.sum >= DOWN_NEED) { z.end = now; s.tools = s.tools.filter(function (o) { return o !== z; }); who.hp = DOWN_HP; who.knl = who.jammed = 0; haruNews(s, 'down', who.z || 0, [z.to[0], 1, Math.round(who.x), Math.round(who.y)]); break; }
      z.to = [z.to[0], Math.round(z.sum / DOWN_NEED * 100)]; if (age >= DOWN_MS || !m.length) { z.end = now; who.safe = 0; wound(s, s.pl[z.k] || null, who, 999, z.src, 'body', now); } break;
    case 'hanul1': if (!p.tw) z.end = now; break; // 다시 살아나면 오라비부터
    case 'hanul0': if (z.hit) break; for (dt = z.last || z.start; !z.hit; ) { dt = Math.min(now, dt + 30); k = Math.min(1, (dt - z.start) / z.fly); c = (dt - z.start) / 1000; m = { x: z.to[2] + (z.x - z.to[2]) * k, y: z.to[3] + (z.y - z.to[3]) * k, h: z.to[4] + 44 + Math.sin(z.to[5]) * z.to[7] * c - 210 * c * c };
        if (z.to[6]) { n = s.pl[z.to[6]]; if (n && n.al) { z.x = n.x; z.y = n.y; z.z = n.gz || 0; } m = homeAt(z, n && n.al ? n : z, dt - z.start); n = z.m || { x: z.to[2], y: z.to[3], h: z.to[4] + 44 };
          if (!clear(s, n.x, n.y, m.x, m.y, n.h, m.h)) { z.x = Math.round(n.x); z.y = Math.round(n.y); z.z = flAt(s, n.x, n.y, n.h - 20); z.fly = dt - z.start; z.end = dt + WAIL_MS; z.to = [0, z.fly].concat(z.to.slice(2, 6), [0, 420]); z.hit = 1; haruNews(s, 'wail', z.z, [z.x, z.y, 0]); break; } z.m = m; } // 벽에 가리면 거기 꽂힌다. 누이는 그 자리로 올 수 있다
        n = p && foes(s, z.t).filter(function (o) { return !o.fly && !(o.dive > now) && near(o, m.x, m.y, 17) && m.h > (o.z || 0) - 4 && m.h < (o.z || 0) + 62; })[0]; // 날아가다 사람을 맞히면 거기서 끝난다
        if (n) { z.hit = 1; z.end = now; haruNews(s, 'wail', n.z || 0, [Math.round(n.x), Math.round(n.y), 2]); hurt(s, p, n, WAIL_DMG, 'hanul', 'body', now, 1); } else if (k >= 1) { z.hit = 1; haruNews(s, 'wail', z.z || 0, [z.x, z.y, 0]); } if (dt >= now) break; } z.last = now; break;
    case 'hanul5': n = s.pl[z.to[0]]; if (!n || !n.al) { if (z.to[0]) z.end = now; break; } z.x = n.x; z.y = n.y; z.z = n.gz || 0; if (age >= z.to[1] && !z.sat) { z.sat = 1; haruNews(s, 'wail', n.z || 0, [Math.round(n.x), Math.round(n.y), 4]); } break; // 까치가 머리에 앉는다
    case 'hanul2': if (age < PAIR_WAIT) break; z.end = now; haruNews(s, 'wail', z.z || 0, [z.x, z.y, 3]); foes(s, z.t).forEach(function (o) { if (!o.fly && !(o.dive > now) && on(s, o, z, PAIR_R)) hurt(s, p, o, PAIR_DMG2, 'hanul', 'body', now, 1); }); break; // 누이의 화살
  }
}
function starSnap(s, id, p, now) { // 베가의 별 표식: 붙은 사람이 스킬을 쓰면 터진다
  (s.tools || []).forEach(function (z) { if (z.key !== 'vega1' || z.to[0] !== id || z.end <= now) return; z.end = now; haruNews(s, 'snap', p.z || 0, [id, Math.round(p.x), Math.round(p.y)]); hurt(s, s.pl[z.by], p, STAR_DMG, 'vega', 'body', now, 1); });
}
function bare(s, q, now) { return (s.tools || []).some(function (z) { return z.key === 'vega2' && z.end > now && now - z.start >= TRI_WARN && Math.abs((q.gz || 0) - (z.z || 0)) < 50 && inLoop(z.to, q.x, q.y); }); } // 별자리 안: 방탄복이 듣지 않는다
function mateMark(s, p) { // 겨눈 쪽에서 가장 가까운, 25m 안의 보이는 우리 편. 없으면 나
  var best = p, bd = 60; living(s, p).forEach(function (m) { if (m.t !== p.t || m.fly || !near(m, p.x, p.y, 500)) return; var dx = m.x - p.x, dy = m.y - p.y, off = Math.abs(dy * Math.cos(p.a) - dx * Math.sin(p.a)); if (dx * Math.cos(p.a) + dy * Math.sin(p.a) > 0 && off < bd && sees(s, p, m)) { bd = off; best = m; } }); return idOf(s, best);
}
function facing(q, by) { return Math.cos(q.a - Math.atan2(by.y - q.y, by.x - q.x)); } // 1이면 정면에서, 0이면 옆에서, -1이면 등 뒤에서 온 총알
function thinOf(s, q, by, now) { // 납작 종이: 옆에서 쏜 총알은 종이 옆을 스쳐 지나간다
  if (!may(q, 'peony') || !toolOf(s, idOf(s, q), 'peony2', now) || Math.abs(facing(q, by)) >= THIN_COS) return false;
  haruNews(s, 'thin', q.z || 0, [idOf(s, q), Math.round(q.x), Math.round(q.y)]); return true;
}
function iceBlock(s, q, by, now) { // 떠돌이 방패: 총에 맞은 우리 편에게 날아가고, 그 사람 앞에서 온 다음 총알부터 막는다. 산탄 한 번은 한 발로 센다
  var k = idOf(s, q), z = s.tools.filter(function (o) { return o.key === 'tundra0' && o.t === q.t && o.end > now; })[0], own = z && s.pl[z.by]; if (!own) return false;
  if (z.to[0] !== k) { if (!(now - z.flew < ICEP_FLY) && on(s, q, own, ICEP_R)) { z.flew = now; z.to = [k, z.to[1]]; haruNews(s, 'plate', q.z || 0, [0, k, z.to[1], Math.round(q.x), Math.round(q.y)]); } return false; }
  if (facing(q, by) < .3) return false;
  if (!(now - z.last < 30)) { z.last = now; z.to = [k, z.to[1] - 1]; haruNews(s, 'plate', q.z || 0, [1, k, z.to[1], Math.round(q.x), Math.round(q.y)]); if (z.to[1] <= 0) z.end = now + 30; }
  return true;
}
function craneAt(z, x1, y1, z1, x2, y2, z2) { // 줄이 종이 병풍을 지나는 자리 [가운데에서 옆으로, 바닥에서 위로]
  var c = Math.cos(z.a), n = Math.sin(z.a), a = (x1 - z.x) * c + (y1 - z.y) * n, b = (x2 - z.x) * c + (y2 - z.y) * n; if (a * b > 0 || a === b) return null;
  var t = a / (a - b), u = (y1 + (y2 - y1) * t - z.y) * c - (x1 + (x2 - x1) * t - z.x) * n, h = z1 + (z2 - z1) * t - (z.z || 0); return Math.abs(u) <= z.r && h > -10 && h < 66 ? [Math.round(u), Math.round(h)] : null;
}
function craneShot(s, x1, y1, z1, x2, y2, z2) { (s.tools || []).forEach(function (z) { var o = z.key === 'peony3' && craneAt(z, x1, y1, z1, x2, y2, z2); if (o && z.to.length < FLOCK_MAX * 2 && !craneHole(z, o, 8)) z.to = z.to.concat(o); }); } // 총알이 지나간 자리의 종이는 젖혀 열린다
function craneHole(z, o, r) { for (var i = 0; i < z.to.length; i += 2) if (Math.hypot(z.to[i] - o[0], z.to[i + 1] - o[1]) < r) return true; return false; }
function craned(s, p, q, now) { return (s.tools || []).some(function (z) { var o = z.key === 'peony3' && z.end > now && craneAt(z, p.x, p.y, (p.z || 0) + 30, q.x, q.y, (q.z || 0) + 30); return o && !craneHole(z, o, FLOCK_HOLE); }) || vantaHid(s, p, q, now); } // 봇도 병풍 너머는 못 본다
function splitBeam(s, by, q, dmg, src, now) { // 분광막을 지난 총알: 맞은 적 둘레 5m의 가장 가까운 다른 적도 절반을 맞는다
  if (by.split || !(s.tools || []).some(function (z) { return z.key === 'lumen2' && z.t === by.t && z.end > now && crosses(z, by, q); })) return;
  var o = foes(s, by.t).filter(function (m) { return m !== q && !m.fly && on(s, m, q, SPLIT_R) && clear(s, q.x, q.y, m.x, m.y, (q.z || 0) + 28, (m.z || 0) + 28); }).sort(function (a, b) { return Math.hypot(a.x - q.x, a.y - q.y) - Math.hypot(b.x - q.x, b.y - q.y); })[0]; if (!o) return;
  haruNews(s, 'split', q.z || 0, [Math.round(q.x), Math.round(q.y), Math.round(o.x), Math.round(o.y)]); by.split = 1; hurt(s, by, o, Math.round(dmg / 2), src, 'body', now); by.split = 0;
}
function chillHit(s, by, q, now) { // 언 방아쇠: 준비한 총알에 처음 맞은 적의 방아쇠가 언다
  var z = may(by, 'tundra') && toolOf(s, idOf(s, by), 'tundra1', now); if (!z || z.to) return; z.to = [idOf(s, q)]; z.start = now; z.end = now + CHILL_MS; haruNews(s, 'chill', q.z || 0, [z.to[0], Math.round(q.x), Math.round(q.y)]);
}
function chilled(s, id, now) { return (s.tools || []).some(function (z) { return z.key === 'tundra1' && z.to && z.to[0] === id && z.end > now || z.key === 'mire' && z.to && z.to.indexOf(id) >= 0 && z.end > now; }); }
function prismCut(s, id, p, x1, y1, z1, x2, y2, z2, now) { // 내 총알이 내 프리즘을 지나면 가장 가까운 적에게 꺾인다. 멈춘 자리를 돌려준다
  var z = may(p, 'lumen') && toolOf(s, id, 'lumen0', now); if (!z) return null;
  var o = [z.x, z.y, (z.z || 0) + 34], d = [x2 - x1, y2 - y1, z2 - z1], L = d[0] * d[0] + d[1] * d[1] + d[2] * d[2] || 1, t = clamp(((o[0] - x1) * d[0] + (o[1] - y1) * d[1] + (o[2] - z1) * d[2]) / L, 0, 1); if (Math.hypot(x1 + d[0] * t - o[0], y1 + d[1] * t - o[1], z1 + d[2] * t - o[2]) > 13) return null;
  p.hung = now; if (now - z.last < 30) return o; z.last = now; var q = foes(s, p.t).filter(function (m) { return !m.fly && near(m, o[0], o[1], PRISM_FAR) && clear(s, o[0], o[1], m.x, m.y, o[2], (m.z || 0) + 28); }).sort(function (a, b) { return Math.hypot(a.x - o[0], a.y - o[1]) - Math.hypot(b.x - o[0], b.y - o[1]); })[0];
  if (q) { haruNews(s, 'prism', z.z || 0, [o[0], o[1], Math.round(q.x), Math.round(q.y), Math.round((q.z || 0) + 26), idOf(s, q), id]); var d = Math.min(Math.round(WEAPONS[p.w].dmg * PRISM_K), PRISM_MAX - (z.sum || 0)); z.sum = (z.sum || 0) + d; hurt(s, p, q, d, p.w, 'body', now); z.to = [z.sum < PRISM_MAX ? z.to[0] - 1 : 0]; if (!z.to[0]) z.end = now + 30; } // 여섯 번 꺾거나 피해를 모두 합쳐 90 주면 깨진다: 소총으로 다 쏴도 10이 남는다
  return o;
}
function rayPath(s, p) { // 무지개 창이 벽에 세 번 튕기며 지나갈 길 [x, y, x, y, ...]
  var z = flAt(s, p.x, p.y, p.z), x = p.x, y = p.y, dx = Math.cos(p.a), dy = Math.sin(p.a), out = [Math.round(x), Math.round(y)], ok = function (a, b) { return !inWall(s, a, b, 3, z) && clear(s, x, y, a, b, z + 26, z + 26); };
  for (var n = 0; n < 4; n++) { for (var k = 0; k < RAY_LEG && ok(x + dx * 8, y + dy * 8); k += 8) { x += dx * 8; y += dy * 8; } out.push(Math.round(x), Math.round(y)); if (k >= RAY_LEG) break; var fx = !ok(x + dx * 8, y), fy = !ok(x, y + dy * 8); if (fx || !fy) dx = -dx; if (fy || !fx) dy = -dy; }
  return out;
}
function lapLoop(t) { // 방금 그은 줄이 앞의 줄과 만났으면 그 고리의 점들
  var n = t.length, ax = t[n - 4], ay = t[n - 3], bx = t[n - 2], by = t[n - 1];
  for (var i = n - 8; i >= 0; i -= 2) { var cx = t[i], cy = t[i + 1], ex = t[i + 2] - cx, ey = t[i + 3] - cy, D = (bx - ax) * ey - (by - ay) * ex; if (!D) continue; var u = ((cx - ax) * ey - (cy - ay) * ex) / D, v = ((cx - ax) * (by - ay) - (cy - ay) * (bx - ax)) / D; if (u >= 0 && u <= 1 && v >= 0 && v <= 1) return [Math.round(ax + (bx - ax) * u), Math.round(ay + (by - ay) * u)].concat(t.slice(i + 2, n - 2)); }
}
function inLoop(o, x, y) { for (var c = false, i = 0, j = o.length - 2; i < o.length; j = i, i += 2) if (o[i + 1] > y !== o[j + 1] > y && x < (o[j] - o[i]) * (y - o[i + 1]) / (o[j + 1] - o[i + 1]) + o[i]) c = !c; return c; }
function newTick(s, now) {
  (s.tools || []).slice().forEach(function (z) { var p = s.pl[z.by]; if (!p || z.end <= now) return; var age = now - z.start, who = RIDE[z.key] === 1 ? s.pl[z.to[0]] : p, was, m, k;
    if (z.key === 'tundra0' && !(who && who.al)) { z.to = [z.by, z.to[1]]; who = p; } // 들고 있던 사람이 쓰러지면 툰드라에게 돌아온다
    if (z.key in RIDE) { if (!who || !who.al) { z.end = now; return; } z.x = who.x; z.y = who.y; z.z = who.gz || 0; }
    new2Tick(s, z, p, who, age, now); new3Tick(s, z, p, who, age, now); new4Tick(s, z, p, who, age, now);
    switch (z.key) {
      case 'peony0': if (who.hp < CRANE_AT) { who.hp += CRANE_HP; z.end = now; haruNews(s, 'crane', who.z || 0, [z.to[0], Math.round(who.x), Math.round(who.y)]); } break;
      case 'peony1': // 같은 편이 3m 안에 오면 그쪽으로 옮겨 붙는다. 방금 건넨 사람에게는 되돌아가지 않는다
        if (age >= NOTE_MS) { z.end = now; haruNews(s, 'note', who.z || 0, [1, z.to[0], Math.round(who.x), Math.round(who.y)]); hurt(s, p, who, NOTE_DMG, 'peony', 'body', now, 1); break; }
        if (now - z.last < NOTE_REST) break; m = living(s, who).filter(function (o) { return o.t === who.t && !o.fly && idOf(s, o) !== z.from && on(s, o, who, NOTE_R); })[0]; if (m) { z.from = z.to[0]; z.to = [idOf(s, m)]; z.last = now; haruNews(s, 'note', m.z || 0, [0, z.to[0], Math.round(m.x), Math.round(m.y), Math.round(who.x), Math.round(who.y)]); } break;
      case 'tundra2': // 앞으로 구르며 커지는 눈덩이
        was = z.far || 0; var d = Math.min(z.to[0], age * BALL_V), c = Math.cos(z.a), n = Math.sin(z.a), wall = !clear(s, z.x + c * was, z.y + n * was, z.x + c * d, z.y + n * d, (z.z || 0) + 25, (z.z || 0) + 25); if (wall) d = was; z.far = d;
        var hit = living(s, p).some(function (o) { var u = clamp((o.x - z.x) * c + (o.y - z.y) * n, was, d), at = { x: z.x + c * u, y: z.y + n * u, z: z.z }; return !o.fly && on(s, o, at, 14 + ballR(d)) && clear(s, at.x, at.y, o.x, o.y, (z.z || 0) + 30, (o.z || 0) + 30); });
        if (hit || wall || d >= z.to[0]) { z.end = now; var bx = z.x + c * d, by = z.y + n * d, dmg = Math.round(10 + 50 * d / BALL_FAR); haruNews(s, 'snow', z.z || 0, [Math.round(bx), Math.round(by), Math.round(ballR(d))]); living(s, p).forEach(function (o) { if (o.fly || !on(s, o, { x: bx, y: by, z: z.z }, 26 + ballR(d)) || !clear(s, bx, by, o.x, o.y, (z.z || 0) + 30, (o.z || 0) + 30)) return; shove(s, o, z.a, 60); hurt(s, p, o, dmg, 'tundra', 'body', now, 1); }); } break;
      case 'tundra3': if (age < AGE_WARN) break; foes(s, z.t).forEach(function (o) { k = idOf(s, o); if (o.mon & 1 || o.mon === 3 || o.fly || o.rp || o.dive > now || !on(s, o, z, z.r) || z.hit[k] > now || now - Math.max(z.start + AGE_WARN, (o.moving || 0) - 550) < AGE_STILL) return; o.root = Math.max(o.root || 0, now + AGE_ROOT); o.pt = 0; z.hit[k] = now + AGE_ROOT + AGE_REST; haruNews(s, 'frz', o.z || 0, [k, Math.round(o.x), Math.round(o.y)]); }); break;
      case 'lumen3': if (!p.al) { z.end = now; break; } if (age < RAY_WARN || z.shot) break; z.shot = 1; haruNews(s, 'ray', z.z || 0, z.to.slice()); foes(s, z.t).forEach(function (o) { if (o.fly || Math.abs((o.z || 0) - (z.z || 0)) > 50) return; for (var i = 0; i + 3 < z.to.length; i += 2) if (segDist(o.x, o.y, z.to[i], z.to[i + 1], z.to[i + 2], z.to[i + 3]) < RAY_W) { hurt(s, p, o, RAY_DMG, 'lumen', 'body', now, 1); return; } }); break;
      case 'vega0': vegaStar(s, z, p, age, now); break;
      case 'vega3': if (age < HUNT_WAIT) { if (!p.al) { z.end = now; break; } z.x = p.x + Math.cos(z.a + z.n * 2.1) * 22; z.y = p.y + Math.sin(z.a + z.n * 2.1) * 22; z.z = p.gz || 0; z.last = now; break; }
        var q = s.pl[z.to[0]], step = Math.min(250, now - z.last) * HUNT_V; z.last = now;
        if (!q || !q.al || q.fly) { q = foes(s, z.t).filter(function (o) { return !o.fly && !(o.inv > now) && near(o, z.x, z.y, 800) && clear(s, z.x, z.y, o.x, o.y, (z.z || 0) + 28, (o.z || 0) + 28) && !s.tools.some(function (w) { return w.key === 'vega3' && w.by === z.by && w !== z && w.end > now && s.pl[w.to[0]] === o; }); }).sort(function (a, b) { return Math.hypot(a.x - z.x, a.y - z.y) - Math.hypot(b.x - z.x, b.y - z.y); })[0]; z.to = q ? [idOf(s, q)] : []; if (!q) break; }
        var gap = Math.hypot(q.x - z.x, q.y - z.y) || 1; z.a = Math.atan2(q.y - z.y, q.x - z.x); step = Math.min(step, gap); var sx = z.x + Math.cos(z.a) * step, sy = z.y + Math.sin(z.a) * step;
        if (inWall(s, sx, sy, 4, z.z) || !clear(s, z.x, z.y, sx, sy, (z.z || 0) + 28, (z.z || 0) + 28)) { z.end = now; haruNews(s, 'star', z.z || 0, [Math.round(z.x), Math.round(z.y), 0]); break; } // 벽에 부딪히면 부서진다
        z.x = sx; z.y = sy; z.z = flAt(s, sx, sy, q.gz || 0); if (gap < 18 && Math.abs((q.gz || 0) - (z.z || 0)) < 50) { z.end = now; haruNews(s, 'star', z.z || 0, [Math.round(q.x), Math.round(q.y), 1]); hurt(s, p, q, HUNT_DMG, 'vega', 'body', now, 1); } break;
      case 'mint1': m = living(s).filter(function (o) { return o.hp < 100 && !o.fly && !(o.mon & 1) && on(s, o, z, z.r); })[0]; if (m) { m.hp = Math.min(100, m.hp + BOX_HP); z.end = now; haruNews(s, 'parcel', z.z || 0, [idOf(s, m), Math.round(z.x), Math.round(z.y)]); } break;
      case 'mint3': // shortcut: 봇은 빨라지기만 하고 고리를 그리지 않는다
        if (p.bot) break; k = z.to.length; var gone = Math.hypot(p.x - z.to[k - 2], p.y - z.to[k - 1]); if (gone < LAP_STEP) break; if (gone > 200) { z.to = [Math.round(p.x), Math.round(p.y)]; break; } z.to.push(Math.round(p.x), Math.round(p.y)); var loop = lapLoop(z.to); if (!loop) break;
        z.end = now; haruNews(s, 'lap', z.z || 0, loop); foes(s, z.t).forEach(function (o) { if (!o.fly && Math.abs((o.z || 0) - (p.z || 0)) < 50 && inLoop(loop, o.x, o.y)) hurt(s, p, o, LAP_DMG, 'mint', 'body', now, 1); }); break;
    } });
}
function ballR(d) { return 12 + 33 * d / BALL_FAR; } // 눈덩이는 구를수록 커진다
function mine1(s, id, key) { s.tools = (s.tools || []).filter(function (z) { return z.key !== key || z.by !== id; }); } // 한 사람에 하나만
var WASH = 220; // 씻어내기가 닿는 거리
// ---- 코빈 ---- 적을 쓰러뜨리면 그 적이 마지막에 쓴 스킬을 E에 담아 한 번 쓴다. p.loot = [캐릭터, 칸(3은 필살기)], 남은 횟수는 p.sk[1]. 쓴 뒤에도 loot는 남아 이어 누르는 스킬이 이어진다
var LOOT_MS = { 0: 500, 3: 1000 }, LOOT_CR = 200, BAIT_R = 32, BAIT_MS = 20000, BAIT_ARM = 600, BAIT_AR = 25; // char-corvin.js와 같다
var NO_LOOT = { mirror1: 1, dan2: 1, volto1: 1 }; // 혼자서는 쓸 수 없는 스킬(먼저 보낸 분신, 먼저 그은 칼자국, 먼저 세운 인형이 있어야 한다). 대신 Q를 훔친다
function isA(p, c) { return p.c === c || p.c === 'corvin' && !!p.loot && p.loot[0] === c; } // 이 캐릭터의 스킬을 쓰는 사람인가
function may(p, c) { return p.c === c || p.c === 'corvin'; } // 걸어 둔 장치를 다시 확인하는 자리: 코빈은 그사이 다른 스킬을 훔쳤을 수 있다
function full(p) { return (p.u || 0) >= ULT || p.c === 'corvin' && !!p.loot && p.loot[1] === 3 && p.sk[1] > 0; } // 필살기를 쓸 수 있는가
function lootSet(s, id, p, qid, loot) { p.loot = loot; if (p.sk) p.sk[1] = 1; haruNews(s, 'loot', s.pl[qid].z || 0, [id, qid, loot[0], loot[1], Math.round(s.pl[qid].x), Math.round(s.pl[qid].y)]); }
function steal(s, id, p, q) { // 쓰러뜨린 적의 스킬을 빼앗는다. 같은 코빈에게서는 그가 아직 안 쓴 훔친 스킬을
  if (!p || p.c !== 'corvin' || !p.al || p.t === q.t || q.mon || p.mon || s.qk && s.qk.k === 'gg') return;
  var k = q.lsk || 0; if (NO_LOOT[q.c + k]) k = 0;
  lootSet(s, id, p, idOf(s, q), q.c === 'corvin' && q.loot && q.sk && q.sk[1] > 0 ? q.loot : [q.c, k]);
}
function lootUse(s, id, p, e, now, ez0) { // 훔친 스킬: 잠깐 원래 주인이 되어 그대로 쓴다
  if (!p.loot || p.sil > now) return;
  var n = s.ev.length, L = p.loot; p.c = L[0]; var ok = kitGo(s, id, p, L[1], e, now, ez0); p.c = 'corvin'; if (!ok) return;
  s.ev.slice(n).forEach(function (o) { if (o.t === 'kit') o.c = L[0]; }); p.sk[1]--; ct(s, p, 'sk');
}
function corvinOk(s, p, k, now) { if (k === 2) return true; var m = swapMark(s, p, now); return !!m && !s.pl[m].mon; }
function corvinTick(s, now) {
  (s.tools || []).forEach(function (z) { var p = s.pl[z.by]; if (z.bit || !p) return;
    if (z.key === 'corvin2') { // 미끼 총: 가까이 온 적의 방탄복을 빼앗고 자리를 알린다
      if (now < z.start + BAIT_ARM) return; var v = foes(s, z.t).filter(function (m) { return !m.fly && !(m.dive > now) && on(s, m, z, z.r); })[0]; if (!v) return;
      z.bit = 1; z.end = now; var got = Math.min(BAIT_AR, v.ar || 0); v.ar = (v.ar || 0) - got; if (p.al) p.ar = Math.min(50, (p.ar || 0) + got); kitMark(v, z.t, now + 3000); haruNews(s, 'bait', z.z || 0, [z.by, idOf(s, v), z.x, z.y, got]); return; }
    var k = z.key === 'corvin0' ? 0 : z.key === 'corvin3' ? 3 : -1; if (k < 0) return; var q = s.pl[z.to[0]], ok = p.al && q && q.al && !p.fly && !q.fly && sees(s, p, q); if (ok && now < z.start + LOOT_MS[k]) return; // 벽 뒤로 숨으면 끊긴다
    z.bit = 1; z.end = now + (ok && !k ? 300 : 0); if (!ok) { haruNews(s, 'slip', p.z || 0, [z.by, z.to[0]]); return; }
    if (k) { q.u = 0; lootSet(s, z.by, p, z.to[0], [q.c, 3]); } else { p.supply = (p.supply || 0) + 1; var got = s.qk ? 0 : Math.min(LOOT_CR, q.cr || 0); if (got) { q.cr -= got; p.cr = Math.min(MAX_CR, (p.cr || 0) + got); } haruNews(s, 'clip', q.z || 0, [z.by, z.to[0], Math.round(q.x), Math.round(q.y), got]); } });
}
function kitGo(s, id, p, k, e, now, ez0) { // 스킬 한 번을 실제로 쓴다. 쓸 수 없는 때면 거짓
  if (p.c==='haru' && !haruOk(s,p,k,now) || p.c==='sumbi' && !sumbiOk(s,p,k,now) || p.c==='simji' && !simjiOk(s,p,k,now,e.range) || p.c==='dan' && !danOk(s,p,k,now) || p.c==='geumeum' && !geumeumOk(s,p,k) || p.c==='kael' && !kaelOk(s,p,k,now) || p.c==='justia' && !justiaOk(s,p,k,now) || p.c==='tempo' && !tempoOk(s,p,k,now) || p.c==='ieum' && !ieumOk(s,p,k,now,e.at) || p.c==='volto' && !voltoOk(s,p,k,now) || (p.c==='peony' || p.c==='vega') && k===1 && !swapMark(s,p,now) || !new2Go(s,id,p,k,now) || k<3 && !new3Go(s,id,p,k,now) || !new4Go(s,id,p,k,now) || p.c==='corvin' && !corvinOk(s,p,k,now)) return false;
  kitCast(s,id,p,k,now,e.range,p.c==='corvin'?e.kn:e.at||e.pick); truceBreak(s,p,now);
  if (p.c === 'veil' && k === 0 && p.al && !(p.sil > now)) soon(s, id, p, 'dark', 450, 0.5, now); // 베일의 암전: 0.5초 뒤 그 자리 주변 적의 화면이 어두워진다
  if (p.c === 'veil' && k === 2 && !(p.sil > now)) { // 베일의 꼭두각시: 앞으로 뻗은 그림자(벽도 지나간다)에 스친 사람은 3초간 걸음이 거꾸로
    var fx2 = p.x + Math.cos(p.a) * 800, fy2 = p.y + Math.sin(p.a) * 800, fv = living(s, p).filter(function (v) { return on(s, v, { x: p.x, y: p.y, z: e.z }, 900) && segDist(v.x, v.y, p.x, p.y, fx2, fy2) < 70; });
    fv.forEach(function (v) { v.flp = now + 3000; });
    s.ev.push({ q: ++s.seq, t: 'flip', by: '', v: [Math.round(p.x), Math.round(p.y), +p.a.toFixed(3), id].concat(Object.keys(s.pl).filter(function (k) { return fv.indexOf(s.pl[k]) >= 0; })) });
  }
  if (p.c === 'hawk' && k === 3 && p.al) { // 호크의 필살기: 전용 저격총을 받는다. 가지고 있던 주무기는 바닥에 떨어져 팀원이 주울 수 있다
    var hg = gunIn(p, false);
    if (hg && hg[0] === 'sniper') { if (p.w !== 'sniper') { swapGun(p); gunNews(p); } }
    else { if (hg) layGun(s, p, hg, { x: p.x, y: p.y, z: ez0, t: now, by: id }); giveGun(p, 'sniper'); }
  }
  if (p.c === 'iron' && k === 3) p.und = now + 5000; // 아이언의 불굴
  return true;
}
function kitMark(q,team,end) { q.mkT=Math.max(end,q.mkT||0); q.mkTeam=team; }
function kitCast(s,id,p,k,now,range,pick) {
  starSnap(s,id,p,now); if(!p.al)return;
  if (NEW_KITS.indexOf(p.c)<0) { // 기존 요원: 효과는 저마다의 이벤트가 맡고, 여기서는 썼다는 것만 남에게 알린다 (소리와 몸짓)
    var px=Math.round(p.x), py=Math.round(p.y); s.ev.push({ q: ++s.seq, t: 'kit', by: id, v: [id,k,px,py,px,py] });
    mixKit(s, id, p, p.c + k, [0, 0, px, py, px, py], p.z || 0, now); return;
  }
  if(p.c==='hanul')k=twinK(p,k); var key=p.c+k, a=p.a, cs=Math.cos(a), sn=Math.sin(a);
  var d=clamp((num(range)?range:220)+(p.bot&&key==='ferro1'?90:0),30,420); // 봇은 고철을 적 뒤에 박아야 돌아올 때 맞는다
  var pz=flAt(s,p.x,p.y,p.z);
  while(d>0 && (!clear(s,p.x,p.y,p.x+d*cs,p.y+d*sn,pz+30,pz+30) || inWall(s,p.x+d*cs,p.y+d*sn,5,pz))) d-=10;
  var x=Math.round(p.x+d*cs), y=Math.round(p.y+d*sn);
  var friends=teamOf(s,p.t).filter(function(m){return m.al;}), enemies=foes(s,p.t);
  function dist(m){return Math.hypot(m.x-p.x,m.y-p.y);}
  function local(m){return dist(m)<300 && sees(s,p,m);}
  function field(radius,ms,self) {
    var node={key:key,by:id,t:p.t,x:self?p.x:x,y:self?p.y:y,z:self?pz:flAt(s,x,y,pz),a:a,r:radius,start:now,end:now+ms};
    node.next=toolStep(s,node);
    (s.tools||(s.tools=[])).push(node); return node;
  }
  function wall(w,h,hp,ms) {
    var rect=[Math.round(x-w/2),Math.round(y-h/2),w,h];
    for(var i in s.pl) if(s.pl[i].al && inRect(s.pl[i].x,s.pl[i].y,16,rect) && on(s,s.pl[i],{x:x,y:y,z:pz},1e4)) return;
    s.br.push({id:++s.seq,team:p.t,hp:hp,r:rect,z:flAt(s,x,y,pz),end:now+ms,fold:key});
  }
  function pull(m,px,py,n){shove(s,m,Math.atan2(py-m.y,px-m.x),Math.min(n,Math.hypot(px-m.x,py-m.y)));}
  // 시전한 순간을 모두에게 알린다: [누가, 칸, 선 자리, 겨눈 자리, 걸린 사람들...]. 자기 이벤트는 안 돌아오므로 by는 비운다
  var cast={q:++s.seq,t:'kit',by:null,v:[id,k,Math.round(p.x),Math.round(p.y),x,y]};
  s.ev.push(cast);
  function tell(list){for(var i in s.pl)if(list.indexOf(s.pl[i])>=0)cast.v.push(i);return list;}
  function moved(){cast.v[4]=p.x;cast.v[5]=p.y;}
  switch(key) {
    case 'mist0': case 'lumen2': case 'peony3': // 물의 장막, 분광막, 종이 병풍: 겨눈 자리에 가로로. 양쪽 끝은 벽을 만나면 거기까지
      var far={mist0:150,lumen2:60,peony3:FLOCK_W}[key], side=function(q){for(var n=0;n<far&&clear(s,x,y,x-sn*q*(n+15),y+cs*q*(n+15),pz+30,pz+30);n+=15);return n;}, L=side(-1), M=side(1);
      x=Math.round(x-sn*(M-L)/2); y=Math.round(y+cs*(M-L)/2); field(Math.max(30,(L+M)/2),{mist0:6000,lumen2:VEIL_MS,peony3:FLOCK_MS}[key]).to=[]; break;
    case 'mist1': field(50,6000,true).to=[x,y]; break;
    case 'mist2': // 씻어내기: 연막은 누구 것이든, 불은 적이 지른 것만
      field(WASH,1200);
      s.sm=s.sm.filter(function(m){return m.f!=null&&m.team===p.t||!on(s,m,{x:x,y:y,z:pz},WASH);});
      s.zn=s.zn.filter(function(z){return z.kind!=='burn'||z.team===p.t||!on(s,z,{x:x,y:y,z:pz},WASH);});
      s.tools=s.tools.filter(function(z){return !(z.key==='el'&&z.to[0]===0||z.key==='whirl')||z.t===p.t||!on(s,z,{x:x,y:y,z:pz},WASH);}); break; // 불 회오리도 꺼진다
    case 'mist3': tell(friends).forEach(function(m){m.rain=now+8000;}); break;
    case 'pleat0': field(65,5500); break;
    case 'pleat1': field(160,2500,true); break;
    case 'pleat2': wall(72,72,130,6500); break;
    case 'pleat3':
      for(var j=0;j<4;j++){
        x=p.x+[95,-95,0,0][j]; y=p.y+[0,0,95,-95][j];
        wall(j<2?14:112,j<2?112:14,145,7000);
      } break;
    case 'tally0':
      var gun=(s.dr||[]).filter(local).sort(function(l,r){return dist(l)-dist(r);})[0];
      if(gun){cast.v[4]=Math.round(gun.x);cast.v[5]=Math.round(gun.y);tell([p]);gun.x=p.x;gun.y=p.y;gun.z=pz;} break;
    case 'tally1': tell(friends.filter(local)).forEach(function(m){m.supply=(m.supply||0)+1;}); break;
    case 'tally2': field(150,5000,true); break;
    case 'tally3': tell(enemies.filter(local)).forEach(function(m){m.jammed=now+2700;}); break;
    case 'nacre0': field(300,4500); break;
    case 'nacre1': p.reflect=now+5000; break;
    case 'nacre2': field(330,5000); break;
    case 'nacre3': tell(enemies.filter(local)).forEach(function(m){m.prism=now+5500;}); break;
    case 'spindle0': pull(p,x,y,320); moved(); break;
    case 'spindle1': shove(s,p,a+Math.PI*.5,Math.min(240,dist({x:x,y:y}))); moved(); break;
    case 'spindle2': var line=field(48,6500,true);line.to=[x,y];break;
    case 'spindle3': p.freeRun=now+8000;break;
    case 'kiln0': field(130,6000);break;
    case 'kiln1':
      s.br.forEach(function(w){if(!w.fake&&near(p,w.r[0]+w.r[2]/2,w.r[1]+w.r[3]/2,250)){w.hp=WALL_HP;w.end+=2000;}});break;
    case 'kiln2': p.shell=now+9000;break;
    case 'kiln3': tell(friends).forEach(function(m){m.shell=m.glaze=now+11000;});break;
    case 'ratchet0': p.gear=now+6500;p.teeth=0;break;
    case 'ratchet1': field(125,6000);break;
    case 'ratchet2': p.plate=now+6000;break;
    case 'ratchet3': field(150,4500);break;
    case 'chime0': field(450,5500);break;
    case 'chime1': field(135,6000);break;
    case 'chime2': p.echo=now+6500;break;
    case 'chime3': tell(friends).forEach(function(m){m.chorus=now+6500;});break;
    case 'ink0': field(125,6000);break;
    case 'ink1': field(95,5000);break;
    case 'ink2': p.paint=now+6000;break;
    case 'ink3': field(180,7000);break;
    case 'keel0': field(130,5500);break;
    case 'keel1':
      var wide=Math.abs(sn)>Math.abs(cs);wall(wide?165:18,wide?18:165,80,8000);break;
    case 'keel2': p.hull=now+5500;break;
    case 'keel3': field(145,2500,true);break;
    case 'moth0': field(190,4000);break;
    case 'moth1': field(140,5500);break;
    case 'moth2': field(75,1800,true); shove(s,p,a,180);moved();break;
    case 'moth3': field(250,6000);break;
    case 'zero0': s.sm.push({team:p.t,x:x,y:y,z:flAt(s,x,y,pz),r:95,end:now+7000,hold:now+HOLD,hung:[]});break;
    case 'zero1': p.debt=now+3000;p.owe=[];break;
    case 'zero2': var mark=swapMark(s,p,now); if(mark){(s.swp=s.swp||[]).push({a:id,b:mark,at:now+SWAP_MS}); swapNews(s,0,id,mark);} break;
    case 'ordo0': field(KNEEL_R,KNEEL_IN+500); (s.dl=s.dl||[]).push({at:now+KNEEL_IN,k:'kneel',x:x,y:y,z:flAt(s,x,y,pz),r:KNEEL_R,by:id,team:p.t}); break;
    case 'ordo1': domeOff(s,id); field(DOME_R,3000,true).to=id; break;
    case 'ordo2': field(FORGET_FAR,FORGET_IN+500,true); (s.dl=s.dl||[]).push({at:now+FORGET_IN,k:'forget',x:p.x,y:p.y,z:pz,a:a,r:FORGET_FAR,by:id,team:p.t}); break;
    case 'ordo3': // 왕좌는 사람이 설 수 있는 자리에만
      while(d>0 && inWall(s,p.x+d*cs,p.y+d*sn,18,pz)) d-=10; d=Math.max(0,d); x=Math.round(p.x+d*cs); y=Math.round(p.y+d*sn);
      s.ob=(s.ob||[]).filter(function(o){return o.k!=='throne'||o.by!==id;});
      s.ob.push({id:++s.seq,k:'throne',x:x,y:y,z:flAt(s,x,y,pz),x2:0,y2:0,team:p.t,by:id,at:now,end:now+THRONE_MS,hp:THRONE_HP,a:a}); cast.v[4]=x; cast.v[5]=y; break;
    case 'zero3': if(s.open)shutWalls(s,now); var ox=Math.round(p.x),oy=Math.round(p.y);s.open={r:[ox-OPEN_R,oy-OPEN_R,ox+OPEN_R,oy+OPEN_R],at:now+1000,end:now+4000,on:0};break;
    case 'haru0': // 신발 끈: 겨눈 자리에 가로로. 벽을 만나면 거기까지
      var reach=function(q){for(var n=0;n<60&&clear(s,x,y,x-sn*q*(n+10),y+cs*q*(n+10),pz+12,pz+12);n+=10);return n;}, l0=reach(-1), l1=reach(1);
      x=Math.round(x-sn*(l1-l0)/2); y=Math.round(y+cs*(l1-l0)/2); field(Math.max(20,(l0+l1)/2),20000); break;
    case 'haru1': var door=knockAt(s,p); if(door){(s.knk=s.knk||[]).push({a:id,x:p.x,y:p.y,to:door.to,at:now+KNOCK_MS}); cast.v[4]=Math.round(door.x);cast.v[5]=Math.round(door.y); haruNews(s,'knock',pz,[0,id,Math.round(door.x),Math.round(door.y),Math.round(door.to[0]),Math.round(door.to[1]),Math.round(door.to[2])]);} break;
    case 'haru2': p.ndl=1; p.jammed=Math.max(p.jammed||0,now+NEEDLE_MS); s.end+=NEEDLE_MS; s.hold={by:id,end:now+NEEDLE_MS}; break;
    case 'haru3': s.song={by:id,t:p.t,at:now+3000,end:now+5000,hit:[]}; break;
    case 'ferro0': var bent=swapMark(s,p,now); if(bent){s.pl[bent].coil=now+3000;tell([s.pl[bent]]);cast.v[4]=Math.round(s.pl[bent].x);cast.v[5]=Math.round(s.pl[bent].y);} break;
    case 'ferro1': field(YANK_R,YANK_MS+500);break;
    case 'ferro2': p.plateT=now+PLATE_MS;break;
    case 'ferro3': // 벽은 가로세로로만 설 수 있어, 바라보는 쪽에 가까운 축을 따라 선다. 벽을 만나면 거기까지만
      var ax=Math.abs(cs)>=Math.abs(sn),reach=function(u,v,n){for(var d=0;d<n&&clear(s,x,y,x+u*(d+10),y+v*(d+10),pz+30,pz+30)&&!inWall(s,x+u*(d+10),y+v*(d+10),4,pz);d+=10);return d;};
      var X0=reach(-1,0,ax?150:100),X1=reach(1,0,ax?150:100),Y0=reach(0,-1,ax?100:150),Y1=reach(0,1,ax?100:150);
      var cx=Math.round(ax?x:x+(X1-X0)/2),cy=Math.round(ax?y+(Y1-Y0)/2:y),jaw=field(150,BITE_MS+400);
      jaw.x=cx;jaw.y=cy;jaw.to=[x-X0,y-Y0,X0+X1,Y0+Y1,ax?1:0];break;
    case 'sumbi0': var hook=swapMark(s,p,now); if(hook){s.flo=(s.flo||[]).filter(function(o){return o.a!==hook;}); s.flo.push({a:hook,by:id,t:p.t,end:now+BUOY_MS}); cast.v[4]=Math.round(s.pl[hook].x);cast.v[5]=Math.round(s.pl[hook].y);cast.v.push(hook);} break;
    case 'sumbi1': p.dive=now+DIVE_MS; p.jammed=Math.max(p.jammed||0,p.dive); p.brn=0; break;
    case 'sumbi2': field(100,5000); break;
    case 'sumbi3': s.tide={by:id,t:p.t,x:x,y:y,z:flAt(s,x,y,pz),r:TIDE_R,at:now+1000,end:now+7000}; break;
    case 'simji0': var mouth=aimSpot(s,p,range,18), dug=field(TUN_R,TUN_LIFE,true); dug.x=Math.round(p.x); dug.y=Math.round(p.y); dug.to=mouth; cast.v[4]=mouth[0]; cast.v[5]=mouth[1]; if(p.bot)tunGo(s,id,p,dug,now); break;
    case 'simji1': tell(friends.filter(function(m){return on(s,m,{x:p.x,y:p.y,z:pz},GRAB_R);})).forEach(function(m){m.grab=now+GRAB_MS;ungrip(s,m,now);}); break;
    case 'simji2': s.roll=(s.roll||[]).filter(function(o){return o.t!==p.t;}); s.roll.push({t:p.t,end:now+ROLL_MS}); tell(friends); break;
    case 'dan0': field(60,PARRY_MS,true).to=id; p.jammed=Math.max(p.jammed||0,now+PARRY_MS); break;
    case 'dan1': // 허공의 칼자국: 바로 앞에 가로로. 하나만 남는다
      s.tools=(s.tools||[]).filter(function(z){return z.key!=='dan1'||z.by!==id;}); var ahead=rush(s,p,a,60), slit=field(SLIT_R,SLIT_MS,true); slit.x=cast.v[4]=Math.round(p.x+cs*ahead); slit.y=cast.v[5]=Math.round(p.y+sn*ahead); slit.hit={}; slit.at={}; break;
    case 'dan2': var back=cutOf(s,p,now); if(back){haruNews(s,'dash',pz,[id,Math.round(p.x),Math.round(p.y),back.x,back.y]); s.tools=s.tools.filter(function(z){return z!==back;}); moveTo(p,[back.x,back.y,flAt(s,back.x,back.y,back.z)]); moved();} break;
    case 'dan3': var len=rush(s,p,a,ONE_FAR), one=field(len,ONE_CUT+500,true); one.x=Math.round(p.x); one.y=Math.round(p.y); one.to=[Math.round(p.x+cs*len),Math.round(p.y+sn*len)]; cast.v[4]=one.to[0]; cast.v[5]=one.to[1]; p.jammed=Math.max(p.jammed||0,now+ONE_CUT); break;
    case 'geumeum0': var mate=stepMate(s,p); if(mate){field(30,STEP_MS+300,true).to=[mate]; p.jammed=Math.max(p.jammed||0,now+STEP_MS);} break;
    case 'geumeum1': s.tools=(s.tools||[]).filter(function(z){return z.key!=='geumeum1'||z.by!==id;}); var shade=field(16,SHADE_MS,true); shade.x=Math.round(p.x); shade.y=Math.round(p.y); shade.to=[++s.seq,1,'geumeum']; break;
    case 'geumeum2': var face=fallen(s,1-p.t).sort(function(l,r){return dist(s.pl[l])-dist(s.pl[r]);})[0]; if(face){maskOff(s,id); field(20,MASK_MS,true).to=[face]; cast.v.push(face);} break;
    case 'geumeum3': s.tools=s.tools||[]; raise(s,id,p,now).forEach(function(k){cast.v.push(k);}); break;
    case 'kael0': field(MOON_R,MOON_MS,true).to=[5]; break;
    case 'kael1': field(MOON_D,ORB_MS,true).to=[0]; break;
    case 'kael2': var held=swapMark(s,p,now); if(held){field(20,RING_MS,true).to=[held]; cast.v[4]=Math.round(s.pl[held].x); cast.v[5]=Math.round(s.pl[held].y); cast.v.push(held);} break;
    case 'kael3': var dusk=field(DUSK_R,DUSK_MS,true); dusk.x=Math.round(p.x); dusk.y=Math.round(p.y); break;
    case 'justia0': case 'justia3': var tied=swapMark(s,p,now); if(tied){var bond=field(k?40:20,k?COURT_WARN+400:WEIGH_MS+400,true); bond.to=[tied]; if(k){bond.x=(p.x+s.pl[tied].x)/2; bond.y=(p.y+s.pl[tied].y)/2;} cast.v[4]=Math.round(s.pl[tied].x); cast.v[5]=Math.round(s.pl[tied].y); cast.v.push(tied);} break;
    case 'justia1': s.tools=(s.tools||[]).filter(function(z){return z.key!=='justia1'||z.by!==id;}); var law=field(LAW_R,LAW_WARN+LAW_MS); law.to=[[0,1,2].indexOf(pick)>0?pick:0]; law.see={}; break;
    case 'justia2': field(20,PENAL_MS,true).to=id; break;
    case 'ieum0': s.tools=(s.tools||[]).filter(function(z){return z.key!=='ieum0'||z.by!==id;}); var ga=p.bot?gateBot(s,p):[gateAt(s,p,'ieum0').at]; doorPut(s,p,field(0,GATE_WAIT,true),ga,now); cast.v[4]=ga[0][0]; cast.v[5]=ga[0][1]; if(p.bot){p.fs=now+GATE_WARN+300;p.fm=.05;} break;
    case 'ieum1': s.tools=(s.tools||[]).filter(function(z){return z.key!=='ieum1'||z.by!==id;}); var gw=gateAt(s,p,'ieum1'); doorPut(s,p,field(0,1,true),[gw.at,gw.to],now); cast.v[4]=gw.at[0]; cast.v[5]=gw.at[1]; break;
    case 'ieum2': field(FALL_R,FALL_WARN+FALL_MS+300).to=[]; break;
    case 'ieum3': s.tools=(s.tools||[]).filter(function(z){return z.key!=='ieum3'||z.by!==id;}); var gb=gateBig(s,p,pick); doorPut(s,p,field(0,1,true),gb,now); cast.v[4]=gb[1][0]; cast.v[5]=gb[1][1]; break;
    case 'tempo0': var bt=field(20,1200,true); bt.to=[1]; bt.last=now; if(p.bot)p.flow=now+1500; break; // shortcut: 봇은 대시 대신 잠깐 빨라진다
    case 'tempo1': var fan=swapMark(s,p,now); if(fan){field(20,GAZE_MS,true).to=[fan]; cast.v[4]=Math.round(s.pl[fan].x); cast.v[5]=Math.round(s.pl[fan].y); cast.v.push(fan);} break;
    case 'tempo2': field(MUTE_R,MUTE_MS,true); break;
    case 'tempo3': var show=field(SHOW_R,SHOW_IN+2*SHOW_GAP+SHOW_R/SHOW_V+SHOW_LATE+300,true); show.air={}; show.low={}; show.done={}; break;
    case 'volto0': var doll=putDoll(s,id,p,'volto0',a,range,DOLL_MS,now); cast.v[4]=doll.x; cast.v[5]=doll.y; if(p.bot)eyeIn(s,id,p,doll,EYE_MS,now); break; // shortcut: 봇은 세우자마자 눈을 옮긴다
    case 'volto1': voltoSwap(s,id,p,now); moved(); break;
    case 'volto2': s.tools=(s.tools||[]).filter(function(z){return z.key!=='volto2'||z.by!==id;}); var mine=eyed(s,p), bells=field(BELL_R,BELL_MS,true); if(mine){bells.x=mine.x; bells.y=mine.y; bells.z=mine.z;} bells.x=Math.round(bells.x); bells.y=Math.round(bells.y); bells.hit={}; break; // 조종 중이면 두고 온 몸 둘레에
    case 'volto3': s.tools=(s.tools||[]).filter(function(z){return z.key!=='volto0'||z.by!==id;}); [-.5,.5].forEach(function(o){putDoll(s,id,p,'volto3',a+o,150,CALL_MS,now);}); eyeIn(s,id,p,putDoll(s,id,p,'volto0',a,170,DOLL_MS,now),CALL_MS,now); break;
    case 'peony0': mine1(s,id,key); var kin=mateMark(s,p); field(20,CRANE_MS,true).to=[kin]; cast.v.push(kin); break;
    case 'peony1': var memo=swapMark(s,p,now); if(memo){var nt=field(NOTE_R,NOTE_MS+400,true); nt.to=[memo]; nt.last=now; cast.v[4]=Math.round(s.pl[memo].x); cast.v[5]=Math.round(s.pl[memo].y); cast.v.push(memo);} break;
    case 'peony2': field(20,THIN_MS,true); break;
    case 'tundra0': mine1(s,id,key); field(ICEP_R,ICEP_MS,true).to=[id,ICEP_N]; break;
    case 'tundra1': mine1(s,id,key); field(20,CHILL_ARM,true); break;
    case 'tundra2': var snow=field(45,BALL_FAR/BALL_V+300,true); snow.to=[Math.max(20,rush(s,p,a,BALL_FAR))]; snow.hit={}; break;
    case 'tundra3': field(AGE_R,AGE_WARN+AGE_MS,true).hit={}; break;
    case 'lumen0': mine1(s,id,key); field(13,PRISM_MS).to=[PRISM_N]; break;
    case 'lumen1': field(20,BEND_MS,true); break;
    case 'lumen3': var ray=field(RAY_W,RAY_WARN+500,true); ray.to=rayPath(s,p); p.jammed=now+RAY_WARN; break;
    case 'mint0': field(20,CLIMB_MS,true); p.hop=now+CLIMB_MS+300; if(p.bot)p.flow=now+3000; break; // shortcut: 봇은 벽을 타는 대신 잠깐 빨라진다
    case 'mint1': field(24,BOX_MS); break;
    case 'mint2': field(20,TRICK_MS,true); break;
    case 'mint3': p.flow=now+LAP_MS; field(20,LAP_MS,true).to=[Math.round(p.x),Math.round(p.y)]; break;
    case 'vega0': var arc=field(20,5000,true), tip=starFly(s,p.x,p.y,p.a,ARC_FAR,arc.z); arc.to=[Math.round(p.x),Math.round(p.y)].concat(tip); arc.hit=[]; cast.v[4]=tip[0]; cast.v[5]=tip[1]; break;
    case 'vega1': var tag=swapMark(s,p,now); if(tag){field(20,STAR_MS,true).to=[tag]; cast.v[4]=Math.round(s.pl[tag].x); cast.v[5]=Math.round(s.pl[tag].y); cast.v.push(tag);} break;
    case 'vega2': field(TRI_R,TRI_WARN+TRI_MS).to=[0,1,2].reduce(function(o,i){return o.concat(Math.round(x+Math.cos(a+i*Math.PI*2/3)*TRI_R),Math.round(y+Math.sin(a+i*Math.PI*2/3)*TRI_R));},[]); break;
    case 'rivet0': field(FIST_FAR,FIST_WAIT+350,true); break;
    case 'rivet1': var pal2=mateMark(s,p); field(20,ROPE_MS+400,true).to=[pal2]; cast.v[4]=Math.round(s.pl[pal2].x); cast.v[5]=Math.round(s.pl[pal2].y); cast.v.push(pal2); break;
    case 'rivet2': var kitb=field(30,PATCH_MS); kitb.to=[PATCH_N]; kitb.hit={}; break;
    case 'rivet3': var pal3=mateMark(s,p), hurtQ=s.pl[pal3]; field(20,WRAP_MS,true).to=[pal3,hurtQ.hp]; pinned(hurtQ,now); cast.v[4]=Math.round(hurtQ.x); cast.v[5]=Math.round(hurtQ.y); cast.v.push(pal3); break;
    case 'morrow0': field(BROLLY_R,BROLLY_MS,true); break;
    case 'morrow1': var who1=mateMark(s,p); field(20,JOT_MS+400,true).to=[who1,s.pl[who1].hp]; cast.v.push(who1); break;
    case 'morrow2': var late=swapMark(s,p,now), lq=s.pl[late]; if(!lq)break; lq.kitCD=[0,1,2].map(function(i){return Math.max(now,(lq.kitCD||[])[i]||0)+LATE_MS;}); lq.cdS=[0,1,2].map(function(i){return Math.max(now,(lq.cdS||[])[i]||0)+LATE_MS;}); lq.sil=Math.max(lq.sil||0,now+LATE_MS); lq.silAt=now; cast.v[4]=Math.round(lq.x); cast.v[5]=Math.round(lq.y); cast.v.push(late); haruNews(s,'late',lq.z||0,[late,Math.round(lq.x),Math.round(lq.y)]); break;
    case 'morrow3': field(TRUCE_R,TRUCE_WARN+TRUCE_MS).to=[]; break;
    case 'echo0': field(20,AGAIN_MS,true); break;
    case 'echo1': var re=mateMark(s,p), rq=s.pl[re], rk=rq.lastK&&rq.lastK[0]; if(rk==null||!rq.sk)break; rq.sk[rk]=Math.min(3,rq.sk[rk]+1); (rq.kitCD||(rq.kitCD=[]))[twinK(rq,rk)]=0; rq.lastK=null; cast.v.push(re); haruNews(s,'redo',rq.z||0,[re,rk,Math.round(rq.x),Math.round(rq.y)]); break;
    case 'echo2': haruNews(s,'heads',p.z||0,[id,enemies.filter(function(m){return !m.fly&&near(m,p.x,p.y,HEADS_R);}).length,Math.round(p.x),Math.round(p.y)]); break;
    case 'echo3': field(20,ENCORE_WAIT+400,true).to=encoreOf(s,p.t,now); break;
    case 'palette0': field(PUD_R,PUD_MS+PUD_BUFF).to=[[1,2].indexOf(pick)<0?0:pick]; break;
    case 'palette1': var dab=swapMark(s,p,now); if(dab){field(20,DAB_MS,true).to=[dab]; cast.v[4]=Math.round(s.pl[dab].x); cast.v[5]=Math.round(s.pl[dab].y); cast.v.push(dab);} break;
    case 'palette2': field(20,SPLAT_MS,true); break;
    case 'palette3': field(20,WANE_MS,true); break;
    case 'rift0': mine1(s,id,key); var hand=field(16,HAND_MS,true), hu=1; while(hu>0&&!clear(s,p.x,p.y,p.x+(cs*44+sn*18)*hu*1.3,p.y+(sn*44-cs*18)*hu*1.3,pz+34,pz+34))hu-=.25; hand.x=Math.round(p.x+(cs*44+sn*18)*hu); hand.y=Math.round(p.y+(sn*44-cs*18)*hu); cast.v[4]=hand.x; cast.v[5]=hand.y; break; // 내 앞 왼쪽. 벽이 가까우면 그만큼 당긴다
    case 'rift1': field(20,SCAT_MS,true); break;
    case 'rift2': field(20,FLOAT_MS,true); break;
    case 'rift3': field(ALLSCAT_R,ALLSCAT_MS,true).to=tell(friends.filter(function(m){return !m.fly&&on(s,m,p,ALLSCAT_R);})).map(function(m){return idOf(s,m);}); break;
    case 'solene0': mine1(s,id,key); field(SUNF_R,SUNF_MS).to=[-9]; break;
    case 'solene3': field(20,FOCUS_MS,true).to=[0,'']; if(p.bot)p.nf=now+FOCUS_NEED+400; break; // 봇은 볕을 모으는 동안 쏘지 않는다
    case 'solene2': var hz=field(HEAT_R,HEAT_MS); hz.to=[]; hz.hot={}; break;
    case 'solene1': field(PILLAR_R,PILLAR_WARN+PILLAR_MS).d=d; break;
    case 'nix0': var jq=swapMark(s,p,now), jm=s.pl[jq]; if(!jm)break; field(20,JELLY_MS,true).to=[jq]; jm.numb=now+JELLY_MS; if(jm.bot)jm.nf=Math.max(jm.nf||0,now+JELLY_MS/3); cast.v[4]=Math.round(jm.x); cast.v[5]=Math.round(jm.y); cast.v.push(jq); break; // 봇은 장전을 안 하므로 잠깐 못 쏘게 한다
    case 'nix1': field(20,HANG_MS,true); p.hop=now+HANG_MS+300; break;
    case 'nix2': field(SHOCK_R,SHOCK_MS).to=tell(enemies.filter(function(m){return !m.fly&&on(s,m,{x:x,y:y,z:pz},SHOCK_R)&&clear(s,x,y,m.x,m.y,pz+30,(m.z||0)+30);})).map(function(m){return idOf(s,m);}); break;
    case 'nix3': var bloom=field(SWARM_FAR,SWARM_MS,true); bloom.to=[(1<<SWARM_N)-1]; for(var j3=0;j3<SWARM_N;j3++){var ja=p.a+jellyTurn(j3),jd=0; while(jd<SWARM_FAR&&clear(s,p.x,p.y,p.x+Math.cos(ja)*(jd+20),p.y+Math.sin(ja)*(jd+20),pz+30,pz+30))jd+=10; bloom.to.push(jd);} break;
    case 'vanta0': var gl=[-1,1].map(function(q){for(var n=0;n<GLASS_W&&clear(s,x,y,x-sn*q*(n+15),y+cs*q*(n+15),pz+30,pz+30);n+=15);return n;}); x=Math.round(x-sn*(gl[1]-gl[0])/2); y=Math.round(y+cs*(gl[1]-gl[0])/2); field(Math.max(30,(gl[0]+gl[1])/2),GLASS_MS).to=[INK_HP]; break;
    case 'vanta1': field(20,TRACE_MS,true); break;
    case 'vanta2': field(THIEF_R,THIEF_MS,true).to=[0]; break;
    case 'vanta3': field(DARK_R,DARK_MS,true); break;
    case 'ciel0': case 'ciel3': var prey=swapMark(s,p,now), pq=s.pl[prey]; if(!pq)break; var fly=BIRD_WAIT+Math.round(dist(pq)/BIRD_V); field(20,fly+500,true).to=[prey,fly]; cast.v[4]=Math.round(pq.x); cast.v[5]=Math.round(pq.y); break;
    case 'ciel1': mine1(s,id,key); field(BACK_R,BACK_MS,true).to=[]; break;
    case 'ciel2': mine1(s,id,key); field(20,FEATHER_MS); break;
    case 'anchor0': d=Math.min(d,60); x=Math.round(p.x+d*cs); y=Math.round(p.y+d*sn); mine1(s,id,key); var ew=Math.abs(cs)>=Math.abs(sn), had=s.br.length; wall(ew?12:BOARD_W*2,ew?BOARD_W*2:12,BOARD_HP,PLANK_MS); if(s.br.length===had)break;
      var board=field(BOARD_W,PLANK_MS); board.a=ew?(cs>0?0:Math.PI):(sn>0?Math.PI/2:-Math.PI/2); board.to=[0,s.br[had].id]; break;
    case 'anchor1': case 'anchor2': var pal=mateMark(s,p); mine1(s,id,key); field(20,k===1?BACKS_MS:THUMB_MS,true).to=[pal]; cast.v.push(pal); break;
    case 'anchor3': d=Math.min(d,40); x=Math.round(p.x+d*cs); y=Math.round(p.y+d*sn); mine1(s,id,key); field(PUSH_W,PUSH_MS).to=[PUSH_HP]; break;
    case 'haven0': case 'haven2': var care=mateMark(s,p); s.tools=(s.tools||[]).filter(function(z){return z.key!==key||z.by!==id&&z.to[0]!==care;}); field(20,k?STANCH_MS*2:LAMP_MS,true).to=k?[care,0,0]:[care]; cast.v.push(care); break;
    case 'haven1': field(20,CHECK_MS,true); break;
    case 'haven3': field(CODE_R,CODE_MS,true).to=tell(friends.filter(function(m){return !m.fly&&on(s,m,p,CODE_R);})).map(function(m){return idOf(s,m);}); break;
    case 'hanul0': mine1(s,id,key); var up=pick&&num(pick.p)?clamp(pick.p,-1.3,1.3):bowUp(d), pw=pick&&num(pick.k)?clamp(pick.k,0,1):0, gm=GEO[s.map], z0=p.z||0, run=gm.arrowRun(gm,walls(s),gm.boxes&&boxes(s,gm),s.br.filter(function(b){return !b.fake;}).map(function(b){return [b.r[0],b.r[1],b.r[2],b.r[3],b.z||0];}),p.x,p.y,z0,a,up,pw), ar=field(20,WAIL_MS+run.ms);
      ar.x=run.x; ar.y=run.y; ar.z=run.z; ar.fly=run.ms; ar.to=[0,run.ms,Math.round(p.x),Math.round(p.y),Math.round(z0),+up.toFixed(2),0,Math.round(420+160*pw)]; cast.v[4]=run.x; cast.v[5]=run.y;
      var mg=toolOf(s,id,'hanul5',now), mq=mg&&now-mg.start>=mg.to[1]&&s.pl[mg.to[0]]; if(mq&&mq.al&&(mq.x-p.x)*cs+(mq.y-p.y)*sn>dist(mq)*MAG_COS){mg.end=now; ar.fly=Math.round(Math.max(250,dist(mq)/ARROW_V)); ar.end=now+ar.fly+WAIL_MS; ar.x=mq.x; ar.y=mq.y; ar.z=mq.gz||0; ar.to=[0,ar.fly].concat(ar.to.slice(2,6),[mg.to[0],Math.round(dist(mq))]);} break; // 활로 쏜 화살은 날아가 꽂힌 뒤부터 5초. 까치가 앉은 적이 앞쪽 60도 안에 있으면 그 적에게 휘어 들고 까치는 날아간다
    case 'hanul2': var aim2=pick&&num(pick.p)?clamp(pick.p,-1.3,1.3):0, fst=pairShot(s,p,aim2,now), pr; if(p.bot&&fst)aim2=Math.atan(((fst.z||0)-14-(p.z||0))/(dist(fst)||1)); if(fst){pr=field(PAIR_R,PAIR_WAIT+400); pr.x=Math.round(fst.x); pr.y=Math.round(fst.y); pr.z=fst.gz||0; hurt(s,p,fst,PAIR_DMG,'hanul','body',now,1); cast.v[4]=pr.x; cast.v[5]=pr.y;}
      else {d=PAIR_FAR; while(d>20&&!clear(s,p.x,p.y,p.x+d*cs,p.y+d*sn,(p.z||0)+44,(p.z||0)+44+Math.tan(aim2)*d))d-=20; cast.v[4]=Math.round(p.x+d*cs); cast.v[5]=Math.round(p.y+d*sn);} break; // 안 맞으면 둘째 화살도 없다
    case 'hanul3': field(TAE_R,TAE_MS,true); break;
    case 'hanul4': cast.v[4]=Math.round(p.x+cs*GUST_D); cast.v[5]=Math.round(p.y+sn*GUST_D); break; // 바람 타기: 움직임은 화면이 하고(돌진과 같다) 여기서는 바람이 부는 쪽만 알린다
    case 'hanul5': mine1(s,id,key); var aim5=pick&&num(pick.p)?clamp(pick.p,-1.3,1.3):0, prey5=pairShot(s,p,aim5,now,MAG_W), z5=(p.z||0)+44, bird=field(20,0); d=PAIR_FAR; if(!prey5)while(d>20&&!clear(s,p.x,p.y,p.x+d*cs,p.y+d*sn,z5,z5+Math.tan(aim5)*d))d-=20;
      bird.x=prey5?prey5.x:Math.round(p.x+d*cs); bird.y=prey5?prey5.y:Math.round(p.y+d*sn); bird.z=prey5?prey5.gz||0:pz; bird.to=[prey5?idOf(s,prey5):'',Math.round(Math.max(150,(prey5?dist(prey5):d)/MAG_V)),Math.round(p.x),Math.round(p.y),Math.round(z5),+aim5.toFixed(2)]; bird.end=now+bird.to[1]+(prey5?MAG_MS:0); cast.v[4]=Math.round(bird.x); cast.v[5]=Math.round(bird.y); break; // 까치 표식: 맞은 적의 머리에 4초 앉는다
    case 'vega3': for(var h=0;h<3;h++){var st=field(20,HUNT_WAIT+HUNT_MS,true); st.n=h; st.to=[]; st.last=now;} break;
    case 'corvin0': case 'corvin3': var prey=swapMark(s,p,now); if(prey){field(20,LOOT_MS[k]+400,true).to=[prey]; cast.v[4]=Math.round(s.pl[prey].x); cast.v[5]=Math.round(s.pl[prey].y); cast.v.push(prey);} break;
    case 'corvin2': s.tools=(s.tools||[]).filter(function(z){return z.key!=='corvin2'||z.by!==id;}); var bg=pick&&gunIn(p,false)||(pick?gunIn(p,true):[p.w,p.wk]); field(BAIT_R,BAIT_MS).to=[bg[0],gunSkin(p,bg)]; break; // 든 총과 스킨 그대로. pick = 칼을 들고 있음: 주무기, 없으면 권총
    case 'simji3': var sink=holeSpot(s,x,y); if(sink){s.hole={by:id,t:p.t,x:sink[0],y:sink[1],r:sink[2],at:now+HOLE_WARN,end:now+HOLE_WARN+HOLE_MS}; cast.v[4]=sink[0]; cast.v[5]=sink[1];} break;
  }
  mixKit(s,id,p,key,cast.v,pz,now);
}
// ---- 스킬 합체 ---- 같은 편 두 사람의 스킬이 만나면 새 효과가 터진다. 속성 스무 개가 둘씩 짝이고(짝은 언제나 e ^ 1), 합체 열 개는 하는 일이 저마다 다르다. 적에게만 걸리고, 수호의 빛은 우리 편만 돕는다
// 새 캐릭터는 MIX에 속성 하나를 더한다(재혁: 한 명에 하나): Q, E, C, X 차례로 0 불 1 바람, 2 물 3 번개, 4 결정 5 충격, 6 중력 7 칼날, 8 빛 9 그림자, a 연막 b 탐지, c 줄 d 끈끈이, e 시간 f 공간, g 치유 h 보호, i 가짜 j 메아리, - 없음(src/combo.js의 MIX와 같다)
var MIX = { ember: '00-0', fuse: '00-0', howser: '0--0', gard: '-1--', pleat: '-1--', hanul: '1---', mist: '2222', keel: '---2', sumbi: '--22', bolt: '3--3', spark: '3--3', nix: '--3-',
  frost: '4444', tundra: '---4', kiln: '4---', iron: '-5--', rivet: '5---', anchor: '5---', grav: '6--6', kael: '--6-', tally: '6---', dan: '-7--', vega: '7---', ferro: '-7--',
  arc: '88-8', lumen: '--8-', solene: '88--', veil: '--9-', geumeum: '-9--', vanta: '9--9', haze: 'aa-a', zero: 'a---', moth: '-a--', sona: 'bb--', scout: 'bb--', hawk: 'b---',
  warden: '-c--', haru: 'c---', spindle: '--c-', ink: '-d--', palette: 'd---', ratchet: '-d--', blink: '--ee', tempo: 'e---', morrow: '-e--', ieum: 'f-f-', rift: '---f', simji: 'f---',
  lumi: 'gg--', haven: 'g---', mint: '-g--', ordo: '-h--', peony: 'h---', justia: '--h-', mirror: 'i--i', volto: 'i--i', corvin: '--i-', ciel: '--i-', nacre: '--j-', echo: 'j---', chime: 'j---' };
var MIX_MS = 8000, MIX_FAR = 320, WHIRL_V = 25, WHIRL_FAR = 350, WHIRL_DMG = 7, WHIRL_PULL = 15, POOL_DMG = 4; // MIX_MS: 짝을 기다리는 시간. WHIRL_V: 0.5초에 나아가는 거리(걷는 사람보다 느리다)
var SHARD_WAIT = 700, SHARD_DMG = [38, 18], BLADE_WAIT = 500, BLADE_DMG = 25, NOON_WAIT = 600, NOON_MS = 2000, FOG_WAIT = 1200, NET_WAIT = 600, NET_MS = 2000, NET_JAM = 1000, LOOP_BACK = 2000, LOOP_JAM = 1000, AEGIS_HP = 6, AEGIS_AR = 20, LEGION_MARK = 2500; // *_WAIT: 터지기 전에 피할 틈
var SPREAD_WAIT = 500, SPREAD_MS = 3000, SPREAD_DMG = 6, SPREAD_FAR = 150, SEEK_GAP = 1000, SEEK_DMG = 12, CWALL_HALF = 80, CWALL_HP = 400, CWALL_BACK = .5, CWALL_THRU = .6, QUAKE_AT = [600, 1500, 2400], QUAKE_MS = 600, QUAKE_DMG = 16, MIRE_WAIT = 500, EDGE_DMG = 22, EDGE_N = 2, VIGIL_HP = 30, SURGE_WAIT = 500, SURGE_V = .34, SURGE_DMG = 28, SURGE_JAM = 1000, BOND_WAIT = 500, BOND_K = .6;
// 합체하는 속성의 짝 [앞, 뒤]. 속성마다 정확히 두 번 나온다(재혁 2027-01-01: 모든 캐릭터가 할 수 있는 합체 수가 같게). src/combo.js의 MIX_PAIR와 같다
var MIX_PAIR = [[0, 1], [2, 3], [4, 5], [6, 7], [8, 9], [10, 11], [12, 13], [14, 15], [16, 17], [18, 19], [0, 13], [3, 11], [4, 17], [5, 19], [6, 14], [7, 9], [8, 16], [10, 18], [2, 1], [12, 15]];
function mixK(e, f) { for (var k = 0; k < MIX_PAIR.length; k++) if (MIX_PAIR[k][0] === e && MIX_PAIR[k][1] === f || MIX_PAIR[k][0] === f && MIX_PAIR[k][1] === e) return k; return -1; } // 두 속성이 만나면 몇 번째 합체인가
function mixMate(m, e) { return MIX_PAIR.some(function (q) { return q[0] === e && mixHas(m, q[1]) || q[1] === e && mixHas(m, q[0]); }); } // 이 사람이 속성 e와 합칠 수 있는가
// 합체 스무 개: [이름, 반지름, 지속]. 순서는 MIX_PAIR의 차례. 화면은 src/combo.js의 MIX_K
var MIX_TOOL = [['whirl', 110, 5000], ['shock', 150, 5000], ['shard', 240, 1300], ['blade', 120, 5000], ['noon', 420, 1200], ['fog', 130, 4500], ['net', 160, 3000], ['loop', 150, 6000], ['aegis', 170, 5000], ['legion', 450, 5000],
  ['spread', 120, 7000], ['seek', 260, 5200], ['cwall', 80, 3000], ['quake', 300, 3100], ['mire', 190, 5000], ['edge', 220, 7000], ['vigil', 180, 6000], ['mirage', 200, 5000], ['surge', 130, 2700], ['bond', 300, 5500]];
// 스킬이 닿는 자리: [넓이, 모양(0 겨눈 자리, 1 선 곳에서 앞으로 MIX_FAR까지, 2 선 자리, 3 선 곳에서 겨눈 곳까지)]. 던지는 자리를 화면이 정하는 예전 캐릭터는 저마다의 신호에서 mixAt을 바로 부른다(MIX_EV)
var MIX_KIT = { bolt0: [60, 1], gard1: [80, 1], pleat1: [100, 1], hanul4: [60, 1], mist0: [110, 0], mist1: [50, 3], mist2: [160, 0], mist3: [1e4, 2], keel3: [130, 1], sumbi2: [100, 0], sumbi3: [320, 0], nix2: [120, 0], bolt3: [110, 2],
  tundra3: [260, 2], kiln0: [130, 0], iron1: [60, 1], rivet0: [90, 1], anchor0: [90, 0], kael2: [60, 0], tally0: [200, 2], dan1: [100, 0], vega0: [60, 3], ferro1: [70, 0],
  lumen2: [110, 0], solene0: [120, 0], solene1: [60, 0], veil2: [70, 1], geumeum1: [90, 2], vanta0: [100, 0], vanta3: [260, 2], zero0: [95, 0], moth1: [140, 0], hawk0: [120, 2],
  haru0: [100, 0], spindle2: [60, 3], ink1: [95, 0], palette0: [100, 0], ratchet1: [125, 0], blink2: [70, 1], blink3: [260, 2], tempo0: [80, 1], morrow1: [150, 2], ieum0: [80, 0], ieum2: [90, 0], rift3: [220, 2], simji0: [70, 3],
  haven0: [150, 2], mint1: [90, 0], ordo1: [150, 2], peony0: [150, 2], justia2: [150, 2], mirror0: [60, 1], mirror3: [100, 1], volto0: [80, 0], volto3: [120, 1], corvin2: [90, 0], ciel2: [90, 0], nacre2: [150, 0], echo0: [150, 2], chime0: [200, 0] };
var MIX_EV = { arc: { flash: 120 }, frost: { wall: 90, zone: 0, 'aoe:root': 110 }, grav: { 'aoe:pull': 160, 'aoe:crush': 220 }, haze: { smoke: 0 }, sona: { rv: 220, 'put:sensor': 110 }, scout: { rv: 160, 'put:sensor': 110 }, warden: { 'put:wire': 60 }, lumi: { beam: 120, give: 120 } }; // 0은 신호에 적힌 크기
var MIX_SIG = { flash: 1, wall: 1, zone: 1, aoe: 1, smoke: 1, rv: 1, put: 1, beam: 1, give: 1 };
function mixOf(c, k) { var e = MIX[c] ? parseInt(MIX[c][k], 36) : NaN; return e >= 0 ? e : -1; }
function mixHas(p, e) { return (MIX[p.c] || '').indexOf(e.toString(36)) >= 0 || p.c === 'corvin' && !!p.loot && mixOf(p.loot[0], p.loot[1]) === e; }
function mixAt(s, id, e, a, b, z, r, now) { // 속성이 a에서 b까지 지나갔다. 우리 편의 짝이 남아 있으면 그 자리에서 합체하고, 없으면 자국을 남긴다
  var p = s.pl[id]; if (!p || p.t == null || e < 0 || p.mixT > now || !teamOf(s, p.t).some(function (m) { return m !== p && mixMate(m, e); })) return;
  var mine = { key: 'el', by: id, t: p.t, x: Math.round(a[0]), y: Math.round(a[1]), z: z || 0, a: 0, r: r, start: now, end: now + MIX_MS, to: [e, Math.round(b[0]), Math.round(b[1])] }, best = null;
  (s.tools || []).forEach(function (o) { var n; if (o.key !== 'el' || o.t !== p.t || o.by === id || o.end <= now || (n = mixK(e, o.to[0])) < 0) return;
    var first = MIX_PAIR[n][0] === e, f = first ? mine : o, w = first ? o : mine, sky = f.r >= 1e4, d = 1e9, A, B, i, j; // f: 짝의 앞쪽(불, 물 ...), w: 뒤쪽(바람, 번개 ...). sky: 맵 전체에 내리는 비
    for (i = 0; i <= 10; i++) for (j = 0; j <= 10; j++) { var P = [f.x + (f.to[1] - f.x) * i / 10, f.y + (f.to[2] - f.y) * i / 10], Q = [w.x + (w.to[1] - w.x) * j / 10, w.y + (w.to[2] - w.y) * j / 10], l = Math.hypot(P[0] - Q[0], P[1] - Q[1]); if (l < d) { d = l; A = P; B = Q; } }
    if (sky) A = B; else if (d > f.r + w.r || Math.abs(f.z - w.z) > 60 || !clear(s, A[0], A[1], B[0], B[1], f.z + 30, w.z + 30)) return;
    var u = Math.min(1, f.r / (d || 1)), at = [[A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u], A, B].filter(function (q) { return !inWall(s, q[0], q[1], 16, w.z); })[0]; if (at && (!best || d < best.d)) best = { d: sky ? 0 : d, o: o, at: at }; });
  if (!best) { s.tools = (s.tools || []).filter(function (q) { return q.key !== 'el' || q.by !== id || !near(q, mine.x, mine.y, r) || !near({ x: q.to[1], y: q.to[2] }, mine.to[1], mine.to[2], r); }); s.tools.push(mine); return; }
  var o = best.o, k = mixK(e, o.to[0]), T = MIX_TOOL[k], mate = s.pl[o.by], x = Math.round(best.at[0]), y = Math.round(best.at[1]);
  s.tools = s.tools.filter(function (q) { return q.key !== 'el' || q.by !== id && q.by !== o.by; }); p.mixT = mate.mixT = now + 2500; // 한 번 쓴 스킬로 두 번 합체하지 않는다
  var c = { key: T[0], by: id, mate: o.by, t: p.t, x: x, y: y, z: flAt(s, x, y, MIX_PAIR[k][0] === e ? o.z : mine.z), a: 0, r: T[1], start: now, end: now + T[2], hit: {} };
  var prey = foes(s, p.t).sort(function (l, r) { return Math.hypot(l.x - x, l.y - y) - Math.hypot(r.x - x, r.y - y); })[0], fa = prey && near(prey, x, y, 900) && !near(prey, x, y, 20) ? Math.atan2(prey.y - y, prey.x - x) : p.a; // 가장 가까운 적 쪽
  s.tools.push(c); s.ev.push({ q: ++s.seq, t: 'mix', by: '', z: c.z, v: [k, x, y, id, o.by] });
  if (k === 8) teamOf(s, p.t).forEach(function (m) { if (m.al && near(m, p.x, p.y, c.r) && (m.ar || 0) < 50) m.ar = Math.min(50, (m.ar || 0) + AEGIS_AR); });
  if (k === 9) {
    [-.6, 0, .6].forEach(function (d, n) { var q = n === 1 ? mate : p, a = +(fa + d).toFixed(2), dcId = 'm' + ++s.seq; (s.dc = s.dc || []).push({ id: dcId, by: id, team: p.t, x: x, y: y, z: c.z, a: a, at: now, end: now + 6000, legion: 1 }); s.ev.push({ q: ++s.seq, t: 'decoy', by: '', z: c.z, v: [x, y, a, p.t, q.c, dcId] }); }); }
  if (k === 12) { var dx = x - p.x, dy = y - p.y, flat = Math.abs(dx) >= Math.abs(dy), lo = 0, hi = 0, fit = function (n) { return !inWall(s, x + (flat ? 0 : n), y + (flat ? n : 0), 8, c.z); }; while (lo > -CWALL_HALF && fit(lo - 10)) lo -= 10; while (hi < CWALL_HALF && fit(hi + 10)) hi += 10; // 오던 쪽을 막아선다. 벽을 만나면 거기까지만
    var rect = flat ? [x - 7, y + lo, 14, hi - lo] : [x + lo, y - 7, hi - lo, 14]; foes(s, p.t).forEach(function (m) { if (inRect(m.x, m.y, 18, rect) && on(s, m, c, 1e4)) shove(s, m, flat ? m.x - x < 0 ? Math.PI : 0 : m.y - y < 0 ? -Math.PI / 2 : Math.PI / 2, 32); }); // 그 자리에 선 적은 옆으로 밀려난다
    s.br.push({ id: ++s.seq, team: p.t, hp: CWALL_HP, r: rect, z: c.z, end: c.end, fold: 'cwall', by: id }); c.to = rect; }
  if (k === 15) { c.to = []; teamOf(s, p.t).forEach(function (m) { if (m.al && (m === p || m === mate || on(s, m, c, c.r))) c.hit[idOf(s, m)] = EDGE_N; }); c.to = Object.keys(c.hit); }
  if (k === 18) { c.a = +fa.toFixed(2); c.to = [x, y]; }
}
function mixEv(s, id, p, e, now) { // 예전 캐릭터의 스킬이 실제로 닿은 자리
  var T = MIX_EV[p.c], r = T && T[e.t + (e.t === 'aoe' || e.t === 'put' ? ':' + e.k : '')]; if (r == null || e.r >= 9000 || p.sil > now) return;
  var el = parseInt(MIX[p.c].replace(/-/g, '')[0], 36), m = s.pl[e.id], a = e.t === 'wall' ? [e.r[0] + e.r[2] / 2, e.r[1] + e.r[3] / 2] : e.t === 'beam' || e.t === 'give' ? [p.x, p.y] : [e.x, e.y], b = m && a[0] === p.x ? [m.x, m.y] : e.k === 'wire' ? [e.x2, e.y2] : a;
  if (a.concat(b).every(num)) mixAt(s, id, el, a, b, num(e.z) ? e.z : p.gz || p.z || 0, r || clamp(+e.r || 100, 40, 320), now);
}
function mixTick(s, now) { // 한순간에 터지거나 선을 넘는 것을 보는 합체: 매번 본다
  (s.tools || []).forEach(function (z) { var k = 0, p = s.pl[z.by]; while (k < MIX_TOOL.length && MIX_TOOL[k][0] !== z.key) k++; if (k < 2 || k === MIX_TOOL.length || !p || z.end <= now) return; var T = MIX_TOOL[k], age = now - z.start;
    var men = function () { return foes(s, z.t).filter(function (m) { return !m.fly && !(m.dive > now) && on(s, m, z, z.r) && clear(s, z.x, z.y, m.x, m.y, z.z + 30, (m.z || 0) + 30); }); }, help = function (m) { if (s.pl[z.mate]) (m.dm = m.dm || {})[z.mate] = now; };
    if (k === 2 && !z.shot && age >= SHARD_WAIT) { z.shot = 1; dcHit(s, z.t, z, z.r, now, { by: p, dmg: SHARD_DMG[1], src: 'shard' }); men().forEach(function (m) { help(m); hurt(s, p, m, Math.round(SHARD_DMG[0] - (SHARD_DMG[0] - SHARD_DMG[1]) * Math.hypot(m.x - z.x, m.y - z.y) / z.r), 'shard', 'body', now); }); }
    if (k === 3) z.r = Math.round(T[1] - (T[1] - 45) * clamp((age - 2000) / 2700, 0, 1)); // 칼날 고리는 2초 뒤부터 좁아진다
    if (k === 3 && age >= BLADE_WAIT) foes(s, z.t).forEach(function (m) { var i = idOf(s, m), d = Math.hypot(m.x - z.x, m.y - z.y), h = z.hit[i] || (z.hit[i] = {}), was = h.d; h.d = d; if (m.fly || m.dive > now || !on(s, m, z, 400)) { h.d = null; return; }
      if (!z.shot && d < z.r + 100 && d > z.r - 40 && !(m.mon & 1) && clear(s, z.x, z.y, m.x, m.y, z.z + 30, (m.z || 0) + 30)) { shove(s, m, Math.atan2(z.y - m.y, z.x - m.x), d - z.r + 45); h.d = Math.hypot(m.x - z.x, m.y - z.y); return; } // 처음 한 번 고리 안으로 끌려 온다
      if (was != null && !(h.t > now) && (h.n || 0) < 3 && (Math.abs(d - z.r) < 20 || (d - z.r) * (was - z.r) < 0 && Math.abs(d - was) < 150)) { h.t = now + 700; h.n = (h.n || 0) + 1; help(m); hurt(s, p, m, BLADE_DMG, 'blade', 'body', now); } });
    if (k === 3 && age >= BLADE_WAIT) z.shot = 1;
    if (k === 4 && !z.shot && age >= NOON_WAIT) { z.shot = 1; var seen = men().filter(function (m) { return facing(m, z) > .3; }); seen.forEach(function (m) { help(m); if (m.bot) m.dazzle = now + NOON_MS; }); haruNews(s, 'noon', z.z, [z.x, z.y].concat(seen.map(function (m) { return idOf(s, m); }))); }
    if (k === 5 && !z.shot && age >= FOG_WAIT) { z.shot = 1; s.sm.push({ team: z.t, x: z.x, y: z.y, z: z.z, r: z.r, end: z.end, fog: 1 }); } // 비치는 안개: 우리 편은 이 연막 너머를 본다
    if (k === 5) men().forEach(function (m) { kitMark(m, z.t, now + 400); });
    if (k === 6) { if (!z.shot && age >= NET_WAIT) { z.shot = 1; men().forEach(function (m) { if (m.mon & 1) return; help(m); m.root = Math.max(m.root || 0, now + NET_MS); m.tar = now + NET_MS + 1000; m.jammed = Math.max(m.jammed || 0, now + NET_JAM); z.hit[idOf(s, m)] = now + NET_MS; }); }
      Object.keys(z.hit).forEach(function (i) { var m = s.pl[i]; if (!m || !m.al || z.hit[i] <= now) { delete z.hit[i]; return; } if (foes(s, z.t).some(function (o) { return o !== m && !z.hit[idOf(s, o)] && on(s, o, m, 55); })) { m.root = 0; delete z.hit[i]; } }); z.to = Object.keys(z.hit); } // 걸리지 않은 동료가 곁에 오면 풀린다
    if (k === 7) { men().forEach(function (m) { var i = idOf(s, m); if (!z.hit[i] && !(m.mon & 1)) z.hit[i] = [now, m.x, m.y, m.gz || 0]; }); z.to = [];
      Object.keys(z.hit).forEach(function (i) { var m = s.pl[i], h = z.hit[i]; if (!m || !m.al || m.fly) { delete z.hit[i]; return; } z.to.push(i, h[1], h[2]); if (now - h[0] < LOOP_BACK) return; help(m); m.jammed = Math.max(m.jammed || 0, now + LOOP_JAM); if (Math.hypot(m.x - h[1], m.y - h[2]) > 30) { haruNews(s, 'loop', h[3], [i, Math.round(m.x), Math.round(m.y), Math.round(h[1]), Math.round(h[2])]); backTo(s, m, [h[1], h[2], h[3]]); m.wkS = m.wkP = 0; kitMark(m, z.t, now + 2500); } delete z.hit[i]; }); }
    if (k === 8) { if (!p.al) { z.end = now; return; } z.x = Math.round(p.x); z.y = Math.round(p.y); z.z = p.gz || 0; if (now >= (z.due || 0)) { z.due = now + 500; teamOf(s, z.t).forEach(function (m) { if (m.al && m.hp < 100 && on(s, m, z, z.r)) m.hp = Math.min(100, m.hp + AEGIS_HP); }); } }
    if (k === 9) foes(s, z.t).forEach(function (m) { if (m.report > now - 300 && on(s, m, z, z.r)) { help(m); kitMark(m, z.t, now + LEGION_MARK); } });
    if (k === 10) { var lit = function (m) { var i = idOf(s, m); if (!z.hit[i] && !(m.mon & 1)) z.hit[i] = { end: now + SPREAD_MS, due: now }; }; if (age >= SPREAD_WAIT && age < SPREAD_WAIT + 2500) men().forEach(lit); // 번지는 불씨: 불붙은 적 곁의 적에게 옮는다. 한 사람에게 한 번만
      z.to = Object.keys(z.hit).filter(function (i) { var m = s.pl[i], h = z.hit[i]; if (!m || !m.al || h.end <= now || m.dive > now) { h.end = 0; return false; } if (now >= h.due) { h.due += 500; help(m); hurt(s, p, m, SPREAD_DMG, 'spread', 'body', now); foes(s, z.t).forEach(function (o) { if (o !== m && !o.fly && !(o.dive > now) && on(s, o, m, SPREAD_FAR) && clear(s, m.x, m.y, o.x, o.y, (m.z || 0) + 30, (o.z || 0) + 30)) lit(o); }); } return m.al; }); }
    if (k === 11 && age >= ((z.n || 0) + 1) * SEEK_GAP) { z.n = (z.n || 0) + 1; var ran = men().filter(function (m) { return m.moving - 550 > now - 250 || m.report > now - 300; }); haruNews(s, 'seek', z.z, ran.reduce(function (v, m) { return v.concat(idOf(s, m), Math.round(m.x), Math.round(m.y)); }, [z.x, z.y])); ran.forEach(function (m) { help(m); hurt(s, p, m, SEEK_DMG, 'seek', 'body', now); }); } // 추적 번개: 1초마다 그 순간 움직이거나 쏘던 적에게 떨어진다
    if (k === 12 && !s.br.some(function (b) { return b.fold === 'cwall' && b.by === z.by && b.end === z.end; })) z.end = now; // 부서졌다
    if (k === 13) { var was3 = z.was || 0; z.was = age; QUAKE_AT.forEach(function (w, n) { var R1 = z.r * (age - w) / QUAKE_MS, R0 = z.r * (was3 - w) / QUAKE_MS; if (R1 < 0 || R0 > z.r) return; men().forEach(function (m) { var d = Math.hypot(m.x - z.x, m.y - z.y), i = idOf(s, m) + ':' + n; if (z.hit[i] || d > R1 || d < R0 - 15) return; z.hit[i] = 1; if ((m.z || 0) - (m.gz || 0) > 8 || m.bot && Math.random() < .35) return; help(m); m.tar = Math.max(m.tar || 0, now + 500); hurt(s, p, m, QUAKE_DMG, 'quake', 'body', now); }); }); } // 세 번의 물결. 뛰면 넘는다(봇은 세 번에 한 번쯤 넘는다)
    if (k === 14 && age >= MIRE_WAIT) z.to = men().filter(function (m) { return !(m.mon & 1); }).map(function (m) { help(m); m.hvy = Math.max(m.hvy || 0, now + 400); m.tar = Math.max(m.tar || 0, now + 400); return idOf(s, m); }); // 무거운 시간: 느리게 걷고 못 뛰고 느리게 쏜다(chilled)
    if (k === 16) z.to = Object.keys(z.hit); // 이미 한 번 살아난 사람
    if (k === 17) teamOf(s, z.t).forEach(function (m) { if (m.al && on(s, m, z, z.r) && !(m.report > now - 1000)) m.inv = Math.max(m.inv || 0, now + 1500); }); // 안에서는 안 보이고, 나가도 1.5초. 쏘면 풀린다
    if (k === 18 && age >= SURGE_WAIT) { var go = clamp((age - SURGE_WAIT) * SURGE_V - (z.go || 0), 0, 120), cs = Math.cos(z.a), sn = Math.sin(z.a), nx = z.x + cs * go, ny = z.y + sn * go; if (!clear(s, z.x, z.y, nx, ny, z.z + 30, z.z + 30)) { z.end = now; return; }
      living(s).forEach(function (m) { var i = idOf(s, m), ux = m.x - z.x, uy = m.y - z.y, al = ux * cs + uy * sn; if (z.hit[i] || m.fly || m.dive > now || al < -25 || al > go + 25 || Math.abs(uy * cs - ux * sn) > z.r || !on(s, m, z, 400) || !clear(s, z.x, z.y, m.x, m.y, z.z + 30, (m.z || 0) + 30)) return; z.hit[i] = 1; if (m.t === z.t) { m.flow = Math.max(m.flow || 0, now + 3000); return; } help(m); m.jammed = Math.max(m.jammed || 0, now + SURGE_JAM); if (!(m.mon & 1)) shove(s, m, z.a, 170); hurt(s, p, m, SURGE_DMG, 'surge', 'body', now); }); // 적은 떠밀리고 우리 편은 물살을 타 빨라진다
      z.go = (z.go || 0) + go; z.x = nx; z.y = ny; z.z = flAt(s, nx, ny, z.z); var wet = function (o) { return o.team === z.t || !on(s, o, z, z.r); }; s.sm = s.sm.filter(wet); s.zn = s.zn.filter(function (o) { return o.kind !== 'burn' || wet(o); }); } // 적의 연막과 불도 씻겨 나간다
    if (k === 19 && !z.shot && age >= BOND_WAIT) { z.shot = 1; z.to = men().map(function (m) { help(m); return idOf(s, m); }); } });
}
function mixBond(s, by, q, dmg, src, now) { // 잇는 실: 이어진 적 하나가 총에 맞으면 나머지도 일부를 함께 받는다
  var k = idOf(s, q); (s.tools || []).forEach(function (z) { if (z.key !== 'bond' || z.t !== by.t || z.end <= now || !z.to || z.to.indexOf(k) < 0) return;
    z.to.forEach(function (i) { var o = s.pl[i]; if (!o || o === q || !o.al || o.fly) return; haruNews(s, 'bond', q.z || 0, [Math.round(q.x), Math.round(q.y), Math.round(o.x), Math.round(o.y)]); hurt(s, by, o, Math.max(1, Math.round(dmg * BOND_K)), src, 'body', now, 1); }); });
}
function mixEdge(s, by, q, now) { // 그림자 칼날: 다음 몇 발에 칼날이 더해진다
  var i = idOf(s, by), z = (s.tools || []).filter(function (o) { return o.key === 'edge' && o.t === by.t && o.end > now && o.hit[i] > 0; })[0]; if (!z) return 0;
  if (!--z.hit[i]) z.to = z.to.filter(function (k) { return k !== i; }); haruNews(s, 'edge', q.z || 0, [Math.round(q.x), Math.round(q.y), i]); return EDGE_DMG;
}
function mixVigil(s, q, now) { // 꺼지지 않는 빛: 안에 있는 우리 편은 쓰러질 피해를 한 번 버틴다
  var i = idOf(s, q), z = (s.tools || []).filter(function (o) { return o.key === 'vigil' && o.t === q.t && o.end > now && !o.hit[i] && on(s, q, o, o.r); })[0]; if (!z) return false;
  z.hit[i] = 1; q.hp = VIGIL_HP; q.safe = now + 400; haruNews(s, 'vigil', q.z || 0, [Math.round(q.x), Math.round(q.y), i]); return true;
}
function mixKit(s, id, p, key, v, z, now) { // 스킬을 쓴 순간. v = [.., .., 선 자리, 겨눈 자리]
  var m = MIX_KIT[key]; if (!m || p.sil > now) return; var a = [v[2], v[3]], b = [v[4], v[5]], d = MIX_FAR, at = function () { return [a[0] + Math.cos(p.a) * d, a[1] + Math.sin(p.a) * d]; };
  if (m[1] === 1) { while (d > 0 && !clear(s, a[0], a[1], at()[0], at()[1], z + 30, z + 30)) d -= 20; b = at(); }
  mixAt(s, id, mixOf(key.slice(0, -1), key === 'hanul4' ? 0 : +key.slice(-1)), m[1] ? a : b, m[1] === 2 ? a : b, z, m[0], now);
}
function mixJoin(s, id, p, foe, now) { // 봇: 적 가까이에 우리 편의 짝이 남아 있으면 그 자리에 내 스킬을 보탠다. 사람이 남긴 것에는 적이 안 보여도 보탠다. [스킬, 자국에서 가장 가까운 자리]
  var got = null; (s.tools || []).forEach(function (z) { if (got || z.key !== 'el' || z.t !== p.t || z.by === id || !foe && (!s.pl[z.by] || s.pl[z.by].bot) || z.end < now + 500 || z.r >= 1e4 || Math.abs((p.z || 0) - z.z) > 60) return;
    var dx = z.to[1] - z.x, dy = z.to[2] - z.y, q = foe || p, k = clamp(((q.x - z.x) * dx + (q.y - z.y) * dy) / (dx * dx + dy * dy || 1), 0, 1), at = { x: z.x + dx * k, y: z.y + dy * k, z: z.z }, d = Math.hypot(at.x - p.x, at.y - p.y);
    if (foe && !near(foe, at.x, at.y, 320) || !clear(s, p.x, p.y, at.x, at.y, (p.z || 0) + 30, z.z + 30)) return;
    (BOTSK[p.c] || []).forEach(function (a) { if (!got && mixK(mixOf(p.c, a[0]), z.to[0]) >= 0 && (a[0] === 3 ? (p.u || 0) >= ULT : p.sk[a[0]] > 0 && !(p.kitCD && p.kitCD[a[0]] > now))) { var m = MIX_KIT[p.c + a[0]]; if (d < (!m || !m[1] ? 480 : m[1] === 2 ? Math.min(480, m[0] + 60) : MIX_FAR + 60)) got = [a, at, d]; } }); });
  return got;
}
function toolStep(s,z) { // 종이비행기와 해일, 불 회오리가 0.5초 뒤 있을 자리. 벽이면 없음
  if(z.key!=='keel3'&&z.key!=='pleat1'&&!z.go) return null;
  var v=z.go?WHIRL_V:85, nx=z.x+Math.cos(z.a)*v, ny=z.y+Math.sin(z.a)*v;
  return !clear(s,z.x,z.y,nx,ny,(z.z||0)+30,(z.z||0)+30)||inWall(s,nx,ny,5,z.z) ? null : [nx,ny];
}
var KIT_ALL=['moth0','moth2','keel3','kiln0','ratchet3','ink0','ink1','ink3','keel0','sumbi2']; // 우리 편도 걸리는 장판. 앞의 셋은 쓴 사람만 빼고
function kitTick(s,now) {
  if(!s.tools || !s.tools.length) return;
  s.tools=s.tools.filter(function(z){return z.end>now && s.pl[z.by];});
  s.tools.forEach(function(z){
    var owner=s.pl[z.by], age=now-z.start;
    if(z.key==='el'||z.key!=='whirl'&&z.key!=='shock'&&MIX_TOOL.some(function(T){return T[0]===z.key;}))return; // 나머지 합체는 mixTick이 맡는다
    if(z.key==='whirl'){ // 가장 가까운 적 쪽으로 천천히 간다. 벽에 막히면 그 자리에서 돈다
      var on1=z.go&&toolStep(s,z), prey=null, pd=WHIRL_FAR; if(on1){z.x=on1[0];z.y=on1[1];z.z=flAt(s,z.x,z.y,z.z);}
      foes(s,z.t).forEach(function(m){var d=Math.hypot(m.x-z.x,m.y-z.y);if(d<pd&&!(m.inv>now||m.dive>now||m.fly)&&on(s,m,z,WHIRL_FAR)&&clear(s,z.x,z.y,m.x,m.y,(z.z||0)+30,(m.z||0)+30)){pd=d;prey=m;}});
      z.go=!!prey&&pd>WHIRL_V; if(z.go)z.a=Math.atan2(prey.y-z.y,prey.x-z.x); z.next=toolStep(s,z);
    }
    if(z.key==='keel3'||z.key==='pleat1'){
      var to=toolStep(s,z); // 그 사이 방벽이 생겼을 수 있어 다시 본다
      if(!to){z.end=now;return;}
      z.x=to[0];z.y=to[1];z.z=flAt(s,z.x,z.y,z.z);z.next=toolStep(s,z);
    }
    if(z.key==='mist1'){ // 물길: 줄 위의 아군이 빨라진다
      var len=Math.hypot(z.to[0]-z.x,z.to[1]-z.y)||1, c=(z.to[0]-z.x)/len, n=(z.to[1]-z.y)/len;
      teamOf(s,z.t).forEach(function(m){var u=clamp((m.x-z.x)*c+(m.y-z.y)*n,0,len);if(m.al&&on(s,m,{x:z.x+c*u,y:z.y+n*u,z:m.z},z.r)&&Math.abs((m.z||0)-(z.z||0))<62)m.flow=now+700;});
      return;
    }
    if(z.key==='tally2') s.ob=(s.ob||[]).filter(function(o){return o.team===z.t||!on(s,o,z,z.r);});
    for(var id in s.pl){
      var m=s.pl[id], ally=m.t===z.t, dx=m.x-z.x,dy=m.y-z.y,dist=Math.hypot(dx,dy);
      if(!m.al||m.t==null||dist>z.r||!on(s,m,z,1e4)||!clear(s,z.x,z.y,m.x,m.y,(z.z||0)+30,(m.z||0)+30))continue;
      var facing=dx*Math.cos(m.a)+dy*Math.sin(m.a)<-dist*.65;
      if(ally){
        if(z.key==='pleat0' && !(m.lift>now-1600)){m.lift=now;m.hop=now+1600;}
        if(z.key==='spindle2' && !(m.ride>now)){m.ride=now+6500;shove(s,m,Math.atan2(z.to[1]-m.y,z.to[0]-m.x),Math.hypot(z.to[0]-m.x,z.to[1]-m.y));}
        if(z.key==='chime1' && !(m.report>now-1200))m.hp+=clamp(Math.ceil((100-m.hp)/8),0,9);
        if(z.key==='moth1' && !(m.report>now-1500))m.inv=now+600;
        if(KIT_ALL.indexOf(z.key)<0 || m===owner&&KIT_ALL.indexOf(z.key)<3)continue;
      }
      switch(z.key){
        case 'whirl': case 'shock': if(age<400)break; // 터진 순간에는 다치지 않는다: 나갈 틈
          if(s.pl[z.mate])(m.dm=m.dm||{})[z.mate]=now; // 함께 터뜨린 사람은 도움을 받는다
          if(z.key==='whirl'){if(!m.mon&&dist>30)shove(s,m,Math.atan2(-dy,-dx),WHIRL_PULL);}
          else if(!m.mon&&!(z.hit[id]>now)){m.root=Math.max(m.root||0,now+(z.hit[id]?350:700));z.hit[id]=now+1900;} // 처음 닿으면 굳고, 그 뒤로도 이따금 움찔한다
          hurt(s,owner,m,z.key==='whirl'?WHIRL_DMG:POOL_DMG,z.key,'body',now);break;
        case 'pleat1': kitMark(m,z.t,now+1800);break;
        case 'nacre0': if(!facing)kitMark(m,z.t,now+1100);break;
        case 'nacre2': if(facing)m.warp=now+1100;break;
        case 'kiln0': if(m.moving>now){if(!ally)kitMark(m,z.t,now+1300);hurt(s,owner,m,4,'kiln','body',now);}break;
        case 'ratchet1': if(m.moving>now){m.root=now+850;z.end=now;return;}break;
        case 'ratchet3':
          if(Math.abs(dx*Math.sin(age*.002)-dy*Math.cos(age*.002))<45) hurt(s,owner,m,19,'ratchet','body',now);break;
        case 'chime0': if(m.report>now-600)kitMark(m,z.t,now+2200);break;
        case 'ink0': if(m.moving>now)m.stain=now+1500;break;
        case 'ink1': m.tar=now+1800;break;
        case 'sumbi2': m.press=now+700;break;
        case 'ink3': m.stain=now+2400; if(!ally)m.trail=now+3200;break;
        case 'keel0': if(dist>85)shove(s,m,Math.atan2(-dy,-dx),dist-55);break;
        case 'keel3': shove(s,m,z.a,100);break;
        case 'moth0': if(facing && !(m.dazzle>now)){m.dazzle=now+1050;z.end=now;return;}break;
        case 'moth2': if(facing)m.dazzle=now+400;break;
        case 'moth3': if(facing)m.dazzle=now+550;else kitMark(m,z.t,now+900);break;
      }
    }
  });
}

// 봇은 우리 편이나 자신이 걸릴 자리에는 스킬을 쓰지 않는다
var RISK = { 'zone:burn': 0, 'zone:slow': 0, boom: 150, 'put:bomb': 120, strike: 200, 'aoe:root': 110, 'aoe:pull': 220, 'aoe:hvy': 120, 'aoe:crush': 330 }; // 0은 신호에 적힌 크기
var RISK_KIT = { kiln0: 130, ratchet3: 150, ink0: 125, ink1: 95, ink3: 180, keel0: 130, sumbi2: 100, ieum2: 60, ordo0: 95, ferro3: 150, simji3: 115, dan1: 50, solene1: 90 }, RISK_LINE = { gard1: [180, 100], veil2: [800, 70], ferro1: [420, 26], keel3: [450, 145], ordo2: [400, 150], dan3: [ONE_FAR, 26], tundra2: [600, 60], rivet0: [100, 40] }; // LINE: 앞으로 뻗는 [길이, 폭]. 쓰는 사람은 안 걸린다
function risky(s, p, key, evs, range) {
  var line = RISK_LINE[key], cs = Math.cos(p.a), sn = Math.sin(p.a), d = clamp(range || 220, 30, 420);
  if (line) return living(s, p).some(function (m) { return m.t === p.t && (m.x - p.x) * cs + (m.y - p.y) * sn > 0 && segDist(m.x, m.y, p.x, p.y, p.x + cs * line[0], p.y + sn * line[0]) < line[1] + 20; });
  var spots = RISK_KIT[key] ? [[p.x + cs * d, p.y + sn * d, RISK_KIT[key]]] : [];
  evs.forEach(function (e) { var r = RISK[e.t + (e.kind || e.k ? ':' + (e.kind || e.k) : '')]; if (r != null && !(e.kind === 'slow' && !isA(p, 'frost'))) spots.push([e.x, e.y, r || e.r]); });
  return living(s).some(function (m) { return m.t === p.t && spots.some(function (o) { return near(m, o[0], o[1], o[2] + 20); }); });
}
function ownFire(s, p, x, y) { // 우리 편이 지른 불이나 톱날 위인가
  var at = { x: x, y: y, z: p.z };
  return s.zn.some(function (z) { return z.kind === 'burn' && z.team === p.t && on(s, at, z, z.r + 8); }) || (s.tools || []).some(function (z) { return (z.key === 'kiln0' || z.key === 'ratchet3') && z.t === p.t && on(s, at, z, z.r + 8); }) || s.sm.some(function (o) { return o.f != null && o.team === p.t && on(s, at, o, 44); });
}
function botCast(s, id, p, foe, fd, when, now) { // 쓸 수 있는 스킬 하나를 골라 예약한다. 연달아 쏟아붓지 않게 4~8초 쉰다
  if (p.sil > now || !p.sk) return false; var join = p.cq && !p.cq.length && mixJoin(s, id, p, foe, now); if (now < (p.cd || 0) && !join) return false;
  var o = { s: s, p: p, now: now, foe: foe, mate: null, ahead: function (d) { // 바라보는 쪽 d만큼 앞. 벽이 있으면 그 앞까지
    var at = function (k) { return { x: p.x + Math.cos(p.a) * k, y: p.y + Math.sin(p.a) * k }; };
    while (d > 0 && !clear(s, p.x, p.y, Math.round(at(d).x), Math.round(at(d).y), (p.z || 0) + 30, (p.z || 0) + 30)) d -= 20;
    return at(Math.max(0, d));
  }, row: function (ds) { // 여러 개를 던질 때 벽에 막혀 겹치는 것은 뺀다
    var out = []; ds.map(o.ahead).forEach(function (q) { if (out.every(function (r) { return Math.hypot(r.x - q.x, r.y - q.y) >= 120; })) out.push(q); }); return out;
  } }, on = {}, list = BOTSK[p.c]; if (p.c === 'corvin' && p.loot) list = BOTSK[p.loot[0]].filter(function (a) { return a[0] === p.loot[1]; }).map(function (a) { return [1].concat(a.slice(1, 4), a[4], p.loot.join('')); }).concat(list); // 훔친 스킬은 원래 주인의 봇처럼 쓴다
  on[when] = 1; if (foe && p.hp <= 60) on.hurt = 1;
  for (var k in s.pl) { var m = s.pl[k]; if (m === p || m.t !== p.t) continue; if (!m.al) on.dead = 1; else if (m.hp < 70 && near(m, p.x, p.y, 450) && clear(s, p.x, p.y, m.x, m.y, (p.z || 0) + 30, (m.z || 0) + 30)) { on.mate = 1; o.mate = k; } }
  if (join) { // 합체: 우리 편이 남긴 자리로 몸을 돌려 쓴다
    var was = p.a; p.a = Math.atan2(join[1].y - p.y, join[1].x - p.x); var jd = Math.round(join[2]), add = join[0][3](Object.assign({}, o, { foe: join[1], ahead: function () { return join[1]; } }));
    if (add && !risky(s, p, p.c + join[0][0], add, jd)) { add.filter(function (e) { return e.t; }).concat({ t: join[0][0] === 3 ? 'ult' : 'use', k: join[0][0], range: jd }).forEach(function (e) { p.cq.push({ at: now + (e.in || 0), e: e }); }); p.cd = now + 4000 + Math.random() * 4000; return true; }
    p.a = was; if (now < (p.cd || 0)) return false;
  }
  for (var i = 0; i < list.length; i++) {
    var a = list[i], ult = a[0] === 3;
    if ((!ult && p.kitCD && p.kitCD[a[0]]>now) || !on[a[1]] || (a[2] && foe && fd > a[2]) || (ult ? (p.u || 0) < ULT : !(p.sk[a[0]] > 0))) continue;
    var evs = a[3](o); if (!evs) continue;
    var rng = a[4] || (foe ? Math.round(fd) : 0); if (risky(s, p, a[5] || p.c + a[0], evs, rng)) continue;
    evs.filter(function (e) { return e.t; }).concat({ t: ult ? 'ult' : 'use', k: a[0], range: rng }).forEach(function (e) { p.cq.push({ at: now + (e.in || 0), e: e }); });
    p.cd = now + 4000 + Math.random() * 4000; return true;
  }
  return false;
}
function wayOut(s, p, f) { // 스킬에 밀려 난간 옆처럼 길이 아닌 칸에 선 봇: 벽에 안 걸리고 가까운 길까지 걸어 나가는 첫 걸음 [x, y]. 안 그러면 아래층 길을 따라가다 난간을 뚫는다
  var todo = [[p.x, p.y, p.z || 0, null]], seen = { '0,0': 1 }, at = [[0, 0]], STEP = 10;
  for (var i = 0; i < todo.length && i < 900; i++) {
    var q = todo[i], n = cellAt(f, q); if (f.open[n] && f.d[n] < 1e9 && Math.abs(f.hs[n] - q[2]) <= 12) return q[3];
    for (var k = 0; k < 8; k++) {
      var gx = at[i][0] + Math.round(Math.cos(k * Math.PI / 4)), gy = at[i][1] + Math.round(Math.sin(k * Math.PI / 4)), x = p.x + gx * STEP, y = p.y + gy * STEP, h = flAt(s, x, y, q[2]);
      if (seen[gx + ',' + gy] || h > q[2] + 12 || inWall(s, x, y, 10, h)) continue;
      seen[gx + ',' + gy] = 1; at.push([gx, gy]); todo.push([x, y, h, q[3] || [x, y]]);
    }
  }
  return null;
}
function botMove(s, p, tx, ty, dist, now, tz) {
  var g = GEO[s.map], up = g.boxes && tz > UP / 2 ? 1 : 0, f = field(s, Math.floor(tx / CELL), Math.floor(ty / CELL), up), cx = Math.floor(p.x / CELL), cy = Math.floor(p.y / CELL), c0 = cellAt(f, [p.x, p.y, p.z || 0]), N = f.W * f.H, best = null, bd = f.d[c0];
  for (var wi = 0; wi < f.ways.length; wi++) { var wy = f.ways[wi], fw = wy.a === c0; if ((fw || wy.b === c0 && !wy.one) && f.d[fw ? wy.b : wy.a] + wy.n === bd) { p.rp = { i: wy.i, k: fw ? 0 : g.ropes[wy.i].len, dir: fw ? 1 : -1 }; return; } } // 로프가 가장 빠른 길이면 탄다
  for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) for (var l = 0; l < f.open.length; l += N) {
    var x = cx + dx, y = cy + dy, n = x + y * f.W + l, sx = cx + dx + cy * f.W, sy = cx + y * f.W;
    if (x < 0 || y < 0 || x >= f.W || y >= f.H || !f.open[n] || (dx && dy && (!f.open[sx + l] || !f.open[sy + l])) || f.open[c0] && (dx && dy ? [n, sx + l, sy + l] : [n]).some(function (c) { return Math.abs(f.hs[c] - f.hs[c0]) > 12; })) continue; // 모서리를 대각선으로 뚫거나 2층 벽을 타고 오르지 않는다
    if (f.d[n] < bd) { bd = f.d[n]; best = [x, y]; }
  }
  var out = f.open[c0] && Math.abs(f.hs[c0] - (p.z || 0)) <= UP / 2 ? null : wayOut(s, p, f);
  var gx = out ? out[0] : best ? best[0] * CELL + CELL / 2 : tx, gy = out ? out[1] : best ? best[1] * CELL + CELL / 2 : ty, d = Math.sqrt((gx - p.x) * (gx - p.x) + (gy - p.y) * (gy - p.y));
  if (d < 1) return;
  var m = Math.min(dist, d) * (p.flp > now ? -1 : 1), nx = p.x + (gx - p.x) / d * m, ny = p.y + (gy - p.y) / d * m;
  if (ownFire(s, p, nx, ny) && !ownFire(s, p, p.x, p.y)) return; // 우리 편의 불이 꺼질 때까지 기다린다
  for (var i = 0; i < s.br.length; i++) if (!ownGlass(s.br[i], p.t) && inRect(nx, ny, 14, s.br[i].r) && (!g.same || g.same(p.z || 0, s.br[i].z))) return; // 방벽에 막힘
  if (g.hole && Math.abs(flAt(s, nx, ny, p.z) - flAt(s, p.x, p.y, p.z)) > 30) return; // 꺼진 땅의 가장자리: 땅이 다시 올라올 때까지 기다린다
  var di = doorAt(s, nx, ny); if (di >= 0) { doorUse(s, p, di, now || 0); return; } // 닫힌 셔터는 열고 지나간다
  if (g.train && now) { var T = g.train, off = T.w / 2 + 17, hot = function (x, y) { return Math.abs(x - T.x) < off && y > T.y && y < T.end && trainNear(s, g, y, now); }; // 철길: 열차가 오면 옆으로 비켜서 기다린다
    if (hot(p.x, p.y)) { nx = p.x + (p.x < T.x ? -1 : 1) * Math.min(dist, off - Math.abs(p.x - T.x)); ny = p.y; if (inWall(s, nx, ny, 10)) nx = p.x; } else if (hot(nx, ny)) return; }
  var hit = function (x, y) { return inWall(s, x, y, 10, flAt(s, x, y, p.z)); }; // 내려설 자리의 높이에서 본다
  if (hit(nx, ny)) { if (!hit(nx, p.y)) ny = p.y; else if (!hit(p.x, ny)) nx = p.x; else if (m < 0 || !hit(p.x, p.y)) return; } // 스킬로 밀려난 자리에서는 모서리를 파고들지 않고 벽을 타고 돈다
  p.moving=now+550; p.x = nx; p.y = ny; p.a = Math.atan2(gy - p.y + (gy - ny), gx - p.x + (gx - nx)) || p.a;
}
function botStep(p, dt, now) { return (p.mon ? GT.V[p.mon] * 0.95 : 125) * (p.tar>now || p.press>now ? .45:p.knl>now ? .4:1) * (p.freeRun>now?1.5:p.flow>now?1.35:1) * (p.fs > now ? p.fm : 1) * (p.hvy > now || p.law > now ? 0.5 : 1) * dt / 1000; } // 이번에 걸을 거리
function botThink(s, id, p, dt, now) {
  var g = GEO[s.map], atk = p.t === atkTeam(s), site = g.sites[p.g % g.sites.length], wp = WEAPONS[p.w], reach = Math.min(wp.range, 900, liveSee(s)); // 정전과 눈보라 속에서는 봇도 멀리 못 본다
 
  var foe = null, fd = reach, k;
  if (p.mon === 3) return bsThink(s, id, p, dt, now);
  if (prOn(s) && !p.mon && s.qk.at > now) return; // 눈을 가린 술래
  p.z = p.gz = p.rp ? p.z : flAt(s, p.x, p.y, p.up > 0 ? p.gz : p.z); var ez = p.z + 30; // 눈높이
  if (p.cq && p.cq.length) { // 예약한 스킬 신호를 사람의 신호와 똑같이 처리한다
    var due = p.cq.filter(function (c) { return c.at <= now; }).map(function (c) { return c.e; });
    if (due.length) { p.cq = p.cq.filter(function (c) { return c.at > now; }); step(s, id, {}, due, now); if (!p.al || (s.ph !== 'live' && s.ph !== 'planted')) return; }
  }
  if (p.tst > now || may(p, 'dan') && toolOf(s, id, 'dan3', now)) return; // 시간 정지, 한 칼을 긋는 중
  var sg = s.song; if (sg && sg.t !== p.t && sg.at <= now) { if (p.sgAt !== sg.at) { p.sgAt = sg.at; p.sgOk = Math.random() < 0.65; } if (p.sgOk) return; } // 하루의 노래가 끝나면 셋 중 둘은 멈춰 선다
  if (p.rp) { // 로프를 타는 중: 끝에 닿을 때까지 줄을 따라간다
    var rr = g.ropes[p.rp.i], rq = g.ropeAt(rr, p.rp.k += p.rp.dir * rr.v * dt / 1000), rl = g.ropeAt(rr, p.rp.k + p.rp.dir * 30);
    p.x = rq[0]; p.y = rq[1]; p.z = p.gz = rq[2]; p.moving = now + 550; if (Math.hypot(rl[0] - rq[0], rl[1] - rq[1]) > 5) p.a = Math.atan2(rl[1] - rq[1], rl[0] - rq[0]);
    if (p.rp.dir > 0 ? p.rp.k >= rr.len : p.rp.k <= 0) p.rp = null;
    return;
  }
  if (p.mon === 4) return prHide(s, id, p, dt, now);
  for (k in s.pl) { var q = s.pl[k]; if (q.al && q.t != null && q.t !== p.t && !(q.dive > now) && !masked(s, k, now) && !courtWall(s, p, q, now) && !craned(s, p, q, now)) { var d = Math.sqrt((q.x - p.x) * (q.x - p.x) + (q.y - p.y) * (q.y - p.y)); if (d < fd && !(q.inv > now && d > 150) && !(d > LAMP_SEE && lampDark(s, p, q)) && clear(s, p.x, p.y, q.x, q.y, ez, (q.z || 0) + 30, p.t) && !(s.tn && s.tn.r && segRect(p.x, p.y, q.x, q.y, s.tn.r)) && !(d > 100 && s.sm.some(function (o) { return o.fog && o.team === p.t ? false : g.boxes ? g.smokeCut(g, [o.x, o.y, o.r, o.z, o.f], [p.x, p.y, ez], [q.x, q.y, (q.z || 0) + 30], 0.85) : segDist(o.x, o.y, p.x, p.y, q.x, q.y) < o.r * 0.85; })) && (q.mon !== 4 || prSpot(q, d, now))) { fd = d; foe = q; } } }
  var fake = null; (s.dc || []).forEach(function (o) { if (!o.legion || o.team === p.t || o.end <= now) return; var c = dcAt(s, o, now), d = Math.hypot(c.x - p.x, c.y - p.y); if (d < Math.min(fd, reach) && clear(s, p.x, p.y, c.x, c.y, ez, c.z + 30)) { fd = d; fake = c; fake.id = o.id; } }); if (fake) foe = null; // 분신 군단: 봇도 더 가까운 가짜에 속는다
  if (!foe) { var sh = fake, sd = reach; if (!sh) (s.tools || []).forEach(function (z) { if (!isShade(z) || z.t === p.t || z.end <= now) return; var d = Math.hypot(z.x - p.x, z.y - p.y); if (d < sd && clear(s, p.x, p.y, z.x, z.y, ez, (z.z || 0) + 30)) { sd = d; sh = z; } }); // 사람이 안 보이면 그림자를 쏜다
    if (sh) { p.a = Math.atan2(sh.y - p.y, sh.x - p.x); if (!p.rs0) p.rs0 = now + 450; if (now >= p.rs0 && now >= (p.nf || 0) && !(p.jammed > now || p.dazzle > now)) { p.nf = now + 400; p.report = now; var ok = Math.random() < .5; s.ev.push({ q: ++s.seq, t: 'shot', by: id, v: [Math.round(p.x), Math.round(p.y), Math.round(sh.x) + (ok ? 0 : 24), Math.round(sh.y) + (ok ? 0 : 24), Math.round(ez - 6), Math.round((sh.z || 0) + 26)] }); if (ok && fake) dcOff(s, p, fake.id, id, now); else if (ok) shadeHit(s, p.t, function (z) { return z === sh; }, now, wp.dmg, { by: p, dmg: wp.dmg, src: p.w }); } return; } p.rs0 = 0; }
  if (!foe && !p.mon && s.tools && s.tools.length && gates(s, now).length) { // 이음의 문 너머로 보이는 적: 문 쪽을 보고 쏜다
    var gf = null, gv = null; foes(s, p.t).forEach(function (q) { var v = !gf && !(q.inv > now || q.dive > now || q.fly) && near(p, q.x, q.y, 1e5) && gateView(s, p, q, now); if (v && Math.hypot(q.x - v.x, q.y - v.y) < reach) { gf = q; gv = v; } });
    if (!gf) p.gt0 = 0; else { p.a = Math.atan2(gv.at[1] - p.y, gv.at[0] - p.x); if (!p.gt0) p.gt0 = now + 600; if (now >= p.gt0 && now >= (p.nf || 0) && !(p.jammed > now || p.dazzle > now)) { p.nf = now + 400; p.report = now; p.inv = 0; var gd = Math.hypot(gf.x - gv.x, gf.y - gv.y), gh = Math.random() < .4 - .25 * gd / 900;
      s.ev.push({ q: ++s.seq, t: 'shot', by: id, v: [Math.round(p.x), Math.round(p.y), Math.round(gv.at[0]), Math.round(gv.at[1]), Math.round(ez - 6), Math.round(gv.at[2])] }); if (gh) hurt(s, p, gf, wp.dmg, p.w, 'body', now); } return; }
  }
  if (p.mon) return gtHunt(s, id, p, foe, fd, dt, now);
  var trial = courtOf(s, p, now); if (trial && (!foe || trial.to[5] !== 1)) return trial.to[5] === 1 ? courtHunt(s, p, trial, dt, now) : undefined;
  if (s.qk && foe && qkKnife(s, p)) { if (qkStab(s, id, p, foe, fd, dt, now)) return; foe = null; }
  var star = foe && gazeOf(s, id, now); if (star) { foe = star; fd = Math.hypot(star.x - p.x, star.y - p.y); } // 템포에게 시선이 끌렸다
  if (foe) { // 적이 보이면 멈춰서 쏜다. 처음 본 뒤 0.45초는 반응 시간.
    p.a = Math.atan2(foe.y - p.y, foe.x - p.x); p.pt = 0;
    if (!p.rt) p.rt = now + 450;
    if (now >= p.rt && now >= (p.nf || 0) && !(p.jammed>now || p.dazzle>now)) {
      if (botCast(s, id, p, foe, fd, 'foe', now)) { p.nf = now + 500; return; } // 스킬을 쓰는 동안은 못 쏜다
      if(!toolOf(s,id,'vanta1',now))p.report=now; if(may(p,'ordo'))domeOff(s,id); if(may(p,'geumeum'))maskOff(s,id); if(may(p,'lumen'))mine1(s,id,'lumen1'); shotEnds(s,id,p,now); p.nf = now + (p.w === 'pistol' ? 500 : p.w === 'sniper' ? 2000 : p.w === 'sniperb' ? 1200 : s.qk ? Math.max(260, 2000 * (wp.n || 1) / wp.per) : 260) * (chilled(s, id, now) ? CHILL : 1); p.inv = p.safe = 0;
      if (may(p, 'kael')) { if (orbLoad(s, id, {}, now)) return; if (toolOf(s, id, 'kael1', now)) return sling(s, id, p, [foe.x, foe.y, (foe.z || 0) + 24], now); }
      var hit = Math.random() < (0.45 - 0.25 * fd / 900) * (p.warp > now || p.flp > now || p.coil > now || p.press > now || toolOf(s, idOf(s, foe), 'lumen1', now) || (s.tools || []).some(function (z) { return z.key === 'palette1' && z.to[0] === id && z.end > now; }) ? 0.4 : p.fgt > now ? 0.6 : 1), miss = hit ? 0 : (Math.random() < 0.5 ? 30 : -30);
      var fz = (foe.z || 0) + 30; if (miss && !clear(s, p.x, p.y, foe.x + miss, foe.y + miss, ez, fz)) miss = clear(s, p.x, p.y, foe.x - miss, foe.y - miss, ez, fz) ? -miss : 0; // 빗나간 총알이 벽을 뚫고 그려지지 않게
      var ice = hang(s, id, p, p.x, p.y, ez - 6, foe.x + miss, foe.y + miss, fz - 8, now) || tideCut(s, p, p.x, p.y, ez - 6, foe.x + miss, foe.y + miss, fz - 8, now), to = ice || [foe.x + miss, foe.y + miss]; craneShot(s, p.x, p.y, ez - 6, to[0], to[1], fz - 8); echoLine(s, id, p.x, p.y, ez - 6, to[0], to[1], fz - 8, now); if (!hit) splatShot(s, id, p, p.x, p.y, ez - 6, to[0], to[1], fz - 8, now); podShot(s, id, p, p.x, p.y, ez - 6, to[0], to[1], fz - 8, now); handShot(s, id, p, to[0], to[1], fz - 8, now);
      s.ev.push({ q: ++s.seq, t: 'shot', by: id, v: [Math.round(p.x), Math.round(p.y), Math.round(to[0]), Math.round(to[1])].concat([Math.round(ez - 6), Math.round(fz - 8)]) });
      if (hit && !ice && p.gone !== now) { var roll = Math.random(), part = foe.mon & 1 ? gtPart(foe, p) : roll < 0.15 ? 'head' : roll < 0.3 ? 'legs' : 'body'; hurt(s, p, foe, Math.round(wp.dmg * PARTS[part] * (s.qk && wp.n ? wp.n * 0.45 : 1)), p.w, part, now); }
      if (!hit && prOn(s)) p.hp -= PR.MISS;
    }
    if (gtOn(s) && s.qk.big != null) { var aim = p.a; gtFlee(s, p, dt, now); p.a = aim; } // 거인에게서 물러나며 쏜다
    return;
  }
  p.rt = 0; if (gtOn(s)) return gtFlee(s, p, dt, now); if (s.qk) return qkRoam(s, id, p, dt, now);
  var tx = site.x + 45, ty = site.y + 45, tz = 0, stop = 20, act = null;
  if (s.ph === 'planted') { tx = s.dev.x; ty = s.dev.y; tz = s.dev.z || 0; if (atk) stop = 160; else act = 'defuse'; }
  else if (atk && s.dd) { // 떨어진 장치가 있으면 주우러 간다
    tx = s.dd.x; ty = s.dd.y; tz = s.dd.z || 0; stop = 0;
    if (on(s, p, s.dd, 32)) { eyeHome(s, p, now); if (!on(s, p, s.dd, 32)) return; p.dv = 1; s.dd = null; say(s, p.n + ' 님이 장치를 주웠습니다', now); return; }
  }
  else if (atk && p.via && !p.dv) { tx = p.via[0]; ty = p.via[1]; tz = p.via[2]; if (on(s, p, { x: tx, y: ty, z: tz }, 60)) { p.via = null; for (k = 0; g.guns && k < g.guns.length; k++) if (gunUse(s, id, p, k, now)) return; palmUse(s, p, now); ballUse(s, p, now); } } // 2층 길목을 거쳐 간다
  else if (atk && p.dv) act = 'plant';
  else if (!atk && p.hold && g.hold) { tx = g.hold[p.g][0]; ty = g.hold[p.g][1]; tz = g.hold[p.g][2] || 0; } // 헤븐에서 거점을 내려다본다
  var far = on(s, p, { x: tx, y: ty, z: tz }, 1e9) || !g.boxes ? Math.sqrt((tx - p.x) * (tx - p.x) + (ty - p.y) * (ty - p.y)) : 1e4; // 바로 위층에 있는 것은 다 온 것이 아니다
  if (far > Math.max(stop, 40)) {
    p.pt = 0; botCast(s, id, p, null, 0, far < 350 ? 'site' : 'go', now);
    if (!(p.root > now)) botMove(s, p, tx, ty, botStep(p, dt, now), now, tz); // 얼리기와 무게 추에 걸린다
    return;
  }
  if (!act) { if (!atk && p.hold && s.ph === 'live') p.a = Math.atan2(site.y + site.h / 2 - p.y, site.x + site.w / 2 - p.x); return; }
  botCast(s, id, p, null, 0, 'act', now);
  if (eyed(s, p)) return eyeHome(s, p, now); // 인형으로는 장치를 못 만진다
  if (truceHeld(s, p, now) || wrapped(s, p, now)) return; regroup(s, id);
  if (!p.pt) workEv(s, id, p, 1);
  p.pt = (p.pt || 0) + dt;
  if (act === 'plant' && p.pt >= 3000 && s.ph === 'live') { plant(s, p, now); p.pt = 0; }
  if (act === 'defuse' && p.pt >= 2500 && !s.dev.half) { s.dev.half = 1; p.dh = 1; say(s, '장치 해체 절반 완료', now); } // 절반은 끊겨도 남는다
  if (act === 'defuse' && p.pt >= (s.dev.half && !p.dh ? 2500 : 5000)) defuse(s, p, now);
}
function botFloat(s, p, dt, now) { // 그래비의 무중력 구역: 사람은 화면이 띄우고, 봇은 여기서 띄운다. 설치·해체 중이거나 묶이면 내려온다
  var z = !p.rp && !p.pt && !(p.root > now || p.hvy > now) && s.zn.find(function (o) { return o.kind === 'grav' && on(s, p, o, o.r); });
  p.up = p.airT > now ? Math.min(AIR_H, (p.up || 0) + 150 * dt / 1000) : clamp((p.up || 0) + (z ? 110 : -150) * dt / 1000, 0, z ? clamp((z.z || 0) + 56 - p.gz, 0, 50) : AIR_H);
  p.z = p.gz + p.up;
}
function workEv(s, id, p, on) { s.ev.push({ q: ++s.seq, t: 'work', by: id, v: [Math.round(p.x), Math.round(p.y), s.ph === 'planted' ? 1 : 0, on, s.dev && s.dev.half ? 1 : 0] }); }
// ---- 스킬용 도구 ----
var SENSOR_R = 350; // 소나의 감지기와 스카우트의 감지 말뚝이 잡는 거리
function flags(m, now) { var b = (m.inv > now ? 1 : 0) | (m.shd > now ? 2 : 0) | (m.und > now ? 4 : 0) | (m.sil > now ? 8 : 0) | (m.root > now ? 16 : 0) | (m.brn > now ? 32 : 0) | (m.hsh > now ? 64 : 0) | (m.mkT > now ? 128 : 0) | (m.hvy > now ? 256 : 0) | (m.tst > now ? 512 : 0) ; for (var i = 0; i < KIT_ST.length; i++) if (m[KIT_ST[i]] > now) b |= 1024 << i; return b; } // 화면에 알려 줄 상태
// 스킬이 누구에게 걸리는가 (재혁 2026-12-26: 실제 발로란트처럼). 터지고 타고 밀고 묶는 범위 스킬은 우리 편과 자신도 걸린다(living). 적을 골라 쏘는 스킬, 덫, 탐지, 봉인, 총은 적만(foes)
function living(s, not) { var a = []; for (var i in s.pl) if (s.pl[i].al && s.pl[i].t != null && s.pl[i] !== not) a.push(s.pl[i]); return a; }
function foes(s, t) { var a = []; for (var i in s.pl) if (s.pl[i].al && s.pl[i].t != null && s.pl[i].t !== t) a.push(s.pl[i]); return a; }
// 미러의 분신이 지금 있을 자리: 화면(decoys)과 같은 속도로 달리다 벽 앞에서 선다
function dcAt(s, o, now) {
  var x = o.x, y = o.y, c = Math.cos(o.a) * 10, d = Math.sin(o.a) * 10;
  for (var n = Math.min(now, o.end) - o.at; n >= 77; n -= 77) { if (inWall(s, x + c, y + d, 14, o.z)) break; x += c; y += d; } // 1초에 130
  return { x: x, y: y, z: flAt(s, x, y, o.z) };
}
function dcOff(s, p, dcId, id, now) { // 분신 하나가 맞아 사라진다. 분신 군단의 가짜라면 맞힌 적이 오래 드러난다
  s.dc = (s.dc || []).filter(function (o) { if (o.id !== dcId || o.team === p.t) return true; if (o.legion) kitMark(p, o.team, now + 2 * LEGION_MARK); s.ev.push({ q: ++s.seq, t: 'dpop', by: id, v: [dcId] }); return false; });
}
function dcHit(s, team, at, r, now, hit) { // 범위 피해에 닿은 적의 분신은 사라진다
  shadeHit(s, team, function (z) { return on(s, z, at, r); }, now, 0, hit);
  s.dc = (s.dc || []).filter(function (o) { if (o.end <= now) return false; if (o.team === team || !on(s, dcAt(s, o, now), at, r)) return true; s.ev.push({ q: ++s.seq, t: 'dpop', by: '', v: [o.id] }); return false; });
}
function explode(s, x, y, r, dmg, by, team, now, z) { dcHit(s, team, { x: x, y: y, z: z }, r, now, { by: by, dmg: dmg, src: 'boom' }); living(s).forEach(function (v) { if (on(s, v, { x: x, y: y, z: z }, r)) hurt(s, by, v, dmg, 'boom', 'body', now); }); s.ev.push({ q: ++s.seq, t: 'boom', by: '', z: z || 0, v: [Math.round(x), Math.round(y), r] }); }
// 피할 틈을 주는 스킬: 바닥에 경고를 먼저 띄우고 sec초 뒤에 land가 건다. 그 전에 범위를 벗어나면 안 걸린다
function soon(s, id, p, k, r, sec, now) {
  var x = Math.round(p.x), y = Math.round(p.y); s.dl.push({ at: now + sec * 1000, k: k, x: x, y: y, z: p.z || 0, r: r, by: id, team: p.t });
  s.ev.push({ q: ++s.seq, t: 'warn', by: '', z: p.z || 0, v: [x, y, r, sec, k] });
}
function land(s, d, now) {
  if (d.k === 'kneel') { living(s).forEach(function (v) { if (!v.cz && on(s, v, d, d.r)) v.knl = now + KNEEL_MS; }); return; } // 굴복: 미리 앉은 사람은 봐준다
  if (d.k === 'forget') { living(s, s.pl[d.by]).forEach(function (v) { var dx = v.x - d.x, dy = v.y - d.y, n = Math.hypot(dx, dy) || 1; if (on(s, v, d, d.r) && (dx * Math.cos(d.a) + dy * Math.sin(d.a)) / n > FORGET_COS && sees(s, d, v)) v.fgt = now + FORGET_MS; }); return; }
  var hit = foes(s, d.team).filter(function (v) { return d.k === 'dark' ? near(v, d.x, d.y, d.r) : on(s, v, d, d.r); });
  if (d.k === 'dark') { s.ev.push({ q: ++s.seq, t: 'dark', by: d.by, v: Object.keys(s.pl).filter(function (k) { return hit.indexOf(s.pl[k]) >= 0; }) }); return; }
  if (s.pl[d.by] && s.pl[d.by].mon === 3) return bsLand(s, d, hit, now);
  if (d.k === 'claw' || d.k === 'stomp') return gtLand(s, d, hit, now);
  hit.forEach(function (v) { v.root = v.tst = now + 2000; }); s.ev.push({ q: ++s.seq, t: 'stop', by: '', z: d.z, v: [d.x, d.y, d.r] });
}
function shove(s, q, ang, d) { // 밀쳐내기: 벽이나 단에 닿을 때까지 밀고, 밀린 사람 화면에 새 자리를 알려 준다
  var g = GEO && GEO[s.map], x = q.x, y = q.y;
  for (var k = 10; k <= d; k += 10) { var nx = q.x + Math.cos(ang) * k, ny = q.y + Math.sin(ang) * k; if (inWall(s, nx, ny, 15, q.gz) || (g && g.top && g.top(nx, ny, q.gz || 0) > (q.gz || 0))) break; x = nx; y = ny; }
  q.x = q.ox = Math.round(x); q.y = q.oy = Math.round(y); q.fx = [q.x, q.y]; q.mb = null; q.rp = null;
}
function segDist(px, py, x1, y1, x2, y2) { var dx = x2 - x1, dy = y2 - y1, t = clamp(((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(px - x1 - dx * t, py - y1 - dy * t); }
function near(a, x, y, r) { return Math.hypot(a.x - x, a.y - y) < r; }
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

// ---- 서버 검사: 조작한 화면이 보낸 신호를 거른다. 진짜 서버만 켠다(server.js). 혼자 하는 연습과 봇은 거르지 않는다 ----
var STRICT = 0;
// 기존 캐릭터의 스킬 한 번이 허락하는 신호. [재사용 시간(초), { 신호: [횟수, 최대 반지름, 최대 지속(초), 최대 거리, 유효 시간(ms)] }]. 순서는 Q, E, C, X. 이어서 누르는 스킬의 재사용 시간은 0(재지 않음)
// 새 캐릭터(NEW_KITS)는 서버가 효과를 직접 만들어서 여기 없다. index.html의 CHARS를 고치면 여기도 고칠 것
var RIGHT = {
  bolt: [[8, {}], [12, {}], [16, { 'st:hop': [1] }], [0, {}]],
  spark: [[18, { chain: [1] }], [0, { anchor: [1] }], [20, { 'aoe:sil': [1] }], [0, { strike: [1] }]],
  iron: [[0, { 'st:shield': [1] }], [12, { ram: [1] }], [24, { regen: [1] }], [0, {}]],
  sona: [[18, { rv: [1, 450, 6] }], [20, { 'put:sensor': [1] }], [20, {}], [0, { rv: [1, 9999, 8] }]],
  arc: [[18, { flash: [1] }], [18, { flash: [1] }], [22, {}], [0, { flash: [3] }]],
  veil: [[20, {}], [14, { fstep: [1] }], [20, {}], [0, { 'st:cloak': [1] }]],
  haze: [[18, { smoke: [1, 90, 7, 9999] }], [20, { smoke: [1, 100, 9] }], [20, { 'st:hush': [1] }], [0, { smoke: [3, 150, 9] }]],
  frost: [[18, { wall: [1, 0, 5] }], [18, { 'zone:ice': [1, 150, 7] }], [20, { 'aoe:root': [1] }], [0, { 'zone:slow': [1, 300, 8], smoke: [1, 150, 8] }]],
  gard: [[20, { wall: [1, 0, 6] }], [16, { 'aoe:push': [1] }], [20, { armor: [1] }], [0, { wall: [4, 0, 7] }]],
  warden: [[22, { link: [1] }], [20, { 'put:wire': [1] }], [26, { 'zone:heal': [1, 90, 4] }], [0, { 'zone:ward': [1, 150, 6] }]],
  hawk: [[22, { 'zone:slow': [1, 120, 8], rv: [1, 120, 8] }], [18, { mk: [1] }], [14, {}], [0, {}]],
  ember: [[18, { 'zone:burn': [1, 100, 5] }], [20, { fwall: [1] }], [20, { fb: [999, 0, 0, 0, 5500] }], [0, { 'zone:burn': [1, 220, 6] }]],
  fuse: [[0, { 'put:bomb': [1] }], [20, { 'put:mine': [1] }], [16, { blast: [1] }], [0, { boom: [3] }]],
  howser: [[22, { boom: [1] }], [20, { rv: [1, 550, 4] }], [0, {}], [0, { strike: [1, 0, 0, 9999] }]],
  lumi: [[22, { beam: [1] }], [20, { give: [1] }], [26, { heal: [1] }], [0, { revive: [1] }]],
  mirror: [[16, { decoy: [1] }], [16, { swap: [1] }], [18, { wall: [1, 0, 8] }], [0, { decoy: [3] }]],
  grav: [[18, { 'aoe:pull': [1] }], [20, { 'zone:grav': [1, 160, 7] }], [18, { 'aoe:hvy': [1] }], [0, { 'aoe:crush': [1] }]],
  blink: [[14, { rewind: [1] }], [0, { step: [2] }], [16, { 'zone:slow': [5, 45, 2] }], [0, { 'aoe:stop': [1] }]],
  scout: [[20, { rv: [9, 300, 1.5, 2500] }], [20, { 'put:sensor': [1] }], [18, { flash: [1] }], [0, { rv: [3, 9999, 2.5] }]]
}, GUARD = {}; // 허락이 있어야 하는 신호의 종류. slowp(둔화 충격)는 이제 화면이 보내지 않아서 늘 거절된다
'st aoe ram chain strike anchor step swap rewind regen link beam give fstep blast put smoke fwall wall rv heal zone boom flash slowp decoy armor revive'.split(' ').forEach(function (k) { GUARD[k] = 1; });
// 스킬을 썼다는 신호(use, ult)를 먼저 훑어 허락(p.gr)을 쌓는다: 효과 신호가 같은 묶음에서 앞에 오기도 하고, 던지는 스킬은 0.3초 뒤에 오기도 한다
function grant(p, evs, now) {
  var left = (p.sk || [0, 0, 0]).slice(), u = p.u || 0, R = RIGHT[p.c];
  p.gr = (p.gr || []).filter(function (g) { return g.end > now && g.n > 0; });
  evs.forEach(function (e) {
    if (!e || (e.t !== 'use' && e.t !== 'ult')) return;
    var k = e.t === 'ult' ? 3 : [0, 1, 2].indexOf(e.k); e.ok = 0;
    if (p.sil > now && now - (p.silAt || 0) > 600) return; // 막 걸렸으면 아직 화면이 모를 수 있다
    if (k < 0 || (k === 3 ? u < ULT : !(left[k] > 0))) return;
    var F = R && R[k]; if (k === 1 && p.c === 'corvin' && p.loot) F = (RIGHT[p.loot[0]] || [])[p.loot[1]]; // 코빈: 훔친 스킬의 신호를 허락한다
    if (R) { var cd = p.cdS || (p.cdS = []); if (cd[k] > now) return; cd[k] = now + R[k][0] * 800; } // 신호가 몰려 와도 억울하지 않게 재사용 시간의 80%만 본다
    if (k === 3) u = 0; else left[k]--;
    e.ok = 1; if (F) for (var g in F[1]) { var v = F[1][g]; p.gr.push({ g: g, n: v[0], r: v[1], d: v[2], far: v[3] || 1000, end: now + (v[4] || 12000) }); }
  });
}
function granted(p, name, now, e) { // 허락을 하나 쓴다. e가 있으면 거리도 보고, 크기와 시간을 스킬의 값까지로 줄인다
  var fit = (p.gr || []).filter(function (g) { return g.g === name && g.n > 0 && g.end > now && !(e && num(e.x) && num(e.y) && !near(p, e.x, e.y, g.far)); });
  var g = e && fit.filter(function (g) { return !g.r || g.r >= +e.r; })[0] || fit[0]; if (!g) return false;
  g.n--; if (e && g.r) e.r = Math.min(+e.r || g.r, g.r); if (e && g.d) e.d = Math.min(+e.d || g.d, g.d);
  return true;
}
function allow(p, e, now) {
  if (e.t === 'use' || e.t === 'ult') return e.ok;
  if (!GUARD[e.t] || (e.t === 'st' && e.off)) return true;
  if (e.t === 'wall' && isA(p, 'mirror')) e.fake = 1;
  if (e.t === 'wall' && !(Array.isArray(e.r) && e.r.length === 4 && e.r.every(num) && Math.min(e.r[2], e.r[3]) > 0 && Math.min(e.r[2], e.r[3]) <= 18 && near(p, e.r[0] + e.r[2] / 2, e.r[1] + e.r[3] / 2, 250))) return false;
  return granted(p, e.t + ({ st: ':' + e.k, aoe: ':' + e.k, put: ':' + e.k, zone: ':' + e.kind }[e.t] || ''), now, e);
}
// 탄창: 장전 신호가 따로 없어서, 장전할 만큼 쉬었으면 가득 찼다고 본다. 모자란 시간은 인터넷이 흔들린 몫(b, 최대 4초, 1초에 25ms씩 참)에서 뺀다
function fire(s, p, e, now) {
  var wp = WEAPONS[p.w], c = p.clip || (p.clip = { b: 4000, t: now }), k = [p.supply || 0, tok(s, p)].join(), g = c.g || (c.g = {}), m = g[p.w] || (g[p.w] = { n: 0, t: 0 }); // m: 이 총의 탄창. 총을 바꿔도 남은 탄은 그대로다
  if (e.i && kin(p.w) === 'shotgun') return c.ok; // 산탄의 나머지 알은 첫 알을 따른다
  var gap = now - c.t, idle = now - m.t, rl = wp.rl * (p.quick > now ? QUICK : 1), need = rl * 1000 - idle;
  if (p.numb > now && m.k === k && p.numb - JELLY_MS - m.t < rl * 850) need = 1e9; // 닉스의 해파리: 장전이 안 된다
  else if (m.k !== k || idle >= rl * 850) { m.k = k; m.n = wp.mag; }
  if (m.n <= 0) { if (c.b < need) return c.ok = c.pl = 0; c.b -= need; m.n = wp.mag; }
  m.n--; c.b = Math.min(4000, c.b + gap * 0.025); m.t = c.t = now; c.w = p.w; c.pl = wp.n || 1; // pl: 이 한 발로 맞힐 수 있는 수
  return c.ok = 1;
}
function spend(p) { var c = p.clip; if (!c || !(c.pl > 0) || c.w !== p.w) return false; c.pl--; return true; }
// 설치와 해체: 시작한 때(wkS)부터 충분히 지났고 자리를 지켰을 때만. 신호가 몰려 일찍 온 것은 버리지 않고(wkP) 시간이 찰 때 끝낸다
function onSite(s, p) { var g = GEO && GEO[s.map]; return !g || !g.sites || ((p.z || 0) < 44 && g.sites.some(function (o) { return p.x > o.x - 20 && p.x < o.x + o.w + 20 && p.y > o.y - 20 && p.y < o.y + o.h + 20; })); }
function canWork(s, p) { return p.dive > (s.zt || 0) || eyed(s, p) ? false : p.t === atkTeam(s) ? s.ph === 'live' && !!p.dv && onSite(s, p) : s.ph === 'planted' && on(s, p, s.dev, 60); }
function workDone(s, p, now) { return now - p.wkS >= (s.ph === 'live' ? 2800 : p.wkH ? 2300 : 4800); }
function plant(s, p, now) { p.dv = 0; p.did = 1; p.wkS = p.wkP = 0; s.hold = null; s.dev = { x: p.x, y: p.y, z: flAt(s, p.x, p.y, p.z) }; s.ph = 'planted'; ct(s, p, 'pl'); teamOf(s, p.t).forEach(function (m) { m.cr = Math.min(MAX_CR, m.cr + PLANT_CR); }); s.end = now + 35000; say(s, p.n + ' 님이 장치를 설치했습니다', now); }
function defuse(s, p, now) { p.did = 2; p.wkS = p.wkP = 0; ct(s, p, 'df'); if (s.end - now <= 5000) ct(s, p, 'dl'); endRound(s, p.t, '장치 해체', now); }
function halfDone(s, now) { s.dev.half = 1; say(s, '장치 해체 절반 완료', now); }

// ---- 빠른 모드: 장치 없이 쓰러져도 바로 살아나는 5분 경기. s.md = 방장이 고른 모드('' 원래 경기), s.qk = 지금 하는 빠른 경기 { k 모드, w 이긴 팀(-1 무승부), why, ot 연장 } ----
// dm 난전: 처치 1점, 5분 뒤 점수가 높은 팀이 이긴다. gg 총 릴레이: 처치할 때마다 다음 총(p.gl번째)으로 바뀌고, 마지막 칼까지 처치한 사람의 팀이 이긴다. 비기면 다음 처치로 끝나는 연장 1분
var QK = { PREP: 8000, MS: 300000, OT: 60000, WAIT: 2500, SAFE: 1500 };
var RELAY = ['rifle', 'smg', 'shotgun', 'lmg', 'carbine', 'dmr', 'sniper', 'magnum', 'pistol', 'knife'];
var QK_CT = { g: 1, w: 1, k: 1, d: 1, a: 1, dm: 1, hs: 1, sk: 1, ul: 1, rq: 1 }; // 빠른 모드에서도 세는 것. 연속 처치나 완승 같은 과제는 너무 쉬워져서 뺀다
var QK_NO = { ask: 1, askbuy: 1, sell: 1, ff: 1, drop: 1, take: 1 };
function qkKnife(s, p) { return !!s.qk && s.qk.k === 'gg' && (p.gl || 0) === RELAY.length - 1; }
function qkGear(s, p) { // 이 모드의 총을 쥐여 준다
  var gg = s.qk.k === 'gg', bare = p.mon || prOn(s), g = gg ? RELAY[p.gl || 0] : bare ? 'pistol' : (p.lo = p.lo || [p.bot ? ['rifle', 'rifleb', 'smg', 'carbine', 'lmg'][Math.floor(Math.random() * 5)] : 'rifle', 'pistol'])[0];
  p.w = g === 'knife' ? 'pistol' : g; p.wk = null; p.o = gg || bare ? null : [p.lo[1], null]; p.one = gg; p.ar = s.qk.k === 'dm' || s.qk.k === 'bs' && !p.mon ? 50 : 0; if (p.mon) { p.u = 0; p.sk = [1, p.mon % 3 === 1 ? 1 : 0, 0]; } else if (gg || bare) { p.u = 0; p.sk = [0, 0, 0]; }
  if (p.clip) p.clip.g = {}; gunNews(p, p.w);
}
function qkBuy(s, p, w, now) { // 난전의 총은 모두 무료다. 싸우는 중에 고르면 다음에 태어날 때 든다
  if (s.qk.k === 'gg' || prOn(s) || p.mon || p.t == null || !Object.hasOwn(WEAPONS, w)) return;
  p.lo = p.lo || ['rifle', 'pistol']; p.lo[isSide(w) ? 1 : 0] = w;
  if (p.al && (s.ph === 'prep' || p.safe > now)) qkGear(s, p);
}
function bladeOf(s, m) { return !m.mon && (m.bot ? qkKnife(s, m) : m.hs & 4) ? wears(m, 'knife') : null; } // 칼을 들었으면 그 스킨 번호(기본 칼은 0), 아니면 null
function slash(s, id, p, now) { if (now - (p.slT || 0) < 400) return; p.slT = now; s.ev.push({ q: ++s.seq, t: 'slash', by: id, v: [] }); } // 칼을 휘두르는 모습. 보이기만 하고 피해는 hit이 따로 정한다
function qkLast(s, by, src) { if (bsOn(s)) return !s.pl[s.qk.id].al; return s.qk.w == null && !!(s.qk.ot || qkKnife(s, by) && src === 'knife'); } // 이 처치로 경기가 끝나는가
function qkKill(s, by, src, q) {
  if (gtOn(s)) return gtKill(by, q); if (prOn(s)) { by.k += 2; by.hp = Math.min(100, by.hp + PR.FIND); return; } if (bsOn(s)) return;
  var Q = s.qk, end = qkLast(s, by, src); if (Q.w != null) return;
  if (Q.k === 'dm') s.sc[by.t]++;
  else { if (end || !qkKnife(s, by)) by.gl = Math.min(RELAY.length, (by.gl || 0) + 1); s.sc[by.t] = Math.max(s.sc[by.t], by.gl); if (!end) qkGear(s, by); }
  if (end) { Q.w = by.t; Q.why = Q.k === 'gg' && by.gl === RELAY.length ? by.n + ' 님이 릴레이 완주' : '연장전 처치'; }
}
function qkBad(s, x, y) { // 순간이동 통로, 점프 패드, 대포, 문, 철길 곁이라 서 있으면 안 되는 자리
  var g = GEO[s.map], T = g.train; return (pads(s) || []).concat(g.jp || [], g.guns || []).some(function (o) { return Math.hypot(o[0] - x, o[1] - y) < 70; }) || (g.doors || []).concat(g.hand || []).some(function (r) { return inRect(x, y, 40, r); }) || !!T && Math.abs(x - T.x) < T.w / 2 + 40;
}
function qkSpots(s) { // 태어나거나 AI가 돌아다닐 자리: 시작 위치에서 걸어갈 수 있는 곳을 여섯 칸(180)에 하나씩 [x, y, 높이]
  var g = GEO && GEO[s.map]; if (!g) return [];
  var b = MAPS[s.map].atk, f = field(s, Math.floor(b[0] / CELL), Math.floor(b[1] / CELL)), N = f.W * f.H; if (f.spots) return f.spots;
  f.spots = [];
  for (var l = 0; l < f.open.length; l += N) for (var cy = 3; cy < f.H; cy += 6) for (var cx = 3; cx < f.W; cx += 6) {
    var best = null, bd = 99;
    for (var y = cy - 3; y < Math.min(f.H, cy + 3); y++) for (var x = cx - 3; x < Math.min(f.W, cx + 3); x++) {
      var n = l + x + y * f.W, d = Math.abs(x - cx) + Math.abs(y - cy), px = x * CELL + CELL / 2, py = y * CELL + CELL / 2; if (d >= bd || !(f.d[n] < 1e9) || !f.open[n]) continue;
      if (qkBad(s, px, py)) continue;
      best = [px, py, f.hs[n]]; bd = d;
    }
    if (best) f.spots.push(best);
  }
  return f.spots;
}
function qkSpawn(s, p, now) { // 적에게서 멀고, 적에게 안 보이고, 우리 편과 가까운 자리에서 다시 태어난다
  var g = GEO && GEO[s.map], b = MAPS[s.map][p.t === atkTeam(s) ? 'atk' : 'def'], at = [b[0], b[1], 0], top = -1e9, them = foes(s, p.t), us = living(s, p).filter(function (m) { return m.t === p.t; });
  var gap = function (list, o) { return list.reduce(function (n, m) { return Math.min(n, Math.hypot(m.x - o[0], m.y - o[1])); }, 1200); };
  qkSpots(s).forEach(function (o) {
    var d = gap(them, o), v = d - gap(us, o) * 0.25 + Math.random() * 250 - (d < 400 ? 1000 : 0);
    if (v <= top - 800 || s.zn.some(function (z) { return z.kind === 'burn' && Math.hypot(z.x - o[0], z.y - o[1]) < z.r + 40; })) return;
    if (v > top && them.some(function (m) { return clear(s, m.x, m.y, o[0], o[1], (m.z || 0) + 30, o[2] + 30); })) v -= 800;
    if (v > top) { top = v; at = o; }
  });
  standUp(p); p.x = p.ox = at[0]; p.y = p.oy = at[1]; p.z = p.gz = flAt(s, at[0], at[1], at[2]); p.a = b[2]; p.rsp = 0; p.safe = now + QK.SAFE; p.rs = (p.rs || 0) + 1; p.goal = p.via = null; p.hold = p.up = 0;
  if (g) for (var k = 0, far = -1e9; k < 8; k++) { // 벽을 보고 태어나지 않게 트인 쪽, 되도록 맵 가운데를 본다
    var a = k * Math.PI / 4, r = 0; while (r < 400 && clear(s, p.x, p.y, p.x + Math.cos(a) * (r + 100), p.y + Math.sin(a) * (r + 100), p.z + 30, p.z + 30)) r += 100;
    r += 120 * Math.cos(a - Math.atan2(g.H / 2 - p.y, g.W / 2 - p.x)); if (r > far) { far = r; p.a = a; }
  }
  qkGear(s, p);
}
function qkTick(s, now) {
  if (gtOn(s)) return gtTick(s, now); if (prOn(s)) return prTick(s, now); if (bsOn(s)) return bsTick(s, now);
  var Q = s.qk, n = [0, 1].map(function (t) { return teamOf(s, t); });
  if (!n[0].length && !n[1].length) { s.ph = 'lobby'; return; }
  if (n.every(function (a) { return a.some(function (m) { return !m.bot; }); })) s.vs = 1; // 도중에 사람이 들어와 겨루게 된 경기
  if (Q.w == null && !(n[0].length && n[1].length)) { Q.w = n[0].length ? 0 : 1; Q.why = '상대가 모두 나갔습니다'; }
  if (Q.w == null && now >= s.end) {
    var sum = function (a) { return a.reduce(function (k, m) { return k + m.k; }, 0); }, d = s.sc[0] - s.sc[1] || (Q.k === 'gg' ? sum(n[0]) - sum(n[1]) : 0);
    if (d) { Q.w = d > 0 ? 0 : 1; Q.why = '시간 종료'; } else if (Q.ot) Q.w = -1; else { Q.ot = 1; s.end = now + QK.OT; say(s, '연장전: 다음 처치로 끝납니다', now); }
  }
  if (Q.w != null) { s.ph = 'end'; s.end = now + (now - (s.fin || 0) < 1000 ? s.fsec * 1000 + 1500 : 2500); s.msg = Q.w < 0 ? '무승부' : teamN(s, Q.w) + ' 승리 (' + Q.why + ')'; return; }
  for (var i in s.pl) { var p = s.pl[i]; if (p.t == null) continue;
    if (p.al) { if (p.rsp) { p.rsp = 0; qkGear(s, p); } } // 루미가 되살렸다
    else if (!p.rsp) p.rsp = now + QK.WAIT; else if (now >= p.rsp) qkSpawn(s, p, now); }
}
function qkStab(s, id, p, foe, fd, dt, now) { // 릴레이의 마지막 칼: 보이는 적에게 곧장 달려가 휘두른다. 길이 막혔으면 false
  p.a = Math.atan2(foe.y - p.y, foe.x - p.x); p.safe = 0;
  if (fd <= 65) { if (now >= (p.nf || 0)) { p.nf = now + 700; slash(s, id, p, now); if (Math.random() < 0.7) hurt(s, p, foe, 50, 'knife', 'body', now); } return true; }
  return qkRush(s, p, fd, 40, dt, now);
}
function qkRush(s, p, fd, gap, dt, now) { // 바라보는 쪽으로 곧장 달린다. 길이 막혔으면 false
  if (p.root > now) return true;
  var d = Math.max(0, Math.min(botStep(p, dt, now), fd - gap)), x = p.x + Math.cos(p.a) * d, y = p.y + Math.sin(p.a) * d; if (inWall(s, x, y, 14, p.z) || doorAt(s, x, y) >= 0 || Math.abs(flAt(s, x, y, p.z) - p.gz) > 12) return false;
  p.x = x; p.y = y; p.moving = now + 550; return true;
}
function qkRoam(s, id, p, dt, now) { // 안 보이는 적을 찾아다닌다: 가장 가까운 적 둘레의 자리 셋 가운데 하나로. 길 계산(field)이 넘치지 않게 자리는 반만 쓴다
  var e = prOn(s) ? p.ear : foes(s, p.t).sort(function (a, b) { return Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y); })[0], G = p.goal;
  if (!G || now >= p.goalT || on(s, p, { x: G[0], y: G[1], z: G[2] }, 40)) {
    var L = qkSpots(s).filter(function (o, i) { return i % 2 === 0; }), to = function (o) { return Math.hypot(o[0] - e.x, o[1] - e.y) + Math.abs(o[2] - (e.gz || 0)) * 4; };
    G = p.goal = e ? L.slice().sort(function (a, b) { return to(a) - to(b); })[Math.floor(Math.random() * Math.min(3, L.length))] : L[Math.floor(Math.random() * L.length)]; p.goalT = now + 3000 + Math.random() * 3000; if (prOn(s)) { p.ear = null; p.goalT += 12000; } // 술래는 들은 소리 쪽으로 한 번 가 보고, 못 들었으면 아무 데나 뒤진다
  }
  if (!G) return;
  if (s.qk.k === 'dm') botCast(s, id, p, null, 0, e && near(p, e.x, e.y, 400) ? 'site' : 'go', now);
  if (!(p.root > now)) botMove(s, p, G[0], G[1], botStep(p, dt, now), now, G[2]);
}
function qkGuns(s, id) { // 릴레이에서 앞으로 나올 총 [누가, 총, 스킨]: 내 것은 모두, 남의 것은 겹치지 않게
  var seen = {}, out = []; Object.keys(s.pl).filter(function (k) { return s.pl[k].t != null; }).sort(function (a, b) { return (b === id) - (a === id); }).forEach(function (k) { RELAY.slice(1, -1).forEach(function (w) { var g = gunSkin(s.pl[k], [w]); if (!seen[w + g]) { seen[w + g] = 1; out.push([k, w, g]); } }); }); return out;
}
function qkView(s, p, now) { // 화면에 보내는 것. me 내 총 번호, st 사람마다 몇 번째 총인가, rs 다시 태어나기까지, sf 보호가 남은 시간, lo 다음에 들 총
  var at = s.pz || now, o = { k: s.qk.k, ot: s.qk.ot ? 1 : 0 }; if (s.qk.k === 'gg') { o.g = RELAY; o.st = {}; for (var i in s.pl) if (s.pl[i].t != null) o.st[i] = s.pl[i].gl || 0; }
  o.sh = Object.keys(s.pl).filter(function (k) { return s.pl[k].al && s.pl[k].safe > at; });
  if (p) { o.rs = p.rsp ? Math.max(0, p.rsp - at) : 0; o.sf = Math.max(0, (p.safe || 0) - at); o.lo = p.lo; } if (gtOn(s)) gtView(s, o, at); if (prOn(s)) prView(s, o, at); if (bsOn(s)) bsView(s, o, at); return o;
}
// ---- 거인 술래잡기(gt): 모두 사람(t 0)으로 시작한다. 10초 숨은 뒤 한 명이 거인(p.mon 1)이 되고, 잡힌 사람은 작은 괴물(p.mon 2)이 되어 괴물 편(t 1)으로 다시 나온다. 세 번 해서 점수(p.k)가 높은 사람이 이긴다 ----
// s.qk = { k, n 몇 번째 판, at 거인이 나오는 때, big 거인의 번호, mx 거인의 처음 체력, was 거인을 해 본 사람, rvT 다음에 위치를 드러낼 때 }. p.t0 = 대기방에서 고른 팀(경기가 끝나면 돌아간다)
// HP: 사람 한 명마다 더해지는 거인 체력 [기본, 학생, AI]. V: 초당 걸음 [, 거인, 작은 괴물, 보스전의 거신, 숨바꼭질의 물건]. src/giant.js의 GSPEED와 짝 (test.js가 확인)
var GT = { ROUNDS: 3, MIN: 6, HIDE: 10000, MS: 120000, TURN: 2500, BACK: 5500, END: 4500, HP: [400, 1100, 250], V: [0, 140, 158, 118, 130], REACH: [0, 125, 75, 150, 0], STOMP: 230 };
var GT_OK = { skin: 1, acct: 1, join: 1, say: 1, mark: 1, door: 1, lamp: 1, palm: 1, wind: 1, ball: 1, team: 1, ok: 1 }; // 괴물도 할 수 있는 일. 나머지 신호(총, 스킬, 설치)는 받지 않는다
function gtOn(s) { return !!s.qk && s.qk.k === 'gt'; }
function tagOn(s) { return gtOn(s) || prOn(s); } // 편이 계속 바뀌고 세 판을 하는 두 술래잡기
function gtMen(s) { return Object.keys(s.pl).filter(function (k) { return s.pl[k].t != null; }); }
function gtBegin(s) {
  while (gtMen(s).length < GT.MIN) { var t = teamOf(s, 0).length > teamOf(s, 1).length ? 1 : 0; addBot(s, t); s.pl['b' + s.nid].fill = 1; } // 사람이 적으면 AI가 채우고, 끝나면 나간다
  gtMen(s).forEach(function (k) { s.pl[k].t0 = s.pl[k].t; }); s.qk.was = {};
}
function gtReset(s) { gtMen(s).forEach(function (k) { var p = s.pl[k]; p.t = 0; p.mon = 0; p.gd = 0; p.rsp = 0; }); s.qk.n = s.rd + 1; s.qk.big = null; s.qk.mx = 0; s.sc = [gtMen(s).length, 0]; }
function gtBack(s) { for (var k in s.pl) { var p = s.pl[k]; if (p.fill) { delete s.pl[k]; continue; } if (p.t != null && p.t0 != null) p.t = p.t0; p.t0 = null; p.mon = 0; } s.qk = null; }
function gtJoin(s, p, e) { // 도중에 온 사람: 대기방 자리를 맡아 두고, 거인이 나오기 전이면 사람으로, 나온 뒤면 작은 괴물로 들어온다
  if (p.t != null || s.ph === 'over') return; var n = function (t) { return gtMen(s).filter(function (k) { return s.pl[k].t0 === t; }).length; }, t = e.team === 1 ? 1 : 0;
  if (n(t) >= MAXTEAM) t = 1 - t; if (n(t) >= MAXTEAM) return;
  p.t0 = t; p.t = prOn(s) ? 1 : 0; p.mon = 0; p.c = freeChar(s, 0, charOk(e.char, p) ? e.char : p.c, p);
}
function gtLive(s, now) { s.qk.at = now + GT.HIDE; s.end = now + GT.HIDE + GT.MS; s.qk.rvT = s.qk.at + 15000; s.qk.rvN = 0; }
function gtNews(s, what, id, by) { var p = s.pl[id]; s.ev.push({ q: ++s.seq, t: 'gtx', by: by ? id : '', z: p.z || 0, v: [what, id, Math.round(p.x), Math.round(p.y), +p.a.toFixed(2)] }); }
function gtTurn(s, id, mon, now) { // 괴물이 된다
  var p = s.pl[id], Q = s.qk; p.t = 1; p.mon = mon; qkSpawn(s, p, now); p.kitCD = []; p.cq = []; p.kt = 0;
  if (mon === 1) { Q.big = id; Q.was[id] = 1; Q.mx = GT.HP[0]; gtMen(s).forEach(function (k) { if (k !== id) Q.mx += GT.HP[s.pl[k].bot ? 2 : 1]; }); p.hp = Q.mx; say(s, p.n + ' 님이 거인이 되었습니다', now); s.rv.push({ x: p.x, y: p.y, r: 300, end: now + 3000, team: 0 }); }
  gtNews(s, mon === 1 ? 'up' : 'turn', id);
}
function gtPick(s, up) { // 아직 거인(술래)을 안 해 본 사람 가운데 한 명. 학생이 AI보다 세 배 잘 뽑힌다
  var new1 = up.filter(function (k) { return !s.qk.was[k]; }), bag = [];
  (new1.length ? new1 : up).forEach(function (k) { for (var i = 0; i < (s.pl[k].bot ? 1 : 3); i++) bag.push(k); });
  return bag[Math.floor(Math.random() * bag.length)];
}
function gtRise(s, now) { var k = gtPick(s, gtMen(s).filter(function (k) { return s.pl[k].al; })); if (k) gtTurn(s, k, 1, now); }
function gtTick(s, now) {
  var Q = s.qk, men = gtMen(s); if (!men.length) { s.ph = 'lobby'; return; }
  if (Q.big == null && now >= Q.at) gtRise(s, now);
  men.forEach(function (k) { var p = s.pl[k];
    if (p.al) { if (p.rsp) { p.rsp = 0; qkGear(s, p); } } // 루미가 되살렸다: 아직 사람이다
    else if (k === Q.big) {}
    else if (!p.rsp) p.rsp = now + (Q.big == null ? 1000 : p.mon ? GT.BACK : GT.TURN);
    else if (now >= p.rsp) { if (Q.big == null) qkSpawn(s, p, now); else gtTurn(s, k, 2, now); } });
  var man = men.filter(function (k) { return !s.pl[k].mon && s.pl[k].al; }), big = s.pl[Q.big]; s.sc = [man.length, men.filter(function (k) { return s.pl[k].mon; }).length];
  if (Q.big == null) return;
  if (now >= Q.rvT) { // 거인이 나온 뒤 15초마다 2.5초씩(마지막 30초는 계속) 숨은 사람이 괴물에게 보인다
    man.forEach(function (k) { s.rv.push({ x: s.pl[k].x, y: s.pl[k].y, r: 90, end: now + 650, team: 1 }); });
    Q.rvN = (Q.rvN || 0) + 1; Q.rvT = now + (Q.rvN % 5 || s.end - now < 30000 ? 500 : 13000);
  }
  if (!big || !big.al) gtEnd(s, 0, big ? '거인을 쓰러뜨렸습니다' : '거인이 나갔습니다', now);
  else if (!man.length) gtEnd(s, 1, '모두 잡았습니다', now);
  else if (now >= s.end) gtEnd(s, 0, '끝까지 버텼습니다', now);
}
function gtEnd(s, side, why, now) { // 끝까지 남은 사람(숨바꼭질에서는 물건)은 5점
  if (!side) gtMen(s).forEach(function (k) { if (!s.pl[k].mon === gtOn(s) && s.pl[k].al) s.pl[k].k += 5; });
  s.ph = 'end'; s.end = now + GT.END; s.msg = teamN(s, side) + ' 승리 (' + why + ')';
}
function gtNext(s, now) { // 다음 판. 세 번 했으면 점수 순서로 위의 절반(셋까지)이 이긴다
  if (++s.rd < GT.ROUNDS) return startRound(s, now);
  var men = gtMen(s).sort(function (a, b) { a = s.pl[a]; b = s.pl[b]; return b.k - a.k || a.d - b.d; }), win = Math.max(1, Math.min(3, Math.floor(men.length / 2))), top = s.pl[men[0]];
  men.forEach(function (k, i) { s.pl[k].t = i < win ? 0 : 1; s.pl[k].mon = 0; s.pl[k].hp = Math.min(100, s.pl[k].hp); });
  s.men = [[], []]; seat(s, 1); s.vs = [0, 1].every(function (t) { return teamOf(s, t).some(function (m) { return !m.bot; }); }) ? 1 : 0;
  finish(s, 0, '', now); s.msg = '1등 ' + top.n + ' (' + top.k + '점)';
}
function gtKill(by, q) { // 잡기 2점, 작은 괴물 1점(처치마다 저절로 1). 괴물이 쓰러진 것은 잡힌 횟수에 넣지 않는다
  if (by.mon) by.k++; if (q.mon) q.d--;
}
function gtHarm(by, n) { var was = by.gd || 0; by.gd = was + n; by.k += Math.floor(by.gd / 300) - Math.floor(was / 300); } // 거인에게 준 피해 300마다 1점
function gtPart(q, p) { return Math.cos(Math.atan2(p.y - q.y, p.x - q.x) - q.a) < -0.25 ? 'head' : 'body'; } // 거인은 등의 핵이 약점이고 머리와 다리는 몸과 같다. 화면의 backHit과 짝
function gtAct(s, id, p, e, now) { // 괴물의 공격과 스킬. 재사용 시간은 서버가 잰다
  var big = p.mon === 1, cd = p.kitCD || (p.kitCD = []); if (p.root > now || p.tst > now) return;
  if (e.t === 'claw' && now - (p.kt || 0) >= (big ? 1050 : 450)) {
    p.kt = now; p.safe = 0; p.sn = (p.sn || 0) + 1; gtNews(s, 'claw', id, 1);
    s.dl.push({ at: now + (big ? 300 : 100), k: 'claw', x: p.x, y: p.y, z: p.z || 0, r: GT.REACH[p.mon], by: id, team: 1 }); // 거인은 팔을 든 뒤 0.3초에 내려친다
  }
  if (e.t !== 'use' || p.sil > now || cd[e.k] > now) return;
  if (e.k === 0) { cd[0] = now + (big ? 8700 : 5700); p.safe = 0; p.fs = now + 450; p.fm = big ? 4 : 2; p.hop = now + 1300; gtNews(s, big ? 'dash' : 'leap', id, 1); }
  if (e.k === 1 && big) { cd[1] = now + 13700; p.safe = 0; gtNews(s, 'stomp', id, 1); soon(s, id, p, 'stomp', GT.STOMP, 0.9, now); }
}
function gtLand(s, d, hit, now) {
  var p = s.pl[d.by]; if (!p || !p.mon) return;
  if (d.k === 'stomp') { hit.forEach(function (v) { v.tar = now + 2000; hurt(s, p, v, 30, 'stomp', 'body', now); }); s.ev.push({ q: ++s.seq, t: 'boom', by: '', z: d.z, v: [d.x, d.y, d.r] }); return; }
  if (!p.al) return; var big = p.mon === 1, n = 0;
  foes(s, 1).map(function (v) { return [Math.hypot(v.x - p.x, v.y - p.y), v]; }).sort(function (a, b) { return a[0] - b[0]; }).forEach(function (o) { // 거인은 앞의 모두, 작은 괴물은 가장 가까운 한 명
    var v = o[1], off = Math.atan2(v.y - p.y, v.x - p.x) - p.a; if (n && !big || !on(s, v, p, d.r) || o[0] > 30 && Math.cos(off) < 0.5 || !sees(s, p, v)) return;
    n++; hurt(s, p, v, big ? 200 : bsOn(s) ? 25 : 50, 'claw', 'body', now);
  });
}
function gtHunt(s, id, p, foe, fd, dt, now) { // 괴물 AI: 보이는 사람에게 달려가 할퀴고, 안 보이면 찾아다닌다
  var big = p.mon === 1, cd = p.kitCD || []; if (!foe || fd > 700) return qkRoam(s, id, p, dt, now);
  p.a = Math.atan2(foe.y - p.y, foe.x - p.x);
  if (fd < GT.REACH[p.mon] * 0.8) { if (now >= (p.nf || 0)) { p.nf = now + (big ? 1500 : 800); if (Math.random() < 0.8) gtAct(s, id, p, { t: 'claw' }, now); } return; }
  if (big && fd < GT.STOMP - 40 && !(cd[1] > now)) gtAct(s, id, p, { t: 'use', k: 1 }, now); else if (fd > 170 && fd < 380 && !(cd[0] > now)) gtAct(s, id, p, { t: 'use', k: 0 }, now);
  if (!qkRush(s, p, fd, 30, dt, now)) qkRoam(s, id, p, dt, now);
}
function gtFlee(s, p, dt, now) { // 사람 AI: 괴물이 가까우면 먼 자리로 달아나고, 아니면 자리를 잡고 있다가 이따금 옮긴다
  var them = foes(s, 0), gap = function (x, y) { return them.reduce(function (n, m) { return Math.min(n, Math.hypot(m.x - x, m.y - y) * (m.mon === 1 ? 1 : 1.8)); }, 1200); }, hot = gap(p.x, p.y) < 380, G = p.goal;
  if (!G || now >= p.goalT || hot && gap(G[0], G[1]) < 380) {
    var L = qkSpots(s).filter(function (o, i) { return i % 2 === 0; }), v = function (o) { return gap(o[0], o[1]) - Math.hypot(o[0] - p.x, o[1] - p.y) * 0.5 + Math.random() * 300; };
    G = p.goal = L.map(function (o) { return [v(o), o]; }).sort(function (a, b) { return b[0] - a[0]; }).map(function (o) { return o[1]; })[0]; p.goalT = now + 5000 + Math.random() * 5000;
  }
  if (!G || on(s, p, { x: G[0], y: G[1], z: G[2] }, 40) || p.rt && !hot) return; // 거인이 멀면 멈춰서 쏜다
  if (!(p.root > now)) botMove(s, p, G[0], G[1], botStep(p, dt, now), now, G[2]);
}
function gtView(s, o, at) { // 화면에 보내는 것. mn 누가 괴물인가(1 거인, 2 작은 괴물), hp 거인의 [체력, 처음 체력], on 거인이 나올 때까지, n 몇 번째 판
  o.mn = {}; gtMen(s).forEach(function (k) { if (s.pl[k].mon) o.mn[k] = s.pl[k].mon; }); o.n = s.qk.n;
  var b = s.pl[s.qk.big]; if (b) o.hp = [Math.max(0, b.hp), s.qk.mx]; if (s.ph === 'live' && s.qk.big == null) o.on = Math.max(0, s.qk.at - at);
}

// ---- 물건 숨바꼭질(pr): 숨는 편(t 0)은 처음부터 물건(p.mon 4, p.pp 물건 번호)이고, 술래(t 1)는 20초 동안 눈을 가렸다가 권총으로 찾는다. 들킨 사람도 술래가 된다. 세 판의 점수(p.k)로 겨룬다 ----
// s.qk = { k, n 몇 번째 판, at 술래가 눈을 뜨는 때, rvT 다음에 모두가 소리를 내는 때, was 술래를 해 본 사람, dc 진짜 물건들 [x, y, 높이, 물건 번호, 각도], dq 그것이 바뀐 번호 }. 판을 시작하고 나가는 일은 거인 술래잡기의 gtBegin, gtJoin, gtNext, gtBack을 함께 쓴다
// N은 src/props.js PROPS의 수와 같아야 한다 (test.js가 본다). MISS 빗나간 한 발에 깎이는 술래의 체력, FIND 찾으면 차는 체력, OUT 체력이 다한 술래가 쉬는 시간
var PR = { N: 10, FAKE: 44, HIDE: 20000, MS: 120000, TURN: 2500, OUT: 6000, MISS: 6, FIND: 40, CHG: 3000, TAUNT: 12000, HONK: 20000 };
function prOn(s) { return !!s.qk && s.qk.k === 'pr'; }
function prNook(s, o) { // 빈 자리 o에서 가까운 벽 쪽으로 붙인 자리 [x, y, 높이]: 물건은 길 한가운데보다 벽에 붙어 있어야 그럴듯하다
  for (var k = 0, a0 = Math.floor(Math.random() * 8), best = null; k < 8; k++) for (var a = (a0 + k) * Math.PI / 4, r = 10; r <= 110 && (!best || r < best[3]); r += 10) {
    var x = o[0] + Math.cos(a) * r, y = o[1] + Math.sin(a) * r, z = flAt(s, x, y, o[2]); if (Math.abs(z - o[2]) > 12 || doorAt(s, x, y) >= 0) break;
    if (!inWall(s, x, y, 18, z)) continue;
    x -= Math.cos(a) * 10; y -= Math.sin(a) * 10; if (!qkBad(s, x, y)) best = [x, y, flAt(s, x, y, o[2]), r]; break;
  }
  return best ? best.slice(0, 3) : o;
}
function prReset(s) { // 술래를 뽑고(여덟 명부터는 둘) 진짜 물건을 새로 흩어 놓는다
  var Q = s.qk, men = gtMen(s), kind = function () { return Math.floor(Math.random() * PR.N); }, L = qkSpots(s).slice(); Q.n = s.rd + 1; Q.at = 0; Q.dc = [];
  men.forEach(function (k) { var p = s.pl[k]; p.t = 0; p.mon = 4; p.pp = kind(); p.pa = 0; p.rsp = p.spT = 0; p.ph = 100; p.goal = p.ear = null; });
  for (var n = men.length >= 8 ? 2 : 1; n--;) { var k = gtPick(s, men.filter(function (k) { return s.pl[k].mon; })); if (k) { Q.was[k] = 1; s.pl[k].t = 1; s.pl[k].mon = 0; } }
  while (L.length && Q.dc.length < PR.FAKE) { var at = prNook(s, L.splice(Math.floor(Math.random() * L.length), 1)[0]); if (!Q.dc.some(function (o) { return Math.hypot(o[0] - at[0], o[1] - at[1]) < 60; })) Q.dc.push(at.map(Math.round).concat(kind(), +(Math.random() * 6.28).toFixed(2))); }
  Q.dq = ++s.seq; s.sc = [teamOf(s, 0).length, teamOf(s, 1).length];
}
function prLive(s, now) { var Q = s.qk; Q.at = now + PR.HIDE; s.end = Q.at + PR.MS; Q.rvT = Q.at + 15000; }
function prHonk(s, id, now) { // 물건이 내는 소리: 낸 사람은 1점, 술래에게는 어림잡은 자리만 알린다
  var p = s.pl[id], a = Math.random() * 6.28, r = Math.random() * 90, x = Math.round(p.x + Math.cos(a) * r), y = Math.round(p.y + Math.sin(a) * r); p.k++;
  s.ev.push({ q: ++s.seq, t: 'gtx', by: '', z: p.z || 0, v: ['honk', id, x, y, 0] });
  teamOf(s, 1).forEach(function (m) { if (m.bot && Math.random() < 0.6 && (!m.ear || near(m, x, y, Math.hypot(m.ear.x - m.x, m.ear.y - m.y)))) { m.ear = { x: x, y: y, gz: p.gz }; m.goal = null; } });
}
function prAct(s, id, p, e, now) { // 숨은 사람의 Q 다른 물건 되기(e.n은 겨눈 물건 번호, 없으면 아무거나)와 E 놀리기
  var cd = p.kitCD || (p.kitCD = []); if (e.t !== 'use' || cd[e.k] > now) return;
  if (e.k === 0) { cd[0] = now + PR.CHG - 200; p.pp = e.n >= 0 && e.n < PR.N && e.n % 1 === 0 ? e.n : (p.pp + 1 + Math.floor(Math.random() * (PR.N - 1))) % PR.N; gtNews(s, 'chg', id); }
  if (e.k === 1 && now >= s.qk.at) { cd[1] = now + PR.TAUNT - 200; prHonk(s, id, now); }
}
function prTick(s, now) {
  var Q = s.qk, men = gtMen(s); if (!men.length) { s.ph = 'lobby'; return; }
  men.forEach(function (k) { var p = s.pl[k];
    if (p.al) { if (!p.mon && p.hp <= 0) { p.al = false; p.kb = null; p.rsp = now + PR.OUT; gtNews(s, 'out', k); } } // 너무 많이 빗맞힌 술래
    else if (!p.rsp) p.rsp = Math.max(Q.at, now + PR.TURN);
    else if (now >= p.rsp) { var found = p.mon; p.t = 1; p.mon = 0; qkSpawn(s, p, now); if (found) gtNews(s, 'seek', k); } });
  var man = men.filter(function (k) { return s.pl[k].mon && s.pl[k].al; }); s.sc = [man.length, men.length - man.length];
  if (now >= Q.rvT) { man.forEach(function (k) { prHonk(s, k, now); }); Q.rvT = now + (s.end - now < 35000 ? PR.HONK / 2 : PR.HONK); }
  if (!man.length) gtEnd(s, 1, '모두 찾았습니다', now);
  else if (!men.some(function (k) { return !s.pl[k].mon; })) gtEnd(s, 0, '술래가 나갔습니다', now);
  else if (now >= s.end) gtEnd(s, 0, '끝까지 숨었습니다', now);
}
function prSpot(q, d, now) { // 술래 AI의 눈: 움직이는 물건은 멀리서도 알아채고, 가만히 있는 물건은 가까이에서 이따금 의심한다
  if (!(q.spT > now) && (q.moving > now ? d < 600 : d < 240 && Math.random() < 0.012)) q.spT = now + 3500; return q.spT > now;
}
function prHide(s, id, p, dt, now) { // 숨는 AI: 술래에게서 먼 벽 곁에 붙어 꼼짝 않고, 맞으면 달아나 다른 물건이 된다
  if (p.hp < p.ph) { p.ph = p.hp; p.goal = null; p.fs = now + 3000; p.fm = 1.3; prAct(s, id, p, { t: 'use', k: 0 }, now); }
  if (!p.goal) {
    var them = foes(s, 0), v = function (o) { return them.reduce(function (n, m) { return Math.min(n, Math.hypot(m.x - o[0], m.y - o[1])); }, 1200) - Math.hypot(o[0] - p.x, o[1] - p.y) * 0.4 + Math.random() * 700; };
    var o = qkSpots(s).map(function (o) { return [v(o), o]; }).sort(function (a, b) { return b[0] - a[0]; })[0]; if (!o) return; p.goal = prNook(s, o[1]); p.goalT = now + 18000;
  }
  var G = p.goal; if (now < p.goalT && !on(s, p, { x: G[0], y: G[1], z: G[2] }, 14) && !(p.root > now)) botMove(s, p, G[0], G[1], botStep(p, dt, now), now, G[2]);
}
function prView(s, o, at) { // 화면에 보내는 것. mn 물건인 사람, pp 저마다 무슨 물건인가, on 술래가 눈을 뜰 때까지, n 몇 번째 판
  o.mn = {}; o.pp = {}; gtMen(s).forEach(function (k) { if (s.pl[k].mon) { o.mn[k] = 4; o.pp[k] = s.pl[k].pp; } }); o.n = s.qk.n; if (s.ph === 'live' && s.qk.at > at) o.on = s.qk.at - at;
}
// ---- 클랜 보스전(bs): s.raid = { no 클랜 번호, n 클랜 이름 }인 방에서만 열린다(server.js의 live.raid). 같은 클랜 두 명~다섯 명(t 0)이 AI가 움직이는 코어 거신(p.mon 3, t 1) 하나를 잡는다 ----
// 혼자서는 못 깨게 하는 것: 앞은 피해 35%라 한 명이 끌고 다른 사람이 등을 쏴야 하고, 체력 70%와 35%에 켜지는 보호막은 발판을 여러 명이 함께 밟아야 풀리고, 잡힌 사람은 동료가 구하고, 함께 막기 원은 나눠 맞아야 하고, 쓰러지면 동료가 일으킨다
// s.qk = { k, id 거신의 번호, n 시작한 사람 수, mx 처음 체력, st 몇 단계(1~3), tg 노리는 사람, sh 보호막 { ps 발판, p 함께 밟은 ms, at 터지는 때 }, mk 함께 막기 { id, at }, gr 붙잡음 { id, at, hp }, free 힘이 빠져 앞뒤 모두 아픈 때까지, dn 일으키는 중 { 누구: ms }, dm 준 피해, t0 시작한 때 }
var BS = { MIN: 2, MS: 420000, HP: 14000, FRONT: 0.35, CUT: [0.7, 0.35], HOLD: 3000, SHIELD: 25000, STUN: 6000, RISE: 2500, PAD: 60, SHARE: 140, SHARE_MS: 4000, GRAB_MS: 7000, STOMP: 260, ROCK: 95, TURN: 1.5, END: 4500, HEAL: 4000, SKILL: 25000 };
var BS_NAME = '코어 거신', BS_PADS = [[0, -430], [409, -133], [253, 348], [-253, 348], [-409, -133]]; // 발판이 켜지는 자리: 경기장 한가운데에서 잰 거리
function bsOn(s) { return !!s.qk && s.qk.k === 'bs'; }
function bsMen(s) { return teamOf(s, 0); }
function raidReady(s) { // 같은 클랜 사람만, 서로 다른 두 명부터. 한 사람이 창 둘이나 계정 둘로 채우는 것은 한 명으로 센다
  dropBots(s); for (var k in s.pl) if (s.pl[k].t != null && warSide(s, s.pl[k]) !== 0) s.pl[k].t = null;
  return bsMen(s).filter(function (p, i, a) { return !a.slice(0, i).some(function (q) { return q.dev && q.dev === p.dev || q.acct && q.acct === p.acct; }); }).length >= BS.MIN;
}
function bsBegin(s) { addBot(s, 1); var id = 'b' + s.nid, b = s.pl[id]; b.mon = 3; b.c = 'bolt'; b.n = BS_NAME; s.qk.id = id; s.qk.n = bsMen(s).length; s.qk.mx = Math.round(BS.HP * s.qk.n * (s.qk.n === 2 ? 0.75 : 1 + 0.06 * (s.qk.n - 2))); } // 많을수록 등을 더 오래 때리므로 한 사람 몫도 조금씩 는다. 둘이면 등을 쏠 사람이 하나뿐이라 줄인다
function bsReset(s) { var Q = s.qk, b = s.pl[Q.id], g = GEO && GEO[s.map]; Q.st = 1; Q.dn = {}; Q.dm = {}; Q.sh = Q.mk = Q.gr = Q.tg = null; b.hp = Q.mx; b.ar = 0; if (g) { b.x = g.W / 2; b.y = g.H / 2; } b.a = Math.PI; s.orb = []; s.sc = [0, 0]; for (var k in s.pl) if (!s.pl[k].bot && s.pl[k].t === 0) Q.dm[k] = 0; }
function bsLive(s, now) { var Q = s.qk; s.end = now + BS.MS; Q.t0 = Q.tk = now; Q.busy = now + 1500; Q.cd = { stomp: now + 7000, rock: now + 9000, share: now + 16000, grab: now + 24000 }; bsNews(s, 'wake'); }
function bsNews(s, what, v) { s.ev.push({ q: ++s.seq, t: 'bsx', by: '', z: 0, v: [what].concat(v || []) }); }
function bsDmg(s, by, q, dmg, src, part, now) { // 거신이 실제로 받는 피해. 보호막 중에는 0, 힘이 빠졌을 때는 앞에서도 그대로 다 받는다
  var Q = s.qk, id = by && idOf(s, by); if (Q.sh || by && by.t === q.t || !(dmg > 0)) { if (Q.sh && by && now - (Q.bt || 0) > 300) { Q.bt = now; bsNews(s, 'block', [Math.round(q.x), Math.round(q.y)]); } return 0; }
  dmg = part === 'head' || Q.free > now ? dmg : (WEAPONS[src] || src === 'knife') ? dmg * BS.FRONT : Math.min(dmg, 150); // 스킬은 방향을 보지 않는다
  dmg = Math.max(1, Math.round(dmg)); var floor = Q.st < 3 ? Math.ceil(Q.mx * BS.CUT[Q.st - 1]) : 0; dmg = Math.min(dmg, q.hp - floor); // 보호막이 켜지는 체력 밑으로는 한 번에 못 내린다
  if (id && Q.dm[id] != null) { var was = Q.dm[id]; Q.dm[id] += dmg; by.k += Math.floor(Q.dm[id] / 1000) - Math.floor(was / 1000); if (Q.gr && Q.gr.id !== id) Q.gr.hp -= dmg; } // 피해 1000마다 1점
  return dmg;
}
function bsTurn(p, a, max) { var d = Math.atan2(Math.sin(a - p.a), Math.cos(a - p.a)); p.a += clamp(d, -max, max); return Math.abs(d); }
function bsShield(s, now) {
  var Q = s.qk, g = GEO[s.map], n = clamp(Math.ceil(bsMen(s).length * 0.75), 2, 4), off = Math.floor(Math.random() * 5);
  Q.gr = Q.mk = null; s.dl = []; Q.sh = { p: 0, at: now + BS.SHIELD, ps: BS_PADS.map(function (o, i, a) { o = a[(i * 2 + off) % 5]; return [Math.round(g.W / 2 + o[0]), Math.round(g.H / 2 + o[1])]; }).slice(0, n) }; // 두 칸씩 건너뛰어 서로 먼 자리부터
  bsNews(s, 'shield', [Q.st]); bsMinions(s, now);
}
function bsMinions(s, now) { // 발판을 밟는 사람을 방해하는 작은 골렘
  var b = s.pl[s.qk.id], has = teamOf(s, 1).filter(function (m) { return m.mon === 2; }).length, n = Math.max(1, bsMen(s).length - 1);
  for (; has < n; has++) { addBot(s, 1); var id = 'b' + s.nid, m = s.pl[id], a = has * 2.4 + b.a; m.mon = 2; m.c = 'bolt'; m.n = '작은 골렘'; standUp(m); qkGear(s, m); m.x = m.ox = b.x + Math.cos(a) * 70; m.y = m.oy = b.y + Math.sin(a) * 70; m.a = a; m.nf = now + 1500; m.g = 0; gtNews(s, 'turn', id); }
}
function bsBreak(s, now) { // 발판을 함께 다 밟았다: 거신이 한동안 쓰러지고, 모두의 스킬과 필살기가 찬다
  var Q = s.qk; Q.sh = null; Q.st++; Q.free = Q.busy = now + BS.STUN; Q.tg = null; for (var k in Q.cd) Q.cd[k] = Math.max(Q.cd[k], Q.free + 2500);
  for (k in s.pl) if (s.pl[k].mon === 2) delete s.pl[k];
  bsMen(s).forEach(function (p) { p.u = ULT; p.sk = [1, 1, 1]; p.kitCD = []; }); bsNews(s, 'break', [Q.st]);
}
function bsRise(s, id, now) { var p = s.pl[id], at = [p.x, p.y, p.a]; standUp(p); p.x = p.ox = at[0]; p.y = p.oy = at[1]; p.a = at[2]; p.z = p.gz = flAt(s, p.x, p.y, 0); p.rs = (p.rs || 0) + 1; qkGear(s, p); p.ar = 0; p.hp = 60; p.safe = now + 1500; p.down = 0; bsNews(s, 'rise', [id]); }
function bsTick(s, now) {
  var Q = s.qk, b = s.pl[Q.id], men = bsMen(s), d = Math.min(250, now - Q.tk); if (d < 100) return; Q.tk = now; s.dr = [];
  if (!men.length) { s.ph = 'lobby'; return; }
  if (!b || !b.al) return bsEnd(s, 0, '', now);
  var up = men.filter(function (p) { return p.al; }); if (!up.length) return bsEnd(s, 1, '모두 쓰러졌습니다', now);
  if (men.length < BS.MIN) return bsEnd(s, 1, '혼자서는 싸울 수 없습니다', now); if (now >= s.end) return bsEnd(s, 1, '시간이 끝났습니다', now);
  for (var k in s.pl) { var p = s.pl[k]; if (p.mon === 2 && !p.al) { delete s.pl[k]; continue; } if (p.t !== 0) continue;
    if (p.al) { if (p.down) { p.down = 0; qkGear(s, p); } delete Q.dn[k]; // 루미가 되살린 사람은 총을 다시 받는다
      if (p.hp + p.ar < (p.lh || 0)) p.lt = now; p.lh = p.hp + p.ar; if (now - (p.lt || 0) > BS.HEAL && p.hp < 100) { p.hp = Math.min(100, p.hp + 2); p.lh = p.hp + p.ar; } // 4초 동안 안 맞으면 천천히 낫는다
      if (now - (p.skT || Q.t0) > BS.SKILL) { p.skT = now; p.sk = p.sk.map(function (n) { return Math.max(1, n); }); p.u = Math.min(ULT, (p.u || 0) + 1); } continue; }
    if (!p.down) { p.down = 1; p.lh = 0; bsNews(s, 'down', [k]); }
    var by = up.filter(function (q) { return near(q, p.x, p.y, 75) && !(Q.gr && s.pl[Q.gr.id] === q); }).length; Q.dn[k] = Math.max(0, (Q.dn[k] || 0) + (by ? d * (1 + (by - 1) * 0.5) : -d)); if (Q.dn[k] >= BS.RISE) { delete Q.dn[k]; bsRise(s, k, now); } }
  if (Q.sh) {
    var S = Q.sh, on1 = S.ps.map(function (o) { return up.filter(function (p) { return near(p, o[0], o[1], BS.PAD); }).length ? 1 : 0; }); S.on = on1; // 발판끼리 멀어서 한 사람이 둘을 밟을 수 없다
    S.p = on1.every(Boolean) ? S.p + d : Math.max(0, S.p - d); if (S.p >= BS.HOLD) bsBreak(s, now);
    else if (now >= S.at) { S.at = now + BS.SHIELD; bsNews(s, 'burst'); up.forEach(function (p) { hurt(s, b, p, 50, 'burst', 'body', now); }); bsMinions(s, now); }
    return;
  }
  if (Q.st < 3 && b.hp <= Math.ceil(Q.mx * BS.CUT[Q.st - 1])) return bsShield(s, now);
  if (Q.mk) { var m = s.pl[Q.mk.id]; if (!m || !m.al) Q.mk = null; else if (now >= Q.mk.at) { var inn = up.filter(function (p) { return near(p, m.x, m.y, BS.SHARE); }), n = Math.round((70 + 25 * up.length) / inn.length); Q.mk = null; bsNews(s, 'crash', [Math.round(m.x), Math.round(m.y), inn.length]); inn.forEach(function (p) { hurt(s, b, p, n, 'share', 'body', now); }); } }
  if (Q.gr) { var c = s.pl[Q.gr.id]; if (!c || !c.al) { Q.gr = null; Q.busy = now + 800; } else if (Q.gr.hp <= 0) { Q.gr = null; c.root = c.jammed = 0; c.safe = now + 1000; Q.busy = now + 2000; bsNews(s, 'free', [idOf(s, c)]); }
    else if (now >= Q.gr.at) { Q.gr = null; Q.busy = now + 1000; bsNews(s, 'crush', [idOf(s, c)]); hurt(s, b, c, 999, 'crush', 'body', now); } else c.root = c.jammed = now + 400; }
}
function bsEnd(s, side, why, now) { // 깨면 걸린 시간을 적는다. 순위표에 남기는 것은 server.js(raidOf)
  var Q = s.qk; Q.w = side; Q.why = why; Q.ms = now - Q.t0; Q.sh = Q.mk = Q.gr = null; for (var k in s.pl) if (s.pl[k].mon === 2) delete s.pl[k];
  s.ph = 'end'; s.end = now + (now - (s.fin || 0) < 1000 ? s.fsec * 1000 + 1500 : BS.END); s.msg = side ? '도전 실패 (' + why + ')' : BS_NAME + '을 쓰러뜨렸습니다!'; bsNews(s, side ? 'lose' : 'win');
}
function bsDone(s, now) { var Q = s.qk; finish(s, Q.w ? -1 : 0, '', now); s.msg = Q.w ? '도전 실패' : s.raid.n + ' 클랜이 ' + BS_NAME + '을 쓰러뜨렸습니다!'; }
function bsBack(s) { dropBots(s); s.qk = null; for (var k in s.pl) s.pl[k].down = 0; }
function raidOf(s) { // 깬 경기의 기록: 끝까지 있던, 피해를 준 로그인한 사람
  if (!bsOn(s) || s.ph !== 'over' || s.win !== 0) return null; var ids = Object.keys(s.pl).filter(function (k) { return s.pl[k].t === 0 && s.pl[k].acct && s.qk.dm[k] > 0; }).map(function (k) { return s.pl[k].acct; });
  return { no: s.raid.no, ms: Math.round(s.qk.ms), n: s.qk.n, ids: ids.filter(function (o, i) { return ids.indexOf(o) === i; }) };
}
function bsThink(s, id, p, dt, now) { // 거신의 AI. 스킬에 묶이거나 밀리거나 자리가 바뀌지 않는다
  var Q = s.qk, up = bsMen(s).filter(function (m) { return m.al; }), k;
  KIT_ST.concat('root', 'tst', 'sil', 'flp', 'hvy', 'knl', 'fgt', 'jammed', 'dazzle', 'tar', 'press', 'warp', 'coil', 'law', 'debt').forEach(function (f) { p[f] = 0; }); p.fx = p.fly = p.rp = p.ct = p.owe = null; p.up = 0;
  if (p.hx != null && Math.hypot(p.x - p.hx, p.y - p.hy) > 1) { p.x = p.hx; p.y = p.hy; } p.z = p.gz = flAt(s, p.x, p.y, 0); p.hx = p.x; p.hy = p.y;
  if (Q.sh || now < Q.busy || !up.length) return;
  var turn = BS.TURN * (Q.st === 3 ? 1.25 : 1) * dt / 1000;
  if (Q.gr) { var c = s.pl[Q.gr.id]; if (c) bsTurn(p, Math.atan2(c.y - p.y, c.x - p.x), turn * 2); return; }
  var T = s.pl[Q.tg]; if (!T || !T.al || T.t !== 0 || now > Q.tgT) { // 8초마다 노리는 사람을 바꾼다: 가까운 사람을 고르되, 되도록 방금 노린 사람은 피한다
    var L = up.length > 1 ? up.filter(function (m) { return m !== T; }) : up; T = L.sort(function (a, b) { return Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y); })[Math.random() < 0.6 ? 0 : Math.floor(Math.random() * L.length)]; Q.tg = idOf(s, T); Q.tgT = now + 8000; }
  var dx = T.x - p.x, dy = T.y - p.y, d = Math.hypot(dx, dy), off = bsTurn(p, Math.atan2(dy, dx), turn), quick = Q.st === 3 ? 0.75 : 1, C = Q.cd;
  if (now >= C.grab && !Q.mk && up.length > 1 && d < 420) { C.grab = now + 26000 * quick; Q.busy = now + 1300; bsNews(s, 'reach', [Q.tg]); soon(s, id, { x: T.x, y: T.y, z: T.gz || 0, t: 1 }, 'grab', 80, 1.2, now); return; }
  if (now >= C.share && up.length > 1) { C.share = now + 24000 * quick; C.grab = Math.max(C.grab, now + 6000); var M = up[Math.floor(Math.random() * up.length)]; Q.mk = { id: idOf(s, M), at: now + BS.SHARE_MS }; bsNews(s, 'share', [Q.mk.id]); return; }
  if (Q.st > 1 && now >= C.rock) { C.rock = now + 9000 * quick; Q.busy = now + 700; bsNews(s, 'rock'); up.forEach(function (m) { soon(s, id, { x: m.x, y: m.y, z: m.gz || 0, t: 1 }, 'rock', BS.ROCK, 1.4, now); }); return; }
  if (now >= C.stomp && up.some(function (m) { return near(m, p.x, p.y, 210); })) { C.stomp = now + 11000 * quick; Q.busy = now + 1500; gtNews(s, 'stomp', id); soon(s, id, p, 'stomp', BS.STOMP, 1.2, now); return; }
  if (d < GT.REACH[3] * 0.85) { if (off < 0.5 && now >= (p.nf || 0)) { p.nf = now + 1900 * quick; Q.busy = now + 700; gtNews(s, 'claw', id); s.dl.push({ at: now + 550, k: 'claw', x: p.x, y: p.y, z: 0, r: GT.REACH[3], by: id, team: 1 }); } return; }
  if (off > 1.2) return; var step = GT.V[3] * (Q.st === 3 ? 1.2 : 1) * dt / 1000, a = p.a;
  if (clear(s, p.x, p.y, T.x, T.y)) { var x = p.x + Math.cos(a) * step, y = p.y + Math.sin(a) * step; if (!inWall(s, x, y, 34, 0)) { p.x = x; p.y = y; } else botMove(s, p, T.x, T.y, step, now, 0); } else botMove(s, p, T.x, T.y, step, now, 0);
  p.a = a; p.hx = p.x; p.hy = p.y; p.moving = now + 550;
}
function bsLand(s, d, hit, now) {
  var p = s.pl[d.by], Q = s.qk; if (!p || !p.al || Q.sh) return;
  if (d.k === 'grab') { var v = hit.filter(function (m) { return !(m.safe > now); }).sort(function (a, b) { return Math.hypot(a.x - d.x, a.y - d.y) - Math.hypot(b.x - d.x, b.y - d.y); })[0], n = bsMen(s).filter(function (m) { return m.al; }).length; if (v && n > 1) { Q.gr = { id: idOf(s, v), at: now + BS.GRAB_MS, hp: 300 + 150 * n, mx: 300 + 150 * n }; bsNews(s, 'grab', [Q.gr.id]); } return; }
  if (d.k !== 'claw') { bsNews(s, 'land', [Math.round(d.x), Math.round(d.y), d.r]); hit.forEach(function (v) { if (d.k === 'stomp') v.tar = now + 2000; hurt(s, p, v, d.k === 'stomp' ? 35 : 25, d.k, 'body', now); }); return; }
  hit.forEach(function (v) { var off = Math.atan2(v.y - p.y, v.x - p.x) - p.a; if (Math.cos(off) >= 0.4 && sees(s, p, v)) hurt(s, p, v, 40, 'claw', 'body', now); });
}
function bsView(s, o, at) { // 화면에 보내는 것. mn 괴물의 종류, pd [발판 [x, y, 밟았나], 함께 밟은 정도 0~1, 터질 때까지], mk [누구, 남은 시간], gr [누구, 남은 시간, 풀려날 때까지 남은 정도], dn 쓰러진 사람 [누구, x, y, 일으킨 정도], fr 힘이 빠진 남은 시간, dm 준 피해
  var Q = s.qk, b = s.pl[Q.id]; o.mn = {}; Object.keys(s.pl).forEach(function (k) { if (s.pl[k].mon) o.mn[k] = s.pl[k].mon; }); o.hp = [b ? Math.max(0, b.hp) : 0, Q.mx]; o.n = Q.st; o.tg = Q.tg; o.dm = Q.dm; if (Q.ms) o.ms = Q.ms;
  if (Q.sh) o.pd = [Q.sh.ps.map(function (q, i) { return [q[0], q[1], Q.sh.on ? Q.sh.on[i] : 0]; }), +(Q.sh.p / BS.HOLD).toFixed(2), Math.max(0, Q.sh.at - at)]; if (Q.mk) o.mk = [Q.mk.id, Math.max(0, Q.mk.at - at)];
  if (Q.gr) o.gr = [Q.gr.id, Math.max(0, Q.gr.at - at), +Math.max(0, Q.gr.hp / Q.gr.mx).toFixed(2)]; if (Q.free > at) o.fr = Q.free - at;
  if (s.ph === 'live') o.dn = Object.keys(s.pl).filter(function (k) { return s.pl[k].down; }).map(function (k) { return [k, Math.round(s.pl[k].x), Math.round(s.pl[k].y), +((Q.dn[k] || 0) / BS.RISE).toFixed(2)]; });
}

function step(s, id, me, evs, now) {
  var admin = me.key != null, p = null, i;
  if (!MAPS[s.map]) s.map = 'depot';
  if (!s.zn) s.zn = []; holeSet(s, now);
  if (admin) { if (String(me.key) !== String(ADMIN_KEY)) return { err: '관리자 암호가 틀렸습니다' }; id = ''; }
  else {
    if (!id || !s.pl[id]) { id = String(++s.nid); s.pl[id] = { n: '플레이어', t: null, c: 'bolt', x: 0, y: 0, a: 0, hp: 0, al: false, k: 0, d: 0, cr: START_CR, w: 'pistol' }; }
    p = s.pl[id]; p.seen = now;
    // 위치는 각자 브라우저가 정한다. 단, 새 라운드 시작 위치를 아직 못 받은 사람 것은 무시.
    if (num(me.pg)) p.pg = clamp(Math.round(me.pg), 0, 9999); // 브라우저가 잰 왕복 시간(ms)
    var fix = null, strict = STRICT && !p.bot; if (strict) grant(p, p.al && !s.pz && (s.ph === 'live' || s.ph === 'planted') ? evs : [], now);
    var mayJump = function (g) { return !strict || p.gr.some(function (o) { return o.g === g && o.n > 0; }); };
    if (p.al && !s.pz && me.sp === tok(s, p) && num(me.x) && num(me.y) && num(me.a) && !flying(p, me, now)) {
      p.a = me.a; p.cz = me.c || p.knl > now ? 1 : 0; p.pi = num(me.pi) ? clamp(Math.round(me.pi), -65, 65) : 0; p.hs = num(me.hs) ? clamp(Math.round(me.hs), 0, 4095) : 0; // 위아래 시선(1/50 라디안), 손의 상태(탄약 * 16 + 조준 1, 장전 2, 칼 4, 훑어보기 8)
      // 높이 뛰는 일은 이동 검사보다 먼저 본다: 느린 인터넷에서는 뛰었다는 신호와 이미 올라선 자리가 한꺼번에 온다
      if (evs.some(function (e) { return e && ((e.t === 'st' && e.k === 'hop' && isA(p, 'bolt') && mayJump('st:hop')) || (e.t === 'blast' && isA(p, 'fuse') && mayJump('blast'))); })) p.hop = Math.max(p.hop || 0, now + 1500);
      var jg = GEO && GEO[s.map]; if (jg && jg.jp && now > (p.jpT || 0)) for (var jk = 0; jk < jg.jp.length; jk++) { // 점프 패드: 화면이 날려 보내고, 서버는 높이 검사를 잠깐 풀어 준다. 두 보고 사이에 밟고 지나갈 수 있어서 150 안이면 풀어 준다
        var jd = Math.min(Math.hypot(p.x - jg.jp[jk][0], p.y - jg.jp[jk][1]), Math.hypot(me.x - jg.jp[jk][0], me.y - jg.jp[jk][1]));
        if (jd < 150) p.hop = Math.max(p.hop || 0, now + 1800);
        if (jd < 40) { if (!(now < p.jpT)) ct(s, p, 'jp'); p.mb = null; p.jpT = now + 600; }
      }
      if (p.fx) { fix = p.fx; p.fx = null; p.mb = null; p.mt = now; } // 밀려났으면 서버가 정한 자리를 먼저 알려 준다
      else if (num(me.fn) && me.fn !== (p.fn || 0)) {} // 서버가 자리를 옮긴 것을 아직 못 본 화면이 보낸 옛 자리: 받으면 되돌아간다
      else if (!ringSlip(s, id, p, me.x, me.y, now) && moveOk(s, p, me.x, me.y, now, me.z)) {
        if (!p.ot || now - p.ot > 150) { p.ox = p.x; p.oy = p.y; p.ot = now; } // 조금 전 위치 (명중 검사의 지연 보정용)
        if(p.x!==me.x||p.y!==me.y){p.moving=now+550;p.pa=me.a;} // pa 물건으로 숨은 사람이 보고 있는 쪽: 움직일 때만 돈다

        p.x = me.x; p.y = me.y;
        if (!p.trT || now - p.trT >= 200) { p.trT = now; (p.tr = p.tr || []).push([now, p.x, p.y, p.gz || 0]); if (p.tr.length > 20) p.tr.shift(); } // 블링크의 되감기용 발자취 (4초)
      } else fix = [Math.round(p.x), Math.round(p.y)]; // 말이 안 되는 이동: 받아들이지 않고 원래 자리로 돌려보낸다
      var gm = GEO[s.map], fz = gm && gm.floor ? Math.min(gm.floor(p.x, p.y, num(me.z) ? Math.min(me.z, (p.gz || 0) + 24) : p.gz || 0), p.gz || 0) : 0; p.z = clamp(+me.z || 0, fz, Math.max(fz, p.gz || 0) + (p.hop > now ? 70 : 40)); // 높이는 바닥과 점프 범위 안에서만 믿는다
      if (p.al && (s.ph === 'live' || s.ph === 'planted')) for (var oi = (s.orb || []).length - 1; oi >= 0; oi--) if (on(s, p, { x: s.orb[oi][0], y: s.orb[oi][1] }, 45)) { s.orb.splice(oi, 1); ct(s, p, 'ob'); p.u = Math.min(ULT, (p.u || 0) + 1); } // 필살기 구슬 줍기
      var tp = pads(s);
      if (p.tpO && !(tp && tp.some(function (q) { return near(p, q[0], q[1], 34); }))) p.tpO = 0; // 도착한 통로에서 한 번 내려와야 다시 탈 수 있다: 안 그러면 가만히 서 있다가 되돌아간다
      if (tp && (s.ph === 'live' || s.ph === 'planted') && now > (p.tpT || 0) && !p.tpO) for (var tk = 0; tk < 2; tk++) if (on(s, p, { x: tp[tk][0], y: tp[tk][1] }, 34)) { // 순간이동 통로: 서버가 옮기고 화면에 새 자리를 알려 준다
        var to = tp[1 - tk]; p.x = p.ox = to[0]; p.y = p.oy = to[1]; p.gz = 0; p.z = 0; p.mb = null; p.tpT = now + 6000; p.tpO = 1; ct(s, p, 'tp'); fix = [to[0], to[1]];
        s.ev.push({ q: ++s.seq, t: 'tp', by: '', v: [tp[tk][0], tp[tk][1], to[0], to[1]] }); break;
      }
      if (p.plateT > now || s.gv && s.gv.on || s.zn.some(function (z) { return z.kind === 'grav' && on(s, p, z, z.r); })) p.hop = Math.max(p.hop || 0, now + 600); // 그래비의 무중력 구역: 높이 뛰므로 높이 검사를 풀어 준다
      if (s.dd && s.dd.by === id && !near(p, s.dd.x, s.dd.y, 60)) s.dd.by = null; // 버린 사람은 한 번 멀어져야 다시 줍는다
      if (s.dd && s.dd.by !== id && s.ph === 'live' && p.t === atkTeam(s) && !eyed(s, p) && on(s, p, s.dd, 32)) { p.dv = 1; s.dd = null; say(s, p.n + ' 님이 장치를 주웠습니다', now); } // 떨어진 장치는 공격팀만 줍는다
      if (s.dr) for (var dn = 0; dn < s.dr.length; dn++) { // 그 종류의 칸이 비어 있으면(권총 칸은 기본 권총이면) 떨어진 총을 밟아서 줍는다
        var dr = s.dr[dn], cur = gunIn(p, isSide(dr.w));
        if ((!cur || cur[0] === 'pistol') && on(s, p, dr, 32) && (dr.by !== id || now - dr.t > 1500)) { pickUp(p, dr); s.dr.splice(dn, 1); break; }
      }
    }
  }
  var stay = s.ph === 'lobby' || s.ph === 'over' ? 8000 : 15000; // 경기 중에 새로고침한 사람은 15초 안에 돌아오면 그 자리 그대로다 (index.html의 seatBack)
  for (i in s.pl) if (!s.pl[i].bot && (s.pl[i].bye || now - s.pl[i].seen > stay)) { quit(s, s.pl[i], now); delete s.pl[i]; } // 나간 사람 정리 (들고 있던 장치는 떨어뜨림)
  var playing = function () { return s.ph === 'live' || s.ph === 'planted'; };

  var evq = s.seq, evz = 0, tagZ = function () { s.ev.forEach(function (o) { if (o.q > evq && o.z == null) o.z = evz; }); evq = s.seq; }; // 신호마다 일어난 자리의 높이를 붙인다 (화면이 어느 층에 그릴지 안다)
  for (i = 0; i < evs.length && i < 120; i++) {
    var e = evs[i] || {}; tagZ();
    // 경기 시작과 중지, 맵, 봇은 관리자만. 단, 학생 방(s.free)에서는 방장이 한다
    if (admin || (id === hostOf(s) && (s.raid ? { start: 1, out: 1 } : s.war ? { start: 1, map: 1 } : { start: 1, stop: 1, bot: 1, nobot: 1, map: 1, mode: 1, bp: 1, out: 1 })[e.t])) {
      var ids = mapIds(); if (s.bpk && s.ph === 'lobby' && e.t !== 'stop') continue; // 밴픽을 하는 동안에는 취소만 된다
      if (e.t === 'start' && s.ph === 'lobby' && (admin ? teamOf(s, 0).length || teamOf(s, 1).length : p.t != null && !waiting(s, id).length) && (!s.war || warReady(s)) && (!s.raid || raidReady(s)) && (!s.cup || cupReady(s, now))) {
        if (s.bp && bpOk(s)) { s.bpk = { at: 1, end: now + MM_BAN, ban: ['', ''], st: 0 }; for (var bk in s.pl) { s.pl[bk].bn = ''; s.pl[bk].ok = 0; } }
        else begin(s, e.map == null ? s.pick : e.map, now); // 방장은 대기방에서 고른 맵, 관리자는 자기 화면에서 고른 맵
      }
      else if (e.t === 'stop') { s.bpk = null; s.ph = 'lobby'; s.msg = ''; s.dev = null; s.pz = 0; for (var k in s.pl) s.pl[k].al = false; }
      else if (e.t === 'pause' && s.ph !== 'lobby') { // 일시정지 / 다시 시작: 멈춰 있던 만큼 모든 시간을 뒤로 민다
        if (!s.pz) { s.pz = now; say(s, '관리자가 경기를 일시정지했습니다', now); }
        else {
          var gap = now - s.pz; s.pz = 0; s.end += gap; if (tagOn(s)) { s.qk.at += gap; s.qk.rvT += gap; } if (s.hold) s.hold.end += gap; if (s.song) { s.song.at += gap; s.song.end += gap; } if (s.tide) { s.tide.at += gap; s.tide.end += gap; } (s.flo || []).concat(s.roll || []).forEach(function (o) { o.end += gap; }); (s.tun || []).forEach(function (o) { o.at += gap; }); if (s.hole) { s.hole.at += gap; s.hole.end += gap; } (s.tie || []).forEach(function (o) { o.end += gap; }); (s.knk || []).forEach(function (o) { o.at += gap; }); if (s.lv) s.lv.at += s.lv.at && gap; if (s.tn) s.tn.at += gap; if (s.hg) s.hg.at += gap; if (s.hd) { s.hd.at += gap; s.hd.was += gap; } s.dwT = (s.dwT || []).map(function (t) { return t + gap; }); if (s.sea) s.sea.at += gap; if (s.pm) { s.pm.at += s.pm.at && gap; s.pm.ok += gap; } if (s.bl) { s.bl.at += s.bl.at && gap; s.bl.ok += gap; } if (s.gv) s.gv.at += s.gv.at && gap; s.gnT = (s.gnT || []).map(function (t) { return t + gap; }); s.zt = now; if (s.open) { s.open.at += gap; s.open.end += gap; }
          [s.sm, s.br, s.rv, s.zn, s.feed, s.tools || [], (s.ob || []).filter(function (o) { return o.end; })].forEach(function (list) { list.forEach(function (o) { o.end += gap; if (o.start) o.start += gap; if (o.hold) o.hold += gap; }); });
          for (var pk in s.pl) { if (s.pl[pk].fly) s.pl[pk].fly.at += gap; if (s.pl[pk].arm) s.pl[pk].arm += gap; if (s.pl[pk].rsp) s.pl[pk].rsp += gap; if (s.pl[pk].safe) s.pl[pk].safe += gap; if (s.pl[pk].wkS) s.pl[pk].wkS += gap; s.pl[pk].mt = now; KIT_ST.concat('press', 'grab', 'glaze', 'reshell', 'trail', 'ride', 'plateT').forEach(function (k) { if (s.pl[pk][k] > now - gap) s.pl[pk][k] += gap; }); }
          say(s, '경기를 다시 시작합니다', now);
        }
      }
      else if (tagOn(s) && s.ph !== 'lobby' && (e.t === 'bot' || e.t === 'nobot')) {} // 편이 계속 바뀌는 모드라 하는 도중에는 AI를 더하고 빼지 않는다
      else if (e.t === 'bot' && (e.team === 0 || e.team === 1) && teamOf(s, e.team).length < MAXTEAM) {
        addBot(s, e.team);
      }
      else if (e.t === 'map') s.pick = ids.indexOf(e.map) >= 0 ? e.map : ''; // 빈 값은 랜덤
      else if (e.t === 'mode') { if (s.ph === 'lobby') s.md = ['dm', 'gg', 'gt', 'pr', 'wd'].indexOf(e.k) >= 0 ? e.k : ''; } // 빈 값은 원래의 장치 설치전
      else if (e.t === 'bp') { if (s.ph === 'lobby' && bpOk(s)) s.bp = e.on ? 1 : 0; } // 밴픽을 하고 시작할지
      else if (e.t === 'out' && s.ph === 'lobby' && e.id !== id && Object.prototype.hasOwnProperty.call(s.pl, e.id)) { if (s.pl[e.id].bot) delete s.pl[e.id]; else { s.pl[e.id].t = null; s.pl[e.id].ok = 0; } } // 팀에서 빼기: 자리를 비운 사람 때문에 시작이 막히지 않게
      else if (e.t === 'nobot') dropBots(s);
      else if (e.t === 'cup' && s.cup) { cupDo(s, e, now); s.cup.at = 0; }
      continue;
    }
    if (e.t === 'bye' && p) { p.bye = 1; continue; } // 경기 나가기: 다음 차례에 바로 자리를 비운다
    if (s.pz) continue; // 일시정지 중에는 아무것도 할 수 없다
    if (s.qk && s.ph !== 'lobby') { if (e.t === 'buy') { qkBuy(s, p, e.w, now); continue; } if (QK_NO[e.t]) continue; if (e.melee || e.t === 'shot' || e.t === 'use' || e.t === 'ult') p.safe = 0; if (qkKnife(s, p) && (e.t === 'shot' || e.t === 'hit' && !e.melee)) continue; }
    if (prOn(s) && s.ph !== 'lobby' && p && e.t !== 'pick' && !GT_OK[e.t]) { if (!playing() || !p.al) continue; if (p.mon) { prAct(s, id, p, e, now); continue; } if (s.qk.at > now || e.melee || e.t !== 'shot' && e.t !== 'hit') continue; } // 술래는 총만 쏜다
    if (tagOn(s) && s.ph !== 'lobby' && p) { if (e.t === 'pick') { gtJoin(s, p, e); continue; } if (p.mon && !GT_OK[e.t]) { if (playing() && p.al) gtAct(s, id, p, e, now); continue; } }
    var ez0 = p ? flAt(s, p.x, p.y, p.z) : 0; e.z = evz = num(e.z) ? clamp(e.z, 0, 200) : ez0; // 겨눈 자리의 높이. 말하지 않으면 내가 선 바닥
    if (e.t === 'slash') { if (p && p.al && p.hs & 4) slash(s, id, p, now); continue; }
    if (e.t === 'skin') { p.eq = {}; for (var sw in WEAPONS) p.eq[sw] = skinNo(e.eq, sw); for (sw in TWIN) if (p.eq[sw] === p.eq[TWIN[sw]]) p.eq[sw] = 0; p.eq.knife = skinNo(e.eq, 'knife'); p.cd = cardNo(e.cd); p.tt = cardNo(e.tt); p.rq = num(e.rq) && e.rq > 0 ? Math.min(999999, Math.floor(e.rq)) : 0; } // 총마다 끼운 스킨 번호
    else if (e.t === 'acct') p.dev = String(e.dev || '').slice(0, 40); // 로그인 열쇠(tok)는 server.js가 본다
    else if (e.t === 'join') p.n = String(e.name || '').trim().slice(0, 12) || '플레이어';
    else if (e.t === 'team') { var cm = s.cup && !cupLock(s.cup) && s.cup.men.filter(function (o) { return o.pid === id; })[0]; if (cm) { cupTeam(s.cup, cm, e.tm); s.cup.at = 0; } } // 대회: 첫 경기 전에는 학생이 팀을 고른다
    else if (e.t === 'ok') { if (s.ph === 'lobby' && p.t != null && (!s.mm || s.mm.at === 2) && (!s.bpk || s.bpk.at === 2)) p.ok = e.on ? 1 : 0; } // 캐릭터 선택 완료
    else if (e.t === 'ban') { var bv = s.mm || s.bpk; if (bv && bv.at === 1 && !bv.st && p.t != null && charOk(e.char)) p.bn = e.char; } // 밴 투표. 시간 안에는 바꿀 수 있다
    else if (e.t === 'pick') {
      var free = s.ph === 'lobby' || p.t == null; // 경기 중 합류하면 다음 라운드부터 출전
      if (s.cup) e.team = null; // 대회: 자리는 대진표가 정한다
      if (s.mm) { e.team = null; mmSit(s, id, p, now); } // 빠른 매칭: 정해진 팀에만 앉는다
      if (s.raid && s.ph !== 'lobby') continue; // 보스전: 시작한 뒤에는 못 들어온다
      if (s.war || s.raid) e.team = warSide(s, p); // 클랜전: 우리 클랜 자리에만 앉는다
      if (!free) continue;
      if (s.bpk && s.ph === 'lobby' && p.t != null) e.team = null; // 밴픽을 하는 동안에는 팀을 못 바꾼다
      p.ok = 0; // 다시 고르면 선택 완료도 다시 눌러야 한다
      if ((e.team === 0 || e.team === 1) && e.team !== p.t && teamOf(s, e.team).length < MAXTEAM) p.t = e.team;
      var taken = s.ph === 'lobby' && p.t != null && teamOf(s, p.t).filter(function (m) { return m.bot && m.c === (charOk(e.char, p) ? e.char : p.c); })[0];
      if (taken) { p.c = taken.c; botChar(s, taken); } // 사람이 고른 캐릭터를 봇이 쓰고 있으면 봇이 비켜 준다
      if (p.t != null) p.c = freeChar(s, p.t, charOk(e.char, p) ? e.char : p.c, p);
      else if (charOk(e.char, p)) p.c = e.char;
    }
    else if (e.t === 'buy') { // 준비 시간에만 구매. 산 총은 죽기 전까지 유지된다.
      var wp = WEAPONS[e.w];
      if (wp && e.gift) { // 팀원에게 사 주기: 내 총은 그대로 두고, 산 총이 내 앞 바닥에 놓인다 (그 칸이 빈 팀원이 밟으면 줍는다)
        if (s.ph === 'prep' && p.t != null && p.al && wp.price > 0 && p.cr >= wp.price) {
          var gx = p.x + Math.cos(p.a) * 45, gy = p.y + Math.sin(p.a) * 45; if (inWall(s, gx, gy, 11)) { gx = p.x; gy = p.y; }
          p.cr -= wp.price; ct(s, p, 'gf'); (s.dr = s.dr || []).push({ x: gx, y: gy, z: ez0, w: e.w, k: (p.eq && p.eq[e.w]) || 0, t: now + 3500, by: id }); // 산 사람은 5초 동안 못 줍는다
        }
      }
      else if (wp && s.ph === 'prep' && p.t != null && !hasGun(p, e.w) && p.cr >= wp.price) { getGun(p, e.w, wp.price); p.cr -= wp.price; }
      var ski = { skQ: 0, skE: 1, skC: 2 }[e.w]; // 스킬 한 번 더: 200 크레딧, 스킬마다 3번까지 들 수 있다
      if (ski != null && !(ski === 1 && p.c === 'corvin') && s.ph === 'prep' && p.t != null && p.sk && p.sk[ski] < 3 && p.cr >= SKILL_CR) { p.cr -= SKILL_CR; p.sk[ski]++; }
      var vest = ARMOR[e.w];
      if (vest && s.ph === 'prep' && p.t != null && (p.ar || 0) < vest.ar && p.cr >= vest.price) { p.cr -= vest.price; p.ar = vest.ar; }
    }
    else if (e.t === 'ask') { // 총 요청: 우리 팀에게만 보인다. w가 없으면 취소
      if (s.ph === 'prep' && p.t != null) p.ask = Object.hasOwn(WEAPONS, e.w) && WEAPONS[e.w].price > 0 && !hasGun(p, e.w) ? e.w : null;
    }
    else if (e.t === 'askbuy') { // 요청한 팀원에게 내 크레딧으로 사 주기: 총이 바로 그 사람 손에 간다. w는 누른 사람이 본 총 (그 사이 요청이 바뀌었으면 안 산다)
      var to = Object.hasOwn(s.pl, e.to) && s.pl[e.to], gw = to && to.ask && WEAPONS[to.ask];
      if (gw && s.ph === 'prep' && p.t != null && to !== p && to.t === p.t && to.ask === e.w && p.cr >= gw.price) {
        p.cr -= gw.price; ct(s, p, 'gf');
        getGun(to, e.w, 0); // 받은 총은 되팔아도 0
        s.ev.push({ q: ++s.seq, t: 'gave', by: '', team: p.t, v: [p.n, to.n, e.w] });
      }
    }
    else if (e.t === 'sell') { // 되팔기: 이번 준비 시간에 산 총만, 낸 값 그대로. 사기 전에 들고 있던 총으로 돌아간다
      var sold = s.ph === 'prep' && p.bl && p.bl.pop(); if (sold) { p.cr += sold[1]; loseGun(p, sold[0]); if (sold[2]) giveGun(p, sold[2], sold[3]); }
    }
    else if (e.t === 'plan') { // 팀 작전 그리기: 준비 시간에 지도에 그은 선 하나 [x, y, x, y, ...]. p가 없으면 내 마지막 선을 지운다
      if (s.ph !== 'prep' || p.t == null) continue;
      var pls = s.pln = s.pln || [], mine = pls.filter(function (o) { return o.by === id; }), pg = GEO && GEO[s.map];
      if (e.p == null) { if (!mine.length) continue; pls.splice(pls.indexOf(mine[mine.length - 1]), 1); }
      else {
        if (!Array.isArray(e.p) || e.p.length < 4 || e.p.length > PLAN_PTS * 2 || e.p.length % 2 || !e.p.every(num) || (p.pn || 0) >= 30) continue; // 한 라운드에 30번까지: 장난으로 쏟아부어도 전송량이 안 는다
        p.pn = (p.pn || 0) + 1; if (mine.length >= PLAN_MAX) pls.splice(pls.indexOf(mine[0]), 1); // 넘치면 가장 오래된 내 선부터 지운다
        pls.push({ by: id, t: p.t, p: e.p.map(function (n, k) { return clamp(Math.round(n), 0, pg ? pg[k % 2 ? 'H' : 'W'] : 9999); }) });
      }
      s.plq = ++s.seq;
    }
    else if (e.t === 'say') { // 빠른 말: 우리 팀에게만, 1.5초에 한 번
      if (p.t != null && s.ph !== 'lobby' && e.i >= 0 && e.i < 4 && now - (p.st || 0) >= 1500) { p.st = now; s.ev.push({ q: ++s.seq, t: 'say', by: id, team: p.t, v: [p.n, Math.floor(e.i)] }); }
    }
    else if (e.t === 'ff') { // 항복 투표: 4라운드부터, 지고 있는 팀만. 팀의 사람(봇 제외) 모두가 찬성하면 경기가 끝난다. 다시 누르면 취소, 라운드마다 초기화
      if (p.t != null && (s.ph === 'prep' || playing()) && s.rd >= 3 && s.sc[p.t] < s.sc[1 - p.t]) {
        p.ff = p.ff ? 0 : 1;
        if (teamOf(s, p.t).every(function (m) { return m.bot || m.ff; })) {
          finish(s, 1 - p.t, ' (' + teamN(s, p.t) + ' 항복)', now);
          for (var fi in s.pl) if (s.pl[fi].rc) s.pl[fi].rc = [0, s.pl[fi].rc[1], 1]; } // 항복으로 이기면 코어만 없다. 까닭(rc[1])은 남겨 시즌 패스와 랭크는 그대로 센다
      }
    }
    else if (e.t === 'sw') { if (p.al && !(p.numb > now)) holdGun(p, e.w, e.v); } // 주무기와 권총 바꿔 들기
    else if (e.t === 'palm') { if (p.al && playing()) palmUse(s, p, now); }
    else if (e.t === 'ball') { if (p.al && playing()) ballUse(s, p, now); }
    else if (e.t === 'lamp') { if (p.al && playing()) lampUse(s, p, now); }
    else if (e.t === 'wind') { if (p.al && playing()) handUse(s, p, now); }
    else if (e.t === 'gun') { if (p.al && playing()) gunUse(s, id, p, e.i | 0, now); }
    else if (!playing() || !p.al || p.fly) continue;
    else if (strict && !allow(p, e, now)) continue; // 쓰지 않은 스킬의 효과
    else if (e.t === 'use' && e.k === 1 && p.c === 'hanul') { if (!(p.sil > now)) twinGo(s, id, p, now); } // 남매 교체는 횟수도 재사용 시간도 안 쓴다
    else if (e.t === 'use') { if (p.sk && [0,1,2].indexOf(e.k)>=0 && p.sk[e.k]>0) {
      if (e.k === 1 && p.c === 'corvin') { lootUse(s, id, p, e, now, ez0); continue; }
      if(NEW_KITS.indexOf(p.c)>=0 && (p.sil>now || (p.kitCD || (p.kitCD=[]))[twinK(p,e.k)]>now) || !kitGo(s, id, p, e.k, e, now, ez0)) continue;
      if(NEW_KITS.indexOf(p.c)>=0) p.kitCD[twinK(p,e.k)]=now+[12000,16000,18000][e.k];
      p.sk[e.k]--; p.lastK = [e.k, now]; p.lsk = e.k; ct(s, p, 'sk');
    } } // 스킬 한 번 사용
    else if (e.t === 'work') { // 장치를 설치하거나 해체하기 시작함·멈춤: 가까운 사람에게 소리로 들린다
      var wa = p.t === atkTeam(s), won = e.on && (strict ? canWork(s, p) : wa ? s.ph === 'live' && p.dv : s.ph === 'planted' && on(s, p, s.dev, 60)) && !eyed(s, p) && !truceHeld(s, p, now) && !wrapped(s, p, now) ? 1 : 0; if (won) regroup(s, id);
      if (won && !p.wkP) { p.wkS = now; p.wkX = p.x; p.wkY = p.y; p.wkH = s.dev && s.dev.half; } else if (!p.wkP) p.wkS = 0;
      if (won !== (p.wkOn || 0) && (!won || now - (p.wkT || 0) >= 200)) { p.wkOn = won; p.wkT = now; workEv(s, id, p, won); }
    }
    else if (e.t === 'dhalf') { // 해체 절반: 여기까지 한 것은 끊겨도 남는다 (누가 이어서 해도 절반부터)
      if (s.ph === 'planted' && p.t !== atkTeam(s) && !eyed(s, p) && on(s, p, s.dev, 60) && !s.dev.half && !strict) halfDone(s, now);
    }
    else if (e.t === 'shot') { if(p.jammed>now || (strict && !fire(s, p, e, now)))continue; if(!toolOf(s,id,'vanta1',now))p.report=now; p.inv = 0; if (may(p, 'kael') && orbLoad(s, id, e, now)) { p.hung = now; continue; } laceCut(s, p, e, now); if(may(p,'ordo'))domeOff(s,id); if(may(p,'geumeum'))maskOff(s,id); if(may(p,'lumen'))mine1(s,id,'lumen1'); if(!e.i)shotEnds(s,id,p,now); if (!e.i) { p.sn = (p.sn || 0) + 1; p.hw = 0; if (prOn(s)) p.hp -= PR.MISS; } if ([e.x1, e.y1, e.x2, e.y2].every(num)) { var sz = num(e.z1) && num(e.z2) ? [clamp(e.z1, -HOLE_D, 250), clamp(e.z2, -HOLE_D, 250)] : [], za = sz.length ? sz[0] : ez0 + 24, zb = sz.length ? sz[1] : ez0 + 24, wet = tideCut(s, p, p.x, p.y, za, e.x2, e.y2, zb, now), st = wet || [e.x2, e.y2, zb]; p.wet = wet ? now : 0; if (wet && sz.length) sz[1] = wet[2]; buoyPop(s, p, p.x, p.y, za, st[0], st[1], st[2], now); lampShot(s, p.x, p.y, za, st[0], st[1], st[2]); gourdShot(s, p.x, p.y, za, st[0], st[1], st[2], now); st = hang(s, id, p, p.x, p.y, za, st[0], st[1], st[2], now) || wet || prismCut(s, id, p, p.x, p.y, za, st[0], st[1], st[2], now); craneShot(s, p.x, p.y, za, e.x2, e.y2, zb); var fin2 = st || [e.x2, e.y2]; echoLine(s, id, p.x, p.y, za, fin2[0], fin2[1], zb, now); splatShot(s, id, p, p.x, p.y, za, fin2[0], fin2[1], zb, now); podShot(s, id, p, p.x, p.y, za, fin2[0], fin2[1], zb, now); handShot(s, id, p, fin2[0], fin2[1], zb, now); s.ev.push({ q: ++s.seq, t: 'shot', by: id, v: [e.x1, e.y1].concat(st ? [st[0], st[1]] : [e.x2, e.y2], sz) }); } }
    else if (e.t === 'hit') {
      var q = s.pl[e.target];
      if (e.melee) { // 근접 무기(모두 기본 소지): 0.4초에 한 번, 코앞의 바라보는 적에게만 피해 50
        var md = q && q.al && q.t !== p.t && q.t != null ? Math.sqrt((q.x - p.x) * (q.x - p.x) + (q.y - p.y) * (q.y - p.y)) : 1e9, mo = Math.atan2(q ? q.y - p.y : 0, q ? q.x - p.x : 1) - p.a;
        if (md <= 80 && now - (p.kt || 0) >= 400 && (md < 30 || Math.abs(Math.atan2(Math.sin(mo), Math.cos(mo))) < 1) && sees(s, p, q)) { p.kt = now; truceBreak(s, p, now); hurt(s, p, q, 50, 'knife', 'body', now); }
      }
      else if (!(p.jammed>now) && (!strict || spend(p)) && q && q.al && q.t !== p.t && q.t != null && fair(s, p, q, now) && p.hung !== now && p.wet !== now) { // hung: 바로 앞의 shot이 멈춘 연막에 걸렸다
        if (!p.hw) { p.hw = 1; p.hn = (p.hn || 0) + 1; if (prOn(s)) p.hp += PR.MISS; } // 명중률: 방아쇠 한 번에 한 번만 센다 (산탄총은 한 알만 맞아도 명중)
        var part = q.mon & 1 ? gtPart(q, p) : q.mon !== 4 && PARTS[e.part] ? e.part : 'body', from = p.gv || p, so = Math.atan2(from.y - q.y, from.x - q.x) - q.a;
        if (q.shd > now && Math.abs(Math.atan2(Math.sin(so), Math.cos(so))) < 1) s.ev.push({ q: ++s.seq, t: 'block', by: '', v: [Math.round(q.x), Math.round(q.y), 30] }); // 아이언의 방패: 앞에서 온 총알은 막는다
        else {
          var wd = WEAPONS[p.w], far = wd.fo && Math.hypot(q.x - from.x, q.y - from.y) > wd.fo[0] ? wd.fo[1] : 1; // 총에 따라 멀면 피해가 줄어든다
          hurt(s, p, q, Math.round(wd.dmg * PARTS[part] * far), p.w, part, now);
          if (e.mk && isA(p, 'hawk') && (!strict || granted(p, 'mk', now))) { q.mkT = now + 8000; q.mkTeam = p.t; } // 호크의 표식 사격
          if (e.fb && isA(p, 'ember') && q.al && (!strict || granted(p, 'fb', now))) { q.brn = now + 3000; q.brnBy = id; } // 엠버의 불타는 탄환
        }
      }
    }
    // ---- 스킬 효과. 어떤 캐릭터가 무엇을 쓰는지는 브라우저가 정하고, 여기서는 수치 범위만 제한한다 ----
    else if (e.t === 'ult') {
      if ((p.u || 0) >= ULT && !(p.sil>now) && kitGo(s, id, p, 3, e, now, ez0)) { p.u = 0; ct(s, p, 'ul'); }
    }
    else if (e.t === 'decoy') { // 미러의 분신: 모두의 화면에 가짜 캐릭터가 달려간다 (한 대 맞으면 사라짐). 3초에 4개까지
      if (isA(p, 'mirror') && p.al && num(e.x) && num(e.y) && num(e.a) && near(p, e.x, e.y, 80)) {
        if (now - (p.dcT || 0) > 3000) { p.dcT = now; p.dcN = 0; }
        if (++p.dcN <= 4) {
          var dcId = id + '-' + (num(e.n) ? e.n : 's' + ++s.seq); // 모든 화면이 같은 번호로 부른다
          (s.dc = s.dc || []).push({ id: dcId, by: id, team: p.t, x: e.x, y: e.y, z: ez0, a: e.a, at: now, end: now + 6000 });
          s.ev.push({ q: ++s.seq, t: 'decoy', by: id, z: ez0, v: [Math.round(e.x), Math.round(e.y), e.a, p.t, p.c, dcId] });
        }
      }
    }
    else if (e.t === 'dhit') { // 적의 분신을 총이나 칼로 맞힘: 한 대에 사라진다
      if (p.al) dcOff(s, p, e.id, id, now);
    }
    else if (e.t === 'link2') { if (may(p, 'ieum')) gateJoin(s, id, p, now); if (may(p, 'anchor')) boardTip(s, id, p, now); } // 이음의 두 번째 문
    else if (e.t === 'beat') { if (may(p, 'tempo')) beat(s, id, p, now); } // 템포의 이어 가는 걸음
    else if (e.t === 'eye') { // 볼토: 서 있는 인형으로 눈을 옮기거나, 조종하던 인형을 내려놓는다
      var doll = may(p, 'volto') && toolOf(s, id, 'volto0', now); if (!doll) continue; if (doll.to[1] === 1) dollOut(s, p, doll, now); else if (!(p.sil > now) && !courtOf(s, p, now)) eyeIn(s, id, p, doll, EYE_MS, now);
    }
    else if (e.t === 'sling') { if (may(p, 'kael')) sling(s, id, p, [e.x, e.y, e.h], now); } // 카엘의 돌던 총알을 날려 보낸다
    else if (e.t === 'khit') { // 그믐의 그림자나 기사를 총이나 칼로 맞힘
      if (e.melee ? now - (p.kt || 0) < 400 : p.jammed > now || strict && !spend(p) || p.hung === now || p.wet === now) continue; if (e.melee) p.kt = now;
      foes(s, p.t).forEach(function (m) { if (m.woke && m.woke.n === e.id && m.woke.at === now) hurt(s, p, m, WEAPONS[p.w].dmg, p.w, 'body', now); }); // 산탄: 첫 알에 깨어난 볼토의 몸에 나머지 알도 맞는다
      shadeHit(s, p.t, function (z) { return z.to[0] === e.id && (!e.melee || near(p, z.x, z.y, 85)) && clear(s, p.x, p.y, z.x, z.y, ez0 + 30, (z.z || 0) + 30); }, now, e.melee ? 50 : WEAPONS[p.w].dmg, { by: p, dmg: e.melee ? 50 : WEAPONS[p.w].dmg, src: e.melee ? 'knife' : p.w });
    }
    else if (e.t === 'smoke') { if (num(e.x) && num(e.y)) s.sm.push({ team: p.t, x: e.x, y: e.y, z: e.z, r: clamp(+e.r || 90, 40, 160), end: now + clamp(+e.d || 7, 1, 10) * 1000, vx: isA(p, 'haze') ? clamp(+e.vx || 0, -80, 80) : 0, vy: isA(p, 'haze') ? clamp(+e.vy || 0, -80, 80) : 0 }); }
    else if (e.t === 'fwall') { // 엠버의 불길 벽: 앞으로 뻗는 불장벽 두 줄을 세운다. 사이 바닥은 안전하다. 연막처럼 시야만 가리고(총알은 지나감), 닿으면 탄다. f = 벽이 뻗는 방향
      if (isA(p, 'ember') && num(e.x) && num(e.y) && num(e.a) && near(p, e.x, e.y, 200) && now >= (p.fwT || 0)) {
        p.fwT = now + 1000; var fz = flAt(s, e.x, e.y, num(e.z) ? e.z : p.z), fc = Math.cos(e.a), fs = Math.sin(e.a);
        var fEnd = [e.x, e.y];
        for (var fd = 40; fd <= 520; fd += 60) {
          var fx = e.x + fc * fd, fy = e.y + fs * fd; if (!clear(s, e.x, e.y, fx, fy, fz + 30, fz + 30)) break; // 길이 벽에 막히면 거기까지
          fEnd = [fx, fy];
          [-FW_SIDE, FW_SIDE].forEach(function (w) { var wx = Math.round(fx - fs * w), wy = Math.round(fy + fc * w); if (!inWall(s, wx, wy, 5, fz) && clear(s, fx, fy, wx, wy, fz + 30, fz + 30)) s.sm.push({ x: wx, y: wy, z: flAt(s, wx, wy, fz), r: 38, f: Math.round(e.a * 100) / 100, team: p.t, by: id, end: now + 5000 }); });
        }
        mixAt(s, id, 0, [e.x, e.y], fEnd, fz, FW_SIDE + 30, now);
      }
    }
    else if (e.t === 'wall') { if (e.r && e.r.length === 4 && e.r.every(num) && e.r[2] <= 200 && e.r[3] <= 200) s.br.push({ id: ++s.seq, team: p.t, hp: WALL_HP, r: e.r, z: e.z, end: now + clamp(+e.d || 6, 1, 9) * 1000, fake: e.fake && isA(p, 'mirror') ? 1 : 0 }); }
    else if (e.t === 'bhit') { // 방벽이 총에 맞음: 누적 피해가 내구도를 넘으면 깨진다
      if ((!strict || spend(p)) && p.hung !== now && p.wet !== now) for (var w = 0; w < s.br.length; w++) if (s.br[w].id === e.id && !s.br[w].fake) { var bw = s.br[w], bd = WEAPONS[p.w].dmg * (WEAPONS[p.w].wall || 1); if (ownGlass(bw, p.t)) break; if ((bw.hp -= bd) <= 0) s.br.splice(w, 1); if (bw.fold === 'cwall' && s.pl[bw.by]) { haruNews(s, 'cback', p.z || 0, [Math.round(bw.r[0] + bw.r[2] / 2), Math.round(bw.r[1] + bw.r[3] / 2), Math.round(p.x), Math.round(p.y)]); hurt(s, s.pl[bw.by], p, Math.round(bd * CWALL_BACK), 'cwall', 'body', now); } break; } // 합체 '수정 벽'은 쏜 적에게 되쏜다
    }
    else if (e.t === 'rv') { // 탐지: 범위 안의 적을 팀에게 보여 줌 (r이 아주 크면 전체)
      var rx = num(e.x) ? e.x : p.x, ry = num(e.y) ? e.y : p.y, rr = clamp(+e.r || 450, 50, 9999);
      s.rv.push({ x: rx, y: ry, r: rr, end: now + clamp(+e.d || 4, 1, 8) * 1000, team: p.t });
      s.ev.push({ q: ++s.seq, t: 'ping', by: id, v: e.dr && isA(p, 'scout') ? [rx, ry, Math.min(rr, 600), 1] : [rx, ry, Math.min(rr, 600)] }); // dr = 스카우트의 정찰 드론이 지나가며 훑음
    }
    else if (e.t === 'heal') { // 주변 아군 즉시 회복. over면 최대 체력을 넘겨 보호막처럼 쌓임
      var cap = e.over ? 120 : 100, amt = clamp(+e.amt || 50, 1, 50);
      teamOf(s, p.t).forEach(function (m) { if (m.al && near(m, p.x, p.y, 160) && m.hp < cap) m.hp = Math.min(cap, m.hp + amt); });
      s.ev.push({ q: ++s.seq, t: 'heal', by: id, v: [p.x, p.y, 160] });
    }
    else if (e.t === 'zone') { // 바닥 장판: burn(모두 피해), heal(아군 회복), slow(적 둔화, all이면 모두. 브라우저에서 처리)
      if (num(e.x) && num(e.y) && { burn: 1, heal: 1, slow: 1, ice: 1, ward: 1, grav: 1 }[e.kind]) {
        if (e.kind === 'burn') mixAt(s, id, 0, [e.x, e.y], [e.x, e.y], e.z, clamp(+e.r || 100, 40, 320), now);
        s.zn.push({ x: e.x, y: e.y, z: e.z, r: clamp(+e.r || 100, 40, 320), kind: e.kind, team: p.t, by: id, all: e.kind === 'slow' && isA(p, 'frost') ? 1 : 0, end: now + clamp(+e.d || 5, 1, 9) * 1000 }); }
    }
    else if (e.t === 'boom') { // 폭발: 범위 안의 모두에게 피해
      if (num(e.x) && num(e.y)) {
        var big = e.c && isA(p, 'howser'), brad = big ? 150 : 120; dcHit(s, p.t, e, brad, now, { by: p, dmg: big ? 55 : 45, src: 'boom' }); // 하우저의 대포는 더 넓고 세다
        for (var b in s.pl) { var v = s.pl[b]; if (v.al && v.t != null && on(s, v, e, brad)) hurt(s, p, v, big ? 55 : 45, 'boom', 'body', now); }
        s.ev.push({ q: ++s.seq, t: 'boom', by: id, v: [e.x, e.y, brad] }); mixAt(s, id, 0, [e.x, e.y], [e.x, e.y], e.z, brad, now);
      }
    }
    else if (e.t === 'flash' || e.t === 'slowp') { // 섬광 / 둔화 충격: 맞는지는 각자 브라우저가 판단
      if (e.t === 'flash' && num(e.x) && num(e.y)) thiefEat(s, { x: e.x, y: e.y, z: e.z }, null, THIEF_AR, now); // 반타의 빛 도둑
      if (num(e.x) && num(e.y)) s.ev.push({ q: ++s.seq, t: e.t, by: id, v: num(e.cx) && num(e.cy) ? [e.x, e.y, p.t, e.cx, e.cy] : [e.x, e.y, p.t] }); // cx, cy = 휘거나 튕긴 길의 가운데 점
    }
    else if (e.t === 'mark') { // 위치 핑: 우리 팀에게만 전달, 1.5초에 한 번
      if (num(e.x) && num(e.y) && p.t != null && now - (p.mk || 0) >= 1500) { p.mk = now; ct(s, p, 'mk'); s.ev.push({ q: ++s.seq, t: 'mark', by: id, team: p.t, v: [Math.round(e.x), Math.round(e.y)] }); }
    }
    else if (e.t === 'armor') p.arm = now + 3000;
    // ---- 2026-12 스킬 개편으로 생긴 것들 ----
    else if (e.t === 'st') { // 자기에게 거는 상태: 투명(베일), 방패(아이언), 연막 은신(헤이즈), 높이 뛰기(볼트)
      var ST = { cloak: ['veil', 'inv', 4000], shield: ['iron', 'shd', 5000], hush: ['haze', 'hsh', 8000], hop: ['bolt', 'hop', 1500] }[e.k];
      if (ST && isA(p, ST[0]) && (e.k !== 'cloak' || full(p) && !(p.sil > now))) p[ST[1]] = e.off ? 0 : now + ST[2];
    }
    else if (e.t === 'aoe') { // 범위 안의 사람에게 상태를 건다 (스킬 봉인과 시간 정지는 적만)
      if (num(e.x) && num(e.y) && near(p, e.x, e.y, 650)) {
        if (e.k === 'sil' && isA(p, 'spark')) foes(s, p.t).forEach(function (v) { if (on(s, v, e, 200)) { v.sil = now + 4000; v.silAt = now; } }); // 방해 전파: 스킬 봉인
        else if (e.k === 'root' && isA(p, 'frost')) living(s).forEach(function (v) { if (on(s, v, e, 110)) v.root = now + 1200; }); // 얼리기
        else if (e.k === 'pull' && isA(p, 'grav')) living(s).forEach(function (v) { var dd = Math.hypot(v.x - e.x, v.y - e.y); if (on(s, v, e, 220) && dd > 30) shove(s, v, Math.atan2(e.y - v.y, e.x - v.x), dd - 25); }); // 중력 우물: 가운데로 끌어당김
        else if (e.k === 'hvy' && isA(p, 'grav')) living(s).forEach(function (v) { if (on(s, v, e, 120)) v.hvy = now + 3000; }); // 무게 추: 느려지고 못 뜀
        else if (e.k === 'crush' && isA(p, 'grav') && full(p)) { // 중력 붕괴: 넓게 끌어모은 뒤 1.5초 뒤에 터짐
          living(s).forEach(function (v) { var dd = Math.hypot(v.x - e.x, v.y - e.y); if (on(s, v, e, 330)) { if (dd > 40) shove(s, v, Math.atan2(e.y - v.y, e.x - v.x), dd - 35); v.hvy = now + 1500; } });
          s.dl.push({ at: now + 1500, x: e.x, y: e.y, z: e.z, r: 170, dmg: 60, by: id, team: p.t });
        }
        else if (e.k === 'stop' && isA(p, 'blink') && full(p)) { soon(s, id, { x: e.x, y: e.y, z: num(e.z) ? e.z : p.z, t: p.t }, 'stop', 260, 0.7, now); continue; } // 시간 정지: 0.7초 뒤 2초간 멈춤
        else if (e.k === 'push' && isA(p, 'gard')) living(s, p).forEach(function (v) { var po = Math.atan2(v.y - p.y, v.x - p.x); if (on(s, v, p, 180) && Math.abs(Math.atan2(Math.sin(po - p.a), Math.cos(po - p.a))) < 0.9) shove(s, v, po, 200); }); // 밀쳐내기: 앞의 사람만
        else continue;
        s.ev.push({ q: ++s.seq, t: e.k, by: id, v: [Math.round(e.x), Math.round(e.y), { sil: 200, root: 110, push: 180, pull: 220, hvy: 120, crush: 330, stop: 260 }[e.k]] });
      }
    }
    else if (e.t === 'ram') { // 아이언의 들이받기: 부딪힌 적 하나를 밀치고 피해 20
      var rq = s.pl[e.id];
      if (isA(p, 'iron') && rq && rq.al && rq.t != null && rq.t !== p.t && on(s, rq, p, 90) && now - (p.ramT || 0) > 1000) { p.ramT = now; hurt(s, p, rq, 20, 'ram', 'body', now); if (rq.al) shove(s, rq, Math.atan2(rq.y - p.y, rq.x - p.x), 140); }
    }
    else if (e.t === 'chain') { // 스파크의 연쇄 번개: 가장 가까운 적부터 35, 25, 15
      if (isA(p, 'spark') && num(e.x) && num(e.y) && near(p, e.x, e.y, 520)) {
        dcHit(s, p.t, e, 130, now, { by: p, dmg: 35, src: 'chain' }); var cpts = [Math.round(e.x), Math.round(e.y)], cx = e.x, cy = e.y, done = [], reach = 130;
        [35, 25, 15].forEach(function (cd) {
          var best = null; foes(s, p.t).forEach(function (v) { if (done.indexOf(v) < 0 && on(s, v, { x: cx, y: cy, z: e.z }, reach) && (!best || Math.hypot(v.x - cx, v.y - cy) < Math.hypot(best.x - cx, best.y - cy))) best = v; });
          if (best && reach) { done.push(best); cx = best.x; cy = best.y; cpts.push(Math.round(cx), Math.round(cy)); hurt(s, p, best, cd, 'chain', 'body', now); reach = 260; } else reach = 0;
        });
        s.ev.push({ q: ++s.seq, t: 'chain', by: '', v: cpts }); mixAt(s, id, 3, [e.x, e.y], [e.x, e.y], e.z, 130, now);
      }
    }
    else if (e.t === 'strike' && isA(p, 'howser')) { // 하우저의 집중 포격: 맵 어디든. 5발 자리에 표시가 한꺼번에 뜨고 3초 뒤부터 0.5초마다 하나씩 떨어진다. 벽 속에 걸리는 발은 뺀다
      if (full(p) && !(p.sil > now) && num(e.x) && num(e.y)) SHELLS.filter(function (o) { return !inWall(s, e.x + o[0], e.y + o[1], 5, e.z); }).forEach(function (o, i) {
        var bx = Math.round(e.x + o[0]), by = Math.round(e.y + o[1]), wait = 3000 + i * 500;
        s.dl.push({ at: now + wait, x: bx, y: by, z: e.z, r: 150, dmg: 70, by: id, team: p.t, el: 0 }); s.ev.push({ q: ++s.seq, t: 'warn', by: '', z: e.z || 0, v: [bx, by, 150, wait / 1000] });
      });
    }
    else if (e.t === 'strike') { // 스파크의 낙뢰: 3초 동안 경고가 보인 뒤 떨어진다
      if (isA(p, 'spark') && full(p) && num(e.x) && num(e.y) && near(p, e.x, e.y, 700)) { s.dl.push({ at: now + 3000, x: e.x, y: e.y, z: e.z, r: 200, dmg: 99, by: id, team: p.t, el: 3 }); s.ev.push({ q: ++s.seq, t: 'warn', by: '', v: [Math.round(e.x), Math.round(e.y), 200] }); }
    }
    else if (e.t === 'anchor') { if (isA(p, 'spark')) p.anc = [p.x, p.y, ez0]; } // 귀환 표식
    else if (e.t === 'step') { if (isA(p, 'blink') && [e.x1, e.y1, e.x2, e.y2].every(num)) s.ev.push({ q: ++s.seq, t: 'tp', by: id, v: [Math.round(e.x1), Math.round(e.y1), Math.round(e.x2), Math.round(e.y2)] }); } // 블링크의 순간 도약: 양쪽 자리에 빛과 소리 (이동 자체는 이동 검사를 거침)
    else if (e.t === 'recall' || e.t === 'swap' || e.t === 'rewind') { // 서버가 자리를 옮기고 화면에 알려 준다: 스파크의 귀환, 미러의 자리 바꾸기
      var back = e.t === 'rewind' && isA(p, 'blink') && p.tr && p.tr.length ? (p.tr.filter(function (h) { return h[0] <= now - 3000; }).pop() || p.tr[0]) : null; // 되감기: 3초 전 자리 (기록이 짧으면 가장 오래된 자리)
      var to2 = e.t === 'rewind' ? (back ? [back[1], back[2], back[3]] : null) : e.t === 'recall' ? (isA(p, 'spark') ? p.anc : null) : (isA(p, 'mirror') && num(e.x) && num(e.y) && near(p, e.x, e.y, 900) && !inWall(s, e.x, e.y, 13, e.z) ? [e.x, e.y, e.z] : null);
      if (to2 && e.t === 'swap') (s.dc || []).forEach(function (o) { // 분신은 내가 있던 자리에서 반대로 달린다. 다른 화면에도 알린다
        if (o.by === id && o.id === e.id) { o.x = p.x; o.y = p.y; o.z = ez0; o.a += Math.PI; o.at = now; s.ev.push({ q: ++s.seq, t: 'dmove', by: id, z: ez0, v: [o.id, Math.round(p.x), Math.round(p.y)] }); }
      });
      if (to2) { s.ev.push({ q: ++s.seq, t: 'ping', by: id, v: [Math.round(p.x), Math.round(p.y), 50] }); p.x = p.ox = to2[0]; p.y = p.oy = to2[1]; p.gz = p.z = flAt(s, p.x, p.y, to2[2]); p.mb = null; p.anc = null; p.tr = null; fix = [Math.round(p.x), Math.round(p.y), Math.round(p.gz)]; }
    }
    else if (e.t === 'regen') { if (isA(p, 'iron')) p.rg = 40; } // 응급 주사: 3초에 걸쳐 40
    else if (e.t === 'link' || e.t === 'beam' || e.t === 'give') { // 팀원 한 명을 고르는 스킬: 워든의 수호 고리, 루미의 치유 광선과 생명 나눔
      var tm = s.pl[e.id];
      if (tm && tm !== p && tm.al && tm.t === p.t && near(tm, p.x, p.y, 600)) {
        if (e.t === 'link' && isA(p, 'warden')) { p.lk = { to: e.id, end: now + 5000 }; s.ev.push({ q: ++s.seq, t: 'link', by: '', v: [id, e.id, 5, 0] }); }
        if (e.t === 'beam' && isA(p, 'lumi')) { p.bm = { to: e.id, end: now + 4000 }; s.ev.push({ q: ++s.seq, t: 'link', by: '', v: [id, e.id, 4, 1] }); }
        if (e.t === 'give' && isA(p, 'lumi') && p.hp > 30 && tm.hp < 100) { p.hp -= 30; tm.hp = Math.min(100, tm.hp + 45); s.ev.push({ q: ++s.seq, t: 'heal', by: '', v: [Math.round(tm.x), Math.round(tm.y), 60] }); }
      }
    }
    else if (e.t === 'fstep') { if (isA(p, 'veil') && num(e.x) && num(e.y) && near(p, e.x, e.y, 750)) s.ev.push({ q: ++s.seq, t: 'fstep', by: id, v: [Math.round(e.x), Math.round(e.y)] }); } // 가짜 발소리
    else if (e.t === 'blast') { if (isA(p, 'fuse')) { p.hp = Math.max(1, p.hp - 10); p.hop = now + 1500; s.ev.push({ q: ++s.seq, t: 'boom', by: id, v: [Math.round(p.x), Math.round(p.y), 60] }); } } // 폭발 점프: 내 피해 10
    else if (e.t === 'put') { // 설치물: 소나의 감지기, 퓨즈의 원격 폭탄과 지뢰, 워든의 경보선. 종류마다 한 사람이 하나씩
      var OK = { sensor: 'sona', bomb: 'fuse', mine: 'fuse', wire: 'warden' }[e.k];
      if ((isA(p, OK) || (e.k === 'sensor' && isA(p, 'scout'))) && num(e.x) && num(e.y) && near(p, e.x, e.y, 500) && (e.k !== 'wire' || (num(e.x2) && num(e.y2) && near(p, e.x2, e.y2, 500)))) {
        s.ob = s.ob.filter(function (o) { return o.by !== id || o.k !== e.k; });
        s.ob.push({ id: ++s.seq, k: e.k, x: Math.round(e.x), y: Math.round(e.y), z: e.z, x2: e.k === 'wire' ? Math.round(e.x2) : 0, y2: e.k === 'wire' ? Math.round(e.y2) : 0, team: p.t, by: id, at: now + 1000 });
      }
    }
    else if (e.t === 'det') { // 원격 폭탄 터뜨리기
      for (var di = 0; di < s.ob.length; di++) if (s.ob[di].by === id && s.ob[di].k === 'bomb') { var bo = s.ob.splice(di, 1)[0]; explode(s, bo.x, bo.y, 120, 45, p, p.t, now, bo.z); mixAt(s, id, 0, [bo.x, bo.y], [bo.x, bo.y], bo.z, 120, now); break; }
    }
    else if (e.t === 'ohit') { s.ob = s.ob.filter(function (o) { if (o.id !== e.id || o.team === p.t) return true; if (o.k !== 'throne') return false; if (strict && !spend(p)) return true;
      o.hp -= WEAPONS[p.w].dmg; if (o.hp > 0) return true; s.ev.push({ q: ++s.seq, t: 'crumble', by: '', z: o.z || 0, v: [o.x, o.y] }); return false; }); } // 적의 설치물은 쏴서 부순다
    else if (e.t === 'revive') { // 가장 가까이에서 죽은 아군을 내 자리에 되살림
      var dead = teamOf(s, p.t).filter(function (m) { return !m.al; }).sort(function (a, b) { return Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y); })[0];
      if (dead) { dead.al = true; dead.hp = 40; dead.x = p.x; dead.y = p.y; dead.z = dead.gz = ez0; dead.a = p.a; dead.rs = (dead.rs || 0) + 1; dead.cdS = []; dead.wkS = dead.wkP = dead.wkOn = 0; ct(s, p, 'rv'); say(s, p.n + ' 님이 ' + dead.n + ' 님을 되살렸습니다', now); }
    }
    else if (e.t === 'drop') { // 총 버리기: 손에 든 총이 그 자리에 떨어지고 권총을 든다. 팀원이 주울 수 있다. 기본 권총은 못 버린다
      if (p.w !== 'pistol') { layGun(s, p, [p.w, p.wk], { x: p.x, y: p.y, z: ez0, t: now, by: id, m: ammoLeft(e) }); loseGun(p, p.w); }
    }
    else if (e.t === 'ddrop') { // 장치 버리기: 내 앞에 떨어지고 공격팀이 줍는다. 앞이 막혔으면 발밑
      if (s.ph === 'live' && p.dv) {
        var bx = p.x + Math.cos(p.a) * 45, by = p.y + Math.sin(p.a) * 45; if (inWall(s, bx, by, 14, ez0) || GEO && GEO[s.map] && !clear(s, p.x, p.y, bx, by, ez0 + 30, ez0 + 30)) { bx = p.x; by = p.y; }
        p.dv = p.wkS = p.wkP = 0; s.dd = { x: bx, y: by, z: flAt(s, bx, by, p.z), by: id }; say(s, p.n + ' 님이 장치를 내려놓았습니다', now);
      }
    }
    else if (e.t === 'take') { // 바닥의 총으로 바꾸기: 앞에 있는 총을 종류에 맞는 칸에 넣고, 그 칸에 있던 총은 그 자리에 놓는다 (기본 권총은 놓지 않는다)
      var sg = (s.dr || []).filter(function (o) { return o.w === e.w && near(o, e.x, e.y, 3); })[0];
      if (!sg || !near(p, sg.x, sg.y, 90) || !clear(s, p.x, p.y, sg.x, sg.y, (p.z || 0) + 30, flAt(s, sg.x, sg.y, sg.z) + 30)) continue; // 남이 먼저 가져갔거나, 멀거나, 벽 너머
      var og = gunIn(p, isSide(sg.w)); s.dr.splice(s.dr.indexOf(sg), 1);
      if (og && og[0] !== 'pistol') layGun(s, p, og, { x: sg.x, y: sg.y, z: sg.z || 0, t: now, by: id, m: ammoLeft(e) }); pickUp(p, sg); ct(s, p, 'tk');
    }
    else if (e.t === 'door') { if (p.al && (s.ph === 'live' || s.ph === 'planted' || s.ph === 'prep')) doorUse(s, p, e.i | 0, now); }
    else if (e.t === 'plant') {
      if (s.ph === 'live' && p.t === atkTeam(s) && p.dv) { if (!strict) plant(s, p, now); else p.wkP = p.wkS ? 1 : 0; }
    }
    else if (e.t === 'defuse') { if (s.ph === 'planted' && !eyed(s, p) && p.t !== atkTeam(s)) { if (!strict) defuse(s, p, now); else p.wkP = p.wkS ? 1 : 0; } }
    if (e.t in MIX_SIG) mixEv(s, id, p, e, now);
  }
  if (p && p.al && !s.pz && me.w) holdGun(p, me.w, me.gv); // 바꿔 든 신호가 사라졌어도(일시정지) 화면이 든 총에 맞춘다
  if (strict && !s.pz && p.al && p.wkS && playing()) {
    if (s.ph === 'planted' && !s.dev.half && p.t !== atkTeam(s) && now - p.wkS >= 2400 && canWork(s, p) && near(p, p.wkX, p.wkY, 40)) halfDone(s, now);
    if (p.wkP && !(canWork(s, p) && near(p, p.wkX, p.wkY, 80))) p.wkS = p.wkP = 0; // 자리를 떠났다
    if (p.wkP && workDone(s, p, now)) (s.ph === 'live' ? plant : defuse)(s, p, now);
  }

  tagZ();

  if (!s.pz) {
    // 장판은 0.5초마다 효과를 준다
    if (!s.zt || now - s.zt > 5000) s.zt = now;
    while (now - s.zt >= 500) {
      s.zt += 500;
      if(playing()) kitTick(s,s.zt);
      var hot = {}; // 이번에 불 장판에 덴 사람은 불장벽에 또 데지 않는다
      if (playing()) s.zn.forEach(function (z) {
        if (z.end < s.zt || z.kind === 'slow') return;
        if (z.kind === 'burn') dcHit(s, z.team, z, z.r, now, { by: s.pl[z.by], dmg: 8, src: 'burn' });
        for (var k in s.pl) {
          var m = s.pl[k];
          if (!m.al || m.t == null || !on(s, m, z, z.r)) continue;
          if (z.kind === 'burn') { hot[k] = 1; hurt(s, s.pl[z.by], m, 8, 'burn', 'body', now); }
          if (z.kind === 'heal' && m.t === z.team && m.hp < 100) m.hp = Math.min(100, m.hp + 4);
        }
      });
      if (playing()) s.sm.forEach(function (o) {
        if (o.f == null || o.end < s.zt) return;
        for (var k in s.pl) { var m = s.pl[k]; if (m.al && m.t != null && !hot[k] && on(s, m, o, 44) && Math.abs((m.y - o.y) * Math.cos(o.f) - (m.x - o.x) * Math.sin(o.f)) < 22) { hot[k] = 1; hurt(s, s.pl[o.by], m, 8, 'burn', 'body', now); } }
      });
      if (playing()) for (var tk2 in s.pl) { var tm2 = s.pl[tk2]; if (!tm2.al || tm2.t == null) continue;
        if(tm2.trail>s.zt && tm2.moving>s.zt) s.rv.push({x:tm2.x,y:tm2.y,r:62,end:now+1400,team:1-tm2.t});
        if (tm2.rg > 0) { tm2.hp = Math.min(100, tm2.hp + Math.min(7, tm2.rg)); tm2.rg -= 7; } // 응급 주사
        if (tm2.brn > s.zt) hurt(s, s.pl[tm2.brnBy], tm2, 5, 'burn', 'body', now); // 불타는 탄환
        var bt = tm2.bm && tm2.bm.end > s.zt && s.pl[tm2.bm.to]; if (bt && bt.al && near(bt, tm2.x, tm2.y, 450)) bt.hp = Math.max(bt.hp, Math.min(100, bt.hp + 4)); // 치유 광선
        if (tm2.mkT > s.zt) s.rv.push({ x: tm2.x, y: tm2.y, r: 90, end: now + 650, team: tm2.mkTeam }); // 표식이 찍힌 사람은 계속 드러난다
        (s.ob || []).forEach(function (o) { if (o.k === 'sensor' && o.team !== tm2.t && on(s, tm2, o, SENSOR_R)) s.rv.push({ x: tm2.x, y: tm2.y, r: 90, end: now + 650, team: o.team }); }); // 감지기
      }
    }

    // 굴러가는 연막, 떨어질 낙뢰, 지뢰와 경보선
    var sdt = Math.min(250, now - (s.smT || now)) / 1000; s.smT = now;
    s.sm.forEach(function (o) { if (o.vx || o.vy) { var nx2 = o.x + o.vx * sdt, ny2 = o.y + o.vy * sdt; if (inWall(s, nx2, ny2, 5, o.z)) o.vx = o.vy = 0; else { o.x = nx2; o.y = ny2; o.z = flAt(s, nx2, ny2, o.z); } } });
    if (playing()) {
      s.dl = (s.dl || []).filter(function (d) { if (d.at > now) return true; if (d.k) land(s, d, now); else { explode(s, d.x, d.y, d.r, d.dmg, s.pl[d.by], d.team, now, d.z); if (d.el != null) mixAt(s, d.by, d.el, [d.x, d.y], [d.x, d.y], d.z, d.r, now); } return false; });
      s.ob = (s.ob || []).filter(function (o) {
        if (o.k === 'throne') return o.end > now;
        if (o.at > now || (o.k !== 'mine' && o.k !== 'wire')) return true;
        var hit = foes(s, o.team).filter(function (v) { return o.k === 'mine' ? on(s, v, o, 50) : on(s, v, o, 1e4) && segDist(v.x, v.y, o.x, o.y, o.x2, o.y2) < 16; })[0];
        if (!hit) return true;
        if (o.k === 'mine') { explode(s, o.x, o.y, 90, 60, s.pl[o.by], o.team, now, o.z); mixAt(s, o.by, 0, [o.x, o.y], [o.x, o.y], o.z, 90, now); } // 지뢰: 밟으면 터진다
        else { s.rv.push({ x: hit.x, y: hit.y, r: 150, end: now + 4000, team: o.team }); s.ev.push({ q: ++s.seq, t: 'slowp', by: '', z: o.z, v: [Math.round(hit.x), Math.round(hit.y), o.team] }); s.ev.push({ q: ++s.seq, t: 'ping', by: '', z: o.z, v: [Math.round(hit.x), Math.round(hit.y), 150] }); } // 경보선: 알리고 느리게 한다
        return false;
      });
    }

    if (playing()) { oweTick(s, now); swapTick(s, now); haruTick(s, now); yankTick(s, now); biteTick(s, now); sumbiTick(s, now); simjiTick(s, now); danTick(s, now); geumeumTick(s, now); kaelTick(s, now); justiaTick(s, now); tempoTick(s, now); ieumTick(s, now); voltoTick(s, now); newTick(s, now); mixTick(s, now); ecTick(s, now); corvinTick(s, now); s.sm.forEach(function (o) { if (o.hung && o.hung.length && o.hold <= now) thaw(s, o, now); }); } openTick(s, now);
    flyTick(s, now); if (playing()) { liveTick(s, now); trainTick(s, now); seaTick(s, now); hangTick(s, now); handTick(s, now); palmTick(s, now); ballTick(s, now); gvTick(s, now); } snapTick(s, now);
    // 봇은 0.1초마다 움직인다
    if (playing() && GEO && GEO[s.map] && now - (s.bk || 0) >= 100) {
      var bdt = Math.min(250, now - (s.bk || now)); s.bk = now;
      for (var bi in s.pl) if (s.pl[bi].bot && s.pl[bi].al && !s.pl[bi].fly && playing()) { s.pl[bi].cz = s.pl[bi].knl > now ? 1 : 0; beltPush(s, s.pl[bi], bdt, now); var b0 = [s.pl[bi].x, s.pl[bi].y]; botThink(s, bi, s.pl[bi], bdt, now); botBound(s, bi, s.pl[bi], b0[0], b0[1], now); if (!s.pl[bi].fly) botFloat(s, s.pl[bi], bdt, now); }
    }

    // 시간에 따른 진행과 승패 판정. 상대 팀이 비어 있으면(혼자 연습) 전멸 판정은 하지 않는다.
    if (s.ph === 'prep') { if (now >= s.end) { s.ph = 'live'; s.end = now + (s.qk ? QK.MS : 90000); if (gtOn(s)) gtLive(s, now); if (prOn(s)) prLive(s, now); if (bsOn(s)) bsLive(s, now); } }
    else if (s.qk && playing()) qkTick(s, now);
    else if (playing()) {
      var atk = atkTeam(s), def = 1 - atk, A = teamOf(s, atk), D = teamOf(s, def);
      var aAlive = A.some(function (m) { return m.al; }), dAlive = D.some(function (m) { return m.al; });
      s.solo = s.solo || [null, null];
      [0, 1].forEach(function (t) { // 팀에 혼자 남은 순간의 상대 수를 적어 둔다. 되살아난 팀원이 있으면 지운다
        var team = t === atk ? A : D, up = team.filter(function (m) { return m.al; }); if (up.length > 1) s.solo[t] = null;
        else if (up.length && team.length > 1 && !s.solo[t]) for (var k in s.pl) if (s.pl[k] === up[0]) s.solo[t] = { id: k, n: (t === atk ? D : A).filter(function (m) { return m.al; }).length };
      });
      if (!A.length && !D.length) s.ph = 'lobby';
      else if (s.ph === 'live') {
        if (A.length && !aAlive) endRound(s, def, '공격팀 전멸', now);
        else if (D.length && !dAlive) endRound(s, atk, '수비팀 전멸', now);
        else if (now >= s.end) endRound(s, def, '시간 종료', now);
      } else {
        if (D.length && !dAlive) endRound(s, atk, '수비팀 전멸', now);
        else if (now >= s.end) endRound(s, atk, '장치 폭발', now);
      }
    }
    else if (s.ph === 'end') {
      if (tagOn(s)) { if (now >= s.end) gtNext(s, now); }
      else if (bsOn(s)) { if (now >= s.end) bsDone(s, now); }
      else if (now >= s.end && s.qk) finish(s, s.qk.w, '', now);
      else if (now >= s.end) {
        var w = champOf(s);
        if (w >= 0) finish(s, w, '', now);
        else { if (freshAt(s.rd)) fresh(s); startRound(s, now); if (s.rd === SWAP) say(s, '공수 교대: 크레딧과 총이 처음으로 돌아갑니다', now); }
      }
    }
    else if (s.ph === 'over') { if (now >= s.end) { s.ph = 'lobby'; s.msg = ''; if (s.war || s.mm) dropBots(s); } }

    var live = function (o) { return o.end > now; };
    s.sm = s.sm.filter(live); s.br = s.br.filter(live); s.rv = s.rv.filter(live); s.zn = s.zn.filter(live); s.dc = (s.dc || []).filter(live); s.feed = s.feed.filter(live);
    if (s.ev.length > 60) s.ev = s.ev.slice(-60);

  }

  if (tagOn(s) && s.ph === 'lobby') gtBack(s); if (bsOn(s) && s.ph === 'lobby') bsBack(s);
  if (s.mm && !s.pz) mmTick(s, now);
  bpTick(s, now);
  if (s.cup && now - s.cup.at >= 400) { cupSync(s, now); camSync(s, now); }
  if (s.cup && admin && me.tv) s.cup.tv = now; // 중계 창이 이어져 있다
  var pl = [];
  for (i in s.pl) { // 사람마다 한 줄. 답 하나에 모두의 줄을 새로 만들어 서버가 가장 오래 하는 일이라, 배열을 잇거나(concat) 글자로 바꾸는(toFixed) 일을 하지 않는다
    var m = s.pl[i], sk = skinOf(m), row = [i, m.n, m.t, m.c, Math.round(m.x), Math.round(m.y), Math.round((m.mon === 4 && !m.bot ? m.pa : m.a) * 100) / 100, m.hp, m.al, m.k, m.d, m.w, m.cr, m.u || 0, m.ar || 0, m.z || 0, m.pg || 0, m.cz || 0, m.as || 0, flags(m, s.pz || now), sk, m.bot ? -1 : paper(m, 'cd', 'c'), paper(m, 'tt', 't'), m.ok || 0, m.acct ? m.tg || '' : 0, m.tl || 0, tallyOf(m, sk), m.pi || 0];
    var kn = bladeOf(s, m); if (!p || p.t == null) row.push(m.bot ? null : m.hs || 0, kn, m.sk || [0, 0, 0]); else if (!m.bot && p.t === m.t) row.push(m.hs || 0, kn); else if (kn != null) row.push(null, kn); // 손에 든 칼은 모두에게, 탄약은 같은 편과 관전자에게만, 남은 스킬은 관전자에게만 보낸다
    pl.push(row);
  }
  if (p && p.ctN) { p.ctN = 0; p.ctT = now; }
  var ours = p && p.t != null ? teamOf(s, p.t).filter(function (m) { return !m.bot; }) : []; // 봇이 아닌 우리 편
  var since0 = num(me.q) ? me.q : -1, since = num(me.q) ? me.q : s.seq; // since0: 막 들어온 화면은 아무것도 못 받은 것으로 본다
  return {
    id: id, free: s.free ? 1 : 0, host: hostOf(s), war: s.raid ? { n: [s.raid.n, BS_NAME], me: p ? warSide(s, p) : -1, boss: 1 } : s.war ? { n: s.war.n, me: p ? warSide(s, p) : -1 } : null, mm: s.mm ? mmView(s, p, now) : undefined, rr: p && p.rr || undefined, cup: s.cup ? (me.cv === s.cup.v ? 1 : Object.assign(cupView(s.cup), { v: s.cup.v })) : null, cam: s.cup && s.ph !== 'lobby' && (!p || p.t == null) ? [s.cup.cam.id, s.cup.cam.v, s.cup.cam.auto].concat(s.cup.cam.v === 'free' && s.cup.cam.f ? [s.cup.cam.f] : []) : undefined, tv: s.cup && admin ? (now - (s.cup.tv || -1e9) < 5000 ? 1 : 0) : undefined, pick: s.pick || '', md: s.md || '', wd: s.ph !== 'lobby' && s.wd || undefined, bp: s.bp || 0, bpk: bpView(s, p, now), qk: s.qk && s.ph !== 'lobby' ? qkView(s, p, now) : undefined, dc: prOn(s) && !(since0 >= s.qk.dq) ? s.qk.dc : undefined, // 숨바꼭질의 진짜 물건들. 판이 바뀔 때만 보낸다
    ph: s.ph, left: Math.max(0, s.end - Math.max(s.pz || now, s.hold ? s.hold.end : 0)), pz: s.pz ? 1 : 0, fix: p ? fix : null, fn: p ? fix ? p.fn = (p.fn || 0) + 1 : p.fn || 0 : undefined,
    car: (function () { if (p && p.t !== atkTeam(s)) return null; for (var c in s.pl) if (s.pl[c].dv) return c; return null; })(), // 누가 장치를 들었는지는 공격팀과 관리자만 안다
    dd: s.dd ? [Math.round(s.dd.x), Math.round(s.dd.y), Math.round(s.dd.z || 0)] : null,
    dr: (s.dr || []).map(function (o) { return [Math.round(o.x), Math.round(o.y), o.w, o.k || 0, Math.round(o.z || 0)]; }), sc: s.sc, rd: s.rd + 1, atk: atkTeam(s), msg: s.msg, sp: p ? tok(s, p) : s.sp, dev: s.dev, seq: s.seq,
    tools:(s.tools||[]).filter(function(z){return z.key==='el'?!p||p.t==null||z.t===p.t:z.key!=='ratchet1'||!p||p.t==null||z.t===p.t||near(p,z.x,z.y,z.r+60);}) // 적의 톱니 덫은 가까이 가야 보인다. 합체를 기다리는 자국은 우리 편에게만
      .map(function(z){var w=(z.key==='ordo1'||z.key==='dan0'||z.key==='geumeum0'||z.key==='geumeum2'||z.key==='kael0'||z.key==='kael1'||z.key==='kael2'||z.key==='justia0'||z.key==='justia2'||z.key==='tempo0'||z.key==='tempo1'||z.key==='corvin0'||z.key==='corvin3')&&s.pl[z.by]; if(w){z.x=Math.round(w.x);z.y=Math.round(w.y);z.z=w.gz||0;} return [Math.round(z.x),Math.round(z.y),z.r,z.key,z.t,(s.pz||now)-z.start,z.to&&z.to.slice&&typeof z.to!=='string'?z.to.slice():z.to,+z.a.toFixed(3),z.next&&!s.pz?now-s.zt:-1,Math.round(z.z||0),z.by];}), // 마지막 값: 나아가는 장판이 이번 0.5초에서 얼마나 지났는지(-1은 멈춤)
    kit:p ? {supply:p.supply||0,lift:p.lift||0,jam:p.jammed>now,blind:p.dazzle>now,prism:p.prism>now,warp:p.warp>now,coil:p.coil>now,plate:Math.max(0,(p.plateT||0)-(s.pz||now)),tar:p.tar>now,ink:p.stain>now,run:p.freeRun>now,owe:p.debt>now?(p.owe||[]).reduce(function(n,o){return n+(s.pl[o[0]]&&s.pl[o[0]].al?o[1]:0);},0):0,
      buffs:['knl','fgt','shell','plate','gear','chorus','hull','paint','echo','reflect','trail','flow','rain','debt'].filter(function(k){return p[k]>now;})}:null,
    bt: Object.keys(s.pl).filter(function (k) { return s.pl[k].t != null && bounty(s, s.pl[k]); }).map(function (k) { return [k, bounty(s, s.pl[k])]; }), // 현상금이 걸린 사람 [누구, 크레딧]. 모두에게 보인다
    feed: s.feed.map(function (f) { return f.s; }), pl: pl,
    win: s.ph === 'over' ? [s.win, Math.max(0, s.end - BOARD_MS - (s.pz || now))] : undefined, // 이긴 팀, 점수판이 뜰 때까지 남은 시간(그동안 승리 포즈)
    rw: s.ph === 'over' && p && p.t != null ? [s.gid].concat(p.t === s.win && p.rc || [0, 0]) : null, // 끝난 경기의 번호, 받을 코어, 줄어든 까닭, 상대가 항복했으면 1
    mp: p && p.acct ? winPt(s, p) : 0, // 이겨서 오른 숙련도 점수 (로그인한 사람만)
    sm: s.sm.map(function (o) { var a = [Math.round(o.x), Math.round(o.y), o.r, Math.round(o.z || 0)]; a.push(o.f == null ? null : o.f, o.team == null ? null : o.team); if (o.hold) a.push(Math.max(0, o.hold - (s.pz || now))); if (o.fog) a.push(null, 1); return a; }), br: s.br.map(function (o) { o.dur = o.dur || Math.max(1, o.end - now); return o.r.concat([o.id, o.hp, o.fake || 0, o.fold || 0, Math.round(o.z || 0), o.team == null ? null : o.team, clamp(Math.ceil((o.end - (s.pz || now)) / o.dur * 20), 1, 20)], o.mir ? [o.mir] : []); }) /* 끝의 둘: 세운 팀, 남은 시간(20분의 몇) */,
    ob: (s.ob || []).map(function (o) { return [o.id, o.k, o.x, o.y, o.team, o.x2, o.y2, o.by, Math.round(o.z || 0)].concat(o.k === 'throne' ? [o.hp, Math.max(0, o.end - (s.pz || now)), +o.a.toFixed(2)] : []); }),
    tie: s.tie && s.tie.length ? s.tie.map(function (o) { return [o.a, o.b, Math.max(0, o.end - (s.pz || now))]; }) : undefined, hold: s.hold ? [s.hold.by, Math.max(0, s.hold.end - (s.pz || now))] : undefined, song: s.song ? [s.song.by, s.song.t, Math.max(0, s.song.at - (s.pz || now)), Math.max(0, s.song.end - (s.pz || now))] : undefined, // 하루: 묶인 둘, 붙잡은 바늘, 노래
    flo: s.flo && s.flo.length ? s.flo.map(function (o) { return [o.a, o.t, Math.max(0, o.end - (s.pz || now))]; }) : undefined, tide: s.tide ? [s.tide.x, s.tide.y, s.tide.r, s.tide.t, Math.max(0, s.tide.at - (s.pz || now)), Math.max(0, s.tide.end - (s.pz || now)), Math.round(s.tide.z)] : undefined, hole: s.hole ? [s.hole.x, s.hole.y, s.hole.r, s.hole.t, Math.max(0, s.hole.at - (s.pz || now)), Math.max(0, s.hole.end - (s.pz || now))] : undefined, tun: s.tun && s.tun.length ? s.tun.map(function (o) { return o.a; }) : undefined, roll: (s.roll || []).filter(function (o) { return !p || o.t === p.t; }).map(function (o) { return Math.max(0, o.end - (s.pz || now)); })[0], // 심지: 꺼진 땅, 굴속에 있는 사람, 우리 편 점호의 남은 시간. 숨비: 떠 있는 테왁 [걸린 사람, 편, 남은 시간], 만조
    open: s.open ? s.open.r.concat(s.open.on, Math.max(0, (s.open.on ? s.open.end : s.open.at) - (s.pz || now))) : undefined, // 제로의 모두 열림 [왼쪽, 위, 오른쪽, 아래, 열렸나, 그 단계의 남은 시간]
    rv: s.rv.map(function (o) { return [o.x, o.y, o.r, o.team]; }),
    orb: s.orb || [], tp: pads(s) || [], dw: s.dw || [], hd: s.hd && s.ph !== 'lobby' ? [s.hd.i, Math.max(0, s.hd.at - (s.pz || now)), Math.max(0, s.hd.was + HAND_CD - (s.pz || now))] : undefined, pm: s.pm ? [s.pm.on, s.pm.at ? Math.max(0, s.pm.at - (s.pz || now)) : 0, Math.max(0, s.pm.ok - (s.pz || now))] : undefined, lm: s.lm && s.lm.length ? s.lm : undefined, bl: s.bl ? [s.bl.i, s.bl.to, s.bl.at ? Math.max(1, s.bl.at - (s.pz || now)) : 0, Math.max(0, s.bl.ok - (s.pz || now))] : undefined, gd: s.gd && s.gd.length ? s.gd : undefined, gv: s.gv && s.gv.at ? [s.gv.on, Math.max(0, s.gv.at - (s.pz || now))] : undefined, sea: s.sea && (s.ph === 'live' || s.ph === 'planted') ? s.sea.at - (s.pz || now) : undefined, tn: s.tn && (s.ph === 'live' || s.ph === 'planted') && trainMs(s, s.pz || now) >= 0 ? trainMs(s, s.pz || now) : undefined, hg: s.hg ? s.hg.at - (s.pz || now) > HANG_WARN + 500 ? [s.hg.k] : [s.hg.k, Math.max(0, s.hg.at - (s.pz || now))] : undefined, gt: s.gnT && s.gnT.length ? s.gnT.map(function (t) { return Math.max(0, t - (s.pz || now)); }) : undefined, lv: s.lv ? s.lv.ph === 1 || s.lv.ph === 2 ? [s.lv.op, s.lv.k, s.lv.i, s.lv.ph] : [s.lv.op] : undefined, sk: p && p.sk ? p.sk : [0, 0, 0], loot: p && p.loot || undefined, sl: s.ph === 'prep' && p && p.bl && p.bl.length ? p.bl[p.bl.length - 1].slice(0, 3) : null, gn: (p && p.gn) || [0, null], g2: p && stow(p) ? [stow(p)[0], gunSkin(p, stow(p)), tallyOf(p, gunSkin(p, stow(p)))] : null, // 넣어 둔 총 [총, 스킨, 총에 뜨는 킬수]
    gs: s.ph === 'prep' && s.qk && s.qk.k === 'gg' ? qkGuns(s, id) : s.ph === 'prep' ? Object.keys(s.pl).filter(function (k) { return s.pl[k].t != null && stow(s.pl[k]); }).map(function (k) { var g = stow(s.pl[k]); return [k, g[0], gunSkin(s.pl[k], g)]; }) : undefined, // 모두의 넣어 둔 총: 화면이 미리 구워 두도록 준비 시간에만
    nx: s.ph === 'prep' && p && p.t != null ? freshAt(s.rd + 1) ? 0 : s.rd === SWAP ? WIN_CR : loseCr((s.ls ? s.ls[p.t] : 0) + 1) : undefined, // 이번 라운드를 지면 받을 크레딧. 0이면 다음 라운드에 처음으로 돌아간다
    pln: p && p.t != null && s.plq && !(since0 >= s.plq) ? (s.pln || []).filter(function (o) { return o.t === p.t; }).map(function (o) { return [o.by].concat(o.p); }) : undefined, // 우리 팀이 그린 작전 선. 바뀌었을 때만 보낸다
    ask: s.ph === 'prep' && p && p.t != null ? Object.keys(s.pl).filter(function (k) { return s.pl[k].t === p.t && s.pl[k].ask; }).map(function (k) { return [k, s.pl[k].ask]; }) : undefined, // 우리 팀의 총 요청 [누가, 무엇을]. 준비 시간에만 보낸다
    kn: s.ph === 'prep' ? Object.keys(s.pl).map(function (k) { return wears(s.pl[k], 'knife'); }).filter(function (k, i, a) { return FIN_SEC[k] && a.indexOf(k) === i; }) : undefined, // 이 방의 마무리 있는 칼 스킨. 손에 든 총과 달리 줄에 없어, 화면이 미리 준비하도록 준비 시간에만 알린다
    ff: p && p.t != null ? [ours.filter(function (m) { return m.ff; }).length, ours.length, p.ff ? 1 : 0] : [0, 0, 0],
    zn: s.zn.map(function (o) { return [o.x, o.y, o.r, o.kind, o.team, Math.round(o.z || 0)].concat(o.all ? [1] : []); }),
    riv: p ? rivalOf(s, p) : undefined, // 이 경기의 내 라이벌
    kb: p && !p.al && p.kb || null, // 나를 쓰러뜨린 사람 (화면이 그 사람의 카드를 띄운다)
    ct: p && p.cnt && (s.ph === 'over' || now - p.ctT < 2000) ? p.cnt : null, // 내 도전 과제: 바뀐 뒤 2초 동안, 그리고 경기가 끝났을 때
    map: s.map, log: !p || p.al ? [] : (p.log || []).slice(-40),
    ev: s.ev.filter(function (o) { return o.q > since && (o.by !== id || o.t === 'fin') && (o.team == null || !p || o.team === p.t); }) // 위치 핑은 같은 팀(과 관리자)만 받는다. 중계 창은 번호가 ''라 by가 ''인 마무리를 제 일로 여겨 거르지 않게 따로 통과시킨다
  };
}
