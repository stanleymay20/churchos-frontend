/** Spatial sound. The wind and fire are synthesised here; the guide's voice is a recorded file. */
export interface Sound {
  stopVoice(): void; context: AudioContext; setOn(on: boolean): void; isOn(): boolean; listen(x: number, y: number, z: number, fx: number, fz: number): void;
  play(url: string, at: [number, number, number]): Promise<{ time(): number; stop(): void; ended: Promise<void> }>; dispose(): void;
  /** A short sound at a place: a foot on sand, a hammer, wood set down, cloth. */
  tap(kind: 'step' | 'hammer' | 'wood' | 'cloth' | 'goat', at: [number, number, number], loud?: number): void;
  /** A steady sound that can be turned up and down, such as a spindle. */
  /** Lowers wind, fire and spindle while someone speaks. */
  duck(down: boolean): void;
  whirr(at: [number, number, number]): (level: number) => void;
}
export const createSound = (fire: [number, number, number]): Sound | null => {
  const Context = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Context) return null;
  const c = new Context(), master = c.createGain(), ambience = c.createGain();
  ambience.gain.value = 0; ambience.connect(master); master.connect(c.destination);
  let on = false;
  const panner = (p: [number, number, number], reference: number) => {
    const n = c.createPanner(); n.panningModel = 'HRTF'; n.distanceModel = 'inverse'; n.refDistance = reference; n.rolloffFactor = 1.4;
    n.positionX.value = p[0]; n.positionY.value = p[1]; n.positionZ.value = p[2]; return n;
  };
  const buffer = (seconds: number, fill: (d: Float32Array) => void) => { const b = c.createBuffer(1, c.sampleRate * seconds, c.sampleRate); fill(b.getChannelData(0)); return b; };
  const loop = (b: AudioBuffer) => { const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.start(); return s; };
  // Wind: filtered noise with a slow swell
  const wind = loop(buffer(9, d => { let a = 0; for (let i = 0; i < d.length; i++) { a = a * 0.985 + (Math.random() * 2 - 1) * 0.12; d[i] = a * Math.min(1, i / 9000, (d.length - i) / 9000); } }));
  const band = c.createBiquadFilter(); band.type = 'bandpass'; band.frequency.value = 320; band.Q.value = 0.6; const windGain = c.createGain(); windGain.gain.value = 0.5;
  const swell = c.createOscillator(), depth = c.createGain(); swell.frequency.value = 0.07; depth.gain.value = 0.28; swell.connect(depth).connect(windGain.gain); swell.start();
  wind.connect(band).connect(windGain).connect(ambience);
  // Fire: a low rumble with crackles, placed at the altar
  const fireSource = loop(buffer(7, d => {
    let a = 0; for (let i = 0; i < d.length; i++) { a = a * 0.95 + (Math.random() * 2 - 1) * 0.05; d[i] = a * 0.7; }
    for (let k = 0; k < 120; k++) { const s = Math.floor(Math.random() * (d.length - 2600)), v = Math.random() ** 2 * 0.8, n = 250 + Math.random() * 1600; for (let i = 0; i < n; i++) d[s + i] += (Math.random() * 2 - 1) * v * Math.exp((-i / n) * 6); }
  }));
  const fireGain = c.createGain(); fireGain.gain.value = 0.9; fireSource.connect(fireGain).connect(panner(fire, 2.2)).connect(ambience);
  const hiss = buffer(1, d => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; });
  let current: AudioBufferSourceNode | null = null;
  let generation = 0;
  const stopVoice = () => { generation++; current?.stop(); current = null; };
  return {
    stopVoice, context: c, isOn: () => on,
    duck: down => { if (on) ambience.gain.setTargetAtTime(down ? 0.26 : 0.55, c.currentTime, 0.25); },
    setOn: value => { on = value; master.gain.value = value ? 1 : 0; if (!value) stopVoice(); if (value) c.resume().catch(() => undefined); ambience.gain.linearRampToValueAtTime(value ? 0.55 : 0, c.currentTime + 0.6); },
    listen: (x, y, z, fx, fz) => {
      const l = c.listener;
      if (l.positionX) { l.positionX.value = x; l.positionY.value = y; l.positionZ.value = z; l.forwardX.value = fx; l.forwardY.value = 0; l.forwardZ.value = fz; }
      else { l.setPosition(x, y, z); l.setOrientation(fx, 0, fz, 0, 1, 0); }
    },
    play: async (url, at) => {
      stopVoice();
      const turn = generation, request = new AbortController();
      const timer = window.setTimeout(() => request.abort(), 4000);
      let data: AudioBuffer;
      try {
        const response = await fetch(url, { signal: request.signal });
        if (!response.ok) throw new Error('voice');
        data = await c.decodeAudioData(await response.arrayBuffer());
      } finally { clearTimeout(timer); }
      if (turn !== generation || !on || c.state !== 'running') throw new Error('Voice interrupted');
      const s = c.createBufferSource(), g = c.createGain(); s.buffer = data; g.gain.value = 1.5; s.connect(g).connect(panner(at, 3)).connect(master);
      const began = c.currentTime + 0.05; s.start(began); current = s;
      return { time: () => c.currentTime - began, stop: () => { try { s.stop(); } catch { /* already stopped */ } }, ended: new Promise<void>(resolve => { s.onended = () => resolve(); }) };
    },
    tap: (kind, at, loud = 1) => {
      if (!on || c.state !== 'running') return;
      const now = c.currentTime, out = panner(at, 1.6), g = c.createGain(); g.connect(out).connect(master);
      if (kind === 'hammer') {
        [[1870, 0.30, 0.5], [2790, 0.18, 0.35], [4230, 0.08, 0.2]].forEach(([f, v, len]) => { const o = c.createOscillator(), a = c.createGain(); o.frequency.value = f * (0.985 + Math.random() * 0.03); a.gain.setValueAtTime(v * loud * 0.5, now); a.gain.exponentialRampToValueAtTime(0.0004, now + len); o.connect(a).connect(g); o.start(now); o.stop(now + len); });
      }
      if (kind === 'goat') { // a short, wavering bleat
        const o = c.createOscillator(), w = c.createOscillator(), d = c.createGain(), b = c.createBiquadFilter(), a = c.createGain(), len = 0.55 + Math.random() * 0.25; o.type = 'sawtooth'; o.frequency.setValueAtTime(430, now); o.frequency.linearRampToValueAtTime(355, now + len); w.frequency.value = 17; d.gain.value = 0.45; b.type = 'bandpass'; b.frequency.value = 1150; b.Q.value = 1.3;
        a.gain.setValueAtTime(0.0001, now); a.gain.exponentialRampToValueAtTime(0.35 * loud, now + 0.05); a.gain.exponentialRampToValueAtTime(0.0004, now + len); const wobble = c.createGain(); wobble.gain.value = 0.6; w.connect(d).connect(wobble.gain); o.connect(b).connect(wobble).connect(a).connect(g); [o, w].forEach(x => { x.start(now); x.stop(now + len); }); o.onended = () => { g.disconnect(); out.disconnect(); }; return;
      }
      const n = c.createBufferSource(), f = c.createBiquadFilter(), a = c.createGain(), shape = { step: [620, 0.13, 0.5], hammer: [2400, 0.03, 0.6], wood: [330, 0.09, 1.1], cloth: [1500, 0.34, 0.16] }[kind];
      n.buffer = hiss; f.type = kind === 'cloth' ? 'highpass' : 'lowpass'; f.frequency.value = shape[0] * (0.85 + Math.random() * 0.3); a.gain.setValueAtTime(0.0001, now); a.gain.exponentialRampToValueAtTime(shape[2] * loud, now + shape[1] * 0.18); a.gain.exponentialRampToValueAtTime(0.0004, now + shape[1]);
      n.connect(f).connect(a).connect(g); n.start(now, Math.random() * 0.8); n.stop(now + shape[1] + 0.02); n.onended = () => { g.disconnect(); out.disconnect(); };
    },
    whirr: at => {
      const s = loop(hiss), f = c.createBiquadFilter(), g = c.createGain(), l = c.createOscillator(), d = c.createGain(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 5; g.gain.value = 0; l.frequency.value = 6.4; d.gain.value = 260; l.connect(d).connect(f.frequency); l.start();
      s.connect(f).connect(g).connect(panner(at, 1.2)).connect(ambience); return level => { g.gain.setTargetAtTime(level * 0.35, c.currentTime, 0.15); };
    },
    dispose: () => { stopVoice(); c.close().catch(() => undefined); },
  };
};
