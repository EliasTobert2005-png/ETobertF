# Sparblick

Deutschsprachige Finanz-App als statische Web-App: HTML, CSS, JavaScript und SVG.
Keine Anmeldung, keine Bankanbindung, keine Kursabfrage, keine Übertragung von Daten
nach außen. Alles bleibt im Browser des Geräts. Mit Hell- und Dunkelmodus.
Dazu ein Gewichtstracker auf Wochenbasis und Pies: eigene Portfolios mit Zielgewichtung.
Die Sicherung lässt sich auf Wunsch mit einem Passwort verschlüsseln.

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

### Als App auf dem Gerät

Über `http://` oder `https://` wird Sparblick zur installierbaren App: eigenes Symbol,
Vollbild ohne Adressleiste, und nach dem ersten Laden auch ohne Netz. **Planer → Als App nutzen**
zeigt den Stand und den passenden Weg:

| Gerät | Weg |
|---|---|
| iPhone, iPad | Safari, Teilen-Symbol, **„Zum Home-Bildschirm“** |
| Android, Chrome, Edge | Knopf **Auf dem Gerät installieren** in der Karte, oder Menü → Installieren |
| Mac, Safari | **Ablage → Zum Dock hinzufügen** |

Als Datei (`file://`) geöffnet geht beides nicht; die Karte sagt das auch. Die Daten liegen
weiterhin nur im Speicher dieses Geräts – wird die App gelöscht, sind sie weg. Die Sicherung
von Hand bleibt also wichtig.

**Neue Fassung ausspielen:** In `sw.js` die Zeile `var VERSION = 'sparblick-1';` hochzählen.
Nur dann holt der Browser den Offlinedienst neu. Beim nächsten Besuch meldet die Karte
„neue Fassung bereit“; **Jetzt wechseln** lädt sie sofort, sonst kommt sie beim nächsten Start.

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
| Art | **Planer → Datensicherung**: *Klartext* oder *Mit Passwort*. Die Wahl liegt pro Gerät im `localStorage` und gilt auch für den Knopf oben rechts. |
| Dateiname | Klartext `Sparblick-JJJJ-MM-TT.json`, verschlüsselt `Sparblick-JJJJ-MM-TT-verschluesselt.json`. |
| Rückgängig | Bis zu **zwölf** Änderungen je Sitzung, einzeln und jeweils mit Rückfrage. |
| Erinnerung | Nach 30 Tagen ohne Sicherung erscheint beim Start ein Hinweis; der Planer zeigt das Datum der letzten Sicherung. |
| Fremder Rahmen | Läuft Sparblick eingebettet in eine andere Seite oder in einer Vorschau, lässt der Browser kein Herunterladen zu. Die App sagt das dann und meldet **keine** Sicherung. |

### Mit Passwort verschlüsseln

Die verschlüsselte Sicherung enthält nichts Lesbares mehr – keine Beträge, keine Namen, nicht
einmal die Namen der Felder. Sie lässt sich daher auch über einen Cloud-Ordner oder einen
Mail-Anhang transportieren.

* Beim Sichern wird das Passwort **zweimal** abgefragt, mindestens 8 Zeichen.
* Beim Laden erkennt Sparblick die Datei selbst und fragt nach dem Passwort. Danach kommt die
  gewohnte Übersicht mit Rückfrage.
* Falsches Passwort oder eine nachträglich veränderte Datei: klare Meldung, **die bisherigen
  Daten bleiben unverändert**.
* **Passwort vergessen heißt: diese Sicherung ist verloren.** Es gibt keine Hintertür und keine
  Wiederherstellung – das ist der Sinn der Sache.
* Verschlüsseln braucht `https://` oder `localhost`. Als Datei (`file://`) geöffnet bietet die
  Karte nur Klartext an und sagt auch, warum.

