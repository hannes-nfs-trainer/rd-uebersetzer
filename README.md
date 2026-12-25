# Rettungsdienst-Übersetzer

Prototyp für die Verständigung mit wachen Patienten. Inhalte und Übersetzungen sind ungeprüft und nicht für den echten Einsatz gedacht. Die App läuft nach dem ersten Öffnen offline und sendet keine Daten.

- `index.html`: Auswahl von Version und Sprache
- `fragen/`: Das Personal wählt eine Frage, der Patient tippt die Antwort an.
- `bildtafeln/`: Personal und Patient schauen gemeinsam auf Bildtafeln.
- `gemeinsam.js`: Stand des Einsatzes, Wechsel, gemeinsamer Bericht, „Neuer Einsatz“

## Inhalte ändern

- `fragen/data/fragen.json`, `bildtafeln/data/tafeln.json`: Fragen, Antworten, Warnhinweise
- `*/data/texte.<sprache>.json`: Texte je Sprache
- `data/bericht.json`: Reihenfolge im Bericht und welche Frage welcher Bildtafel entspricht. Jede neue Frage braucht hier einen Eintrag.
- `data/bericht.json` enthält auch die Kurztexte des Berichts (`kurz`, `texte`); `null` lässt eine Antwort in der Kurzfassung weg.
- `unter` ordnet eine spezifische Frage ihrer Hauptfrage zu, bei Kapiteln das Unterkapitel dem Oberkapitel.
- `data/hinweise.json`: Gruppen und Warntext der Übersicht „Brustschmerz einordnen“. Welche Antwort in welche Gruppe gehört, steht als `hinweis` bei den Fragen und Tafeln.
- `data/sprachen.json`: Sprachen. Eine neue Sprache braucht hier einen Eintrag und in beiden Versionen eine Textdatei, die auch in `sw.js` steht.
- Nach jeder Änderung die Version `V` in `sw.js` erhöhen, sonst zeigen iPhones weiter den alten Stand.
