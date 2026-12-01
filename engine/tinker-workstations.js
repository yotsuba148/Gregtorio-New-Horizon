/* Manual workstations own real slots; native observed recipes remain authoritative. */
(function(root){
 'use strict';
 var C=CONTENT,TX=GTTransactions,patterns=CONTENT.recipes('tconstruct:stencil'),parts=CONTENT.recipes('tconstruct:partbuilder'),tools=CONTENT.recipes('tconstruct:toolstation'),partIndex=new Map();
 parts.forEach(function(r){var k=C.canonicalKey(r.req[0].k);if(!partIndex.has(k))partIndex.set(k,[]);partIndex.get(k).push(r);});
 function family(key){var d=DEFS.of(key);if(!d)return null;var map=(d.recipeMap||'').split(':');return map[0]==='tconstruct'&&['stencil','partbuilder','toolstation','patternchest'].includes(map[1])?map[1]:null;}
 function row(){return{id:'r1',pattern:null,material:null,outputs:[null,null]};}
 function ensure(m){var kind=family(m.k);if(!kind)return null;var w=m.workstation;if(!w){w=m.workstation={schema:1,rows:kind==='partbuilder'?[row()]:[],sequence:1,activeRow:'r1',replacementInput:null,recovery:[]};if(kind!=='patternchest'){w.recovery=TX.clone((m.ins||[]).filter(Boolean));m.ins=Array(kind==='stencil'?1:3).fill(null);}}
  if(!Array.isArray(w.rows)||!Array.isArray(w.recovery))throw Error('匠魂工作站槽位数据无效');if(kind!=='patternchest')while(m.ins.length<(kind==='stencil'?1:3))m.ins.push(null);return w;
 }
 function station(S,kind){return(S.fx&&S.fx.machines||[]).filter(function(m){return family(m.k)===kind&&ENTITIES.active(m);});}
 function live(S,m){return !!m&&ENTITIES.active(m)&&!!family(m.k);}
 function deployed(S,key){return station(S,family(key)).length>0;}
 function migrate(S){(S.fx&&S.fx.machines||[]).forEach(function(m){if(!family(m.k)||!ENTITIES.active(m))return;ensure(m);if(ENTITIES.isGrid(m)){if(root.PIPE_CONNECTIONS)PIPE_CONNECTIONS.detach(S,m.x+','+m.y,null,m.location&&m.location.blueprintId);m.location={kind:'world',dim:'overworld'};m.x=m.y=null;}});}
 function retireRepairSlots(S){
  const cursor=S.itemCursor;
  for(const m of S.fx?.machines||[]){
   if(!m.workstation||family(m.k)!=='toolstation')continue;
   const w=ensure(m);
   if(w.mode==='repair')w.mode='replacement';
   if(m.status?.code==='TOOL_REPAIR')delete m.status;
   for(const slot of ['repairInput','modifierInput']){
    if(w[slot])w.recovery.push(w[slot]);
    delete w[slot];
   }
   if(cursor?.origin?.type==='workstation'&&cursor.origin.uid===m.uid&&['repairMaterial','modifier'].includes(cursor.origin.kind)){
    if(cursor.stack)w.recovery.push(cursor.stack);
    S.itemCursor=null;
   }
  }
 }
 function rowBy(m,id){return ensure(m).rows.find(function(r){return r.id===id;});}
 function partRecipe(r){if(!r||!r.pattern||!r.material)return null;return(partIndex.get(C.canonicalKey(r.pattern.k))||[]).find(function(recipe){return recipe.in.length===1&&C.matches(recipe.in[0].k,r.material.k)&&r.material.n>=recipe.in[0].n;})||null;}
 function takePart(S,m,id,intoBag){
  if(!live(S,m)||family(m.k)!=='partbuilder'||m.job)return{ok:false,code:'RUNNING'};
  var r=rowBy(m,id),recipe=partRecipe(r);
  if(!recipe)return{ok:false,code:'INPUT'};
  var destination=intoBag?S.inv:[ITEM_CURSOR.held(S)];
  var maxStack=function(k){return C.maxStack(k);};
  var result=TX.planOutput(destination,[recipe.out[0]],destination.length,maxStack,true);
  if(!result)return{ok:false,code:'OUTPUT'};
  // Slot 1 receives new scraps first. Both slots can still contain finished goods from a previous session.
  var leftovers=TX.planOutput([r.outputs[1],r.outputs[0]],recipe.out.slice(1),2,maxStack,true);
  if(!leftovers)return{ok:false,code:'PART_OUTPUT'};
  r.material.n-=recipe.in[0].n;
  if(!r.material.n)r.material=null;
  r.outputs=leftovers.reverse();
  m.workstation.activeRow=id;
  if(intoBag)S.inv.splice.apply(S.inv,[0,S.inv.length].concat(result));
  else S.itemCursor={stack:result[0]};
  m.completedBatches=(m.completedBatches||0)+1;
  return{ok:true,k:recipe.out[0].k,n:recipe.out[0].n};
 }
 function addRow(m){if(family(m.k)!=='partbuilder')return{ok:false,code:'STATION'};var w=ensure(m);if(w.rows.length>=32)return{ok:false,code:'LIMIT'};var r=row();r.id='r'+(++w.sequence);w.rows.push(r);w.activeRow=r.id;return{ok:true,row:r};}
 function removeRow(S,m,id){if(!live(S,m)||family(m.k)!=='partbuilder')return{ok:false,code:'STATION'};var w=ensure(m),r=rowBy(m,id);if(!r||w.rows.length<=1)return{ok:false,code:'ROW'};var items=[r.pattern,r.material].concat(r.outputs).filter(Boolean),bag=TX.planOutput(S.inv,items,S.inv.length,function(k){return C.maxStack(k);},true);if(!bag)return{ok:false,code:'OUTPUT'};S.inv.splice.apply(S.inv,[0,S.inv.length].concat(bag));w.rows=w.rows.filter(function(v){return v!==r;});if(w.activeRow===id)w.activeRow=w.rows[0].id;return{ok:true};}
 function stencil(S,m,key){if(!live(S,m)||family(m.k)!=='stencil'||m.job)return{ok:false,code:'RUNNING'};ensure(m);var recipe=patterns.find(function(r){return r.out[0].k===key;}),s=m.ins[0];if(!recipe||!s||s.entityUid||!C.matches(recipe.in[0].k,s.k)||s.n<1)return{ok:false,code:'INPUT'};var bag=TX.planOutput(S.inv,recipe.out,S.inv.length,function(k){return C.maxStack(k);},true);if(!bag)return{ok:false,code:'OUTPUT'};s.n--;if(!s.n)m.ins[0]=null;S.inv.splice.apply(S.inv,[0,S.inv.length].concat(bag));m.workstation.stencilKey=key;m.completedBatches=(m.completedBatches||0)+1;return{ok:true,k:key,n:1};}
 function assembly(m){ensure(m);if(m.job||!m.ins[0])return null;return tools.find(function(r){return r.in.every(function(p,i){var s=m.ins[i];return !!s&&!s.entityUid&&C.matches(p.k,s.k,{ignoreNBT:true})&&s.n>=p.n;})&&m.ins.every(function(s,i){return !s||i<r.in.length;});})||null;}
 function takeAssembly(S,m,bulk){if(!live(S,m)||family(m.k)!=='toolstation'||m.job)return{ok:false,code:'RUNNING'};var first=assembly(m),made=0;if(!first)return{ok:false,code:'RECIPE'};
  for(var n=0;n<(bulk?64:1);n++){var recipe=assembly(m);if(recipe!==first)break;var output=PLAYER_TOOLS.create(recipe.out[0].k);var target=bulk?S.inv:[ITEM_CURSOR.held(S)],next=TX.planOutput(target,[output],target.length,function(k){return C.maxStack(k);},true);if(!next)break;
   recipe.in.forEach(function(p,i){m.ins[i].n-=p.n;if(!m.ins[i].n)m.ins[i]=null;});if(bulk)S.inv.splice.apply(S.inv,[0,S.inv.length].concat(next));else S.itemCursor={stack:next[0]};made++;
  }if(made)m.completedBatches=(m.completedBatches||0)+made;return{ok:made>0,made:made,code:made?null:'OUTPUT'};
 }
 function acceptsPart(m,index,key){return tools.some(function(r){return r.in[index]&&C.matches(r.in[index].k,key,{ignoreNBT:true});});}
 function endpoint(S,ref){var m=ENTITIES.get(S,ref.uid);if(!live(S,m))return null;var w=ensure(m),kind=family(m.k),r=ref.row&&rowBy(m,ref.row),arr,index=+ref.index,e={id:JSON.stringify(ref),ref:ref,machine:m,locked:function(){return !!m.job&&ref.kind!=='legacyOutput'&&ref.kind!=='recovery';},cap:function(s){return TX.isInstance(s)?1:CORE.maxStack(s.k);},accepts:function(){return false;}};
  if(ref.kind==='pattern'&&kind==='partbuilder'&&r){e.get=function(){return r.pattern;};e.set=function(v){r.pattern=v;w.activeRow=r.id;};e.accepts=function(s){return !s.entityUid&&partIndex.has(C.canonicalKey(s.k));};e.cap=function(){return 1;};return e;}
  if(ref.kind==='material'&&kind==='partbuilder'&&r){e.get=function(){return r.material;};e.set=function(v){r.material=v;w.activeRow=r.id;};e.accepts=function(s){return !s.entityUid&&(r.pattern?partIndex.get(C.canonicalKey(r.pattern.k))||[]:parts).some(function(p){return C.matches(p.in[0].k,s.k);});};return e;}
  if(ref.kind==='rowOutput'&&kind==='partbuilder'&&r&&Number.isInteger(index)&&index>=0&&index<2){e.get=function(){return r.outputs[index];};e.set=function(v){r.outputs[index]=v;w.activeRow=r.id;};return e;}
  if(ref.kind==='replacementPart'&&kind==='toolstation'){e.get=function(){return w.replacementInput||null;};e.set=function(v){w.replacementInput=v;};e.accepts=function(s){var tool=m.installedItems&&m.installedItems.tool;return !s.entityUid&&!!tool&&!!TINKER_PARTS.part(tool,s.k);};return e;}
  if(ref.kind==='input'&&kind!=='patternchest'){arr=m.ins;if(!Number.isInteger(index)||index<0||index>=(kind==='stencil'?1:3))return null;e.accepts=function(s){return !s.entityUid&&(kind==='stencil'?patterns.some(function(r){return C.matches(r.in[0].k,s.k);}):kind==='toolstation'&&acceptsPart(m,index,s.k));};}
  else if(ref.kind==='legacyOutput')arr=m.outs;
  else if(ref.kind==='recovery')arr=w.recovery;
  else return null;
  if(!Number.isInteger(index)||index<0||index>=arr.length)return null;e.arr=arr;e.index=index;e.get=function(){return arr[index]||null;};e.set=function(v){arr[index]=v;};return e;
 }
  function clearContents(m){var w=m.workstation;if(!w)return;(w.rows||[]).forEach(function(r){r.pattern=null;r.material=null;r.outputs=[];});w.replacementInput=null;w.recovery=[];}
  function contents(m){var w=m.workstation;if(!w)return[];return(w.rows||[]).flatMap(function(r){return[r.pattern,r.material].concat(r.outputs||[]);}).concat([w.replacementInput,w.repairInput,w.modifierInput],w.recovery||[]).filter(Boolean);}
 var handler={ensure:ensure,tick:function(m,ctx){if(m.job)return ENGINE.batch.tick(m,ctx.world);m.status={code:'MANUAL',text:'等待操作'};return false;},acceptsItem:function(){return false;}};ENGINE.registerBehavior('tconstruct_manual',handler);
 TINKER_TOOLS.definitions.forEach(function(d){d.behavior='tconstruct_manual';d.workstationFamily=d.recipeMap.split(':')[1];d.worldOnly=true;d.worldWorkbench=true;d.autoItems=false;d.autoFluids=false;d.uiPanels=[];});PATTERN_CHEST.keys.forEach(function(k){var d=DEFS.of(k);if(d)d.workstationFamily='patternchest';});DEFS.rebuild();
 root.TINKER_WORKSTATIONS={family:family,ensure:ensure,station:station,deployed:deployed,migrate:migrate,retireRepairSlots:retireRepairSlots,rows:rowBy,patterns:patterns,partRecipe:partRecipe,takePart:takePart,addRow:addRow,removeRow:removeRow,stencil:stencil,assembly:assembly,takeAssembly:takeAssembly,endpoint:endpoint,contents:contents,clearContents:clearContents};
 ITEM_TRANSFER.register('workstation',endpoint);
})(typeof window!=='undefined'?window:globalThis);

ITEM_STORES.registerEntity('tinker-workstation',function(S,m){if(m.workstation)return {views:[ITEM_STORES.view(m.uid+':workstation',m.workstation,TINKER_WORKSTATIONS.contents(m),{clear:function(){TINKER_WORKSTATIONS.clearContents(m);}})]};});
