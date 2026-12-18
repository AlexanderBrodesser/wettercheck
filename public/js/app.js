// WetterCheck – Wetterdaten von open-meteo.com, Videos von pexels.com
const $ = id => document.getElementById(id);
const rund = Math.round;
let wetter;     // Antwort von Open-Meteo für den aktuellen Ort
let tag = 0;    // gewählter Tag (0 = heute)
let land = 'AT';

// ---------- Einstellungen ----------

// Hintergrundvideo je nach Wetter
const videos = {
  sonne: 'https://videos.pexels.com/video-files/4999931/4999931-hd_1280_720_30fps.mp4',
  wolken: 'https://videos.pexels.com/video-files/17499303/17499303-hd_1280_720_30fps.mp4',
  regen: 'https://videos.pexels.com/video-files/15419572/15419572-hd_1280_720_30fps.mp4',
  wind: 'https://videos.pexels.com/video-files/2530656/2530656-hd_1280_720_30fps.mp4',
  schnee: 'https://videos.pexels.com/video-files/33701652/14314590_1280_720_30fps.mp4'
};

// offizielle Warnseiten für Österreich und die Nachbarländer
const meteoalarm = 'https://meteoalarm.org/en/live/region/';
const warnseiten = {
  AT: 'https://warnungen.zamg.at/wsapp/',
  DE: 'https://www.wettergefahren.de/warnungen/warnsituation.html',
  CH: meteoalarm + 'CH', LI: meteoalarm + 'CH', IT: meteoalarm + 'IT',
  SI: meteoalarm + 'SI', HU: meteoalarm + 'HU', SK: meteoalarm + 'SK', CZ: meteoalarm + 'CZ'
};

// Easter Eggs: Orte mit lat/lon werden direkt geladen (auch erfundene),
// Orte ohne lat/lon sind echte Orte und bekommen nur Banner und Animation dazu
const besondereOrte = {
  hogwarts: { name: 'Hogwarts', lat: 56.87, lon: -5.43, beschreibung: 'Neblig, leichte Eulen', // Glenfinnan, Schottland
    hinweis: 'Willkommen in Hogwarts!', zeichen: ['🦉', '✨', '🧹'], art: 'fliegen' },
  nordpol: { name: 'Nordpol', lat: 90, lon: 0, hinweis: 'Der Weihnachtsmann hat heute viel zu tun', zeichen: ['❄️', '🎅', '🎁'] },
  donaupark: { name: 'Donaupark', lat: 48.3126, lon: 14.3047, hinweis: 'FC Blau-Weiß Linz', zeichen: ['💙', '🤍', '⚽️'] }, // Stadion in Linz
  haslach: { hinweis: 'Perfektes Wetter für MTSP', zeichen: ['💻', '🎓', '🎉'] },
  schladming: { hinweis: 'Kili hat viel Spass 😳✌️', zeichen: ['🍆', '💦', '🍑', '❄️'] }
};
// "Haslach an der Mühl" zählt auch als "haslach"
const besondererOrt = name => besondereOrte[name.toLowerCase().split(' ')[0]] || {};

// ---------- Hilfsfunktionen ----------

// Meldungen erscheinen unter der Suche, das Wetter vom letzten Ort bleibt stehen.
// Nur wenn noch gar kein Wetter da ist, steht die Meldung auch in der Wetter-Box.
function meldung(text) {
  $('meldung').textContent = text;
  if (!wetter) $('beschreibung').textContent = text;
}

// localStorage kann gesperrt sein, dann einfach ohne Speichern weiter
function lesen(key, standard) {
  try { return JSON.parse(localStorage.getItem(key)) ?? standard; } catch (e) { return standard; }
}
function speichern(key, wert) {
  try { localStorage.setItem(key, JSON.stringify(wert)); } catch (e) {}
}

// "2026-12-20T07:49" -> "07:49"
const uhrzeit = zeit => zeit.split('T')[1];

