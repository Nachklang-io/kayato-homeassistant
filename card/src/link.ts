import type { Dye } from './ink';
/// The connection to the integration in Home Assistant: its state, and what hands do.
export interface Cut { uri: string; favorite: boolean; at: number; title: string; secs: number }
export interface State {
  now: number; player: string | null; print: boolean; logo: string | null; backdrop?: string | null; shelf: number; favorites: number; volume: number; limit: number;
  lid: boolean; fast: boolean; cue_up: boolean; motor: boolean; act: 'none' | 'put' | 'turn' | 'off'; act_at: number;
  phase: 'rest' | 'lead' | 'play' | 'hand' | 'home'; at: number; stamp: number; runs: boolean; touch: number; hold: number | null;
  sound: 'off' | 'asked' | 'on' | 'failed'; delay: number | null; lead: number; note: string; note_at: number; side: number; cut: number;
  record: { uri: string; name: string; artist: string; size: number; rpm: number; sides: number; image: string | null; favorite: boolean } & Worn | null;
  groove: { secs: number; cuts: Cut[] } | null;
  tone: Tone; trouble: string;
  /// The version of the integration; a page that was open during an update still has the older cards.
  version?: string;
  /// Music Assistant has a source with the user's own files.
  files?: boolean;
  /// How often the library has changed.
  albums?: number;
  /// The user's records at Discogs: whether they are shown, how often the list has changed, and when it was read.
  collection: { on: boolean; rev: number; busy: boolean; at: number | null; trouble: string };
}
/// How the record sounds: decibels, per cent, semitones.
export interface Tone { bass: number; treble: number; balance: number; pitch: number; noise: number; needle: boolean }
/// What is known of the record's pressing: the labels of both sides, the vinyl, the pictures of its sleeve.
export interface Worn { labels: (string | null)[]; ink: Dye | null; dye: string; own_dye: boolean; pick: string; busy: boolean; pages: string[]; discogs?: string }
/// A sleeve in the record stand.
/// One version of a picture, and how large it is at its source.
export interface Take { src: string; from: 'archive' | 'discogs' | 'music' }
/// The pictures that can be on a record: what lies on each side, and what there is to choose from.
export interface Prints { short: boolean; busy: boolean; /** of each record: the picture covers all of it */ whole: boolean[]; sides: { pick: string; auto: string | null; disc: string | null }[]; list: { id: string; from: 'archive' | 'discogs' | 'cover' | 'back' | 'printed'; image: string | null; disc: string | null }[] }
export interface Measure { width: number; height: number; original: boolean }
export interface Sleeve { uri: string; name: string; artist: string; year: number | null; size: number; pages: string[]; pick: string; discogs: string; busy: boolean; played: boolean; favorite: boolean; /** the front as a small picture */ small?: string | null;
  /// A record of the collection: its number at Discogs, its colour or edition, its album in Music Assistant, or why there is none.
  id?: string; note?: string; match?: string; missing?: boolean; unsure?: boolean }
