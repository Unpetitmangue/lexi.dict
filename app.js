const $=s=>document.querySelector(s);
const POS=['noun','verb','adjective','adverb','pronoun','preposition','conjunction','interjection','particle','numeral'];
let db;try{db=JSON.parse(localStorage.lexi)}catch{}db=db||{entries:[]};
let cur=db.entries[0]?.id||null;
const uid=()=>Math.random().toString(36).slice(2,9);
const esc=s=>String(s||'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const get=id=>db.entries.find(e=>e.id===id);
const blank=()=>({id:uid(),hw:'',pos:'',ipa:'',senses:[{def:'',tr:'',ex:''}],xr:[]});
// automatic homonym numbering: same headword => 1, 2, 3…
const hom=e=>{const s=db.entries.filter(x=>x.hw.trim().toLowerCase()===e.hw.trim().toLowerCase());return s.length>1?s.indexOf(e)+1:0};
const lab=e=>(e.hw||'(untitled)')+(hom(e)?' '+hom(e):'');
const trs=s=>s.tr.split(';').map(t=>t.trim()).filter(Boolean);

function entryHTML(e){
  const refs=e.xr.map(get).filter(Boolean);
  return `<div class="ent" id="${e.id}"><b class="hw">${esc(e.hw)}</b>${hom(e)?`<sup>${hom(e)}</sup>`:''} ${e.ipa?`<span class="ipa">${esc(e.ipa)}</span> `:''}<i class="pos">${esc(e.pos)}</i>
<ol class="${e.senses.length>1?'':'one'}">${e.senses.map(s=>`<li>${esc(s.def)}${s.tr?` <b class="tr">${esc(s.tr)}</b>`:''}${s.ex?`<div class="ex">${esc(s.ex)}</div>`:''}</li>`).join('')}</ol>
${refs.length?`<p class="see">See also: ${refs.map(x=>`<a href="#${x.id}" data-go="${x.id}">${esc(lab(x))}</a>`).join(', ')}</p>`:''}</div>`;
}
function list(){
  const q=$('#q').value.toLowerCase(),p=$('#fp').value;
  const r=db.entries.filter(e=>(!p||e.pos===p)&&(!q||JSON.stringify(e).toLowerCase().includes(q))).sort((a,b)=>a.hw.localeCompare(b.hw));
  $('#ul').innerHTML=r.map(e=>`<li data-id="${e.id}" class="${e.id===cur?'on':''}"><b>${esc(e.hw||'(untitled)')}${hom(e)?`<sup>${hom(e)}</sup>`:''}</b><i>${esc(e.pos)}</i></li>`).join('')||'<li class="empty">No entries match. Add one or import a list.</li>';
}
function edit(){
  const e=get(cur);
  if(!e){$('#editor').innerHTML='<div class="empty"><h2>Welcome</h2><p>Click <b>+ New entry</b> to start, or import a wordlist or CSV (columns: headword, part of speech, translation, definition, example).</p></div>';return}
  $('#editor').innerHTML=`<h2>Edit entry</h2>
<div class="row"><label>Headword<input data-f="hw" value="${esc(e.hw)}"></label>
<label>Part of speech<select data-f="pos"><option value="">–</option>${POS.map(p=>`<option ${p===e.pos?'selected':''}>${p}</option>`).join('')}</select></label></div>
<label>Pronunciation (IPA)<input data-f="ipa" value="${esc(e.ipa)}" placeholder="/ˈɛksəmpəl/"></label>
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
  localStorage.lexi=JSON.stringify(db);
  list();
  const e=get(cur);$('#pv').innerHTML=e?entryHTML(e):'<p class="empty">The formatted entry appears here as you type.</p>';
  const p=problems();$('#cc').textContent=p.length;
  $('#checks').innerHTML=p.length?p.map(x=>`<div class="pb" data-id="${x.id}">${esc(x.m)}</div>`).join(''):'<p class="ok">No problems found.</p>';
}
const open=id=>{cur=id;edit();upd()};

$('#fp').innerHTML='<option value="">All parts of speech</option>'+POS.map(p=>`<option>${p}</option>`).join('');
$('#q').oninput=$('#fp').onchange=list;
$('#add').onclick=()=>{const e=blank();db.entries.push(e);$('#q').value='';open(e.id);document.querySelector('[data-f=hw]').focus()};
document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{
  document.querySelectorAll('.tabs button').forEach(x=>x.classList.toggle('on',x===b));
  $('#list').hidden=b.dataset.t!=='list';$('#checks').hidden=b.dataset.t!=='checks';
});
document.body.addEventListener('click',ev=>{
  const t=ev.target,li=t.closest('[data-id]'),g=t.closest('[data-go]'),e=get(cur);
  if(li)return open(li.dataset.id);
  if(g){ev.preventDefault();return open(g.dataset.go)}
  if(!e)return;
  if(t.dataset.rm!==undefined){e.senses.splice(t.dataset.rm,1);edit();upd()}
  if(t.dataset.rx){e.xr=e.xr.filter(x=>x!==t.dataset.rx);edit();upd()}
  if(t.id==='as'){e.senses.push({def:'',tr:'',ex:''});edit();upd()}
  if(t.id==='del'&&confirm(`Delete "${lab(e)}"?`)){db.entries=db.entries.filter(x=>x!==e);db.entries.forEach(x=>x.xr=x.xr.filter(i=>i!==e.id));open(db.entries[0]?.id||null)}
});
$('#editor').addEventListener('input',ev=>{
  const t=ev.target,e=get(cur);if(!e)return;
  if(t.dataset.f)e[t.dataset.f]=t.value;else if(t.dataset.s!==undefined)e.senses[t.dataset.s][t.dataset.k]=t.value;else return;
  upd();
});
$('#editor').addEventListener('change',ev=>{
  if(ev.target.id==='ax'&&ev.target.value){get(cur).xr.push(ev.target.value);edit();upd()}
  if(ev.target.dataset.f==='hw')edit();
});
$('#rtl').onchange=ev=>document.body.classList.toggle('rtl',ev.target.checked);

// Reverse lemmatisation: every translation equivalent becomes a headword
$('#rev').onclick=()=>{
  let n=0;
  [...db.entries].forEach(e=>e.senses.forEach(s=>trs(s).forEach(t=>{
    let r=db.entries.find(x=>x.hw.trim().toLowerCase()===t.toLowerCase()&&x.pos===e.pos);
    if(!r){r={...blank(),hw:t,pos:e.pos,senses:[]};db.entries.push(r);n++}
    if(!r.senses.some(z=>trs(z).includes(e.hw)))r.senses.push({def:'',tr:e.hw,ex:''});
  })));
  alert(n?`${n} new headword${n>1?'s':''} created from translation equivalents.`:'Nothing new to reverse.');
  edit();upd();
};

// Import: one word per line, or CSV: headword, part of speech, translation, definition, example
const csv=l=>{const o=[];l.replace(/("([^"]|"")*"|[^,]*)(,|$)/g,(m,v)=>{o.push(v.replace(/^"|"$/g,'').replace(/""/g,'"'));return''});o.pop();return o};
$('#imp').onchange=async ev=>{
  const f=ev.target.files[0];if(!f)return;
  const rows=(await f.text()).split(/\r?\n/).filter(l=>l.trim()).map(csv);
  if(rows[0]&&/^head/i.test(rows[0][0]))rows.shift();
  rows.forEach(r=>db.entries.push({...blank(),hw:(r[0]||'').trim(),pos:(r[1]||'').trim(),senses:[{def:r[3]||'',tr:r[2]||'',ex:r[4]||''}]}));
  ev.target.value='';alert(`${rows.length} entries imported.`);
  open(db.entries[0]?.id||null);
};

// Export
const dl=(n,t,m)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:m+';charset=utf-8'}));a.download=n;a.click()};
const q=v=>'"'+String(v||'').replace(/"/g,'""')+'"';
$('#exp').onchange=ev=>{
  const f=ev.target.value;ev.target.value='';
  const E=[...db.entries].sort((a,b)=>a.hw.localeCompare(b.hw));
  const page=`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Dictionary</title><style>body{font:16px/1.6 Georgia,serif;max-width:700px;margin:2em auto;padding:0 1em}.hw{color:#075a9e;font-size:1.3em}.ipa,.pos{color:#5d6670}.ex{color:#5d6670;font-style:italic}ol.one{list-style:none;padding:0}</style></head><body dir="${$('#rtl').checked?'rtl':'ltr'}">${E.map(entryHTML).join('')}</body></html>`;
  if(f==='html')dl('dictionary.html',page,'text/html');
  if(f==='doc')dl('dictionary.doc',page,'application/msword');
  if(f==='json')dl('dictionary-backup.json',JSON.stringify(db,null,1),'application/json');
  if(f==='csv')dl('dictionary.csv','headword,pos,translation,definition,example\n'+E.flatMap(e=>e.senses.map(s=>[e.hw,e.pos,s.tr,s.def,s.ex].map(q).join(','))).join('\n'),'text/csv');
  if(f==='xml')dl('dictionary.xml',`<?xml version="1.0" encoding="UTF-8"?>\n<dictionary>\n${E.map(e=>`<entry id="${e.id}"${hom(e)?` homonym="${hom(e)}"`:''}><headword>${esc(e.hw)}</headword><pos>${esc(e.pos)}</pos><ipa>${esc(e.ipa)}</ipa>${e.senses.map((s,i)=>`<sense n="${i+1}"><definition>${esc(s.def)}</definition>${trs(s).map(t=>`<translation>${esc(t)}</translation>`).join('')}<example>${esc(s.ex)}</example></sense>`).join('')}${e.xr.map(get).filter(Boolean).map(x=>`<xref target="${x.id}">${esc(lab(x))}</xref>`).join('')}</entry>`).join('\n')}\n</dictionary>`,'application/xml');
};
edit();upd();
