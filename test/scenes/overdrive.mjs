// A long combo in the arena.
export default{mode:'survive',seed:5,frames:[6,10,12,13,14,15,16,17,18.5,20,22,24],setup:G=>{G.mission.S.wave=5;G.player.mod.god=true;G.combo=8;G.comboT=9;},each:(G,t,H)=>{H.fight(t,{dive:6,guns:[0,1],gunT:5});G.comboT=Math.max(G.comboT,1);}};
