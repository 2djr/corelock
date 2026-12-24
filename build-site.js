// 게임을 두 곳에 나눠 올릴 파일을 _site에 만든다: 화면과 그림은 GitHub Pages, 게임 서버(server.json)는 Neon Functions가 내려받아 돌린다
const fs = require('fs'), path = require('path'), crypto = require('crypto'), out = path.join(__dirname, '_site');
fs.rmSync(out, { recursive: true, force: true }); fs.cpSync(path.join(__dirname, 'public'), out, { recursive: true });
const rules = fs.readFileSync(path.join(__dirname, 'rules.js'), 'utf8'), { outputFiles: [js] } = require('esbuild').buildSync({ entryPoints: [path.join(__dirname, 'neon.js')], bundle: true, platform: 'node', target: 'node24', external: ['pg-native'], write: false, logLevel: 'error' });
// 버전: 화면이나 서버 가운데 하나라도 바뀌면 달라진다. 켜 둔 화면은 새로고침하고, 돌던 서버는 새 서버로 넘긴다(neon.js)
const h = crypto.createHash('sha1').update(rules).update(js.text); for (const f of fs.readdirSync(out, { recursive: true }).sort()) if (fs.statSync(path.join(out, f)).isFile()) h.update(f).update(fs.readFileSync(path.join(out, f)));
const VER = h.digest('hex').slice(0, 8), page = fs.readFileSync(path.join(out, 'index.html'), 'utf8').replace('__VER__', VER);
fs.writeFileSync(path.join(out, 'index.html'), page); fs.writeFileSync(path.join(out, 'rules.js'), rules); fs.writeFileSync(path.join(out, 'ver'), VER);
fs.writeFileSync(path.join(out, 'server.json'), JSON.stringify({ 'server.js': js.text, 'rules.js': rules, 'public/index.html': page, 'public/cards.js': fs.readFileSync(path.join(out, 'cards.js'), 'utf8') }));
console.log(VER);
