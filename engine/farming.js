(function (root) {
  'use strict';
  const rack = 'cropsnh:cropSticks@0';
  const limit = FARM_FIELDS.cells.length;
  const revisions = new WeakMap();
  const growth = CROP_GROWTH;
  const taxonomy = root.SOIL_TAXONOMY;
  const soilKeys = new Set(Object.values(growth.soils).flat());
  const bottomKeys = new Set(Object.values(growth.crops).flatMap(crop=>crop.bottom?.flat()||[]));
  const preparation = {
    water:{input:'minecraft:water_bucket@0',points:100,maximum:200},
    fertilizer:{input:'cropsnh:fertilizer@0',points:100,maximum:100}
  };
  const handWater=new Set([preparation.water.input,'IC2:itemCellEmpty@1','IguanaTweaksTConstruct:clayBucketWater@0']);
  const emptyWaterContainers=new Map(GD.containerRegistry
    .filter(pair=>pair.fluid==='water'&&pair.amount===1000&&handWater.has(pair.filled))
    .map(pair=>[CONTENT.canonicalKey(pair.filled),CONTENT.canonicalKey(pair.empty)]));
  const ensure=FARM_FIELDS.active;
  function plotAt(S,pos) {
    return ensure(S).plots[pos];
  }
  function revision(S,farm=ensure(S)) {
    return revisions.get(farm)||0;
  }
  function changed(farm) {
    revisions.set(farm,(revisions.get(farm)||0)+1);
  }
  function newPlot(soil=null,bottom=null,tilled=false) {
    return {rack:0,soil,bottom,tilled,seed:null,points:0,water:0,fertilizer:0};
  }
  function randomFrom(farm) {
    let value=farm.random;
    return {
      roll:function (max) {
        value=(Math.imul(value,1664525)+1013904223)>>>0;
        return Math.floor(value/4294967296*max);
      },
      commit:function () { farm.random=value; }
    };
  }
  function place(S,pos,layer,key,source,options) {
    if (!Number.isInteger(pos)||pos<0||pos>=limit) return {ok:false,code:'PLOT'};
    const farm=(options&&options.farm)||ensure(S), plot=farm.plots[pos]||newPlot();
    key=CONTENT.canonicalKey(key);
    if (layer==='soil'||layer==='bottom') {
      const allowed=layer==='soil'?soilKeys:bottomKeys;
      if (key&&!allowed.has(key)||layer==='soil'&&plot.seed&&!growth.soilFits(plot.seed,key)) return {ok:false,code:'SOIL'};
      const selected=key||null;
      if (plot[layer]===selected) return {ok:true};
      plot[layer]=selected;
      farm.plots[pos]=plot.rack||plot.soil||plot.bottom?plot:null;
      changed(farm);
      return {ok:true};
    }
    if (layer!=='rack') return {ok:false,code:'PLOT'};
    if (plot.seed||key&&plot.rack>=2||!key&&!plot.rack||key&&key!==rack) return {ok:false,code:'RACK'};
    const consume=key?[{k:rack,n:1}]:[],refund=key?[]:[{k:rack,n:1}];
    const result=COMMANDS.exchange(S,consume,refund,{source,requireOutputSpace:true});
    if (result.ok) {
      const count=plot.rack+(key?1:-1);
      const next=plot.rack&&count?plot:newPlot(plot.soil,plot.bottom,plot.tilled);
      next.rack=count;
      farm.plots[pos]=count||next.soil||next.bottom?next:null;
      changed(farm);
    }
    return result;
  }
  function plant(S,pos,key,source) {
    const seed=CROP_SEEDS.fromItem(key);
    if (!seed) return {ok:false,code:'PLANT_ITEM'};
    const crop=growth.crops[seed.species],farm=ensure(S),p=farm.plots[pos];
    if (crop.bedTier) return {ok:false,code:'FARM'};
    if (p?.weeds) return {ok:false,code:'PLANT_WEEDS'};
    if (p?.seed) return {ok:false,code:'PLANT_OCCUPIED'};
    if (p?.rack!==1) return {ok:false,code:'PLANT_RACK'};
    const fitsSoil=growth.soilFitsPlot(seed,p);
    const soil=fitsSoil?null:(crop.soil==='farmland'?null:growth.soils[crop.soil]);
    const bottom=growth.bottomFits(crop.bottom,p.bottom)?null:crop.bottom;
    if (!fitsSoil||bottom) return {ok:false,code:'SOIL',soil,bottom,needsTilled:crop.soil==='farmland'&&!fitsSoil};
    const result=COMMANDS.exchange(S,[{k:key,n:1}],[],{source});
    if (result.ok) {
      p.seed=seed;
      p.points=0;
      changed(farm);
    }
    return result;
  }
  function canHarvest(p) {
    return !!p?.seed&&!p.weeds&&growth.progress(p)>=1&&growth.bottomFits(growth.crops[p.seed.species].bottom,p.bottom);
  }
  function seedDropCount(resistance,roll,{remove,spade},ready) {
    if (remove) return resistance>roll(31)?1:0;
    if (!spade||!ready) return 0;
    return Math.floor(resistance/10)+(roll(10)<resistance%10?1:0);
  }
  function harvestTo(S,pos,receive,options={}) {
    const farm=options.farm||ensure(S),p=farm.plots[pos];
    if (!p?.seed) return {ok:false,code:'SEED'};
    const crop=growth.crops[p.seed.species];
    const ready=canHarvest(p);
    if (!ready&&!options.remove) return {ok:false,code:'GROWTH'};
    const rng=randomFrom(farm);
    const items=ready?growth.harvest(p.seed,rng.roll,options.multiplier):[];
    const seeds=seedDropCount(p.seed.resistance,rng.roll,options,ready);
    if (seeds) items.push({k:CROP_SEEDS.encode(p.seed),n:seeds});
    const result=receive(items);
    if (result.ok) {
      rng.commit();
      if (options.remove) {p.seed=null;p.points=0;}
      else {
        p.points=Math.floor(crop.regrowth*crop.duration);
      }
      changed(farm);
    }
    return result;
  }
  function hasAccessory(S,slot) {
    const {key}=PLAYER_TOOLS.accessories[slot];
    return !!PLAYER_TOOLS.equipped(S,[slot])||COMMANDS.owned(S,k=>k===key).length>0;
  }
  function harvest(S,pos,remove) {
    const spade=!remove&&hasAccessory(S,'spade');
    return harvestTo(S,pos,items=>COMMANDS.exchange(S,[],items,{drops:true}),{remove,spade});
  }
  function treat(farm,p,field,value) {
    p[field]=value;
    if (field==='weedEx'&&value>0) delete p.weeds;
    changed(farm);
  }
  function careInput(field,key) {
    return field==='water'?emptyWaterContainers.has(key):field==='fertilizer'&&key===preparation.fertilizer.input;
  }
  function careIssue(plot,field) {
    const rule=preparation[field];
    if (!rule) return 'PLOT';
    if (!plot?.rack) return 'CARE_RACK';
    if ((plot[field]||0)>=rule.maximum) return field==='water'?'WATER_FULL':'FERTILIZER_FULL';
    return null;
  }
  function tend(S,pos,field,options={}) {
    const farm=ensure(S),p=farm.plots[pos],rule=preparation[field];
    const issue=careIssue(p,field);
    if (issue) return {ok:false,code:issue};
    const current=p[field]||0;
    let result={ok:true};
    const usingCan=field==='water'&&options.useEquippedCan&&PLAYER_TOOLS.equipped(S,['wateringCan']);
    if (!usingCan) {
      const input=options.input||rule.input,empty=field==='water'&&emptyWaterContainers.get(input);
      if (field==='water'&&!empty) return {ok:false,code:'PLANT_ITEM'};
      result=COMMANDS.exchange(S,[{k:input,n:1}],empty?[{k:empty,n:1}]:[],
        {source:options.source,requireOutputSpace:true});
    }
    if (result.ok) treat(farm,p,field,Math.min(rule.maximum,current+rule.points));
    return result;
  }
  function water(S,pos) {
    return tend(S,pos,'water',{useEquippedCan:true});
  }

  function hasHoe(S) {
    const held=S.itemCursor&&S.itemCursor.stack;
    return !!PLAYER_TOOLS.equipped(S,['hoe']) || (held&&CRAFT_TOOLS.type(held.k)==='hoe') || Object.values(S.tools||{}).some(stack=>stack&&CRAFT_TOOLS.type(stack.k)==='hoe') || (S.inv||[]).some(stack=>stack&&!stack.entityUid&&CRAFT_TOOLS.type(stack.k)==='hoe');
  }
  function allowUnheldGround(S) {
    const developer=root.DEVELOPER_MODE;
    return !!(developer&&developer.active(S)&&developer.read(S).allowUnheldGround);
  }
  function canSetGround(S,layer,id,plot) {
    if(layer==='soil'&&id==='farmland') {
      return hasHoe(S)&&(allowUnheldGround(S)||taxonomy.ownsSoil(S,'dirtGrass')||!!(plot&&taxonomy.soilCategoriesOf(plot.soil).has('dirtGrass')));
    }
    return allowUnheldGround(S)||(layer==='soil'?taxonomy.ownsSoil(S,id):taxonomy.ownsBottom(S,id));
  }
  function setLayerCategory(S,pos,layer,id,options={}) {
    if (!Number.isInteger(pos)||pos<0||pos>=limit) return {ok:false,code:'PLOT'};
    if (layer!=='soil'&&layer!=='bottom') return {ok:false,code:'PLOT'};
    const info=layer==='soil'?taxonomy.soilOptionInfo(id):taxonomy.bottomOptionInfo(id);
    if (!info) return {ok:false,code:'SOIL'};
    if (id==='farmland'&&!hasHoe(S)) return {ok:false,code:'HOE'};
    const farm=options.farm||ensure(S),plot=farm.plots[pos]||newPlot(),rep=info.rep;
    if (options.check!==false&&!canSetGround(S,layer,id,plot)) return {ok:false,code:'MATERIAL'};
    if (layer==='soil') {
      const same=taxonomy.soilCategoriesOf(plot.soil).has(info.category||id);
      const candidate=Object.assign({},plot,{soil:rep,tilled:id==='farmland'?true:(same?!!plot.tilled:false)});
      if (plot.seed&&!growth.soilFitsPlot(plot.seed,candidate)) return {ok:false,code:'SOIL'};
      if (plot.soil===rep&&same&&plot.tilled===candidate.tilled) return {ok:true};
      plot.soil=rep;
      plot.tilled=candidate.tilled;
    } else {
      const crop=plot.seed&&growth.crops[plot.seed.species];
      if (crop&&!growth.bottomFits(crop.bottom,rep)) return {ok:false,code:'SOIL'};
      if (plot.bottom===rep) return {ok:true};
      plot.bottom=rep;
    }
    farm.plots[pos]=plot.rack||plot.soil||plot.bottom?plot:null;
    changed(farm);
    return {ok:true};
  }
  function till(S,pos,options={}) {
    const farm=options.farm||ensure(S),plot=farm.plots[pos];
    if (!plot||!(taxonomy.soilCategoriesOf(plot.soil).has('dirtGrass'))) return {ok:false,code:'SOIL'};
    if (!hasHoe(S)) return {ok:false,code:'HOE'};
    if (!plot.tilled) {
      plot.tilled=true;
      changed(farm);
    }
    return {ok:true};
  }
  function tillField(S,fieldId) {
    const farm=FARM_FIELDS.get(S,fieldId);
    if (!farm) return {ok:false,code:'PLOT'};
    if (!hasHoe(S)) return {ok:false,code:'HOE'};
    let applied=0,skipped=0;
    farm.plots.forEach((plot,pos)=>{
      if (!plot||!taxonomy.soilCategoriesOf(plot.soil).has('dirtGrass')) { skipped++; return; }
      if (!plot.tilled) { plot.tilled=true; applied++; }
    });
    if (applied) changed(farm);
    return {ok:true,applied,skipped};
  }
  function fillLayer(S,fieldId,layer,id,options={}) {
    const farm=FARM_FIELDS.get(S,fieldId);
    if (!farm) return {ok:false,code:'PLOT'};
    if (layer!=='soil'&&layer!=='bottom') return {ok:false,code:'PLOT'};
    const info=layer==='soil'?taxonomy.soilOptionInfo(id):taxonomy.bottomOptionInfo(id);
    if (!info) return {ok:false,code:'SOIL'};
    if (id==='farmland'&&!hasHoe(S)) return {ok:false,code:'HOE'};
    if (!allowUnheldGround(S)&&!canSetGround(S,layer,id,null)&&!(layer==='soil'&&id==='farmland'&&farm.plots.some(p=>p&&taxonomy.soilCategoriesOf(p.soil).has('dirtGrass')))) return {ok:false,code:'MATERIAL'};
    let applied=0,skipped=0;
    farm.plots.forEach((plot,pos)=>{
      const p=plot||newPlot();
      if (layer==='soil') {
        if(id==='farmland'&&!allowUnheldGround(S)&&!taxonomy.ownsSoil(S,'dirtGrass')&&!taxonomy.soilCategoriesOf(p.soil).has('dirtGrass')) {skipped++; return;}
        const same=taxonomy.soilCategoriesOf(p.soil).has(info.category||id);
        const candidate=Object.assign({},p,{soil:info.rep,tilled:id==='farmland'?true:(same?!!p.tilled:false)});
        if (p.seed&&!growth.soilFitsPlot(p.seed,candidate)) { skipped++; return; }
        if (p.soil===info.rep&&same&&p.tilled===candidate.tilled) return;
        p.soil=info.rep;
        p.tilled=candidate.tilled;
      } else {
        const crop=p.seed&&growth.crops[p.seed.species];
        if (crop&&!growth.bottomFits(crop.bottom,info.rep)) { skipped++; return; }
        if (p.bottom===info.rep) return;
        p.bottom=info.rep;
      }
      farm.plots[pos]=p.rack||p.soil||p.bottom?p:null;
      applied++;
    });
    if (applied) changed(farm);
    return {ok:true,applied,skipped};
  }
  function fillStoneAuto(S,fieldId) {
    const farm=FARM_FIELDS.get(S,fieldId);
    if (!farm) return {ok:false,code:'PLOT'};
    if (!allowUnheldGround(S)&&!taxonomy.ownsBottom(S,'stone')) return {ok:false,code:'MATERIAL'};
    let applied=0,skipped=0;
    farm.plots.forEach((plot,pos)=>{
      const crop=plot&&plot.seed&&growth.crops[plot.seed.species];
      if (!crop||!crop.bottom||!crop.bottom.length) { skipped++; return; }
      const id=taxonomy.bottomChoicesForCrop(crop)[0];
      if (!id||!taxonomy.STONE_IDS.has(id)) { skipped++; return; }
      const rep=taxonomy.bottomRep(id);
      if (plot.bottom===rep) return;
      plot.bottom=rep;
      applied++;
    });
    if (applied) changed(farm);
    return {ok:true,applied,skipped};
  }
  function harvestField(S,fieldId) {
    const farm=FARM_FIELDS.get(S,fieldId);
    if (!farm) return {ok:false,code:'PLOT'};
    const spade=hasAccessory(S,'spade');
    let harvested=0,skipped=0,produced=[];
    farm.plots.forEach((p,pos)=>{
      if (!canHarvest(p)) { if (p&&p.seed) skipped++; return; }
      const result=harvestTo(S,pos,items=>COMMANDS.exchange(S,[],items,{drops:true}),{farm,spade});
      if (result.ok) { harvested++; produced.push(...(result.produced||[])); } else skipped++;
    });
    return {ok:true,harvested,skipped,produced};
  }
  function analyzeField(S,fieldId) {
    const farm=FARM_FIELDS.get(S,fieldId);
    if (!farm) return {ok:false,code:'PLOT'};
    if (!hasAccessory(S,'plantLens')) return {ok:false,code:'LENS'};
    let analyzed=0;
    farm.plots.forEach(p=>{
      if (p&&p.seed&&!p.seed.scanned) { p.seed.scanned=true; analyzed++; }
    });
    if (analyzed) changed(farm);
    return {ok:true,analyzed};
  }
  function uprootField(S,fieldId) {
    const farm=FARM_FIELDS.get(S,fieldId);
    if (!farm) return {ok:false,code:'PLOT'};
    let removed=0,produced=[];
    farm.plots.forEach((p,pos)=>{
      if (!p||!p.seed) return;
      const result=harvestTo(S,pos,items=>COMMANDS.exchange(S,[],items,{drops:true}),{farm,remove:true});
      if (result.ok) { removed++; produced.push(...(result.produced||[])); }
    });
    return {ok:true,removed,produced};
  }
  function fillRacks(S,fieldId,options={}) {
    const farm=FARM_FIELDS.get(S,fieldId);
    if (!farm) return {ok:false,code:'PLOT'};
    let remaining=taxonomy.bagCount(S,rack);
    if (!remaining) return {ok:false,code:'MATERIAL'};
    const max=options.doubleLayer?2:1;
    let placed=0;
    for (let target=1;target<=max&&remaining;target++) {
      for (let pos=0;pos<farm.plots.length&&remaining;pos++) {
        const plot=farm.plots[pos];
        if (plot&&plot.seed) continue;
        const count=(plot&&plot.rack)||0;
        if (count>=target||count>=max) continue;
        const result=place(S,pos,'rack',rack,null,{farm});
        if (!result.ok) continue;
        placed++;
        remaining--;
      }
    }
    return {ok:true,placed,remaining};
  }
  function useItem(S,pos,key,source) {
    const item=CONTENT.canonicalKey(key);
    if (item===rack) return place(S,pos,'rack',item,source);
    if (emptyWaterContainers.has(item)) return tend(S,pos,'water',{input:item,source});
    if (item===preparation.fertilizer.input) return tend(S,pos,'fertilizer',{source});
    return plant(S,pos,key,source);
  }
  function trim(S,pos) {
    const p=plotAt(S,pos);
    if (!p?.rack||!p.weeds) return {ok:false,code:'PLOT'};
    delete p.weeds;
    changed(ensure(S));
    return {ok:true};
  }
  function analyze(S,pos) {
    const p=plotAt(S,pos);
    if (!p?.seed||p.seed.scanned) return {ok:false,code:'SEED'};
    if (!hasAccessory(S,'plantLens')) return {ok:false,code:'LENS'};
    p.seed.scanned=true;
    changed(ensure(S));
    return {ok:true};
  }
  function tickField(S,farm,fast) {
    if (!fast && ++farm.cycle<256) return;
    farm.cycle=0;
    const rng=randomFrom(farm),children=[];
    let updated=false;
    farm.plots.forEach(function (p,i) {
      if (p?.rack===2&&!p.seed&&!p.weeds) {
        const child=growth.breed(farm,i,rng.roll);
        if (child) children.push({p,child});
        else if (!fast&&p.soil&&!p.weedEx&&rng.roll(100)===0) {p.weeds=true;updated=true;}
      }
    });
    farm.plots.forEach(function (p) {
      if (!p?.rack) return;
      if (p.seed&&!p.weeds) {
        const crop=growth.crops[p.seed.species];
        if (growth.bottomFits(crop.bottom,p.bottom)&&growth.soilFitsPlot(p.seed,p)&&growth.lightFits(crop,S)) {
          const points=Math.min(crop.duration,p.points+(fast?crop.duration:growth.rate(p.seed,p.water,p.fertilizer)));
          if (points!==p.points) {p.points=points;updated=true;}
        }
      }
      if (p.water===preparation.water.maximum||p.fertilizer===preparation.fertilizer.maximum) updated=true;
      if (p.water>0) p.water--;
      if (p.fertilizer>0) p.fertilizer--;
      if (p.weedEx>0) p.weedEx--;
    });
    for (const {p,child} of children) {
      p.seed=child;
      p.rack=1;
      p.points=0;
    }
    rng.commit();
    if (updated||children.length) changed(farm);
  }
  function tick(S) {
    const fast=GAME_TIME.oneTick(S);
    for(const farm of FARM_FIELDS.list(S)) tickField(S,farm,fast);
  }
  root.FARMING={ensure,plotAt,revision,rack,limit,soilKeys,bottomKeys,place,plant,useItem,canHarvest,harvest,harvestTo,treat,tend,water,trim,analyze,tick,careInput,careIssue,hasAccessory,hasHoe,allowUnheldGround,canSetGround,setLayerCategory,till,tillField,fillLayer,fillStoneAuto,harvestField,analyzeField,uprootField,fillRacks};
})(typeof window !== 'undefined' ? window : globalThis);
