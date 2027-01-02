// How much is written across a busy fight?
export default{mode:'capture',seed:12,frames:[3,4,5,6,7,8,9,10,11],setup:G=>{G.calm=false;G.player.mod.god=true;G.player.own.fill(true);for(const e of G.enemies)e.alert();},each:(G,t,H)=>H.fight(t,{dive:5,guns:[0,1,2],gunT:4})};
