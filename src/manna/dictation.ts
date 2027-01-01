import { useCallback, useEffect, useRef, useState } from 'react';

// Standard and Safari-prefixed Web Speech APIs. No separate audio stream,
// audio file or automatic restart. Only the visitor can start a new turn.
type Recognizer = {
  lang: string; continuous: boolean; interimResults: boolean; processLocally?: boolean;
  onstart(): void; onend(): void; onerror(e: { error: string }): void;
  onresult(e: { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }): void;
  start(): void; stop(): void; abort(): void;
};
type Constructor = new () => Recognizer;
const browser = window as Window & { SpeechRecognition?: Constructor; webkitSpeechRecognition?: Constructor };
const fallback = 'Type instead or use the mic on your keyboard.';
const errors: Record<string, string> = {
  'audio-capture': 'The microphone is unavailable. Check that another app isn’t using it.',
  'not-allowed': 'Microphone or speech permission was denied. Check your browser settings.',
  'service-not-allowed': 'Your browser has disabled speech recognition.',
  'network': 'The speech service could not connect.',
  'language-not-supported': 'English speech recognition is unavailable in this mode.',
  'no-speech': 'No speech was detected.',
  'aborted': 'Listening was interrupted.'
};
type Stage = 'idle' | 'confirm' | 'starting' | 'listening' | 'finishing' | 'review' | 'error';
export function useDictation(onText: (s: string) => void) {
  const [stage, setStage] = useState<Stage>('idle');
  const [message, show] = useState('');
  const [preview, draft] = useState('');
  const [localOption, offer] = useState(false);
  const [local, requireLocal] = useState(false);
  const open = useRef<Recognizer | null>(null);
  const timer = useRef<number>();
  const active = ['starting','listening','finishing'].includes(stage);
  const close = useCallback(() => {
    window.clearTimeout(timer.current);
    const rec = open.current;
    open.current = null;
    if (rec) { try { rec.abort(); } catch { /* the engine has already stopped */ } }
  }, []);
  const cancel = useCallback(() => {
    close(); setStage('idle'); show(''); draft('');
  }, [close]);
  useEffect(() => {
    const hidden = () => { if (document.hidden) cancel(); };
    document.addEventListener('visibilitychange', hidden);
    window.addEventListener('pagehide', cancel);
    return () => {
      document.removeEventListener('visibilitychange', hidden);
      window.removeEventListener('pagehide', cancel);
      close();
    };
  }, [cancel, close]);
  const fail = (why: string) => {
    close(); draft(''); setStage('error'); show(why + ' ' + fallback);
  };
  function prepare() {
    cancel();
    const API = browser.SpeechRecognition || browser.webkitSpeechRecognition;
    if (!window.isSecureContext || !API) return fail('This browser can’t transcribe speech here.');
    const supported = 'processLocally' in API.prototype;
    offer(supported); requireLocal(supported);
    setStage('confirm');
  }
  function finish() {
    const rec = open.current;
    if (!rec) return;
    window.clearTimeout(timer.current);
    setStage('finishing');
    timer.current = window.setTimeout(() => {
      if (open.current === rec) fail('No final transcript arrived. Try again.');
    }, 5000);
    try { rec.stop(); } catch { fail('Speech recognition stopped unexpectedly.'); }
  }
  function start() {
    if (stage !== 'confirm' || open.current || document.hidden) return;
    const API = browser.SpeechRecognition || browser.webkitSpeechRecognition;
    if (!API) return fail('Your browser doesn’t support speech recognition.');
    try {
      const rec = new API();
      open.current = rec;
      rec.lang = /^en[-_]/i.test(navigator.language) ? navigator.language : 'en-GB';
      rec.continuous = false; rec.interimResults = true;
      if (local) {
        rec.processLocally = true;
        if (!rec.processLocally) return fail('On-device recognition is unavailable.');
      }
      let final = '';
      rec.onstart = () => {
        if (open.current !== rec) return;
        window.clearTimeout(timer.current); setStage('listening');
        timer.current = window.setTimeout(() => { if (open.current === rec) finish(); }, 30000);
      };
      rec.onerror = e => {
        if (open.current === rec) fail(errors[e.error] || 'Speech recognition failed.');
      };
      rec.onresult = e => {
        if (open.current !== rec) return;
        const rows = Array.from(e.results);
        draft(rows.map(r => r[0].transcript.trim()).join(' ').slice(0,240));
        final = rows.filter(r => r.isFinal).map(r => r[0].transcript.trim()).join(' ').trim();
        if (rows.length && rows.every(r => r.isFinal)) done();
      };
      function done() {
        if (open.current !== rec) return;
        if (!final) return fail('No clear words were heard.');
        if (final.length > 240) return fail('Try a shorter question, up to 240 characters.');
        close(); draft(''); onText(final); setStage('review');
        show('Check the words, edit if needed, then tap Ask.');
      }
      rec.onend = done;
      setStage('starting');
      timer.current = window.setTimeout(() => {
        if (open.current === rec) fail('The microphone did not start. Check speech permissions.');
      }, 20000);
      rec.start();
    } catch { fail('Unable to start listening. Check speech permissions.'); }
  }
  return { stage, active, preview, message, prepare, start, finish, cancel, local, localOption, requireLocal };
}
