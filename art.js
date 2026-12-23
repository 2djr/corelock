const fs = require('fs');
const table = kind => '({' + fs.readdirSync(__dirname + '/public/art').filter(f => f.startsWith(kind + '-')).map(f => `'${f.slice(kind.length + 1, -5)}':'art/${f}'`) + '})';
const data = (type, file) => `data:image/${type};base64,` + fs.readFileSync(__dirname + '/public/' + file).toString('base64');
module.exports = html => html.replace(/<script defer src="(\w+\.js)"><\/script>/g, (_, file) => '<script>' + fs.readFileSync(__dirname + '/public/' + file, 'utf8') + '</script>')
  .replace("'art/card-' + n + '.webp'", () => table('card') + '[n]').replace("'art/full-'+id+'.webp'", () => table('full') + '[id]')
  .replace("'art/season-' + n + '.webp'", () => table('season') + '[n]').replaceAll("'art/thumb-'+id+'.webp'", () => table('thumb') + '[id]').replace("'art/intro/'+id+'.webp'", () => table('thumb') + '[id]') // 한 파일에는 큰 맵 그림 대신 작은 것을 넣는다
  .replace('art/intro/lobby.webp', file => data('webp', file)).replace(/art\/([1-9]|10)\.webp/g, file => data('webp', file)).replace(/art\/(gun|fin|form|card|full|thumb|season)-[a-z]+(-[a-z]+){0,2}\.webp/g, file => data('webp', file));
