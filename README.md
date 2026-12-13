# Sparblick

Deutschsprachige Finanz-App als statische Web-App: HTML, CSS, JavaScript und SVG.
Keine Anmeldung, keine Bankanbindung, keine Kursabfrage, keine Übertragung von Daten
nach außen. Alles bleibt im Browser des Geräts. Mit Hell- und Dunkelmodus.

---

## 1 · Starten

**Ohne Werkzeuge:** `index.html` doppelklicken. Die App läuft direkt aus dem Dateisystem.

**Mit lokalem Server** (empfohlen, weil Browser dort großzügiger mit `localStorage` umgehen):

```bash
cd Sparblick
python3 -m http.server 8080
# dann im Browser: http://localhost:8080
```

**Veröffentlichen:** Den gesamten Ordner auf einen beliebigen Webspace legen
(GitHub Pages, Netlify, eigener Server). Es gibt keinen Bauschritt und keine Abhängigkeiten.

### Erster Start

Die App startet leer. Auf der Übersicht stehen zwei Knöpfe bereit:

* **Beispieldaten laden** – klar markierte, fiktive Daten (4.000 € Vermögen, 2.540 € Einnahmen,
  1.060 € Ausgaben, 800 € Sparraten, **680 € frei**). Jederzeit über „Rückgängig“ zurücknehmbar.
* **Sicherung laden** – eine vorhandene JSON-Sicherung einlesen.

Dieselben Beispieldaten liegen als Datei `beispiel.json` bei und lassen sich direkt importieren.

---

## 2 · Sichern

| Was | Wie |
|---|---|
| Automatisch | Nach jeder gültigen Änderung wird der Zustand unter dem Schlüssel `sparblick1` im `localStorage` gespeichert. Erfolg und Fehler werden oben sichtbar gemeldet. |
| Von Hand | Knopf **Sichern** oben rechts, oder **Planer → Datensicherung → Sicherung herunterladen**. |
| Dateiname | `Sparblick-JJJJ-MM-TT.json` – Klartext-JSON, lesbar und bearbeitbar. |
| Rückgängig | Bis zu **zwölf** Änderungen je Sitzung, einzeln und jeweils mit Rückfrage. |
| Erinnerung | Nach 30 Tagen ohne Sicherung erscheint beim Start ein Hinweis; der Planer zeigt das Datum der letzten Sicherung. |

> Die Sicherung enthält alle persönlichen Finanzdaten im Klartext. Sie gehört auf das
> eigene Gerät – **nicht** in einen Chat, ein Projekt oder ein öffentliches Repository.

`localStorage` ist an **Browser, Gerät und Webadresse** gebunden. Ein privates Fenster,
ein anderer Browser, eine neue Domain oder gelöschte Browserdaten bedeuten: leerer Start.
Deshalb regelmäßig von Hand sichern.

---

## 3 · Daten übernehmen

### Von einer Webadresse auf eine andere

1. **Alt:** oben auf **Sichern** tippen → `Sparblick-JJJJ-MM-TT.json` landet im Download-Ordner.
2. **Neu:** App öffnen → **Planer → Datensicherung → Sicherung laden** → Datei wählen.
3. Die Datei wird vollständig geprüft (Format, Werte, Datumsfelder, Grenzen). Es erscheint eine
   Übersicht; **erst nach Bestätigung** werden die alten Daten ersetzt.
4. Bei Fehlern wird die Datei abgelehnt, jeder Fehler wird benannt und die **bisherigen Daten
   bleiben unverändert**.

Der Import ist über „Rückgängig“ zurücknehmbar.

### Kontoumsätze als CSV

**Alltag → Ausgaben & Buchungen → CSV-Datei wählen.** Die Datei wird lokal gelesen, nichts wird
übertragen. Bis 5 MB.

* **Spalten:** Datum, Beschreibung und Betrag werden anhand üblicher deutscher und englischer
  Spaltennamen erkannt (Buchungstag, Valuta, Verwendungszweck, Betrag, Date, Description, Amount …).
* **Trennzeichen:** Komma, Semikolon oder Tabulator, automatisch erkannt.
* **Zahlen:** deutsche Dezimalzahlen (`-45,80`, `1.234,56`) und englische (`1234.56`).
* **Datum:** ISO (`2026-12-01`) oder deutsch (`01.12.2026`).
* **Kategorie:** wird aus dem Text vorgeschlagen (Alltag, Vertrag, Sonstiges, Umbuchung).
* **Abgleich:** nach Datum, Text und Betrag **unter Beachtung der Anzahl** – wer zweimal am selben
  Tag denselben Betrag zahlt, verliert keine Zeile; ein zweiter Import derselben Datei fügt nichts hinzu.
