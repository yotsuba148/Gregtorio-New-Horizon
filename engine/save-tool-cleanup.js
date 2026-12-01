(function(root){
  'use strict';
  const {retired,remap}=TOOL_CLEANUP;

  function replacement(key){
    return remap.get(key)||key;
  }

  function rewrite(value,field){
    if(!value||typeof value!=='object'||field==='recipe')return value;
    if(Array.isArray(value)){
      if(field==='alternatives')return Array.from(new Set(value.map(replacement).filter(key=>!retired.has(key))));
      for(const item of value)rewrite(item,'');
      return value;
    }
    if(typeof value.k==='string')value.k=replacement(value.k);
    if(value.kind==='item'&&typeof value.key==='string')value.key=replacement(value.key);
    for(const key of Object.keys(value))value[key]=rewrite(value[key],key);
    return value;
  }

  function migrate(S){
    rewrite(S,'');
    SAVE_ITEMS.retire(S,retired);
    for(const m of S.fx?.machines||[]){
      if(TINKER_WORKSTATIONS.family(m.k)!=='toolstation'||!m.workstation)continue;
      if(m.ins[2])m.workstation.recovery.push(m.ins[2]);
      m.ins[2]=null;
    }
  }

  function retireUnusedTinkerForms(S){
    const removed=TOOL_CLEANUP.unusedTinkerForms;
    for(const m of S.fx?.machines||[]){
      const outputs=m.job?.recipe?.out||m.job?.outputs;
      if(Array.isArray(outputs)&&outputs.length&&outputs.every(item=>item&&removed.has(item.k)))m.job=null;
      if(removed.has(m.workstation?.stencilKey))delete m.workstation.stencilKey;
    }
    SAVE_ITEMS.retire(S,removed);
  }

  root.SAVE_TOOL_CLEANUP={migrate,retireUnusedTinkerForms};
})(typeof window!=='undefined'?window:globalThis);
