/* Passive collection and fuel-fired water production share native storage/ports. */
(function(root){
 'use strict';var rules=GD.waterRules,TX=GTTransactions,C=CONTENT;if(!rules)return;
 var climates={temperate:{name:'温带露天',humidity:0.8},rainforest:{name:'雨林露天',humidity:0.9},desert:{name:'干旱露天',humidity:0},snow:{name:'雪地露天',humidity:0.5,snow:true},sheltered:{name:'温带棚下',humidity:0.8,covered:true}};
 function amount(S,m){var c=climates[m.waterClimate]||climates.temperate,f=Math.fround,n=f(f(rules.collectorBaseAmount)*f(c.humidity)),weather=S&&S.env&&S.env.weather||'clear';if(c.covered)n=f(n*f(0.5));else if(weather==='rain'||weather==='snow')n=f(n*f(c.snow||weather==='snow'?0.5:3));return 2*Math.max(1,Math.floor(n));}
 function water(m,shared){return(shared?m.tanksIn:m.tanksOut)[0];}
 function fill(m,shared,n,capacity){var list=shared?m.tanksIn:m.tanksOut,p=list[0];if(p&&p.f!=='water')return 0;var put=Math.max(0,Math.min(n,capacity-(p?p.mb:0)));if(put){if(!p)p=list[0]={f:'water',mb:0};p.mb+=put;m.waterProduced=(m.waterProduced||0)+put;}return put;}
 function fuel(k){var p=NATIVE_RULES.properties(k);return p&&p.verified&&Number.isSafeInteger(p.burn)&&p.burn>0?p:null;}
 function collector(m,ctx){if(!m.structure||!m.structure.formed){m.status={code:'STRUCTURE',text:'投入其余25块壁板，构成26块集水器'};return false;}if(ctx.state&&!ctx.state.waterCollectorBuilt)ctx.state.waterCollectorBuilt=true;m.waterClock=(m.waterClock||0)+1;var made=0,converted=false;if(m.waterClock%(root.GAME_TIME?GAME_TIME.ticks(ctx.state,rules.collectorInterval):rules.collectorInterval)===0){made=fill(m,true,amount(ctx.state,m),rules.collectorCapacity);converted=false;}m.status={code:'COLLECTING_WATER',text:'被动集水，每8tick '+amount(ctx.state,m)+' mB'};return !!made||converted;}
 function stirling(m,ctx){var current=water(m,false);if(current&&current.f!=='water'){m.status={code:'FLUID_OUTPUT',text:'输出槽已有其他流体'};return false;}if((current?current.mb:0)>rules.stirlingCapacity-rules.stirlingWaterPerSecond){m.status={code:'FLUID_OUTPUT',text:'水罐已满，保留剩余燃料'};return false;}
  if(!(m.waterBurnTicks>0)){var at=m.ins.findIndex(function(s){return s&&!s.entityUid&&!!fuel(s.k);});if(at<0){m.status={code:'FUEL',text:'输入槽需要实际可燃燃料'};return false;}var item=m.ins[at],spec=fuel(item.k),empty=NATIVE_RULES.container(item.k),outputs=TX.planOutput(m.outs,empty?[{k:empty,n:1}]:[],1,function(k){return C.maxStack(k);});if(!outputs){m.status={code:'ITEM_OUTPUT',text:'先取回燃料的空容器'};return false;}var ins=TX.clone(m.ins);if((ins[at].n||1)<=1)ins.splice(at,1);else ins[at].n--;m.ins=ins;m.outs=outputs;m.waterBurnTicks=spec.burn;m.waterFuelDuration=spec.burn;m.waterFuelItems=(m.waterFuelItems||0)+1;}
  m.waterBurnTicks--;m.waterFuelSpent=(m.waterFuelSpent||0)+1;m.waterClock=(m.waterClock||0)+1;if(m.waterClock>=(root.GAME_TIME?GAME_TIME.ticks(ctx.state,20):20)){m.waterClock=0;fill(m,false,rules.stirlingWaterPerSecond,rules.stirlingCapacity);}m.status={code:'PRODUCING_WATER',text:'燃料供水，'+rules.stirlingWaterPerSecond+' mB/秒'};return true;
 }
 var common={tag:'供水',tier:0,volt:0,maxRecipeEUt:0,energyCapacity:0,startEnergy:0,amperage:0,noOverclock:true,controlCircuit:false,autoItems:true,autoFluids:true,defaultAutoFluids:true,autoFluidPeriodTicks:5};var defs=[
  Object.assign({},common,{key:'Railcraft:machine.alpha@14',cat:'water_collector',cn:'RC集水器',behavior:'water_collector',recipeMap:'none:water_collector',slots:{in:0,out:0,fluid:rules.collectorCapacity},pipeOnly:true,perimeterFluidOutput:true,sharedFluidStorage:true,fluidInputTanks:[rules.collectorCapacity],inputTankFluids:['water'],fluidOutputTanks:[],requiresStructure:true,structureProfile:'railcraft_water_collector',fluidOutputRate:rules.collectorOutputMbTick*5,uiPanels:['water_collector']}),
  Object.assign({},common,{key:'bartworks:BWHeatedWaterPumpBlock@0',cat:'stirling_water_pump',cn:'简易斯特林水泵',behavior:'stirling_water_pump',recipeMap:'none:stirling_water_pump',slots:{in:1,out:1,fluid:rules.stirlingCapacity},fluidInputTanks:[],fluidOutputTanks:[rules.stirlingCapacity],uiPanels:['stirling_water_pump']})];
 defs.forEach(function(d){GD.extraMachineDefinitions.push(d);GD.machines.cats.push({id:d.cat,cn:d.cn,slots:d.slots,tiers:[{t:0,k:d.key,name:d.cn,tag:d.tag}]});});STRUCTURES.register({id:'railcraft_water_collector',key:defs[0].key,name:'RC集水器',fields:[],build:function(){return{parts:[{k:defs[0].key,n:25}],power:0};}});
 ENGINE.registerBehavior('water_collector',{
  noItemPort:true,ensure:function(m){m.autoFluids=true;m.auto=true;},tick:collector,acceptsItem:function(){return false;},acceptsFluid:function(){return false;}});ENGINE.registerBehavior('stirling_water_pump',{tick:stirling,acceptsItem:function(m,k){return !!fuel(k);}});
 RESOURCE_UI.registerPanel('stirling_water_pump',function(host,m){
  var rate=document.createElement('p'),fuelLeft=document.createElement('p');
  rate.textContent='供水 '+rules.stirlingWaterPerSecond+' mB/秒';
  host.append(rate,fuelLeft);
  host._refresh=function(){
   var text='剩余燃料 '+(m.waterBurnTicks||0)+' tick';
   if(fuelLeft.textContent!==text)fuelLeft.textContent=text;
  };host._refresh();
 });
 function migrate(S){(S.fx&&S.fx.machines||[]).forEach(function(m){if(m.k===defs[0].key)m.waterGridSchema=1;});}
 STATE_SCHEMA.register('water-collector',['waterCollectorBuilt']);
 root.WATER={migrate:migrate,rules:rules,climates:climates,amount:amount,fill:fill,fuel:fuel,definitions:defs};DEFS.rebuild();
})(typeof window!=='undefined'?window:globalThis);
