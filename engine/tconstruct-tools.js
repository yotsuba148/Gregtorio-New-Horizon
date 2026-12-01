/* Native observed parts and pick presets share the ordinary device and stock APIs. */
(function(root){
 'use strict';var C=CONTENT,M=MECHANISMS,data=C.data.native.tconstructTools;
 if(!data)return;
 var toolIds=['pickaxe','hatchet','shovel','broadsword','mattock'].map(function(id){return'TConstruct:'+id;});
 [['pick','pickaxe'],['axe','hatchet'],['shovel','shovel'],['sword','broadsword'],['hoe','mattock']].forEach(function(pair){CRAFT_TOOLS.register(pair[0],['TConstruct:'+pair[1]+'@0'],'剑');});
 function isPick(k){var i=C.item(k);return !!i&&i.id==='TConstruct:pickaxe';}
 function isTool(k){var i=C.item(k);return !!i&&toolIds.includes(i.id);}
 function nativeInfo(k,raw){var i=raw?C.rawItems[k]:C.item(k),nbt=i&&SNBT.tryParse(i.nbt);return i&&toolIds.includes(i.id)&&nbt&&nbt.InfiTool||null;}
 var definitions=[];
 function device(key,map,name,slots,replacement){if(!C.item(key))return;var d={key:key,cat:'tconstruct_'+map,cn:name,tag:'匠魂',tier:0,volt:0,maxRecipeEUt:0,behavior:'batch_processor',recipeMap:'tconstruct:'+map,slots:{in:slots,out:2,fluid:0},fluidInputTanks:[],fluidOutputTanks:[],energyCapacity:0,startEnergy:0,amperage:0,noOverclock:true,controlCircuit:false,autoItems:true,requiresRecipeSelection:true};
  if(replacement)d.instanceSlots={tool:{ids:toolIds,policy:'tconstruct_tool',label:'匠魂工具'}};
  GD.extraMachineDefinitions.push(d);definitions.push(d);C.alias(d.cat,d.recipeMap);
 }
 [10,11,12,13].forEach(function(n){device('TConstruct:ToolStationBlock@'+n,'stencil','模具加工台',1,false);});device('TConstruct:CraftingSlab@3','stencil','模具加工台',1,false);
 [1,2,3,4].forEach(function(n){device('TConstruct:ToolStationBlock@'+n,'partbuilder','部件加工台',2,false);});device('TConstruct:CraftingSlab@2','partbuilder','部件加工台',2,false);
 device('TConstruct:ToolStationBlock@0','toolstation','工具装配台',3,true);device('TConstruct:CraftingSlab@1','toolstation','工具装配台',3,true);
 for(var n=0;n<14;n++)device('TConstruct:ToolForgeBlock@'+n,'toolstation','工具装配站',3,true);device('TConstruct:CraftingSlab@5','toolstation','工具装配站',3,true);
 ['stencil','partbuilder','toolstation'].forEach(function(map){var ds=definitions.filter(function(d){return d.recipeMap==='tconstruct:'+map;});if(ds.length)GD.machines.cats.push({id:ds[0].cat,cn:ds[0].cn,slots:ds[0].slots,tiers:ds.map(function(d){return{t:0,k:d.key,name:d.cn,tag:'匠魂'};})});});
 function prepare(s){return nativeInfo(s.k)?{ok:true,item:PLAYER_TOOLS.create(s.k)}:{ok:false,code:'TOOL_PROPERTY'};}
 M.registerInstancePolicy('tconstruct_pick',{prepare:prepare});
 M.registerInstancePolicy('tconstruct_tool',{prepare:prepare});
 root.TINKER_TOOLS={data,isPick,isTool,nativeInfo,definitions};DEFS.rebuild();
 (root.SMALL_ORES&&SMALL_ORES.sources||[]).forEach(function(d){d.requiredHarvestLevel=MINING.smallLevel(d.material)??0;});
 var stone={id:'mine_training_stone',name:'开采石材',dim:'overworld',scene:'露天岩壁',time:2,out:[['minecraft:cobblestone@0',1]],toolTypes:['pick'],requiredHarvestLevel:0,effortTimeIsIdleDesign:true};GD.sources.push(stone);ACTIVITIES.register(stone);
})(typeof window!=='undefined'?window:globalThis);
