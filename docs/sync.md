# Keeping other KAYATO apps in step

KAYATO for Home Assistant is the place where favorites, the records played last and the choices for each album are kept for
all KAYATO apps. What lies on a turntable, its speakers and its sound are each app's own, unless the app plays along, see the end.

Everything goes over Home Assistant's WebSocket API, with an access token of the user. There is one command. It takes what
has changed in the app and gives what has changed elsewhere, so that an app may connect, ask once and leave.

## Is it there?

- The state that `kayato/subscribe` sends has `sync`, a number that grows with every change. Whoever stays connected asks when
  it has changed. Without the field the integration is older than 0.16.0.
- An older integration answers the command with the error code `unknown_command`; that code also comes when KAYATO is not
  installed. Installed but not set up: `home_assistant_error`.

## The command

```json
{"id": 2, "type": "kayato/sync", "v": 1, "store": "", "since": 0, "changes": []}
```

| Field | |
| --- | --- |
| `v` | 1 |
| `store`, `since` | From the last answer; at first `""` and `0` |
| `changes` | At most 500 rows, see below. More go with the next call |

```json
{"v": 1, "store": "5f0c…", "rev": 42, "more": false, "now": 1798900000000, "refused": [], "rows": [
  {"t": "favorite", "kind": "album", "spotify": "4LH4d3cOWNNsVw41Gqt2kv", "uri": "library://album/12", "at": 1798899990000, "gone": false,
   "name": "Title", "artist": "Artist", "year": 1979, "cover": "https://i.scdn.co/image/…", "image": "/api/kayato/cover/…", "secs": 0, "pos": 3},
  {"t": "choice", "kind": "album", "spotify": "4LH4d3cOWNNsVw41Gqt2kv", "uri": "library://album/12", "at": 1798899995000, "gone": false,
   "pick": "1234567", "front": false, "dye": "", "prints": {"0": "1234567/2"}, "wholes": {"0": true}}
]}
```

- `rows`: everything newer than `since`, at most 500. `more`: ask again at once with the new `rev`.
- Keep `store` and `rev` only after the rows have been taken over. If `store` is another than before, Home Assistant has begun
  anew: everything has come, as with `since` 0, and the app sends all its own rows once more.
- The answer also has the app's own changes, as they are kept now, and the newer row where a change came too late. Taking a row
  over twice must do no harm.
- `refused`: `[{"i": 3, "why": "…"}]`, places in `changes` that could not be understood. The others count. Do not send them again.

## A row

| Field | |
| --- | --- |
| `t` | `favorite`, `choice`, `played`, `match` or `order`. Leave out rows of a kind that you do not know |
| `kind` | `album`, `playlist` or `track` |
| `spotify` | The bare id at Spotify, `""` if there is none |
| `own` | From 0.17.0 on: the name of music that somebody has as files, see below, otherwise `""` |
| `uri` | The address in Music Assistant, `""` if it is not known there. Never an address of the app's own |
| `at` | Milliseconds since 1970 of the change, by the clock of the app. The future counts as now |
| `gone` | It was taken away. Such rows stay, so that it does not come back |

**What it is about** is `t`, `kind` and `spotify`; without `spotify` it is `t`, `kind` and `own`; without both `t` and `uri`. An app must send
at least one of the three. Whoever finds the Spotify album for a row that has only an `uri` sends both; from then on the row has both, and the one
without `spotify` comes as `gone`.

**The newer `at` wins**, and with the same `at` what Home Assistant has. Fields that are left out of a change stay as they are, so
an app must not send fields that it does not understand.

### Music that somebody has as files

Each app has its own files, and another app may not have them. What they have in common is their tags. So `own` is
`artist|name`, each made bare like this: Unicode's form NFC; A to Z and U+00C0 to U+00DE (but not U+00D7) become small, which is
32 more; of ASCII only letters and digits stay; U+0080 to U+00A0 and U+2000 to U+206F go; everything else stays. `The Testers` and
`Don’t Stop! (Mix)` give `thetesters|dontstopmix`, `Björk` and `Größe` give `björk|größe`.

- For an album: the tag of the album's artist, without it the artist that all its titles have, otherwise nothing before the `|`; and the
  album's name. For a single track: its artist and its title. Without a name there is no `own`, and the row is not sent.
- `cover` is `""`: pictures in files are not sent. Neither are their paths and names.
- Who knows that the same album is at Spotify sends both; from then on it is one album.
- Show what you can play. Rows for files that are not there stay as they are, and are never sent as `gone`.

Before 0.17.0 Home Assistant refuses rows that have only `own`. The state of `kayato/subscribe` says its `version`; over `kayato/sync` alone,
`refused` says so, and the rows are sent again when `store` or Home Assistant's version has changed.

### favorite

`name`, `artist`, `year` (or null), `cover`, `secs` (of a track, else 0), `pos`.

- `pos` is the place in the user's own order, a number with fractions, counted over all kinds together. Without it a new one goes
  to the end. To move one, send it with a place between its neighbours, or both with their places changed.
- `cover` is a public address of Spotify or of the Cover Art Archive that may be kept, or `""`; other addresses are dropped.
- `image` is only in answers: an address at Home Assistant that needs no token, good until Home Assistant starts anew. Do not keep it.

### choice

What a hand has chosen for an album. Coloured vinyl has the same pattern everywhere (from 0.16.1 on) when its `seed` is the CRC-32 of `<spotify>|<record of the album, from 0>`,
modulo 100003; without `spotify` with `own`, and without both with `uri`.

