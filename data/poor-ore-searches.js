/* Fixed-yield poor-ore searches use the shared gathering queue on land and in space. */
(function(root){
  'use strict';
  var seconds=60, legacySeconds=600, migration='poor-ore-search-duration';
  var sites={
    nether: [['find_poor_realgar','雄黄','gregtech:gt.metaitem.01@5913']],
    twilight: [['find_poor_amethyst','紫水晶','gregtech:gt.metaitem.01@5509']],
    mercury: [['find_poor_deep_iron','深渊铁','gregtech:gt.metaitem.01@5829']],
    ceres: [
      ['find_poor_naquadah','硅岩','gregtech:gt.metaitem.01@5324'],
      ['find_poor_quantium','量子','gregtech:gt.metaitem.01@5391']
    ],
    callisto: [
      ['find_poor_ledox','深铅','gregtech:gt.metaitem.01@5390'],
      ['find_poor_mytryl','深空秘银','gregtech:gt.metaitem.01@5387']
    ],
    proteus: [['find_poor_neutronium_proteus','中子','gregtech:gt.metaitem.01@5129']],
    triton: [['find_poor_neutronium_triton','中子','gregtech:gt.metaitem.01@5129']]
  };
  function at(dim){
    return (sites[dim]||[]).map(function(row){
      return {id:row[0],name:'寻找贫瘠'+row[1]+'矿石',dim:dim,time:seconds,timing:'search',effortTimeIsIdleDesign:true,out:[[row[2],1]]};
    });
  }
  function migrate(S){
    var queue=Array.isArray(S.actionQueue)?S.actionQueue:S.act?[S.act]:[];
    for(var action of queue){
      if(action.type!=='gather'||!['find_poor_amethyst','find_poor_naquadah'].includes(action.src))continue;
      if(Number.isFinite(action.prog))action.prog=Math.max(0,Math.min(action.prog,legacySeconds))*seconds/legacySeconds;
    }
  }
  SAVE_MIGRATIONS.register(migration,{steps:[migrate]});
  function prepareNewSave(S){
    if(!S.saveFormats)S.saveFormats={};
    S.saveFormats[migration]=1;
  }
  root.POOR_ORE_SEARCHES={at:at,prepareNewSave:prepareNewSave};
})(typeof window!=='undefined'?window:globalThis);
