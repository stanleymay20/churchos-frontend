import type { Sound } from '../xr/sound';

export type AudioStatus = 'off' | 'starting' | 'playing' | 'ready' | 'retry' | 'testing' | 'tested';
type Point = [number, number, number];
type Playback = Awaited<ReturnType<Sound['play']>>;

// Some mobile browsers interrupt the spatial context when the app loses focus.
// Keep one native player per visit, including the user-initiated test and retries.
export class Speech {
  private player = new Audio();
  private enabled = false;
  private paused = false;
  private native = window.matchMedia('(pointer: coarse)').matches;
  private generation = 0;
  private active = false;
  private last = '';
  private previousSession?: string;
  private session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
  constructor(private sample: string, private status: (s: AudioStatus) => void, private sound: () => Sound | null) {}
  isOn() { return this.enabled; }
  private requestPlayback() {
    try {
      if (this.session && this.previousSession === undefined) {
        this.previousSession = this.session.type;
        this.session.type = 'playback';
      }
    } catch { this.previousSession = undefined; } // optional browser feature
  }
  private restoreSession() {
    try {
      if (this.session && this.previousSession !== undefined && this.session.type === 'playback') this.session.type = this.previousSession;
    } catch { /* browser manages its own session */ }
    this.previousSession = undefined;
  }
  cancel() {
    this.generation++;
    this.active = false;
    this.player.onended = this.player.onerror = null;
    this.player.pause();
    this.sound()?.stopVoice();
  }
  enable(on: boolean) {
    this.cancel();
    this.enabled = on;
    if (on) this.requestPlayback(); else this.restoreSession();
    this.status(on ? 'starting' : 'off');
  }
  pause(on: boolean) {
    this.paused = on;
    if (on) this.player.pause();
    else if (this.enabled && this.active && this.player.paused && !this.player.ended) {
      const turn = this.generation;
      this.player.play().catch(() => { if (turn === this.generation) this.status('retry'); });
    }
  }
  test() {
    this.requestPlayback();
    this.native = true;
    return this.direct(this.sample, true).catch(() => undefined);
  }
  retry() {
    this.native = true;
    return this.direct(this.last || this.sample, false).catch(() => undefined);
  }
  private async direct(url: string, testing: boolean): Promise<Playback> {
    this.cancel();
    const turn = this.generation, a = this.player;
    this.active = true;
    this.status(testing ? 'testing' : 'starting');
    let finish!: () => void;
    const ended = new Promise<void>(resolve => { finish = resolve; });
    const fail = () => {
      if (turn !== this.generation) return;
      this.cancel();
      this.status('retry');
      finish();
    };
    a.onended = () => {
      if (turn !== this.generation) return;
      this.active = false;
      this.status(testing ? 'tested' : 'ready');
      finish();
    };
    a.onerror = fail;
    a.src = url;
    const timeout = window.setTimeout(fail, 6000);
    try {
      await a.play();
      if (turn !== this.generation) throw new Error('Cancelled');
      if (!testing) this.status('playing');
    } catch (error) {
      fail();
      throw error;
    } finally { clearTimeout(timeout); }
    return { time: () => a.currentTime, stop: () => { if (turn === this.generation) this.cancel(); }, ended };
  }
  async play(url: string, at: Point): Promise<Playback> {
    this.cancel();
    const turn = this.generation, spatial = this.sound();
    this.last = url;
    if (spatial && !this.native && spatial.context.state === 'running') {
      try {
        const playing = await spatial.play(url, at);
        if (turn !== this.generation) { playing.stop(); throw new Error('Cancelled'); }
        this.status('playing');
        playing.ended.then(() => { if (turn === this.generation) this.status('ready'); });
        return playing;
      } catch (error) {
        if (turn !== this.generation) throw error;
        this.native = true;
      }
    }
    if (this.paused || !this.enabled) throw new Error('Paused');
    return this.direct(url, false);
  }
  dispose() {
    this.cancel();
    this.restoreSession();
    this.player.removeAttribute('src');
    this.player.load();
  }
}
