import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { loadBody, Person } from '../people/person';
import { disposeTree } from '../xr/world';
import type { Speaker } from './questions';

// Repertory cast. A change of scene keeps the same performer.
const cast: Record<Speaker, [string,string,string]> = {
  noa: ['noa','#9b4935','#e7dfc9'], elon: ['elon','#394d55','#b59877'],
  gran: ['gran','#79493d','#d5d0ba'], neighbour: ['guide','#967a57','#e0ce9f'],
  moses: ['elder','#773f2a','#ddd2b0'], pharaoh: ['smith','#bb9236','#284663'],
  joseph: ['elon','#3f7572','#e1bf80'], david: ['elon','#914531','#c49b71'],
  saul: ['smith','#713953','#d59d55'], saulLater: ['smith','#713953','#d59d55'],
  peterEarly: ['guide','#356078','#d8c8a9'], peter: ['guide','#356078','#d8c8a9'],
  paul: ['elder','#6a5246','#ac9275']
};

// Device voices supply no phonemes. Estimate articulation only while a
// character utterance is actually playing. Never animate the study guide.
export type Performance = { text: string; started: number };
function articulation(words: string) {
  const cues: [number,string][] = [];
  let at = 0;
  for (const word of words.toLowerCase().split(/\s+/)) {
    const sounds = word.match(/[bmp]+|[ou]+|[aei]+|[fv]+|[^abefimopuv]+/g) || [];
    const start = at, duration = .19 + .041 * word.length;
    sounds.forEach((s,i) => cues.push([start + duration*i/sounds.length,
      /[bmp]/.test(s) ? 'A' : /[ou]/.test(s) ? 'E' : /[a]/.test(s) ? 'D' : /[ei]/.test(s) ? 'C' : /[fv]/.test(s) ? 'G' : 'B']));
    at += duration;
    if (/[.,?!]$/.test(word)) { cues.push([at,'X']); at += .18; }
  }
  cues.push([at,'X']);
  return cues;
}
export function Portrait({ speaker, speech }: {speaker: Speaker; speech?: Performance}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [actor, setActor] = useState<Person>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    const loader = new THREE.TextureLoader();
    const [model, tunic, scarf] = cast[speaker];
    setActor(undefined);
    const load = async () => {
      const [linenColor, linenNormal] = await Promise.all(['color','normal'].map(k => loader.loadAsync('/textures/linen_' + k + '.webp')));
      if (!alive) return;
      linenColor.colorSpace = THREE.SRGBColorSpace;
      const body = await loadBody(model,true,{linenColor,linenNormal});
      if (!alive) { disposeTree(body.scene); return; }
      setActor(new Person(body,{tunic, scarf, sash:'#824128'},1.3));
    };
    const timer = window.setTimeout(() => load().catch(() => { if (alive) setFailed(true); }), 180);
    return () => { alive = false; clearTimeout(timer); };
  },[speaker]);
  const renderer = useRef<THREE.WebGLRenderer>();
  useEffect(() => {
    try {
      const r = new THREE.WebGLRenderer({canvas: canvas.current!, alpha:true, antialias:true});
      r.setSize(200,224,false); renderer.current = r;
      return () => { r.dispose(); renderer.current = undefined; };
    } catch { setFailed(true); }
  },[]);
  useEffect(() => {
    if (!actor) return;
    return () => {
      actor.object.traverse(child => (child as THREE.SkinnedMesh).skeleton?.dispose());
      disposeTree(actor.object); renderer.current?.clear();
    };
  },[actor]);
  useEffect(() => {
    const r = renderer.current;
    if (!actor || !r) return;
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30,200/224,.05,4);
    const key = new THREE.DirectionalLight(0xffe6c6,2.4), rim = new THREE.DirectionalLight(0xffd692,2.2);
    key.position.set(-2,3,3); rim.position.set(2,1,-1);
    scene.add(actor.object,key,rim,new THREE.HemisphereLight(0xfff9f0,0xffd6b8,1.8));
    const head = actor.headAt();
    camera.position.set(.03,head.y,.94);
    camera.lookAt(0,head.y-.065,0); actor.gaze = camera.position;
    actor.act = speech ? 'talk' : 'rest';
    if (speech) actor.say(articulation(speech.text), () => (performance.now()-speech.started)/1000);
    else actor.say(null,null);
    let frame = 0, last = 0;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const render = (now: number) => {
      if (!reduced) frame = requestAnimationFrame(render);
      if (last && now-last < (speech ? 48 : 100)) return;
      actor.update(now/1000,Math.min(.1,(now-last)/1000)); last = now;
      r.render(scene,camera);
    };
    render(performance.now());
    return () => { cancelAnimationFrame(frame); };
  },[actor,speech]);
  return <canvas aria-hidden="true" ref={canvas} hidden={failed} data-portrait={actor ? 'ready' : 'loading'}
    className="h-[88px] w-[78px] shrink-0 rounded-2xl bg-gradient-to-br from-[#886a4e] to-[#30251f]"/>;
}