Verfahren: Das Passwort wird mit **PBKDF2-SHA256 über 310.000 Runden** und einem 16-Byte-Salz zu
einem Schlüssel gedehnt, verschlüsselt wird mit **AES-GCM-256** (12-Byte-Initialvektor, frisch je
Sicherung). Beides über die `crypto.subtle`-Schnittstelle des Browsers; eigene Krypto-Bibliotheken
kommen nicht vor. AES-GCM erkennt jede Veränderung an der Datei, auch an einem einzigen Byte.

> Die Klartext-Sicherung enthält alle persönlichen Finanzdaten offen lesbar. Sie gehört auf das
> eigene Gerät – **nicht** in einen Chat, ein Projekt oder ein öffentliches Repository.

`localStorage` ist an **Browser, Gerät und Webadresse** gebunden. Ein privates Fenster,
ein anderer Browser, eine neue Domain oder gelöschte Browserdaten bedeuten: leerer Start.
Deshalb regelmäßig von Hand sichern.

---

## 3 · Daten übernehmen

### Von einer Webadresse auf eine andere

1. **Alt:** oben auf **Sichern** tippen → `Sparblick-JJJJ-MM-TT.json` landet im Download-Ordner.
2. **Neu:** App öffnen → **Planer → Datensicherung → Sicherung laden** → Datei wählen.
   Bei einer verschlüsselten Datei kommt zuerst die Passwortfrage.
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

Verschlüsselt sieht dieselbe Sicherung so aus – der Inhalt steckt vollständig in `data`:

```json
{ "format": "sparblick-crypt-1",
  "hinweis": "Sparblick-Sicherung, mit Passwort verschlüsselt (AES-GCM).",
  "kdf":    { "name": "PBKDF2", "hash": "SHA-256", "iter": 310000, "salt": "…" },
  "cipher": { "name": "AES-GCM", "iv": "…" },
  "erstellt": "JJJJ-MM-TT",
  "data": "…" }
```

Gelesen und geschrieben werden alle Felder verlustfrei, auch die aus älteren Sicherungen:
`phases[]` (month, name, delta, depot, reserve, move – leere Raten als `null`),
`closings[Monat]` (depot, reserve, move, spent, daily, budget), `autoShare` (`null` oder Prozentsatz),
`extra` (books, contracts, funds, days, paid, cash, pay, saveDue, capital, stockVal, otherVal, car)
sowie `studio` (pays, flat, events, growth, ot, redirect). Dazu kommen die beiden neuen Bereiche:

```json
"weight": { "unit": "kg", "goal": 0,
            "weeks": [ { "days": [null,null,null,null,null,null,null], "avg": 157.2, "note": "" } ] },
"pies":   [ { "id": "…", "name": "Road to 1M", "cash": 0, "share": 60,
              "holdings": [ { "id": "…", "name": "SPDR MSCI World",
                              "target": 75, "value": 3447.99, "cost": 3400 } ] } ]
```

Fehlende optionale Bereiche werden mit leeren Standardwerten ergänzt. Beträge sind Euro,
Monate `JJJJ-MM`, Tage `JJJJ-MM-TT`. Ältere Sicherungen ohne `weight` und `pies` lassen sich
unverändert übernehmen; die beiden Bereiche starten dann leer.

`studio.flat` und `studio.growth` gehörten zu Werkzeugen, die es nicht mehr gibt
(Wohnungscheck, Kaufkraft & Gehaltsplus). Die Felder werden weiterhin gelesen, geprüft und
mitgeschrieben, damit ältere Sicherungen nichts verlieren – nur anzeigen tut sie niemand mehr.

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
| Pie-Palette (acht Positionsfarben) | `#2F77E8` … `#7A6894` | `#4F8EF7` … `#B9A6D6` |
| Barmittel im Ringdiagramm | `#6B7794` | `#8E9AB8` |

Das Eisblau greift die Vorlagen auf: tiefes Marineblau mit silbrig-hellen Akzenten.
Mint- und Türkistöne kommen nicht mehr vor – auch das frühere Erfolgsgrün wurde
durch ein klares Grün ersetzt. Jede Farbpaarung ist auf WCAG-Kontrast geprüft
(Fließtext und Bedienelemente mindestens 4,5:1, große Zahlen und die Diagrammlinie
mindestens 3:1); der niedrigste gemessene Wert liegt bei 5,35:1. Die acht Farben der
Pie-Positionen sind in beiden Darstellungen voneinander unterscheidbar und erreichen
mindestens 4,0:1 gegen den Kartenhintergrund.

