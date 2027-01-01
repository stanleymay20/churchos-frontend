import * as T from 'three';

// A stylised coastal landscape built from geometry. Each cut can be entered
// directly. Animation never advances the Scripture or depends on a prior cut.
const vertex = `
varying vec3 v;
void main(){
 v=position;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
const noise=`
float hash(vec2 p){return fract(sin(dot(mod(p,937.),vec2(23.18,61.01)))*4358.851);}
float field(vec2 p){
 vec2 a=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+vec2(1)),f.x),f.y);
}
float layers(vec2 p){return .5*field(p)+.28*field(p*2.15)+.15*field(p*4.2)+.07*field(p*8.6);}
`;
const sky=`
varying vec3 v;
uniform float time,night,stars,cloud,light,disc;
uniform vec3 bearing;
${noise}
void main(){
 vec3 d=normalize(v);
 float h=max(0.,d.y);
 float dist=length(d-normalize(bearing));
 vec3 dusk=mix(vec3(.99,.44,.17),vec3(.08,.27,.54),smoothstep(.0,.48,h));
 dusk=mix(dusk,vec3(.018,.083,.24),smoothstep(.4,.96,h));
 vec3 bg=mix(dusk,mix(vec3(.16,.095,.23),vec3(.003,.008,.046),smoothstep(0.,.39,h)),night);
 vec2 p=d.xz/max(.06,h+.07);
 float mist=layers(p*vec2(1.7,3.8)+vec2(time*.013,0.));
 float edge=smoothstep(.43,.69,mist)*smoothstep(.01,.13,h);
 bg=mix(bg,mix(vec3(1.,.79,.49),vec3(.12,.105,.26),night),edge*cloud*.83);
 vec2 cell=d.xy*130.;
 float speck=step(.987,hash(floor(cell)))*(1.-smoothstep(.018,.14,length(fract(cell)-.5)));
 bg+=stars*speck*smoothstep(.05,.17,h);
 vec3 glow=mix(vec3(1.,.63,.19),vec3(.45,.72,1.),night);
 bg+=glow*(.59*exp(-dist*6.)+.21*exp(-dist*1.6));
 bg=mix(vec3(.001,.006,.02)+vec3(.015,.05,.083)*exp(-dist*3.),bg,light);
 bg+=disc*(1.-smoothstep(.058,.061,dist))*vec3(1.5,1.36,.98);
 gl_FragColor=vec4(bg,1.);
 #include <colorspace_fragment>
}`;
const water=`
varying vec3 v;
uniform float time,night,light;
uniform vec3 bearing;
${noise}
void main(){
 vec2 uv=vec2(v.x,v.z);
 float f=layers(uv*vec2(1.2,6.)+vec2(.6,time*.69));
 float r=layers(uv*vec2(.7,3.3)-vec2(time*.26,time*.6));
 float d=abs((uv.x-.5)/max(1.,9.-uv.y)-bearing.x+(r-.5)*.24);
 float farWater=smoothstep(0.,29.,-v.z);
 float shine=pow(max(0.,1.-d),10.)*(.25+smoothstep(.41,.69,f+r*.19));
 vec3 base=mix(vec3(.008,.104,.15),vec3(.09,.36,.38),r);
 base=mix(base,vec3(.03,.047,.115),night*.9);
 base=mix(base,mix(vec3(.79,.45,.28),vec3(.13,.1,.24),night),farWater*.8);
 base*=.43+f;
 base+=mix(vec3(1.6,.76,.25),vec3(.29,.48,.85),night)*shine;
 base+=smoothstep(.63,.76,f)*vec3(.48,.62,.65);
 gl_FragColor=vec4(base*mix(.17,1.,light),1.);
 #include <colorspace_fragment>
}`;

export function landscape(root:T.Group) {
  let seed=814;
  function rand(){seed=seed*16807%2147483647;return seed/2147483647;}
  function group(parent:T.Object3D,x=0,y=0,z=0){
    const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
  }
  const time={value:0},night={value:0},stars={value:0},light={value:1},cloud={value:0},disc={value:0},bearing={value:new T.Vector3()};
  const uniforms={time,night,stars,light,cloud,disc,bearing};
  const dome=new T.Mesh(new T.SphereGeometry(113,64,32),new T.ShaderMaterial({vertexShader:vertex,fragmentShader:sky,uniforms,side:T.BackSide,depthWrite:false}));
  dome.renderOrder=-2;root.add(dome);
  const surface=new T.PlaneGeometry(178,178,150,145);surface.rotateX(-Math.PI/2);
  const waves=new T.Mesh(surface,new T.ShaderMaterial({uniforms,fragmentShader:water,vertexShader:vertex.replace('v=position;',`
    v=position;
    v.y+=.038*sin(position.x*1.7+time*1.2+position.z*2.)+.07*cos(position.z*1.55-time+position.x*.4);
  `).replace('varying vec3 v;','varying vec3 v; uniform float time;').replace('vec4(position','vec4(v')}));
  root.add(waves);
  const land=group(root), green=group(root), life=group(root), meadow=group(root), herd=group(root), pair=group(root);
  const sun=new T.DirectionalLight(0xffdfae,2.4);sun.position.set(6,7,-4);
  const fill=new T.HemisphereLight(0xffefcd,0x95836d,1.35);
  root.add(sun,fill);
  const shape=new T.IcosahedronGeometry(1,1), round=new T.SphereGeometry(1,14,10);
  const mats=new Map<number,T.MeshStandardMaterial>();
  function oval(parent:T.Object3D,color:number,x:number,y:number,z:number,a:number,b:number,c:number,soft=false){
    if(!mats.has(color)) mats.set(color,new T.MeshStandardMaterial({color,flatShading:!soft}));
    const o=new T.Mesh(soft?round:shape,mats.get(color)!);
    o.position.set(x,y,z);o.scale.set(a,b,c);parent.add(o);return o;
  }
  // Folded mountain ranges behind the inlet.
  for(let i=0;i<4;i++){
    const g=new T.PlaneGeometry(155,1,190,9),pos=g.getAttribute('position');
    for(let j=0;j<pos.count;j++) {
      const x=pos.getX(j), k=pos.getY(j)+.5;
      const peak=2.5+Math.abs(x)*.25+Math.sin(.21*x+i)*1.5+Math.cos(.43*x-i*2)+Math.sin(.91*x+i*2)*.78+rand()*.95;
      pos.setXYZ(j,x,Math.max(1,peak)*(1.76-i*.29)*k-1,4*(1-k)+rand()*1.25);
    }
    g.computeVertexNormals();
    const m=new T.Mesh(g,new T.MeshStandardMaterial({color:[0xb28591,0x765d77,0x435877,0x234559][i],flatShading:true,side:T.DoubleSide}));
    m.position.z=-62+i*11;land.add(m);
  }
  // Batch repeated plants, rocks and blossoms to keep phone draw calls low.
  const transform=new T.Object3D(), tint=new T.Color();
  function batch(parent:T.Group,count:number) {
    const mesh=new T.InstancedMesh(shape,new T.MeshStandardMaterial({flatShading:true}),count);
    let at=0;mesh.count=0;parent.add(mesh);
    return (color:number,x:number,y:number,z:number,a:number,b:number,c:number,tilt=0)=>{
      transform.position.set(x,y,z);transform.scale.set(a,b,c);transform.rotation.z=tilt;transform.updateMatrix();
      mesh.setMatrixAt(at,transform.matrix);mesh.setColorAt(at,tint.setHex(color));mesh.count=++at;
    };
  }
  const cliffs=batch(land,150), forest=batch(green,1000), grass=batch(meadow,700);
  for(const sign of [-1,1]) for(let i=0;i<50;i++){
    const z=4-rand()*34, x=sign*(4.4+rand()*12+.15*Math.abs(z)+Math.sin(z*.45));
    const h=.55+rand()*.7+.09*Math.abs(x);
    cliffs(0x986952,x,-.32,z,3.2,h,3.6);
    forest(0x617236,x,h*.64-.31,z,3.26,h*.47,3.66);
    if(i%2===0) continue;
    const s=.45+rand()*.75;
    forest(0x462e28,x,h+.95*s,z,.17*s,1.4*s,.16*s);
    for(let k=0;k<6;k++){
      forest([0x1b5148,0x497132,0x899635][k%3],x+Math.sin(k*2)*s,h+(2+.4*rand())*s,z+Math.cos(k*2)*s,1.14*s,.7*s,1.08*s);
    }
  }
  // Foreground headland. A level top keeps feet in contact with the ground.
  const shelf=new T.CylinderGeometry(4.5,5.25,.84,72);
  const shore=shelf.getAttribute('position');
  for(let i=0;i<shore.count;i++){
    const a=Math.atan2(shore.getX(i),shore.getZ(i));
    const r=1+.09*Math.sin(5*a)+.035*Math.cos(11*a);
    shore.setX(i,shore.getX(i)*r);shore.setZ(i,shore.getZ(i)*r);
  }
  const bank=new T.Mesh(shelf,new T.MeshStandardMaterial({color:0x78823c}));
  bank.position.set(-.24,.0,2.5);bank.scale.z=.72;meadow.add(bank);
  for(let i=0;i<98;i++){
    const a=i/98*6.283, r=4.47*(1+.09*Math.sin(5*a)+.035*Math.cos(11*a));
    grass(i%3===0?0x746044:0x9b8052,Math.sin(a)*r-.24,.12,2.5+Math.cos(a)*r*.72,.41,.17+rand()*.21,.38);
  }
  for(let i=0;i<390;i++){
    const x=rand()*8-4,z=rand()*5.4-.2;
    if((x+.24)**2+(z-2.5)**2*2>14 || (Math.abs(x)<2.1 && z>1 && z<4.2))continue;
    const h=.09+rand()*.17;
    grass(rand()>.5?0xc1ac49:0x577532,x,.42+h*.54,z,.037,h,.043,rand()-.5);
    if(i%4===0)grass(i%3?0xffbe38:0xffe6bc,x,.42+h*1.6,z,.055,.05,.055);
  }
  const wings:T.Group[]=[], birds:T.Group[]=[];
  for(let i=0;i<10;i++){
    const bird=group(life);birds.push(bird);
    const s=.6+.48*rand();bird.scale.setScalar(s);
    oval(bird,0x202c3b,0,0,0,.2,.06,.073,true);
    for(const side of [-1,1]){
      const wing=group(bird);wings.push(wing);
      oval(wing,0x282e3a,0,.06,side*.26,.16,.029,.31).rotation.x=-side*.24;
      oval(wing,0x252631,-.09,.076,side*.65,.1,.019,.24).rotation.x=side*.19;
    }
  }
  const whales=[0,1,2].map(i=>{
    const whale=group(life);
    whale.scale.setScalar(i===0?1:.53);
    oval(whale,0x1b4256,0,0,0,1.28,.32,.38,true);
    oval(whale,0x255265,-1,.0,0,.77,.17,.22,true);
    oval(whale,0x16344d,-.28,.24,0,.11,.24,.055).rotation.z=.45;
    for(const side of [-1,1])oval(whale,0x214158,-1.62,0,side*.21,.19,.05,.32);
    return whale;
  });
  const shade=new T.MeshBasicMaterial({color:0x302524,transparent:true,opacity:.35,depthWrite:false});
  const shadow=new T.CircleGeometry(1,24);
  function ground(parent:T.Group,w:number){
    const patch=new T.Mesh(shadow,shade);patch.rotation.x=-Math.PI/2;
    patch.scale.set(w,.27,1);patch.position.set(-.035,.004,.03);parent.add(patch);
  }
  const heads:T.Group[]=[];
  for(let i=0;i<2;i++){
    const animal=group(herd,i?1.26:-1.22,.42,i?2.45:1.75);
    animal.scale.setScalar(i?.62:.87);animal.rotation.y=i?Math.PI-.3:-.23;
    ground(animal,.73);
    const coat=i?0xb57640:0x994723;
    oval(animal,coat,0,.88,0,.68,.34,.23,true);
    oval(animal,0xf6d8ac,-.61,.95,0,.11,.21,.08);
    for(const a of [-1,1]) for(const b of [-1,1]){
      oval(animal,coat,a*.41,.57,b*.13,.09,.35,.075);
      oval(animal,0x412921,a*.41,.21,b*.13,.04,.22,.038);
    }
    const head=group(animal,.41,.9,0);heads.push(head);
    oval(head,coat,.17,.33,0,.18,.51,.159,true).rotation.z=-.49;
    oval(head,coat,.48,.68,0,.252,.16,.14,true);
    oval(head,0x302523,.706,.645,0,.07,.065,.09);
    for(const side of [-1,1]){
      oval(head,0x271b1a,.51,.735,side*.12,.028,.03,.021);
      oval(head,coat,.35,.86,side*.11,.068,.14,.05).rotation.z=.51;
      if(!i)for(let k=0;k<3;k++)oval(head,0x543620,.33-.082*k,1.06+k*.112,side*(.09+.04*k),.024,.24-.035*k,.022).rotation.z=k*.34;
    }
  }
  const people=[0,1].map(i=>{
    const person=group(pair,i?.37:-.35,.42,2.19);
    person.scale.setScalar(i?.94:1);person.rotation.y=i?.48:-.36;
    ground(person,.31);
    const skin=0x663929;
    oval(person,skin,0,1.575,0,.119,.162,.13,true);
    oval(person,0x302328,0,1.64,.045,.128,i?.195:.126,.119,true);
    oval(person,skin,0,1.41,0,.071,.116,.068,true);
    const cloth=new T.Mesh(new T.CylinderGeometry(.185,.273,1.14,16),new T.MeshStandardMaterial({color:i?0x9c5b40:0xdeb476}));
    cloth.position.y=.79;cloth.scale.z=.78;person.add(cloth);
    for(const side of [-1,1]){
      oval(person,skin,side*.117,.16,0,.053,.16,.065,true);
      oval(person,skin,side*.117,.042,-.04,.063,.042,.12,true);
      oval(person,skin,side*.213,1.049,0,.057,.333,.065,true).rotation.z=side*.117;
      oval(person,skin,side*.25,.715,0,.048,.083,.041,true);
    }
    return person;
  });
  const fog=new T.FogExp2(0xf4af88,.019);
  let verse=1;
  function select(n:number){
    verse=n;
    land.visible=n>=9;green.visible=n>=11;life.visible=n>=20;
    meadow.visible=n>=24;herd.visible=n>=24;pair.visible=n>=27;
    if(pair.visible){herd.scale.setScalar(.68);herd.position.set(1.37,.134,-.16);}
    else {herd.scale.setScalar(1);herd.position.set(0,0,0);}
    night.value=n<=2?1:[5,8,13,16,18,19,23].includes(n)?.94:n===4?.54:.04;
    light.value=n<3?0:1;cloud.value=n>=6?1:0;disc.value=n>=14?1:0;
    stars.value=n>=16?night.value*1.65:0;
    bearing.value.set(n===16?-.14:.09,n>=14&&n<=19?.322:.204,-1);
    fill.intensity=1.38-night.value*.85;sun.intensity=2.81-2.46*night.value;
    fog.color.set(night.value>.7?0x675781:0xffc692);
  }
  function frame(t:number){
    time.value=t;
    birds.forEach((b,i)=>{
      const x=9*Math.sin(t*.16+i*.185-.83);
      b.position.set(x,2.98+.49*Math.sin(t*.56+i*.78)+i*.129,-4.2-i*.84+Math.cos(t*.16)*2);
      b.rotation.y=Math.atan2(.38,Math.cos(t*.16+i*.185-.83));
      for(let j=0;j<2;j++) wings[2*i+j].rotation.x=(j?1:-1)*.68*Math.sin(t*(3+i*.049)+i*.54);
    });
    whales.forEach((w,i)=>{
      const a=t*.34+i*2;
      w.position.set(Math.sin(t*.28+i*2)*2.65,-.095+.28*Math.sin(a),-1.6-i*2.36);
      w.rotation.z=.24*Math.cos(a);w.rotation.y=Math.atan2(.19,Math.cos(t*.28+i*2));
    });
    heads.forEach((h,i)=>h.rotation.z=-.88+.77*Math.cos(.75*t+i*2));
    people.forEach((o,i)=>o.rotation.y=(i?.48:-.36)+.1*Math.sin(t*.68+i));
  }
  function view(camera:T.PerspectiveCamera,t:number,angle:number,lift:number,zoom:number,explore:boolean){
    const high=verse>=14&&verse<=19;
    const close=verse>=24, low=verse>=20 && verse<24;
    const target=close?1.49:high?4.95:low?1.86:verse<=5?1.16:2.79;
    const r=(close?6.48:9.1)*(explore?zoom:1+.105*Math.cos(t*.19+verse*.38));
    const a=explore?angle*.55:.13*Math.sin(t*.17+verse*.51);
    const z=close?2:0;
    const height=close?1.97:low?1.23:verse<6?.86:verse<9?2.15:3.64;
    camera.position.set(Math.sin(a)*r,height+(explore?lift*r:.26*Math.sin(t*.21)),z+Math.cos(a)*r);
    camera.lookAt(0,target,z);
  }
  return {frame,view,select,fog};
}
