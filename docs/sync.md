# Keeping other KAYATO apps in step

KAYATO for Home Assistant is the place where favorites, the records played last and the choices for each album are kept for
all KAYATO apps. What lies on a turntable, its speakers and its sound are each app's own and are not shared.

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
| `uri` | The address in Music Assistant, `""` if it is not known there |
| `at` | Milliseconds since 1970 of the change, by the clock of the app. The future counts as now |
| `gone` | It was taken away. Such rows stay, so that it does not come back |

**What it is about** is `t`, `kind` and `spotify`; without `spotify` it is `t` and `uri`. An app must send at least one of the
two. Whoever finds the Spotify album for a row that has only an `uri` sends both; from then on the row has both, and the one
without `spotify` comes as `gone`.

**The newer `at` wins**, and with the same `at` what Home Assistant has. Fields that are left out of a change stay as they are, so
an app must not send fields that it does not understand.

### favorite

`name`, `artist`, `year` (or null), `cover`, `secs` (of a track, else 0), `pos`.

- `pos` is the place in the user's own order, a number with fractions, counted over all kinds together. Without it a new one goes
  to the end. To move one, send it with a place between its neighbours, or both with their places changed.
- `cover` is a public address of Spotify or of the Cover Art Archive that may be kept, or `""`; other addresses are dropped.
- `image` is only in answers: an address at Home Assistant that needs no token, good until Home Assistant starts anew. Do not keep it.

### choice

What a hand has chosen for an album. `gone` is the same as all empty: everything by itself.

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

`kayato/stand` with `list` `played`, `favorites`, `library` or `collection` gives the sleeves. From 0.16.0 each has `spotify`, the bare id,
or `""`. Data and pictures of Discogs must not be kept for longer than six hours.