* Vor dem Übernehmen werden Anzahl und die ersten fünf neuen Zeilen gezeigt. Fehlerhafte Zeilen
  werden mit Zeilennummer gemeldet und übersprungen.

### Format der Sicherung

```json
{ "format": "sparblick-2", "state": { … } }
```

Gelesen und geschrieben werden alle Felder verlustfrei, auch die aus älteren Sicherungen:
`phases[]` (month, name, delta, depot, reserve, move – leere Raten als `null`),
`closings[Monat]` (depot, reserve, move, spent, daily, budget), `autoShare` (`null` oder Prozentsatz),
`extra` (books, contracts, funds, days, paid, cash, pay, saveDue, capital, stockVal, otherVal, car)
sowie `studio` (pays, flat, events, growth, ot, redirect). Fehlende optionale Bereiche werden mit
leeren Standardwerten ergänzt. Beträge sind Euro, Monate `JJJJ-MM`, Tage `JJJJ-MM-TT`.

---

## 4 · Darstellung

Drei Einstellungen, umschaltbar über das Symbol links oben neben „Rückgängig“
oder über **Planer → Darstellung**:

| Einstellung | Verhalten |
|---|---|
| **Automatisch** (Start) | Folgt der Systemeinstellung und wechselt mit ihr mit. |
| **Hell** | Immer hell, unabhängig vom System. |
| **Dunkel** | Immer dunkel, unabhängig vom System. |

Die Wahl gilt **pro Gerät**, liegt im `localStorage` unter `sparblick1_meta` und steht
bewusst **nicht** in der Sicherung – ein Umzug der Daten zieht die Darstellung nicht mit.
Die Darstellung wird gesetzt, bevor die Seite zum ersten Mal gezeichnet wird; es blitzt
beim Laden nichts hell auf.

### Farben

Alle Farben liegen als CSS-Variablen in `css/app.css`. Es gibt genau drei Blöcke:
`:root` (hell), `:root[data-theme="dark"]` und ein `@media (prefers-color-scheme: dark)`
für „Automatisch“. Im JavaScript steht keine einzige feste Farbe mehr – auch das
Diagramm färbt sich über CSS-Klassen und wechselt daher ohne Neuzeichnen mit.

| Rolle | Hell | Dunkel |
|---|---|---|
| Akzent (Diagrammlinie, aktive Auswahl im Dunklen) | `#9CC4FF` Eisblau | `#9CC4FF` |
| Großer Betrag auf der Karte „Zusätzlich frei“ | `#BBD8FF` | `#C3DCFF` |
| Seitenhintergrund | `#F1F3FA` | `#0A142E` |
| Karten | `#FFFFFF` | `#132040` |
| Schrift | `#17243F` | `#E9EEFB` |
| Hervorhebung / aktive Navigation | `#293E77` auf Weiß | `#9CC4FF` auf Marineblau |
| Dunkle Diagrammkarte | `#16254A` | `#16254A` |
| Verlauf „Zusätzlich frei“ | `#203364` → `#343A80` | `#1C2C5C` → `#2E3578` |
| Positiv | `#1D7A46` | `#6FD98F` |
| Warnung | `#8F5E00` | `#F2C98A` |
| Negativ | `#B22440` | `#FF9DAE` |

Das Eisblau greift die Vorlagen auf: tiefes Marineblau mit silbrig-hellen Akzenten.
Mint- und Türkistöne kommen nicht mehr vor – auch das frühere Erfolgsgrün wurde
durch ein klares Grün ersetzt. Jede Farbpaarung ist auf WCAG-Kontrast geprüft
(Fließtext und Bedienelemente mindestens 4,5:1, große Zahlen und die Diagrammlinie
mindestens 3:1); der niedrigste gemessene Wert liegt bei 5,35:1.

---

## 5 · Aufbau

```
index.html          Rahmen: Kopf, Inhalt, feste Navigation, Dialog
css/app.css         Farbvariablen, Hell- und Dunkelmodus, Sicherheitsbereich des iPhone
js/core.js          Zustand, localStorage, Rückgängig, Export, Import mit Prüfung
js/calc.js          Rechenkern: Budget, Zeitabschnitte, Prognose, Termine, Analysen
js/ui.js            Bausteine: Karten, Zeilen, Felder, Diagramm, Kalender, Meldungen
js/view-overview.js Übersicht
js/view-budget.js   Budget
js/view-goals.js    Sparziele
js/view-planner.js  Planer
js/view-daily.js    Alltag, Werkzeuge 1–6
js/view-daily2.js   Alltag, Werkzeuge 7–13
js/app.js           Navigation, Eingaben, Darstellung, Start
beispiel.json       Fiktives Beispiel, direkt importierbar
```

