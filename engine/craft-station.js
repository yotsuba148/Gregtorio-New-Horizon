(function(root){
 'use strict';
 var KEY='TConstruct:CraftingStation@0',GROUP='tconstruct_crafting_station',DIR=[[0,-1],[1,0],[0,1],[-1,0]],C=root.CONTENT;
 function canonical(k){return C.canonicalKey(k);}
 function isStation(k){return canonical(k)===KEY;}
 function active(S){return (S.fx&&S.fx.machines||[]).filter(function(m){return isStation(m.k)&&root.ENTITIES&&ENTITIES.active(m);});}
 function deployed(S){return active(S).length>0;}
 function station(S){return active(S)[0]||null;}
 function nameOf_(k){return root.nameOf?root.nameOf(k):C.item(k)&&C.item(k).name||k;}
 function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
 function superStore(m){
  var view=m._craftStationStore;
  if(!view)view=m._craftStationStore={arr:[m.itemStore||null],sync:function(){m.itemStore=this.arr.filter(Boolean)[0]||null;}};
  if(!Array.isArray(view.arr))view.arr=[m.itemStore||null];
  if(view.arr[0]!==m.itemStore)view.arr.splice(0,view.arr.length,m.itemStore||null);
  return view.arr;
 }
 function boardFor(S,st){
  var f=S.fx;if(!f)return null;
  if(!root.BLUEPRINTS)return f;
  var list=f.blueprints||[],id=st&&st.location&&st.location.blueprintId||f.activeBlueprintId;
  if(!list.length)return f;
  return BLUEPRINTS.view(f,list.find(function(b){return b.id===id;})||list[0]);
 }
 function linked(S,st){
  if(!S||!st||!root.ENTITIES||!ENTITIES.active(st))return[];
  var board=boardFor(S,st);if(!board)return[];
  var out=[],seen=new Set();
  function add(arr,kind,label,machine){
   if(!Array.isArray(arr)||seen.has(arr))return;
   seen.add(arr);out.push({kind:kind,label:label||'',machine:machine||null,arr:arr});
  }
  DIR.forEach(function(v){
   var x=st.x+v[0],y=st.y+v[1],cell=x+','+y;
   var chest=board.chest&&board.chest[cell];
   if(chest&&!Array.isArray(chest.slots)&&root.FACTORY_STATE)chest=FACTORY_STATE.chest(chest);
   if(chest&&Array.isArray(chest.slots))add(chest.slots,'chest','箱子',null);
   var m=(board.machines||[]).find(function(entry){return root.ENTITIES&&ENTITIES.isGrid(entry)&&entry.x===x&&entry.y===y;});
   if(!m)return;
   if(root.DRAWER_CONTROLLER&&DRAWER_CONTROLLER.isController(m.k)){
    DRAWER_CONTROLLER.drawers(S,m).forEach(function(d){add(d.ins,'drawer',nameOf_(d.k)+'（管理器）',d);});
    return;
   }
   if(root.WAREHOUSE_DRAWERS&&WAREHOUSE_DRAWERS.isDrawer(m)){add(m.ins,'drawer',nameOf_(m.k),m);return;}
   if(root.LINE_STORAGE&&LINE_STORAGE.spec(m)){add(m.ins,'container',nameOf_(m.k),m);return;}
   var d=root.DEFS&&DEFS.of(m.k);
   if(d&&(d.behavior==='item_storage'||d.storage&&m.itemStore)){add(superStore(m),'super_chest',nameOf_(m.k),m);return;}
  });
  return out;
 }
 function linkedStorages(S){return linked(S,station(S)).map(function(entry){return entry.arr;});}
 function sync(S){(S.fx&&S.fx.machines||[]).forEach(function(m){if(m._craftStationStore)m._craftStationStore.sync();});}
 function bench(S){return !!(S.bench>0||deployed(S));}
 function summary(arr){
  var item=arr&&arr.filter(Boolean)[0];return item?nameOf_(item.k)+' ×'+(item.n==null?1:item.n):'空';
 }
 function linksHtml(S,m){
  var links=linked(S,m);
  if(!links.length)return '<p class="craft-station-empty">把箱子、抽屉或抽屉管理器放在合成站四个方向。</p>';
  return links.map(function(entry){return '<div class="craft-station-link">'+(root.iconHtml?iconHtml(entry.machine?entry.machine.k:'minecraft:chest@0',22):'')+'<span>'+esc(entry.label||summary(entry.arr))+'</span><b>'+esc(summary(entry.arr))+'</b></div>';}).join('');
 }
 var item=C.item(KEY),name=item&&item.name||'合成站';
 GD.extraMachineDefinitions.push({key:KEY,cat:'crafting_station',cn:name,entityName:name,tag:'匠魂',tier:0,volt:0,behavior:'crafting_station',recipeMap:'none:crafting_station',slots:{in:0,out:0,fluid:0},storage:false,fluidInputTanks:[],fluidOutputTanks:[],energyCapacity:0,startEnergy:0,amperage:0,autoItems:false,autoFluids:false,noFaceSettings:true,supportsCovers:false,runSwitch:false,controlCircuit:false,uniqueGroup:GROUP,windowWidth:420});
 GD.machines.cats.push({id:'crafting_station',cn:name,slots:{in:0,out:0,fluid:0},tiers:[{t:0,k:KEY,name:name,tag:'匠魂'}]});
 DEFS.rebuild();
 ENGINE.registerBehavior('crafting_station',{gridTick:false,status:function(m,d,make){var n=linked(root.ENGINE&&ENGINE.state,m).length;return make(n?'stored':'empty',m,'已连接 '+n+' 个存储');}});
 if(root.LINE_STORAGE_UI)LINE_STORAGE_UI.register('crafting_station',{
  layout:'<div class="craft-station-panel"><div class="craft-station-links"></div></div>',
  refresh:function(body,m){
   var S=root.ENGINE&&ENGINE.state,host=body.querySelector('.craft-station-links'),html=linksHtml(S,m);
   if(host&&host._sig!==html){UI_KIT.patch(host,html);host._sig=html;}
  }
 });
 root.CRAFT_STATION={key:KEY,isStation:isStation,active:active,station:station,deployed:deployed,bench:bench,linked:linked,linkedStorages:linkedStorages,sync:sync};
})(typeof window!=='undefined'?window:globalThis);
