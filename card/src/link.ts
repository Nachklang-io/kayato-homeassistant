/// The connection to the integration in Home Assistant: its state, and what hands do.
export interface Cut { at: number; title: string; secs: number }
export interface State {
  now: number; player: string | null; power: boolean; ready_at: number; input: number; speakers: boolean; volume: number; limit: number;
  lid: boolean; fast: boolean; cue_up: boolean; motor: boolean; act: 'none' | 'put' | 'turn' | 'off'; act_at: number;
  phase: 'rest' | 'lead' | 'play' | 'hand' | 'home'; at: number; stamp: number; runs: boolean; touch: number; hold: number | null;
  sound: 'off' | 'asked' | 'on' | 'failed'; delay: number | null; lead: number; note: string; note_at: number; side: number; cut: number;
  record: { uri: string; name: string; artist: string; size: number; rpm: number; sides: number; image: string | null } | null;
  groove: { secs: number; cuts: Cut[] } | null;
}
export interface Album { uri: string; name: string; artist: string; year: number | null; image: string | null }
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
      // the message that was quickest shows best how far the two clocks are apart
      this.ahead = [...this.ahead.slice(-19), s.now - Date.now() / 1000];
      this.state = s;
      news(s);
    }, { type: 'kayato/subscribe' }).then((stop) => { if (this.closed) void stop(); else this.stop = stop; }, () => failed(''));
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
  search(words: string): Promise<Album[]> { return this.hass.connection.sendMessagePromise({ type: 'kayato/search', words }); }
  players(): Promise<Player[]> { return this.hass.connection.sendMessagePromise({ type: 'kayato/players' }); }
  close(): void { this.closed = true; void this.stop?.().catch(() => undefined); }
}
