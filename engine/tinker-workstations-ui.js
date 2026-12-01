(function(root){
 'use strict';
 const kinds=[['stencil','模具台','TConstruct:ToolStationBlock@10'],
  ['patternchest','模具箱','TConstruct:ToolStationBlock@5'],['partbuilder','部件台','TConstruct:ToolStationBlock@1'],['toolstation','装配台','TConstruct:ToolStationBlock@0']];
 const partPageSize=2;
 let context,signature='',selected={};
 const W=TINKER_WORKSTATIONS;
 const pane=()=>TINKERS_WORKSHOP_UI.panel('tools');
 const icon=(key,size)=>TINKERS_WORKSHOP_UI.icon(key,size);
 const square=TINKERS_WORKSHOP_UI.square;
 const ref=(m,kind,index,row)=>({type:'workstation',uid:m.uid,kind,index,row});
 const slot=(r,label,extra)=>TINKERS_WORKSHOP_UI.slot(context.state,r,label,null,extra);
 const placeholder=(extra='')=>'<span class="iw-slot iw-unavailable '+extra+'" aria-hidden="true"></span>';
 const arrow='<span class="tw-arrow" aria-hidden="true">→</span>';
 function reason(code){
  return ({OUTPUT:'背包或鼠标放不下',PART_OUTPUT:'余料放不下',INPUT:'请放入对应材料',RUNNING:'等待当前加工完成',
   RECIPE:'部件组合不匹配',TOOL:'请放入匠魂工具',PART:'请放入对应的新部件',SAME_PART:'新旧部件材质相同',
   ROW:'至少保留一行',LIMIT:'已到达数量上限',NO_MACHINE:'库存中没有这个方块'})[code]||code;
 }
 function report(result){if(result.ok)TINKERS_WORKSHOP_UI.changed();else toastAt(null,reason(result.code));}
 function resultSlot(attr,label,s,tip=label){
  return '<button type="button" class="iw-slot iw-output" data-item-controls '+attr+(tip?' data-tip="'+esc(tip)+'"':'')+' aria-label="'+esc(label)+'"'+
   (!s?' disabled':'')+'>'+(s?icon(s.k)+(s.n>1?'<span class="iw-count">'+s.n+'</span>':''):'<span class="iw-empty-slot">–</span>')+'</button>';
 }
 function flow(a,b,result,extra=''){return '<div class="tw-flow">'+a+b+arrow+result+extra+'</div>';}
 function stencil(m,w){
  const pattern=W.patterns.find(r=>r.out[0].k===w.stencilKey)||W.patterns[0];
  const options=W.patterns.map(r=>{
   const k=r.out[0].k;
   return square(nameOf(k),'data-tw-pattern="'+esc(k)+'" aria-pressed="'+(r===pattern)+'"',icon(k,23));
  }).join('');
  const product=pattern?.out[0],ready=m.ins[0]&&!m.job&&product;
  return '<div class="tw-patterns">'+options+'</div>'+flow(placeholder('tw-spacer'),slot(ref(m,'input',0),'空白模具'),
   resultSlot('data-tw-stencil="'+esc(product?.k||'')+'"',ready?'制作 '+nameOf(product.k):'制作模具',ready,ready?undefined:''));
 }
 function partResult(m,r){
  if(r.outputs[0])return slot(ref(m,'rowOutput',0,r.id),'产物','iw-output');
  const product=!m.job&&W.partRecipe(r)?.out[0];
  return resultSlot('data-tw-part-result="'+esc(r.id)+'"',product?'制作 '+nameOf(product.k):'放入模具和材料',product);
 }
 function partPage(m,w){return Math.min(context.partPages.get(m)??Math.max(0,Math.floor(w.rows.findIndex(r=>r.id===w.activeRow)/partPageSize)),Math.ceil(w.rows.length/partPageSize)-1);}
 function partbuilder(m,w){
  const page=partPage(m,w);
  return '<div class="tw-part-rows">'+Array.from({length:partPageSize},(_,position)=>{
   const r=w.rows[page*partPageSize+position];
   if(!r)return '<div class="tw-empty-row" aria-hidden="true"></div>';
   return '<div class="tw-part-row'+(w.activeRow===r.id?' selected':'')+'" data-tw-row="'+esc(r.id)+'">'+
    flow(slot(ref(m,'pattern',null,r.id),'木模具'),slot(ref(m,'material',null,r.id),'材料'),partResult(m,r),
     slot(ref(m,'rowOutput',1,r.id),'余料','iw-output'))+'</div>';
  }).join('')+'</div>';
 }
 function assembly(m){
  const hit=W.assembly(m);
  return '<div data-tw-tool-action="assembly">'+flow(slot(ref(m,'input',0),'镐头、斧头或铲头'),slot(ref(m,'input',1),'木棍'),
   resultSlot('data-tw-assemble="1"',hit?'组装 '+nameOf(hit.out[0].k):'组装工具',hit?.out[0],hit?undefined:''))+'</div>';
 }
 function replacement(m,w){
  const tool=m.installedItems?.tool,plan=tool&&w.replacementInput&&TINKER_PARTS.plan(tool,w.replacementInput.k);
  const next=plan?.ok&&plan.tool,stats=next&&PLAYER_TOOLS.stats(next.k);
  const tip=next?'换成'+nameOf(next.k)+(stats?'\n挖掘等级：'+PLAYER_TOOLS.harvestLabel(stats.harvestLevel)+'\n采集速度 ×'+stats.gatherSpeedMultiplier:''):
   plan?reason(plan.code):'';
  return '<div data-tw-tool-action="replacement">'+flow(slot({type:'instance',uid:m.uid,slot:'tool'},'匠魂工具'),slot(ref(m,'replacementPart'),'新部件'),
   resultSlot('data-tw-replace="1"','更换部件',!m.job&&next,tip))+'</div>';
 }
 function chest(m){
  return '<div class="tw-chest-grid">'+Array.from({length:PATTERN_CHEST.slots},(_,i)=>
   TINKERS_WORKSHOP_UI.slot(context.state,{type:'machine',uid:m.uid,kind:'in',index:i},'取放模具',null,null,false)).join('')+'</div>';
 }
 function pager(previous,next,attr){
  return square('上一组',attr+'="-1"','‹',!previous,'')+square('下一组',attr+'="1"','›',!next,'');
 }
 function actions(m,w,kind){
  if(kind==='partbuilder'){
   const page=partPage(m,w),pages=Math.ceil(w.rows.length/partPageSize);
   return (pages>1?pager(page>0,page+1<pages,'data-tw-part-page'):'')+
    square('添加一行','data-tw-addrow="1"','+',w.rows.length>=32)+square('删除选中的行','data-tw-removerow="1"','×',w.rows.length<=1);
  }
  return '';
 }
 function section(entry,stations){
  const [kind,label,key]=entry,m=selected[kind],w=m&&W.ensure(m);
  const choose=stations.length>1?'<select data-item-controls data-tw-station aria-label="'+label+'">'+stations.map((s,i)=>
   '<option value="'+esc(s.uid)+'"'+(s===m?' selected':'')+'>'+(i+1)+'</option>').join('')+'</select>':'';
  let content,controls;
  if(!m){
   const options=context.toolChoice?.kind===kind?context.toolChoice.keys:[];
   content='<div class="tw-setup">'+(options.length?options.map(k=>square('部署'+nameOf(k),'data-tw-deploy="'+esc(k)+'"',icon(k))).join(''):
    square('部署'+label,'data-tw-choices="1"','+',false,''))+'</div>';
   controls='';
  }else{
   const views={stencil:stencil,partbuilder:partbuilder,toolstation:(m,w)=>assembly(m)+replacement(m,w),patternchest:chest};
   content=views[kind](m,w);
   controls=choose+actions(m,w,kind);
  }
  return '<section class="tw-station'+(context.toolFocus===kind?' selected':'')+'" data-tw-station-kind="'+kind+'">'+
   '<header><button type="button" class="tw-focus" data-item-controls data-tw-focus="1" aria-pressed="'+(context.toolFocus===kind)+'">'+icon(m?.k||key,23)+
   '<strong>'+label+'</strong></button><div class="iw-controls">'+controls+'</div></header><div class="tw-station-body">'+content+'</div></section>';
 }
 function recovery(){
  const items=[];
  for(const m of Object.values(selected)){
   if(!m)continue;
   m.workstation?.recovery.forEach((s,i)=>{if(s)items.push(slot(ref(m,'recovery',i),'取出材料'));});
   m.outs?.forEach((s,i)=>{if(s)items.push(slot(ref(m,'legacyOutput',i),'取出产物','iw-output'));});
  }
  return items.length?'<div class="iw-recovery" aria-label="取回工作站内物品">'+items.join('')+'</div>':'';
 }
 function render(session,host,force){
  context=session;
  const lists=kinds.map(([key])=>W.station(session.state,key));
  kinds.forEach(([key],index)=>{
   const machines=lists[index];
   selected[key]=machines.find(m=>m.uid===session.toolUids[key])||machines[0]||null;
   if(selected[key])ENGINE.ensure(selected[key]);
  });
  if(!selected[session.toolFocus])session.toolFocus=kinds.find(([key])=>selected[key])?.[0]||'stencil';
  const next=JSON.stringify([lists.map(list=>list.map(m=>m.uid)),session.toolFocus,session.toolChoice,
   Object.values(selected).map(m=>m&&[m.uid,m.workstation,m.ins,m.outs,m.installedItems,!!m.job,session.partPages.get(m)])]);
  if(!force&&next===signature)return;signature=next;
  const y=host.scrollTop;
  UI_KIT.patch(host,'<div class="tw-workspace">'+kinds.map((entry,i)=>section(entry,lists[i])).join('')+'</div>'+recovery());
  host.scrollTop=y;ITEM_DRAG.refresh(host);
 }
 function targets(source,state){
  if(!pane()||context.state!==state)return null;
  if(source.type!=='bag')return [{type:'bag',group:true}];
  const m=selected[context.toolFocus];if(!m)return [];
  const w=W.ensure(m);
  if(context.toolFocus==='patternchest')return Array.from({length:PATTERN_CHEST.slots},(_,i)=>({type:'machine',uid:m.uid,kind:'in',index:i}));
  if(context.toolFocus==='stencil')return [ref(m,'input',0)];
  if(context.toolFocus==='partbuilder')return [ref(m,'pattern',null,w.activeRow),ref(m,'material',null,w.activeRow)];
  const assemblySlots=[ref(m,'input',0),ref(m,'input',1)];
  const replacementSlots=[{type:'instance',uid:m.uid,slot:'tool'},ref(m,'replacementPart')];
  return context.toolAction==='replacement'?replacementSlots.concat(assemblySlots):assemblySlots.concat(replacementSlots);
 }
 function deploy(kind,key){
  const S=context.state,r=ENTITIES.deploy(S,key,{kind:'world',dim:S.ui.dim});
  if(r.ok){context.toolChoice=null;context.toolFocus=kind;}
  report(r);
 }
 function choices(kind){
  const keys=kind==='patternchest'?PATTERN_CHEST.keys:TINKER_TOOLS.definitions.filter(d=>d.recipeMap==='tconstruct:'+kind).map(d=>d.key);
  const owned=COMMANDS.owned(context.state,k=>keys.includes(k));
  if(!owned.length)return toastAt(null,'库存中没有可部署的方块');
  if(owned.length===1)return deploy(kind,owned[0].k);
  context.toolChoice={kind,keys:owned.map(o=>o.k)};TINKERS_WORKSHOP_UI.refresh();
 }
 document.addEventListener('pointerdown',function(e){
  const section=e.target.closest('[data-tw-station-kind]');if(!section||!pane()?.contains(section)||e.button===1)return;
  const kind=section.dataset.twStationKind,m=selected[kind];
  if(!m)return;
  context.toolFocus=kind;
  const action=e.target.closest('[data-tw-tool-action]');
  if(action)context.toolAction=action.dataset.twToolAction;
  const row=e.target.closest('[data-tw-row]');
  if(row)W.ensure(m).activeRow=row.dataset.twRow;
 },true);
 document.addEventListener('change',function(e){
  if(!e.target.matches('[data-tw-station]')||!pane()?.contains(e.target))return;
  const kind=e.target.closest('[data-tw-station-kind]').dataset.twStationKind;
  context.toolUids[kind]=e.target.value;context.toolFocus=kind;TINKERS_WORKSHOP_UI.refresh();
 });
 document.addEventListener('click',function(e){
  const button=e.target.closest('button'),section=button?.closest('[data-tw-station-kind]');
  if(!section||!pane()?.contains(section)||button.disabled)return;
  const d=button.dataset;if(!Object.keys(d).some(key=>key.startsWith('tw')))return;
  e.preventDefault();e.stopImmediatePropagation();
  const kind=section.dataset.twStationKind,m=selected[kind],S=context.state;context.toolFocus=kind;
  if(d.twChoices)return choices(kind);
  if(d.twDeploy)return deploy(kind,d.twDeploy);
  if(!m)return;
  const w=W.ensure(m);
  if(d.twFocus)return TINKERS_WORKSHOP_UI.refresh();
  if(d.twPattern){w.stencilKey=d.twPattern;return TINKERS_WORKSHOP_UI.changed();}
  if(d.twStencil)return report(W.stencil(S,m,d.twStencil));
  if(d.twPartResult)return report(W.takePart(S,m,d.twPartResult,e.shiftKey));
  if(d.twAssemble)return report(W.takeAssembly(S,m,e.shiftKey));
  if(d.twAddrow){
   const r=W.addRow(m);if(r.ok)context.partPages.set(m,Math.floor((w.rows.length-1)/partPageSize));
   return report(r);
  }
  if(d.twRemoverow){ITEM_DRAG.returnHeld();return report(W.removeRow(S,m,w.activeRow));}
  if(d.twPartPage){
   const page=partPage(m,w)+Number(d.twPartPage);
   context.partPages.set(m,page);w.activeRow=w.rows[page*partPageSize].id;return TINKERS_WORKSHOP_UI.refresh();
  }
  if(d.twReplace)return report(TINKER_PARTS.replace(S,m));
 },true);
 root.TINKER_WORKSTATIONS_UI={open:(uid,S,save,mode)=>TINKERS_WORKSHOP_UI.open('tools',S,save,uid,mode),render,targets,
  refresh:()=>TINKERS_WORKSHOP_UI.refresh()};
})(window);
