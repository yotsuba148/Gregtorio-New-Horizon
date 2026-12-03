(function (root) {
  'use strict';
  const layers=[['soil','种植土'],['bottom','底土']];
  const actions=[
    ['water','浇水','手持水桶或水单元，左键点地块'],['fertilizer','施肥','手持肥料，左键点地块'],['weed','除草'],
    ['analyze','鉴定'],['seed','拔下取种','拔下后有概率获得种子袋'],['rack','收回作物架']
  ];
  const traits=[['growth','生长'],['gain','产量'],['resistance','抗性']];
  const taxonomy=root.SOIL_TAXONOMY;
  const bulkActions=[['harvest','一键收获'],['analyze','一键鉴定'],['uproot','一键拔取'],['rack','一键作物架'],['till','一键耕地']];
  const messages={
    RACK:'作物架只能叠放两层，长有作物时请先拔下作物',
    FARM:'这种作物需要种在工业农场',
    SOIL:'请选择适合当前作物的种植土',
    PLANT_ITEM:'请拿着可种植的种子或树苗',
    PLANT_WEEDS:'请先除草',
    PLANT_OCCUPIED:'请先拔下现有作物',
    PLANT_RACK:'种植需要单层作物架',
    CARE_RACK:'先放置作物架',
    WATER_FULL:'这块地水分已满',
    FERTILIZER_FULL:'这块地肥料已足',
    SEED:'这里没有可处理的作物',
    GROWTH:'作物尚未成熟',
    INPUT:'物品栏和仓库里的材料不足',
    OUTPUT:'物品栏和仓库已满',
    PLOT:'当前地块不能执行这项操作',
    LENS:'需要植物透镜',
    MATERIAL:'背包里没有对应的方块',
    HOE:'需要一把锄头',
    BULK_LIMIT:'没有可应用的地块'
  };
  const plotHTML=({x,y},i)=>'<button class="gn-plot" type="button" data-plot="'+i+'" style="--plot-column:'+(x+1)+';--plot-row:'+(y+1)+'" aria-pressed="false"><span class="gn-bed"><span class="gn-rack-icon" hidden></span><img class="gn-sprite" alt="" hidden></span><b class="gn-plot-name"></b></button>';
  const layerHTML=([id,label])=>'<label class="gn-layer"><span>'+label+'</span><span class="gn-layer-selects"><select data-layer-group="'+id+'" data-item-controls aria-label="'+label+'分类"></select><select data-layer="'+id+'" data-item-controls aria-label="'+label+'"></select></span></label>';
  const actionHTML=([id,label,tip])=>'<button type="button" class="gn-action" data-action="'+id+'"'+(tip?' data-tip="'+tip+'"':'')+'>'+label+'</button>';
  const tabsHTML='<div class="gn-detail-tabs" data-item-controls role="tablist"><button type="button" class="gn-tab" data-farm-tab="plot" role="tab">地块</button><button type="button" class="gn-tab" data-farm-tab="bulk" role="tab">一键</button></div>';
  const bulkActionHTML=([id,label])=>'<button type="button" class="gn-action" data-bulk-action="'+id+'">'+label+'</button>';
  const bulkHTML='<div class="gn-bulk-panel" data-item-controls hidden><h2>一键操作</h2><p class="gn-bulk-scope"></p>'+
    '<label class="gn-bulk-row"><span>种植土</span><span class="gn-bulk-selects"><select data-bulk-group="soil" data-item-controls aria-label="种植土分类"></select><select data-bulk-layer="soil" data-item-controls aria-label="种植土"></select></span><button type="button" class="gn-bulk-apply" data-bulk-fill="soil">整田</button></label>'+
    '<label class="gn-bulk-row"><span>底土</span><span class="gn-bulk-selects"><select data-bulk-group="bottom" data-item-controls aria-label="底土分类"></select><select data-bulk-layer="bottom" data-item-controls aria-label="底土"></select></span><button type="button" class="gn-bulk-apply" data-bulk-fill="bottom">整田</button></label>'+
    '<div class="gn-bulk-actions">'+bulkActions.map(bulkActionHTML).join('')+'</div>'+
    '<label class="gn-bulk-check"><input type="checkbox" data-bulk-double> 作物架叠加第二层</label>'+
    '<div class="gn-bulk-confirm" data-bulk-confirm hidden><span>确认拔取当前田地的全部作物？</span><button type="button" class="btn danger" data-bulk-uproot-confirm>确认</button><button type="button" class="btn" data-bulk-uproot-cancel>取消</button></div>'+
    '<p class="gn-bulk-note">只检测背包，不消耗土/透镜；一键操作只作用于当前田地。</p></div>';

  function setText(node,value) {
    if (node.textContent!==value) node.textContent=value;
  }
  function setAttr(node,name,value) {
    value=String(value);
    if (node.getAttribute(name)!==value) node.setAttribute(name,value);
  }
  function soilKind(key) {
    return key?.includes('farmland')?'farmland':key?.includes('sand')?'sand':key?.includes('stone')?'stone':'dirt';
  }
  function soilNames(keys) {
    const names=Array.from(new Set(keys.map(key=>nameOf(key))));
    return names.slice(0,2).join('、')+(names.length>2?'等':'');
  }
  function optionInfo(layer,id) {
    return layer==='soil'?taxonomy.soilOptionInfo(id):taxonomy.bottomOptionInfo(id);
  }
  function optionName(layer,id) {
    if(layer==='bottom'&&id==='__stone_auto')return '石头类（按作物自动）';
    const info=optionInfo(layer,id);
    return info?info.name:id;
  }
  function optionGroup(layer,id) {
    if(layer==='bottom'&&id==='__stone_auto')return 'stone';
    return layer==='soil'?taxonomy.soilGroupForOption(id):taxonomy.bottomGroupForOption(id);
  }
  function groupDefs(layer) {
    return layer==='soil'?taxonomy.SOIL_GROUPS:taxonomy.BOTTOM_GROUPS;
  }
  function groupFor(layer,id) {
    return groupDefs(layer).find(group=>group.id===id)||groupDefs(layer)[0];
  }
  function groupsFor(layer,ids) {
    return groupDefs(layer).filter(group=>group.id==='all'||group.options.some(id=>ids.includes(id)));
  }
  function optionAvailable(S,layer,id,plot) {
    if(id==='__stone_auto')return FARMING.allowUnheldGround(S)||taxonomy.ownsBottom(S,'stone');
    return FARMING.canSetGround(S,layer,id,plot);
  }
  function optionsInGroup(layer,groupId,ids) {
    if(groupId==='all')return ids.slice();
    return ids.filter(id=>optionGroup(layer,id)===groupId);
  }
  function defaultOption(S,layer,groupId,ids,plot) {
    const group=groupFor(layer,groupId),available=optionsInGroup(layer,groupId,ids);
    const base=group.base;
    if(base&&available.includes(base)&&optionAvailable(S,layer,base,plot))return base;
    const held=available.find(id=>optionAvailable(S,layer,id,plot));
    if(held)return held;
    if(base&&available.includes(base))return base;
    return available[0]||null;
  }
  function currentOption(layer,plot) {
    return layer==='soil'?taxonomy.soilOptionForPlot(plot):taxonomy.bottomOptionForPlot(plot);
  }
  function categoryName(layer,id) {
    return optionName(layer,id);
  }
  function categoryLabel(layer,key) {
    const id=layer==='soil'?taxonomy.primarySoilCategory(key):taxonomy.primaryBottomCategory(key);
    return id?categoryName(layer,id):(key?nameOf(key):'未设置');
  }
  function buildOptions(select,items,emptyText) {
    const options=[new Option(emptyText,'')].concat(items.map(item=>{
      const option=new Option(item.name,item.id);
      option.disabled=!!item.disabled;
      return option;
    }));
    select.replaceChildren(...options);
    select.disabled=!items.length;
  }
  function buildGroupOptions(select,groups,value) {
    select.replaceChildren(...groups.map(group=>new Option(group.name,group.id)));
    select.disabled=!groups.length;
    if(value&&groups.some(group=>group.id===value))select.value=value;
    else if(groups.length)select.value=groups[0].id;
  }
  function plantingMessage(result) {
    if (result.needsTilled) return '需要用锄头耕地';
    if (result.code!=='SOIL'||(!result.soil&&!result.bottom)) return messages[result.code];
    const requirements=[];
    if (result.soil) requirements.push('种植土需要'+soilNames(result.soil));
    if (result.bottom) requirements.push('底土需要'+result.bottom.map(soilNames).join('及'));
    return requirements.join('，');
  }
  function finish(ui,result,inventory) {
    if (!result.ok) {
      toastAt(null,plantingMessage(result)||'这项操作未完成');
      return;
    }
    if (inventory) {
      markInv();
      ITEM_DRAG.syncCursor();
    }
    for (const item of result.produced||[]) {
      if (item.toWarehouse||item.toDrops) gainTip(item.k,item.toBag,item.toWarehouse,item.toDrops);
    }
    ui.save?.();
  }
  function placeHeld(ui,held) {
    const {S,pos}=ui;
    if (held.entityUid||held.instanceUid) {
      toastAt(null,messages.PLANT_ITEM);
      return;
    }
    const key=CONTENT.canonicalKey(held.k);
    if (CRAFT_TOOLS.type(key)==='hoe') {
      finish(ui,FARMING.till(S,pos,{farm:ui.farm}),false);
      return;
    }
    if (taxonomy.soilCategoriesOf(key).size) {
      const id=taxonomy.primarySoilCategory(key);
      if (id) finish(ui,FARMING.setLayerCategory(S,pos,'soil',id,{farm:ui.farm,check:false}),false);
      return;
    }
    if (taxonomy.bottomCategoriesOf(key).size) {
      toastAt(null,'这是底土，请右键设置底土');
      return;
    }
    const source={endpoint:ITEM_TRANSFER.endpoint(S,{type:'cursor'}),n:1};
    finish(ui,FARMING.useItem(S,pos,held.k,source),true);
  }
  function run(ui,action) {
    const {S,pos}=ui;
    if (action==='rack') finish(ui,FARMING.place(S,pos,'rack',null),true);
    else if (action==='seed') finish(ui,FARMING.harvest(S,pos,true),true);
    else if (action==='weed') finish(ui,FARMING.trim(S,pos),false);
    else if (action==='analyze') finish(ui,FARMING.analyze(S,pos),false);
    else if (action==='water') {
      const result=FARMING.water(S,pos);
      finish(ui,result,!!result.consumed?.length);
    }
    else finish(ui,FARMING.tend(S,pos,action),true);
  }
  function runBulk(ui,action) {
    const {S}=ui,farmId=ui.farm.id;
    if (action!=='uproot') ui.bulkConfirmOpen=false;
    if (action==='harvest') {
      const result=FARMING.harvestField(S,farmId);
      finish(ui,result,true);
      if (result.ok) toastAt(null,'收获 '+result.harvested+' 块'+(result.skipped?'，跳过 '+result.skipped+' 块':''));
    } else if (action==='analyze') {
      const result=FARMING.analyzeField(S,farmId);
      finish(ui,result,false);
      if (result.ok) toastAt(null,'鉴定 '+result.analyzed+' 株');
    } else if (action==='uproot') {
      if (!ui.bulkConfirmOpen) { ui.bulkConfirmOpen=true; paint(ui); return; }
      ui.bulkConfirmOpen=false;
      const result=FARMING.uprootField(S,farmId);
      finish(ui,result,true);
      if (result.ok) toastAt(null,'拔取 '+result.removed+' 株');
    } else if (action==='rack') {
      const doubleLayer=!!ui.bulkPanel.querySelector('[data-bulk-double]').checked;
      const result=FARMING.fillRacks(S,farmId,{doubleLayer});
      finish(ui,result,true);
      if (result.ok) toastAt(null,'放置 '+result.placed+' 个作物架'+(result.remaining?'，剩余 '+result.remaining+' 个':''));
    } else if (action==='till') {
      const result=FARMING.tillField(S,farmId);
      finish(ui,result,false);
      if (result.ok) toastAt(null,'耕地 '+result.applied+' 块');
    }
    paint(ui);
  }
  function plotTooltip(S,p,crop,progress) {
    const name=crop?.name||(p?.rack===2?'杂交架':p?.rack?'作物架':'空地');
    const lines=[name];
    if (p?.rack&&p.weeds) lines.push('需要除草');
    else if (crop) {
      if (!CROP_GROWTH.bottomFits(crop.bottom,p.bottom)) lines.push('需要'+taxonomy.bottomChoicesForCrop(crop).map(id=>categoryName('bottom',id)).join('及')+'作底土');
      else if (crop.soil==='farmland'&&!p.tilled) lines.push('需要用锄头耕地');
      else if (progress>=1) lines.push('已成熟，空手右键收获');
      else if (!CROP_GROWTH.lightFits(crop,S)) lines.push('等待合适光照');
      else lines.push('生长中 '+Math.floor(progress*100)+'%');
      lines.push(p.seed.scanned?traits.map(([key,label])=>label+' '+p.seed[key]).join('　'):'未鉴定');
    } else if (p?.rack===2) lines.push('等待杂交');
    else if (p?.rack) lines.push(p.soil?'手持种子左键种植':'需要种植土');
    else lines.push('手持作物架左键放置');
    const soilOption=currentOption('soil',p),bottomOption=currentOption('bottom',p);
    lines.push('种植土　'+(p?.soil?(soilOption?optionName('soil',soilOption):nameOf(p.soil)):'未设置'),'底土　'+(p?.bottom?(bottomOption?optionName('bottom',bottomOption):nameOf(p.bottom)):'未设置'));
    return lines.join('\n');
  }
  function paintTile(ui,node,plot,selected,isParent,daylight) {
    setAttr(node.el,'aria-pressed',selected);
    setAttr(node.el,'data-parent',isParent);
    if (!plot&&!node.drawnPlot&&node.drawn) return;
    const seed=plot?.seed,crop=seed&&CROP_GROWTH.crops[seed.species];
    const progress=crop?CROP_GROWTH.progress(plot):0;
    const images=crop?.images;
    const image=images?.[Math.floor(progress*(images.length-1))]||images?.at(-1);
    const percent=Math.floor(progress*100);
    if (node.drawn&&node.seed===seed&&node.rackCount===plot?.rack&&node.soil===plot?.soil&&
        node.bottom===plot?.bottom&&node.tilled===plot?.tilled&&node.weeds===plot?.weeds&&node.scanned===seed?.scanned&&
        node.percent===percent&&node.asset===image&&(!crop||node.daylight===daylight)) return;

    Object.assign(node,{drawn:true,drawnPlot:plot,seed,rackCount:plot?.rack,soil:plot?.soil,
      bottom:plot?.bottom,tilled:plot?.tilled,weeds:plot?.weeds,scanned:seed?.scanned,percent,asset:image,daylight});
    setAttr(node.el,'data-empty',!plot?.rack&&!plot?.soil&&!plot?.bottom);
    setAttr(node.el,'data-tilled',!!plot?.tilled);
    setAttr(node.el,'data-ground',plot?.tilled?'farmland':soilKind(plot?.soil));
    setAttr(node.el,'data-tip',plotTooltip(ui.S,plot,crop,progress));
    setAttr(node.rack,'data-double',plot?.rack===2);
    node.rack.hidden=!plot?.rack||!!image;
    node.image.hidden=!image;
    if (image) setAttr(node.image,'src','modicons/cropsnh/'+image);
    setText(node.name,crop?.name||'');
  }
  function paintSoil(field,p,heldCrop) {
    const S=field.S,layer=field.layer,select=field.select,groupSelect=field.groupSelect;
    const planted=p?.seed&&CROP_GROWTH.crops[p.seed.species],crop=planted||heldCrop;
    const current=currentOption(layer,p);
    const options=layer==='soil'?taxonomy.soilOptionsForCrop(crop):taxonomy.bottomOptionsForCrop(crop);
    const groups=groupsFor(layer,options);
    if(!groups.some(group=>group.id===field.category))field.category='all';
    const group=field.category||'all';
    const visible=optionsInGroup(layer,group,options);
    let selected=current&&visible.includes(current)&&optionAvailable(S,layer,current,p)?current:defaultOption(S,layer,group,visible,p);
    if(selected&&!optionAvailable(S,layer,selected,p))selected=visible.find(id=>optionAvailable(S,layer,id,p))||selected;
    const signature=JSON.stringify([layer,group,current,selected,!!planted,...options,...groups.map(item=>item.id),FARMING.allowUnheldGround(S),FARMING.hasHoe(S)]);
    if(field.signature===signature) {
      if(groupSelect.value!==group)groupSelect.value=group;
      if(select.value!==(selected||''))select.value=selected||'';
      return;
    }
    field.signature=signature;
    field.crop=crop;
    field.planted=planted;
    field.current=selected;
    buildGroupOptions(groupSelect,groups,group);
    const items=visible.map(id=>({id,name:optionName(layer,id),disabled:!optionAvailable(S,layer,id,p)}));
    if(current&&!visible.includes(current))items.push({id:current,name:optionName(layer,current),disabled:true});
    buildOptions(select,items,'未设置');
    if(current&&!optionInfo(layer,current))select.appendChild(new Option(nameOf(current),current));
    select.options[0].disabled=layer==='soil'&&!!planted;
    select.value=selected||'';
  }
  function applyFieldChoice(ui,field,value) {
    const {S,pos}=ui;
    if(!value)finish(ui,FARMING.place(S,pos,field.layer,null),false);
    else if(optionInfo(field.layer,value))finish(ui,FARMING.setLayerCategory(S,pos,field.layer,value,{farm:ui.farm}),false);
    else finish(ui,FARMING.place(S,pos,field.layer,value),false);
    paint(ui);
  }
  function paintBulk(ui) {
    const S=ui.S,farm=ui.farm;
    const soilOptions=taxonomy.soilOptionsForCrop(null);
    const bottomOptions=taxonomy.bottomOptionsForCrop(null);
    if(taxonomy.ownsBottom(S,'stone')||FARMING.allowUnheldGround(S))bottomOptions.push('__stone_auto');
    const soilGroups=groupsFor('soil',soilOptions),bottomGroups=groupsFor('bottom',bottomOptions);
    if(!soilGroups.some(group=>group.id===ui.bulkSoilGroup))ui.bulkSoilGroup='all';
    if(!bottomGroups.some(group=>group.id===ui.bulkBottomGroup))ui.bulkBottomGroup='all';
    const soilVisible=optionsInGroup('soil',ui.bulkSoilGroup,soilOptions);
    const bottomVisible=optionsInGroup('bottom',ui.bulkBottomGroup,bottomOptions);
    const sig=JSON.stringify([farm.id,soilOptions,bottomOptions,soilGroups.map(group=>[group.id,...group.options]),bottomGroups.map(group=>[group.id,...group.options]),ui.bulkSoilGroup,ui.bulkBottomGroup,FARMING.allowUnheldGround(S),FARMING.hasHoe(S)]);
    if(ui.bulkSignature!==sig){
      ui.bulkSignature=sig;
      const soilValue=ui.bulkSoilSelect.value,bottomValue=ui.bulkBottomSelect.value;
      buildGroupOptions(ui.bulkSoilGroupSelect,soilGroups,ui.bulkSoilGroup);
      buildGroupOptions(ui.bulkBottomGroupSelect,bottomGroups,ui.bulkBottomGroup);
      const soilSelected=soilVisible.includes(soilValue)&&optionAvailable(S,'soil',soilValue)?soilValue:defaultOption(S,'soil',ui.bulkSoilGroup,soilVisible);
      const bottomSelected=bottomVisible.includes(bottomValue)&&optionAvailable(S,'bottom',bottomValue)?bottomValue:defaultOption(S,'bottom',ui.bulkBottomGroup,bottomVisible);
      buildOptions(ui.bulkSoilSelect,soilVisible.map(id=>({id,name:optionName('soil',id),disabled:!optionAvailable(S,'soil',id)})),'背包无可用种植土');
      buildOptions(ui.bulkBottomSelect,bottomVisible.map(id=>({id,name:optionName('bottom',id),disabled:!optionAvailable(S,'bottom',id)})),'背包无可用底土');
      ui.bulkSoilSelect.value=soilSelected||'';
      ui.bulkBottomSelect.value=bottomSelected||'';
    }
    setText(ui.bulkScope,'仅作用：'+farm.name);
    const ready=farm.plots.filter(p=>FARMING.canHarvest(p)).length;
    const crops=farm.plots.filter(p=>p&&p.seed).length;
    const unscanned=farm.plots.filter(p=>p&&p.seed&&!p.seed.scanned).length;
    const racks=taxonomy.bagCount(S,FARMING.rack);
    const lens=FARMING.hasAccessory(S,'plantLens');
    const hoe=FARMING.hasHoe(S);
    const dirt=farm.plots.filter(p=>p&&taxonomy.soilCategoriesOf(p.soil).has('dirtGrass')&&!p.tilled).length;
    setText(ui.bulkButtons.harvest,'一键收获'+(ready?'（'+ready+'）':''));
    setText(ui.bulkButtons.analyze,'一键鉴定'+(unscanned?'（'+unscanned+'）':''));
    setText(ui.bulkButtons.uproot,'一键拔取'+(crops?'（'+crops+'）':''));
    setText(ui.bulkButtons.rack,'一键作物架'+(racks?'（'+racks+'）':''));
    setText(ui.bulkButtons.till,'一键耕地'+(dirt?'（'+dirt+'）':''));
    ui.bulkButtons.harvest.disabled=!ready;
    ui.bulkButtons.analyze.disabled=!lens||!unscanned;
    ui.bulkButtons.uproot.disabled=!crops;
    ui.bulkButtons.rack.disabled=!racks;
    ui.bulkButtons.till.disabled=!hoe||!dirt;
    ui.bulkSoilApply.disabled=!ui.bulkSoilSelect.value||!optionAvailable(S,'soil',ui.bulkSoilSelect.value);
    ui.bulkBottomApply.disabled=!ui.bulkBottomSelect.value||!optionAvailable(S,'bottom',ui.bulkBottomSelect.value);
    ui.bulkConfirm.hidden=!ui.bulkConfirmOpen;
    const confirmText=ui.bulkConfirm.querySelector('span');
    if(confirmText)setText(confirmText,'确认拔取当前田地的 '+crops+' 株作物？');
  }
  function paint(ui) {
    const p=FARMING.plotAt(ui.S,ui.pos);
    const parents=p?.rack===2?CROP_GROWTH.parents(ui.farm,ui.pos):[];
    const neighbors=new Set(parents.map(parent=>parent.index));
    const daylight=isDay(ui.S);
    ui.tiles.forEach((node,i)=>paintTile(ui,node,ui.farm.plots[i],i===ui.pos,neighbors.has(i),daylight));

    const bulk=ui.mode==='bulk';
    ui.plotPanel.hidden=bulk;
    ui.bulkPanel.hidden=!bulk;
    ui.tabs.forEach(tab=>setAttr(tab,'aria-pressed',String((tab.dataset.farmTab==='bulk')===bulk)));
    setText(ui.title,'地块 '+(ui.pos+1));
    for (const [key,value] of ui.traits) setText(value,p?.seed?.scanned?String(p.seed[key]):'—');
    const heldKey=ITEM_CURSOR.held(ui.S)?.k;
    if (ui.heldKey!==heldKey) {
      const seed=heldKey&&CROP_SEEDS.fromItem(heldKey);
      const crop=seed&&CROP_GROWTH.crops[seed.species];
      ui.heldCrop=crop&&!crop.bedTier?crop:null;
      ui.heldKey=heldKey;
    }
    ui.soils.forEach(field=>paintSoil(field,p,ui.heldCrop));
    if (bulk) paintBulk(ui);
    const b=ui.buttons;
    b.rack.disabled=!p?.rack||!!p.seed;
    b.seed.disabled=!p?.seed||!!p.weeds;
    b.water.disabled=!p?.rack||p.water>=200;
    b.fertilizer.disabled=!p?.rack||p.fertilizer>=100;
    b.weed.disabled=!p?.rack||!p.weeds;
    b.analyze.disabled=!p?.seed||p.seed.scanned;
    ui.revision=FARMING.revision(ui.S,ui.farm);
    ui.daylight=daylight;
    ui.hoe=FARMING.hasHoe(ui.S);
    ui.allowUnheldGround=FARMING.allowUnheldGround(ui.S);
  }
  function isDay(S) {
    const day=ENVIRONMENT.daySeconds;
    return (S.env?.elapsed||0)%day<day/2;
  }
  function render(S,save) {
    const host=document.getElementById('farm-host');
    if (!host) return;
    const farm=FARMING.ensure(S);
    if (host._nursery?.S===S&&host._nursery.farm===farm) {
      refresh(S);
      return;
    }
    const {columns,rows,detail}=FARM_FIELDS;
    const layoutStyle='--field-columns:'+columns+';--field-rows:'+rows+';--detail-column:'+(detail.column+1)+';--detail-columns:'+detail.columns+';--detail-rows:'+detail.rows;
    host.innerHTML='<section id="gregtorio-nursery" aria-label="农业"><header class="fx-bar fx-blueprints gn-field-bar">'+
      '<div class="fx-board-strip" data-item-controls role="group" aria-label="切换田地"></div>'+
      '<div class="fx-board-actions" data-item-controls><button type="button" class="fx-tool" data-farm-create>＋ 新建田地</button></div></header>'+
      '<div class="gn-layout" style="'+layoutStyle+'"><div class="gn-field" data-item-controls>'+FARM_FIELDS.cells.map(plotHTML).join('')+'</div>'+
      '<section class="gn-detail" aria-label="地块设置">'+tabsHTML+
      '<div class="gn-plot-panel"><h2></h2><div class="gn-layers">'+layers.map(layerHTML).join('')+'</div>'+
      '<div class="gn-controls">'+actions.map(actionHTML).join('')+'</div>'+
      '<dl class="gn-traits">'+traits.map(([key,label])=>'<div><dt>'+label+'</dt><dd data-trait="'+key+'">—</dd></div>').join('')+'</dl></div>'+
      bulkHTML+'</section></div></section>';
    const tiles=Array.from(host.querySelectorAll('[data-plot]'),(el,i)=>{
      el.setAttribute('aria-label','地块 '+(i+1));
      return {el,rack:el.querySelector('.gn-rack-icon'),image:el.querySelector('img'),name:el.querySelector('.gn-plot-name')};
    });
    const soils=Array.from(host.querySelectorAll('[data-layer]'),select=>({select,groupSelect:host.querySelector('[data-layer-group="'+select.dataset.layer+'"]'),layer:select.dataset.layer,S,category:'all'}));
    const buttons=Object.fromEntries(Array.from(host.querySelectorAll('[data-action]'),el=>[el.dataset.action,el]));
    const traitValues=Array.from(host.querySelectorAll('[data-trait]'),el=>[el.dataset.trait,el]);
    const tabs=Array.from(host.querySelectorAll('[data-farm-tab]'));
    const bulkButtons=Object.fromEntries(Array.from(host.querySelectorAll('[data-bulk-action]'),el=>[el.dataset.bulkAction,el]));
    const ui=host._nursery={S,farm,tiles,soils,buttons,traits:traitValues,tabs,pos:0,save,mode:'plot',
      title:host.querySelector('.gn-plot-panel h2'),plotPanel:host.querySelector('.gn-plot-panel'),bulkPanel:host.querySelector('.gn-bulk-panel'),
      bulkSoilSelect:host.querySelector('[data-bulk-layer="soil"]'),bulkBottomSelect:host.querySelector('[data-bulk-layer="bottom"]'),
      bulkSoilGroupSelect:host.querySelector('[data-bulk-group="soil"]'),bulkBottomGroupSelect:host.querySelector('[data-bulk-group="bottom"]'),
      bulkSoilGroup:'all',bulkBottomGroup:'all',
      bulkSoilApply:host.querySelector('[data-bulk-fill="soil"]'),bulkBottomApply:host.querySelector('[data-bulk-fill="bottom"]'),
      bulkScope:host.querySelector('.gn-bulk-scope'),bulkButtons,bulkConfirm:host.querySelector('[data-bulk-confirm]'),bulkConfirmOpen:false,bulkSignature:null};
    FARM_FIELD_BAR.mount(host.querySelector('.gn-field-bar'),S,next=>{
      ui.farm=next;
      ui.pos=0;
      ui.bulkSignature=null;
      ui.bulkConfirmOpen=false;
      ui.soils.forEach(field=>{field.category='all';field.signature=null;});
      ui.bulkSoilGroup='all';ui.bulkBottomGroup='all';
      paint(ui);
    },save);
    host.onclick=e=>{
      const tab=e.target.closest('[data-farm-tab]');
      if (tab) {
        ui.mode=tab.dataset.farmTab;
        if (ui.mode!=='bulk') ui.bulkConfirmOpen=false;
        paint(ui);
        return;
      }
      const button=e.target.closest('button');
      if (!button) return;
      if (button.dataset.plot!==undefined) {
        ui.pos=Number(button.dataset.plot);
        ui.mode='plot';
        ui.bulkConfirmOpen=false;
        const held=ITEM_CURSOR.held(S);
        if (held) placeHeld(ui,held);
        paint(ui);
        return;
      }
      if (button.dataset.bulkFill) {
        ui.bulkConfirmOpen=false;
        const layer=button.dataset.bulkFill;
        const select=layer==='soil'?ui.bulkSoilSelect:ui.bulkBottomSelect;
        const id=select.value;
        if (!id) return;
        const result=layer==='bottom'&&id==='__stone_auto'?FARMING.fillStoneAuto(S,ui.farm.id):FARMING.fillLayer(S,ui.farm.id,layer,id);
        finish(ui,result,false);
        if (result.ok) toastAt(null,'已设置 '+result.applied+' 块'+(result.skipped?'，跳过 '+result.skipped+' 块':''));
        paint(ui);
        return;
      }
      if (button.dataset.bulkAction) { runBulk(ui,button.dataset.bulkAction); return; }
      if (button.hasAttribute('data-bulk-uproot-confirm')) { runBulk(ui,'uproot'); return; }
      if (button.hasAttribute('data-bulk-uproot-cancel')) { ui.bulkConfirmOpen=false; paint(ui); return; }
      if (button.dataset.action) run(ui,button.dataset.action);
      paint(ui);
    };
    host.oncontextmenu=e=>{
      const tile=e.target.closest('[data-plot]');
      if (!tile) return;
      const S=ui.S,pos=Number(tile.dataset.plot);
      ui.pos=pos;
      const held=ITEM_CURSOR.held(S);
      if (held) {
        const cats=taxonomy.bottomCategoriesOf(held.k);
        if (!cats.size) {
          if (taxonomy.soilCategoriesOf(held.k).size) toastAt(null,'这是种植土，请左键设置种植土');
          return;
        }
        const p=ui.farm.plots[pos],crop=p?.seed&&CROP_GROWTH.crops[p.seed.species];
        let target=taxonomy.primaryBottomCategory(held.k);
        if (crop&&crop.bottom&&crop.bottom.length) {
          const required=taxonomy.bottomChoicesForCrop(crop)[0];
          if (required&&(cats.has(required)||(taxonomy.STONE_IDS.has(required)&&[...cats].some(id=>taxonomy.STONE_IDS.has(id))))) target=required;
        }
        if (target) {
          e.preventDefault();
          finish(ui,FARMING.setLayerCategory(S,pos,'bottom',target,{farm:ui.farm,check:false}),false);
          paint(ui);
        }
        return;
      }
      if (!FARMING.canHarvest(FARMING.plotAt(S,pos))) return;
      finish(ui,FARMING.harvest(S,pos,false),true);
      paint(ui);
    };
    for (const field of soils) {
      field.groupSelect.onchange=()=>{
        field.category=field.groupSelect.value;
        paint(ui);
        applyFieldChoice(ui,field,field.select.value);
      };
      field.select.onchange=()=>applyFieldChoice(ui,field,field.select.value);
    }
    ui.bulkSoilGroupSelect.onchange=()=>{
      ui.bulkSoilGroup=ui.bulkSoilGroupSelect.value;
      paintBulk(ui);
    };
    ui.bulkBottomGroupSelect.onchange=()=>{
      ui.bulkBottomGroup=ui.bulkBottomGroupSelect.value;
      paintBulk(ui);
    };
    ui.bulkSoilSelect.onchange=()=>paintBulk(ui);
    ui.bulkBottomSelect.onchange=()=>paintBulk(ui);
    paint(ui);
  }
  function refresh(S,force) {
    const ui=document.getElementById('farm-host')?._nursery;
    if (!ui||ui.S!==S) return;
    if (force===true||ui.mode==='bulk'||ui.revision!==FARMING.revision(S,ui.farm)||ui.daylight!==isDay(S)||ui.heldKey!==ITEM_CURSOR.held(S)?.k||ui.hoe!==FARMING.hasHoe(S)||ui.allowUnheldGround!==FARMING.allowUnheldGround(S)) paint(ui);
  }
  root.FARM_UI={render,refresh};
})(typeof window !== 'undefined' ? window : globalThis);
