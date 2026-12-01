(function(root){
 'use strict';
 var session=null,preferences=new WeakMap(),geometry='';
 var tabs=[['furnace','冶炼炉','TConstruct:Smeltery@0'],['tools','工具工作站','TConstruct:ToolStationBlock@0']];
 function icon(k,n){return iconHtml(k,n||28);}
 function square(label,attrs,body,disabled,tip=label){
  return '<button type="button" class="iw-square" data-item-controls'+(tip?' data-tip="'+esc(tip)+'"':'')+' aria-label="'+esc(label)+'" '+attrs+
   (disabled?' disabled':'')+'>'+body+'</button>';
 }
 function slot(state,ref,label,ghost,extra,showEmptyTip=true){
  var endpoint=ITEM_TRANSFER.endpoint(state,ref),stack=endpoint?.get?.();
  var tip=stack?nameOf(stack.k)+(ref.kind==='faucet'?'\n左键浇铸，右键取出':''):showEmptyTip?label:'';
  return '<button type="button" class="iw-slot '+(extra||'')+(!endpoint?' iw-unavailable':'')+'" data-transfer-ref=\''+
   esc(JSON.stringify(ref))+'\''+(tip?' data-tip="'+esc(tip)+'"':'')+' aria-label="'+esc(tip||label)+'">'+(stack?icon(stack.k)+
   (ITEM_TRANSFER.count(stack)>1?'<span class="iw-count">'+ITEM_TRANSFER.count(stack)+'</span>':''):
   ghost?'<span class="iw-ghost">'+icon(ghost)+'</span>':'<span class="iw-empty-slot">+</span>')+'</button>';
 }
 function windowElement(){return document.querySelector('#popup:not([hidden]) .iw-window');}
 function panel(tab){return session?.tab===tab?windowElement()?.querySelector('.iw-body'):null;}
 function fit(win){
  var zoom=uiZoom(),top=document.getElementById('top').getBoundingClientRect().bottom,
   bottom=document.getElementById('bottom').getBoundingClientRect().top,main=document.querySelector('main').getBoundingClientRect();
  var next=[zoom,top,bottom,main.left,main.right].join('|');if(next===geometry)return;geometry=next;
  win.style.width=Math.max(235,Math.min(458,(main.width-16)/zoom))+'px';
  win.style.height=Math.max(108,Math.min(408,(bottom-top-12)/zoom))+'px';
  win.style.left=((main.left+main.right)/2/zoom)+'px';
  win.style.top=((top+bottom)/2/zoom)+'px';
 }
 function refresh(force){
  var win=session&&windowElement();if(!win)return;
  fit(win);
  var body=win.querySelector('.iw-body');
  if(body.dataset.pane!==session.tab){
   body.replaceChildren();body.scrollTop=0;body.dataset.pane=session.tab;force=true;
   win.querySelectorAll('[data-iw-tab]').forEach(function(button){button.setAttribute('aria-pressed',String(button.dataset.iwTab===session.tab));});
  }
  (session.tab==='furnace'?SMELTERY_UI:TINKER_WORKSTATIONS_UI).render(session,body,force);
 }
 function open(tab,state,save,uid,mode){
  var prefs=preferences.get(state);
  if(!prefs){prefs={tab:'furnace',toolUids:{},toolFocus:'stencil',castPages:new WeakMap(),partPages:new WeakMap()};preferences.set(state,prefs);}
  if(tab)prefs.tab=tab;
  if(tab==='furnace'&&uid){prefs.furnaceUid=uid;prefs.newFurnace=false;}
  if(tab==='tools'&&uid){
   var machine=ENTITIES.get(state,uid),kind=machine&&TINKER_WORKSTATIONS.family(machine.k);
   if(!kind)return;
   prefs.toolUids[kind]=uid;prefs.toolFocus=kind;
   if(mode)prefs.toolAction=mode;
  }
  var popup=document.getElementById('popup');
  if(!windowElement()){
   if(FACTORY.isOpen())FACTORY.close();
   WORLD_PANELS.close();
   closeCount();
   popup.hidden=false;popup.classList.add('noback');
   popup.innerHTML='<div class="box iw-window" data-uses-inventory="true"><header class="iw-header">'+
    icon(SMELTERY.key,28)+'<h3>匠魂工坊</h3><nav aria-label="匠魂工坊">'+tabs.map(function(t){
     return square(t[1],'data-iw-tab="'+t[0]+'" aria-pressed="false"',icon(t[2],25));
    }).join('')+'</nav>'+square('关闭','data-popclose="1"','×',false,'')+'</header><div class="iw-body"></div></div>';
   geometry='';
  }
  session=prefs;session.state=state;session.save=save;
  refresh(true);
 }
 function changed(){
  markInv();markDynamic();session.save();refresh();renderDyn();ITEM_DRAG.refresh();
 }
 document.addEventListener('click',function(e){
  var tab=e.target.closest('.iw-window [data-iw-tab]');if(!tab||!session||!windowElement())return;
  e.preventDefault();e.stopImmediatePropagation();session.tab=tab.dataset.iwTab;refresh();
 },true);
 root.TINKERS_WORKSHOP_UI={open:open,panel:panel,refresh:refresh,changed:changed,square:square,slot:slot,icon:icon,
  close:function(){session=null;geometry='';}};
})(window);
