// The first 30 seconds of the opening fight, as a plain player would see it.
export default{mode:'capture',frames:[1,3,5,7,9,11,14,17,20,23,26,30],setup:G=>{G.calm=false;G.player.hp=100;},each:(G,t,H)=>{H.fight(t,{dive:5,guns:[0,1],gunT:6});}};
