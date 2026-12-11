// WetterCheck – Entwicklungsserver, rendert die EJS-Seiten live
const express = require('express');
const seiten = require('./seiten');
const app = express();

app.set('view engine', 'ejs');
app.set('views', __dirname + '/views');

app.get(['/', '/:seite.html'], (req, res, next) => {
  const seite = req.params.seite || 'index';
  if (!seiten[seite]) return next();
  res.render(seite, { titel: seiten[seite], start: seite == 'index' });
});

app.use(express.static(__dirname + '/public'));

const port = process.env.PORT || 3000;
app.listen(port, () => console.log('WetterCheck läuft auf http://localhost:' + port));
