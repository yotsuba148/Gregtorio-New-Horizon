(function(root){
 'use strict';
 const C=CONTENT,P=PICK_PROGRESSION,T=TINKER_TOOLS,R=AE_RESOURCES;
 const legacyHeadsByLevel={0:0,2:2,3:2,4:16,5:1612,6:1529,7:1511};
 const retired=new Set([...P.retiredPicks,...P.oldParts]);
 for(const [from,to] of Object.entries(C.itemAliases))if(P.oldParts.has(to))retired.add(from);

 function replacement(level){
  const wanted=Math.min(7,Math.max(0,level));
  return P.byHead.get(legacyHeadsByLevel[wanted])||
   P.tiers.find(tier=>tier.harvestLevel>=wanted)||P.tiers.at(-1);
 }

 function keyForLegacy(key,saved){
  const original=C.rawItems[key]||C.item(key);
  if(!P.picks.has(C.canonicalKey(key))&&!P.retiredPicks.has(key)&&original?.id!=='TConstruct:pickaxe')return key;
  const native=T.nativeInfo(key,true);
  const tag=saved||native;
  const tier=tag&&P.byHead.get(tag.Head);
  if(tier)return tier.key;
  if(!tag&&P.picks.has(C.canonicalKey(key)))return C.canonicalKey(key);
  const vanillaLevels={wooden:0,stone:1,iron:2,golden:0,diamond:3};
  const vanilla=/^minecraft:(\w+)_pickaxe$/.exec(original?.id||'');
  if(!tag&&!vanilla&&!native)return key;
  return replacement(tag?.HarvestLevel??vanillaLevels[vanilla?.[1]]??0).key;
 }

 function tool(stack){
  const key=keyForLegacy(stack.k,stack.tinker);
  if(!P.picks.has(key))return false;
  stack.k=key;
  return true;
 }

 function remapKey(key){
  key=C.canonicalKey(key);
  if(P.oldParts.has(key)){
   const level=T.data.materials[C.rawItems[key]?.meta]?.harvestLevel||0;
   return 'TConstruct:pickaxeHead@'+replacement(Math.max(0,level-1)).head;
  }
  return key;
 }

 function visit(value,field){
  if(!value||typeof value!=='object')return;
  if(field==='recipe'||field==='tinker')return;
  if(value.kind==='item'&&typeof value.amount==='number'){
   if(T.isPick(value.key)||P.retiredPicks.has(value.key)){
    const stack=R.native(value);
    if(tool(stack)){
     const next=R.item(stack);
     value.key=next.key;
     if(next.attributes)value.attributes=next.attributes;
     else delete value.attributes;
    }
   }else value.key=remapKey(value.key);
  }else if(typeof value.k==='string'){
   if(T.isPick(value.k)||P.retiredPicks.has(value.k)){
    if(value.n!=null||value.tinker||value.dur!=null)tool(value);
   }else value.k=remapKey(value.k);
  }
  for(const key of Object.keys(value))visit(value[key],key);
 }

 function removePatterns(value,field){
  if(!value||typeof value!=='object')return value;
  if(value.aePattern&&AE_SAVE_RETIRED_ITEMS.references(value.aePattern,retired))return null;
  if(value.attributes?.aePattern&&AE_SAVE_RETIRED_ITEMS.references(value.attributes.aePattern,retired))return null;
  if(value.draft&&AE_SAVE_RETIRED_ITEMS.references(value.draft,retired))delete value.draft;
  for(const key of Object.keys(value))value[key]=removePatterns(value[key],key);
  if(Array.isArray(value)&&['contents','resources','buffer'].includes(field))return value.filter(Boolean);
  return value;
 }

 function migrate(S){
  AE_SAVE_RETIRED_ITEMS.cancelOrders(S,retired);
  removePatterns(S,'');
  if(S.itemCursor&&!S.itemCursor.stack)S.itemCursor=null;
  if(S.droppedItems?.items)S.droppedItems.items=S.droppedItems.items.filter(row=>row?.stack);
  visit(S);
  C.normalizeState(S,{preserveSlots:true});
 }
 root.SAVE_PICK_PROGRESSION={migrate,keyForLegacy};
})(typeof window!=='undefined'?window:globalThis);