---

## 5 · Aufbau

```
index.html          Rahmen: Kopf, Inhalt, feste Navigation, Dialog
manifest.webmanifest  Name, Symbole, Vollbild – macht die Seite installierbar
sw.js               Offlinedienst: legt die App beim ersten Besuch im Gerät ab
icons/              Symbole als SVG und PNG (192, 512, maskierbar, Apple, Favicon)
css/app.css         Farbvariablen, Hell- und Dunkelmodus, Sicherheitsbereich des iPhone
js/theme-early.js   Setzt die Darstellung, bevor die Seite zum ersten Mal gezeichnet wird
js/core.js          Zustand, localStorage, Rückgängig, Export, Import mit Prüfung
js/calc.js          Rechenkern: Budget, Zeitabschnitte, Prognose, Termine, Analysen
js/ui.js            Bausteine: Karten, Zeilen, Felder, Diagramm, Kalender, Meldungen
js/view-overview.js Übersicht
js/view-budget.js   Budget
js/view-goals.js    Sparziele
js/view-planner.js  Planer
js/view-daily.js    Alltag, Werkzeuge 1–6
js/view-daily2.js   Alltag, Werkzeuge 7–11
js/view-weight.js   Gewicht
js/view-pies.js     Pies: Portfolios mit Zielgewichtung (im Werkzeug „Depot & Pies“)
js/crypto.js        Verschlüsselte Sicherung: PBKDF2 und AES-GCM über crypto.subtle
js/install.js       Als App nutzen, Offlinedienst, neue Fassungen
js/app.js           Navigation, Eingaben, Darstellung, Start
beispiel.json       Fiktives Beispiel, direkt importierbar
.gitignore          Hält Sicherungsdateien aus dem Projekt heraus
```

### Die sechs Ansichten

1. **Übersicht** – Vermögensverlauf als zeitgetreues Liniendiagramm (Depot, Notgroschen,
   Auszugstopf, Gesamt; 3M / 1J / Alle), freier Betrag, Rücklagen-Fortschritt, drei Kontostände.
2. **Budget** – Einnahmen, Telekom-Eigenanteil, monatliche Ausgaben, freier Betrag, Plan gegen Ist.
3. **Sparziele** – Aufteilung der Depotrate, Rücklagenziele, zwei Vermögensziele, Zehnjahresprognose.
4. **Planer** – Monatsplan, Zeitabschnitte, Auszugstermin, Monatsabschluss, Als App nutzen,
   Darstellung, Datensicherung.
5. **Alltag** – 11 Werkzeuge über ein Auswahlmenü: Tagesbudget, Ausgaben & Buchungen, Spesenkalender,
   Verträge & Abbuchungen, Jahresrücklagen, **Depot & Pies**, Dienstwagen, Buchungsanalyse,
   Kontoverlauf, Gehalt & Überstunden, Zielumleitung.
   Die Monatswahl gilt für alle monatsbezogenen Werkzeuge.
6. **Gewicht** – Wochentracker: bis zu sieben Tageswerte je Woche, Schnitt aus den vorhandenen Tagen,
   Vergleich zur Vorwoche und zu Woche 1, Zielgewicht, Notiz je Woche, Verlaufsdiagramm mit
   Wochenschnitt als Linie und Tageswerten als Punkten, Liste aller Wochen.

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

Wochenschnitt    = Summe der eingetragenen Tage / Anzahl der eingetragenen Tage
                   (kein Tag eingetragen → der von Hand eingetragene Schnitt gilt)
