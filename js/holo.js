// Line-art scans of the real robot and weapon models for the in-game display. Each model is drawn once, off screen,
// with every zone (a joint or an armour plate) numbered, so a zone can be tinted or blacked out later with plain 2D drawing.
import * as THREE from '../vendor/three.module.min.js';
import {SKIN} from './skins.js';
import {pose} from './robots.js';
const mat=new THREE.ShaderMaterial({uniforms:{z:{value:0},pl:{value:0}},side:THREE.DoubleSide,
  vertexShader:'attribute float aPl;varying vec3 n;varying float p;void main(){n=normalize(normalMatrix*normal);p=aPl;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform float z,pl;varying vec3 n;varying float p;void main(){vec3 m=normalize(n);float f=abs(m.z),s=.34+.36*max(0.,dot(m,normalize(vec3(-.4,.75,.5))))+.55*pow(1.-f,1.6);float i=pl>.5&&p>.5?40.+floor(p+.5):z;gl_FragColor=vec4(s,i/255.,f,1.);}'});
// items: [geometry, matrix, zone, has plates]; returns {w,h,zones:Map(zone -> white mask canvas)}
function scan(gl,items,right,up,w,h,pad=.04){
  const z=new THREE.Vector3().crossVectors(right,up),M=new THREE.Matrix4().makeBasis(right,up,z),I=M.clone().invert(),s=new THREE.Scene(),b=new THREE.Box3(),t=new THREE.Box3(),T=new THREE.Matrix4();
  for(const[g,m,id,pl]of items){const q=mat.clone();q.uniforms.z.value=id;q.uniforms.pl.value=pl?1:0;const e=new THREE.Mesh(g,q);e.matrixAutoUpdate=false;e.matrix.copy(m);e.frustumCulled=false;s.add(e);g.boundingBox||g.computeBoundingBox();b.union(t.copy(g.boundingBox).applyMatrix4(T.multiplyMatrices(I,m)));}
  const c=b.getCenter(new THREE.Vector3()),d=b.getSize(new THREE.Vector3());if(!h)h=Math.round(w*d.y/d.x);const k=Math.max(d.x/w,d.y/h)*(1+pad*2),cam=new THREE.OrthographicCamera(-w*k/2,w*k/2,h*k/2,-h*k/2,.01,d.z+4);
  cam.position.copy(c).setZ(b.max.z+2).applyMatrix4(M);cam.quaternion.setFromRotationMatrix(M);cam.updateMatrixWorld();
  const rt=new THREE.WebGLRenderTarget(w,h),px=new Uint8Array(w*h*4),old=gl.getRenderTarget(),oc=gl.getClearColor(new THREE.Color()),oa=gl.getClearAlpha(),sh=gl.shadowMap.autoUpdate;gl.shadowMap.autoUpdate=false;
  gl.setRenderTarget(rt);gl.setClearColor(0,0);gl.clear();gl.render(s,cam);gl.readRenderTargetPixels(rt,0,0,w,h,px);gl.setRenderTarget(old);gl.setClearColor(oc,oa);gl.shadowMap.autoUpdate=sh;rt.dispose();s.children.forEach(e=>e.material.dispose());
  const zones=new Map(),at=(x,y)=>x<0||y<0||x>=w||y>=h?-1:(y*w+x)*4,id=i=>i<0||!px[i+3]?0:px[i+1];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=at(x,y),q=id(i);if(!q)continue;let Z=zones.get(q);if(!Z){const a=new ImageData(w,h);zones.set(q,Z={a,n:0});}
    const r=at(x+1,y),l=at(x-1,y),u=at(x,y+1),o=at(x,y-1);let e=0;for(const j of[r,l,u,o])if(id(j)!==q)e=Math.max(e,id(j)?.75:1);const cr=Math.abs(px[i+2]-(r<0?0:px[r+2]))+Math.abs(px[i+2]-(u<0?0:px[u+2]));
    const v=Math.min(1,px[i]/255+Math.min(.5,cr/255*.9)+e*.6),n=((h-1-y)*w+x)*4;Z.a.data[n]=Z.a.data[n+1]=Z.a.data[n+2]=255;Z.a.data[n+3]=v*255;Z.n++;}
  for(const[q,Z]of zones){const e=document.createElement('canvas');e.width=w;e.height=h;e.getContext('2d').putImageData(Z.a,0,0);Z.c=e;delete Z.a;}
  return{w,h,zones};}
const X=new THREE.Vector3(1,0,0),Y=new THREE.Vector3(0,1,0);
// zoneOf(joint name) gives the zone number, 0 leaves the part out
export function scanBot(G,n,zoneOf,w,h,turn=0,plates=false){const r=G.bots.make(n),st={x:0,y:0,z:0,yaw:0,vx:0,vz:0,tilt:0,tx:0,tz:1,aim:new THREE.Vector3(0,0,1),relaxed:n==='hero'};for(let i=0;i<4;i++)pose(r,st,.05);r.root.updateMatrixWorld(true);
  const it=[];for(const q of r.k.names){const id=zoneOf(q,r);if(id)it.push([r.k.mesh[0][q].geometry,r.o[q].matrixWorld,id,plates&&!!r.k.mesh[0][q].geometry.attributes.aPl]);}
  return scan(G.g.r,it,X.clone().applyAxisAngle(Y,turn),Y,w,h);}
// side view of weapon i, muzzle to the left
export function scanGun(G,i,w,h){const r=G.bots.make('hero');r.root.updateMatrixWorld(true);const I=r.o['g'+i+'R'].matrixWorld.clone().invert(),it=[];
  for(const q of['g','x','b']){const o=r.o[q+i+'R'];if(o)it.push([r.k.mesh[0][q+i+'R'].geometry,new THREE.Matrix4().multiplyMatrices(I,o.matrixWorld),1,false]);}
  return scan(G.g.r,it,new THREE.Vector3(0,1,0),new THREE.Vector3(0,0,1),w,h,.02);}
const tmp=document.createElement('canvas'),tc=tmp.getContext('2d');
// draws the zones of a scan in the colours that paint(zone) returns: [css colour, opacity]
export function tint(c,S,x,y,w,h,paint){if(tmp.width!==S.w||tmp.height!==S.h){tmp.width=S.w;tmp.height=S.h;}
  const by=new Map();for(const[q,Z]of S.zones){const p=paint(q);if(!p)continue;const k=p.join();if(!by.has(k))by.set(k,[p,[]]);by.get(k)[1].push(Z.c);}
  for(const[p,L]of by.values()){tc.globalCompositeOperation='source-over';tc.clearRect(0,0,S.w,S.h);for(const e of L)tc.drawImage(e,0,0);tc.globalCompositeOperation='source-in';tc.fillStyle=p[0];tc.fillRect(0,0,S.w,S.h);c.globalAlpha=p[1];c.drawImage(tmp,x,y,w,h);}c.globalAlpha=1;}
