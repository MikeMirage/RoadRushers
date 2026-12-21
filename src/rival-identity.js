// The order is part of saved duel seeds and cup standings. New paint and
// crests belong to the pilot, even when an event provides a different car.
export const rivalPilots=[
 ['NOVA.7','Fénix','#327d9c','#ef223c','#ffba42','#27081c'],
 ['Mika','Boreal','#c44a32','#15c599','#aafaff','#072b3a'],
 ['HACHI','Toro','#61913b','#c83539','#ffffff','#060612'],
 ['Río','Marea','#67579c','#8f38ec','#1ffff5','#33155c'],
 ['VOLT','Relámpago','#ba8127','#ffbf15','#111827','#ffed66'],
 ['Luna','Eclipse','#ad446d','#dd4db8','#fff2cc','#471964'],
 ['ApexKid','Apex','#357c68','#067457','#dbfe74','#033e30'],
 ['KAI_88','Koi','#4166a6','#0c63ef','#e7f6ff','#0a2561'],
 ['Cobalt','Vector','#557482','#1432bc','#65f5fe','#0d1642'],
 ['Sora','Sol Rojo','#a97038','#ff7c27','#ffffff','#742100'],
 ['DRIFTY','Ciclón','#b53d31','#d6322e','#faee6a','#571722'],
 ['Frost','Polar','#1dbdda','#0c97c0','#f7ffff','#114767'],
 ['LYNX.19','Lince','#d2427f','#a1156e','#ffd8f6','#340b28'],
 ['Ida','Cometa','#f18622','#f58918','#34113e','#ffcd60'],
 ['Nord_6','Brújula','#5951c6','#4835c9','#f1f1fe','#14104f'],
 ['Falk','Halcones','#008b63','#038e59','#e6ff89','#03392b']
].map(([name,symbol,color,primary,secondary,band])=>({name,color,team:{name:symbol,symbol,primary,secondary,band}}));

export const rivalIndex=name=>Math.max(0,rivalPilots.findIndex(p=>p.name===name));
export const rivalTeam=name=>rivalPilots[rivalIndex(name)].team;
