// Ships in the same scene as the deck, so the hull and glass mask their fire.
import * as THREE from '../vendor/three.module.min.js';
import {Geo} from './geo.js';
const STEEL=[.7,.45,0],ICE=[0,.5,4];
function frigate(transport){
  const g=new Geo(.45);
  g.box(0,0,0,18,2.8,4,0x414e60,STEEL,{b:.55})
   .box(6,.8,0,12,1.8,2.9,0x8896a1,STEEL,{b:.35})
   .box(-3,1.9,0,4,2,2.4,0x647581,STEEL,{b:.3});
  for(const s of [-1,1]){
    g.box(-5,0,3*s,11,2,2.3,0x586675,STEEL,{b:.4})
     .box(-10.6,0,3*s,.5,1.3,1.5,0x46cdff,ICE)
     .box(-3,2.4,1.2*s,3.5,.18,.2,0x66deff,ICE);
    for(let j=0;j<4;j++)g.box(j*2,.25,s*2,1.75,transport?4:1.3,1.3,transport?0xa87439:0x657683,STEEL,{b:.16});
  }
  return g.build();
}
export function flotilla(G){
  const {fleet=[],rescues=0}=G.op,W=G.world,ships=[],models=[];
  for(let i=0;i<fleet.length+Math.min(4,rescues);i++){
    const civil=i>=fleet.length;
    const m=new THREE.Mesh(models[+civil]??=frigate(civil),W.mProp);
    W.scene.add(m);m.scale.setScalar(civil?.54:1+i*.12);
    ships.push({m,civil,next:1.5+i*.71});
  }
  let clock=0;
  return (dt,S)=>{
    clock+=dt;
    ships.forEach(({m,civil},i)=>{
      const bridge=S.stage===2,x=((clock*(civil?3:5)+37*i+36)%135)-45;
      m.position.set(bridge?194+i*13:x,6+i*3+Math.sin(clock*.4+i)*1.8,bridge?x-25:-43-i*11);
      m.rotation.set(.09,bridge?-1.57:.13,.07*Math.sin(clock*.3+i));
      if(civil||G.cin||S.stage===1||(ships[i].next-=dt)>0)return;
      ships[i].next=3.4+i*.32;
      const a=m.position,b=S.cells?.find(q=>q.alive);
      const dx=b?b.x-a.x:bridge?16:68,dy=b?b.y-a.y:6,dz=b?b.z-a.z:bridge?68:-16;
      G.fx.streak(a.x+dx/2,a.y+dy/2,a.z+dz/2,dx,dy,dz,.16,.6,4,9,.95);
      if(b){b.hurt(72,0,0,0);G.fx.light(b.x,b.y,b.z,0x66cfff,42,.23,8);}
    });
  };
}
