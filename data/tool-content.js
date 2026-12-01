(function(root) {
  'use strict';
  const prepared = GD.contentData.preparedTools;
  const {tiers, picks, oldParts, retiredPicks} = prepared.pickProgression;
  const byHead = new Map(tiers.map(tier => [tier.head, tier]));
  root.PICK_PROGRESSION = {tiers, byHead, picks:new Set(picks), oldParts:new Set(oldParts), retiredPicks:new Set(retiredPicks)};

  const {retired:retiredKeys, remap, kept:keptEntries, handTools:handEntries, toolByType, unusedTinkerForms} = prepared.cleanup;
  const retired = new Set(retiredKeys), kept = new Map(keptEntries), handTools = new Map(handEntries);
  function recipeAllowed(recipe) {
    const outputs = Array.isArray(recipe.out) ? recipe.out : [{k:recipe.out}];
    return outputs.every(({k}) => !kept.has(k) || recipe.id === 'craft:'+kept.get(k));
  }
  root.TOOL_CLEANUP = {retired, remap:new Map(remap), kept, handTools, toolByType:new Map(toolByType),
    recipeAllowed, unusedTinkerForms:new Set(unusedTinkerForms)};

  // Apply the tool requirements after the base quests have been loaded.
  const genericPick = 'TConstruct:pickaxe@0';
  const mining=GD.quests.find(q=>q.id===474);
  if(mining)mining.desc="装备燧石镐，在主世界寻找并开采棕褐铁矿。挖出的棕褐铁粗矿可以在熔炉里烧成铁锭，用来制作铁镐和第一批铁工具。铁镐的挖掘等级是 4，可以开采石墨矿脉里的钻石。";
  const groups=GD.questRules?.rules?.[472]?.groups||[];
  const group=groups.find(g=>g.items?.some(item=>item.k===genericPick));
  if(group){
   const index=group.items.findIndex(item=>item.k===genericPick);
   const from=group.items[index],to={k:byHead.get(3).key,n:from.n};
   const signature=item=>JSON.stringify([group.id,index,group.ignoreNBT!==false,!!group.partialNBT,item]);
   (GD.questProgressMigrations||(GD.questProgressMigrations=[])).push({
    fromQuest:472,toQuest:472,from:signature(from),to:signature(to)
   });
   group.items[index]=to;
  }

  const first=GD.quests.find(q=>q.id===472);
  if(first){
    first.desc='制作镐头、斧头和铲头模具，用燧石做出对应的头部，再和木棍在工具装配台组装。装备燧石镐后，可以开采棕褐铁矿。';
    first.items=first.items.filter(([id,meta])=>!retired.has(id+'@'+meta)).map(([id,meta,n])=>
      [id,meta,id==='TConstruct:blankPattern'?3:id==='minecraft:stick'?4:n]);
  }
  const quest=GD.questRules.rules[472];
  if(quest){
    const replacements=new Map([
      ['TConstruct:blankPattern@0',{n:3}],['minecraft:stick@0',{n:4}],
      ['TConstruct:hatchet@0',{k:handTools.get('axe:3')}],['TConstruct:shovel@0',{k:handTools.get('shovel:3')}]
    ]);
    const list=GD.questProgressMigrations||(GD.questProgressMigrations=[]);
    for(const group of quest.groups||[]){
      if(!group.items)continue;
      const old=group.items.slice();
      group.items=old.filter(item=>!retired.has(item.k)||replacements.has(item.k))
        .map(item=>({...item,...replacements.get(item.k)}));
      const signature=(item,index)=>JSON.stringify([group.id,index,group.ignoreNBT!==false,!!group.partialNBT,item]);
      group.items.forEach((item,index)=>{
        const oldIndex=old.findIndex(row=>(replacements.get(row.k)?.k||row.k)===item.k);
        if(oldIndex<0)return;
        const from=signature(old[oldIndex],oldIndex),to=signature(item,index);
        if(from!==to)list.push({fromQuest:472,toQuest:472,from,to});
      });
    }
  }
  const steel=GD.quests.find(q=>q.id===596);
  if(steel){
    steel.desc="钢镐的挖掘等级是 5，可以开采红石矿和黑曜石。在工具装配台，可以用钢镐头替换现有镐的镐头。";
    steel.items=steel.items.filter(([id,meta])=>!retired.has(id+'@'+meta));
  }
  for(const group of GD.questRules.rules[596]?.groups||[]){
    if(group.items)group.items=group.items.filter(item=>!retired.has(item.k));
  }
})(typeof window !== 'undefined' ? window : globalThis);
