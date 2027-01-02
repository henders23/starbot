// The results screen after a good fight, won.
export default{mode:'capture',seed:5,size:{width:1366,height:768},frames:[4,8,12,16,22,26],setup:G=>{G.calm=false;G.player.mod.god=true;},each:(G,t,H)=>{if(G.state==='play')H.fight(t,{dive:5,guns:[0,1],gunT:4});if(t>23&&!H.w){H.w=1;G.win();}}};