Pie-Gesamtwert   = Summe der Positionswerte + Barmittel
Ist-Anteil       = Positionswert / Pie-Gesamtwert
Soll einer Pos.  = Summe der Positionswerte × (Zielgewicht / Summe aller Zielgewichte)
Ausgleich        = Soll − Ist   (Barmittel bleiben unangetastet)
```

**Zeitabschnitte:** Kostenänderungen kumulieren ab dem Startmonat. Neue Raten ersetzen alte,
leere Felder erben den Vorwert, `0` stoppt die Rate. Je Startmonat ein Abschnitt.

**Zielumleitung:** Sobald der Notgroschen voll wird, fließt der gewählte Prozentsatz seiner
ungenutzten Rate in das noch offene Auszugsziel, der Rest ins Depot – die reguläre Auszugsrate
wird zuerst berücksichtigt. Beispiel: Rate 200 €, nur 100 € bis zum Ziel nötig, 50 % Umleitung →
**550 € Depot, 100 € Notgroschen, 150 € Auszugstopf**.

**Sparrate verteilen:** Der Betrag geht zuerst nach dem Anteil der Pie, dann innerhalb der Pie
auf die Positionen. *Zum Ausgleich* füllt erst die Positionen auf, die unter ihrem Zielgewicht
liegen (`Bedarf = (Wert nachher) × Zielgewicht − Wert jetzt`); reicht der Betrag nicht, wird er
anteilig nach Bedarf verteilt, bleibt etwas übrig, geht es nach Zielgewicht weiter. *Nach
Zielgewicht* verteilt stur nach den Zielgewichten. Summieren die Zielgewichte oder die Anteile
der Pies nicht auf 100 %, rechnet Sparblick sie anteilig um und sagt es dazu.

Die Zehnjahresprognose ist eine **Modellrechnung vor Steuern und Gebühren**.
**Kurse fragt Sparblick nicht ab** – alle Werte einer Pie trägst du selbst ein.

---

## 7 · Geprüft

* **75 Rechenprüfungen** (Rechenkern, Grenzwerte, Zahlen- und Datumsformate, JSON-Rundlauf,
  fehlerhafte Sicherungen, Daten abgelegter Werkzeuge).
* **95 Rechenprüfungen für Gewicht und Pies** (Schnitt aus Teilwochen, Lücken im Verlauf,
  Ist-Anteile, Ausgleich, beide Verteilarten, normierte Zielgewichte, Randfälle mit null,
  JSON-Rundlauf, elf Arten kaputter Sicherungen).
* **147 Oberflächenprüfungen** im Browser (alle Ansichten, alle 11 Werkzeuge, Anlegen,
  Ändern, Löschen mit Rückfrage, doppelter CSV-Import, Monatswechsel, Neuladen, Rückgängig,
  JSON-Rundlauf, abgelehnte Sicherungen, 320 px und Desktop).
* **127 Oberflächenprüfungen für Gewicht und Pies** (Eingabe, Grenzen, Rückgängig, Löschen mit
  Rückfrage, Ringdiagramm samt Randfällen, Ausgleichstabelle, Verteilung der Sparrate,
  Sicherung hin und zurück, Bedienung per Tastatur, 320 / 390 / 430 px ohne abgeschnittene Felder).
* **10 Farbprüfungen der Pie-Palette** (acht unterscheidbare Farben, jede über 3:1 Kontrast
  in beiden Darstellungen).
* **45 App-Prüfungen** (Manifest, alle sechs Symbole, iOS-Angaben; der Offlinedienst legt
  23 Dateien ab; mit **gekappter Verbindung** laden Seite, Stylesheet, Skripte und Daten
  weiterhin, Gewicht und Pies eingeschlossen; Installationseinladung des Browsers; erkannter
  App-Start; als Datei geöffnet läuft die App weiter und sagt, warum es dort nicht geht).
* **8 Aktualisierungsprüfungen** (neue Fassung wird erkannt und gemeldet, „Jetzt wechseln“
  schaltet um, der alte Zwischenspeicher wird gelöscht, danach läuft es wieder ohne Netz).
* **57 Farb- und Darstellungsprüfungen** (Hell und Dunkel bei System hell und System dunkel,
  Umschalter über alle drei Stufen, Dauerhaftigkeit, kein Aufblitzen beim Laden, keine
  Mint-Rückstände, 17 Kontrastmessungen je Modus, Kopfzeile bei 320 px).
* **60 Sicherheitsprüfungen** (die Sicherheitsregeln der Seite sind gesetzt und erlauben keine
  eingebetteten Skripte; eingeschleuster Code in jedem Eingabefeld über alle Ansichten und alle
  11 Werkzeuge, in Löschrückfragen, in einer manipulierten JSON-Sicherung und in einer CSV –
  der Browser blockt ihn nachweislich; keine Anfrage verlässt die Seite).
* **53 Verschlüsselungsprüfungen** (Umschalten der Art, zu kurzes Passwort, zwei verschiedene
  Eingaben, Format und Rundenzahl der Datei, **kein Klartext in der Datei** – zehn Stichproben
  von Beträgen bis Feldnamen, falsches Passwort, um ein Byte veränderte Datei, hin und zurück
  mit allen Daten identisch, Klartext unverändert möglich).
* **14 Rahmenprüfungen** (läuft Sparblick in einem fremden Rahmen, etwa einer Vorschau,
  lässt der Browser kein Herunterladen zu – die App meldet dann **keine** Sicherung, sondern
  sagt, warum es nicht geht; im eigenen Fenster unverändert).
* **32 Layoutprüfungen der Sicherungskarte** (der lange verschlüsselte Dateiname überdeckt
  keine Beschriftung, wird nicht abgeschnitten und bleibt bei 320 / 390 / 430 / 900 px in der Karte).
* **11 Zusatzprüfungen** (Minus-Warnung, Sicherungserinnerung, antippbare Diagrammpunkte,
  Tastaturbedienung, Tippen mit direktem Klick auf einen Knopf).

---

## 8 · Datenschutz und Schutz der Daten

Es gibt keine Anmeldung, keine Konten, kein Tracking und keine ausgehenden Netzwerkanfragen.
Der Offlinedienst lädt ausschließlich Dateien aus dem eigenen Ordner.
Buchungen, Gehalt, Kontostände, Gewichtsdaten, Portfolios und Sicherungen verlassen das Gerät nicht.

**Die Daten liegen ausschließlich im Browserspeicher des jeweiligen Geräts.** Wer die
veröffentlichte Seite aufruft, bekommt eine leere App – an fremde Daten kommt dort niemand,
weil dort keine liegen. Entsprechend gilt: Wer Zugriff auf das **entsperrte Gerät** hat, kann
die App öffnen. Dagegen hilft nur die Gerätesperre; eine eigene App-Sperre gibt es bewusst nicht.

| Schutz | Was er bewirkt |
|---|---|
| Inhaltsrichtlinie (CSP) | Die Seite darf Skripte, Stylesheets, Bilder und Schriften **nur aus dem eigenen Ordner** laden. Eingebettete Skripte, `eval`, fremde Adressen, Frames und Formularversand sind gesperrt. Käme also je ein Schadtext in die eigenen Daten, führt der Browser ihn trotzdem nicht aus. |
| Alles maskiert | Jeder Text, der aus den Daten in die Oberfläche geht – Namen von Zielen, Pies, Positionen, Buchungen, Notizen, auch in Rückfragen –, wird maskiert ausgegeben. |
| `referrer: no-referrer` | Es wird keine Herkunftsadresse weitergegeben. |
| Verschlüsselte Sicherung | Siehe Abschnitt 2. Macht die Datei außerhalb des Geräts unlesbar. |
| `.gitignore` | Blockt `Sparblick-*.json`, `sicherung*.json`, `backup*.json`, `export*.json` und Verwandte, damit eine Sicherung nicht versehentlich ins Projekt wandert. Das Repository ist öffentlich; eine eingecheckte Klartext-Sicherung wäre weltweit lesbar. |

Was Sparblick **nicht** leisten kann: Schadsoftware auf dem Gerät, einen mitlesenden
Administrator oder eine Browsererweiterung mit Lesezugriff hält keine Web-App auf. Wer das
abdecken will, braucht Gerätesperre, Festplattenverschlüsselung und saubere Erweiterungen.