`gone` is the same as all empty: everything by itself.

| Field | |
| --- | --- |
| `pick` | The pressing: release id of MusicBrainz, number at Discogs, `own` for the cover of the music service, `""` by itself |
| `front` | Only the front of that pressing is used |
| `dye` | The words for the vinyl, such as `Translucent Red With White Splatter`, `""` as the pressing says |
| `prints` | Side, counted from 0, to its picture. Either the address `https://coverartarchive.org/release/…/….jpg`; or `number/place` for a release at Discogs and the place of the picture there, see below; or `cover`, `back` (of the sleeve), `printed` (the label that the app prints). A side that is missing: by itself |
| `wholes` | Record of the album, from 0, to whether the picture covers all of it (`true`) or only the middle (`false`). Missing: as the pressing says |

The place of a picture at Discogs counts from 0 in the `images` of the release: only those whose `uri` is at `i.discogs.com`, in their
order, and each one of the `type` `primary` put before all that came so far.

`prints` and `wholes` belong to `pick`: a change with another `pick` and without them empties them. Each of the two is sent whole.

### played

A record was put on, at `at`. `name`, `artist`, `year`, `cover`, `image` and `secs` as above. The newest 200 are kept; older ones go
without a `gone`. Rows without `spotify` can be played only by Home Assistant; other apps leave them as they are.

### match

Which album a record at Discogs is, when a hand has said so: `release`, the number there, in place of the name, and `kind`, `spotify`,
`uri` of the album. What it is about is `t` and `release`. `gone`: nobody says so any more. What an app found by itself is not sent, and neither is that there is
no album: it may be there in another service.

### order

`by`: `hand`, `up` (A to Z) or `down`, how the favorites are sorted. There is one such row; it has neither `kind` nor `spotify`.

## The first time

1. Ask with `since` 0 and without changes until `more` is false, and lay the rows over what the app has.
2. Send what only the app has. For what has no time yet, `at` is 1; for records played before, 1, 2, 3 … from the oldest to the
   newest. So nothing that was chosen since is overwritten, and nothing is lost on either side.

## The other lists

`kayato/stand` with `list` `played`, `favorites`, `library`, `collection` or, from 0.17.0 on, `files` gives the sleeves. From 0.16.0 each has `spotify`, the bare id,
or `""`, and from 0.17.0 on `own`. Data and pictures of Discogs must not be kept for longer than six hours.

## Playing along

An app may offer a switch, off at first: while Home Assistant plays, show its turntable and steer it. Nothing else than 0.16.0 is needed.
The app makes no sound of its own meanwhile; the music comes from the player that Home Assistant has chosen.

- Stay connected and send `{"id": 1, "type": "kayato/subscribe"}`. The state comes at once and after every change, always whole. Shown
  has to be what it says, not what the app has just asked for.
- **Begins** when `phase` is not `rest` and there is a `record`. An app that plays by itself at that moment is not interrupted: it joins
  when its own needle is up. **Ends** when the switch is off, `record` is null, `phase` has been `rest` for ten minutes, or the connection has
  been lost for half a minute. Then the app's own turntable is as it was before, with the arm on its rest.
- What the app itself has on its turntable is not sent to Home Assistant, and what was played along is not sent as `played`.

| State | |
| --- | --- |
| `now` | The clock of Home Assistant in seconds. Keep the largest `now` minus own clock of the last 20 messages, and add it to the own clock |
| `at`, `stamp`, `runs`, `hold` | The needle is at second `at` of the side; if `runs`, at `at + max(0, clock - stamp)`, but never beyond `hold` unless that is null |
| `phase`, `touch` | `rest`, `lead` (on its way, down at `touch`), `play`, `hand` (somebody holds it), `home` (on its way back) |
| `motor`, `fast`, `lid`, `cue_up`, `print` | The platter turns, 45 instead of 33, cover open, arm lifted, name on the label |
| `act`, `act_at` | `put`, `turn` or `off` since `act_at`: a hand lays the record on (2.4 s), turns it (1.7 s), takes it off (1.8 s). `none` |
| `record` | `uri`, `name`, `artist`, `size` in centimetres, `rpm`, `sides`, `favorite`, `image`, `pages` (sleeve), `labels` (pictures of both sides), `ink` (how the vinyl looks, null is black), `dye`; from 0.16.1 on `spotify`, before that the `played` row with the same `uri` has it |
| `side`, `cut`, `groove` | Side from 0 (0 and 1 are the first record), title under the needle, and the titles of this side: `secs`, `cuts` with `uri`, `at`, `title`, `secs` |
| `volume`, `limit`, `player` | 0 to 1, the most that is allowed, and the speakers |

Pictures are addresses at Home Assistant that need no token. Hands go the other way with `{"type": "kayato/do", "what": …, "value": …}`:

| `what` | `value` |
| --- | --- |
| `start` (PLAY/STOP, also stops), `stop`, `turn`, `off` | none |
| `step` | 1 or -1, title forward or back |
| `title` | Second of the side to start at |
| `cue`, `lid`, `fast`, `print` | true or false |
| `side` | Side from 0, for another record of the album |
| `put` | The `uri` to lay on; `spotify://album/ID` works where Music Assistant has Spotify. `start` right after it waits for the hand |
| `take`, then `drop` | none, then the second of the side, or null for the rest. Both over the same connection |
| `volume` | 0 to 1 |
| `player` | An `id` from `kayato/players` |
