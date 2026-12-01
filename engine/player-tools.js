(function(root){
 'use strict';
 const C=CONTENT;
 const accessories=Object.freeze({
  plantLens:{key:'cropsnh:plantLens@0'},
  spade:{key:'cropsnh:spade@0',tooltip:'铲子，收获作物时有概率获得其种子'},
  wateringCan:{key:'ExtraUtilities:watering_can@1',alternates:['ExtraUtilities:watering_can@3'],tooltip:'洒水壶，点击浇水时直接补水'}
 });
 const accessorySlots=new Map(Object.entries(accessories).flatMap(([slot,{key,alternates=[]}])=>
  [key,...alternates].map(item=>[item,slot])
 ));
 function slotType(k){return accessorySlots.get(C.canonicalKey(k))??CRAFT_TOOLS.type(k);}
 const vanillaSpeeds={wooden:2,stone:4,iron:6,diamond:8,golden:12};
 const collectionTypes=new Set(['pick','axe','shovel']);
 const equipmentTypes=new Set(['turbine_small','turbine','turbine_large','turbine_huge']);

 function isPlain(k){
  const type=CRAFT_TOOLS.type(k),item=C.item(k);
  return !!item&&(type!==null&&!equipmentTypes.has(type)||
   item.id==='gregtech:gt.metatool.01'&&item.meta!==32767&&!equipmentTypes.has(type)||
   /^TConstruct:(broadsword|longsword|rapier|cleaver|hatchet|mattock|shovel|pickaxe)$/.test(item.id));
 }
 function create(k){return {k:C.canonicalKey(k),n:1};}
 function normalize(stack){
  if(!stack||!isPlain(stack.k)||stack.entityUid)return stack;
  const k=C.canonicalKey(stack.k),n=stack.n??1;
  for(const key of Object.keys(stack))if(key!=='k'&&key!=='n')delete stack[key];
  stack.k=k;
  stack.n=n;
  return stack;
 }
 function stats(k){
  if(!collectionTypes.has(CRAFT_TOOLS.type(k)))return null;
  const item=C.item(k);
  if(!item)return null;
  if(item.gatherSpeedMultiplier==null){
   const vanilla=/^minecraft:(wooden|stone|iron|diamond|golden)_/.exec(item.id);
   item.harvestLevel=0;
   item.gatherSpeedMultiplier=vanilla?vanillaSpeeds[vanilla[1]]:SNBT.tryParse(item.nbt)?.InfiTool?.MiningSpeed/100||1;
  }
  return item;
 }
 function speed(k){return stats(k)?.gatherSpeedMultiplier??1;}
 function equipped(S,types){
  let best=null,bestSpeed=0;
  for(const type of types){
   const stack=S.tools?.[type];
   if(!CRAFT_TOOLS.usable(stack)||slotType(stack.k)!==type)continue;
   const value=speed(stack.k);
   if(value>bestSpeed){best=stack;bestSpeed=value;}
  }
  return best;
 }
 function harvestLabel(level){
  if(level==null)return '未知';
  const tier=root.PICK_PROGRESSION?.tiers.find(tier=>tier.harvestLevel>=level);
  return tier?.name??String(level);
 }
 root.PLAYER_TOOLS={isPlain,create,normalize,stats,speed,equipped,harvestLabel,accessories,slotType};
})(typeof window!=='undefined'?window:globalThis);
