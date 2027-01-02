import {plan} from '../starmap/plans.js';
// Planning estimates, in minutes, for a new pilot on normal difficulty.
const sections=[
  ['01   Boarding & destruction','capture remix wreck ram trojan'],
  ['02   Giants','kraken goliath kaiju dinos franken'],
  ['03   Survival & defence','hold stand survive zombie airraid'],
  ['04   Special operations','planetfall breakin heist maze kennels train gladiator'],
  ['05   Weapons playground','range tour']
];
const estimates={
  capture:[2,12],remix:[3,12],wreck:[3,10],ram:[4,10],trojan:[3,8],
  kraken:[4,12],goliath:[4,12],kaiju:[2,7],dinos:[4,10,'dinos'],franken:[5,15],
  hold:[3,10],stand:[4,6],survive:[3,0,'defend'],zombie:[4,12],airraid:[3,8,'airraid'],
  planetfall:[4,9],breakin:[3,10],heist:[4,10],maze:[5,12],kennels:[4,10],train:[3,8],
  gladiator:[4,10],range:[0,0,'range'],tour:[0,0,'tour']
};
function label(tag,s=''){const e=document.createElement(tag);e.textContent=s;return e;}
export function sorties(G,modes){
  const root=document.getElementById('quick'),back=document.getElementById('bQbk');
  const pane=label('aside'),cv=label('canvas'),list=label('div'),title=label('h3'),description=label('p'),info=label('strong'),record=label('p');
  const buttons=new Map(modes.map(m=>[m.id,document.getElementById('q-'+m.id)]));
  for(const [section,ids] of sections){
    list.append(label('h4',section));
    for(const id of ids.split(' '))if(buttons.get(id)){list.append(buttons.get(id));buttons.delete(id);}
  }
  list.append(...buttons.values(),back);list.id='sortieList';
  pane.append(label('h4','Quick battle   /   Tactical preview'),title,cv,description,info,record);
  root.append(list,pane);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let key,progress=0;
  G.preview={
    choose(b){
      if(root.hidden)return;
      if(b.id==='q-capture')list.scrollTop=0;else b.scrollIntoView({block:'nearest'});
      const id=b.id.slice(2),m=modes.find(q=>q.id===id);
      if(!m)return;
      const [level,mins,type]=estimates[id]||[3,0,'tour'];
      title.textContent=m.quick[0];description.textContent=m.quick[1];
      info.textContent=(level?'Threat '+level+' / 5':'Training')+'    •    '+(mins?'~'+mins+' min':'Open ended');
      const best=G.best.sorties?.[id];
      record.textContent=best?'Best   /   '+best.kills+' scrapped   •   ×'+best.combo+' combo':'No combat record';
      key=type||m.type;progress=0;
      this.tick(0);
    },
    tick(dt){
      if(!key||root.hidden)return;
      progress+=dt;
      if(dt&&reduced.matches)return;
      plan(cv,key,reduced.matches?.56:(progress/6+.1)%1);
    }
  };
}
