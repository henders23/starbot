// Why each mission is worth fighting. WHY[place][mission type] = {for, why, order}
//   for    'war' (it hurts the enemy or saves somebody) or 'you' (it makes your robot or fleet stronger)
//   why    one or two sentences for the mission details on the map
//   order  the first on-screen order, 26 letters at most
export const PREMISE='The Crown Fleet melts down worlds to build more ships. You are the one robot it failed to melt.';
const w=(why,order)=>({for:'war',why,order}),y=(why,order)=>({for:'you',why,order});
export const WHY={
  // Act 1, Scrapyard Reach: build a fleet
  tin:{capture:y('You have no ship, and a war takes ships. This one is small, badly guarded, and has guns that could be covering you.','TAKE YOUR FIRST SHIP'),
       wreck:w('This patrol reports everything that moves out here. Blow it up, and nobody hears you coming.','SILENCE THE PATROL')},
  depot:{defend:w('The flagship’s escorts refuel here. Hold the depot and half of them never reach the fight.','CUT OFF THEIR FUEL')},
  mule:{infiltrate:w('It carries the flagship’s alarm codes, and it is about to jump. Get them first, and the Ironmonger won’t know you are aboard.','STEAL THE ALARM CODES')},
  ridge:{stand:w('The mine is lost, but the miners aren’t. Every minute you hold the wall, another transport gets away.','BUY THE MINERS TIME')},
  margin:{ram:w('Slag Dock sends out every ship that comes to take yours back. This one is full of ammunition. Introduce them.','MAKE SLAG DOCK PAY'),
          capture:y('Every bullet in this galaxy comes through this hold. Take the ship and you start each fight fully loaded.','TAKE THE AMMUNITION SHIP')},
  lamp:{maze:w('This relay powers the flagship’s shield. Its crew stopped answering a week ago, so somebody has to go in and turn it off.','FIND THE SHIELD RELAY')},
  ugly:{drop:w('Nothing of yours can cross this galaxy while that gun is firing. Take it, and the road to the flagship is open.','SILENCE THE BIG GUN')},
  gift:{trojan:w('Two hundred fighters sit in this hangar, waiting for your fleet. They will never be this close together again.','GET INTO THE HANGAR')},
  mile:{train:w('Nine cars of armour plate, on their way to the Ironmonger. Stop the convoy before they bolt it on.','STOP THE CONVOY')},
  iron:{capture:y('This ship rules the galaxy, and it can jump to the next one. You need a ride.','TAKE THE FLAGSHIP')},
  // Act 2, The Long Dark: survive what lives here
  cold:{infiltrate:y('You are blind out here, and this scout has the only charts of the Long Dark. Take them before it sees you.','STEAL THE CHARTS')},
  nurse:{zombie:w('It repairs the flagship’s escorts, and now it repairs them after they are dead. End it here, before it docks with anything else.','BURN OUT THE VIRUS')},
  gate:{defend:w('The flagship’s shield draws its power through this gate. Hold it long enough and the shield goes out.','HOLD THE GATE')},
  comfort:{drop:w('Your station is full of people, and this gun is pointed at it. Get there before it has warmed up.','STOP THE GUN')},
  hive:{capture:y('You have fought alone so far. There are robots locked up aboard who would love to help.','FREE THE CREW'),
        wreck:w('The fighters that guard the flagship’s hull live here. Burn the nest and they have nowhere to land.','BURN THE NEST')},
  anvil:{wreck:w('One hit from this platform cuts a ship in half. Your fleet can’t come any closer until it is gone.','BREAK THE GUN PLATFORM'),
         infiltrate:w('The flagship’s alarm runs through this platform. Cut the wire, and its first room is looking the wrong way.','CUT THE ALARM')},
  bye:{stand:w('Nine thousand people live on this station, and the last transports are still loading. It will fall. They don’t have to.','COVER THE TRANSPORTS')},
  deep:{kraken:y('Your ship is the only way home, and something has just wrapped itself round it.','SAVE YOUR SHIP')},
  pit:{arena:y('They took your guns and sold tickets. Win, and you walk out past the flagship’s own docking bay.','WIN YOUR WAY OUT')},
  knife:{franken:w('Its captain has been killed eleven times, and it holds the only way past the black hole. Make twelve the last.','KILL IT FOR GOOD')},
  // Act 3, Crown Fleet: finish it
  dog:{capture:y('This platform has the best turrets they ever built. They would look better pointing the other way.','TAKE THE TURRETS'),
       wreck:w('It is the tripwire for the whole home fleet. Cut a hole in the picket line and bring everyone through.','BREAK THE PICKET LINE')},
  twin:{ram:w('Iron Hearth launches every ship that hunts yours. Give it back one of its own, at full speed.','PUT OUT IRON HEARTH'),
        capture:y('It is a sister to your first ship, with twice the temper. Take it and you can call in one more strike.','TAKE THE SISTER SHIP')},
  ember:{drop:w('This gun guards the front door. Your fleet is already on its way, and it isn’t stopping.','OPEN THE FRONT DOOR')},
  vault:{heist:w('The flagship’s shield runs on a captured star, and the spare is in this safe. Steal it, and the shield stays down.','STEAL THE STAR')},
  bell:{defend:w('The Crown’s guns are fed through this gate. Hold it until they run dry, however long that takes.','STARVE THE GUNS')},
  light:{stand:w('It is the last city they haven’t melted, and it is next. Get as many people out as you can.','GET THEM OUT')},
  wake:{maze:y('They breed hunters down below that smell your ships coming. There is a gun down there too, if you can reach it.','GO DOWN AND GET IT'),
        infiltrate:w('Every alarm in the home fleet starts on this ship. Shut it off and the Crown won’t hear you board.','SHUT OFF THE ALARMS')},
  tall:{goliath:w('It walks in front of the Crown, and your fleet can’t get round it. Somebody has to climb it.','BRING IT DOWN')},
  big:{kaiju:w('They build a warship here every nine days. Today you are bigger than the warships.','FLATTEN THE SHIPYARDS')},
  crown:{capture:w('Every order in this war comes from this bridge. Take it, and the war stops.','END THE WAR')},
};
// counterattacks: the line for the ship you captured, and one for any other
export const RAID_WHY={
  tin:y('It was your first ship. Lose it and you lose its covering fire.','KEEP YOUR FIRST SHIP'),
  margin:y('They want their ammunition back. Without this ship, so do you.','KEEP THE AMMUNITION'),
  hive:y('The robots you freed are aboard, and they aren’t going back in the cells.','PROTECT YOUR CREW'),
  dog:y('You took their best turrets. Show them why they want them back.','KEEP THE TURRETS'),
  twin:y('Hold on to this one and you keep the extra strike.','KEEP THE SISTER SHIP'),
  any:y('A ship you lose takes its bonus with it. Hold on, and it is yours for good.','KEEP YOUR SHIP')};
