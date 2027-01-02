// Running dry in the middle of a fight, twice.
export default{mode:'capture',seed:5,frames:[1.2,1.6,1.85,2,2.2,2.6,3.2,4,4.8],setup:G=>{G.calm=false;const p=G.player;p.mod.god=true;p.ammo[0].m=14;for(const e of G.enemies)e.alert();},each:(G,t,H)=>{H.fight(t,{});const p=G.player;if(p.snap&&p.rel>0&&!p.snapped&&1-p.rel>.6)p.reload();}};
