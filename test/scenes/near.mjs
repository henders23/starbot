// Things right up against the camera: robots behind you, crates at your shoulder. Then your back to the wall.
export default{mode:'capture',seed:8,frames:[1,1.8,2.6,3.2,3.8,4.4,5,5.6,6.2],setup:G=>{G.calm=false;const p=G.player;p.mod.god=true;p.x=8;p.z=3;p.yaw=Math.PI/2;for(const[n,x,z]of[['trooper',4.9,2.4],['hunter',4.6,1.2],['crusher',5.6,.2],['trooper',16,3],['hunter',18,4]])G.spawn(n,x,z,{yaw:1.57});},
  each:(G,t,H)=>{H.fight(t,{});const P=G.player;P.yaw=Math.PI/2+Math.sin(t)*.5;P.pitch=0;G.I.fire=true;const K=G.keys;K.KeyW=0;K.KeyS=1;}};
