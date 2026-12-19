/** Personal checkpoint feedback, not an online result verifier. Times are
 * simulation seconds since the standing start, never wall-clock timestamps. */
export const TIME_ATTACK_GATES=Object.freeze(Array.from({length:8},(_,index)=>(index+1)/8));
const MAX_PROGRESS_STEP=.06; // Same per-physics-tick bound as LapTracker.
const EPSILON=1e-7;
const validProgress=value=>Number.isFinite(value)&&value>=0&&value<1;
const validElapsed=value=>Number.isFinite(value)&&value>=0;

/** A reference belongs to one complete attempt under exactly the same rules. */
export function validSplitReference(record,contextKey){
  if(typeof contextKey!=='string'||!contextKey||record?.version!==1||record.contextKey!==contextKey)return false;
  if(!Array.isArray(record.gates)||record.gates.length!==8||!record.gates.every((gate,index)=>gate===TIME_ATTACK_GATES[index]))return false;
  if(!Array.isArray(record.times)||record.times.length!==8||!Number.isFinite(record.duration)||record.duration<=0||record.duration>86400)return false;
  let previous=0;
  for(const time of record.times){if(!Number.isFinite(time)||time<=previous||time>record.duration)return false;previous=time;}
  return previous===record.duration;
}

function copyReference(record){
  return {version:1,contextKey:record.contextKey,gates:[...record.gates],times:[...record.times],duration:record.duration};
}

/** One standing-start attempt. Feed every physics tick AFTER LapTracker.step;
 * pass its returned lap time on the finishing tick. Pause by feeding no ticks.
 * Backtracking costs time but never awards a checkpoint twice. Recovery or a
 * teleport invalidates this attempt; only reset() can make it eligible again. */
export class TimeAttackSplits{
  constructor({contextKey,reference=null}={}){
    if(typeof contextKey!=='string'||!contextKey)throw new TypeError('A time-attack rules context is required.');
    this.contextKey=contextKey;
    this.reset({reference});
  }

  reset({progress=0,elapsed=0,reference=this.reference}={}){
    this.reference=validSplitReference(reference,this.contextKey)?copyReference(reference):null;
    this.previousProgress=progress;this.previousElapsed=elapsed;this.startedAt=elapsed;
    this.times=[];this.nextGate=0;this.lastSplit=null;this.finished=false;this.valid=true;this.invalidReason=null;
    if(!validElapsed(elapsed)||!validProgress(progress)||Math.abs(progress)>EPSILON)this.invalidate('invalid-start');
    return this;
  }

  invalidate(reason='invalid-attempt'){
    this.valid=false;this.invalidReason=reason;this.lastSplit=null;
    return null;
  }

  /** Recovered checkpoints must not retain earlier, now incomparable splits. */
  rewind(){return this.invalidate('recovery');}

  step(elapsed,progress,{completedTime=null,respawned=false}={}){
    if(!this.valid||this.finished)return null;
    if(respawned)return this.invalidate('recovery');
    if(!validElapsed(elapsed)||!validProgress(progress))return this.invalidate('invalid-sample');
    const span=elapsed-this.previousElapsed,previous=this.previousProgress;
    let delta=progress-previous;
    if(delta<-.5)delta+=1;
    if(delta>.5)delta-=1;
    if(span<0||span===0&&delta!==0)return this.invalidate('non-monotonic-clock');
    if(span===0)return null;
    if(Math.abs(delta)>MAX_PROGRESS_STEP)return this.invalidate('progress-jump');
    const before=this.previousElapsed;
    this.previousElapsed=elapsed;this.previousProgress=progress;
    const finishCrossing=delta>0&&previous>.94&&progress<.06;
    if(completedTime!==null&&(!finishCrossing||this.nextGate!==7))return this.invalidate('unexpected-finish');
    if(delta<=0)return null;

    const gate=TIME_ATTACK_GATES[this.nextGate];
    if(this.nextGate<7&&previous<gate&&progress>=gate){
      const time=before+span*(gate-previous)/delta-this.startedAt;
      return this.record(time,false);
    }
    if(finishCrossing&&this.nextGate===7){
      const time=before+span*(1-previous)/delta-this.startedAt;
      if(!Number.isFinite(completedTime)||completedTime<=0||Math.abs(completedTime-time)>EPSILON)return this.invalidate('unconfirmed-finish');
      return this.record(completedTime,true);
    }
    return null;
  }

  record(time,finished){
    const index=this.nextGate,previous=this.times[index-1]??0;
    if(!Number.isFinite(time)||time<=previous||time>86400)return this.invalidate('invalid-split-time');
    this.times.push(time);this.nextGate++;this.finished=finished;
    const referenceTime=this.reference?.times[index]??null;
    const referenceSector=referenceTime===null?null:referenceTime-(this.reference.times[index-1]??0);
    this.lastSplit={index:index+1,progress:TIME_ATTACK_GATES[index],time,
      delta:referenceTime===null?null:time-referenceTime,
      sectorTime:time-previous,sectorDelta:referenceSector===null?null:time-previous-referenceSector,finished};
    return {...this.lastSplit};
  }

  /** Incomplete/invalid attempts never become references for later runs. */
  snapshot(){
    if(!this.valid||!this.finished)return null;
    const record={version:1,contextKey:this.contextKey,gates:[...TIME_ATTACK_GATES],times:[...this.times],duration:this.times.at(-1)};
    return validSplitReference(record,this.contextKey)?record:null;
  }
}
