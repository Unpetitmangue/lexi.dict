const $=s=>document.querySelector(s);
const POS=['noun','verb','adjective','adverb','pronoun','preposition','conjunction','interjection','particle','numeral'];
const FONTS=[['System default',''],['Georgia','Georgia,serif'],['Times New Roman','"Times New Roman",serif'],['Arial','Arial,sans-serif'],['Verdana','Verdana,sans-serif'],['Courier New','"Courier New",monospace'],['Custom font…','__c']];
const L=k=>{try{return JSON.parse(localStorage[k])}catch{}};
let meta=L('lexi:meta'),db,cur=null,H=[],lt=0,rec=[],letter='',pvm='html',lastF,shown=[],anchor=-1;
const sel=new Set();
if(!meta){meta={list:[{id:'p1',name:'My dictionary'}],active:'p1'};localStorage['lexi:p1']=JSON.stringify(L('lexi')||{entries:[]})}
const uid=()=>Math.random().toString(36).slice(2,9);
const esc=s=>String(s||'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const rich=s=>esc(s).replace(/&lt;(\/?)(b|i|u)&gt;/g,'<$1$2>');
const get=id=>db.entries.find(e=>e.id===id);
const blank=()=>({id:uid(),hw:'',pos:'',ipa:'',senses:[{def:'',tr:'',ex:''}],xr:[]});
const hom=e=>{const s=db.entries.filter(x=>x.hw.trim().toLowerCase()===e.hw.trim().toLowerCase());return s.length>1?s.indexOf(e)+1:0};
const lab=e=>(e.hw||'(untitled)')+(hom(e)?' '+hom(e):'');
const trs=s=>s.tr.split(';').map(t=>t.trim()).filter(Boolean);
const norm=s=>(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase();
const txt=(e,w)=>w==='hw'?e.hw:w==='def'?e.senses.map(s=>s.def).join(' '):w==='tr'?e.senses.map(s=>s.tr).join(' '):w==='ex'?e.senses.map(s=>s.ex).join(' '):JSON.stringify(e);
const snap=f=>{const n=Date.now();if(f||n-lt>1000){H.push(JSON.stringify(db.entries));if(H.length>50)H.shift()}lt=n};
function persist(){try{localStorage['lexi:meta']=JSON.stringify(meta);localStorage['lexi:'+meta.active]=JSON.stringify(db)}catch{alert('Browser storage is full. Export a backup and delete something.')}}
function load(){db=L('lexi:'+meta.active)||{};db.entries=db.entries||[];db.fs=db.fs||16;db.ff=db.ff||'';cur=db.entries[0]?.id||null;sel.clear();H=[];rec=[];letter=''}

function entryHTML(e){
  const refs=e.xr.map(get).filter(Boolean);
  return `<div class="ent" id="${e.id}"><b class="hw">${esc(e.hw)}</b>${hom(e)?`<sup>${hom(e)}</sup>`:''} ${e.ipa?`<span class="ipa">${esc(e.ipa)}</span> `:''}<i class="pos">${esc(e.pos)}</i>
<ol class="${e.senses.length>1?'':'one'}">${e.senses.map(s=>`<li>${rich(s.def)}${s.tr?` <b class="tr">${rich(s.tr)}</b>`:''}${s.ex?`<div class="ex">${rich(s.ex)}</div>`:''}</li>`).join('')}</ol>
${refs.length?`<p class="see">See also: ${refs.map(x=>`<a href="#${x.id}" data-go="${x.id}">${esc(lab(x))}</a>`).join(', ')}</p>`:''}</div>`;
}
const xmlEntry=e=>`<entry id="${e.id}"${hom(e)?` homonym="${hom(e)}"`:''}${e.inc?' incomplete="true"':''}>\n  <headword>${esc(e.hw)}</headword>\n  <pos>${esc(e.pos)}</pos>\n  <ipa>${esc(e.ipa)}</ipa>`+e.senses.map((s,i)=>`\n  <sense n="${i+1}">\n    <definition>${esc(s.def)}</definition>`+trs(s).map(t=>`\n    <translation>${esc(t)}</translation>`).join('')+`\n    <example>${esc(s.ex)}</example>\n  </sense>`).join('')+e.xr.map(get).filter(Boolean).map(x=>`\n  <xref target="${x.id}">${esc(lab(x))}</xref>`).join('')+'\n</entry>';

function list(){
  const q=$('#q').value.toLowerCase(),w=$('#fw').value,p=$('#fp').value,inc=$('#fi').value;
  shown=db.entries.filter(e=>(!p||e.pos===p)&&(!inc||e.inc)&&(!letter||norm(e.hw)[0]===letter)&&(!q||txt(e,w).toLowerCase().includes(q))).sort((a,b)=>a.hw.localeCompare(b.hw));
  $('#ul').innerHTML=shown.map(e=>`<li data-id="${e.id}" class="${e.id===cur?'on':''}"><input type="checkbox" data-sel="${e.id}" ${sel.has(e.id)?'checked':''} aria-label="Select ${esc(e.hw)}"><span class="nm">${esc(e.hw||'(untitled)')}${hom(e)?`<sup>${hom(e)}</sup>`:''}</span><i>${esc(e.pos)}</i>${e.inc?'<em title="Incomplete">●</em>':''}</li>`).join('')||'<li class="empty">No entries match. Add one, import a list, or clear the filters.</li>';
  $('#sa').checked=shown.length>0&&shown.every(e=>sel.has(e.id));
  $('#sc').textContent=sel.size?`${sel.size} selected`:'';
  $('#az').innerHTML='ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map(c=>`<button data-l="${c}" class="${c===letter?'on':''}">${c}</button>`).join('');
  $('#rc').innerHTML=rec.map(get).filter(Boolean).map(e=>`<a data-go="${e.id}">${esc(lab(e))}</a>`).join('');
  $('#sb').textContent=`Entry list: ${shown.length}/${db.entries.length}  ·  ${sel.size} selected  ·  Project: ${meta.list.find(p=>p.id===meta.active).name}`;
}
function edit(){
  const e=get(cur);
  if(!e){$('#editor').innerHTML='<div class="empty"><h2>Welcome</h2><p>Click <b>+ New entry</b> to start, or import a wordlist or CSV (columns: headword, part of speech, translation, definition, example).</p></div>';return}
  $('#editor').innerHTML=`<h2>Edit entry</h2>
<div class="row"><label>Headword<input data-f="hw" value="${esc(e.hw)}"></label>
<label>Part of speech<select data-f="pos"><option value="">–</option>${POS.map(p=>`<option ${p===e.pos?'selected':''}>${p}</option>`).join('')}</select></label></div>
<label>Pronunciation (IPA)<input data-f="ipa" value="${esc(e.ipa)}" placeholder="/ˈɛksəmpəl/"></label>
<label class="chk2"><input type="checkbox" data-f="inc" ${e.inc?'checked':''}> Mark as incomplete</label>
<h3>Senses (numbered automatically)</h3>
${e.senses.map((s,i)=>`<fieldset><legend>Sense ${i+1}</legend>${e.senses.length>1?`<button class="x" data-rm="${i}" title="Remove sense">✕</button>`:''}
<label>Definition<textarea data-s="${i}" data-k="def">${esc(s.def)}</textarea></label>
<label>Translation equivalents (separate with ;)<input data-s="${i}" data-k="tr" value="${esc(s.tr)}"></label>
<label>Example<textarea data-s="${i}" data-k="ex">${esc(s.ex)}</textarea></label></fieldset>`).join('')}
<button id="as">+ Add sense</button>
<h3>Cross-references (kept up to date automatically)</h3>
<div class="chips">${e.xr.map(get).filter(Boolean).map(x=>`<span class="chip">${esc(lab(x))}<button data-rx="${x.id}" title="Remove">✕</button></span>`).join('')}</div>
<select id="ax"><option value="">Add cross-reference…</option>${db.entries.filter(x=>x!==e&&!e.xr.includes(x.id)).map(x=>`<option value="${x.id}">${esc(lab(x))}</option>`).join('')}</select>
<button class="del" id="del">Delete entry</button>`;
}
function problems(){
  const p=[],seen={};
  db.entries.forEach(e=>{
    const a=m=>p.push({id:e.id,m:`${lab(e)}: ${m}`});
    if(!e.hw.trim())a('missing headword');
    if(!e.pos)a('missing part of speech');
    e.senses.forEach((s,i)=>{if(!s.def.trim()&&!s.tr.trim())a(`sense ${i+1} has no definition or translation`)});
    if(e.xr.some(id=>!get(id)))a('broken cross-reference');
    const k=e.hw.trim().toLowerCase()+'|'+e.pos;
    if(e.hw&&seen[k])a('same headword and part of speech as another entry');seen[k]=1;
  });
  return p;
}
function upd(){
  persist();list();
  const e=get(cur);
  $('#pv').innerHTML=!e?'<p class="empty">The formatted entry appears here as you type.</p>':pvm==='xml'?`<pre>${esc(xmlEntry(e))}</pre>`:entryHTML(e);
  const p=problems();$('#cc').textContent=p.length;
  $('#checks').innerHTML=p.length?p.map(x=>`<div class="pb" data-id="${x.id}">${esc(x.m)}</div>`).join(''):'<p class="ok">No problems found.</p>';
}
const open=id=>{cur=id;if(id)rec=[id,...rec.filter(x=>x!==id)].slice(0,8);edit();upd()};
function font(){
  const o=$('#ff');
  if(db.ff&&![...o.options].some(x=>x.value===db.ff))o.add(new Option(db.ff.split(',')[0].replace(/"/g,''),db.ff),o.options.length-1);
  o.value=db.ff;$('#fs').value=db.fs;
  const s=document.body.style;s.setProperty('--ff',db.ff||'inherit');s.setProperty('--pf',db.ff||'Georgia,serif');s.setProperty('--fs',db.fs+'px');
}
function all(){
  $('#pj').innerHTML=meta.list.map(p=>`<option value="${p.id}" ${p.id===meta.active?'selected':''}>${esc(p.name)}</option>`).join('');
  font();$('#rtl').checked=!!db.rtl;document.body.classList.toggle('rtl',!!db.rtl);edit();upd();
}
const activate=id=>{persist();meta.active=id;load();all()};

// setup
$('#fp').innerHTML='<option value="">All parts of speech</option>'+POS.map(p=>`<option>${p}</option>`).join('');
$('#ff').innerHTML=FONTS.map(f=>`<option value="${esc(f[1])}">${f[0]}</option>`).join('');
$('#fs').innerHTML=[13,14,16,18,20,24,28].map(n=>`<option value="${n}">${n} px</option>`).join('');
$('#q').oninput=$('#fw').onchange=$('#fp').onchange=$('#fi').onchange=list;
$('#ff').onchange=ev=>{
  if(ev.target.value==='__c'){
    const n=(prompt('Name of a font installed on your device (e.g. Noto Naskh Arabic, Charis SIL):')||'').replace(/["'<>{};]/g,'').trim();
    if(n)db.ff=`"${n}",serif`;
  }else db.ff=ev.target.value;
  font();persist();upd();
};
$('#fs').onchange=ev=>{db.fs=+ev.target.value;font();persist()};
$('#rtl').onchange=ev=>{db.rtl=ev.target.checked;document.body.classList.toggle('rtl',db.rtl);persist()};

// projects
$('#pj').onchange=ev=>activate(ev.target.value);
$('#pn').onclick=()=>{
  const n=(prompt('Name for the new project:')||'').trim();if(!n)return;
  persist();const id='p'+uid();meta.list.push({id,name:n});localStorage['lexi:'+id]=JSON.stringify({entries:[]});activate(id);
};
$('#pr').onclick=()=>{const p=meta.list.find(x=>x.id===meta.active),n=(prompt('Rename project:',p.name)||'').trim();if(n){p.name=n;all()}};
$('#pd').onclick=()=>{
  const p=meta.list.find(x=>x.id===meta.active);
  if(!confirm(`Delete the project "${p.name}" and all ${db.entries.length} entries in it? This cannot be undone. Export a backup first if unsure.`))return;
  localStorage.removeItem('lexi:'+p.id);meta.list=meta.list.filter(x=>x!==p);
  if(!meta.list.length)meta.list.push({id:'p'+uid(),name:'My dictionary'});
  meta.active=meta.list[0].id;load();persist();all();
};

// entries, selection, undo
$('#add').onclick=()=>{snap(1);const e=blank();db.entries.push(e);$('#q').value='';letter='';open(e.id);document.querySelector('[data-f=hw]').focus()};
$('#un').onclick=()=>{if(!H.length)return;db.entries=JSON.parse(H.pop());if(!get(cur))cur=db.entries[0]?.id||null;sel.clear();edit();upd()};
$('#sa').onchange=ev=>{shown.forEach(x=>ev.target.checked?sel.add(x.id):sel.delete(x.id));list()};
$('#dsel').onclick=()=>{
  if(!sel.size)return alert('Tick the entries you want to delete first, or use "Select all shown".');
  if(!confirm(`Delete ${sel.size} entr${sel.size>1?'ies':'y'}? You can bring them back with Undo.`))return;
  snap(1);db.entries=db.entries.filter(e=>!sel.has(e.id));db.entries.forEach(e=>e.xr=e.xr.filter(i=>!sel.has(i)));
  sel.clear();if(!get(cur))cur=db.entries[0]?.id||null;edit();upd();
};
$('#msel').onclick=()=>{if(!sel.size)return;snap(1);db.entries.forEach(e=>{if(sel.has(e.id))e.inc=true});edit();upd()};
document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{
  document.querySelectorAll('.tabs button').forEach(x=>x.classList.toggle('on',x===b));
  $('#list').hidden=b.dataset.t!=='list';$('#checks').hidden=b.dataset.t!=='checks';
});
document.querySelectorAll('[data-pv]').forEach(b=>b.onclick=()=>{
  pvm=b.dataset.pv;document.querySelectorAll('[data-pv]').forEach(x=>x.classList.toggle('on',x===b));upd();
});
document.body.addEventListener('click',ev=>{
  const t=ev.target,g=t.closest('[data-go]'),e=get(cur);
  if(t.dataset.l){letter=letter===t.dataset.l?'':t.dataset.l;return list()}
  if(t.dataset.sel){
    const i=shown.findIndex(x=>x.id===t.dataset.sel);
    if(ev.shiftKey&&anchor>=0)shown.slice(Math.min(i,anchor),Math.max(i,anchor)+1).forEach(x=>sel.add(x.id));
    else t.checked?sel.add(t.dataset.sel):sel.delete(t.dataset.sel);
    anchor=i;return list();
  }
  const li=t.closest('[data-id]');
  if(li)return open(li.dataset.id);
  if(g){ev.preventDefault();return open(g.dataset.go)}
  if(!e)return;
  if(t.dataset.rm!==undefined){snap(1);e.senses.splice(t.dataset.rm,1);edit();upd()}
  if(t.dataset.rx){snap(1);e.xr=e.xr.filter(x=>x!==t.dataset.rx);edit();upd()}
  if(t.id==='as'){snap(1);e.senses.push({def:'',tr:'',ex:''});edit();upd()}
  if(t.id==='del'&&confirm(`Delete "${lab(e)}"? You can bring it back with Undo.`)){snap(1);db.entries=db.entries.filter(x=>x!==e);db.entries.forEach(x=>x.xr=x.xr.filter(i=>i!==e.id));sel.delete(e.id);open(db.entries[0]?.id||null)}
});
$('#editor').addEventListener('focusin',ev=>{if(ev.target.matches('textarea,input:not([type])'))lastF=ev.target});
$('#editor').addEventListener('input',ev=>{
  const t=ev.target,e=get(cur);if(!e)return;
  if(t.dataset.f){snap();e[t.dataset.f]=t.type==='checkbox'?t.checked:t.value}
  else if(t.dataset.s!==undefined){snap();e.senses[t.dataset.s][t.dataset.k]=t.value}
  else return;
  upd();
});
$('#editor').addEventListener('change',ev=>{
  if(ev.target.id==='ax'&&ev.target.value){snap(1);get(cur).xr.push(ev.target.value);edit();upd()}
  if(ev.target.dataset.f==='hw')edit();
});
document.querySelectorAll('[data-fmt]').forEach(b=>{
  b.onmousedown=ev=>ev.preventDefault();
  b.onclick=()=>{
    const f=lastF,t=b.dataset.fmt;if(!f||!document.contains(f))return;
    const a=f.selectionStart,z=f.selectionEnd;if(a===z)return alert('Select some text in a field first.');
    f.value=f.value.slice(0,a)+`<${t}>`+f.value.slice(a,z)+`</${t}>`+f.value.slice(z);
    f.dispatchEvent(new Event('input',{bubbles:true}));
  };
});
addEventListener('keydown',ev=>{
  if(ev.key==='Insert'){ev.preventDefault();$('#add').click()}
  if((ev.ctrlKey||ev.metaKey)&&ev.key==='z'&&!ev.target.matches('input,textarea')){ev.preventDefault();$('#un').click()}
});

// reverse lemmas
$('#rev').onclick=()=>{
  snap(1);let n=0;
  [...db.entries].forEach(e=>e.senses.forEach(s=>trs(s).forEach(t=>{
    let r=db.entries.find(x=>x.hw.trim().toLowerCase()===t.toLowerCase()&&x.pos===e.pos);
    if(!r){r={...blank(),hw:t,pos:e.pos,senses:[]};db.entries.push(r);n++}
    if(!r.senses.some(z=>trs(z).includes(e.hw)))r.senses.push({def:'',tr:e.hw,ex:''});
  })));
  alert(n?`${n} new headword${n>1?'s':''} created from translation equivalents.`:'Nothing new to reverse.');
  edit();upd();
};

// import: wordlist / CSV (headword, pos, translation, definition, example) or a .json backup (opens as a new project)
const csv=l=>{const o=[];l.replace(/("([^"]|"")*"|[^,]*)(,|$)/g,(m,v)=>{o.push(v.replace(/^"|"$/g,'').replace(/""/g,'"'));return''});o.pop();return o};
$('#imp').onchange=async ev=>{
  const f=ev.target.files[0];if(!f)return;ev.target.value='';
  const raw=await f.text();
  if(/\.json$/i.test(f.name)){
    try{const d=JSON.parse(raw);if(!Array.isArray(d.entries))throw 0;persist();const id='p'+uid();meta.list.push({id,name:f.name.replace(/\.json$/i,'')});localStorage['lexi:'+id]=JSON.stringify(d);activate(id)}
    catch{alert('That file is not a Lexi backup (.json).')}
    return;
  }
  const rows=raw.split(/\r?\n/).filter(l=>l.trim()).map(csv);
  if(rows[0]&&/^head/i.test(rows[0][0]))rows.shift();
  snap(1);
  rows.forEach(r=>db.entries.push({...blank(),hw:(r[0]||'').trim(),pos:(r[1]||'').trim(),senses:[{def:r[3]||'',tr:r[2]||'',ex:r[4]||''}]}));
  alert(`${rows.length} entries imported.`);open(cur||db.entries[0]?.id||null);
};

// export
const dl=(n,t,m)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:m+';charset=utf-8'}));a.download=n;a.click()};
const q=v=>'"'+String(v||'').replace(/"/g,'""')+'"';
$('#exp').onchange=ev=>{
  const f=ev.target.value;ev.target.value='';
  const E=[...db.entries].sort((a,b)=>a.hw.localeCompare(b.hw));
  const ff=(db.ff||'Georgia,serif').replace(/[<>{};]/g,'');
  const page=`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(meta.list.find(p=>p.id===meta.active).name)}</title><style>body{font:${+db.fs||16}px/1.6 ${ff};max-width:700px;margin:2em auto;padding:0 1em}.hw{color:#075a9e;font-size:1.3em}.ipa,.pos{color:#5d6670}.ex{color:#5d6670;font-style:italic}ol.one{list-style:none;padding:0}</style></head><body dir="${db.rtl?'rtl':'ltr'}">${E.map(entryHTML).join('')}</body></html>`;
  if(f==='html')dl('dictionary.html',page,'text/html');
  if(f==='doc')dl('dictionary.doc',page,'application/msword');
  if(f==='json')dl('dictionary-backup.json',JSON.stringify(db,null,1),'application/json');
  if(f==='csv')dl('dictionary.csv','headword,pos,translation,definition,example\n'+E.flatMap(e=>e.senses.map(s=>[e.hw,e.pos,s.tr,s.def,s.ex].map(q).join(','))).join('\n'),'text/csv');
  if(f==='xml')dl('dictionary.xml',`<?xml version="1.0" encoding="UTF-8"?>\n<dictionary>\n${E.map(xmlEntry).join('\n')}\n</dictionary>`,'application/xml');
};
load();all();
