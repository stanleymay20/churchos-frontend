import * as THREE from 'three';

// An imagined landing near the tents for Exodus 16:13. Every joint is
// calculated from movie time so that scrubbing never leaves a bird mid-step.
export function quailFlight() {
  const group = new THREE.Group();
  const flock = [[0,0,.96,1.27],[-.34,-.27,1.85,-1.1],[.39,-.43,1.55,1.4],
    [.07,-.79,2.52,-.9],[-.91,-.38,.2,1.6],[.86,-.92,1.96,-1.2],
    [-.56,-1.18,2.92,1.25],[.5,-1.43,.44,-.58],[-1.3,-1.8,1.38,1.2],[1.2,-1.7,2.7,-1.1]];
  const ball = new THREE.SphereGeometry(1,12,8), matrix=new THREE.Matrix4();
  const parts: {mesh:THREE.InstancedMesh; transform:THREE.Matrix4; bone:number}[]=[];
  // Each part is one draw call for the whole flock. Z runs from tail to beak.
  const part=(color:number,bone:number,x:number,y:number,z:number,w:number,h:number,l:number,tilt=0)=>{
    const mesh=new THREE.InstancedMesh(ball,new THREE.MeshStandardMaterial({color,roughness:.89}),flock.length);
    mesh.castShadow=true; mesh.frustumCulled=false; group.add(mesh);
    const transform=new THREE.Matrix4().makeRotationX(tilt).scale(new THREE.Vector3(w,h,l)).setPosition(x,y,z);
    parts.push({mesh,transform,bone});
  };
  part(0x98603b,0,0,0,0,.054,.056,.091,.18);
  part(0xe4bc88,0,0,-.013,.028,.05,.046,.069,.17);
  part(0x573928,0,0,.009,-.076,.034,.014,.052,.23);
  part(0x97633f,1,0,0,0,.036,.034,.042);
  part(0xe7be82,1,0,-.014,.016,.03,.021,.029);
  part(0x39271b,1,0,.001,.043,.013,.008,.021);
  part(0xe7c895,1,0,.031,0,.006,.005,.023);
  for (const sign of [-1,1]) {
    const wing=sign===1?2:3;
    part(0x513627,wing,sign*.066,0,-.016,.087,.009,.047);
    part(0xac7842,wing,sign*.048,.006,-.009,.061,.008,.036);
    for(let i=0;i<4;i++) part(0xe5bd85,wing,sign*(.014+i*.019),.013,-.012,.003,.003,.023);
    part(0xf4ddaf,1,sign*.029,.013,.006,.005,.005,.032);
    part(0x231813,1,sign*.033,.005,.012,.005,.005,.006);
    part(0xc89160,4,sign*.017,-.057,0,.004,.03,.004,-.18);
    part(0xc89160,4,sign*.017,-.084,.011,.004,.003,.019);
  }
  const shade=new THREE.InstancedMesh(new THREE.CircleGeometry(1,16).rotateX(-Math.PI/2),
    new THREE.MeshBasicMaterial({color:0x301809,transparent:true,opacity:.22,depthWrite:false}),flock.length);
  group.add(shade); shade.frustumCulled=false;
  const bones=Array.from({length:5},()=>new THREE.Matrix4());
  const rotation=new THREE.Matrix4();
  const draw=(time:number,reduced:boolean)=>{
    group.visible=time>=15.5 && time<20;
    if (!group.visible) return;
    const t=reduced ? 19.7 : time;
    flock.forEach(([x,z,delay,yaw],i)=>{
      const age=t-15.5-delay, air=Math.max(0,-age), flare=Math.min(1,air*3.8);
      const approach=air*(.72+air*.65);
      const bob=Math.max(0,Math.sin(age*5.2+i))**4 * Math.min(1,Math.max(0,age*3));
      const [body,head,right,left,legs]=bones;
      body.makeRotationY(yaw*(1-.65*flare)).multiply(rotation.makeRotationX(-.16*flare+.17*bob))
        .setPosition(-2+x-Math.sin(yaw*.35)*approach,.088+air*(.25+.13*air),6.1+z-Math.cos(yaw*.35)*approach);
      head.copy(body).multiply(rotation.makeRotationX(.92*bob).setPosition(0,.053-.047*bob,.06+.019*bob));
      for(const wing of [right,left]) {
        const sign=wing===right?1:-1;
        wing.copy(body).multiply(rotation.makeRotationY(sign*(1-flare)*1.3).setPosition(sign*.032,.016,0))
          .multiply(rotation.makeRotationZ(sign*(flare*Math.sin(40*t+i)*.93-(1-flare)*.22)));
      }
      legs.copy(body).multiply(rotation.makeRotationX(.84*flare-.17*bob));
      const contact=Math.max(0,1-air*2.7);
      shade.setMatrixAt(i,matrix.makeScale(.082*contact,1,.057*contact).setPosition(body.elements[12]+.014,.004,body.elements[14]));
      for(const {mesh,transform,bone} of parts) mesh.setMatrixAt(i,matrix.multiplyMatrices(bones[bone],transform));
    });
    shade.instanceMatrix.needsUpdate=true;
    for(const {mesh} of parts) mesh.instanceMatrix.needsUpdate=true;
  };
  return {group,draw};
}
