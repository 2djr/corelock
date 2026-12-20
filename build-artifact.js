// 서버 없이 봇과 연습하는 한 파일짜리 페이지를 만든다: node build-artifact.js > 연습판.html
// 화면 파일 안에 규칙(rules.js)을 넣으면 화면이 알아서 연습 모드로 돈다.
const fs = require('fs'), path = require('path');
const html = require('./art')(fs.readFileSync(path.join(__dirname, 'public', 'index.html'), 'utf8')), rules = fs.readFileSync(path.join(__dirname, 'rules.js'), 'utf8');
process.stdout.write(html
  .replace('<title>코어록 CORELOCK</title>', '<title>코어록 CORELOCK 연습판</title>\n<meta name="claude:search" content="코어록(CORELOCK) 연습판. 브라우저에서 하는 1인칭 3D 팀 전술 슈팅 게임을 봇과 연습하는 페이지로, 캐릭터를 고르고 맵을 돌아다니며 총, 스킬, 장치 설치를 해 본다. 어두운 색 대기실 화면과 3D 경기 화면, 미니맵이 있다. FPS, 택티컬 슈터, 슈팅 게임.">')
  .replace('<script type="module">', () => '<script>\n' + rules + '</script>\n<script type="module">'));
