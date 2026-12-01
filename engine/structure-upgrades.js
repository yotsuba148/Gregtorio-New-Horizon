(function(root){
 'use strict';
 var TX=GTTransactions,plans=new WeakMap(),materialsByGroup=new WeakMap();
 function profile(m){return STRUCTURES.profile(m);}
 function groups(m){return (profile(m)||{}).upgrades||[];}
 function materials(group){
  var map=materialsByGroup.get(group);
  if(!map){
   map=new Map();
   group.options.forEach(function(_,grade){
    group.parts(grade).forEach(function(part,index){
     var key=CONTENT.canonicalKey(part.k),old=map.get(key);
     if(!old)map.set(key,{grade:grade,index:index});
    });
   });
   materialsByGroup.set(group,map);
  }
  return map;
 }
 function keys(group){return Array.from(materials(group).keys());}
 function materialGroup(m,key){
  return groups(m).find(function(group){return !group.amounts&&materials(group).has(key);});
 }
 function slots(m,group){
  var value=m.structure?.variant?.[group.field]||0;
  var expected=group.parts(value,m),map=materials(group),actual=new Map();
  for(var item of m.structure?.fixedParts||[]){
   var match=map.get(item.k);
   if(match)actual.set(match.index,item);
  }
  return expected.map(function(part,index){
   var stack=actual.get(index)||null;
   return {key:part.k,amount:part.n,stack:stack};
  });
 }
 function slotChoice(m,group,index,key){
  var selected=materials(group).get(key);
  if(!selected||selected.index!==index||group.allows&&!group.allows(m,selected.grade))return null;
  var part=group.parts(selected.grade,m)[index];
  return part?{key:part.k,grade:selected.grade,capacity:part.n}:null;
 }
 function candidates(m,field,partKey){
  var group=groups(m).find(function(g){return g.field===field;});
  if(!group)return [];
  if(group.amounts)return group.parts(1,m).map(function(part){return part.k;});
  var map=materials(group),target=map.get(CONTENT.canonicalKey(partKey));
  if(!target)return [];
  return Array.from(map.keys()).filter(function(key){return !!slotChoice(m,group,target.index,key);});
 }
 function mismatchHints(m){
  var hints=new Map();
  for(var group of groups(m)){
   if(group.amounts||group.parts(m.structure.variant[group.field]||0,m).length<2)continue;
   var rows=slots(m,group);
   var compatible=rows.find(function(row){return row.stack?.k===row.key;});
   var mixed=rows.find(function(row){return row.stack&&row.stack.k!==row.key;});
   if(compatible&&mixed){
    var installed=GD.items[compatible.key]||compatible.key,required=GD.items[mixed.key]||mixed.key;
    hints.set(mixed.key,installed+'需配'+required);
   }
  }
  return hints;
 }
 function addCounts(list){return STRUCTURE_CORE.counts(list);}
 function signature(m){var s=m.structure;return JSON.stringify([m.k,m.structureSize,s&&s.revision,s&&s.variant,s&&s.fixedParts,s&&s.ports.map(function(p){return [p.uid,p.face,p.k];}),s&&s.wallHoles,m.processingMode]);}
 function parts(m,group,value){return addCounts(TX.clone(group.parts(value,m)));}
 function installed(m,field){
  var group=groups(m).find(function(g){return g.field===field;});if(!group)return null;
  var family=keys(group),actual=addCounts((m.structure&&m.structure.fixedParts||[]).filter(function(p){return family.includes(CONTENT.canonicalKey(p.k));})),value=m.structure&&m.structure.variant[field]||0,valid=Number.isInteger(value)&&value>=0&&value<group.options.length;
  var expected=valid?parts(m,group,value):[],complete=valid&&expected.every(function(p){return actual.some(function(a){return a.k===p.k&&a.n>=p.n;});});
  return {value:value,label:valid?group.options[value]:'无效等级',parts:actual,complete:complete,empty:actual.length===0};
 }
 function preview(S,m,field,value){
  var group=groups(m).find(function(g){return g.field===field;});
  if(!group||value!==null&&(!Number.isInteger(value)||value<0||value>=group.options.length))return {ok:false,code:'PROFILE'};
  if(group.allows&&!group.allows(m,value))return {ok:false,code:'UPGRADE_LIMIT'};
  if(!MULTIBLOCKS.managed(m)||m.structure&&!MULTIBLOCKS.live(m))return {ok:false,code:'STRUCTURE'};
  if(S&&!MULTIBLOCKS.areaFree(S,m))return {ok:false,code:'OCCUPIED'};
  var sig=signature(m),cache=plans.get(m),cacheKey=field+':'+value;
  if(!cache||cache.signature!==sig){cache={signature:sig,values:new Map()};plans.set(m,cache);}
  var prepared=cache.values.get(cacheKey);
  if(!prepared){
  var family=keys(group),current=installed(m,field),next=value===null?[]:parts(m,group,value);
  var delta=new Map();
  next.forEach(function(p){delta.set(p.k,(delta.get(p.k)||0)+p.n);});current.parts.forEach(function(p){delta.set(p.k,(delta.get(p.k)||0)-p.n);});
  var consume=[],refund=[];delta.forEach(function(n,k){if(n>0)consume.push({k:k,n:n});if(n<0)refund.push({k:k,n:-n});});
  // Contents, batch state and power buffers do not determine installed hardware.
  // Keep preview work independent of the amount of cargo in a running factory.
  var candidate={uid:m.uid,k:m.k,structureSize:TX.clone(m.structureSize),processingMode:m.processingMode};
  if(MULTIBLOCKS.live(m))candidate.structure={schema:2,variant:TX.clone(m.structure.variant),fixedParts:TX.clone(m.structure.fixedParts),ports:m.structure.ports.map(function(p){return {uid:p.uid,face:p.face,k:p.k};}),wallHoles:TX.clone(m.structure.wallHoles||[])};
  else MULTIBLOCKS.initializeEmpty(candidate);
  candidate.structure.fixedParts=candidate.structure.fixedParts.filter(function(p){return !family.includes(CONTENT.canonicalKey(p.k));}).concat(next);
  if(value!==null)candidate.structure.variant[field]=value;
  // Derive capabilities from installed parts on a detached entity, never from the player's bag.
  MULTIBLOCKS.invalidate(candidate);var capability=MULTIBLOCKS.validate(candidate);
  prepared={ok:true,field:field,value:value,consume:consume,refund:refund,formed:candidate.structure.formed,errors:candidate.structure.errors.slice(),capability:capability,current:current,changed:consume.length>0||refund.length>0||value!==null&&(!m.structure||m.structure.variant[field]!==value),signature:sig,next:next,family:family};cache.values.set(cacheKey,prepared);
  }
  var owned=new Map();
  if(S)COMMANDS.owned(S).forEach(function(p){owned.set(p.k,(owned.get(p.k)||0)+p.n);});
  var missing=S?prepared.consume.filter(function(p){return (owned.get(p.k)||0)<p.n;}).map(function(p){return {k:p.k,n:p.n-(owned.get(p.k)||0)};}):[];
  return Object.assign(TX.clone(prepared),{missing:missing});
 }
 function changed(m,text){
  if(!MULTIBLOCKS.live(m))return;
  m.structure.revision=(m.structure.revision||0)+1;MULTIBLOCKS.invalidate(m);MULTIBLOCKS.validate(m);
  if(m.job&&root.MACHINE_CONTROL)MACHINE_CONTROL.stop(m,{code:m.structure.formed?'HARDWARE_CHANGED':'STRUCTURE',text:(text||'结构部件已更换')+'，当前批次保留，开机后继续'});
 }
 function commit(S,m,field,value,expected){
  if(expected&&expected!==signature(m))return {ok:false,code:'STALE'};
  var plan=preview(S,m,field,value);if(!plan.ok)return plan;if(!plan.changed)return {ok:true,consumed:[],produced:[]};
  if(plan.missing.length)return {ok:false,code:'INPUT',missing:plan.missing};
  // exchange plans all storage withdrawals/refunds before committing any of them.
  // Returned hardware overflows into dropped items, never deletion or a hidden container.
  var result=COMMANDS.exchange(S,plan.consume,plan.refund,{drops:true});if(!result.ok)return result;
  if(!MULTIBLOCKS.live(m))MULTIBLOCKS.initializeEmpty(m);
  m.structure.fixedParts=m.structure.fixedParts.filter(function(p){return !plan.family.includes(CONTENT.canonicalKey(p.k));}).concat(plan.next);
  if(value!==null)m.structure.variant[field]=value;
  MULTIBLOCKS.reconcileCasings(S,m);changed(m,value===null?'结构部件已拆下':'结构部件已更换');
  return Object.assign(result,{formed:m.structure.formed,errors:m.structure.errors.slice(),batchRetained:!!m.job});
 }
 function register(id,definitions){var p=STRUCTURES.profiles[id];if(!p)throw Error('Unknown structure profile '+id);var fields=new Set(),materials=new Set();definitions.forEach(function(g){if(!g.field||fields.has(g.field)||(p.dimensions||[]).some(function(d){return d.key===g.field;})||!g.options||!g.options.length)throw Error('Invalid upgrade group: '+id);fields.add(g.field);g.options.forEach(function(_,i){addCounts(g.parts(i));});keys(g).forEach(function(k){if(materials.has(k))throw Error('Overlapping upgrade materials: '+id+' '+k);materials.add(k);});});p.upgrades=definitions;p.upgradableMaterialKeys=Array.from(new Set((p.upgradableMaterialKeys||[]).concat(Array.from(materials))));p.fields=Array.from(new Set((p.fields||[]).concat(Array.from(fields))));}
 function endpoint(S,m,field,partKey){
  const group=groups(m).find(g=>g.field===field);
  if(!group||!MULTIBLOCKS.live(m))return null;
  if(!group.amounts)return partEndpoint(S,m,group,partKey);
  function current(){
   const list=installed(m,field).parts;
   return (partKey?list.find(p=>p.k===partKey):list[0])||null;
  }
  function value(k){
   const key=CONTENT.canonicalKey(k);
   return group.options.findIndex((_,i)=>group.parts(i,m).some(p=>CONTENT.canonicalKey(p.k)===key));
  }
  function amountLimit(){
   for(let i=group.options.length-1;i>0;i--)if(!group.allows||group.allows(m,i))return i;
   return 0;
  }
  return {
   id:JSON.stringify({type:'structureUpgrade',uid:m.uid,field}),machine:m,get:current,
   locked:()=>false,
   accepts(stack){return !TX.isInstance(stack)&&value(stack.k)>=0;},
   cap(stack){
    const i=value(stack.k);
    if(i<0)return 0;
    if(group.amounts)return amountLimit();
    return parts(m,group,i).find(p=>p.k===CONTENT.canonicalKey(stack.k)).n;
   },
   set(stack){
    const old=current();
    if(old)m.structure.fixedParts=m.structure.fixedParts.filter(p=>p.k!==old.k);
    if(stack)m.structure.fixedParts.push(TX.clone(stack));
    if(group.amounts)m.structure.variant[field]=stack?.n||0;
    changed(m,'部件已取出');
   },
   transfer(from,n,commit){
    const stack=from.get();
    let i=value(stack.k);
    if(i<0||TX.isInstance(stack))return {ok:false,code:'ITEM'};
    if(group.amounts){
     const prior=current()?.n||0;
     i=Math.min(amountLimit(),prior+Math.min(n,stack.n));
     if(i<=prior)return {ok:false,code:'SLOTS'};
    }
    const plan=preview(null,m,field,i);
    if(!plan.ok)return plan;
    if(!plan.changed)return {ok:false,code:'SLOTS'};
    const result=COMMANDS.exchange(S,plan.consume,plan.refund,{drops:true,source:{endpoint:from,n},commit});
    if(!result.ok||!commit)return result;
    m.structure.fixedParts=m.structure.fixedParts.filter(p=>!plan.family.includes(CONTENT.canonicalKey(p.k))).concat(plan.next);
    m.structure.variant[field]=i;
    MULTIBLOCKS.reconcileCasings(S,m);
    changed(m,'部件已更换');
    return Object.assign(result,{k:stack.k});
   }
  };
 }
 function partEndpoint(S,m,group,partKey){
  var map=materials(group),target=map.get(CONTENT.canonicalKey(partKey));
  if(!target||!group.parts(target.grade,m)[target.index])return null;
  var index=target.index;
  function current(){
   return m.structure.fixedParts.find(function(p){return map.get(p.k)?.index===index;})||null;
  }
  function choice(stack){
   if(TX.isInstance(stack))return null;
   return slotChoice(m,group,index,CONTENT.canonicalKey(stack.k));
  }
  function set(stack){
   var old=current();
   if(old)m.structure.fixedParts=m.structure.fixedParts.filter(function(p){return p!==old;});
   if(stack){
    var key=CONTENT.canonicalKey(stack.k);
    m.structure.fixedParts.push({k:key,n:stack.n});

   }
   MULTIBLOCKS.reconcileCasings(S,m);
   changed(m,stack?'结构部件已放入':'结构部件已取出');
  }
  return {
   id:JSON.stringify({type:'structureUpgrade',uid:m.uid,field:group.field,index:index}),
   machine:m,get:current,set:set,locked:()=>false,
   accepts:function(stack){return !!choice(stack);},
   cap:function(stack){return choice(stack)?.capacity||0;},
   transfer:function(from,n,commit){
    var stack=from.get(),selected=choice(stack);
    if(!selected)return {ok:false,code:'ITEM'};
    var old=current(),same=old&&old.k===selected.key,prior=same?old.n:0;
    var moved=Math.min(n,selected.capacity-prior),result;
    if(moved<1)return {ok:false,code:'SLOTS'};
    if(old&&!same){
     result=COMMANDS.exchange(S,[{k:selected.key,n:moved}],[old],{drops:true,source:{endpoint:from,n:moved},commit:commit});
     if(!result.ok)return result;
    }else if(commit){
     from.set(stack.n>moved?Object.assign({},stack,{n:stack.n-moved}):null);
    }
    if(commit){
     m.structure.variant[group.field]=selected.grade;
     set({k:selected.key,n:prior+moved});
    }
    return Object.assign({},result,{ok:true,k:selected.key,moved:moved,remaining:(stack.n||1)-moved});
   }
  };
 }
 function coil(n,count){
  var grades=count==null?HEATING_COILS.grades:HEATING_COILS.grades.slice(0,count);
  return {field:'coil',label:'线圈',options:grades.map(function(g){return g.cn;}),
   parts:function(i){return [{k:(grades[i]||grades[0]).key,n:n}];}};
 }
 register('blastfurnace',[coil(16)]);register('pyrolyseoven',[coil(9,5)]);
 root.STRUCTURE_UPGRADES={endpoint:endpoint,groups:groups,keys:keys,slots:slots,candidates:candidates,mismatchHints:mismatchHints,materialGroup:materialGroup,installed:installed,preview:preview,commit:commit,changed:changed,register:register,signature:signature,coil:coil};
})(typeof window!=='undefined'?window:globalThis);
