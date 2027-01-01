import { landscape } from '../creation/landscape';
import * as T from 'three';
import type { Passage } from './encounter';

export type Kind='immersive-vr'|'immersive-ar';
const clamp=T.MathUtils.clamp;


// An invented reading terrace. Nothing in the scenery is evidence about
// the selected place, date, speaker or author.
export function terrace(host:HTMLElement,book:string,step:(delta:number)=>void,ended:()=>void,genesis=false) {
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(1.65,window.devicePixelRatio));
  renderer.xr.enabled=true;
  const canvas=renderer.domElement;
  canvas.style.touchAction='none';
  host.appendChild(canvas);
  const scene=new T.Scene(), set=new T.Group(), camera=new T.PerspectiveCamera(54,1,.04,180);
  scene.add(set);
  const creation=genesis?landscape(set):undefined;
  let discardMaps=()=>{};
  if(creation) scene.fog=creation.fog;
  else {
  const night=['PSA','REV','DAN','JOB','LAM','SNG'].includes(book);
  const desert=['GEN','EXO','LEV','NUM','DEU','JOS','JDG'].includes(book);
  const fog=new T.FogExp2(night?0x594e73:0xffcb99,.019);
  scene.fog=fog;
  let seed=3187+book.charCodeAt(0);
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  const sky=document.createElement('canvas');
  sky.width=2048;sky.height=1024;
  const ctx=sky.getContext('2d')!, gradient=ctx.createLinearGradient(0,200,0,532);
  const colors=night?['#060d23','#142347','#625584','#f99f82']:['#235983','#77b6c8','#fbe3af','#ed975b'];
  colors.forEach((v,i)=>gradient.addColorStop([0,.52,.86,1][i],v));
  ctx.fillStyle=gradient;ctx.fillRect(0,0,2048,1024);
  if(night) for(let i=0;i<2300;i++) {
    ctx.fillStyle='rgba(255,244,218,'+random()+')';
    ctx.fillRect(random()*2048,random()*442,random()*2,1.3);
  }
  const skyMap=new T.CanvasTexture(sky);skyMap.colorSpace=T.SRGBColorSpace;
  const dome=new T.Mesh(new T.SphereGeometry(130,56,40),new T.MeshBasicMaterial({map:skyMap,side:T.BackSide,fog:false}));
  set.add(dome);
  const sun=new T.Mesh(new T.SphereGeometry(night?2.45:3.1,32,24),new T.MeshBasicMaterial({color:night?0xfff4da:0xffffcf,fog:false}));
  sun.position.set(6,night?13:10,-58);set.add(sun);
  for(let i=0;i<4;i++){
    const ridge=new T.PlaneGeometry(146,1,160,1);
    const position=ridge.getAttribute('position');
    for(let j=0;j<=160;j++) {
      const x=position.getX(j);
      const h=4+Math.sin(x*.31+i*4)*1.3+Math.sin(x*.71-i)*.54+random()*1.3+Math.abs(x)*.1;
      position.setY(j,h*(1.3-i*.28));position.setY(j+161,-3);
    }
    ridge.computeVertexNormals();
    const palette=night?[0x54436a,0x423e60,0x302d49,0x192139]:desert?[0xb57761,0xbd6e46,0x9c5e40,0x814837]:[0x858693,0x656e77,0x415656,0x2d4746];
    const hill=new T.Mesh(ridge,new T.MeshBasicMaterial({color:palette[i]}));
    hill.position.z=-51+i*10;set.add(hill);
  }
  const lake=new T.Mesh(new T.CircleGeometry(80,64),new T.MeshBasicMaterial({color:night?0x233359:desert?0xe6a66f:0x518697}));
  lake.rotation.x=-Math.PI/2;lake.position.y=-.55;set.add(lake);
  const reflection=new T.InstancedMesh(new T.BoxGeometry(1,.01,.025),new T.MeshBasicMaterial({color:night?0xc6b4c6:0xffdc91}),160);
  for(let i=0;i<160;i++) {
    const z=4+random()*16;
    reflection.setMatrixAt(i,new T.Matrix4().makeScale(.08+random()*.64,1,.5+random()).setPosition((z+4)*.1+random()*1.9-.95,-.53,-z));
  }
  set.add(reflection);
  set.add(new T.HemisphereLight(night?0xd4e1ff:0xfff2d5,0xa16644,night?1.05:1.75));
  const key=new T.DirectionalLight(night?0xbccaff:0xffdb94,2.1);
  key.position.set(5,6,-3);set.add(key);
  const stone=new T.MeshStandardMaterial({color:night?0x77718a:0xdfb582,flatShading:true});
  const gold=new T.MeshStandardMaterial({color:0xc78740,roughness:.36,metalness:.27});
  const dark=new T.MeshStandardMaterial({color:0x523429});
  const flame=new T.MeshBasicMaterial({color:0xffe19a});
  function put(g:T.BufferGeometry,m:T.Material,x:number,y:number,z:number){
    const o=new T.Mesh(g,m);o.position.set(x,y,z);set.add(o);return o;
  }
  const box=new T.BoxGeometry();
  function slab(m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number){
    const o=put(box,m,x,y,z);o.scale.set(w,h,d);return o;
  }
  slab(dark,0,-.35,1,12,.64,9);
  const floor=new T.InstancedMesh(box,stone,108);
  for(let i=0;i<108;i++) floor.setMatrixAt(i,new T.Matrix4().makeScale(.992,.08,.992).setPosition(i%12-5.5,-.04,Math.floor(i/12)-3));
  set.add(floor);
  const shaft=new T.CylinderGeometry(.21,.28,4.6,14), bowl=new T.CylinderGeometry(.215,.09,.13,20);
  for(const x of [-4.8,-2.36,2.36,4.8]) {
    const z=-2.46;
    put(shaft,stone,x,2.3,z);
    for(const y of [.15,4.45]) slab(stone,x,y,z,.77,.3,.77);
    for(const y of [.34,.43,4.24]) put(new T.CylinderGeometry(.31,.31,.06,18),gold,x,y,z);
  }
  slab(stone,0,4.88,-2.46,10.6,.58,.86);
  slab(gold,0,4.66,-2.46,10.65,.045,.88);
  for(const x of [-1.03,1.03]){
    slab(dark,x,.38,-.3,.105,.76,.105);
    put(bowl,gold,x,.78,-.3);
    put(new T.SphereGeometry(.062,10,8),flame,x,.93,-.3).scale.y=1.84;
    const glow=new T.PointLight(0xff9a41,3,3);
    glow.position.set(x,1,-.28);set.add(glow);
  }
  // An open volume on a cedar lectern.
  slab(dark,0,.4,0,.42,.8,.42);
  slab(gold,0,.1,0,.59,.08,.59);
  slab(dark,0,.84,0,1.2,.11,.73);
  const paper=new T.MeshStandardMaterial({color:0xffe5ad});
  for(const sign of [-1,1]){
    const side=slab(paper,sign*.246,.99,0,.49,.09,.61);
    side.rotation.order='ZXY';side.rotation.x=.32;side.rotation.z=sign*.15;
    for(let j=0;j<7;j++) {
      const line=slab(dark,0,0,0,j===6?.21:.35,.003,.009);
      line.rotation.copy(side.rotation);
      line.position.copy(side.position).add(new T.Vector3(0,.047,-.18+j*.058).applyEuler(side.rotation));
    }
  }
  slab(gold,0,.93,.21,.035,.01,.62).rotation.x=.32;
  discardMaps=()=>skyMap.dispose();
  }
  // A real in-world text panel for headsets, independent of DOM overlays.
  const page=document.createElement('canvas');page.width=1536;page.height=1024;
  const ink=page.getContext('2d')!, map=new T.CanvasTexture(page);map.colorSpace=T.SRGBColorSpace;
  const panel=new T.Mesh(new T.PlaneGeometry(1.44,.96),new T.MeshBasicMaterial({map,fog:false}));
  panel.visible=false;panel.position.set(0,0,-1.62);scene.add(panel);
  function paint(p:Passage,last:boolean) {
    ink.fillStyle='#211c1a';ink.fillRect(0,0,1536,1024);ink.textAlign='center';
    ink.fillStyle='#ffbb72';ink.font='bold 54px Georgia';ink.fillText(p.ref,768,88,1460);
    ink.font='34px sans-serif';ink.fillText(p.label,768,153,1460);
    let lines:string[]=[],size=76;
    for(;size>=24;size-=2){
      ink.font=size+'px Georgia';lines=[''];
      for (const word of p.text.split(/\s+/)) {
        const i=lines.length-1, line=(lines[i]+' '+word).trim();
        if (ink.measureText(line).width>1400) lines.push(word);else lines[i]=line;
      }
      if(lines.length*size*1.25<730) break;
    }
    ink.fillStyle='#fff4e3';
    lines.forEach((l,i)=>ink.fillText(l,768,565+(i-(lines.length-1)/2)*size*1.25,1410));
    ink.font='32px sans-serif';ink.fillStyle='#ffbb72';
    ink.fillText((last?'End of chapter':'Select for next verse')+'   ·   Squeeze for previous   ·   Exit with system controls',768,976,1470);
    map.needsUpdate=true;
  }
  let dirty=true;
  let moving=false,explore=false,drag=false,px=0,py=0,yaw=0,pitch=0,radius=3.45,t=0,last=0,disposed=false;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const home=()=>{dirty=true;yaw=0;pitch=0;radius=3.45;};
  canvas.onpointerdown=e=>{if(explore){canvas.setPointerCapture(e.pointerId);drag=true;px=e.clientX;py=e.clientY;}};
  canvas.onlostpointercapture=()=>{drag=false;};
  canvas.onpointermove=e=>{
    if(!drag) return;
    dirty=true;
    yaw=clamp(yaw+(px-e.clientX)*.009,-1.25,1.25);
    pitch=clamp(pitch+(e.clientY-py)*.006,-.12,.8);px=e.clientX;py=e.clientY;
  };
  const resize=()=>{
    if(renderer.xr.isPresenting || disposed) return;
    const w=host.clientWidth||1,h=host.clientHeight||1;
    dirty=true;renderer.setSize(w,h);camera.aspect=w/h;
    camera.fov=clamp(54/Math.sqrt(camera.aspect),42,74);camera.updateProjectionMatrix();
  };
  const observer=new ResizeObserver(resize);observer.observe(host);resize();
  renderer.setAnimationLoop(time=>{
    if(!renderer.xr.isPresenting) {
      if(!dirty && (reduce || (!moving && !(creation && explore)) || (explore && !creation))) {last=time;return;}
      dirty=false;
      if(!reduce && ((moving && !explore) || (explore && creation))) t+=clamp((time-last)/1000,0,.08);
      last=time;
      const a=explore?yaw:Math.sin(t*.105)*.39, r=explore?radius:3.25+.32*Math.cos(t*.17);
      if(creation){
        creation.frame(t);
        creation.view(camera,t,yaw,pitch,Math.max(.63,radius/3.45),explore);
      }else {
      camera.position.set(Math.sin(a)*r,1.64+(explore?pitch*r:Math.sin(t*.15)*.15),Math.cos(a)*r);
      camera.lookAt(0,1.35,0);
      }
    }
    renderer.render(scene,camera);
  });
  const begin=async(kind:Kind)=>{
    const session=await navigator.xr!.requestSession(kind);
    if(disposed) {await session.end();return;}
    renderer.xr.setReferenceSpaceType('local');
    camera.position.set(0,0,0);camera.rotation.set(0,0,0);
    set.visible=kind==='immersive-vr';set.position.set(0,-1.6,-3.3);
    if(creation) {
      set.position.set(0,-1.7,-8);
      panel.position.set(0,-.55,-1.72);
      panel.rotation.x=-.24;
    }
    panel.visible=true;
    session.addEventListener('select',()=>step(1));session.addEventListener('squeeze',()=>step(-1));
    session.addEventListener('end',()=>{
      panel.visible=false;set.visible=true;set.position.set(0,0,0);
      if(!disposed){ended();requestAnimationFrame(resize);}
    });
    try {await renderer.xr.setSession(session);} catch(error){await session.end().catch(()=>{});throw error;}
  };
  return {
    begin,home,zoom:(amount:number)=>{dirty=true;radius=clamp(radius+amount,1.25,4.75);},
    update(p:Passage,walk:boolean,auto:boolean,end:boolean){dirty=true;creation?.select(p.n);paint(p,end);explore=walk;moving=auto;},
    dispose(){
      disposed=true;observer.disconnect();renderer.setAnimationLoop(null);
      renderer.xr.getSession()?.end().catch(()=>{});
      const resources=new Set<T.BufferGeometry|T.Material>();
      scene.traverse(o=>{if(o instanceof T.Mesh){resources.add(o.geometry);resources.add(o.material);if(o instanceof T.InstancedMesh)o.dispose();}});
      resources.forEach(o=>o.dispose());discardMaps();map.dispose();renderer.dispose();canvas.remove();
    }
  };
}
