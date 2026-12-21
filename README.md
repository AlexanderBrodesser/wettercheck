# WetterCheck

Schulprojekt MTSP, 3ITM 2026/27, Alexander Brodesser und Lukas Gruber

Website: https://alexanderbrodesser.github.io/wettercheck/

## Inhalt

Die Website zeigt, das aktuelle Wetter, eine Wettervorhersage (1 bis 7 Tage mit Slider), eine Gewitterwarnung für Österreich und Nachbarländer (Mit Warnungsbutton rechts oben), einbau von Sonnenaufgang und Sonnenuntergang, Ortszeit des eingegebenen Staates,eine Vorhersage für Temperatur, Niederschlag und Sonnenschein, man kann auch verschiedene Orte zu seinen favouriten hizufügen und welche Kleidung passt (grün) oder nicht passt (grau).

## Starten

```
npm install
npm run dev
```

Dann http://localhost:3000 öffnen. `npm run dev` startet den Server bei Änderungen an `views/` oder `server.js` neu.

## Veröffentlichen (GitHub Pages)

`npm run build` rendert alle EJS-Seiten zu fertigem HTML in `dist/`.
Bei jedem Push auf `main` macht das die GitHub Action (`.github/workflows/pages.yml`) automatisch und veröffentlicht `dist/` auf GitHub Pages.
Einmalig nötig: im Repo unter Settings → Pages bei „Source“ **GitHub Actions** auswählen.

## Dateien

- `server.js`: Express-Server für die Entwicklung, rendert die EJS-Seiten live
- `build.js`: baut die statischen HTML-Seiten für GitHub Pages
- `seiten.js`: Liste aller Seiten mit Titel
- `views/index.ejs`: Startseite mit Wetter, Vorhersage und Kleidung
- `views/projekt.ejs`: Informationen zum Projekt
- `views/kontakt.ejs`: Kontaktformular
- `views/impressum.ejs`, `views/datenschutz.ejs`
- `views/partials/`: gemeinsamer Kopf und Fuß
- `public/css/style.css`
- `public/js/app.js`: Wetter laden und anzeigen, Suchvorschläge mit Favoriten (☆)
- `public/js/kontakt.js`: Kontaktformular
- `public/js/dunkel.js`: Dark Mode
- `public/bilder/`: Bilder der Kleidungsstücke (selbst gezeichnet)
- `public/videos/`: Hintergrundvideos von Pexels, gekürzt und verkleinert

## Team

- Alexander Brodesser (GitHub: AlexanderBrodesser)
- Lukas Gruber (GitHub: Grubsii)
