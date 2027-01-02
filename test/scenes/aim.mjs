// Aiming down the sights in the thick of it. Same moment, both ways.
export default{mode:'capture',seed:5,frames:[3,4,5.5,7,8.5,10],setup:G=>{G.calm=false;G.player.mod.god=true;for(const e of G.enemies)e.alert();},each:(G,t,H)=>{H.fight(t,{dive:5,guns:[0,1],gunT:4});G.I.aim=t>2.3&&t%4<3.6;},twin:(G,on)=>{G.noAimQuiet=!on;G.aimA=on&&G.I.aim?1:0;}};
