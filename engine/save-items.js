/* Unknown physical item IDs are discarded; known items keep their owner and slot. */
(function(root){
 'use strict';
 const denseRetiredItemArrays=new Set(['contents','resources','buffer','outputs','inputs','craftingLockPending','recovery','jobOut','jobIns']);
 const denseResourceArrays=new Set(['fluidInputs','fluidOutputs','jobFout','fin','fout','in','out','req','favorites','history','recent','bookmarks']);

 function removeRetiredRecords(value,field,removed,includeSettings){
  if(includeSettings&&typeof value==='string'&&removed.has(value))return null;
  if(!value||typeof value!=='object')return value;
  const references=AE_SAVE_RETIRED_ITEMS.references;
  if(removed.has(value.k)||['item','fluid'].includes(value.kind)&&removed.has(value.key)||
    includeSettings&&(typeof value.mb==='number'&&removed.has(value.f)||removed.has(value.key)&&['item','fluid'].includes(value.target))||
    value.aePattern&&references(value.aePattern,removed)||value.attributes?.aePattern&&references(value.attributes.aePattern,removed))return null;
  if(Array.isArray(value)){
   const compact=denseRetiredItemArrays.has(field)||includeSettings&&denseResourceArrays.has(field);
   let at=0;
   for(let i=0;i<value.length;i++){
    const previous=value[i],next=removeRetiredRecords(previous,'',removed,includeSettings);
    if(!compact||previous==null||next!==null)value[at++]=next;
   }
   value.length=at;
   return value;
  }
  if(value.draft&&references(value.draft,removed))delete value.draft;
  for(const key of Object.keys(value)){
   // A cancelled order still identifies its target until the CPU empties.
   if(value.status==='cancelling'&&Array.isArray(value.tasks)&&(key==='target'||key==='production')&&references(value[key],removed))continue;
   if(key==='recipe'&&!includeSettings)continue;
   if(includeSettings&&removed.has(key)){delete value[key];continue;}
   const next=removeRetiredRecords(value[key],key,removed,includeSettings);
   if(next===null&&value[key]!==null&&!['stack','replacementInput'].includes(key))delete value[key];
   else value[key]=next;
  }
  return value;
 }

 function retire(S,removed,options={}){
  if(!removed.size)return;
  AE_SAVE_RETIRED_ITEMS.cancelOrders(S,removed);
  removeRetiredRecords(S,'',removed,!!options.includeSettings);
  if(S.tools)Object.keys(S.tools).forEach(key=>{if(!S.tools[key])delete S.tools[key];});
  if(S.itemCursor&&!S.itemCursor.stack)S.itemCursor=null;
  if(S.droppedItems?.items)S.droppedItems.items=S.droppedItems.items.filter(row=>row.stack);
  if(S.jei)for(const key of ['favorites','recent'])if(Array.isArray(S.jei[key]))S.jei[key]=S.jei[key].filter(value=>!removed.has(value));
  for(const cpu of S.ae?.cpus||[])if(cpu.order?.status==='cancelling'&&!cpu.resources.length&&!cpu.order.flights.length)cpu.order=null;
 }

 function prune(S){
  var removed=0;
  function visit(value,field){
   if(!value||typeof value!=='object')return value;
   if(value.k&&typeof value.n==='number'&&!CONTENT.item(value.k)||value.kind==='item'&&typeof value.key==='string'&&typeof value.amount==='number'&&!CONTENT.item(value.key)){removed++;return null;}
   // Recipe snapshots and patterns describe work, not owned physical stacks.
   if(['recipe','pattern','aePattern'].includes(field))return value;
   if(Array.isArray(value)){for(var i=0;i<value.length;i++)value[i]=visit(value[i],'');return value;}
   Object.keys(value).forEach(function(k){var v=value[k];if(k==='covers'&&v&&typeof v==='object'){
    Object.keys(v).forEach(function(side){var c=v[side];if(c&&c.k&&!CONTENT.item(c.k)){if(Array.isArray(v))v[side]=null;else delete v[side];removed++;}else visit(c,'');});
   }else value[k]=visit(v,k);});return value;
  }
  visit(S,'');
  if(S.tools)Object.keys(S.tools).forEach(function(k){if(!S.tools[k])delete S.tools[k];});
  if(S.itemCursor&&!S.itemCursor.stack)S.itemCursor=null;
  if(S.droppedItems&&Array.isArray(S.droppedItems.items))S.droppedItems.items=S.droppedItems.items.filter(function(p){return p&&p.stack;});
  if(S.fx){
   (S.fx.machines||[]).forEach(function(m){if(!m||!m.structure)return;var body=m.structure;['fixedParts','installedParts','recoveryItems'].forEach(function(k){if(Array.isArray(body[k]))body[k]=body[k].filter(Boolean);});if(Array.isArray(body.ports))body.ports=body.ports.filter(function(p){return p&&CONTENT.item(p.k)&&MULTIBLOCKS.spec(p.k);});});
   S.fx.machines=(S.fx.machines||[]).filter(function(m){if(m&&CONTENT.item(m.k))return true;removed++;return false;});
   (S.fx.blueprints||[S.fx]).forEach(function(b){['item','fluid','wire','eioItem','eioFluid'].forEach(function(kind){Object.keys(b[kind]||{}).forEach(function(cell){var p=b[kind][cell],key=p&&(p.pipeKey||p.k);if(key&&!CONTENT.item(key)){delete b[kind][cell];removed++;}});});});
  }
  return removed;
 }
 function visitSavedObjects(value,visit){
  if(!value||typeof value!=='object')return;
  visit(value);
  Object.values(value).forEach(function(child){visitSavedObjects(child,visit);});
 }
 function migrateCatalystDamage(S){
  function update(stack){
   if(!Object.prototype.hasOwnProperty.call(stack,'catalystDamage'))return false;
   var damage=stack.catalystDamage;
   if(Number.isSafeInteger(damage)&&damage>(stack.dmg||0))stack.dmg=damage;
   delete stack.catalystDamage;
   return true;
  }
  visitSavedObjects(S,function(value){
   if(typeof value.k==='string'&&typeof value.n==='number')update(value);
   if(value.kind==='item'&&value.attributes&&update(value.attributes)){
    // AE item identities serialize attributes in key order.
    var attributes=value.attributes;
    value.attributes=Object.fromEntries(Object.keys(attributes).sort().map(function(key){return [key,attributes[key]];}));
   }
  });
 }
 function retireFlintAndSteelDamage(S){
  var key='minecraft:flint_and_steel@0';
  visitSavedObjects(S,function(value){
   if(value.k===key){
    delete value.equipmentDamage;
    if(value.identity&&value.identity.id==='minecraft:flint_and_steel')value.identity.meta=0;
   }
   if(value.kind==='item'&&value.key===key&&value.attributes&&Object.prototype.hasOwnProperty.call(value.attributes,'equipmentDamage')){
    delete value.attributes.equipmentDamage;
    if(!Object.keys(value.attributes).length)delete value.attributes;
   }
  });
 }
 function retireCatalogItems(S){
  const {items,recipes}=CONTENT_SCOPE.catalogRetirement;
  for(const m of S.fx?.machines||[]){
   if(recipes.has(m.recipeLock))delete m.recipeLock;
   const job=m.job;
   if(job?.outputs?.length&&!job.fluidOutputs?.length&&job.outputs.every(p=>items.has(p?.k)))m.job=null;
  }
  if(Array.isArray(S.jei?.bookmarks))S.jei.bookmarks=S.jei.bookmarks.filter(row=>!recipes.has(row?.recipeId));
  retire(S,items,{includeSettings:true});
 }

 root.SAVE_ITEMS={visitSavedObjects:visitSavedObjects,prune:prune,retire:retire,migrate:function(S){CONTENT.normalizeState(S,{preserveSlots:true});return prune(S);},migrateCatalystDamage:migrateCatalystDamage,retireFlintAndSteelDamage:retireFlintAndSteelDamage,retireCatalogItems:retireCatalogItems};
})(typeof window!=='undefined'?window:globalThis);
