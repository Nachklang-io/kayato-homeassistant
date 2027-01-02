# KAYATO für Home Assistant

*[English](README.md)*

Ein Plattenspieler auf deinem Dashboard. Du legst eine Platte auf, senkst die Nadel, und die Musik kommt aus deinen Lautsprechern, zum Beispiel ein Spotify-Album auf Sonos. Den Ton spielt [Music Assistant](https://www.music-assistant.io).

![Der Plattenspieler im Vollbild, im Raum gedreht, mit einer Picture Disc vor warmen Lichtern](docs/3d-lights.jpg)

Das ist ein **Prototyp**. Er teilt sein 3D-Modell mit [KAYATO](https://github.com/Nachklang-io/kayato-stereo) für den Mac,
braucht aber keinen Mac.

## Neu: der Plattenspieler in 3D

Im Vollbild löst die Taste **3D** den Plattenspieler vom Dashboard. Du siehst ihn von allen Seiten, auch von hinten und von
unten, und die Platte spielt dabei weiter.

<p>
  <img src="docs/3d-picture.jpg" width="66%" alt="Der Plattenspieler zur Seite gekippt vor einem eigenen Bild, die Nadel liegt in der Rille">
  <img src="docs/3d-mountain.jpg" width="32%" alt="Der Plattenspieler schwebt vor einem Foto verschneiter Berge, das sich in der Acrylhaube spiegelt">
</p>

- **Von Hand:** Ein Finger oder die Maus dreht ihn in jede Richtung, zwei Finger kippen ihn und holen ihn näher heran. Lässt
  du los, schwingt er aus.
- **Von selbst:** links herum, rechts herum oder zufällig um alle Achsen, mit 1 bis 20 Umdrehungen in der Minute.
- **Haube:** Eine Taste öffnet und schließt sie, auch während er sich dreht und spielt.
- **Hintergrund:** schlicht, einer von vier Räumen, das Cover der aufliegenden Platte oder ein eigenes Bild. Cover und
  eigenes Bild gibt es auch unscharf. Jedes Bild spiegelt sich in der Acrylhaube und im Metall.
- **Nur der Plattenspieler:** Die Tasten verschwinden nach einigen Sekunden von selbst. Ein Tipp holt sie zurück.

So kommst du hin: die Vollbild-Taste unter dem Plattenspieler, dann *3D* oben rechts. Die Bildtaste daneben wählt den
Hintergrund. Dein eigenes Bild liegt in Home Assistant und ist auf allen Geräten wählbar; Modus, Tempo und Hintergrund merkt
sich jeder Browser.

## Voraussetzungen

- Home Assistant 2026.12 oder neuer
- Music Assistant mit einer Quelle (etwa Spotify) und einem Player, und seine Integration in Home Assistant
- ein Browser mit WebGL 2; jeder aktuelle hat es

## Installation

1. In HACS oben rechts das Menü öffnen, *Benutzerdefinierte Repositories* wählen, `https://github.com/Nachklang-io/kayato-homeassistant`
   und den Typ *Integration* eintragen.
2. *KAYATO* herunterladen und Home Assistant neu starten.
3. *Einstellungen → Geräte & Dienste → Integration hinzufügen → KAYATO*. Lautsprecher und höchste Lautstärke wählen.
4. Die Seite im Browser neu laden, ein Dashboard bearbeiten und die Karten *KAYATO*, *KAYATO Control* und
   *KAYATO Covers* hinzufügen, alle oder nur einzelne.

Unter *Ressourcen* muss nichts eingetragen werden.

## Die Karten

![Plattenspieler PL-333, seine Bedienkarte und der Plattenständer auf einem Dashboard](docs/kayato.png)

Alle, die das Dashboard öffnen, sehen auf jeder Karte dieselbe Platte, dieselbe Nadel und dieselbe Lautstärke.

**KAYATO** (`kayato-card`) ist der Plattenspieler selbst.

| Wo | Was geschieht |
|---|---|
| Vollbild-Taste darunter | der Plattenspieler füllt den Bildschirm, am Handy am besten quer; ohne die Leiste sitzt die Taste oben rechts |
| Im Vollbild | Tippen neben das Gerät zeigt oder versteckt die Tasten; zu 3D und Hintergründen siehe [oben](#neu-der-plattenspieler-in-3d) |
| Plattenteller | Platte auswählen; liegt eine auf: Titel, umdrehen, abnehmen, Pressung, Aufdruck, Vinylfarbe |
| Tonarm | am Kopf nehmen und irgendwo absenken, am Anfang eines Titels rastet er ein |
| PLAY/STOP, ARM ELEVATION, SPEED | funktionieren wie am echten Gerät |
| Fläche neben dem Teller | schließt die Haube; ein Klick auf das geschlossene Gerät öffnet sie |
| FAVORITES | öffnet die Favoriten |

**KAYATO Control** (`kayato-control-card`) hat dieselben Bedienelemente als große Tasten, für Wandtablet und Handy. Der Balken
ist die Plattenseite: Tippe oder ziehe die Nadel an eine andere Stelle. `logo`, `keys` und `volume` lassen sich ausschalten.

**KAYATO Covers** (`kayato-covers-card`) zeigt die Hüllen. Die Tasten oben wählen die Liste: *Zuletzt gespielt*, *Favoriten*,
*Meine Platten* (deine Sammlung bei Discogs, siehe unten) und *Bibliothek*. Lange Listen lassen sich durchsuchen und nach
Künstler, Titel oder Jahr sortieren; die Buchstaben darunter springen an eine Stelle.

![Die drei Ansichten in den vier Designs](docs/covers.jpg)

| Taste | Was sie wählt |
|---|---|
| Ansicht | der Plattenständer zum Durchblättern, das Karussell oder der Album-Fluss mit der vordersten Hülle in der Mitte |
| Design | Schwarz & Gold mit deinem Logo, Plattenladen mit Trennkarten, Nussbaum (der Ständer ist ein Regal), Acryl hell |

Jede Ansicht passt zu jedem Design. Du blätterst durch Wischen, mit dem Mausrad oder den Pfeiltasten. Ein Tipp auf die
vorderste Hülle dreht sie um, im Album-Fluss zu ihrer Titelliste; ein **Doppeltipp** auf eine Hülle legt ihre Platte auf, neben den Hüllen wechselt er zur nächsten Ansicht. Liste,
Reihenfolge, Ansicht und Design merkt sich jeder Browser. Die Taste oben rechts zeigt die vorderste Hülle im **Vollbild**:
Wischen schaltet durch Vorderseite, Rückseite und weitere Bilder, zwei Finger oder ein Doppeltipp holen sie näher heran.
Was das Cover Art Archive hat, kommt dort in der Größe des Scans. Die Taste (i) nennt die Originalgröße in Pixeln und die Quelle; gibt es
mehrere Fassungen der Vorder- oder Rückseite, wechselt ein Wisch nach oben oder unten zwischen ihnen.
Escape oder dieselbe Taste bringt das Dashboard zurück.

```yaml
type: custom:kayato-covers-card
# so beginnt die Karte, bis jemand etwas anderes wählt
list: played      # played, favorites, collection, library
view: stand       # stand, carousel, flow
design: gold      # gold, shop, walnut, acrylic
library: true     # false: ohne die Bibliothek
```

### Meine Platten aus Discogs

KAYATO kann das Vinyl aus deiner Sammlung bei Discogs zeigen. Trage unter *Einstellungen → Geräte & Dienste → KAYATO →
Konfigurieren* deinen Schlüssel ein (siehe *Pressungen und Farben*) und schalte *Sammlung zeigen* ein. Den Benutzernamen
braucht es nur für die öffentliche Sammlung von jemand anderem. KAYATO liest nur; neue Platten trägst du bei Discogs ein.

Aufgelegt wird genau die Pressung, die du besitzt, mit ihren Mittelbildern, Seiten und ihrer Farbe. Die Musik dazu kommt von
Music Assistant, zugeordnet nach Künstler und Titel. Ist das nicht eindeutig, fragt KAYATO einmal und merkt sich die Antwort;
*Album* ändert sie später. Im Vollbild kommen die Scans des Cover Art Archive, wenn MusicBrainz deine Pressung unter ihrer
Nummer bei Discogs kennt; Discogs selbst gibt nur Bilder mit 600 Pixeln heraus. Was deine Musikdienste nicht haben, bleibt mit einem Hinweis in der Liste, lässt sich aber nicht
auflegen.

Die Sammlung wird alle fünf Stunden neu gelesen, oder sofort mit der Taste neben dem Hinweis. Sie liegt nur im
Arbeitsspeicher: Discogs erlaubt nicht, ältere Daten als sechs Stunden zu zeigen. Preise, Zustand und Wunschliste werden
nicht gelesen.

### Favoriten

Das Herz neben einer Platte, einem Titel oder einer Hülle nimmt sie in die Favoriten auf. Alben, Playlists und Lieder haben je
eine Liste, in deiner eigenen Reihenfolge oder nach dem Alphabet. Eine Playlist wird auf so viele Platten gepresst, wie sie
braucht, ein Lied wird zur Single. Die Favoriten speichert KAYATO in Home Assistant; es sind nicht die von Music Assistant
oder Spotify.

### Eigene Dateien

MP3, FLAC und andere Dateien spielen über Music Assistant: Füge dort *Local files* als Musikquelle hinzu, für einen Ordner auf dem
Gerät oder eine Freigabe im Netz. Music Assistant liest die Tags, und die Hüllenkarte hat danach die Liste *Eigene Dateien*. Ausgefüllt
sein sollten Album, Interpret, Titel, Nummer und CD; das Cover kommt aus der Datei oder aus dem Ordner. Lieder ohne Album findest du
über die Suche am Plattenspieler.

### Im Gleichstand mit anderen KAYATO-Apps

Home Assistant ist die gemeinsame Ablage aller KAYATO-Apps. Favoriten mit ihrer Reihenfolge, die zuletzt gespielten Platten und
deine Auswahl je Album (Pressung, Farbe, Aufdruck) sind in jeder verbundenen App gleich; die neueste Änderung zählt. War eine App
nicht verbunden, holt sie alles nach. Was auf dem Plattenspieler liegt, die Lautsprecher und der Klang bleiben Sache jeder App. Hier
ist dafür mindestens 0.16.0 nötig; [docs/sync.md](docs/sync.md) beschreibt die Schnittstelle (englisch).

### Pressungen und Farben

KAYATO sucht zu einem Album die echte Platte: Cover und Rückseite, Mittelbilder, welche Titel auf welcher Seite sind und die
Farbe des Vinyls. *Pressung* zeigt alle gefundenen, und deine Wahl bleibt gespeichert. *Vinylfarbe* setzt die Farbe von Hand.
*Aufdruck* wählt je Seite, welches Bild auf der Platte ist; die Wahl bleibt, bis du eine andere Pressung nimmst.
Es liegt nur in der Mitte oder auf der ganzen Scheibe wie bei einer Picture Disc.

Dafür werden [MusicBrainz](https://musicbrainz.org) und das [Cover Art Archive](https://coverartarchive.org) nach Album und
Künstler gefragt. Mit deinem eigenen, kostenlosen Schlüssel für [Discogs](https://www.discogs.com/settings/developers) werden
viel mehr Pressungen, farbiges Vinyl und Picture Discs gefunden. Trage ihn unter *Einstellungen → Geräte & Dienste → KAYATO →
Konfigurieren* ein; dort lässt sich die Suche auch ganz abschalten. Bilder von Discogs bleiben nur einige Stunden im
Arbeitsspeicher und kommen nie auf die Platte.

### Eigenes Logo

Das Zahnrad auf einer Karte ersetzt das KAYATO-Logo durch deines, auf Plattenspieler, Bedienkarte und Ständer. Am besten ist
ein PNG oder SVG mit etwa 1040 × 160 Pixeln und durchsichtigem Grund. Das kann nur ein Administrator von Home Assistant.

### Klang

Die Taste mit den Schiebereglern öffnet Bass, Höhen, Balance und Tonhöhe (bis zu 12 Halbtöne nach oben oder unten, das Tempo
bleibt gleich) und das, was von der Rille selbst zu hören ist: Knistern und Rauschen und das Aufsetzen der Nadel. Am Anfang
ist alles aus.

Den Klang machen die Filter von Music Assistant, das Geräusch mischt Music Assistant der Musik bei. Beides gehört zu den
Lautsprechern: KAYATO stellt es ein, wenn die Nadel aufsetzt, und gibt etwa 20 Sekunden nach dem Abheben zurück, was vorher
eingestellt war. Änderst du etwas, während Musik läuft, setzt sie an derselben Stelle neu ein; das braucht bei den
Lautsprechern einen Moment.

Für das Geräusch muss Music Assistant den Lautsprechern einen durchgehenden Stream senden. Schickt es jeden Titel einzeln, wie
bei Sonos, sagt das der Dialog und bietet an umzustellen. Das ist eine Einstellung des Players in Music Assistant und bleibt
so, auch für andere Musik. Music Assistant holt das Geräusch bei Home Assistant ab und muss es dafür unter seiner Adresse im
Heimnetz erreichen.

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

## Entitäten und Automationen

Jedes Bedienelement ist eine Entität und lässt sich auf jeder anderen Karte und in Automationen verwenden.

| Entität | |
|---|---|
| Mediaplayer | der ganze Plattenspieler: Start, Pause (hebt den Arm), Stopp, weiter, zurück, Lautstärke, Lautsprecher |
| Schalter | Start/Stopp, Tonarmlift, Name auf dem Etikett, Platte ist Favorit, Titel ist Favorit, Aufsetzgeräusch der Nadel |
| Abdeckung | Haube |
| Auswahl | Drehzahl, Seite, Titel, Lautsprecher, Favorit auflegen |
| Zahlen | Stellung des Tonarms (Prozent der Seite), Lautstärke, Bass, Höhen, Balance, Tonhöhe, Knistern und Rauschen |
| Tasten | umdrehen, abnehmen, nächster Titel, voriger Titel, Jetzt höre ich es |
| Sensoren | Plattenspieler (ruht, spielt, angehoben …) und Nadel bis Ton |

Aktionen: `kayato.put_record` (`search` oder `uri`), `start`, `stop`, `cue`, `turn_over`, `take_off`, `cover`, `choose_player`.

```yaml
actions:
  - action: kayato.put_record
    data: { search: "Kind of Blue Miles Davis" }
  - action: kayato.start
```

## Grenzen

- Die Warteschlange des gewählten Players wird ersetzt, sobald die Nadel aufsetzt; Zufall und Wiederholung werden dort ausgeschaltet.
- 45 bei einem Album dreht den Teller schneller, nicht die Musik: Music Assistant kann Musik nicht schneller abspielen.
- Von einer Playlist werden nur die ersten 300 Titel gepresst.
- Wird keine echte Pressung mit ihren Seiten gefunden, wird ein Album nach Laufzeit auf Seiten verteilt.
- Die Seiten spielen ohne die Pausen zwischen den Titeln.
- Bei gruppierten Lautsprechern wirken Klang und Geräusch nur so weit, wie Music Assistant es für ihre Art kann.

## Entwicklung

Die Räume der Cover-Karte berechnet Blender mit `tools/stage/render.py`, genau für die Maße in `card/src/scene.ts`; `tools/stage/pack.py` verpackt sie.

Siehe [README.md](README.md#development).

[MIT-Lizenz](LICENSE) · [Fremde Bestandteile](THIRD_PARTY_NOTICES.md)
