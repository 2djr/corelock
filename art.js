const fs = require('fs');
const table = kind => '({' + fs.readdirSync(__dirname + '/public/art').filter(f => f.startsWith(kind + '-')).map(f => `'${f.slice(5, -5)}':'art/${f}'`) + '})';
const data = (type, file) => `data:image/${type};base64,` + fs.readFileSync(__dirname + '/public/' + file).toString('base64');
module.exports = html => html.replace(/<script defer src="(\w+\.js)"><\/script>/g, (_, file) => '<script>' + fs.readFileSync(__dirname + '/public/' + file, 'utf8') + '</script>')
  .replace("'art/card-' + n + '.webp'", () => table('card') + '[n]').replace("'art/full-'+id+'.webp'", () => table('full') + '[id]')
  .replace(/art\/([1-9]|10)\.jpg/g, file => data('jpeg', file)).replace(/art\/(gun|fin|form|card|full)-[a-z]+(-[a-z]+){0,2}\.webp/g, file => data('webp', file));
