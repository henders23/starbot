// Ordinary shooting distance, no slow motion: can you tell robots from the room? The same moments with and without the light round each robot's edge.
export default{mode:'capture',frames:[.8,1.6,2.4,4,5.4,6.8],setup:G=>{G.calm=false;G.player.hp=100;G.player.mod.god=true;for(const e of G.enemies)e.alert();},each:(G,t,H)=>H.fight(t,{}),
  twin:(G,on)=>G.scene.traverse(o=>{const u=o.material?.userData?.u?.uRim;if(!u)return;u.keep??=u.value.clone();on?u.value.copy(u.keep):u.value.set(0,0,0,0);})};
