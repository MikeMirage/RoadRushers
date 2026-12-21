import * as THREE from 'three';
import {rivalTeam} from './rival-identity.js';
import {teamMark} from './team-liveries.js';

export function createPlayerMarker(){
  // A short, thin rear arc on the road. Opaque car geometry occludes it.
  const marker=new THREE.Mesh(new THREE.RingGeometry(1.70,1.74,48,1,Math.PI*.12,Math.PI*.76),
    new THREE.MeshBasicMaterial({color:'#ff78b5',depthTest:true,depthWrite:false,transparent:true,opacity:.28,toneMapped:false}));
  marker.name='player-ground-marker';marker.rotation.x=-Math.PI/2;marker.renderOrder=1;marker.visible=false;return marker;
}

export function rivalLabelPlacement(pose,vehicle,camera,width,height,grid=false){
  const head=(vehicle.design?.cabin[4]??1.45)+.4;
  const point=new THREE.Vector3(pose.x,pose.y+head,pose.z),distance=point.distanceTo(camera.getWorldPosition(new THREE.Vector3()));
  if(distance>180)return null;
  point.project(camera);
  if(point.z< -1||point.z>1||Math.abs(point.x)>1||Math.abs(point.y)>1)return null;
  const x=(point.x+1)*width/2,y=(1-point.y)*height/2;
  if(x<14||x>width-14||y<(grid?34:75)||y>height-44)return null;
  return {x,y,distance};
}

// Use the actual canvas transform so rotation, zoom and pixel ratio match
// the car, including overhead cameras and reduced motion on older phones.
export function canvasLabelPlacement(pose,transform,ratio,width,height,grid=false){
  const {a,b,c,d,e,f}=transform;
  const x=(a*pose.x+c*pose.z+e)/ratio;
  const center=(b*pose.x+d*pose.z+f)/ratio;
  const scale=Math.hypot(a,b)/ratio;
  const y=grid?center+10:center-scale*2.4-3;
  if(x<8||x>width-8||y<30||center>height-10)return null;
  return {x,y,center,scale,side:grid?(x<width*.45?-1:1):0,distance:Math.hypot(x-width/2,center-height/2)/scale};
}

const overlaps=(a,b)=>a.left<b.right+3&&a.right>b.left-3&&a.top<b.bottom+3&&a.bottom>b.top-3;
export function tagPosition({x,y,side},half,width,grid,occupied){
  if(side)x=Math.max(half+4,Math.min(width-half-4,x+side*(half+21)));
  const middle=Math.max(half+4,Math.min(width-half-4,x));
  if(Math.abs(x-middle)>(grid?32:0))return null;
  const size=grid?26:18;
  for(let offset=0;offset<=(grid?2:0);offset++){
    const anchor=y-offset*(size+4);
    const rect={left:middle-half,right:middle+half,top:anchor-size,bottom:anchor+3};
    // The clock and position return at GO. Keep their band clear on both
    // renderers even when the field stretches toward the top of the road.
    if(rect.top<(grid?3:96))return null;
    if(occupied.some(o=>overlaps(o,rect)))continue;
    return {x:middle,y:anchor,rect};
  }
  return null;
}

/** Lightweight screen-space names, with no extra WebGL context or text textures. */
export class RivalNameTags{
  constructor(container){
    this.layer=document.createElement('div');this.layer.className='rival-name-layer';this.layer.setAttribute('aria-hidden','true');container.append(this.layer);this.labels=[];
  }
  setSession(session){
    this.session=session;this.layer.replaceChildren();this.labels=[];
    for(const racer of session?.rivals||[]){
      const element=document.createElement('span'),team=rivalTeam(racer.name);
      element.className='rival-name-tag';element.hidden=true;
      element.style.setProperty('--pilot-colour',team.primary);
      element.innerHTML=teamMark(team);
      element.append(document.createTextNode(racer.name));
      this.layer.append(element);this.labels.push({racer,element});
    }
  }
  update(camera,width,height,alpha){
    if(!this.labels.length)return;
    const grid=document.body.dataset.state==='countdown';
    // In the low frontal shot the first two cars hide the following rows.
    // Reveal all rows together when the camera cuts to the high rear view.
    const lead=grid&&this.labels.length>1&&this.session.racers.find(r=>r.slot===0)?.drive;
    const front=lead&&(camera.position.x-lead.x)*Math.sin(lead.heading)+(camera.position.z-lead.z)*Math.cos(lead.heading)>0;
    this.position(width,height,alpha,grid,(pose,vehicle,slot)=>
      front&&slot>1?null:rivalLabelPlacement(pose,vehicle,camera,width,height,grid));
  }
  updateCanvas(transform,ratio,width,height,alpha){
    if(!this.labels.length)return;
    const grid=document.body.dataset.state==='countdown';
    const occupied=[];
    if(!grid){
      const me=canvasLabelPlacement(this.session.player.drive,transform,ratio,width,height);
      if(me){
        const radius=me.scale*2.6;
        occupied.push({left:me.x-radius,right:me.x+radius,top:me.center-radius,bottom:me.center+radius});
      }
    }
    this.position(width,height,alpha,grid,
      pose=>canvasLabelPlacement(pose,transform,ratio,width,height,grid&&this.labels.length>1),occupied);
  }
  position(width,height,alpha,grid,project,occupied=[]){
    const candidates=[];
    for(const label of this.labels){
      const pose=label.racer.livePose??label.racer.drive.interpolated(alpha);
      label.shown=false;
      if(pose.offStage)continue;
      const p=project(pose,label.racer.drive.vehicle,label.racer.slot);
      if(p)candidates.push(Object.assign(label,p));
    }
    candidates.sort((a,b)=>a.distance-b.distance);
    if(grid&&document.body.dataset.rallyGrid!=='led'){
      const center=height*.17;
      occupied.push({left:width/2-36,right:width/2+36,top:center-46,bottom:center+46});
    }
    let shown=0;
    for(const label of candidates){
      if(shown>=8)break;
      const compact=label.side&&width<=360;
      const half=grid?Math.min(59,compact?label.racer.name.length*3.8+16:label.racer.name.length*4.6+21):Math.min(42,label.racer.name.length*3.1+6);
      const pos=tagPosition(label,half,width,grid,occupied);
      if(!pos)continue;
      occupied.push(pos.rect);label.shown=true;shown++;
      label.element.style.transform=`translate3d(${pos.x.toFixed(1)}px,${pos.y.toFixed(1)}px,0) translate(-50%,-100%)`;
      label.element.style.opacity=grid?'1':String(Math.min(.85,Math.max(.25,1-label.distance/220)));
    }
    // Toggling display twice on every frame invalidates layout even when a
    // label stayed visible. Commit only actual changes after overlap tests.
    for(const label of this.labels)if(label.element.hidden===label.shown)label.element.hidden=!label.shown;
  }
}
