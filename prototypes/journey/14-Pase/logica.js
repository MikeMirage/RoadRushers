globalThis.PRLPase=(()=>{
 const free=[4,5,6,7,8,9,10,11],plus=[8,12,16,20,24,28,32,40];
 const details={model:'neun',name:'Karrera 992',grade:376,paint:'Vektor Sprint',engine:1,turbo:1};
 const display=(p,i)=>({...p,gems:free[i],turboGems:plus[i],car:i===7});
 const sum=a=>a.reduce((n,m)=>n+m,0);
 const totals={free:sum(free),turbo:sum(free)+sum(plus)};
 function state(s,period){
   if(s.passPeriod!==period){
     s.passPeriod=period;s.passPlus=[];s.turboPreview=false;
     s.passVehicle=s.pass?.includes(7)&&s.owned.includes(details.model);
   }
   return s;
 }
 function award(s,step,i,lane,n,period){
   if(!Number.isInteger(i)||i<0||i>=free.length||!['free','turbo'].includes(lane)||!step||step.races>n||s.passPeriod!==period)return null;
   const gold=lane==='turbo',list=gold?s.passPlus:s.pass;
   if(list.includes(i)||gold&&!s.turboPreview)return null;
   const r=display(step,i);
   const entry={cr:(gold?r.turbo:r.cr)||0,gems:gold?r.turboGems:r.gems,cards:gold?0:r.cards||0,car:false,kit:false,repeated:false};
   list.push(i);
   s.cr+=entry.cr;s.gems+=entry.gems;
   if(!r.car)return entry;
   if(!s.passVehicle){
      entry.repeated=s.owned.includes(details.model);
      if(!entry.repeated){entry.car=true;s.owned.push(details.model)}
      else s.cardsByCar[details.model]=(s.cardsByCar[details.model]||0)+10;
      s.passVehicle=true;
   }
   if(gold){
     s.seasonKit={model:details.model,skin:'c992-racing-vektor',label:details.paint,engine:1,turbo:1};
     entry.kit=true;
   }
   return entry;
 }
 function pending(s,steps,n,preview=false){
   const rows=[];
   steps.forEach((raw,i)=>{
     const p=display(raw,i);
     if(p.races>n)return;
     if(!preview&&!s.pass.includes(i))rows.push({p,i,lane:'free',cr:p.cr||0,gems:p.gems,cards:p.cards||0,car:p.car});
     if((preview||s.turboPreview)&&!s.passPlus.includes(i))rows.push({p,i,lane:'turbo',cr:p.turbo,gems:p.turboGems,cards:0,car:p.car});
   });
   return {rows,cr:sum(rows.map(r=>r.cr)),gems:sum(rows.map(r=>r.gems)),cards:sum(rows.map(r=>r.cards)),car:rows.some(r=>r.car)};
 }
 function batch(s,steps,n,period){
   if(s.passPeriod!==period||!Number.isInteger(n)||n<0)return null;
   const offer=pending(s,steps,n);
   if(!offer.rows.length)return null;
   const receipts=offer.rows.map(r=>award(s,r.p,r.i,r.lane,n,period));
   if(receipts.some(v=>!v))throw Error('Premios pendientes inconsistentes');
   return {...offer,car:receipts.some(v=>v.car),kit:receipts.some(v=>v.kit),repeated:receipts.some(v=>v.repeated)};
 }
 return Object.freeze({details,totals,display,state,award,pending,batch});
})();
