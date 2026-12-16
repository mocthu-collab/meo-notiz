# Meo.Notiz

PDFs im Browser lesen, Textstellen markieren und Notizen am linken oder rechten Rand anlegen. Oberfläche auf Deutsch und Englisch.

**Online öffnen:** https://mocthu-collab.github.io/meo-notiz/

## Funktionen

- PDF per Drag-and-drop oder „PDF öffnen“ laden
- Eigene Kategorien für den linken und rechten Rand, mit Namen und Farbe; feste Kategorie „Fragen“
- Text markieren: der markierte Text landet automatisch in der Notiz im Rand der aktiven Kategorie
- Zwei Notizen aufeinanderziehen, um sie zusammenzuführen
- Textfeld, Rahmen, Pfeil (Anfang und Ende einzeln wählbar) und Nummerierung
- Pastell-Farben und Deckkraft für jedes Werkzeug
- Notizgröße am Eckgriff ändern, die Schrift wächst mit; Strg+A für alle Notizen
- Druck auf A4 mit Hinweis zur kleinsten Schriftgröße
- Notizen als `.meonote.json` speichern und wieder öffnen

## Datenschutz

Die PDF verlässt den Computer nicht. Gespeichert werden nur die Notizen, im Browser (localStorage), zugeordnet über einen SHA-256-Prüfwert der Datei. Keine Cookies, kein Tracking, keine externen Server. Details: [datenschutz.html](datenschutz.html).

## Entstehung

Idee, Konzept, Gestaltung und Tests: Hanh Truong. Programmiert mit Unterstützung von KI (Claude, Anthropic).

## Lizenzen

PDF-Darstellung mit [PDF.js](https://mozilla.github.io/pdf.js/) (Apache-2.0, siehe `vendor/LICENSE`).
