// Reloj en días civiles. El marcador de visitas avanza al entrar aunque el jugador no cobre.
globalThis.PRLRutina=(()=>{
 const premios=Object.freeze([60,70,80,90,100,120,180]);
 const premio=day=>premios[Math.min(7,day)-1]+Math.max(0,day-7);
 const packet=day=>day<7?null:day===15||(day>15&&day%7===0)?'big':'small';
 const local=(date=new Date())=>Math.floor(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000);
 function boot(s,now=local()){
   if(!s.dailyLog){
     const n=s.day===2?2:1;
     s.dailyLog={seen:s.day,streak:n,claimed:n===2?[1]:[],civil:now,carDay:null};
     if(s.bonus)s.dailyLog.claimed.push(n);
   }
   s.envelopes??=[];
   const delta=now-s.dailyLog.civil;
   if(delta>0){s.dailyLog.civil=now;advance(s,delta);return true;}
   return false;
 }
 function advance(s,n=1){
   if(!Number.isSafeInteger(n)||n<1)throw Error('Selecciona un día posterior.');
   const g=s.dailyLog;
   s.day+=n;s.batch=1;s.dones=[];s.bonus=false;
   if(s.day===g.seen+1)g.streak++;
   else{g.streak=1;g.claimed=[]}
   g.seen=s.day;

 }
 function view(s){
   const g=s.dailyLog,day=g.streak,start=day<=15?1:16+14*Math.floor((day-16)/14);
   const cells=Array.from({length:start===1?15:14},(_,i)=>{
     const pos=i+start;
     return {pos,cr:premio(pos),pack:packet(pos),car:pos===15&&(!g.carDay||g.carDay===s.day-day+15),state:g.claimed.includes(pos)?'cobrado':pos<day?'pasado':pos===day?'hoy':'futuro'};
   });
   return {day,start,xp:10,gems:day>=15?2:day>=7?1:0,cr:premio(day),car:day===15&&!g.carDay,carAwarded:!!g.carDay,pack:packet(day),tomorrow:premio(day+1),paid:g.claimed.includes(day),cells};
 }
 function collect(s,id){
   const v=view(s);
   if(id!==s.day||s.dailyLog.seen!==id||v.paid)return 0;
   s.cr+=v.cr;s.xp+=v.xp;s.gems+=v.gems;s.bonus=true;s.dailyLog.claimed.push(v.day);
   if(v.pack)s.envelopes.push({id:'login-'+s.day,day:s.day,streak:v.day,type:v.pack});
   if(v.car){
     s.dailyLog.carDay=s.day;
     if(!s.owned.includes('kaze240'))s.owned.push('kaze240');
     else s.cardsByCar.kaze240=(s.cardsByCar.kaze240||0)+20;
   }
   return v.cr;
 }
 function grant(s){
   if(!Number.isInteger(s.batch)||s.batch<1||s.batch>3||s.dones.length!==5||![0,1,2,3,4].every(i=>s.dones.includes(i)))return null;
   const id='daily-'+s.day+'-pack-'+s.batch;
   if(s.envelopes.some(e=>e.id===id))return null;
   const item={id,day:s.day,round:s.batch};
   s.envelopes.push(item);
   return item;
 }
 const pending=s=>s.envelopes.filter(e=>!e.opened);
 function open(s,id,pool,qty,draw=Math.random){
   const item=pending(s).find(e=>e.id===id);
   const count=item?.type==='big'?3:1;
   const options=[...new Set(pool)];
   if(!item||options.length<count||!Number.isSafeInteger(qty)||qty<1)return null;
   const cars=[];
   for(let k=0;k<count;k++){
      const dice=draw();
      if(!Number.isFinite(dice)||dice<0||dice>=1)return null;
      cars.push(options.splice(Math.floor(dice*options.length),1)[0]);
   }
   item.opened={cars,qty};
   return item.opened;
 }
 return Object.freeze({premios,packet,local,boot,advance,view,collect,grant,pending,open});
})();