### Die fünf Ansichten

1. **Übersicht** – Vermögensverlauf als zeitgetreues Liniendiagramm (Depot, Notgroschen,
   Auszugstopf, Gesamt; 3M / 1J / Alle), freier Betrag, Rücklagen-Fortschritt, drei Kontostände.
2. **Budget** – Einnahmen, Telekom-Eigenanteil, monatliche Ausgaben, freier Betrag, Plan gegen Ist.
3. **Sparziele** – Aufteilung der Depotrate, Rücklagenziele, zwei Vermögensziele, Zehnjahresprognose.
4. **Planer** – Monatsplan, Zeitabschnitte, Auszugstermin, Monatsabschluss, „Was wäre, wenn?“, Datensicherung.
5. **Alltag** – 13 Werkzeuge über ein Auswahlmenü: Tagesbudget, Ausgaben & Buchungen, Spesenkalender,
   Verträge & Abbuchungen, Jahresrücklagen, Depot & Aufteilung, Dienstwagen, Buchungsanalyse,
   Kontoverlauf, Wohnungscheck, Gehalt & Überstunden, Zielumleitung, Kaufkraft & Gehaltsplus.
   Die Monatswahl gilt für alle monatsbezogenen Werkzeuge.

---

## 6 · Rechenwege

```
Einnahmen        = Nettogehalt + Spesentage × Tagessatz
Telekom-Anteil   = Rechnung − Bruder − Schwester − Eltern
Grundkosten      = Summe der Ausgabenposten + Telekom-Anteil
Kosten im Monat  = Grundkosten + Summe aller Kostenänderungen der Abschnitte bis zu diesem Monat
Frei             = Einnahmen − Kosten − Depotrate − Notgroschenrate − Auszugsrate
Depot neu        = Depot alt × (1 + Jahresrendite/100)^(1/12) + Einzahlung am Monatsende
Gesamtvermögen   = Depot + Notgroschen + Auszugstopf   (Prognose: nur Depot + Notgroschen)
Tagesbudget      = (Girostand − offene Abbuchungen − offene Sparraten) / Tage bis Gehalt
```

**Zeitabschnitte:** Kostenänderungen kumulieren ab dem Startmonat. Neue Raten ersetzen alte,
leere Felder erben den Vorwert, `0` stoppt die Rate. Je Startmonat ein Abschnitt.

**Zielumleitung:** Sobald der Notgroschen voll wird, fließt der gewählte Prozentsatz seiner
ungenutzten Rate in das noch offene Auszugsziel, der Rest ins Depot – die reguläre Auszugsrate
wird zuerst berücksichtigt. Beispiel: Rate 200 €, nur 100 € bis zum Ziel nötig, 50 % Umleitung →
**550 € Depot, 100 € Notgroschen, 150 € Auszugstopf**.

Die Zehnjahresprognose ist eine **Modellrechnung vor Steuern und Gebühren**.

---

## 7 · Geprüft

* **73 Rechenprüfungen** (Rechenkern, Grenzwerte, Zahlen- und Datumsformate, JSON-Rundlauf,
  fehlerhafte Sicherungen).
* **151 Oberflächenprüfungen** im Browser (alle fünf Ansichten, alle 13 Werkzeuge, Anlegen,
  Ändern, Löschen mit Rückfrage, doppelter CSV-Import, Monatswechsel, Neuladen, Rückgängig,
  JSON-Rundlauf, abgelehnte Sicherungen, 320 px und Desktop).
* **57 Farb- und Darstellungsprüfungen** (Hell und Dunkel bei System hell und System dunkel,
  Umschalter über alle drei Stufen, Dauerhaftigkeit, kein Aufblitzen beim Laden, keine
  Mint-Rückstände, 17 Kontrastmessungen je Modus, Kopfzeile bei 320 px).
* **11 Zusatzprüfungen** (Minus-Warnung, Sicherungserinnerung, antippbare Diagrammpunkte,
  Tastaturbedienung, Tippen mit direktem Klick auf einen Knopf).

---

## 8 · Datenschutz

Es gibt keine Anmeldung, keine Konten, kein Tracking und keine ausgehenden Netzwerkanfragen.
Buchungen, Gehalt, Kontostände und Sicherungen verlassen das Gerät nicht.
