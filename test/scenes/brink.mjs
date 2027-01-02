// A losing fight: hull 30, a crowd, and no mercy. What happens at the moment you should die?
export default{mode:'capture',seed:11,frames:[1,1.5,1.9,2.3,2.8,3.4,4,4.8,6],setup:G=>{G.calm=false;G.player.calm=0;G.player.hp=14;for(const e of G.enemies){e.alert();e.cd=.1;}},each:(G,t,H)=>{if(t>.6&&!H.hit){H.hit=1;const e=H.near();G.player.hurt(60,e?e.x:0,e?e.z:0);}H.fight(t,{});}};
