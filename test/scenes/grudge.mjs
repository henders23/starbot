// Scrapped, then straight back in: does the fight remember you?
export default{mode:'capture',seed:21,size:{width:1366,height:768},frames:[2,5.5,10,13,14,15.3,18,22,28],setup:G=>{G.calm=false;G.player.calm=0;if(G.edge)G.edge.n=0;G.player.mod.god=true;for(const e of G.enemies)e.alert();},each:(G,t,H)=>{
 if(t>2.5&&!H.a&&H.near()){H.a=1;const P=G.player,e=H.near();P.mod.god=false;P.inv=0;P.calm=0;P.hurt(900,e.x,e.z);}
 if(t>6.5&&!H.b){H.b=1;G.begin('capture',0);G.calm=false;G.player.mod.god=true;for(const e of G.enemies)e.alert();H.n=0;}
 if(G.state==='play'){H.fight(t,{dive:6});const e=G.grudge?.e;if(e&&G.world.sees(G.player,G.player.y+1.4,e,e.cy)){H.face(e.x,e.cy,e.z);G.I.fire=true;}}if(t>27&&!H.w){H.w=1;G.win();}}};
