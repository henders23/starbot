// A player who dives as often as the game allows.
export default{mode:'capture',seed:5,frames:[1.5,3,4.5,6,8,10,12,14,16],setup:G=>{G.calm=false;G.player.calm=0;for(const e of G.enemies)e.alert();},each:(G,t,H)=>{H.fight(t,{dive:.9});const s=window.X||(window.X={slow:0});if(G.ts<.5)s.slow+=1/60;s.near=G.stats.near;s.focus=+G.player.focus.toFixed(2);}};
