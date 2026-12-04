(function (root) {
  'use strict';
  const layers=[['soil','种植土'],['bottom','底土']];
  const actions=[
    ['water','浇水','手持水桶或水单元，左键点地块'],['fertilizer','施肥','手持肥料，左键点地块'],
    ['analyze','鉴定'],['seed','拔下取种','拔下后有概率获得种子袋'],['rack','收回作物架']
  ];
  const traits=[['growth','生长'],['gain','产量'],['resistance','抗性']];
  const messages={
    RACK:'作物架只能叠放两层，长有作物时请先拔下作物',
    FARM:'这种作物需要种在工业农场',
    SOIL:'请选择适合当前作物的种植土',
    PLANT_ITEM:'请拿着可种植的种子或树苗',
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
    LENS:'需要植物透镜'
  };
  const plotHTML=({x,y},i)=>'<button class="gn-plot" type="button" data-plot="'+i+'" style="--plot-column:'+(x+1)+';--plot-row:'+(y+1)+'" aria-pressed="false"><span class="gn-bed"><span class="gn-rack-icon" hidden></span><img class="gn-sprite" alt="" hidden></span><b class="gn-plot-name"></b></button>';
  const layerHTML=([id,label])=>'<label class="gn-layer"><span>'+label+'</span><select data-layer="'+id+'" data-item-controls></select></label>';
  const actionHTML=([id,label,tip])=>'<button type="button" class="gn-action" data-action="'+id+'"'+(tip?' data-tip="'+tip+'"':'')+'>'+label+'</button>';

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
  function plantingMessage(result) {
    if (result.code!=='SOIL'||(!result.soil&&!result.bottom)) return messages[result.code];
    const requirements=[];
    if (result.soil) requirements.push('种植土需要'+soilNames(result.soil));
    if (result.bottom) requirements.push('底土需要'+result.bottom.map(soilNames).join('及'));
    return requirements.join('，');
  }
  function finish(ui,result,inventory) {
    if (!result.ok) {
      toastAt(null,result.text||plantingMessage(result)||'这项操作未完成');
      return;
    }
    if (inventory) {
      markInv();
      ITEM_DRAG.syncCursor();
    }
    for (const item of result.produced||[]) {
      if (item.toWarehouse||item.toDrops) gainTip(item.k,item.toBag,item.toWarehouse,item.toDrops);
    }
    if (result.text) toastAt(null,result.text);
    if (result.applied!==0) ui.save?.();
  }
  function placeHeld(ui,held) {
    const {S,pos}=ui;
    if (held.entityUid||held.instanceUid) {
      toastAt(null,messages.PLANT_ITEM);
      return;
    }
    const source={endpoint:ITEM_TRANSFER.endpoint(S,{type:'cursor'}),n:1};
    finish(ui,FARMING.useItem(S,pos,held.k,source),true);
  }
  function run(ui,action) {
    const {S,pos}=ui;
    if (action==='rack') finish(ui,FARMING.place(S,pos,'rack',null),true);
    else if (action==='seed') finish(ui,FARMING.harvest(S,pos,true),true);
    else if (action==='analyze') finish(ui,FARMING.analyze(S,pos),false);
    else if (action==='waterAll'||action==='fertilizeAll') {
      const result=FARMING.carePlots(S,action==='waterAll'?'water':'fertilizer');
      finish(ui,result,result.inventoryChanged);
    } else if (action==='water') {
      const result=FARMING.water(S,pos);
      finish(ui,result,!!result.consumed?.length);
    }
    else finish(ui,FARMING.tend(S,pos,action),true);
  }
  function plotTooltip(S,p,crop,progress) {
    const name=crop?.name||(p?.rack===2?'杂交架':p?.rack?'作物架':'空地');
    const lines=[name];
    if (crop) {
      if (!CROP_GROWTH.bottomFits(crop.bottom,p.bottom)) lines.push('需要'+crop.bottom.map(soilNames).join('及')+'作底土');
      else if (progress>=1) lines.push('已成熟，空手右键收获');
      else if (!CROP_GROWTH.lightFits(crop,S)) lines.push('等待合适光照');
      else lines.push('生长中 '+Math.floor(progress*100)+'%');
      lines.push(p.seed.scanned?traits.map(([key,label])=>label+' '+p.seed[key]).join('　'):'未鉴定');
    } else if (p?.rack===2) lines.push('等待杂交');
    else if (p?.rack) lines.push(p.soil?'手持种子左键种植':'需要种植土');
    else lines.push('手持作物架左键放置');
    lines.push('种植土　'+(p?.soil?nameOf(p.soil):'未设置'),'底土　'+(p?.bottom?nameOf(p.bottom):'未设置'));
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
        node.bottom===plot?.bottom&&node.scanned===seed?.scanned&&
        node.percent===percent&&node.asset===image&&(!crop||node.daylight===daylight)) return;

    Object.assign(node,{drawn:true,drawnPlot:plot,seed,rackCount:plot?.rack,soil:plot?.soil,
      bottom:plot?.bottom,scanned:seed?.scanned,percent,asset:image,daylight});
    setAttr(node.el,'data-empty',!plot?.rack&&!plot?.soil);
    setAttr(node.el,'data-ground',soilKind(plot?.soil));
    setAttr(node.el,'data-tip',plotTooltip(ui.S,plot,crop,progress));
    setAttr(node.rack,'data-double',plot?.rack===2);
    node.rack.hidden=!plot?.rack||!!image;
    node.image.hidden=!image;
    if (image) setAttr(node.image,'src','modicons/cropsnh/'+image);
    setText(node.name,crop?.name||'');
  }
  function paintSoil(field,p,heldCrop) {
    const {layer,select}=field,current=p?.[layer]||'';
    const planted=p?.seed&&CROP_GROWTH.crops[p.seed.species],crop=planted||heldCrop;
    if (field.crop===crop&&field.planted===planted&&field.current===current&&select.value===current) return;
    const refreshOptions=field.crop!==crop;
    field.crop=crop;
    field.planted=planted;
    field.current=current;
    const soil=layer==='soil';
    const choices=soil
      ?(crop?CROP_GROWTH.soils[crop.soil]:FARMING.soilKeys)
      :(crop?.bottom?.length?crop.bottom[0].filter(key=>CROP_GROWTH.bottomFits(crop.bottom,key)):FARMING.bottomKeys);
    const validCurrent=!current||Array.from(choices).includes(current);
    const extraOption=validCurrent?'':current;
    if (refreshOptions||field.extraOption!==extraOption) {
      const options=Array.from(choices,key=>new Option(nameOf(key),key)).sort((a,b)=>a.text.localeCompare(b.text,'zh-CN'));
      if (!validCurrent) options.unshift(new Option(nameOf(current),current));
      select.replaceChildren(new Option('未设置',''),...options);
      field.extraOption=extraOption;
    }
    select.options[0].disabled=soil&&!!planted;
    if (select.value!==current) select.value=current;
  }
  function paint(ui) {
    const p=FARMING.plotAt(ui.S,ui.pos);
    const parents=p?.rack===2?CROP_GROWTH.parents(ui.farm,ui.pos):[];
    const neighbors=new Set(parents.map(parent=>parent.index));
    const daylight=isDay(ui.S);
    ui.tiles.forEach((node,i)=>paintTile(ui,node,ui.farm.plots[i],i===ui.pos,neighbors.has(i),daylight));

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
    const b=ui.buttons;
    b.rack.disabled=!p?.rack||!!p.seed;
    b.seed.disabled=!p?.seed;
    b.water.disabled=!p?.rack||p.water>=200;
    b.fertilizer.disabled=!p?.rack||p.fertilizer>=100;
    b.analyze.disabled=!p?.seed||p.seed.scanned;
    ui.revision=FARMING.revision(ui.S,ui.farm);
    ui.daylight=daylight;
  }
  function isDay(S) {
    const day=ENVIRONMENT.daySeconds;
    return (S.env?.elapsed||0)%day<day/2;
  }
  function updateBrush(ui) {
    ui.brush.setAttribute('aria-pressed',String(ui.brushActive));
    const info=ui.brushInfo;
    info.replaceChildren();
    if (!ui.brushActive) return;
    if (!ui.template) {info.textContent='选择要复制的地块';return;}
    const {pos,soil,bottom,rack}=ui.template;
    const title=document.createElement('span');
    title.textContent='已复制地块 '+(pos+1);
    info.append(title);
    for (const [key,label,count] of [[soil,'种植土'],[bottom,'底土'],[rack&&FARMING.rack,'作物架',rack]]) {
      const icon=document.createElement('span');
      icon.className='gn-sample-slot';
      const name=key?nameOf(key):'空';
      icon.dataset.tip=label+' '+name+(count?' ×'+count:'');
      icon.setAttribute('aria-label',icon.dataset.tip);
      if (key) icon.innerHTML=iconHtml(key,18)+(count>1?'<b>'+count+'</b>':'');
      info.append(icon);
    }
  }
  function clearStroke(ui) {
    for (const pos of ui.stroke?.positions||[]) ui.tiles[pos].el.classList.remove('gn-swept');
    ui.stroke=null;
  }
  function clearBrush(ui) {
    clearStroke(ui);
    if (!ui.brushActive) return;
    ui.brushActive=false;
    ui.template=null;
    updateBrush(ui);
  }
  function useBrush(ui,pos) {
    if (!ui.template) {
      ui.template={pos,...FARMING.formatAt(ui.S,pos)};
      updateBrush(ui);
      paint(ui);
      return;
    }
    const result=FARMING.formatPlots(ui.S,ui.farm.id,[pos],ui.template);
    finish(ui,result,result.inventoryChanged);
    paint(ui);
  }
  function entryTime(from,to,box) {
    let enter=0,leave=1;
    for (const [axis,low,high] of [['x',box.left+1,box.right-1],['y',box.top+1,box.bottom-1]]) {
      const delta=to[axis]-from[axis];
      if (!delta) {
        if (from[axis]<low||from[axis]>high) return null;
      } else {
        const a=(low-from[axis])/delta,b=(high-from[axis])/delta;
        enter=Math.max(enter,Math.min(a,b));
        leave=Math.min(leave,Math.max(a,b));
        if (enter>leave) return null;
      }
    }
    return enter;
  }
  function recordStroke(ui,point) {
    const step=ui.stroke;
    const hits=[];
    step.boxes.forEach((box,pos)=>{
      if (step.positions.has(pos)) return;
      const time=entryTime(step.point,point,box);
      if (time!==null) hits.push({pos,time});
    });
    hits.sort((a,b)=>a.time-b.time).forEach(({pos})=>{
      step.positions.add(pos);
      const plot=ui.farm.plots[pos];
      if (step.mode==='rack'?FARMING.canAddRack(plot):step.mode==='plant'||!plot?.seed) {
        ui.tiles[pos].el.classList.add('gn-swept');
      }
    });
    step.point=point;
  }
  function mountGestures(host) {
    if (host._farmGesturesMounted) return;
    host._farmGesturesMounted=true;
    const point=e=>({x:e.clientX,y:e.clientY});
    document.addEventListener('pointerdown',e=>{
      const ui=host._nursery;
      if (!ui?.brushActive||!host.getClientRects().length) return;
      if (!e.target.closest('.gn-plot,[data-format-brush]')&&e.target!==ui.layout&&e.target!==ui.field) clearBrush(ui);
    },true);
    host.addEventListener('pointerdown',e=>{
      const ui=host._nursery,tile=e.target.closest('.gn-plot');
      if (!tile||e.button!==0||ui.stroke) return;
      const held=ITEM_CURSOR.held(ui.S);
      const key=held&&!held.entityUid&&!held.instanceUid?held.k:null;
      const mode=ui.brushActive?(ui.template?'brush':null)
        :CONTENT.canonicalKey(key)===FARMING.rack?'rack':key&&CROP_SEEDS.fromItem(key)?'plant':null;
      if (!mode) return;
      const boxes=ui.tiles.map(node=>node.el.getBoundingClientRect());
      if (entryTime(point(e),point(e),boxes[Number(tile.dataset.plot)])===null) return;
      ui.stroke={id:e.pointerId,mode,template:ui.template,key,
        fieldId:ui.farm.id,boxes,point:point(e),positions:new Set()};
      recordStroke(ui,point(e));
      host.setPointerCapture(e.pointerId);
    });
    host.addEventListener('pointermove',e=>{
      const ui=host._nursery;
      if (ui.stroke?.id===e.pointerId) recordStroke(ui,point(e));
    });
    host.addEventListener('pointerup',e=>{
      const ui=host._nursery,stroke=ui.stroke;
      if (!stroke||stroke.id!==e.pointerId) return;
      recordStroke(ui,point(e));
      clearStroke(ui);
      const {positions,fieldId,template,key,mode}=stroke;
      if (!positions.size) return;
      ui.pos=positions.values().next().value;
      const cursor=[{endpoint:ITEM_TRANSFER.endpoint(ui.S,{type:'cursor'}),n:1}].values();
      const result=mode==='brush'?FARMING.formatPlots(ui.S,fieldId,positions,template)
        :mode==='rack'?FARMING.rackPlots(ui.S,fieldId,positions,cursor)
        :FARMING.plantPlots(ui.S,fieldId,positions,key,cursor);
      finish(ui,result,result.inventoryChanged);
      paint(ui);
    });
    for (const event of ['pointercancel','lostpointercapture']) host.addEventListener(event,e=>{
      const ui=host._nursery;
      if (ui.stroke?.id===e.pointerId) clearStroke(ui);
    });
    const page=document.getElementById('page-agri');
    new MutationObserver(()=>{if (page.hidden&&host._nursery) clearBrush(host._nursery);})
      .observe(page,{attributes:true,attributeFilter:['hidden']});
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
      '<div class="gn-side"><section class="gn-detail" aria-label="地块设置"><h2></h2><div class="gn-layers">'+layers.map(layerHTML).join('')+'</div>'+
      '<div class="gn-controls">'+actions.map(actionHTML).join('')+'</div>'+
      '<dl class="gn-traits">'+traits.map(([key,label])=>'<div><dt>'+label+'</dt><dd data-trait="'+key+'">—</dd></div>').join('')+'</dl></section>'+
      '<div class="gn-field-tools" data-item-controls><button class="gn-action" type="button" data-format-brush aria-pressed="false">格式刷</button>'+
      actionHTML(['waterAll','全部浇水'])+actionHTML(['fertilizeAll','全部施肥'])+
      '<div class="gn-brush-info" role="status"></div></div></div></div></section>';
    const tiles=Array.from(host.querySelectorAll('[data-plot]'),(el,i)=>{
      el.setAttribute('aria-label','地块 '+(i+1));
      return {el,rack:el.querySelector('.gn-rack-icon'),image:el.querySelector('img'),name:el.querySelector('.gn-plot-name')};
    });
    const soils=Array.from(host.querySelectorAll('[data-layer]'),select=>({select,layer:select.dataset.layer}));
    const buttons=Object.fromEntries(Array.from(host.querySelectorAll('[data-action]'),el=>[el.dataset.action,el]));
    const traitValues=Array.from(host.querySelectorAll('[data-trait]'),el=>[el.dataset.trait,el]);
    const ui=host._nursery={S,farm,tiles,soils,buttons,traits:traitValues,pos:0,save,title:host.querySelector('h2'),
      layout:host.querySelector('.gn-layout'),field:host.querySelector('.gn-field'),brush:host.querySelector('[data-format-brush]'),
      brushInfo:host.querySelector('.gn-brush-info'),brushActive:false,template:null,stroke:null};
    mountGestures(host);
    FARM_FIELD_BAR.mount(host.querySelector('.gn-field-bar'),S,next=>{
      clearBrush(ui);
      ui.farm=next;
      ui.pos=0;
      paint(ui);
    },save);
    host.onclick=e=>{
      const button=e.target.closest('button');
      if (!button) return;
      if (button.hasAttribute('data-format-brush')) {
        if (ui.brushActive) clearBrush(ui);
        else {ui.brushActive=true;updateBrush(ui);}
      } else if (button.dataset.plot!==undefined) {
        if (e.detail!==0&&entryTime({x:e.clientX,y:e.clientY},{x:e.clientX,y:e.clientY},button.getBoundingClientRect())===null) return;
        ui.pos=Number(button.dataset.plot);
        if (ui.brushActive) {useBrush(ui,ui.pos);return;}
        const held=ITEM_CURSOR.held(S);
        if (held) placeHeld(ui,held);
      } else if (button.dataset.action) run(ui,button.dataset.action);
      paint(ui);
    };
    host.oncontextmenu=e=>{
      if (ui.brushActive||ui.stroke) return;
      const tile=e.target.closest('[data-plot]');
      if (!tile||ITEM_CURSOR.held(S)) return;
      const pos=Number(tile.dataset.plot);
      if (!FARMING.canHarvest(FARMING.plotAt(S,pos))) return;
      finish(ui,FARMING.harvest(S,pos,false),true);
      paint(ui);
    };
    for (const {layer,select} of soils) select.onchange=()=>{
      finish(ui,FARMING.place(S,ui.pos,layer,select.value||null),false);
      paint(ui);
    };
    paint(ui);
  }
  function refresh(S) {
    const ui=document.getElementById('farm-host')?._nursery;
    if (ui?.S===S&&(ui.revision!==FARMING.revision(S,ui.farm)||ui.daylight!==isDay(S)||ui.heldKey!==ITEM_CURSOR.held(S)?.k)) paint(ui);
  }
  root.FARM_UI={render,refresh};
})(typeof window !== 'undefined' ? window : globalThis);