export type List = 'played' | 'favorites' | 'collection' | 'library' | 'files';
export interface Title { side: string; title: string; secs: number }
export interface Version { id: string; note: string; image: string | null; fits: boolean; dye: Dye | null }
export interface Versions { end: boolean; short: boolean; pick: string; auto: string | null; own: string | null; list: Version[] }
export interface Mix { look: string; first: string; second: string; through: boolean }
export interface Album { uri: string; name: string; artist: string; year: number | null; image: string | null }
export type Kind = 'album' | 'playlist' | 'track';
export type Order = 'hand' | 'up' | 'down';
export interface Favorites { by: Order; list: (Album & { kind: Kind })[] }
export const kind_of = (uri: string): Kind => (/^[^:/]+:\/\/(playlist|track)\//.exec(uri)?.[1] ?? 'album') as Kind;
export interface Player { id: string; name: string; there: boolean }
export interface Hass {
  language?: string;
  locale?: { language?: string };
  hassUrl?(path: string): string;
  connection: { subscribeMessage<T>(got: (m: T) => void, message: object): Promise<() => Promise<void>>; sendMessagePromise<T>(message: object): Promise<T> };
}

export class Link {
  state: State | null = null;
  private stop: (() => Promise<void>) | null = null;
  private ahead: number[] = [];
  private closed = false;
  constructor(readonly hass: Hass, private readonly news: (s: State) => void, private readonly failed: (why: string) => void) {
    hass.connection.subscribeMessage<State>((s) => {
      // what was under way when the card was put away finds nobody
      if (this.closed) return;
      // the message that was quickest shows best how far the two clocks are apart
      this.ahead = [...this.ahead.slice(-19), s.now - Date.now() / 1000];
      this.state = s;
      news(s);
    }, { type: 'kayato/subscribe' }).then((stop) => { if (this.closed) void stop(); else this.stop = stop; }, () => { if (!this.closed) failed(''); });
  }
  /// The time in Home Assistant, in seconds.
  now(): number { return Date.now() / 1000 + (this.ahead.length ? Math.max(...this.ahead) : 0); }
  /// Second of the side under the needle.
  place(): number {
    const s = this.state;
    if (!s) return 0;
    const at = s.runs ? s.at + Math.max(0, this.now() - s.stamp) : s.at;
    return s.hold === null ? at : Math.min(at, s.hold);
  }
  do(what: string, value?: unknown): void {
    this.hass.connection.sendMessagePromise({ type: 'kayato/do', what, ...(value === undefined ? {} : { value }) }).catch((e) => this.failed(e?.message ?? ''));
  }
  search(words: string, kind: Kind): Promise<Album[]> { return this.hass.connection.sendMessagePromise({ type: 'kayato/search', words, kind }); }
  favorites(): Promise<Favorites> { return this.hass.connection.sendMessagePromise({ type: 'kayato/favorites' }); }
  favor(uri: string, on: boolean): void { this.do('favorite', { uri, on }); }
  players(): Promise<Player[]> { return this.hass.connection.sendMessagePromise({ type: 'kayato/players' }); }
  stand(list: List): Promise<Sleeve[]> { return this.hass.connection.sendMessagePromise({ type: 'kayato/stand', list }); }
  pages(id: string, scans = false): Promise<string[]> { return this.hass.connection.sendMessagePromise({ type: 'kayato/pages', release: id, scans }); }
  /// For each picture of a sleeve all versions of it.
  takes(uri: string): Promise<Take[][]> { return this.hass.connection.sendMessagePromise({ type: 'kayato/takes', uri }); }
  prints(uri: string, quick = false): Promise<Prints> { return this.hass.connection.sendMessagePromise({ type: 'kayato/prints', uri, quick }); }
  measure(key: string): Promise<Measure | null> { return this.hass.connection.sendMessagePromise({ type: 'kayato/measure', key }); }
  titles(uri: string): Promise<Title[]> { return this.hass.connection.sendMessagePromise({ type: 'kayato/titles', uri }); }
  /// Puts a record of the collection on. When it is not sure which album it is, what was found comes back.
  lay(id: string): Promise<{ ask?: Album[] }> { return this.hass.connection.sendMessagePromise({ type: 'kayato/lay', release: id }); }
  /// Looks whether there is music for a record of the collection.
  look_for(id: string): Promise<{ ask?: Album[] }> { return this.hass.connection.sendMessagePromise({ type: 'kayato/match', release: id }); }
  /// This album it is; empty: there is none.
  matched(id: string, uri: string): Promise<unknown> { return this.hass.connection.sendMessagePromise({ type: 'kayato/matched', release: id, uri }); }
  /// The pressings of an album, more with every message. Gives what ends it.
  versions(uri: string, got: (v: Versions) => void): () => void {
    let left = false, stop: (() => Promise<void>) | null = null;
    this.hass.connection.subscribeMessage<Versions>((v) => { if (!left) got(v); }, { type: 'kayato/versions', uri }).then((s) => { if (left) void s(); else stop = s; }, (e) => this.failed(e?.message ?? ''));
    return () => { left = true; void stop?.().catch(() => undefined); };
  }
  backdrop(jpg: string | null): Promise<void> { return this.hass.connection.sendMessagePromise({ type: 'kayato/backdrop', jpg }); }
  logo(png: string | null): Promise<void> { return this.hass.connection.sendMessagePromise({ type: 'kayato/logo', png }); }
  close(): void { this.closed = true; void this.stop?.().catch(() => undefined); }
}
