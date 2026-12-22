const fs = require('fs');
const data = (type, file) => `data:image/${type};base64,` + fs.readFileSync(__dirname + '/public/' + file).toString('base64');
module.exports = html => html.replace(/art\/([1-9]|10)\.jpg/g, file => data('jpeg', file)).replace(/art\/(gun|fin)-[a-z]+(-n)?\.webp/g, file => data('webp', file))
  .replace('<script defer src="relief.js"></script>', () => '<script>' + fs.readFileSync(__dirname + '/public/relief.js', 'utf8') + '</script>');
