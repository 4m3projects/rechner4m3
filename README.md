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