function tagName(i) {
  if (i == 0) return 'heute';
  if (i == 1) return 'morgen';
  // Mittag dazu, sonst wird das Datum als UTC gelesen und in Amerika kommt der Vortag heraus
  return new Date(wetter.daily.time[i] + 'T12:00').toLocaleDateString('de-AT', { weekday: 'long' });
}

function wetterText(code) {
  if (code == 0) return 'Sonnig';
  if (code <= 2) return 'Leicht bewölkt';
  if (code == 3) return 'Bewölkt';
  if (code == 45 || code == 48) return 'Nebel';
  if ((code >= 71 && code <= 77) || code == 85 || code == 86) return 'Schnee';
  if (code >= 95) return 'Gewitter';
  return 'Regen';
}

// ---------- Suchen und Laden ----------

async function orteSuchen(name, anzahl) {
  const antwort = await fetch('https://geocoding-api.open-meteo.com/v1/search?language=de&count=' + anzahl + '&name=' + encodeURIComponent(name));
  return (await antwort.json()).results || [];
}

async function suchen() {
  const eingabe = $('ort').value.trim();
  $('vorschlaege').innerHTML = '';
  meldung('');
  if (!eingabe) return;

  const besonders = besondererOrt(eingabe);
  if (besonders.lat != null) return wetterLaden(besonders.name, besonders.lat, besonders.lon);

  try {
    const [ort] = await orteSuchen(eingabe, 1);
    if (ort) ortLaden(ort); else meldung('Ort nicht gefunden');
  } catch (e) {
    meldung('Keine Verbindung. Bitte später nochmal versuchen.');
  }
}

const ortLaden = o => wetterLaden(o.name, o.latitude, o.longitude, o.country_code);

function standortLaden() {
  if (!navigator.geolocation) return meldung('Dein Browser kann den Standort nicht abfragen.');
  navigator.geolocation.getCurrentPosition(
    p => wetterLaden('Mein Standort', p.coords.latitude, p.coords.longitude),
    () => meldung('Standort nicht erlaubt. Bitte einen Ort eingeben.')
  );
}

// holt das Wetter für einen Ort und zeigt alles neu an
async function wetterLaden(name, lat, lon, landCode) {
  meldung('Wetter wird geladen...');

  try {
    const antwort = await fetch('https://api.open-meteo.com/v1/forecast?latitude=' + lat + '&longitude=' + lon
      + '&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m'
      + '&daily=weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_max,precipitation_probability_max,wind_speed_10m_max,sunrise,sunset'
      + '&hourly=weather_code,temperature_2m,precipitation_probability&timezone=auto');
    if (!antwort.ok) throw new Error(); // z. B. Open-Meteo kurz nicht erreichbar
    wetter = await antwort.json();
  } catch (e) {
    return meldung('Keine Verbindung. Bitte später nochmal versuchen.');
  }

  // erst jetzt den neuen Ort übernehmen, damit bei einem Fehler der alte stehen bleibt
  meldung('');
  $('ortsname').textContent = name;
  speichern('ort', { name, lat, lon, land: landCode });
  land = landCode || 'AT'; // ohne Land (z. B. eigener Standort) wird Österreich genommen
  zeigeWetter();
  zeigeOrtszeit();
  zeigeWarnung();
  tagAuswaehlen(0);
}

// ---------- Suchvorschläge und Favoriten ----------

let favoriten = lesen('favoriten', []);
const ortId = o => o.latitude + ',' + o.longitude;
const istFavorit = o => favoriten.some(f => ortId(f) == ortId(o));

function favoritUmschalten(o) {
  favoriten = istFavorit(o) ? favoriten.filter(f => ortId(f) != ortId(o))
    : [...favoriten, { name: o.name, country: o.country, latitude: o.latitude, longitude: o.longitude, country_code: o.country_code }];
  speichern('favoriten', favoriten);
}

