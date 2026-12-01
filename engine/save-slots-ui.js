(function(root){
 'use strict';
  var panel,button,hooks,busy=false,reading=false,sequence=0;
 function position(){if(!panel||panel.hidden)return;var z=typeof root.uiZoom==='function'?root.uiZoom():1,w=innerWidth/z,h=innerHeight/z,r=button.getBoundingClientRect(),top=r.bottom/z+6;panel.style.width=Math.min(340,w-16)+'px';panel.style.right=Math.max(8,(innerWidth-r.right)/z)+'px';panel.style.top=top+'px';panel.style.maxHeight=Math.max(80,h-top-8)+'px';}
  function dismiss(){if(!panel)return;sequence++;if(reading){reading=false;setBusy(false);}panel.hidden=true;button.setAttribute('aria-expanded','false');}
  function error(e){var node=panel.querySelector('.saves-error');node.textContent=e&&e.name==='QuotaExceededError'?'浏览器存储空间不足':e&&e.message||'操作失败';node.hidden=false;}
  function setBusy(value){busy=value;panel.querySelectorAll('button,input').forEach(function(n){n.disabled=value;});if(!value)refresh();}
  async function importFile(file){
   if(!file||busy)return;var token=++sequence;reading=true;setBusy(true);
   try{var raw=await file.text();if(token!==sequence)return;if(!hooks.beforeSwitch())throw Error('当前进度保存失败');hooks.session.importSave(raw);reading=false;root.location.reload();}
   catch(e){if(token!==sequence)return;reading=false;setBusy(false);error(e);}
  }
 function refresh(){
  if(!hooks.session)return;var current=hooks.session.current(),name=button.querySelector('.save-current-name');
  if(name.textContent!==current.name){name.textContent=current.name;updateNameTip();}
  button.setAttribute('aria-label','存档：'+current.name);
  if(panel.hidden)return;var input=panel.querySelector('[data-save-name]');if(document.activeElement!==input)input.value=current.name;
  var list=panel.querySelector('.saves-list');
  list.replaceChildren(...hooks.session.list().map(saveRow));
  position();
 }
 function saveRow(slot){
  var row=document.createElement('div');
  row.className='saves-row'+(slot.current?' current':'');
  var name=document.createElement('span');
  name.textContent=slot.name;
  var actions=document.createElement('div');
  actions.className='saves-row-actions';
  var download=document.createElement('button');
  download.type='button';download.className='btn';download.textContent='导出';
  download.dataset.saveExport=slot.id;
  download.setAttribute('aria-label','导出 '+slot.name);
  download.disabled=busy||!hooks.canExport(slot.id);
  var action=document.createElement('button');
  action.type='button';action.className='btn';
  action.textContent=slot.current?'当前':'切换';
  action.disabled=busy||slot.current;
  if(!slot.current)action.dataset.saveSwitch=slot.id;
  actions.append(download,action);
  if(!slot.current){
   var remove=document.createElement('button');
   remove.type='button';remove.className='btn';remove.textContent='删除';
   remove.dataset.saveRemove=slot.id;
   remove.setAttribute('aria-label','删除 '+slot.name);
   remove.setAttribute('aria-haspopup','dialog');
   remove.disabled=busy;
   actions.append(remove);
  }
  row.append(name,actions);
  return row;
 }
 function updateNameTip(){
  var name=button.querySelector('.save-current-name');
  if(name.scrollWidth>name.clientWidth)button.dataset.tip=name.textContent;
  else delete button.dataset.tip;
 }
 function isOpen(){return !!panel&&!panel.hidden;}
 function transition(create,id){
  if(busy)return;busy=true;panel.querySelectorAll('button,input').forEach(function(n){n.disabled=true;});
  try{if(!hooks.beforeSwitch())throw Error('当前进度保存失败，未切换存档');var slot=create?hooks.session.create():null;hooks.session.activate(slot?slot.id:id);root.location.reload();}
  catch(e){busy=false;panel.querySelectorAll('button,input').forEach(function(n){n.disabled=false;});error(e);refresh();}
 }
 async function removeSave(id){
  if(busy)return;
  setBusy(true);
  panel.querySelector('.saves-error').hidden=true;
  try{
   await hooks.session.remove(id);
   setBusy(false);
   if(isOpen())panel.querySelector('[data-save-close]').focus();
  }catch(e){setBusy(false);error(e);}
 }
 function askRemove(id){
  try{
   var slot=hooks.session.list().find(function(entry){return entry.id===id;});
   if(!slot)throw Error('存档不存在');
   hooks.confirmRemove(slot.name,function(){void removeSave(slot.id);});
  }catch(e){error(e);}
 }
 function init(options){
  hooks=options;button=document.getElementById('saveopen');if(!button)return;panel=document.createElement('section');panel.id='save-slots';panel.className='saves-panel';panel.hidden=true;panel.setAttribute('aria-label','存档管理');panel.innerHTML='<div class="saves-heading"><strong>存档</strong><button type="button" class="btn" data-save-close>关闭</button></div><form class="saves-rename"><label for="save-name">当前存档名称</label><div><input id="save-name" data-save-name maxlength="32" autocomplete="off"><button type="submit" class="btn">改名</button></div></form><div class="saves-list"></div><div class="saves-error" role="status" hidden></div><div class="saves-foot"><button type="button" class="btn" data-save-create>新建存档</button><button type="button" class="btn" data-save-import>导入存档</button></div><input type="file" accept=".json,application/json" data-save-file hidden>';document.body.appendChild(panel);
  button.addEventListener('pointerover',updateNameTip);
  button.onclick=function(){if(isOpen()){dismiss();return;}panel.hidden=false;button.setAttribute('aria-expanded','true');panel.querySelector('.saves-error').hidden=true;try{if(!hooks.session)throw Error('存档列表无法读取，原数据已保留');refresh();}catch(e){error(e);}position();};
  panel.querySelector('form').onsubmit=function(e){e.preventDefault();if(busy)return;try{hooks.session.rename(panel.querySelector('[data-save-name]').value);panel.querySelector('.saves-error').hidden=true;refresh();}catch(e){error(e);}};
  panel.onclick=function(e){
   if(e.target.closest('[data-save-close]')){dismiss();return;}
   if(busy)return;
   if(e.target.closest('[data-save-import]')){panel.querySelector('[data-save-file]').click();return;}
   if(e.target.closest('[data-save-create]')){transition(true);return;}
   var target=e.target.closest('[data-save-export],[data-save-switch],[data-save-remove]');
   if(!target)return;
   if(target.dataset.saveRemove){askRemove(target.dataset.saveRemove);return;}
   if(target.dataset.saveSwitch){transition(false,target.dataset.saveSwitch);return;}
   try{
    if(hooks.exportSlot(target.dataset.saveExport)==null)throw Error('此存档为空');
    panel.querySelector('.saves-error').hidden=true;
   }catch(e){error(e);}
  };
  panel.querySelector('[data-save-file]').onchange=function(e){var file=e.target.files[0];e.target.value='';importFile(file);};
  window.addEventListener('resize',position);window.addEventListener('storage',function(e){if(e.key===SAVE_SLOTS.indexKey){try{refresh();}catch(e){if(isOpen())error(e);}}});
  try{refresh();}catch(e){button.setAttribute('aria-label','存档管理');}
 }
 root.SAVE_SLOTS_UI={init:init,refresh:refresh,dismiss:dismiss,isOpen:isOpen};
})(typeof window!=='undefined'?window:globalThis);
