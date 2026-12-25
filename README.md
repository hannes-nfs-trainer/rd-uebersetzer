# Rettungsdienst-Übersetzer

Prototyp für die Verständigung mit wachen Patienten, die kein Deutsch sprechen. Das Personal wählt eine Frage, der Patient tippt die Antwort an. Inhalte und Übersetzungen sind ungeprüft und nicht für den echten Einsatz gedacht.

Die App läuft nach dem ersten Öffnen offline und sendet keine Antworten. Ein laufender Einsatz bleibt höchstens 4 Stunden nach der letzten Eingabe auf dem Gerät. Adresse: https://hannes-nfs-trainer.github.io/rd-uebersetzer/

## Auf dem Handy installieren

- iPhone (Safari): Teilen, dann „Zum Home-Bildschirm“.
- Android (Chrome): „App auf diesem Handy installieren“ auf der Startseite antippen, oder im Menü mit den drei Punkten „App installieren“ wählen.
- Danach einmal mit Internet offen lassen, bis unten „Alles geladen“ steht (rund 30 MB, am besten im WLAN).

## Aufbau

- `app.js`: Ablauf und Darstellung
- `bericht.js`: Kurzbericht und „Brustschmerz einordnen“
- `ton.js`: Vorlesen
- `data/fragen.json`: Fragen, Antworten, Warnhinweise. `unter` ordnet eine Detailfrage ihrer Hauptfrage zu, `folge` öffnet bei einer Antwort sofort eine weitere Frage, `gruppen` ordnet die Kacheln eines Themas, `einzeln` lässt dort den Knopf „Alle nacheinander“ weg. `reihe` stellt die Fragen eines Bereichs direkt nacheinander. `marken` zeigt bekannte Handelsnamen unter einer Antwort. `erledigt` überspringt eine Frage, wenn eine andere sie schon beantwortet. `sampler` ist die Reihenfolge für „Der Reihe nach fragen“, `text` und `symbol` gehören zur Fläche des Themas auf der Übersicht.
- `data/texte.<sprache>.json`: Texte je Sprache
- `data/bericht.json`: Reihenfolge und Kurztexte im Bericht. Jede neue Frage braucht hier einen Eintrag. `null` lässt eine Antwort in der Kurzfassung weg.
- Medikamente bei den Allergien: SAA/BPR 2025 (Stand Juli 2025) und Supplement Baden-Württemberg (Stand 27.03.2026, Metamizol), ohne Sauerstoff. Bei einer neuen Ausgabe abgleichen.
- `data/hinweise.json`: Gruppen und Warntext der Übersicht „Brustschmerz einordnen“
- `data/sprachen.json`: Sprachen, ihr Tonpaket und die Handzeichen (`geste`), die beim Vorlesen „mit Antworten“ angesagt werden. Die Ansage selbst steht als `ansage` in den Textdateien. Für Arabisch und Persisch ohne Daumen, weil das Zeichen dort beleidigend wirken kann.
- `ton/`: je Sprache mehrere kleine Tonpakete, erzeugt mit `werkzeug/ton.py`

## Inhalte ändern

1. Texte in `data/` ändern. Eine neue Sprache braucht einen Eintrag in `data/sprachen.json`, eine Textdatei und das Kürzel in `sw.js`.
2. Tonpakete der betroffenen Sprachen neu erzeugen. Fehlt zu einem Text der Ton, springt die Stimme des Geräts ein.
3. Die Version `V` in `sw.js` erhöhen, sonst zeigen installierte Apps weiter den alten Stand.
