// Every ship on the map is put together from four hull models. Bow points along +x, each hull is one unit long.
import * as T from '../vendor/three.module.min.js';
const P=Math.PI,spin=(n,m,r,s,o=0)=>Array.from({length:n},(_,i)=>{const a=o+i*2*P/n;return[m,Math.cos(a)*r,0,-Math.sin(a)*r,a,s];});
// [hull, x, y, z, turn, size]
export const KINDS={
  frigate:[['raider',0,0,0,0,1]],
  freighter:[['machine',0,0,0,0,1]],
  carrier:[['escort',0,0,0,0,1],['escort',-.1,-.07,.27,0,.62],['escort',-.1,-.07,-.27,0,.62]],
  knife:[['alien',0,0,0,0,1]],
  cruiser:[['escort',0,0,0,0,1],['machine',-.2,-.1,0,0,.72],['raider',-.24,.06,0,0,.42]],
  platform:spin(3,'escort',.3,.62,P/3),
  station:[...spin(4,'machine',.31,.62),['machine',0,.1,0,.78,.3],['raider',0,-.12,0,0,.4]],
  gate:[...spin(6,'raider',.29,.46),['machine',0,.08,0,.5,.36]],
  train:[['raider',.43,0,0,0,.16],...Array.from({length:6},(_,i)=>['machine',.275-i*.145,0,0,i%2*Math.PI,.155])],
  ring:Array.from({length:10},(_,i)=>{const a=i*P/5;return['machine',Math.cos(a)*.38,0,-Math.sin(a)*.38,a+P/2,.3];}),
  kraken:[['machine',0,0,0,0,.8]],
  walker:[['machine',0,.3,0,0,.62],['raider',.1,.38,0,0,.4]],
  crown:[['alien',.06,.05,0,0,1],['machine',-.2,-.06,.24,.1,.7],['machine',-.2,-.06,-.24,-.1,.7],['escort',-.1,-.14,0,0,.95],['raider',-.36,.12,0,0,.4]]};
export const SRC={};
const raw=s=>{const b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a.buffer;};
// fetched as a blob so the picture counts as the page's own, even inside a sandboxed frame
const img=async src=>{const q=await fetch(new URL(src,import.meta.url));if(!q.ok)throw new Error(src+' '+q.status);const url=URL.createObjectURL(await q.blob()),i=new Image();i.src=url;await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;c.getContext('2d').drawImage(i,0,0);URL.revokeObjectURL(url);const t=new T.CanvasTexture(c);t.flipY=false;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;};
export async function loadHulls(step=()=>{}){let n=0;await Promise.all(['raider','machine','escort','alien'].map(async k=>{const[d,c,m,r]=await Promise.all([import('../ships/'+k+'.js').then(x=>x.default),img(`../ships/${k}_c.jpg`),img(`../ships/${k}_m.jpg`),img(`../ships/${k}_n.jpg`)]);
    const f=(s,Y,w,g)=>{const a=new Y(raw(s)),o=new Float32Array(a.length);for(let i=0;i<a.length;i++)o[i]=g(a[i]);return new T.BufferAttribute(o,w);},g=new T.BufferGeometry(),[lo,hi]=d.uv;
    g.setAttribute('position',f(d.p,Int16Array,3,x=>x/40000));g.setAttribute('normal',f(d.q,Int8Array,3,x=>x/127));const uv=f(d.u,Uint16Array,2,x=>lo+x/65535*(hi-lo));for(let i=0;i<uv.count;i++)uv.setXY(i,d.off[0]+uv.getX(i)*d.rep[0],d.off[1]+uv.getY(i)*d.rep[1]);g.setAttribute('uv',uv);g.setIndex(new T.BufferAttribute(new(d.big?Uint32Array:Uint16Array)(raw(d.i)),1));g.computeBoundingSphere();c.colorSpace=T.SRGBColorSpace;
    SRC[k]={g,m:new T.MeshStandardMaterial({map:c,normalMap:r,normalScale:new T.Vector2(d.ns,d.ns),metalnessMap:m,roughnessMap:m,metalness:d.mr[0],roughness:d.mr[1]})};step(++n/4);}));}
export const mats=([,x,y,z,a,s])=>new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),a),new T.Vector3(s,s,s));
