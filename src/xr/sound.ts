/** Spatial sound. The wind and fire are synthesised here; the guide's voice is a recorded file. */
export interface Sound {
  context: AudioContext; setOn(on: boolean): void; isOn(): boolean; listen(x: number, y: number, z: number, fx: number, fz: number): void;
  play(url: string, at: [number, number, number]): Promise<{ time(): number; stop(): void; ended: Promise<void> }>; dispose(): void;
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
  let current: AudioBufferSourceNode | null = null;
  return {
    context: c, isOn: () => on,
    setOn: value => { on = value; if (value) c.resume().catch(() => undefined); ambience.gain.linearRampToValueAtTime(value ? 0.55 : 0, c.currentTime + 0.6); },
    listen: (x, y, z, fx, fz) => {
      const l = c.listener;
      if (l.positionX) { l.positionX.value = x; l.positionY.value = y; l.positionZ.value = z; l.forwardX.value = fx; l.forwardY.value = 0; l.forwardZ.value = fz; }
      else { l.setPosition(x, y, z); l.setOrientation(fx, 0, fz, 0, 1, 0); }
    },
    play: async (url, at) => {
      current?.stop(); current = null;
      await c.resume();
      const response = await fetch(url); if (!response.ok) throw new Error('voice');
      const data = await c.decodeAudioData(await response.arrayBuffer());
      const s = c.createBufferSource(), g = c.createGain(); s.buffer = data; g.gain.value = 1.5; s.connect(g).connect(panner(at, 3)).connect(master);
      const began = c.currentTime + 0.05; s.start(began); current = s;
      return { time: () => c.currentTime - began, stop: () => { try { s.stop(); } catch { /* already stopped */ } }, ended: new Promise<void>(resolve => { s.onended = () => resolve(); }) };
    },
    dispose: () => { c.close().catch(() => undefined); },
  };
};
