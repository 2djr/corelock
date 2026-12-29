// 상점: 값, 확률, 살 수 있는지는 화면 파일의 SKINS 구간(trade)과 cards.js에 한 번만 적혀 있다. 그것을 읽어 서버에서 똑같이 돌린다(accounts.js가 부른다)
const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, 'public', f), 'utf8');
const page = require('./page')(), w = {};
const { trade, SKINS, SKIN_GUNS, CHAR_COST, FREE_DRAWS, FREE_CHARS, takeBack, kin, skinCost, myClean } = new Function(page.slice(page.indexOf('// SKINS-BEGIN'), page.indexOf('// SKINS-END')) + '; return { trade, SKINS, SKIN_GUNS, CHAR_COST, FREE_DRAWS, FREE_CHARS, takeBack, kin, skinCost, myClean };')();
const ids = [...page.match(/const SUIT = \{([\s\S]*?)\n\};/)[1].matchAll(/^  (\w+):/gm)].map(m => m[1]); // 캐릭터 차례 = 배너 번호
new Function('window', read('cards.js'))(w); const BOOK = w.cardBook(ids, id => id);
const stat = rows => { const pt = Object.fromEntries(rows.map(r => [r.ch, r.pt])); return { pt: id => pt[id] || 0 }; }; // 코어로 사는 배너 가운데 기록으로도 얻는 것은 캐릭터 숙련도뿐이다
const forSale = ['c', 't'].flatMap(tab => Object.entries(tab === 'c' ? BOOK.CARDS : BOOK.TITLES).filter(([, o]) => o.cost || o.pass).map(([k, o]) => [tab + k, o]));
module.exports = { kin, skinCost, myClean, FREE_DRAWS, FREE_CHARS, takeBack, SKINS, CHARS: ids,
  earned: (b, had) => { for (const [key, o] of forSale) if (o.pass && !had.cs[key]) delete b.cs[key]; for (const id of ['zero', 'haru', 'sumbi', 'simji']) if (!had.ch[id]) delete b.ch[id]; }, // 시즌 패스의 것은 화면이 가졌다고 해도 받지 않는다
  trade: (bag, d, st, who) => trade(bag, d, BOOK, st, ids, who),
  stat, lack: (bag, st) => Object.fromEntries(forSale.filter(([key, o]) => !BOOK.has(o, key, st, bag.cs)).map(([key]) => [key, 1])), // 아직 안 산 배너와 칭호
  // 모으는 데 적어도 든 코어. 거저 받는 선물과 무료 뽑기(fu)는 빼고, 스킨과 배너는 10번 뽑기 값으로 친다
  worth: b => b.c + 90 * (Object.keys(b.own).filter(k => !SKINS[parseInt(k) - 1]?.gift).length + Object.keys(b.cs).length - b.fu) + CHAR_COST * Object.keys(b.ch).length,
  fair: b => SKINS.every((s, i) => !s.pick || SKIN_GUNS.filter(g => b.own[i + 1 + g]).length < 2), // 하나만 고르는 선물을 여럿 가질 수는 없다
};
