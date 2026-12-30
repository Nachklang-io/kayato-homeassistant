# KAYATO für Home Assistant

*[English](README.md)*

Ein Plattenspieler und ein Verstärker auf deinem Dashboard. Du legst eine Platte auf, senkst die Nadel, und die Musik kommt
aus deinen Lautsprechern, zum Beispiel ein Spotify-Album auf Sonos. Den Ton spielt [Music Assistant](https://www.music-assistant.io).

![Plattenspieler PL-333 und Verstärker A-676 auf einem Dashboard](docs/kayato.png)

Das ist ein **Prototyp**. Er teilt sein 3D-Modell mit [KAYATO](https://github.com/Nachklang-io/kayato-stereo) für den Mac,
braucht aber keinen Mac.

## Voraussetzungen

- Home Assistant 2026.12 oder neuer
- Music Assistant mit einer Quelle (etwa Spotify) und einem Player, und seine Integration in Home Assistant
- ein Browser mit WebGL 2; jeder aktuelle hat es

## Installation

1. In HACS oben rechts das Menü öffnen, *Benutzerdefinierte Repositories* wählen, `https://github.com/Nachklang-io/kayato-homeassistant`
   und den Typ *Integration* eintragen.
2. *KAYATO* herunterladen und Home Assistant neu starten.
3. *Einstellungen → Geräte & Dienste → Integration hinzufügen → KAYATO*. Lautsprecher und höchste Lautstärke wählen.
4. Die Seite im Browser neu laden, ein Dashboard bearbeiten und die Karte *KAYATO* hinzufügen. Am schönsten ist sie über die ganze Breite.

Unter *Ressourcen* muss nichts eingetragen werden.

## Bedienung

| Wo | Was geschieht |
|---|---|
| Plattenteller | Platte auswählen; liegt eine auf: Titel, umdrehen, abnehmen |
| Tonarm | am Kopf nehmen und irgendwo absenken, am Anfang eines Titels rastet er ein |
| PLAY/STOP | die Automatik führt den Arm hin und zurück |
| ARM ELEVATION | hebt und senkt den Arm an Ort und Stelle |
| Fläche neben dem Teller | schließt die Haube; ein Klick auf das geschlossene Gerät öffnet sie |
| POWER, VOLUME, INPUT SELECTOR, SPEAKERS | funktionieren; Musik klingt, wenn der Eingang auf PHONO steht |
| LYRICS, YT SEARCH, TITLE, COVERS | im Web suchen, den Namen aufs Etikett drucken, Platte auswählen |

Alle, die das Dashboard öffnen, sehen dieselbe Platte, dieselbe Nadel und dieselbe Lautstärke.

### Nadel und Ton

Lautsprecher im Netz beginnen verspätet, oft um eine bis mehrere Sekunden. KAYATO lernt, wie lange deine brauchen, und
beauftragt sie früher. So kommt die Musik nach PLAY dann, wenn die Einlaufrille endet. Senkst du die Nadel von Hand, lässt
sich das nicht vorher wissen: Dann wartet die Nadel in ihrer Rille, bis der Ton da ist. *Messwerte* unter der Karte zeigt die
Verzögerung. Kommt die Musik trotzdem zu früh oder zu spät, tippe auf *Jetzt höre ich es*, sobald sie beginnt.

### Langsame Geräte

Kommt ein Gerät nicht mit, zeichnet die Karte von selbst gröbere Bilder. Für Wandtablets gibt es `quality: low` mit höchstens
30 Bildern in der Sekunde. Steht alles still oder ist die Karte nicht zu sehen, wird nichts gezeichnet.

```yaml
type: custom:kayato-card
quality: auto   # auto, high, low
figures: false  # Messwerte zeigen
```

## Automationen

Aktionen: `kayato.put_record` (`search` oder `uri`), `start`, `stop`, `cue`, `turn_over`, `take_off`, `power`, `cover`,
`choose_player`. Sensoren: der Plattenspieler (mit Platte, Seite und Titel) und *Nadel bis Ton*.

```yaml
actions:
  - action: kayato.power
    data: { "on": true }
  - action: kayato.put_record
    data: { search: "Kind of Blue Miles Davis" }
  - action: kayato.start
```

## Grenzen

- Die Warteschlange des gewählten Players wird ersetzt, sobald die Nadel aufsetzt; Zufall und Wiederholung werden dort ausgeschaltet.
- 45 bei einem Album dreht den Teller schneller, nicht die Musik: Ein Player kann die Tonhöhe nicht ändern.
- Bass, Höhen, Balance, Loudness, REC SELECTOR, Phono-Wähler, NOISE und ein zweites Lautsprecherpaar haben noch keine Funktion.
- Ein Album wird nach Laufzeit auf Seiten verteilt; das kann von der echten Platte abweichen.
- Die Seiten spielen ohne Knistern und ohne die Pausen zwischen den Titeln.

## Entwicklung

Siehe [README.md](README.md#development).

[MIT-Lizenz](LICENSE) · [Fremde Bestandteile](THIRD_PARTY_NOTICES.md)