// leeres Feld zeigt die Favoriten, ab 2 Buchstaben die Suchvorschläge
async function vorschlaegeLaden() {
  const eingabe = $('ort').value.trim();
  let orte = eingabe ? [] : favoriten;

  if (eingabe.length >= 2) {
    try { orte = await orteSuchen(eingabe, 5); } catch (e) { return; }
    if ($('ort').value.trim() != eingabe) return; // inzwischen weitergetippt, alte Antwort verwerfen
  }
  vorschlaegeZeigen(orte);
}

function vorschlaegeZeigen(orte) {
  const liste = $('vorschlaege');
  liste.innerHTML = '';

  for (const o of orte) {
    const eintrag = document.createElement('li');
    eintrag.textContent = o.country ? o.name + ', ' + o.country : o.name;
    eintrag.onclick = () => { $('ort').value = ''; liste.innerHTML = ''; ortLaden(o); };

    const stern = document.createElement('button');
    stern.type = 'button';
    stern.className = 'stern';
    stern.textContent = istFavorit(o) ? '★' : '☆';
    stern.title = istFavorit(o) ? 'Aus Favoriten entfernen' : 'Zu Favoriten hinzufügen';
    stern.onclick = e => {
      e.stopPropagation(); // Liste offen lassen, Ort nicht laden
      favoritUmschalten(o);
      vorschlaegeZeigen($('ort').value.trim() ? orte : favoriten);
    };

    eintrag.appendChild(stern);
    liste.appendChild(eintrag);
  }
}

// Klick irgendwo schließt die Vorschläge
document.onclick = () => $('vorschlaege').innerHTML = '';

// ---------- Aktuelles Wetter ----------

function zeigeWetter() {
  const j = wetter.current, d = wetter.daily;
  $('temperatur').textContent = rund(j.temperature_2m) + '°';
  $('beschreibung').textContent = wetterText(j.weather_code);
  $('hoch-tief').innerHTML = 'H: ' + rund(d.temperature_2m_max[0]) + '° &nbsp; T: ' + rund(d.temperature_2m_min[0]) + '°';
  $('details').textContent = 'Gefühlt ' + rund(j.apparent_temperature) + '°, Wind ' + rund(j.wind_speed_10m)
    + ' km/h, Regen ' + d.precipitation_probability_max[0] + ' %';

  const besonders = besondererOrt($('ortsname').textContent);
  if (besonders.beschreibung) $('beschreibung').textContent = besonders.beschreibung;
  if (besonders.hinweis) easterEgg(besonders);
}

// Uhrzeit am gesuchten Ort (Open-Meteo liefert die Zeitzone mit), jede Minute neu
function zeigeOrtszeit() {
  if (!wetter) return;
  $('ortszeit').textContent = new Date().toLocaleTimeString('de-AT', { timeZone: wetter.timezone, hour: '2-digit', minute: '2-digit' }) + ' Uhr';
}
setInterval(zeigeOrtszeit, 60000);

// Warnsymbol für die nächsten 24 Stunden:
// rot = starkes Gewitter, orange = Gewitter, Regen, Schnee oder starker Wind
function zeigeWarnung() {
  const j = wetter.current;
  const stunde = Number(uhrzeit(j.time).substring(0, 2));
  const codes = [j.weather_code, ...wetter.hourly.weather_code.slice(stunde, stunde + 24)];

  let stufe = 'neutral', text = 'Keine besondere Wetterwarnung.';
  if (codes.includes(99)) {
    stufe = 'rot'; text = 'Starkes Gewitter möglich! Bei Gewitter in einem Gebäude Schutz suchen.';
  } else if (codes.some(c => c == 95 || c == 96)) {
    stufe = 'orange'; text = 'Gewitter möglich. Das Wetter im Blick behalten.';
  } else if (codes.some(c => c >= 51) || j.wind_speed_10m >= 40 || wetter.daily.precipitation_probability_max[0] >= 60) {
    stufe = 'orange'; text = 'Regen, Schnee oder starker Wind möglich.';
  }

  const symbol = $('warnung');
  symbol.className = 'warnung ' + stufe;
  symbol.title = text + ' Klicken für die Warnungen des Wetterdienstes.';
  symbol.href = warnseiten[land] || warnseiten.AT;
}

