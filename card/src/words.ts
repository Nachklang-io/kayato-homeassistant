/// The card's words.
const EN = {
  choose: 'Choose a record', search: 'Album or artist', nothing: 'Nothing found.', library: 'From your library', turn: 'Turn over', off: 'Take off', other: 'Choose another record', record: 'Record', side: 'Side',
  player: 'Plays on', none: 'Choose speakers', figures: 'Figures', heard: 'I hear it now', heard_help: 'Tap when the music really begins. The next start is then right by your ear.', ear: 'Correction by ear', reset: 'Reset',
  delay: 'Needle to sound', delay_help: '0 means: exactly where the groove begins', lead: 'Told ahead by', sound: 'Player', pictures: 'Pictures', size: 'Resolution', close: 'Close',
  s_off: 'silent', s_asked: 'has been asked', s_on: 'sounds', s_failed: 'does not answer',
  no_sound: 'The player does not sound.', no_load: 'Music Assistant could not load this side.', taken: 'Something else plays on these speakers. The arm goes back.', one_side: 'There is nothing on the other side.', no_record: 'There is no record on the platter.',
  no_webgl: 'This browser cannot draw the turntable: it needs WebGL 2.', off_line: 'KAYATO does not answer. Is the integration set up?', no_player: 'Choose speakers first.',
  
  volume: 'Volume', loading: 'Searching…',
  menu: 'Record', look: 'Look at the sleeve', pressing: 'Pressing', colour: 'Vinyl colour', versions: 'pressings', versions_busy: 'Looking for pressings…', versions_short: 'Not every catalogue has answered. Open this again in a moment.', versions_none: 'No other pressing was found.',
  coloured_only: 'Coloured only', auto: 'Chosen automatically', own_cover: 'Cover of the music service', front_only: 'Front only', pick_comes: 'Your pressing is being fetched.', pick_auto: 'The pressing is chosen automatically again.',
  as_pressing: 'As the pressing', black: 'Black', through: 'Translucent', black_vinyl: 'Black vinyl', first: 'Colour', second: 'Second colour', l_plain: 'One colour', l_marble: 'Marbled', l_splatter: 'Splatter', l_halves: 'Halves', l_rays: 'Starburst', l_rings: 'Ring',
  c_Black: 'Black', c_White: 'White', c_Clear: 'Clear', c_Grey: 'Grey', c_Red: 'Red', c_Orange: 'Orange', c_Yellow: 'Yellow', c_Gold: 'Gold', c_Green: 'Green', c_Turquoise: 'Turquoise', c_Blue: 'Blue', c_Purple: 'Purple', c_Pink: 'Pink', c_Brown: 'Brown',
  settings: 'Settings', logo: 'Logo on the units', logo_choose: 'Choose your own logo…', logo_reset: 'KAYATO logo', logo_help: 'PNG, WebP, SVG or JPEG, best 1040 × 160 pixels with a clear ground. It appears on all cards.', no_picture: 'This picture cannot be read.',
  label: 'Label', print: 'Print the album\'s name on it', key_help: 'With your own free key for Discogs many more pressings and colours are found. Enter it under Settings, Devices & services, KAYATO, Configure.',
  start: 'Start', stop: 'Stop', previous: 'Back', next: 'Next', back: 'Back', lift: 'Arm lift', lid: 'Cover up', speed_33: '33⅓', speed_45: '45', tonearm: 'Tonearm', choose_short: 'Records',
  stand: 'Record stand', stand_empty: 'The stand is empty. Put a record on.', leaf_through: 'Flip through', view: 'Stand or carousel', put_on: 'Put on', picture: 'Picture',
  tone: 'Sound', t_bass: 'Bass', t_treble: 'Treble', t_balance: 'Balance', t_pitch: 'Pitch', t_noise: 'Crackle and noise', t_off: 'Off', left: 'left', right: 'right', middle: 'Middle', groove: 'The groove', needle: 'Hear the needle land',
  pitch_help: 'Pitch in semitones. The tempo stays the same.', tone_help: 'A change begins the music anew at the same place, which takes the speakers a moment. Soon after the needle is up they get their own settings back.',
  tone_failed: 'Music Assistant did not take over the tone.', noise_failed: 'Music Assistant could not add the noise.', noise_no_url: 'The noise needs the address of Home Assistant in your network: Settings, System, Network.',
  noise_method: 'These speakers get each title by itself. For the noise Music Assistant has to send them one continuous stream. This stays so, for other music too.', allow_noise: 'Switch over',
  full: 'Full screen', small: 'Leave full screen',
  favorites: 'Favorites', favor: 'Add to the favorites', unfavor: 'Remove from the favorites', only_favorites: 'Only favorites', no_favorites: 'No favorites here yet: the heart beside a record adds it.', search_favorites: 'Search in the favorites',
  by_hand: 'My order', by_up: 'A – Z', by_down: 'Z – A', forward: 'Further to the front', backward: 'Further to the back', k_album: 'Albums', k_playlist: 'Playlists', k_track: 'Songs', find_album: 'Search for an album or an artist', find_playlist: 'Search for a playlist', find_track: 'Search for a song',
};
export type Word = keyof typeof EN;
const DE: Record<Word, string> = {
  choose: 'Platte auswählen', search: 'Album oder Interpret', nothing: 'Nichts gefunden.', library: 'Aus deiner Bibliothek', turn: 'Umdrehen', off: 'Abnehmen', other: 'Andere Platte auswählen', record: 'Platte', side: 'Seite',
  player: 'Spielt auf', none: 'Lautsprecher wählen', figures: 'Messwerte', heard: 'Jetzt höre ich es', heard_help: 'Tippe, wenn die Musik wirklich beginnt. Der nächste Start stimmt dann nach deinem Gehör.', ear: 'Korrektur nach Gehör', reset: 'Zurücksetzen',
  delay: 'Nadel bis Ton', delay_help: '0 heißt: genau dort, wo die Rille beginnt', lead: 'Vorlauf', sound: 'Player', pictures: 'Bilder', size: 'Auflösung', close: 'Schließen',
  s_off: 'still', s_asked: 'ist beauftragt', s_on: 'spielt', s_failed: 'antwortet nicht',
  no_sound: 'Der Player gibt keinen Ton.', no_load: 'Music Assistant konnte diese Seite nicht laden.', taken: 'Auf diesen Lautsprechern läuft etwas anderes. Der Arm geht zurück.', one_side: 'Auf der anderen Seite ist nichts.', no_record: 'Es liegt keine Platte auf.',
  no_webgl: 'Dieser Browser kann den Plattenspieler nicht zeichnen: Er braucht WebGL 2.', off_line: 'KAYATO antwortet nicht. Ist die Integration eingerichtet?', no_player: 'Wähle zuerst die Lautsprecher.',
  
  volume: 'Lautstärke', loading: 'Suche läuft…',
  menu: 'Platte', look: 'Hülle ansehen', pressing: 'Pressung', colour: 'Vinylfarbe', versions: 'Pressungen', versions_busy: 'Suche Pressungen…', versions_short: 'Nicht jeder Katalog hat geantwortet. Öffne das gleich noch einmal.', versions_none: 'Es wurde keine andere Pressung gefunden.',
  coloured_only: 'Nur farbige', auto: 'Automatisch gewählt', own_cover: 'Cover des Musikdienstes', front_only: 'Nur Vorderseite', pick_comes: 'Deine Pressung wird geholt.', pick_auto: 'Die Pressung wird wieder automatisch gewählt.',
  as_pressing: 'Wie die Pressung', black: 'Schwarz', through: 'Durchscheinend', black_vinyl: 'Schwarzes Vinyl', first: 'Farbe', second: 'Zweite Farbe', l_plain: 'Eine Farbe', l_marble: 'Marmoriert', l_splatter: 'Splatter', l_halves: 'Hälften', l_rays: 'Strahlen', l_rings: 'Ring',
  c_Black: 'Schwarz', c_White: 'Weiß', c_Clear: 'Klar', c_Grey: 'Grau', c_Red: 'Rot', c_Orange: 'Orange', c_Yellow: 'Gelb', c_Gold: 'Gold', c_Green: 'Grün', c_Turquoise: 'Türkis', c_Blue: 'Blau', c_Purple: 'Lila', c_Pink: 'Rosa', c_Brown: 'Braun',
  settings: 'Einstellungen', logo: 'Logo auf den Geräten', logo_choose: 'Eigenes Logo wählen…', logo_reset: 'KAYATO-Logo', logo_help: 'PNG, WebP, SVG oder JPEG, am besten 1040 × 160 Pixel mit durchsichtigem Grund. Es erscheint auf allen Karten.', no_picture: 'Dieses Bild lässt sich nicht lesen.',
  label: 'Etikett', print: 'Den Namen des Albums aufdrucken', key_help: 'Mit deinem eigenen, kostenlosen Schlüssel für Discogs werden viel mehr Pressungen und Farben gefunden. Trage ihn unter Einstellungen, Geräte & Dienste, KAYATO, Konfigurieren ein.',
  start: 'Start', stop: 'Stopp', previous: 'Zurück', next: 'Weiter', back: 'Zurück', lift: 'Tonarmlift', lid: 'Haube auf', speed_33: '33⅓', speed_45: '45', tonearm: 'Tonarm', choose_short: 'Platten',
  stand: 'Plattenständer', stand_empty: 'Der Ständer ist leer. Lege eine Platte auf.', leaf_through: 'Blättern', view: 'Ständer oder Karussell', put_on: 'Auflegen', picture: 'Bild',
  tone: 'Klang', t_bass: 'Bass', t_treble: 'Höhen', t_balance: 'Balance', t_pitch: 'Tonhöhe', t_noise: 'Knistern, Rauschen', t_off: 'Aus', left: 'links', right: 'rechts', middle: 'Mitte', groove: 'Die Rille', needle: 'Aufsetzen der Nadel hören',
  pitch_help: 'Tonhöhe in Halbtönen. Das Tempo bleibt gleich.', tone_help: 'Nach einer Änderung setzt die Musik an derselben Stelle neu ein, das braucht bei den Lautsprechern einen Moment. Liegt der Arm wieder auf seiner Stütze, bekommen sie ihre eigenen Einstellungen zurück.',
  tone_failed: 'Music Assistant hat den Klang nicht übernommen.', noise_failed: 'Music Assistant konnte das Geräusch nicht beimischen.', noise_no_url: 'Für das Geräusch muss die Adresse von Home Assistant im Heimnetz bekannt sein: Einstellungen, System, Netzwerk.',
  noise_method: 'Diese Lautsprecher bekommen jeden Titel einzeln. Für das Geräusch muss Music Assistant ihnen einen durchgehenden Stream senden. Das bleibt so, auch für andere Musik.', allow_noise: 'Umstellen',
  full: 'Vollbild', small: 'Vollbild verlassen',
  favorites: 'Favoriten', favor: 'Zu den Favoriten', unfavor: 'Aus den Favoriten entfernen', only_favorites: 'Nur Favoriten', no_favorites: 'Hier sind noch keine Favoriten: Das Herz neben einer Platte fügt sie hinzu.', search_favorites: 'In den Favoriten suchen',
  by_hand: 'Meine Reihenfolge', by_up: 'A – Z', by_down: 'Z – A', forward: 'Weiter nach vorn', backward: 'Weiter nach hinten', k_album: 'Alben', k_playlist: 'Playlists', k_track: 'Lieder', find_album: 'Album oder Künstler suchen', find_playlist: 'Playlist suchen', find_track: 'Lied suchen',
};
export const word = (lang: string | undefined, w: Word): string => (lang?.startsWith('de') ? DE : EN)[w];
export const is_word = (w: string): w is Word => w in EN;
