import type { Object3D } from 'three';
import type { Person } from './person';

// Short, invented conversations. No player text or microphone data leaves the device.
export interface Exchange { speaker: string; text: string; question?: string }
const roles = {
  carrier: ['Basket carrier', 'Peace to you. I have my hands full today.', 'Where are you going?', 'Back to the tents. I can put this load down there.'],
  cook: ['Cook', 'Come closer. I am tending the fire.', 'How can I help?', 'Leave a little space around the fire for the pots.'],
  child: ['Child', 'Hello! I am playing near the tents.', 'Where is your family?', 'Close by. I can see our tent from here.'],
  elder: ['Older woman', 'Peace to you. I came to see the workers.', 'What brought you here?', 'I wanted to bring something I made with my hands.'],
  caller: ['Camp messenger', 'Please excuse me. I have a message to carry.', 'Where will you go?', 'Through the camp so the households can hear.'],
  neighbour: ['Neighbour', 'Peace to you, traveller.', 'Where are the workers?', 'Look for the shade cloth above the loom.'],
  gatherer: ['Neighbour', 'Good morning. Look at the ground near the tents.', 'What are you looking for?', 'The little flakes. We collect them before the day grows hot.'],
  rest: ['Neighbour', 'Peace to you. Today we rest.', 'What will you eat?', 'Our household set some bread aside yesterday.'],
  home: ['Neighbour', 'Peace to you. I am heading back to my tent.', 'What is happening there?', 'We are getting ready to eat together.'],
};
export type Role = keyof typeof roles;
export function personHit(hit: Object3D, people: { person: Person }[]) {
  for (let node: Object3D | null = hit; node; node = node.parent) {
    const current = node;
    const index = people.findIndex(c => c.person.object === current);
    if (index >= 0) return index;
  }
  return -1;
}

export class Neighbours {
  current: Exchange | null = null;
  private person: Person | null = null;
  private waiting: Person | null = null;
  private answer = '';
  private remaining = 0;
  private utterance?: SpeechSynthesisUtterance;
  private met = new WeakSet<Person>();
  constructor(private audible: () => boolean) {}
  begin(p: Person, role: Role) {
    this.end();
    const [speaker, greeting, question, answer] = roles[role];
    this.person = p;
    this.answer = answer;
    this.current = { speaker, text: this.met.has(p) ? 'Good to see you again.' : greeting, question };
    this.met.add(p);
    this.respond();
  }
  followUp() {
    if (!this.current?.question) return;
    this.current = { speaker: this.current.speaker, text: this.answer };
    this.respond();
  }
  private respond() {
    this.remaining = 12;
    if (this.person) this.person.nod = 0.8;
    this.quiet();
    if (!this.current || !this.audible() || !window.speechSynthesis) return;
    if (!window.SpeechSynthesisUtterance) return;
    const voice = window.speechSynthesis.getVoices().find(v => v.localService && /^en[-_]/.test(v.lang));
    if (!voice) return;
    const u = new SpeechSynthesisUtterance(this.current.text);
    u.voice = voice; u.lang = voice.lang;
    this.utterance = u;
    u.onend = u.onerror = () => { if (this.utterance === u) this.utterance = undefined; };
    window.speechSynthesis.speak(u);
  }
  quiet() {
    if (this.utterance) { this.utterance = undefined; window.speechSynthesis.cancel(); }
  }
  // Let a passer-by wait while the visitor approaches, then release them
  // immediately if the visitor stops or changes destination.
  waitFor(p: Person | null) {
    if (this.waiting) this.waiting.face = null;
    this.waiting = p;
  }
  tick(dt: number, x: number, z: number, walking: boolean) {
    if (!walking && this.waiting) this.waitFor(null);
    const target = this.waiting;
    if (target) { target.stop(); target.face = Math.atan2(x - target.x, z - target.z); }
    const p = this.person;
    if (!p) return;
    this.remaining -= dt;
    if (!p.object.visible || this.remaining <= 0 || p.distance(x, z) > 5) { this.end(); return; }
    p.stop(); p.face = Math.atan2(x - p.x, z - p.z);
  }
  holds(p: Person) { return this.person === p || this.waiting === p; }
  end() {
    this.quiet();
    if (this.person) this.person.face = null;
    this.current = null; this.person = null;
  }
}
