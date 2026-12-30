/// The card's words.
const EN = {
  choose: 'Choose a record', search: 'Album or artist', nothing: 'Nothing found.', library: 'From your library', turn: 'Turn over', off: 'Take off', other: 'Choose another record', record: 'Record', side: 'Side',
  player: 'Plays on', none: 'Choose speakers', figures: 'Figures', heard: 'I hear it now', heard_help: 'Tap when the music really begins. The next start is then right by your ear.', ear: 'Correction by ear', reset: 'Reset',
  delay: 'Needle to sound', delay_help: '0 means: exactly where the groove begins', lead: 'Told ahead by', sound: 'Player', pictures: 'Pictures', size: 'Resolution', close: 'Close',
  s_off: 'silent', s_asked: 'has been asked', s_on: 'sounds', s_failed: 'does not answer',
  no_sound: 'The player does not sound.', no_load: 'Music Assistant could not load this side.', taken: 'Something else plays on these speakers. The arm goes back.', one_side: 'There is nothing on the other side.', no_record: 'There is no record on the platter.',
  no_webgl: 'This browser cannot draw the turntable: it needs WebGL 2.', off_line: 'KAYATO does not answer. Is the integration set up?', later: 'This control has no function in the prototype.', one_pair: 'There is only one pair of speakers, on A.', no_player: 'Choose speakers below first.',
  power_first: 'The amplifier is off.', other_input: 'The amplifier is not set to PHONO.',
  power: 'Power', volume: 'Volume', input: 'Input selector', speakers: 'Speakers', deck: 'Turntable', loading: 'Searching…',
};
export type Word = keyof typeof EN;
const DE: Record<Word, string> = {
  choose: 'Platte auswählen', search: 'Album oder Interpret', nothing: 'Nichts gefunden.', library: 'Aus deiner Bibliothek', turn: 'Umdrehen', off: 'Abnehmen', other: 'Andere Platte auswählen', record: 'Platte', side: 'Seite',
  player: 'Spielt auf', none: 'Lautsprecher wählen', figures: 'Messwerte', heard: 'Jetzt höre ich es', heard_help: 'Tippe, wenn die Musik wirklich beginnt. Der nächste Start stimmt dann nach deinem Gehör.', ear: 'Korrektur nach Gehör', reset: 'Zurücksetzen',
  delay: 'Nadel bis Ton', delay_help: '0 heißt: genau dort, wo die Rille beginnt', lead: 'Vorlauf', sound: 'Player', pictures: 'Bilder', size: 'Auflösung', close: 'Schließen',
  s_off: 'still', s_asked: 'ist beauftragt', s_on: 'spielt', s_failed: 'antwortet nicht',
  no_sound: 'Der Player gibt keinen Ton.', no_load: 'Music Assistant konnte diese Seite nicht laden.', taken: 'Auf diesen Lautsprechern läuft etwas anderes. Der Arm geht zurück.', one_side: 'Auf der anderen Seite ist nichts.', no_record: 'Es liegt keine Platte auf.',
  no_webgl: 'Dieser Browser kann den Plattenspieler nicht zeichnen: Er braucht WebGL 2.', off_line: 'KAYATO antwortet nicht. Ist die Integration eingerichtet?', later: 'Dieser Regler hat im Prototyp keine Funktion.', one_pair: 'Es gibt nur ein Lautsprecherpaar, an A.', no_player: 'Wähle zuerst unten die Lautsprecher.',
  power_first: 'Der Verstärker ist aus.', other_input: 'Der Verstärker steht nicht auf PHONO.',
  power: 'Ein/Aus', volume: 'Lautstärke', input: 'Eingangswahl', speakers: 'Lautsprecher', deck: 'Plattenspieler', loading: 'Suche läuft…',
};
export const word = (lang: string | undefined, w: Word): string => (lang?.startsWith('de') ? DE : EN)[w];
export const is_word = (w: string): w is Word => w in EN;
