// Red lanes on the roof: something is about to come through here. lane(x0,x1,z0,z1,seconds) fills up as the time runs out.
import * as THREE from '../../vendor/three.module.min.js';
export class Marks{
  constructor(w,n=6){this.w=w;this.a=[];const g=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);this.m=[...Array(n)].map(()=>{const m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,uniforms:{k:{value:0},s:{value:new THREE.Vector2(1,1)},t:{value:0},d:{value:-1}},
    vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 u;uniform float k,t,d;uniform vec2 s;void main(){vec2 p=u*s;vec2 e=min(p,s-p);float b=smoothstep(.16,.06,min(e.x,e.y)),c=step(.5,fract((p.x-abs(p.y-s.y*.5)*d)*.28+t*2.2*d)),f=step(1.-u.x,k);gl_FragColor=vec4(vec3(1.,.09,.03)*(b*2.4+c*(.16+f*.5)+.05+f*.1)*(.75+.25*sin(t*18.)),1.);}'}));
    m.position.y=.03;m.renderOrder=4;m.visible=false;m.frustumCulled=false;w.scene.add(m);return m;});w.off.push(()=>{for(const m of this.m)m.material.dispose();});}
  lane(x0,x1,z0,z1,T,d=-1){const m=this.m.find(m=>!m.visible)||this.m[0];m.visible=true;m.position.set((x0+x1)/2,.03,(z0+z1)/2);m.scale.set(x1-x0,1,z1-z0);m.material.uniforms.s.value.set(x1-x0,z1-z0);m.material.uniforms.d.value=d;m.t=0;m.T=T;return m;}
  clear(){for(const m of this.m)m.visible=false;}
  update(dt){for(const m of this.m)if(m.visible){m.t+=dt;if(m.t>m.T){m.visible=false;continue;}m.material.uniforms.k.value=m.t/m.T;m.material.uniforms.t.value+=dt;}}
}
