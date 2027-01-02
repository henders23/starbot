// Dive at a crowd with Space held down.
export default{mode:'capture',seed:5,frames:[.9,1.5,2,2.4,2.8,3.2,3.7,4.4,5.2],setup:G=>{G.calm=false;G.enemies.length=0;const p=G.player;p.x=6;p.z=3;p.yaw=Math.PI/2;for(const[n,x,z]of[['trooper',17,3],['trooper',19,1.5],['hunter',20,4.5],['trooper',23,2.5],['reaper',25,4],['trooper',27,2],['hunter',31,3]])G.spawn(n,x,z,{yaw:-1.57});},
  each:(G,t,H)=>{H.fight(t,{});const K=G.keys;K.KeyA=K.KeyD=K.KeyS=false;if(t<3.6)K.KeyW=1;if(t>.3&&!H.d){H.d=1;G.dive();}if(t<3.4)K.Space=1;}};
