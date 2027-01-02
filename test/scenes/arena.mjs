// Survival arena with a full set of guns.
export default{mode:'survive',frames:[4,6,8,10,12,14,16,18,20,22,25,28],setup:G=>{G.mission.S.wave=4;G.player.own.fill(true);},each:(G,t,H)=>{H.fight(t,{dive:4,guns:[2,3,5,1,4],gunT:4});}};
