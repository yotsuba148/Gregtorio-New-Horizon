(function(root){
 'use strict';
 if(typeof document==='undefined')return;
 const host=document.getElementById('topslot');
 if(!host)return;
 const toggle=host.querySelector('[data-queue-toggle]');
 const current=toggle.querySelector('.queue-current');
 const meter=toggle.querySelector('.queue-meter i');
 const time=toggle.querySelector('.queue-time');
 const panel=host.querySelector('#action-queue-popover');
 const top=host.closest('#top');
 const count=panel.querySelector('.queue-count');
 const total=panel.querySelector('.queue-total');
 const rows=panel.querySelector('.queue-list');
 const symbols={up:'m4 9 4-4 4 4',down:'m4 7 4 4 4-4',cancel:'m5 5 6 6m0-6-6 6'};
 let previousHead,previousSize=0,previousBlock,nextEstimate=0,lastRows='',lastProgress='';

 function setText(node,value){
  if(node.textContent!==value)node.textContent=value;
 }
 function formatTime(seconds){
  if(seconds==null)return '—';
  if(seconds===Infinity)return '持续';
  const n=Math.ceil(seconds);
  const mm=String(Math.floor(n/60)%60).padStart(2,'0');
  const ss=String(n%60).padStart(2,'0');
  return n>=3600?Math.floor(n/3600)+':'+mm+':'+ss:mm+':'+ss;
 }
 function setOpen(open){
  panel.hidden=!open;
  toggle.setAttribute('aria-expanded',String(open));
  top.toggleAttribute('data-action-queue-open',open);
 }
 function dismiss(){setOpen(false);}
 function iconButton(symbol,label,attrs,disabled){
  return '<button class="queue-action btn" type="button" aria-label="'+label+'"'+attrs+(disabled?' disabled':'')+'>'+
   '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="'+symbols[symbol]+'"/></svg></button>';
 }
 function row(a,i,size){
  const id=esc(a.queueId);
  const name=esc(actName(a));
  const reason=i===0&&a.blocked?esc(actBlockedReason(a)):'';
  const progress=esc((a.done||0).toLocaleString())+(a.repeat?' / ∞':' / '+(a.target||a.cycles||1).toLocaleString());
  const move=' data-queue-move="'+id+'" data-queue-delta=';
  return '<li class="queue-row'+(i===0?' queue-current-row':'')+'" data-ui-key="'+id+'"'+(i===0?' aria-current="step"':'')+'>'+
   '<span class="queue-label"><span>'+name+'</span>'+(reason?'<small title="'+reason+'">'+reason+'</small>':'')+'</span>'+
   '<span class="queue-amount">'+progress+'</span><div class="queue-controls">'+
   iconButton('up','前移',move+'"-1"',i===0)+
   iconButton('down','后移',move+'"+1"',i===size-1)+
   iconButton('cancel','取消任务',' data-queue-cancel="'+id+'"')+'</div></li>';
 }
 function animate(state,action,percent,now){
  const size=state.actionQueue.length;
  const changed=action!==previousHead||size!==previousSize||action.blocked!==previousBlock;
  if(changed||now>=nextEstimate){
   nextEstimate=now+1000;
   previousHead=action;
   previousSize=size;
   previousBlock=action.blocked;
   const text=action.blocked?'暂停':formatTime(WORLD_SIMULATION.actionSeconds(state,action));
   setText(time,text);
   const label=action.blocked?'当前动作暂停':text==='持续'?'当前动作持续':text==='—'?'':'当前动作剩余 '+text;
   toggle.setAttribute('aria-label',label?'动作队列，'+label:'动作队列');
   if(!panel.hidden)setText(total,action.blocked?'暂停':formatTime(WORLD_SIMULATION.queueSeconds(state)));
   toggle.classList.toggle('queue-stopped',!!action.blocked);
  }
  if(lastProgress!==percent){
   lastProgress=percent;
   meter.style.width=percent;
  }
 }
 function render(state){
  const queue=ACTION_QUEUE.ensure(state);
  const a=queue[0];
  toggle.hidden=!a;
  if(!a){previousHead=null;dismiss();return;}
  setText(current,actName(a));
  animate(state,a,(Math.min(1,Math.max(0,actFrac(a,0).pct))*100).toFixed(2)+'%',performance.now());
  if(panel.hidden)return;
  setText(count,String(queue.length));
  const html=queue.map((a,i)=>row(a,i,queue.length)).join('');
  if(lastRows!==html){
   lastRows=html;
   UI_KIT.patch(rows,html);
  }
 }
 host.addEventListener('click',function(e){
  if(e.target.closest('[data-queue-toggle]')){
   if(panel.hidden){
    nextEstimate=0;
    setOpen(true);
    render(S);
   }else dismiss();
   return;
  }
  const control=e.target.closest('[data-queue-move],[data-queue-cancel]');
  if(!control)return;
  const {queueMove,queueDelta,queueCancel}=control.dataset;
  const changed=queueMove?ACTION_QUEUE.move(S,queueMove,Number(queueDelta)):ACTION_QUEUE.cancel(S,queueCancel);
  if(!changed)return;
  markDynamic();
  nextEstimate=0;
  renderDyn();
  save();
 });
 root.ACTION_QUEUE_UI={render,animate,dismiss};
})(window);