function zeigeVideo(code, wind) {
  const text = wetterText(code);
  let name = 'wolken';
  if (text == 'Sonnig' || text == 'Leicht bewölkt') name = 'sonne';
  if (wind >= 30) name = 'wind';
  if (text == 'Regen' || text == 'Gewitter') name = 'regen';
  if (text == 'Schnee') name = 'schnee';

  const video = $('hintergrund');
  if (video.src != videos[name]) video.src = videos[name];
}

// Video erst zeigen, wenn es wirklich läuft
$('hintergrund').onplaying = function () { this.style.opacity = 1; };

// ---------- Vorhersage ----------

// ein Tag wurde gewählt (Tabelle, Graph oder Slider): alles für diesen Tag neu zeichnen
function tagAuswaehlen(i) {
  if (!wetter) return;
  tag = i;
  const d = wetter.daily;

  zeigeVorhersage();
  zeigeVerlauf();
  zeigeStunden();
  zeigeKleidung();
  $('sonnenzeiten').textContent = 'Sonnenaufgang ' + uhrzeit(d.sunrise[i]) + ' Uhr, Sonnenuntergang ' + uhrzeit(d.sunset[i]) + ' Uhr';

  if (i == 0) zeigeVideo(wetter.current.weather_code, wetter.current.wind_speed_10m);
  else zeigeVideo(d.weather_code[i], d.wind_speed_10m_max[i]);
}

const anzahlTage = () => Number($('tage').value);
const klasse = i => i == tag ? 'gewaehlt' : '';

// Tabelle mit 1 bis 7 Tagen
function zeigeVorhersage() {
  const d = wetter.daily;
  $('anzahl').textContent = anzahlTage();

  let html = '<tr><th>Tag</th><th>Wetter</th><th>Min</th><th>Max</th><th>Regen</th></tr>';
  for (let i = 0; i < anzahlTage(); i++) {
    html += '<tr class="' + klasse(i) + '" onclick="tagAuswaehlen(' + i + ')">'
      + '<td>' + tagName(i) + '</td><td>' + wetterText(d.weather_code[i]) + '</td>'
      + '<td>' + rund(d.temperature_2m_min[i]) + ' °C</td><td>' + rund(d.temperature_2m_max[i]) + ' °C</td>'
      + '<td>' + d.precipitation_probability_max[i] + ' %</td></tr>';
  }
  $('vorhersage').innerHTML = html;
}

// Tagesgraph: Höchsttemperatur der Tage als Linie, Höhe passt sich dem Unterschied an
function zeigeVerlauf() {
  const tage = anzahlTage();
  const temps = wetter.daily.temperature_2m_max.slice(0, tage).map(rund);
  const hoechste = Math.max(...temps), tiefste = Math.min(...temps);
  const hoehe = Math.min(Math.max((hoechste - tiefste) * 6, 20), 120); // 6 px pro Grad, 20–120 px

  let punkte = '', namen = '', werte = '', punktX = 0, punktY = 0;

  temps.forEach((t, i) => {
    const x = (i + 0.5) * 100 / tage;
    const y = hoechste == tiefste ? 10 + hoehe / 2 : 10 + (hoechste - t) / (hoechste - tiefste) * hoehe;
    punkte += x + ',' + y + ' ';
    if (i == tag) { punktX = x; punktY = y; }

    // bei vielen Tagen nur die Abkürzung (Mi, Do, ...), sonst wird es am Handy zu eng
    const name = tage > 4 && i > 1 ? tagName(i).substring(0, 2) : tagName(i);
    const span = inhalt => '<span class="' + klasse(i) + '" onclick="tagAuswaehlen(' + i + ')">' + inhalt + '</span>';
    namen += span(name);
    werte += span(t + '°');
  });

  $('verlauf').innerHTML = '<p class="verlauf-hoechst">Höchstwert: ' + hoechste + ' °C (' + tagName(temps.indexOf(hoechste)) + ')</p>'
    + '<div class="verlauf-zeile">' + namen + '</div>'
    + '<div class="verlauf-kurve"><svg viewBox="0 0 100 ' + (hoehe + 20) + '" height="' + (hoehe + 20) + '" preserveAspectRatio="none">'
    + '<polyline points="' + punkte + '" /></svg>'
    + '<span class="verlauf-punkt" style="left: ' + punktX + '%; top: ' + punktY + 'px;"></span></div>'
    + '<div class="verlauf-zeile verlauf-werte">' + werte + '</div>';
}

