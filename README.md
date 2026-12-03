# Rechner4M3

Ein responsiver Taschenrechner ohne Server, Bibliotheken oder Tracking.

- Standard: Grundrechenarten, Dezimalkomma oder Dezimalpunkt, Prozent, Löschen und Rücktaste.
- Wissenschaft: Klammern, Potenzen, Wurzel, Logarithmen, Betrag, π, e, letzter Wert und Winkeleinheit Grad/Bogenmaß.
- Es gilt Punkt vor Strich. Prozent bedeutet „geteilt durch 100“: `200 × 15 %` ergibt `30`. Die Anzeige rundet auf bis zu 14 signifikante Stellen.
- Nächste Ausbaustufe: Graphentheorie als eigener Bereich. In diesem Entwurf ist sie nicht enthalten.

Start: `index.html` im Browser öffnen oder das Repository über GitHub Pages bereitstellen.
Tests: `node --test rechner.test.js`.

## Live-Vorschau und Verlauf

Vollständige Rechnungen werden während der Eingabe angezeigt. Erst `=` oder Enter legt einen Verlaufseintrag an. Ein Klick auf einen Eintrag stellt die Rechnung samt Winkeleinheit und dem damaligen `Ans` wieder her. Die letzten 50 Einträge bleiben in diesem Browser, sofern der Browser lokalen Speicher zulässt.

## Graph

Im Reiter **Graph** bis zu acht reelle Funktionen eingeben, etwa `x^2`, `y = 2x + 3` oder `g(x) = sin(x)`. Kurven, Schnittpunkte und Nullstellen werden im sichtbaren Ausschnitt numerisch angenähert; dicht beieinanderliegende oder unstetige Stellen werden nicht symbolisch gelöst. Der Koordinatenausschnitt lässt sich per Ziehen, Mausrad, Tastatur oder Schaltflächen ändern. Funktionsliste und Winkeleinheit bleiben lokal im Browser. Das ist ein Funktionsplotter; Knoten und Kanten der mathematischen Graphentheorie sind eine andere Funktion.

Tests: `node --test *.test.js`.

Klick oder Tipp auf ein Funktionsfeld öffnet die Mathe-Tastatur darunter. Auf dem Handy kann man bei Bedarf zur normalen Tastatur wechseln. **Funktionen teilen** kopiert einen Link für die gesamte Funktionsliste samt Winkeleinheit. Geteilte Funktionen werden aus dem URL-Fragment geladen und überschreiben keine lokal gespeicherte Liste.

## Themen

