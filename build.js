// rendert alle EJS-Seiten zu statischem HTML in dist/ (für GitHub Pages)
const ejs = require('ejs');
const fs = require('fs');
const seiten = require('./seiten');

const dist = __dirname + '/dist';
fs.rmSync(dist, { recursive: true, force: true });
fs.cpSync(__dirname + '/public', dist, { recursive: true });

for (const [seite, titel] of Object.entries(seiten)) {
  ejs.renderFile(__dirname + '/views/' + seite + '.ejs', { titel, start: seite == 'index' }, (err, html) => {
    if (err) throw err;
    fs.writeFileSync(dist + '/' + seite + '.html', html);
    console.log('gebaut: ' + seite + '.html');
  });
}
