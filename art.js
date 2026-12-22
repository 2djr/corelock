const fs = require('fs');
module.exports = html => html.replace(/art\/([1-9]|10)\.jpg/g, file =>
  'data:image/jpeg;base64,' + fs.readFileSync(__dirname+'/public/'+file).toString('base64'));
