const fs = require('fs');
const data = (type, file) => `data:image/${type};base64,` + fs.readFileSync(__dirname + '/public/' + file).toString('base64');
module.exports = html => html.replace(/<script defer src="(\w+\.js)"><\/script>/g, (_, file) => '<script>' + fs.readFileSync(__dirname + '/public/' + file, 'utf8') + '</script>')
  .replace(/art\/([1-9]|10)\.jpg/g, file => data('jpeg', file)).replace(/art\/(gun|fin|form)-[a-z]+(-n)?\.webp/g, file => data('webp', file));
