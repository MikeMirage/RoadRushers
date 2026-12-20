import {smoothStep} from './rally-stage.js';

// The same contact strip as the workshop's Baches programme. Sample in
// metres, so the rear axle reaches the same bump after the front axle.
export function roughRoad(s,side){
  return .015*Math.sin(1.63*s+side*.4)+.011*Math.sin(3.3*s+side)
    +.04*Math.max(0,Math.cos(.94*s+side*.63))**8;
}

// A common road-space field for the desert mesh, tyres and suspension.
// Resolve long dunes on the ground grid. Leave the short wind ripples to
// the contact patches instead of tessellating 5.5 km of mountain road.
export function sandProfile(circuit){
  const length=circuit.length;
  const deck=circuit.layout?.sections?.find(s=>s.spec.kind==='bridge');
  return (m,x,edge,grade,fine=false)=>{
    if(edge>=-.35||m<=0||m>=length)return 0;
    let mask=smoothStep(.35,2.6,-edge)*smoothStep(0,9,Math.min(m,length-m));
    if(deck)mask*=smoothStep(0,7,Math.max(deck.from-m,m-deck.to));
    if(mask<=0)return 0;
    const slope=smoothStep(.02,.12,Math.abs(grade||0));
    // Alternating compacted stretches and wind-scoured sections. Ridges
    // cross the road diagonally and kick individual corners of the car.
    const patch=.5+.29*Math.sin(m*.063+x*.23)+.21*Math.sin(m*.133-x*.32);
    const strength=.47+.63*patch+.43*slope;
    const crest=m*.302+1.12*Math.sin(m*.044)+x*.29;
    const wave=.061*Math.sin(crest)+.037*Math.sin(.451*m-.66*x+.93*Math.sin(.127*m))
      +.039*Math.max(0,Math.cos(.223*m+.82*x))**4;
    const grain=fine?roughRoad(m+.62*Math.sin(.091*m),x*1.35)*.78:0;
    return mask*strength*(wave+grain);
  };
}
