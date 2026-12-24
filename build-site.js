// 게임을 두 곳에 나눠 올릴 파일을 _site에 만든다: 화면과 그림은 GitHub Pages, 게임 서버(server.json)는 Neon Functions가 내려받아 돌린다
const fs = require('fs'), path = require('path'), crypto = require('crypto'), out = path.join(__dirname, '_site');
fs.rmSync(out, { recursive: true, force: true }); fs.cpSync(path.join(__dirname, 'public'), out, { recursive: true });
const rules = fs.readFileSync(path.join(__dirname, 'rules.js'), 'utf8'), { outputFiles: [js] } = require('esbuild').buildSync({ entryPoints: [path.join(__dirname, 'neon.js')], bundle: true, platform: 'node', target: 'node24', external: ['pg-native'], write: false, logLevel: 'error' });
// 버전: 화면이나 서버 가운데 하나라도 바뀌면 달라진다. 켜 둔 화면은 새로고침하고, 돌던 서버는 새 서버로 넘긴다(neon.js)
const h = crypto.createHash('sha1').update(fs.readFileSync(__filename)).update(rules).update(js.text); for (const f of fs.readdirSync(out, { recursive: true }).sort()) if (fs.statSync(path.join(out, f)).isFile()) h.update(f).update(fs.readFileSync(path.join(out, f)));
const VER = h.digest('hex').slice(0, 8), sum = b => crypto.createHash('sha1').update(b).digest('hex').slice(0, 8);
// GitHub Pages는 받은 파일을 10분 동안 다시 묻지 않고 쓰게 한다. 업데이트로 새로고침한 화면에 옛 파일이 섞이지 않게 주소 뒤에 내용의 지문을 붙인다(안 바뀐 파일은 다시 받지 않는다). season${SN}처럼 이름이 정해지지 않은 것은 버전을 붙인다
const page = fs.readFileSync(path.join(out, 'index.html'), 'utf8').replace('__VER__', VER).replace(/(src|href)="([\w${}]+\.(?:js|css))"/g, (_, k, f) => `${k}="${f}?${f === 'rules.js' ? sum(rules) : f.includes('$') ? VER : sum(fs.readFileSync(path.join(out, f)))}"`);
fs.writeFileSync(path.join(out, 'index.html'), page); fs.writeFileSync(path.join(out, 'rules.js'), rules); fs.writeFileSync(path.join(out, 'ver'), VER);
const files = { 'server.js': js.text, 'rules.js': rules, 'public/index.html': page, 'public/cards.js': fs.readFileSync(path.join(out, 'cards.js'), 'utf8') };
fs.writeFileSync(path.join(out, 'server.json'), JSON.stringify(files));
// 서버가 이 파일들만으로 켜지는지 본다. 서버가 public의 다른 파일도 읽게 바꾸면 여기서 멈추니 files에 더할 것
const dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'site-')); for (const [k, v] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(dir, k)), { recursive: true }); fs.writeFileSync(path.join(dir, k), v); }
require('child_process').execFileSync(process.execPath, ['-e', `require('./server.js')(new Request('http://x/ver')).then(r => r.text()).then(v => process.exit(v === '${VER}' ? 0 : 1))`], { cwd: dir, timeout: 30000, env: { PATH: process.env.PATH }, stdio: 'inherit' });
fs.rmSync(dir, { recursive: true }); console.log(VER);
