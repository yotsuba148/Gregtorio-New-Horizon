/* World access and physical portal costs use one inventory transaction. */
(function(root){
 'use strict';var C=CONTENT,TX=GTTransactions;
 var nature=['minecraft:red_flower@32767','minecraft:yellow_flower@0','minecraft:sapling@32767','minecraft:leaves@32767','minecraft:leaves2@32767','minecraft:brown_mushroom@0','minecraft:red_mushroom@0','minecraft:vine@0','minecraft:tallgrass@1'];
 var definitions={
  nether:{name:'下界',source:'Minecraft 1.7.10 minimum Nether portal',modes:{
   frame:{name:'黑曜石搭建',description:'最小门框10块黑曜石，用打火石点火；永久开通。',items:[{k:'minecraft:obsidian@0',n:10}],igniter:true}}},
  twilight:{name:'暮色森林',source:'TwilightForest.cfg PortalCreationItem=dreamcraft:item.TwilightCrystal; BlockTFPortal',modes:{garden:{name:'水池与激活水晶',description:'布置2×2水池、16块泥土地基和周边12株植物，再投入暮色传送门激活水晶。水晶可用钻石和LV电路在组装机中制作。',items:[{alternatives:['minecraft:dirt@0','minecraft:grass@0'],n:16},{alternatives:nature,n:12},{k:'dreamcraft:item.TwilightCrystal@0',n:1}],fluids:[{f:'water',mb:4000}]}}},
  end:{name:'末地',source:'Minecraft 1.7.10 stronghold End portal',modes:{stronghold:{name:'激活末地门',description:'投入 12 个末影之眼。',discovery:'stronghold',items:[{k:'minecraft:ender_eye@0',n:12}]}}}
 };
 function ensure(S){if(!S.mechanisms)S.mechanisms={resources:{},knowledge:{},deployments:{}};var m=S.mechanisms;if(m.travel)return m.travel;if(S.travel){m.travel=S.travel;delete S.travel;return m.travel;}var unlocked={overworld:{open:true}},visited=new Set();(S.veins||[]).forEach(function(v){if(v.dim)visited.add(v.dim);});if(S.act){var d=S.act.vein||ACTIVITIES.definitions[S.act.src];if(d&&d.dim)visited.add(d.dim);}if(S.ui&&S.ui.dim)visited.add(S.ui.dim);visited.forEach(function(id){if(definitions[id])unlocked[id]={open:true,legacy:true};});return m.travel={version:1,unlocked:unlocked,discoveries:{}};}
 function can(S,id){if(!id||id==='overworld')return true;var planet=root.SPACE_DESTINATIONS&&SPACE_DESTINATIONS.get(id);return planet&&root.SPACEFLIGHT?!!SPACEFLIGHT.landed(S,id):!!(ensure(S).unlocked[id]&&ensure(S).unlocked[id].open);}
 function fluidPairs(f){return GD.containerRegistry.filter(function(p){return p.fluid===f&&p.amount===1000;});}
 function plan(S,id,mode){var d=definitions[id],spec=d&&d.modes[mode];if(!spec)return{ok:false,code:'DEFINITION'};var travel=ensure(S);if(can(S,id))return{ok:false,code:'ALREADY_OPEN'};if(spec.discovery&&!travel.discoveries[spec.discovery])return{ok:false,code:'DISCOVERY'};
  var boxes=ENTITIES.storage(S).map(TX.clone),flat=[],positions=[];boxes.forEach(function(a,b){a.forEach(function(s,i){if(s){flat.push(s);positions.push({box:b,index:i});}});});
  var requirements=(spec.items||[]).map(function(p){return Object.assign({},p);});if(id==='nether'&&mode==='frame')requirements[0].n-=PORTAL_FRAME.count(S);(spec.fluids||[]).forEach(function(f){requirements.push({alternatives:fluidPairs(f.f).map(function(p){return p.filled;}),n:f.mb/1000,consumed:f.consumed!==false,fluid:f.f});});requirements=requirements.filter(function(p){return p.n>0;});if(spec.igniter)requirements.push({k:PORTAL_FRAME.igniterKey,n:1,consumed:false,igniter:true});
  var allocation=TX.planIngredients(flat,requirements,function(r,s){if(s.entityUid)return false;if(r.igniter)return PORTAL_FRAME.usable(s);return(r.alternatives||[r.k]).some(function(k){return C.matches(k,s.k,{ignoreNBT:true});});});if(!allocation)return{ok:false,code:'INPUT'};
  var consumed=[],returned=[],fromBag=0,fromWarehouse=0;
  allocation.allocations.forEach(function(a){
   if(!a.consumed)return;
   var pos=positions[a.slot],s=boxes[pos.box][pos.index],r=requirements[a.requirement];
   consumed.push({k:s.k,n:a.n,fromBag:pos.box?0:a.n,fromWarehouse:pos.box?a.n:0});
   if(pos.box)fromWarehouse+=a.n;else fromBag+=a.n;
   if(r.fluid){var pair=fluidPairs(r.fluid).find(function(p){return p.filled===C.canonicalKey(s.k);});if(!pair)throw Error('Selected portal container missing');returned.push({k:pair.empty,n:a.n});}
   s.n=(s.n==null?1:s.n)-a.n;if(!s.n)boxes[pos.box][pos.index]=null;
  });
  var produced=[];for(var p of returned){var pending=[{k:p.k,n:p.n}],toBag=0,toWarehouse=0;for(var b=0;b<boxes.length&&pending[0];b++){var result=CORE.transferSlot({from:CORE.slotBox(pending),index:0,to:CORE.slotBox(boxes[b]),n:p.n});if(b)toWarehouse+=result.moved;else toBag+=result.moved;}produced.push({k:p.k,n:p.n,toBag:toBag,toWarehouse:toWarehouse,discarded:p.n-toBag-toWarehouse});}
  return{ok:true,boxes:boxes,consumed:consumed,produced:produced,fromBag:fromBag,fromWarehouse:fromWarehouse};
 }
 function build(S,id,mode){var r=plan(S,id,mode);if(!r.ok)return r;ENTITIES.storage(S).forEach(function(a,b){a.splice.apply(a,[0,a.length].concat(r.boxes[b]));});delete r.boxes;COMMANDS.reportLoss(S,r.produced);ensure(S).unlocked[id]={open:true,mode:mode};if(id==='nether')PORTAL_FRAME.complete(S);return r;}
 MECHANISMS.registerStateInitializer(function(S){ensure(S);});
 var dirt={id:'dig_surface_dirt',name:'采集地表泥土',time:4,dim:'overworld',scene:'草原地表',out:[['minecraft:dirt@0',1]],toolTypes:['shovel'],effortTimeIsIdleDesign:true};GD.sources.push(dirt);ACTIVITIES.register(dirt);
 var stronghold={id:'locate_stronghold',name:'寻找末地要塞',time:120,dim:'overworld',scene:'荒野冒险',icon:'minecraft:ender_eye@0',out:[],cycleLimit:function(){return 1;},conditions:{ownedItemId:'minecraft:ender_eye'},effortTimeIsIdleDesign:true,check:function(S){return ensure(S).discoveries.stronghold?{ok:false,complete:true,code:'DISCOVERED'}:{ok:true};},effect:function(S){ensure(S).discoveries.stronghold=true;}};GD.sources.push(stronghold);ACTIVITIES.register(stronghold);
 root.TRAVEL={definitions:definitions,ensure:ensure,can:can,plan:plan,build:build,fluidPairs:fluidPairs};
})(typeof window!=='undefined'?window:globalThis);
