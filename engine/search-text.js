(function(root){
 'use strict';
 var records=new Map(),namesCache=new Map(),phrases={
  '模具':['mu','ju'],'模板':['mu','ban'],'模头':['mu','tou'],
  '重组':['chong','zu'],'重复':['chong','fu'],'重新':['chong','xin'],'重叠':['chong','die'],
  '重生':['chong','sheng'],'重启':['chong','qi'],'银行':['yin','hang'],
  '成长':['cheng','zhang'],'生长':['sheng','zhang'],'电荷':['dian','he'],
  '切削':['qie','xiao'],'削减':['xue','jian'],'刨床':['bao','chuang'],
  '高压':['gao','ya'],'压模':['ya','mu'],'模压':['mu','ya']
 };
 var lengthPhrases=new Set(['长木','长蜡','长杆','长弓','长靴','长袍','长山','长条','长线','长距','长石','长岩']);
 function syllables(name,label=name){
  var map=GD.searchPinyin?.chars||{},chars=Array.from(String(name||'').normalize('NFKC').toLowerCase()),out=[];
  var longRod=chars[0]==='长'&&String(label).trimEnd().endsWith('杆');
  for(var i=0;i<chars.length;i++){
   var c=chars[i],phrase=c+(chars[i+1]||''),reading=phrases[phrase];
   if(reading){out.push({c:c,p:reading[0]},{c:chars[++i],p:reading[1]});continue;}
   var length=c==='长'&&((i===0&&longRod)||chars[i-1]==='加'||(chars[i-1]!=='生'&&lengthPhrases.has(phrase)));
   out.push({c:c,p:length?'chang':map[c]||c});
  }
  return out;
 }
 function expand(name){var parts=syllables(name);return parts.map(function(t){return t.p;}).join('')+' '+parts.map(function(t){return t.p[0];}).join('');}
 // Only visible names and explicit name synonyms belong in the search index.
 // Raw registry keys, NBT, original records and legacy pin strings are not names.
 function index(name,original,key){var aliases=GD.itemSearchAliases?.[key]||'',label=String(name||'').replace(/§[0-9a-fk-or]/gi,''),names=(label+' '+aliases).toLowerCase(),cached=namesCache.get(names);if(cached)return cached;var parts=syllables(names,label),text=names+' '+parts.map(function(t){return t.p;}).join('')+' '+parts.map(function(t){return t.p[0];}).join('');if(!records.has(text))records.set(text,{tokens:parts,starts:new Set(parts.flatMap(function(t){return[t.c,t.p[0]];}))});namesCache.set(names,text);return text;}
 function words(query){return String(query||'').toLowerCase().trim().split(/\s+/).filter(Boolean);}
 function mixed(tokens,term){var positions=new Set();for(var token of tokens){positions.add(0);var next=new Set();for(var pos of positions){for(var part of [token.c,token.p,token.p[0]]){if(term.startsWith(part,pos)){var end=pos+part.length;if(end===term.length)return true;next.add(end);}else if(part.startsWith(term.slice(pos)))return true;}}positions=next;}return false;}
 function matches(text,query){return (Array.isArray(query)?query:words(query)).every(function(term){if(text.includes(term))return true;var r=records.get(text);return !!r&&r.starts.has(term[0])&&mixed(r.tokens,term);});}
 root.SEARCH_TEXT={expand:expand,index:index,words:words,matches:matches};
})(typeof window!=='undefined'?window:globalThis);
