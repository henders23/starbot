// A good mission, the results, the repair yard, and the next fight.
export default{mode:'capture',seed:5,size:{width:1366,height:768},frames:[4,9,12,14,17,19],setup:G=>{G.calm=false;G.player.mod.god=true;for(const e of G.enemies)e.alert();},each:(G,t,H)=>{
 if(G.state==='play')H.fight(t,{dive:5,guns:[0,1],gunT:4});if(t>6&&!H.w){H.w=1;G.stats.bestCombo=44;G.stats.heads=27;G.world.damage=2.1e7;G.win();}
 if(t>10&&!H.y){H.y=1;G.garage.open(()=>{});}if(t>10.5&&t<15&&G.garage.on){for(let i=0;i<1;i++)G.garage.tick(1/60);}
 if(t>13&&!H.p){H.p=1;if(G.honours){G.honours.wear('bill');G.garage.ui();}}
 if(t>15&&!H.b){H.b=1;G.garage.close();G.begin('capture',0);G.calm=false;G.player.mod.god=true;H.n=0;for(const e of G.enemies)e.alert();}}};
