# Gewicht

Offline-Web-App fürs Gewicht: Gewicht und Körperfett eintragen, Apple-Health-Export importieren, Trend und BMI ansehen. Alle Daten bleiben auf dem Gerät. Mit Waschbär. 🦝

**Öffnen:** https://thepith.github.io/gewicht/

Kein Medizinprodukt. Die Auswertung ist eine Schätzung aus eigenen Daten und keine Diagnose.

## Funktionen

- Gewicht, Körperfett und Notiz eintragen, bearbeiten und löschen
- Rückfrage bei Werten, die nicht zu den letzten passen
- Trend mit Unsicherheit für Gewicht und Körperfett, Tempo in kg pro Woche
- BMI, Veränderung über 1 Woche bis 1 Jahr, Fettmasse und übrige Masse
- Optionales Zielgewicht mit geschätztem Datum
- Import aus Apple Health, Backup (JSON), Import und Export als CSV
- Der Waschbär reagiert nur darauf, ob eingetragen wird, nie auf das Gewicht

## Installation

1. Die Adresse oben im Browser öffnen.
2. Im Menü „Zum Home-Bildschirm“ oder „App installieren“ wählen.
3. Die App danach immer über das Icon öffnen. Browser und abgelegte App speichern oft getrennt.

**Aktualisieren:** App öffnen, ganz schließen und noch einmal öffnen. Die Daten bleiben erhalten.

## Import aus Apple Health

1. In der Health-App auf das Profilbild tippen und „Alle Gesundheitsdaten exportieren“ wählen.
2. Die ZIP-Datei in „Dateien“ sichern.
3. In der App unter „Mehr“ auswählen.

Die ZIP-Datei wird direkt auf dem Gerät gelesen (Safari ab iOS 16.4). Übernommen werden nur Gewicht, Körperfett und Größe. Beim erneuten Import wird Doppeltes übersprungen, und in der App gelöschte Einträge bleiben gelöscht. Einen automatischen Abgleich mit Health erlaubt Apple Web-Apps nicht.

## CSV

Eine Zeile je Messung: Datum (Uhrzeit optional), Gewicht, Körperfett (optional), Notiz (optional). Trennzeichen ist Semikolon oder Tab.

```
01.01.2026 07:30;80,5;21,2;nach dem Urlaub
```

## Wie gerechnet wird

Mehrere Messungen eines Tages werden gemittelt. Der Trend ist ein geglätteter Kalman-Filter mit Niveau und Tempo: Das Tempo ändert sich langsam, einzelne Tage schwanken darum. Wie stark, schätzt die App ab 10 Messtagen aus den Daten. Die Fläche zeigt etwa 95 % Unsicherheit.

- Tage, die mehr als 8 % vom Median der Nachbartage abweichen, zählen nicht zum Trend.
- Lücken über 90 Tage werden nicht überbrückt.
- Tempo, Veränderung und Zieldatum erscheinen ab 7 Messtagen über mindestens 14 Tage.
- Der BMI nutzt das Trendgewicht. Die Einteilung ist die der WHO für Erwachsene.
- Fettmasse = Trendgewicht × Trend des Körperfettanteils.

## Daten

Alles liegt nur im Speicher der App auf deinem Gerät. Wird die App gelöscht, sind die Daten weg. Deshalb unter „Mehr“ regelmäßig ein Backup sichern. Backups und Health-Exporte gehören nicht in dieses öffentliche Repository.

## Dateien

| Datei | Inhalt |
| --- | --- |
| `index.html` | die gesamte App |
| `sw.js` | Offline-Funktion |
| `icon.png` | Icon für den Home-Bildschirm |
| `tests/` | Tests: `node --test tests/*.test.mjs` |
