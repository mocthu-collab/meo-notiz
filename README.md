# Meo.Notiz

PDFs im Browser lesen, Textstellen markieren und Notizen am linken oder rechten Rand anlegen.

**Online öffnen:** https://mocthu179-collab.github.io/meo-notiz/

## Funktionen

- PDF per Drag-and-drop oder „PDF öffnen“ laden
- Eigene Tabs für den linken und rechten Rand, mit Namen und Farbe
- Text markieren: die Notiz erscheint im Rand des aktiven Tabs, mit Pfeil zur Textstelle
- Notizgröße am Eckgriff ändern, die Schrift wächst mit; Strg+A für alle Notizen
- Nummern 1-2-3 auf die Seite setzen, Zählung läuft über alle Seiten
- Druck auf A4 quer mit Hinweis zur kleinsten Schriftgröße
- Notizen als `.meonote.json` sichern und wieder laden

## Datenschutz

Die PDF verlässt den Computer nicht. Gespeichert werden nur die Notizen, im Browser (localStorage), zugeordnet über einen SHA-256-Prüfwert der Datei. Keine Cookies, kein Tracking, keine externen Server. Details: [datenschutz.html](datenschutz.html).

## Entstehung

Idee, Konzept, Gestaltung und Tests: Hanh Truong. Programmiert mit Unterstützung von KI (Claude, Anthropic).

## Lizenzen

PDF-Darstellung mit [PDF.js](https://mozilla.github.io/pdf.js/) (Apache-2.0, siehe `vendor/LICENSE`).