// ---------- Stundenverlauf (Idee von Lukas) ----------
// Temperatur als Linie, Regenwahrscheinlichkeit als Balken, sonnige Stunden als gelbe Zone

let stunden = [];

// sammelt die Stunden des gewählten Tags und stellt den Slider ein
function zeigeStunden() {
  const h = wetter.hourly, d = wetter.daily;
  const aufgang = uhrzeit(d.sunrise[tag]).substring(0, 2);
  const untergang = uhrzeit(d.sunset[tag]).substring(0, 2);

  stunden = [];
  h.time.forEach((zeit, i) => {
    if (!zeit.startsWith(d.time[tag])) return;
    const stunde = uhrzeit(zeit);
    const hell = stunde.substring(0, 2) >= aufgang && stunde.substring(0, 2) <= untergang;
    // sonnig = klarer Himmel, solange die Sonne auf ist
    stunden.push({ zeit: stunde, temp: h.temperature_2m[i], regen: h.precipitation_probability[i] ?? 0, sonne: hell && h.weather_code[i] <= 1 });
  });

  $('stunden-titel').textContent = 'Stunden ' + tagName(tag);
  // heute startet der Slider bei der aktuellen Stunde, sonst zu Mittag
  const start = tag == 0 ? Number(uhrzeit(wetter.current.time).substring(0, 2)) : 12;
  $('stunde').max = stunden.length - 1;
  $('stunde').value = Math.min(start, stunden.length - 1);
  stundeAuswaehlen();
}

// zeichnet das Diagramm, das SVG ist 10 Einheiten pro Stunde breit und 100 hoch
function stundeAuswaehlen() {
  if (!stunden.length) return; // Wetter noch nicht geladen
  const gewaehlt = Number($('stunde').value);
  const temps = stunden.map(s => s.temp);
  const hoechste = Math.max(...temps), tiefste = Math.min(...temps), spanne = Math.max(hoechste - tiefste, 1);
  const y = t => 15 + (hoechste - t) / spanne * 55; // Temperatur zwischen 15 und 70 px

  let linie = '', balken = '', sonne = '', punkte = '', zeiten = '';
  stunden.forEach((s, i) => {
    const links = (i + 0.5) * 100 / stunden.length + '%';
    linie += (i * 10 + 5) + ',' + y(s.temp) + ' ';
    balken += '<rect class="regen" x="' + (i * 10 + 1) + '" y="' + (100 - s.regen * 0.6) + '" width="8" height="' + s.regen * 0.6 + '" />';
    if (s.sonne) sonne += '<rect class="sonne" x="' + i * 10 + '" y="0" width="10" height="100" />';
    // jede Stunde ein Punkt auf der Linie und ein Strich unten, Uhrzeit alle 3 Stunden
    punkte += '<span class="stunden-punkt" style="left: ' + links + '; top: ' + y(s.temp) + 'px;"></span>';
    zeiten += '<span style="left: ' + links + '">' + (i % 3 == 0 ? s.zeit.substring(0, 2) : '') + '</span>';
  });

  const s = stunden[gewaehlt], x = (gewaehlt + 0.5) * 100 / stunden.length;
  $('stunden-diagramm').innerHTML = '<svg viewBox="0 0 ' + stunden.length * 10 + ' 100" height="100" preserveAspectRatio="none">'
    + sonne + balken + '<polyline points="' + linie + '" />'
    + '<line x1="' + (gewaehlt * 10 + 5) + '" y1="0" x2="' + (gewaehlt * 10 + 5) + '" y2="100" /></svg>'
    + punkte + '<span class="verlauf-punkt" style="left: ' + x + '%; top: ' + y(s.temp) + 'px;"></span>'
    + '<span class="stunden-skala" style="top: 15px;">' + rund(hoechste) + '°</span>'
    + '<span class="stunden-skala" style="top: 70px;">' + rund(tiefste) + '°</span>'
    + '<div class="stunden-zeiten">' + zeiten + '</div>';

  $('stunde-text').textContent = s.zeit + ' Uhr: ' + rund(s.temp) + ' °C, Regen ' + s.regen + ' %' + (s.sonne ? ', sonnig' : '');
}

