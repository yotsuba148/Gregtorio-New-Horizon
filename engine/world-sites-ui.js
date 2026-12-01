(function(root){
 'use strict';
 var ctx=null,kinds=[['pump','泵'],['generator','发电机'],['tank','储罐']];
 function number(n){var v=Math.max(0,Number(n)||0),u=['','K','M','B','T','Qa','Qi'],i=0;if(v<1000)return v%1?String(+v.toFixed(2)):String(v);while(v>=1000&&i<u.length-1){v/=1000;i++;}return String(v>=100?Math.round(v):v>=10?+v.toFixed(1):+v.toFixed(2))+u[i];}
 function button(text,attrs){return '<button type="button" class="btn" '+attrs+'>'+text+'</button>';}
 function fraction(value,capacity){return capacity>0?Math.max(0,Math.min(100,value/capacity*100)):0;}
 function amountText(value,capacity,unit){return value.toLocaleString()+' / '+capacity.toLocaleString()+' '+unit;}
 function gauge(classes,attrs='',value=0,capacity=0,unit='mB'){
  const amount=amountText(value,capacity,unit);
  return '<span class="site-gauge '+classes+'" role="meter" aria-label="'+amount+'" aria-valuemin="0" aria-valuemax="'+capacity+
   '" aria-valuenow="'+Math.min(value,capacity)+'" data-tip="'+amount+'" data-tip-plain '+attrs+
   '><i aria-hidden="true" style="width:'+fraction(value,capacity)+'%"></i></span>';
 }
 function listHtml(S){
  const fields=PUMPS.ensure(S).fields.filter(field=>field.type==='oil');
  const capacity=WORLD_DISCOVERY.oilLimit;
  const header='<div class="oil-list-toolbar"><span aria-label="已发现油泉">'+fields.length+' / '+capacity+'</span>'+
   button('寻找油泉','data-discovery-search="find_liquid_oil"'+(fields.length>=capacity?' disabled':''))+'</div>';
  return header+'<div class="oil-list">'+fields.map(field=>{
   const id=esc(field.id);
   return '<article class="oil-row" data-ui-key="oil:'+id+'"><strong>'+esc(field.name)+'</strong>'+
    gauge('oil-reserve','',field.remaining,field.initial)+button('打开','data-oil-field="'+id+'"')+
    button('放弃','data-oil-abandon="'+id+'"')+'</article>';
  }).join('')+(fields.length?'':'<p class="oil-empty">尚无油泉</p>')+'</div>';
 }
 const slots={
  pump:[['in-0','采矿管道'],['in-1','采矿管道'],['out-0','回收管道'],['out-1','回收管道']],
  generator:[['in-0','燃料'],['out-0','空容器']],
  tank:[['in-0','空容器'],['out-0','已装满']]
 };
 function itemSlot(kind,[slot,label]){
  return '<button type="button" class="mslot site-slot" data-site-slot="'+kind+'-'+slot+'" aria-label="'+label+
   '"><span class="site-slot-icon"></span><span class="mn"></span></button>';
 }
 function slotRow(kind,entries){
  return '<div class="site-slot-row">'+entries.map(slot=>itemSlot(kind,slot)).join('')+'</div>';
 }
 function fluidRow(kind){
  const label=kind==='tank'?'储罐流体':'流体燃料';
  return '<div class="site-slot-row"><button type="button" class="site-fluid-slot" data-site-fluid="'+kind+'" aria-label="'+label+'">'+
   FLUID_RENDERER.html(null,1)+'<span class="site-fluid-empty">~</span></button></div>';
 }
 function metrics(kind){
  if(kind==='tank')return '';
  const pipes=kind==='pump'?'<span class="site-pipe-count" data-site-pipes data-tip-plain></span>':'';
  return '<div class="site-metrics"><span class="site-energy">'+UI_KIT.glyph('wire',13)+
   gauge('site-energy-bar','data-site-energy',0,0,'EU')+'</span>'+pipes+'</div>';
 }
 function body(){
  return '<div class="site-toolbar">'+button('‹ 油泉列表','data-discovery="oil" data-site-back')+
   '<span data-site-source></span><span class="site-status" role="status" data-site-status></span></div>'+
   '<div class="site-equipment-grid">'+kinds.map(([kind,label])=>{
    const [first,second,...returns]=slots[kind];
    const remove='<button type="button" class="btn site-remove" data-site-remove="'+kind+'" aria-label="拆除'+label+'" data-tip="拆除" data-tip-plain>×</button>';
    return '<section class="site-equipment" data-site-panel="'+kind+'"><header class="site-device-head">'+
     '<button type="button" class="site-device-slot" data-site-device="'+kind+'" aria-label="'+label+'设备槽">'+
     '<span class="site-slot-icon"></span><span class="site-device-plus">+</span></button><h4>'+label+'</h4>'+remove+'</header>'+
     '<div class="site-device-work">'+slotRow(kind,[first,second])+
     (kind==='pump'?slotRow(kind,returns):fluidRow(kind))+metrics(kind)+'</div></section>';
   }).join('')+'</div>';
 }
 function current(){return ctx&&ctx.host.isConnected&&ctx.host.matches('.site-setup')&&!ctx.host.closest('[hidden]')&&WORLD_SITES.field(ctx.state,ctx.id);}
 function ref(m,kind,index){return{type:'machine',uid:m.uid,kind:kind,index:index||0};}
 function reference(node,value){var json=value&&JSON.stringify(value);if(json){if(node.dataset.transferRef!==json)node.dataset.transferRef=json;}else if(node.hasAttribute('data-transfer-ref'))node.removeAttribute('data-transfer-ref');}
 function icon(node,key){var host=node.querySelector('.site-slot-icon');if(host.dataset.key!==String(key||'')){host.dataset.key=key||'';host.innerHTML=key?iconHtml(key,node.matches('.site-device-slot')?25:24):'';}node.classList.toggle('empty',!key);if(key){if(node.dataset.item!==key)node.dataset.item=key;if(node.matches('.site-device-slot')&&node.dataset.lookupKey!==key)node.dataset.lookupKey=key;}else{if(node.dataset.item)delete node.dataset.item;if(node.dataset.lookupKey)delete node.dataset.lookupKey;}}
 function text(node,value){if(node.textContent!==value)node.textContent=value;}
 function paintItem(node,m,kind,index,label){var r=m&&ref(m,kind,index),e=r&&ITEM_TRANSFER.endpoint(ctx.state,r),s=e&&e.get&&e.get();reference(node,e?r:null);node.disabled=!e;icon(node,s&&s.k);text(node.querySelector('.mn'),s&&s.n>1?number(s.n):'');var tip=label+(s?'：'+nameOf(s.k)+(s.n>1?' ×'+s.n:''):'：空');if(node.dataset.tip!==tip)node.dataset.tip=tip;}
 function tip(node,value){if(node.dataset.tip!==value)node.dataset.tip=value;}
 function attribute(node,name,value){
  value=String(value);
  if(node.getAttribute(name)!==value)node.setAttribute(name,value);
 }
 function setGauge(node,value,capacity,unit){
  const amount=amountText(value,capacity,unit),width=fraction(value,capacity)+'%';
  tip(node,amount);
  attribute(node,'aria-label',amount);
  attribute(node,'aria-valuemax',capacity);
  attribute(node,'aria-valuenow',Math.min(value,capacity));
  if(node.firstElementChild.style.width!==width)node.firstElementChild.style.width=width;
 }
 function tankContents(m,capacity){
  const t=m.tanksIn[0];
  return FLUID_PRESENTATION.storageText(t?.f,t?.mb||0,capacity);
 }
 function paintFluid(kind,m){
  const node=ctx.host.querySelector('[data-site-fluid="'+kind+'"]'),d=m&&STRUCTURES.instance(m);
  const capacity=d?.fluidInputTanks[0]||0,t=m&&m.tanksIn[0],r=m&&capacity?ref(m,'fin',0):null;
  reference(node,r);
  node.disabled=!r;
  FLUID_RENDERER.update(node,t,capacity);
  node.querySelector('.site-fluid-empty').hidden=!!t;
  if(r)tip(node,kind==='tank'?tankContents(m,capacity):(t?FLUID_PRESENTATION.name(t.f)+'\n':node.getAttribute('aria-label')+'\n')+amountText(t?.mb||0,capacity,'mB'));
  else node.removeAttribute('data-tip');
  if(t){if(node.dataset.lookupFluid!==t.f)node.dataset.lookupFluid=t.f;}
  else if(node.dataset.lookupFluid)delete node.dataset.lookupFluid;
 }
 function status(S,f){var p=WORLD_SITES.equipment(S,f,'pump'),g=WORLD_SITES.equipment(S,f,'generator'),t=WORLD_SITES.equipment(S,f,'tank');
  if(!(f.remaining>0))return'已抽干';if(!p)return'放入泵';if(!g)return'放入发电机';if(!t)return'放入储罐或超级缸';var pd=DEFS.of(p.k),gd=DEFS.of(g.k);if(gd.volt>pd.volt)return'发电机电压高于泵';var pipes=p.installedItems&&p.installedItems.pipeColumn,n=pipes?pipes.n:0;if(n<f.depth&&CORE.count(p.ins,PUMPS.rules.miningPipe)<f.depth-n)return'缺少采矿管道';
  var h=TRANSPORT_PORTS.manualFluid(ENGINE.networks,S,t,'fin',0),target=h&&(h.forFluid?h.forFluid(f.f):h),plan=target&&TRANSPORT_PORTS.fluidPlan(target,f.f,1,true);if(!plan||plan.moved<1)return t.lockedFluid&&t.lockedFluid!==f.f?'储罐锁定了其他流体':t.tanksIn.some(function(a){return a&&a.f!==f.f;})?'储罐里有其他流体':'储罐已满';
  if(p.eu<pd.energyPerDraw){if((g.eu||0)<1&&!g.ins.some(Boolean)&&!g.tanksIn.some(Boolean))return'缺少燃料';return'等待供电';}return'正在抽取';
 }
 function refresh(){
  const f=current();
  if(!f)return;
  const {state:S,host}=ctx;
  const equipment=Object.fromEntries(kinds.map(([kind])=>[kind,WORLD_SITES.equipment(S,f,kind)]));
  host.querySelector('[data-site-back]').hidden=f.type!=='oil';
  text(host.querySelector('[data-site-source]'),number(f.remaining)+' / '+number(f.initial)+' mB');
  const statusNode=host.querySelector('[data-site-status]'),currentStatus=status(S,f);
  text(statusNode,currentStatus);
  tip(statusNode,currentStatus);
  for(const [kind,label] of kinds){
   const m=equipment[kind],panel=host.querySelector('[data-site-panel="'+kind+'"]');
   const device=panel.querySelector('[data-site-device]'),remove=panel.querySelector('[data-site-remove]');
   reference(device,{type:'worldSite',siteId:f.id,kind});
   icon(device,m&&m.k);
   device.querySelector('.site-device-plus').hidden=!!m;
   const description=m?nameOf(m.k)+(kind==='tank'?'\n'+tankContents(m,STRUCTURES.instance(m).fluidInputTanks[0]):''):
    kind==='tank'?'储罐和超级缸':kind==='pump'?'基础泵 / 进阶泵':label;
   tip(device,description);
   attribute(device,'aria-label',description);
   remove.disabled=!m;
   if(remove.dataset.siteId!==f.id)remove.dataset.siteId=f.id;
   const meter=panel.querySelector('[data-site-energy]');
   if(meter)setGauge(meter,m?.eu||0,m?DEFS.of(m.k).energyCapacity||0:0,'EU');
   for(const [slot,slotLabel] of slots[kind]){
    const node=panel.querySelector('[data-site-slot="'+kind+'-'+slot+'"]'),[direction,index]=slot.split('-');
    paintItem(node,m,direction,+index,slotLabel);
   }
  }
  const pump=equipment.pump,pipes=host.querySelector('[data-site-pipes]');
  const pipeCount=pump?.installedItems?.pipeColumn?.n||0;
  const buffer=pump?.tanksOut.reduce((sum,fluid)=>sum+(fluid?.mb||0),0)||0;
  text(pipes,pipeCount+' / '+f.depth);
  tip(pipes,'采矿管道 '+pipes.textContent+(buffer?'\n泵内暂存 '+buffer.toLocaleString()+' mB':''));
  paintFluid('generator',equipment.generator);
  paintFluid('tank',equipment.tank);
 }
 function mount(host,S,id,save){if(!host)return;if(!ctx||ctx.host!==host||ctx.id!==id||ctx.state!==S){ctx={host:host,state:S,id:id,save:save};host.innerHTML=body();}refresh();}
 function targets(r,S){var f=current();if(!f||S!==ctx.state)return null;if(r.type!=='bag')return[{type:'bag',group:true}];var from=ITEM_TRANSFER.endpoint(S,r),s=from&&from.get();if(!s)return[];for(var pair of kinds)if(WORLD_SITES.accepts(pair[0],s.k))return[{type:'worldSite',siteId:f.id,kind:pair[0]}];var list=[];['pump','generator','tank'].forEach(function(kind){var m=WORLD_SITES.equipment(S,f,kind),d=m&&DEFS.of(m.k);if(d)for(var i=0;i<d.slots.in;i++)list.push(ref(m,'in',i));});return list;}
 root.WORLD_SITES_UI={listHtml,mount,refresh,targets,status};
})(typeof window!=='undefined'?window:globalThis);
