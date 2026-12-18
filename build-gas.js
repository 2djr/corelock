// 구글 Apps Script 버전 만들기: node build-gas.js <출력 폴더>  →  Code.gs 와 index.html
// 같은 규칙(rules.js)과 같은 화면(public/index.html)을 그대로 쓴다. 방 상태는 CacheService에 둔다.
const fs = require('fs'), path = require('path'), out = process.argv[2] || 'gas';
const html = fs.readFileSync(path.join(__dirname, 'public', 'index.html'), 'utf8'), rules = fs.readFileSync(path.join(__dirname, 'rules.js'), 'utf8');
const maps = html.slice(html.indexOf('// MAPS-BEGIN'), html.indexOf('// MAPS-END'));
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'index.html'), html);
fs.writeFileSync(path.join(out, 'Code.gs'), `// 코어록 (CORELOCK) 구글 Apps Script 버전. 이 파일은 build-gas.js가 만든다 (직접 고칠 곳은 맨 아래 ADMIN_KEY 한 줄).
function doGet() {
  var page = HtmlService.createHtmlOutputFromFile('index');
  page.setContent(page.getContent().replace('__GAS_URL__', ScriptApp.getService().getUrl())); // 화면이 방 주소를 만들 때 쓴다
  return page.setTitle('코어록 CORELOCK').addMetaTag('viewport', 'width=device-width, initial-scale=1');
}
// 브라우저가 계속 부르는 함수: 방 상태를 꺼내 규칙을 한 번 돌리고 다시 넣는다
function sync(room, id, me, evs) {
  room = String(room || 'main').slice(0, 20);
  var lock = LockService.getScriptLock();
  lock.waitLock(8000);
  try {
    var cache = CacheService.getScriptCache(), key = 'room:' + room;
    var s = JSON.parse(cache.get(key) || 'null') || newRoom();
    s.free = room.indexOf('p-') === 0; // p-로 시작하는 방은 학생끼리 여는 방
    var res = step(s, id, me || {}, Array.isArray(evs) ? evs.slice(0, 50) : [], Date.now());
    delete s.log;
    cache.put(key, JSON.stringify(s), 21600);
    return res;
  } finally { lock.releaseLock(); }
}

// ---- 여기부터 게임 규칙 (rules.js 그대로) ----
${rules}
// ---- 맵 모양 (index.html의 MAPS 구간 그대로): 서버가 이동과 사격을 검사하고 봇이 길을 찾는 데 쓴다 ----
GEO = (function () {
${maps}
  return MAPS;
})();

// 관리자(선생님) 암호. 꼭 다른 값으로 바꾸세요. 관리자 페이지는 웹 앱 주소 뒤에 ?admin=1
ADMIN_KEY = '1234';
`);