`themen.html` zeigt die Lernvideos der freigegebenen Kanäle. Whitelist, Vorschläge und Regeln für die laufende KI-Einordnung stehen in [AGENTS.md](AGENTS.md). Der [Kanalvorschlag](https://github.com/4m3projects/rechner4m3/issues/new?template=kanalvorschlag.yml) ist öffentlich. YouTube-Vorschaubilder sind bis zur Freigabe deaktiviert.

Der Workflow **Mathe-Kanalinventar** listet mit dem GitHub-Secret `YOUTUBE_DATA_API_KEY` die öffentlichen Uploads der Whitelist über die YouTube Data API auf. Das Resultat ist ein kurzlebiges Kandidatenartefakt, keine Veröffentlichung. Ohne Schlüssel überspringt der Workflow den Abruf. Eine KI prüft beim Nachpflegen, welche Kandidaten mathematisch relevant sind, und ergänzt belegte Themen und Kurztexte; die Anfangsliste hat außerhalb des ausdrücklich vollständigen Archivs keine Vollständigkeitsgarantie.

Themen und Unterthemen sind direkt verlinkbar (z. B. `themen.html?thema=Funktionen&unterthema=Lineare+Funktionen`). Die Kanalauswahl erlaubt mehrere Kanäle und wird lokal nach stabilen Kanal-IDs gespeichert; sie ist nicht Teil des geteilten Links.

**Nach Klasse entdecken** filtert zusätzlich nach Jahrgang oder Schulstufe. Videotitel mit Klassenangabe haben Vorrang; Klassenbereiche aus dem Thema sind nur Richtwerte anhand der verlinkten Lehrpläne, keine Beurteilung einer individuellen Klasse.

Der Kopfbereich steuert die YouTube-Vorschaubilder zentral. Das Teilen-Symbol verwendet, wenn vorhanden, den Systemdialog des Geräts; andernfalls gibt es eine Auswahl zum Kopieren oder Öffnen von WhatsApp. Die Graph-Ansicht teilt dabei die Funktionsliste, Themenseiten teilen ihre Themen- und Klassenadresse ohne persönliche Kanalfavoriten.

## Umrechner

- **Einheiten:** Länge, Fläche, Volumen, Masse, Zeit, Geschwindigkeit, Temperatur, Energie, Leistung, Druck und Winkel.
- **Währungen:** amtliche EZB-Referenzkurse mit Datum. Keine Transaktionskurse oder Gebühren. GitHub Pages versucht an Werktagen einen neuen Abruf; bei einem Ausfall bleibt der neueste verifizierte Stand verfügbar. Nach sieben Tagen erscheint ein Hinweis.
- **Mathe, Physik und Wirtschaft:** Eigene Bereiche mit Unterkategorien. Mathe enthält Algebra und Geometrie, Physik enthält Elektrotechnik und Mechanik, Wirtschaft enthält Prozent und Preise sowie Zinsen und Kapital. „Gesucht“ bestimmt bei umstellbaren Formeln, welche anderen Werte eingegeben werden. Lernvideos kommen aus dem Themenkatalog; YouTube-Vorschaubilder sind optional.
- **Elektrik:** Interaktive Reihenschaltung und Parallelschaltung für zwei bis sechs ideale Widerstände. Das Schaltbild und der Gesamtwiderstand reagieren direkt auf Änderungen.
- **Informatik:** Exakte Ganzzahl-Umrechnung zwischen Binär, Oktal, Dezimal und Hexadezimal, sowie aussagenlogische Verknüpfungen mit Wahrheitstabellen.

Unter **Rechner** kann zwischen Standard und Wissenschaft gewechselt werden. Der Browser merkt sich den zuletzt gewählten Modus; direkte Links mit `#rechner` und `#wissenschaft` bleiben gültig.

Kanalnamen öffnen interne, durchsuchbare Kanalseiten. Die Themenübersicht steht vor der Videoliste und zeigt nur Themen und Unterthemen mit Treffern im jeweiligen Kanal und bei den gewählten Filtern. Videokarten zeigen das bestätigte YouTube-Veröffentlichungsdatum. Kanalseiten sortieren absteigend nach Datum; Videos ohne bestätigtes Datum stehen danach und werden als solche gekennzeichnet. Ein direkter Kanalfilter ändert keine gespeicherten Favoriten.

## Lernvideoseiten
Die Karten öffnen eine gemeinsame Lernvideoseite mit YouTube-Player nach Freigabe, direktem YouTube-Link, kurzer Einordnung und passenden Rechnerwerkzeugen. Kapitel springen zu belegten Stellen. `data/lernnotizen.json` enthält die optionalen Erklärungen und Zeitmarken; Videos ohne Notizen bleiben mit demselben Player und Layout verfügbar.

### Offline verwenden

„Offline speichern“ lädt den Rechner, den Graphen, den Umrechner und den Lernkatalog in einer einzigen HTML-Datei herunter. Öffne diese Datei im Browser. YouTube-Videos und Vorschaubilder sind offline nicht verfügbar, Beschreibungen und vorhandene Kapitel aber schon. Die Währungsrechnung nutzt den mitgelieferten datierten EZB-Stand. Die Datei enthält weder deinen Online-Rechenverlauf noch deine Einstellungen. Offline-Verlauf und Einstellungen bleiben während der Sitzung verfügbar. Teilen erzeugt einen Link zur Online-Ansicht.

„Vollbild“ blendet die untere Werkzeugleiste aus. Wenn der Browser echtes Vollbild unterstützt, werden auch seine Leisten ausgeblendet. „Vollbild beenden“ oben oder die Escape-Taste bringt die Werkzeugleiste zurück.

Unter „Einstellungen“ kannst du die Darstellung auf Hell, Dunkel oder System setzen. Die Online-Einstellung bleibt im Browser und gilt auch in Zeit4M3. Die Offline-Datei startet mit dem Systemdesign und verwendet ihre eigenen Sitzungseinstellungen.

### Hilfe

Das „?“ oben rechts zeigt kurze Schritte zur geöffneten Ansicht. Passende Screenshots erscheinen direkt im Dialog, auch in der Offline-Datei. Texte stehen in `docs/help/topics.json`, die Bilder daneben in `docs/help/images/`. Im Hilfedialog kannst du auch andere Themen auswählen. Ein Direktlink mit `?hilfe=1` öffnet die Hilfe zur verlinkten Seite, auch mit weiteren URL-Parametern.

## English interface

Open [Rechner4M3 in English](https://4m3projects.github.io/rechner4m3/?lang=en) or use the language menu beside Help. The calculator, graph, converter, settings and contextual help are available in German and English. The German-only lesson catalogue stays on the German site. English navigation and shared links keep `lang=en` without changing the existing formula or graph link formats. The single-file offline version includes both languages; use the same menu to switch.
