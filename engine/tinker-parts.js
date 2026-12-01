/* TiC ToolBuilder and IguanaTweaks 2.6.6 part replacement; NH 2.8.0 config. */
(function(root){
 'use strict';
 const C=CONTENT,T=TINKER_TOOLS;
 const parts={pickaxe:'TConstruct:pickaxeHead',hatchet:'TConstruct:hatchetHead',shovel:'TConstruct:shovelHead'};
 const tools=new Map();

 function kindOf(key){return C.item(key)?.id.split(':')[1];}
 function signature(kind,tag){
  return kind+':'+tag.Head;
 }
 for(const recipe of C.recipes('tconstruct:toolstation')){
  const key=recipe.out[0].k,kind=kindOf(key),tag=T.nativeInfo(key);
  if(parts[kind]&&tag)tools.set(signature(kind,tag),key);
 }

 function part(stack,key){
  const kind=kindOf(stack.k),item=C.item(key);
  if(!item||parts[kind]!==item.id||!T.data.materials[item.meta])return null;
  return {role:'Head',material:item.meta};
 }
 function existingVariant(key,tag){
  const kind=kindOf(key);
  return parts[kind]&&tag?tools.get(signature(kind,tag)):null;
 }
 function plan(stack,key){
  const tag=stack&&T.nativeInfo(stack.k);
  if(!tag)return {ok:false,code:'TOOL'};
  const p=part(stack,key);
  if(!p)return {ok:false,code:'PART'};
  if(tag[p.role]===p.material)return {ok:false,code:'SAME_PART'};
  const next=existingVariant(stack.k,{...tag,[p.role]:p.material});
  if(!next)return {ok:false,code:'RECIPE'};
  return {ok:true,tool:PLAYER_TOOLS.create(next),role:p.role,material:p.material};
 }
 function replace(S,m){
  if(!m||!ENTITIES.active(m)||TINKER_WORKSTATIONS.family(m.k)!=='toolstation')return {ok:false,code:'STATION'};
  if(m.job)return {ok:false,code:'RUNNING'};
  const w=TINKER_WORKSTATIONS.ensure(m),source=w.replacementInput;
  if(!source||source.entityUid||ITEM_TRANSFER.count(source)<1)return {ok:false,code:'PART'};
  const result=plan(m.installedItems?.tool,source.k);
  if(!result.ok)return result;
  const left=ITEM_TRANSFER.count(source)-1;
  w.replacementInput=left?{...source,n:left}:null;
  m.installedItems.tool=result.tool;
  return result;
 }
 root.TINKER_PARTS={part,plan,replace};
})(typeof window!=='undefined'?window:globalThis);
