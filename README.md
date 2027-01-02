# KAYATO for Home Assistant

*[Deutsch](README.de.md)*

A turntable on your dashboard. You put a record on, lower the needle, and the music comes from your speakers, for example a Spotify album on Sonos. The sound is played by [Music Assistant](https://www.music-assistant.io).

![The turntable on the full screen, turned in space, with a picture disc playing in front of warm lights](docs/3d-lights.jpg)

This is a **prototype**. It shares its 3D model with [KAYATO](https://github.com/Nachklang-io/kayato-stereo) for the Mac but
does not need a Mac.

## New: the turntable in 3D

On the full screen the key **3D** lifts the turntable off the dashboard. Look at it from every side, its back and its
underside too, while the record plays on.

<p>
  <img src="docs/3d-picture.jpg" width="66%" alt="The turntable rolled to one side in front of a picture of one's own, with the needle in the groove">
  <img src="docs/3d-mountain.jpg" width="32%" alt="The turntable floating in front of a photo of snowy mountains that is mirrored in its clear cover">
</p>

- **By hand:** one finger or the mouse turns it in every direction, two fingers roll it and bring it nearer. It swings on
  when you let go.
- **By itself:** to the left, to the right, or at random round all axes, at 1 to 20 turns a minute.
- **Cover:** a key opens and shuts it, also while the turntable turns and plays.
- **Background:** plain, one of four rooms, the cover of the record that is on, or your own picture. Cover and own picture
  also out of focus. Every picture is mirrored in the clear cover and in the metal.
- **Only the turntable:** the keys go by themselves after a few seconds. A tap brings them back.

To get there, press the full screen key below the turntable, then *3D* at the top right. The picture key beside it chooses the
background. Your own picture is kept in Home Assistant and can be chosen on all devices; mode, speed and background are
remembered in each browser.

## You need

- Home Assistant 2026.12 or newer
- Music Assistant with a source (such as Spotify) and a player, and its integration set up in Home Assistant
- a browser with WebGL 2; every current one has it

## Installation

1. In HACS open the menu at the top right, choose *Custom repositories*, enter
   `https://github.com/Nachklang-io/kayato-homeassistant` and the type *Integration*.
2. Download *KAYATO* and restart Home Assistant.
3. *Settings → Devices & services → Add integration → KAYATO*. Choose the speakers and the highest volume.
4. Reload the page in your browser, edit a dashboard and add the cards *KAYATO*, *KAYATO Control* and
   *KAYATO Covers*, all or only some of them.

The cards need no entry under *Resources*.

## The cards

![Turntable PL-333, its controls and the record stand on a dashboard](docs/kayato.png)

Everybody who opens the dashboard sees the same record, the same needle and the same volume, on every card.

**KAYATO** (`kayato-card`) is the turntable itself.

| Where | What happens |
|---|---|
| Full screen key below | the turntable fills the screen, on a phone best held sideways; without the bar the key is at the top right |
| On the full screen | a tap beside the turntable shows or hides the keys; for 3D and backgrounds see [above](#new-the-turntable-in-3d) |
| Platter | choose a record; with one on it: titles, turn over, take off, pressing, label picture, vinyl colour |
| Tonearm | take it by the head and lower it anywhere, it catches at the start of a title |
| PLAY/STOP, ARM ELEVATION, SPEED | work as on the real one |
| Deck beside the platter | shuts the cover; a click on the shut turntable opens it |
| FAVORITES | opens the favorites |

**KAYATO Control** (`kayato-control-card`) has the same controls as large keys, for wall tablets and phones. The bar is the
side of the record: tap or drag the needle to another place. `logo`, `keys` and `volume` can be switched off.

**KAYATO Covers** (`kayato-covers-card`) holds the sleeves. The keys at the top choose the list: *Last played*, *Favorites*,
*My records* (your Discogs collection, see below) and *Library*. Long lists can be searched and sorted by artist, title or
year, and the letters below jump to a place.

![The three views in the four designs](docs/covers.jpg)

| Key | What it chooses |
|---|---|
| View | the record stand to flip through, the carousel, or the album flow with the front sleeve in the middle |
| Design | black and gold with your logo, record shop with letter dividers, walnut (the stand is a shelf), light acrylic |

Every view works with every design. Leaf by swiping, with the wheel or with the arrow keys. A tap on the front sleeve turns it
over, in the album flow to its titles; a **double tap** on a sleeve puts its record on, beside the sleeves it goes to the next view. List, order, view and design are remembered in
each browser. The key at the top right shows the front sleeve on the **whole screen**: swipe through its front, back and
further pictures, two fingers or a double tap bring it nearer. What the Cover Art Archive has comes there as it was scanned.
The key (i) tells the size at the source in pixels and where the picture comes from; a stroke up or down changes between several versions of
the front or the back. Escape or the same key brings the dashboard back.

```yaml
type: custom:kayato-covers-card
# how it begins, until somebody chooses otherwise
list: played      # played, favorites, collection, library
view: stand       # stand, carousel, flow
design: gold      # gold, shop, walnut, acrylic
library: true     # false: without the library
```

### My records from Discogs

KAYATO can show the vinyl of your collection at Discogs. Under *Settings → Devices & services → KAYATO → Configure* enter your
key (see *Pressings and colours*) and switch on *Show the collection*. The user name is needed only for somebody else's public
collection. KAYATO only reads; new records are added at Discogs.

A record is put on in exactly the pressing that you own, with its labels, sides and colour. Its music comes from Music
Assistant, matched by artist and title. If that is not certain KAYATO asks once and remembers your answer; *Album* changes it
later. In full screen the scans of the Cover Art Archive are taken where MusicBrainz knows your pressing by its number at
Discogs; Discogs itself gives pictures of 600 pixels only. What your music services do not have stays in the list with a note, but cannot be put on.

The collection is read again every five hours, or at once with the key beside the notice. It is kept in memory only: Discogs
does not allow showing data older than six hours. Prices, condition and the wantlist are not read.

### Favorites

The heart beside a record, a title or a sleeve adds it to the favorites. Albums, playlists and songs have a list each, in your
own order or by the alphabet. A playlist is pressed on as many records as it needs, a song becomes a single. The favorites are
kept by KAYATO in Home Assistant; they are not those of Music Assistant or Spotify.

### Your own files

MP3, FLAC and other files play through Music Assistant: add *Filesystem* there as a music provider, for a folder on the machine or a
share in the network. It reads the tags, and the covers card then has the list *My files*. Fill in album, artist, title, number and disc; the
cover is taken from the file or from the folder. Songs without an album are found with the search of the turntable.

### In step with other KAYATO apps

Home Assistant is the place where all KAYATO apps meet. Favorites with their order, the records played last and your choices for
each album (pressing, colour, label pictures) are the same in every app that is connected to it; the newest change counts. An app
that was away catches up when it comes back. What lies on the turntable, the speakers and the sound stay each app's own. An app
needs 0.16.0 or newer here; [docs/sync.md](docs/sync.md) describes the interface.

### Pressings and colours

KAYATO looks for the real record of an album: its cover and back, its labels, which titles are on which side, and the colour
of the vinyl. *Pressing* shows all that were found, and your choice is kept. *Vinyl colour* sets the colour by hand.
*Label picture* chooses for each side which picture is on the record; it stays until you choose another pressing.
It can lie in the middle only or cover the whole record, as on a picture disc.

This asks [MusicBrainz](https://musicbrainz.org) and the [Cover Art Archive](https://coverartarchive.org) for the name of the
album and the artist. With your own free key for [Discogs](https://www.discogs.com/settings/developers) many more pressings,
coloured vinyl and picture discs are found. Enter it under *Settings → Devices & services → KAYATO → Configure*, where the
search can also be switched off altogether. Pictures of Discogs are kept in memory for some hours only, never on the disk.

### Your own logo

The gear on a card replaces the KAYATO logo by yours, on the turntable, the controls and the stand. Best is a PNG or SVG of
about 1040 × 160 pixels with a clear ground. An administrator of Home Assistant has to do this.

### Sound

The key with the sliders opens bass, treble, balance and pitch (up to 12 semitones up or down, the tempo stays), and what is
heard of the groove itself: crackle and noise, and the needle when it lands. All of it is off at first.

The tone is made by Music Assistant's own filters, the noise is laid over the music by Music Assistant. Both belong to the
speakers: KAYATO sets them when the needle comes down and gives back what was there about 20 seconds after it is up. A change
while music plays begins it anew at the same place, which takes the speakers a moment.

For the noise Music Assistant has to send the speakers one continuous stream. Where it sends each title by itself, as it does
to Sonos, the dialog says so and offers to switch over. That is a setting of the player in Music Assistant and stays so, also
for other music. Music Assistant fetches the noise from Home Assistant, so it must reach it at its address in your network.

### Needle and sound

Speakers in a network start late, often by one to several seconds. KAYATO learns how long yours need and tells them ahead, so
that after PLAY the music comes when the lead-in groove ends. When you lower the needle by hand this cannot be known ahead:
then the needle waits in its groove until the sound is there. *Figures* below the card shows the delay. If the music still
comes too early or late, tap *I hear it now* the moment it begins.

### Slow devices

The card draws coarser pictures by itself when a device cannot keep up. For wall tablets there is `quality: low`, with at
most 30 pictures a second. Nothing is drawn while everything stands still or the card is out of sight.

```yaml
type: custom:kayato-card
quality: auto   # auto, high, low
figures: false  # show the figures
```

## Entities and automations

Every control is an entity, so it can be used on any other card and in automations.

| Entity | |
|---|---|
| Media player | the whole turntable: play, pause (lifts the arm), stop, next, previous, volume, speakers |
| Switches | start/stop, arm lift, name on the label, record is a favorite, title is a favorite, sound of the needle |
| Cover | dust cover |
| Selects | speed, side, title, speakers, put on a favorite |
| Numbers | tonearm position (per cent of the side), volume, bass, treble, balance, pitch, crackle and noise |
| Buttons | turn over, take off, next title, previous title, I hear it now |
| Sensors | turntable (at rest, playing, lifted …) and needle to sound |

Actions: `kayato.put_record` (`search` or `uri`), `start`, `stop`, `cue`, `turn_over`, `take_off`, `cover`, `choose_player`.

```yaml
actions:
  - action: kayato.put_record
    data: { search: "Kind of Blue Miles Davis" }
  - action: kayato.start
```

## Limits

- The queue of the chosen player is replaced when the needle goes down, and its shuffle and repeat are switched off.
- 45 on an album turns the platter faster, but not the music: Music Assistant cannot play music faster.
- Only the first 300 titles of a playlist are pressed.
- When no real pressing with its sides is found, an album is divided into sides by its running time.
- Sides play without the pauses between titles.
- Tone and noise work for grouped speakers only as far as Music Assistant supports it for their kind.

## Development

The rooms of the covers card are rendered with Blender by `tools/stage/render.py`, for exactly the measures in `card/src/scene.ts`, and packed by `tools/stage/pack.py`.

```sh
python3 tools/export.py <KAYATO checkout>   # model and pictures from KAYATO, version in card/KAYATO_VERSION
python3 tools/shader.py <KAYATO checkout>   # its shader
cd card && npm ci && npm test && npm run build
python -m pytest                            # needs homeassistant
```

[MIT License](LICENSE) · [Third-party components](THIRD_PARTY_NOTICES.md)
