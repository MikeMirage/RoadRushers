// GPU work may finish several frames after submission. Keep each result tied
// to its original frame, even if that slot has already left the rolling window.
const MAX_PENDING=4,MAX_AGE=120;

export class GPUProbe {
  constructor(renderer){
    this.pending=[];
    this.canvas=renderer.domElement;
    this.restore=()=>{
      try{
        this.gl=renderer.getContext?.();
        this.ext=this.gl?.getExtension?.('EXT_disjoint_timer_query_webgl2');
      }catch{this.ext=null;}
    };
    this.lost=()=>{
      // The context has already invalidated all its handles. Do not pass
      // those handles to a newly restored context.
      this.ext=this.active=null;
      this.pending.length=this.next=0;
    };
    this.canvas?.addEventListener?.('webglcontextlost',this.lost);
    this.canvas?.addEventListener?.('webglcontextrestored',this.restore);
    this.restore();
    this.next=0;
  }

  get supported(){return Boolean(this.ext);}

  begin(frame){
    if(!this.ext||this.active||frame.id<this.next||this.pending.length>=MAX_PENDING)return;
    // Alternate intervals so an every-other-frame shadow update is sampled
    // both on and off. Never take ownership of an external elapsed query.
    this.next=frame.id+(frame.id%7===1?3:4);
    const {gl,ext}=this;
    try{
      if(gl.getQuery(ext.TIME_ELAPSED_EXT,gl.CURRENT_QUERY))return;
      const query=gl.createQuery();
      if(!query)return;
      this.active={query,frame,id:frame.id};
      gl.beginQuery(ext.TIME_ELAPSED_EXT,query);
    }catch{
      if(this.active)this.release(this.active.query);
      this.active=this.ext=null;
      this.clear();
    }
  }

  end(){
    if(!this.active)return;
    const ticket=this.active;
    this.active=null;
    try{
      this.gl.endQuery(this.ext.TIME_ELAPSED_EXT);
      this.pending.push(ticket);
    }catch{
      this.release(ticket.query);
      this.ext=null;
      this.clear();
    }
  }

  poll(id){
    const ticket=this.pending[0];
    if(!ticket||id-ticket.id<2)return;
    const {gl,ext}=this,{query,frame}=ticket;
    try{
      // A clock discontinuity invalidates the whole outstanding batch.
      if(gl.getParameter(ext.GPU_DISJOINT_EXT)){this.clear();return;}
      if(frame.id===ticket.id&&id-ticket.id<=MAX_AGE){
        if(!gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE))return;
        const ns=gl.getQueryParameter(query,gl.QUERY_RESULT);
        if(Number.isFinite(ns)&&ns>0)frame.gpu=ns/1e6;
      }
      this.pending.shift();
      this.release(query);
    }catch{
      this.ext=null;
      this.clear();
    }
  }

  release(query){
    try{this.gl.deleteQuery(query);}catch{ /* Context already gone. */ }
  }

  clear(){
    for(const {query} of this.pending)this.release(query);
    this.pending.length=this.next=0;
  }

  reset(){
    this.end();
    this.clear();
  }

  dispose(){
    this.reset();
    this.canvas?.removeEventListener?.('webglcontextlost',this.lost);
    this.canvas?.removeEventListener?.('webglcontextrestored',this.restore);
    this.ext=this.gl=this.canvas=this.restore=null;
  }
}
