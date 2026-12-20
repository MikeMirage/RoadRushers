// Save keys and event IDs are stable. The four workshop chassis are the
// source for the entire grid. Keep this order append-only for placeholder IDs.
const models=['apex','stratos','velo','raptor'];
const main={coda:['raptor','Badlands R'],apex:['apex','Evo Rally'],velo:['velo','Kobra 427'],stratos:['stratos','Orbite HF']};
const copies=[
  'c7-sport','bambino','borough','kafer','parisienne','bubble','montane','sovereign','gullwing',
  'speedwell','deesse','deuce','belvedere','stingray','mustang','camaro','charger','challenger',
  'firebird','gto','viper','hakone','aichi','rotor','midori','hachiro','fairwind','boxer','delta',
  'turbine','neun','rosso','cuneo','miura','testa','woking','molsheim','modena','enduro','volt',
  'willy','moorland','trailmaster','bronco','gelande','raptor','kombu','dune','superbird','seven'
];
const slots=new Map();
for(const [id,[model,name]] of Object.entries(main))slots.set(id,{id,model,name,placeholder:false,skin:0});
copies.forEach((id,i)=>{
  const model=models[i%4],skin=(10+Math.floor(i/4))%20+1;
  slots.set(id,{id,model,skin,placeholder:true,name:'placeholder_'+String(i+1).padStart(3,'0')});
});
// Promote a slot in place. Removing it from copies would renumber all later awards.
slots.set('c7-sport',{id:'c7-sport',model:'c7-sport',name:'Stingrai GT',placeholder:false,skin:0});
// P2 trial only. Keep it out of the ordered list of awards and purchases.
const preview={id:'s15',model:'s15',name:'Silver S15',placeholder:false,skin:0};
export const catalogSlot=id=>id===preview.id?preview:slots.get(id)??slots.get('apex');
export const slotKeys=[...slots.keys()];
