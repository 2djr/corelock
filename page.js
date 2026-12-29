// 게임 화면(public/index.html)을 읽어 '//@ 파일' 줄 자리에 src의 그 파일을 끼운다. 나뉜 파일은 순서대로 이어져 한 덩어리로 돌아서 서로의 이름을 그대로 쓴다
const fs = require('fs'), path = require('path');
module.exports = () => fs.readFileSync(path.join(__dirname, 'public', 'index.html'), 'utf8').replace(/^(?:\/\/|\/\*)@ (\S+).*\n/gm, (_, f) => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8').replace(/\n?$/, '\n'));
