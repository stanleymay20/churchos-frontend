import cues from './cues.json';

export function verseAt(seconds:number){
  const next=cues.starts.findIndex(t=>t>seconds);
  return next<0?31:Math.max(1,next);
}
export function duration(n:number){
  return ((cues.starts[n]??cues.duration)-cues.starts[n-1])*1000;
}

// A single same-origin recording lets an iOS tap authorise the whole chapter.
// Resume the exact paused point unless a different verse was selected.
export function recording(play:(n?:number)=>void,notify:(message:string)=>void) {
  const audio=new Audio('/audio/creation-web.mp3');
  audio.preload='metadata';
  let active=false,requested=0,attempt=0,timer:number|undefined;
  const stop=()=>{
    active=false;attempt++;clearTimeout(timer);audio.pause();play(undefined);
  };
  const failed=()=>{
    if(!active)return;
    stop();notify('Narration could not play. Check media volume and your connection, then try again or choose Silent.');
  };
  const update=()=>{
    if(!active || audio.seeking || audio.readyState<2) return;
    if(requested && Math.abs(audio.currentTime-cues.starts[requested-1])>.9) return;
    requested=0;play(verseAt(audio.currentTime));
  };
  audio.onplaying=()=>{if(active){clearTimeout(timer);update();}};
  audio.ontimeupdate=update;
  audio.onended=()=>{if(active){stop();notify('End of Genesis 1.');}};
  audio.onerror=failed;
  function start(n:number){
    const token=++attempt;
    active=true;notify('');play(n);
    clearTimeout(timer);
    timer=window.setTimeout(failed,12000);
    try {
      if(audio.error)audio.load();
      if(audio.ended || verseAt(audio.currentTime)!==n || requested) {
        requested=n;
        audio.currentTime=cues.starts[n-1];
      }
      audio.play().catch(()=>{if(token===attempt)failed();});
    } catch {failed();}
  }
  return {start,stop,dispose(){
    stop();audio.onplaying=audio.onended=audio.onerror=audio.ontimeupdate=null;
    audio.removeAttribute('src');audio.load();
  }};
}
