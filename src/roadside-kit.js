// Painted, reusable modules. Local +Z points toward the road.
const ink=0x182338,cream=0xfff0cc,red=0xe43636,amber=0xffbc28,steel=0x91aec5
export function sled({add,rod}){
  add('box',ink,0,.24,-.39,.57,.42,1.71)
  for(let i=0;i<9;i++)add('box',0x343646,0,.245,-1.19+i*.193,.64,.465,.05)
  for(const s of [-1,1]){
    const x=s*.48
    add('box',ink,x,.055,.82,.16,.098,1.24)
    add('box',red,x,.14,1.49,.16,.098,.28,-.73)
    rod(steel,.038,x,.1,.78,s*.23,.47,.54)
    rod(red,.057,x,.1,.78,s*.29,.67,.87)
    add('box',amber,s*.433,.53,.77,.038,.12,.74,.15)
    add('box',ink,s*.325,.96,.29,.27,.078,.099)
    rod(steel,.031,0,.76,.52,s*.26,.97,.29)
  }
  add('round',red,0,.57,.72,.84,.57,.99,.17)
  add('box',cream,0,.676,1.207,.55,.124,.04,.17)
  add('round',ink,0,.591,-.39,.61,.298,1.19,.084)
  add('box',red,0,.46,-1.14,.55,.17,.14)
  add('box',0x285276,0,.972,.729,.65,.434,.07,-.55)
  add('box',steel,0,1.16,.614,.66,.036,.088)
}
export function camel({add,rod}){
  const coat=0xd79853,light=0xf5c181
  add('ball',coat,0,1.39,0,.47,.48,.989)
  add('ball',coat,0,1.74,-.16,.358,.503,.529)
  for(const s of [-1,1]){
    for(const z of [-.61,.62]){
      const foot=z+s*.142
      rod(coat,.134,s*.24,1.37,z,s*.24,.65,foot)
      rod(light,.073,s*.24,.67,foot,s*.25,.098,foot-.094)
      add('ball',0x693e32,s*.25,.085,foot-.046,.107,.092,.183)
    }
    add('box',red,.452*s,1.41,-.146,.075,.556,.896)
    add('box',amber,.498*s,1.28,-.146,.026,.097,.89)
    add('box',0x254058,.5*s,1.53,-.147,.029,.168,.72)
    add('ball',coat,s*.154,2.38,1.211,.062,.141,.064)
    add('ball',ink,s*.174,2.312,1.36,.039,.036,.05)
  }
  rod(coat,.18,0,1.26,.614,0,1.61,1.131)
  rod(coat,.153,0,1.53,1.111,0,2.285,1.238)
  add('ball',coat,0,2.265,1.333,.194,.207,.26)
  add('ball',light,0,2.203,1.569,.154,.121,.189)
  rod(ink,.031,0,1.499,-.92,0,.92,-1.13)
}
export function barrier({add}){
  for(const s of [-1,1]){
    add('box',steel,s*.939,.482,0,.063,.95,.08)
    add('box',ink,s*.939,.056,0,.18,.108,.62)
    for(const x of [.55,.765])add('box',amber,s*x,.65,.076,.098,.371,.038,0,0,-.43)
  }
  add('box',ink,0,.65,0,2.03,.582,.119)
  add('box',red,0,.412,.068,2.03,.084,.029)
  // PRL stencil
  for(const x of [-.358,-.078,.202])add('box',cream,x,.679,.069,.056,.321,.023)
  for(const x of [-.274,.006]){
    for(const y of [.812,.68])add('box',cream,x,y,.069,.184,.053,.023)
    add('box',cream,x+.079,.747,.069,.052,.149,.023)
  }
  add('box',cream,.052,.609,.069,.064,.186,.024,0,0,.62)
  add('box',cream,.293,.544,.069,.201,.055,.023)
}
export function kiosk({add,rod}){
  for(const s of [-1,1]){
    rod(cream,.04,s*.95,0,0,s*.95,2.25,0)
    add('box',ink,s*.95,.09,0,.21,.17,1.08)
    for(const i of [-2,-1,0,1,2])
      add('box',i%2?cream:red,i*.475,2.14,s*.418,.479,.085,.944,s*.32)
  }
  add('box',0x935232,0,.47,0,2.02,.92,.78)
  add('box',amber,0,.94,0,2.16,.094,.92)
  add('box',0x136b71,0,.56,.399,1.88,.5,.036)
  for(let j=0;j<7;j++){
    const x=-.77+j*.249
    add('tube',j%2?amber:0x06bdbb,x,1.125,.17,.073,.28,.073)
    add('tube',cream,x,1.269,.17,.082,.038,.082)
  }
}
export function reeds({add}){
  for(let i=0;i<11;i++){
    const a=2.4*i,r=.12+.027*i,h=.35+.44*Math.cos(i*4)**2
    add('box',[0x536d35,0x899334,0xbabc4d,0x367044][i%4],r*Math.sin(a),h*.37,r*Math.cos(a),.067,h,.081,.17+i*.075,a)
  }
  for(let i=0;i<3;i++)add('ball',i?0xb77953:0x694841,i*.282-.36,.048,-.316,.24,.14,.203)
}

// One small sign shared by all stalls of this stage. Other vertices read
// the white margin, so the lettering needs no separate overlay draw.
export function stallSign(T,geometry,brand){
  if(typeof document==='undefined')return null
  const canvas=document.createElement('canvas')
  canvas.width=256;canvas.height=64
  const ctx=canvas.getContext('2d')
  if(!ctx)return null
  ctx.fillStyle=brand.background;ctx.fillRect(0,0,256,64)
  ctx.fillStyle=brand.foreground;ctx.font='italic 900 43px Arial, sans-serif'
  ctx.textAlign='center';ctx.fillText(brand.name,128,48,212)
  ctx.fillStyle='#fff';ctx.fillRect(0,0,16,16)
  const {position,normal,color}=geometry.attributes
  const uv=new T.BufferAttribute(new Float32Array(position.count*2),2)
  for(let i=0;i<position.count;i++){
    const y=position.getY(i)
    if(Math.abs(position.getZ(i)-.417)<.001&&normal.getZ(i)>.99&&y<.83){
      uv.setXY(i,.5+position.getX(i)/1.9,.5+(y-.56)/.51)
      color.setXYZ(i,1,1,1)
    }else uv.setXY(i,.03,.89)
  }
  geometry.setAttribute('uv',uv)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  const material=new T.MeshLambertMaterial({vertexColors:true,map})
  material.addEventListener('dispose',()=>map.dispose())
  return material
}
