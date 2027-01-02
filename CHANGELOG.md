# Changelog

## 0.17.1

- My files: when the settings of the card ask for this list, it is there even without a source for it in Music Assistant, and says
  what is missing. Before, it was left out without a word.
- The list appears by itself as soon as Music Assistant has such a source, and the library and the files are read again when Music
  Assistant has found new albums.
- The chosen list is always in sight in a narrow card, and long messages are no longer cut off.
- More servers count as sources of your own files: WebDAV, iBroadcast, FeiNiu Music.

## 0.17.0

- My files: the covers card has a list of its own for albums that Music Assistant reads from a folder or from a server of yours. Title,
  artist, year, order, discs and covers come from the tags of the files.
- Titles without a number in their tags are pressed by their names, and no longer in any order.
- The library shows up to 5000 albums instead of 500.
- Other KAYATO apps recognise the same files by artist and album, so that favorites and choices hold for them as well.

## 0.16.1

- Coloured vinyl has the same pattern in every KAYATO app. Marbled and splattered records of Spotify albums look a little
  different than before for it.
- docs/sync.md says how another app can show and steer the turntable while it plays.

## 0.16.0

- Home Assistant keeps KAYATO's apps in step: favorites with their order, the records played last, and what you have chosen for an
  album (pressing, colour, label pictures) are the same in every KAYATO app that is connected. The newest change counts. What is
  on the turntable, the speakers and the sound stay each app's own. docs/sync.md describes it for other apps.
- The same album counts as one favorite, no matter whether it comes from the library or straight from Spotify.
- The key for the title before is as dark as the others on the control card.

## 0.15.1

- Your own logo can be read on the front strip of the turntable, too: a logo with an outline round its letters, or one on a
  ground of many shades, was a golden blot there.

## 0.15.0

- 3D on the full screen: turn the turntable with a finger in every direction, two fingers roll it and make it larger. Or let it
  turn by itself: to the left, to the right, or at random round all axes, at a speed of your choice. It goes on playing
  meanwhile, and a key opens and closes the cover. Its back and its underside are there now too.
- Backgrounds for the full screen: plain, the four designs of the record stand, the cover of the record that is on, or your own
  picture; cover and own picture also out of focus. The background is mirrored in the cover and in metal.
- On the full screen the keys go after five seconds, and only the turntable stays. A tap beside it brings them back.

## 0.14.0

- The turntable's case has the shape of the real one, measured from photos: ends that lean out towards the bottom, an edge cut back at 45 degrees, a base that narrows downwards, and a lower dust cover whose walls lean in.
- A double click or double tap on a sleeve puts its record on, in every view and list; beside the sleeves it changes the view as before.
- "Label picture" shows its keys at once; further pictures come when the catalogues have answered.
- A page that was open during an update says that it still has the older cards, and reloads at a touch.
- No more error on an iPad while a page with the turntable is laid out.

## 0.12.0

- Every record can wear its picture on the whole of it, as a picture disc does, or in the middle only: touch the record, then "Label picture". Without a choice the pressing decides. Front and back of the sleeve can now be chosen for every record.

## 0.11.0

- The picture on the record can be chosen for each side: touch the record, then "Label picture". There are all labels that the Cover Art Archive and Discogs have of your pressing, a printed one, and for picture discs the front and the back of the sleeve. The choice is remembered with the album; another pressing begins anew.

## 0.10.0

- In full screen the key (i) tells how large a picture is at its source in pixels, where it comes from, and which version of it is seen.
- Where there are several versions of the front or the back, other scans, Discogs' picture or the cover of the music service, a stroke up or down changes between them.

## 0.9.0

- In full screen covers are shown as they were scanned, as far as the Cover Art Archive has them: with up to 3600 pixels small print can be read.
- My records: where MusicBrainz knows your pressing by its number at Discogs, these scans are taken instead of Discogs' pictures of 600 pixels.

## 0.8.0

- The four designs look like photographs: crates, shelf and rooms are now pictures from a light simulation, and the sleeves stand in their light, with the shadows and reflections that belong to it.
- My records: all pictures of your pressing at Discogs can be seen, in full screen by swiping and in the stand by turning the sleeve over. They are fetched when a record is looked at.

## 0.7.0

- My records: the covers card shows the vinyl of your Discogs collection, once a key is entered and the collection is switched on in the options. A record is put on in exactly the pressing that you own.
- A record stand with a real crate, sleeves with spines and shadows, and records that fall when you flip through them.
- A third view beside stand and carousel: the album flow, with the titles on the back of the front sleeve.
- Four designs for all views: black and gold, record shop, walnut and light acrylic.
- Long lists can be searched and sorted, and letters jump to a place. List, order, view and design are remembered.

## 0.6.0

- Sound: bass, treble, balance and pitch, as a dialog on the turntable and the control card and as entities.
- Crackle and noise of the groove under the music, as loud as you like, and the sound of the needle when it lands. Both are made here and mixed in by Music Assistant; no add-on is needed.
- The speakers get their own settings back soon after the needle is up.

## 0.5.2

- Touching the turntable opens its dialogs and leaves them open: the same touch no longer hits them again.
- No more error in the log when a card is left while news is on its way.

## 0.5.1

- The print on the turntable is right after an update: browsers kept the old one, with YT SEARCH where FAVORITES is.
- A sleeve on the whole screen can be made larger and smaller with two fingers.
- On iPad and iPhone the turntable's full screen has one closing key, that of the system.

## 0.5.0

- One sleeve on the whole screen: a stroke to the side brings its front, back and further pictures, a double tap brings it nearer. It takes the place of the record stand's full screen.
- Full screen for the turntable.

## 0.4.0

- Full screen for the record stand and the carousel, also in the app and on the iPhone.

## 0.3.0

- Favorites: albums, playlists and songs, in your own order or by the alphabet, on all cards and as entities.
- Playlists and single songs can be put on as records.
- One key, FAVORITES, in place of LYRICS, YT SEARCH, TITLE, COVERS and NOISE.

## 0.2.0

- The turntable alone; the amplifier and the action `kayato.power` are gone.
- Real pressings: sides, labels, sleeves, coloured vinyl and picture discs from MusicBrainz, the Cover Art Archive and Discogs.
- New cards: the controls, and a record stand that a double click turns into a carousel.
- Every control is an entity. The logo can be replaced.

## 0.1.0

- First prototype.