// ---------- Kleidung ----------

// jedes Kleidungsstück: Name, Bild, passt es heute?
function zeigeKleidung() {
  const d = wetter.daily;
  const temp = d.apparent_temperature_max[tag], regen = d.precipitation_probability_max[tag];

  const teile = [
    ['T-Shirt', 'tshirt', temp >= 20],
    ['Hoodie', 'hoodie', temp >= 10 && temp < 20],
    ['Jacke', 'jacke', temp < 10],
    ['Haube', 'haube', temp < 5],
    ['Lange Hose', 'hose', temp < 22],
    ['Kurze Hose', 'kurzehose', temp >= 22],
    ['Regenschirm', 'regenschirm', regen >= 40],
    ['Sonnenbrille', 'sonnenbrille', d.weather_code[tag] <= 1]
  ];

  $('kleidung-titel').textContent = 'Kleidung für ' + tagName(tag);
  $('kleidung').innerHTML = teile.map(([name, bild, passt]) =>
    '<li class="' + (passt ? 'passt' : 'passt-nicht') + '"><img src="bilder/' + bild + '.svg" alt="' + name + '"><b>' + name + '</b><br>'
    + (passt ? 'passt' : 'passt nicht') + '</li>').join('');
  $('empfehlung').textContent = 'Gefühlt bis ' + rund(temp) + ' °C. Am besten: ' + teile.filter(t => t[2]).map(t => t[0]).join(', ');
}

// ---------- Easter Eggs ----------

// Banner oben, 30 fallende (oder fliegende) Zeichen und die Wetter-Box wackelt
function easterEgg(egg) {
  $('details').innerHTML += '<br><span class="easteregg-text">' + egg.hinweis + '</span>';
  document.querySelectorAll('.easteregg-banner, .easteregg-zeichen').forEach(e => e.remove()); // altes wegräumen

  const banner = document.createElement('div');
  banner.className = 'easteregg-banner';
  banner.textContent = egg.hinweis;
  document.body.appendChild(banner);
  setTimeout(() => banner.classList.add('weg'), 4000);
  setTimeout(() => banner.remove(), 4600);

  for (let i = 0; i < 30; i++) {
    const z = document.createElement('span');
    z.className = 'easteregg-zeichen ' + (egg.art || 'fallen');
    z.textContent = egg.zeichen[i % egg.zeichen.length];
    z.style.setProperty('--pos', Math.random() * 100 + '%');
    z.style.animationDelay = Math.random() * 3 + 's';
    z.style.animationDuration = 3 + Math.random() * 3 + 's';
    z.style.fontSize = 22 + Math.random() * 26 + 'px';
    document.body.appendChild(z);
    setTimeout(() => z.remove(), 7000);
  }

  const box = document.querySelector('.aktuell');
  box.classList.remove('wackeln');
  void box.offsetWidth; // damit die Animation bei jeder Suche neu startet
  box.classList.add('wackeln');
}

// ---------- Start ----------

// zuletzt gesuchten Ort laden, sonst Linz
const ort = lesen('ort', null);
if (ort) wetterLaden(ort.name, ort.lat, ort.lon, ort.land);
else wetterLaden('Linz', 48.31, 14.29, 'AT');
