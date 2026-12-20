// Unbounded, flat proving ground: no barriers or circuit curvature can disguise
// tire response as collision drag. Shared by the audio lab and the vehicle tests.
export const provingGround={closed:false,length:100000,
  at(progress=0,offset=0){return {x:offset,y:0,z:progress*this.length,heading:0};},
  nearest(x,z){return {x:0,y:0,z,progress:z/this.length,offset:x,tx:0,tz:1,nx:1,nz:0,grade:0,bank:0,supported:true};},
  widthAt(){return 100000;},surfaceAt(progress,surface){return surface==='track'?'asphalt':surface;}};
