# KAYATO for Home Assistant

*[Deutsch](README.de.md)*

A turntable and an amplifier on your dashboard. You put a record on, lower the needle, and the music comes from your
speakers, for example a Spotify album on Sonos. The sound is played by [Music Assistant](https://www.music-assistant.io).

![Turntable PL-333 and amplifier A-676 on a dashboard](docs/kayato.png)

This is a **prototype**. It shares its 3D model with [KAYATO](https://github.com/Nachklang-io/kayato-stereo) for the Mac but
does not need a Mac.

## You need

- Home Assistant 2026.12 or newer
- Music Assistant with a source (such as Spotify) and a player, and its integration set up in Home Assistant
- a browser with WebGL 2; every current one has it

## Installation

1. In HACS open the menu at the top right, choose *Custom repositories*, enter
   `https://github.com/Nachklang-io/kayato-homeassistant` and the type *Integration*.
2. Download *KAYATO* and restart Home Assistant.
3. *Settings → Devices & services → Add integration → KAYATO*. Choose the speakers and the highest volume.
4. Reload the page in your browser, edit a dashboard and add the card *KAYATO*. It looks best over the whole width.

The card needs no entry under *Resources*.

## Use

| Where | What happens |
|---|---|
| Platter | choose a record; with one on it: titles, turn over, take off |
| Tonearm | take it by the head and lower it anywhere, it catches at the start of a title |
| PLAY/STOP | the automatic leads the arm there and back |
| ARM ELEVATION | lifts and lowers the arm where it is |
| Deck beside the platter | shuts the cover; a click on the shut unit opens it |
| POWER, VOLUME, INPUT SELECTOR, SPEAKERS | work; music sounds with the input on PHONO |
| LYRICS, YT SEARCH, TITLE, COVERS | search the web, print the name on the label, choose a record |

Everybody who opens the dashboard sees the same record, the same needle and the same volume.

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

## Automations

Actions: `kayato.put_record` (`search` or `uri`), `start`, `stop`, `cue`, `turn_over`, `take_off`, `power`, `cover`,
`choose_player`. Sensors: the turntable (with record, side and title) and *Needle to sound*.

```yaml
actions:
  - action: kayato.power
    data: { "on": true }
  - action: kayato.put_record
    data: { search: "Kind of Blue Miles Davis" }
  - action: kayato.start
```

## Limits

- The queue of the chosen player is replaced when the needle goes down, and its shuffle and repeat are switched off.
- 45 on an album turns the platter faster, but not the music: a player cannot change its pitch.
- Bass, treble, balance, loudness, REC SELECTOR, the phono selector, NOISE and a second pair of speakers have no function yet.
- An album is divided into sides by its running time, which may differ from the real record.
- Sides play without the crackle and without the pauses between titles.

## Development

```sh
python3 tools/export.py <KAYATO checkout>   # model, front and pictures from KAYATO, version in card/KAYATO_VERSION
python3 tools/shader.py <KAYATO checkout>   # its shader
cd card && npm ci && npm test && npm run build   # needs Chrome or Chromium; CHROME=/path/to/chrome
python -m pytest                            # needs homeassistant
```

[MIT License](LICENSE) · [Third-party components](THIRD_PARTY_NOTICES.md)
