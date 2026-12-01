(function(root){
 'use strict';
 const number=new Intl.NumberFormat('zh-CN');
 let cached;
 let session=null;

 function item(ore){
  const name=esc(nameOf(ore.key));
  return '<span class="vein-ore-icon" aria-label="'+name+'" data-tip="'+name+'">'+iconOrText(ore.key,22)+'</span>';
 }
 function oreIcons(v){
  const ores=MINING.oreKinds(v),visible=ores.length>4?3:4;
  return '<div class="vein-ore-icons">'+ores.slice(0,visible).map(item).join('')+
   (ores.length>4?'<span class="vein-ore-icon" data-tip="'+esc(ores.slice(visible).map(o=>nameOf(o.key)).join('、'))+'">+'+(ores.length-visible)+'</span>':'')+'</div>';
 }
 function row(v,id){
  const uid=esc(id),name=esc(v.name);
  return '<article class="vein-row" data-ui-key="vein:'+uid+'">'+
   '<span class="vein-name" data-tip="'+name+'">'+name+'</span>'+oreIcons(v)+
   '<span class="vein-amount">'+number.format(v.left)+'</span><div class="vein-row-actions">'+
   '<button type="button" class="btn vein-mine" data-vein-mine="'+uid+'">采掘</button>'+
   '<button type="button" class="btn vein-abandon" data-vein-abandon="'+uid+'" data-tip="遗忘这个矿脉">放弃</button>'+
   '</div></article>';
 }
 function column(rows){
  if(!rows.length)return '';
  return '<div class="vein-column"><div class="vein-row vein-columns" aria-hidden="true"><span>矿脉</span><span>矿石</span><span class="vein-amount">剩余</span><span></span></div>'+
   '<div class="vein-list">'+rows.map(([v,id])=>row(v,id)).join('')+'</div></div>';
 }
 function survey(S,dim){
  const list=WORLD_DISCOVERY.veins(S,dim),room=WORLD_DISCOVERY.discoveryRoom(S,dim),limit=WORLD_DISCOVERY.limit;
  const rows=list.map(v=>[v,WORLD_DISCOVERY.veinId(S,v)]),split=Math.ceil(limit/2);
  const signature=JSON.stringify([dim,room,rows.map(([v,id])=>[id,v.name,v.left,v.ores.map(o=>o.key)])]);
  if(cached?.signature===signature)return cached.html;
  const queued=!room&&list.length<limit;
  const html='<div class="vein-panel vein-survey" data-ui-key="vein-survey"><div class="vein-toolbar">'+
   '<span class="vein-count" aria-label="已发现 '+list.length+' 条，上限 '+limit+' 条">'+list.length+' / '+limit+'</span>'+
   '<div class="vein-find">'+
   '<label>探测次数 <input type="number" min="'+(room?1:0)+'" max="'+room+'" value="'+Math.min(4,room)+'" data-survey-count'+(room?'':' disabled')+'></label>'+
   '<span'+(queued?' data-tip="已有正在进行的探矿任务"':'')+'><button type="button" class="btn vein-primary" data-item-controls data-world-survey-start="'+esc(dim)+'"'+(room?'':' disabled')+'>寻找矿脉</button></span><button type="button" class="btn" data-vein-abandon-all'+(rows.length?'':' disabled')+'>全部放弃</button></div></div>'+
   (rows.length?'<div class="vein-lists">'+column(rows.slice(0,split))+column(rows.slice(split))+'</div>':'<p class="vein-empty">尚未发现矿脉</p>')+'</div>';
  cached={signature,html};
  return html;
 }
 function syncCount(host){
  const input=host.querySelector('[data-survey-count]');
  if(!input||input._surveyLimit===input.max)return;
  input._surveyLimit=input.max;
  const max=Number(input.max),n=Number(input.value);
  input.value=max?Math.min(max,n>0?n:Math.min(4,max)):0;
 }
 function detail(S,v,picker){
  const stock=MINING.ensureVein(v),available=MINING.mineable(S,v);
  const rows=MINING.oreKinds(v).map(ore=>{
   const off=MINING.excluded(v,ore.key),level=MINING.level(ore.key),name=esc(nameOf(ore.key));
   const requirements='挖掘等级：'+esc(PLAYER_TOOLS.harvestLabel(level));
   const blocked=level!=null&&!MINING.findPick(S,level);
   return '<article class="vein-detail-row'+(off?' excluded':'')+'" data-ui-key="ore:'+esc(ore.key)+'">'+
    '<div class="vein-detail-ore" data-tip="'+requirements+'">'+iconHtml(ore.key,28)+'<span class="vein-name">'+name+'</span></div>'+
    '<span class="vein-tool-limit">'+(blocked?requirements:'')+'</span>'+
    '<span class="vein-amount">'+number.format(stock[ore.key]||0)+'</span>'+
    '<button type="button" class="btn vein-filter" data-vein-filter="'+esc(v.id)+'" data-ore-key="'+esc(ore.key)+'" aria-pressed="'+off+'">'+(off?'恢复采集':'排除此矿')+'</button></article>';
  }).join('');
  return '<div class="vein-panel vein-detail" data-ui-key="vein-detail"><div class="vein-toolbar">'+
   '<button type="button" class="btn vein-back" data-vein-list>‹ 矿脉列表</button>'+
   '<span class="vein-detail-count" data-tip="当前镐可采的数量 / 矿脉总剩余量">可采 '+number.format(available)+' / '+number.format(v.left)+'</span></div>'+
   '<div class="vein-ores">'+rows+'</div>'+picker+'</div>';
 }
 function dismiss(){
  if(session)list();
  session=null;
 }
 function fit(box){
  const zoom=uiZoom(),top=$('#top').getBoundingClientRect().bottom+8;
  const bottom=Math.max(top+160,Math.min(innerHeight-8,$('#bottom').getBoundingClientRect().top-8));
  box.style.setProperty('--world-area-top',top/zoom+'px');
  box.style.setProperty('--world-area-bottom',(innerHeight-bottom)/zoom+'px');
  session.win.style.maxWidth=(innerWidth-32)/zoom+'px';
  session.win.style.maxHeight=Math.floor((bottom-top)/zoom)+'px';
 }
 function current(){
  return session&&session.currentDimension()===session.dim&&DIMENSIONS.open(session.state,session.dim);
 }
 function findVein(id){
  return WORLD_DISCOVERY.veins(session.state,session.dim).find(v=>v.id===id);
 }
 function list(){
  const pick=session.state.ui.pick;
  if(session.uid&&pick?.popup&&pick.id===session.uid)session.state.ui.pick=null;
  session.uid=null;
 }
 function refresh(state){
  if(session?.state!==state)return;
  const box=$('#popup'),{win,dim}=session;
  if(box.hidden||!win.isConnected){dismiss();return;}
  if(!current()){closePopup();return;}
  const vein=session.uid&&state.ui.pick?.id===session.uid&&findVein(session.uid);
  if(!vein)list();
  const title=vein?vein.name:DIMENSIONS.name(dim)+'矿脉';
  const heading=win.querySelector('h3'),body=win.querySelector('.discovery-body');
  if(heading.textContent!==title)heading.textContent=title;
  const html=vein?detail(state,vein,pickerHtml(state.ui.pick,{compact:true,start:'data-vein-start="1"'})):
   survey(state,dim);
  if(session.html!==html){
   const scroll=body.scrollTop;
   UI_KIT.patch(body,html);
   body.scrollTop=scroll;
   session.html=html;
  }
  syncCount(win);
  if(vein)body.querySelectorAll('[data-num],[data-range]').forEach(input=>{
   if(input!==document.activeElement||input.type==='range')input.value=String(state.ui.pick.n);
  });
 }
 function click(e){
  const button=e.target.closest('[data-world-survey-start],[data-vein-list],[data-vein-mine],[data-vein-start],[data-vein-filter],[data-vein-abandon],[data-vein-abandon-all]');
  if(!button||!current())return;
  const {state,dim}=session,d=button.dataset;
  if(d.worldSurveyStart){
   const count=Number(session.win.querySelector('[data-survey-count]').value);
   if(ITEM_DRAG.returnHeld()&&WORLD_DISCOVERY.startSurvey(state,dim,count)){
    closePopup();markDynamic();save();renderDyn();return;
   }
  }else if(d.veinList!==undefined){
   list();
  }else if(d.veinMine){
   const vein=findVein(d.veinMine);
   if(!vein||!ITEM_DRAG.returnHeld())return;
   session.uid=vein.id;
   openPicker('mine',vein.id,'采掘'+vein.name);
   state.ui.pick.popup=true;
  }else if(d.veinStart){
   if(!findVein(session.uid)||!state.ui.pick?.popup)return;
   pickerGo();
   if(!state.ui.pick)list();
   renderDyn();
  }else if(d.veinFilter){
   const vein=findVein(d.veinFilter);
   if(!vein||vein.id!==session.uid||state.ui.pick?.id!==vein.id)return;
   const pick=state.ui.pick,all=pick.n===MINING.mineable(state,vein);
   if(MINING.setExcluded(state,vein,d.oreKey,!MINING.excluded(vein,d.oreKey))){
    if(all)pick.n=MINING.mineable(state,vein);
    markDynamic();save();
   }
  }else if(d.veinAbandonAll!==undefined){
   if(!WORLD_DISCOVERY.veins(state,dim).length)return;
   const opened=session;
   confirmBox('放弃当前维度的全部矿脉？','<p>该维度已加入队列的采掘也会取消。</p>','确认放弃',()=>{
    if(session!==opened||!current()||!WORLD_DISCOVERY.abandonVeins(state,dim))return;
    list();markDynamic();save();refresh(state);
   },'取消');
   return;
  }else if(d.veinAbandon&&findVein(d.veinAbandon)){
   WORLD_DISCOVERY.abandonVein(state,d.veinAbandon);
   list();markDynamic();save();
  }
  refresh(state);
 }
 function open(state,dim,currentDimension){
  if(dim!==currentDimension()||!DIMENSIONS.hasVeins(dim)||!DIMENSIONS.open(state,dim)||!ITEM_DRAG.returnHeld())return false;
  closePopup();
  const box=$('#popup');
  box.classList.add('noback');
  box.innerHTML='<section class="box world-discovery vein-window" role="dialog" aria-labelledby="vein-window-title"><header class="wp-heading"><div><h3 id="vein-window-title"></h3></div><button type="button" class="btn" data-popclose="1">关闭</button></header><div class="discovery-body"></div></section>';
  const win=box.firstElementChild;
  session={state,dim,currentDimension,win,uid:null,html:null};
  win.addEventListener('click',click);
  box.hidden=false;
  fit(box);
  refresh(state);
  return true;
 }
 if(root.addEventListener)root.addEventListener('resize',()=>{
  if(session&&!$('#popup').hidden&&session.win.isConnected)fit($('#popup'));
 });
 root.VEIN_SURVEY_UI={open,refresh,dismiss};
})(typeof window!=='undefined'?window:globalThis);
