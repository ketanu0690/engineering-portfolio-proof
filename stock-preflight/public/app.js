"use strict";
const $ = id => document.getElementById(id);
const escape = value => String(value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[ch]);
let rows=[], sources=[], log=[];
const auditLabel = row => escape(Stock.location(row));
function message(text, error=false) {
  const element=$('import-status');
  element.hidden=!text;
  element.textContent=text;
  element.classList.toggle('error',error);
}
function importFiles(inputs) {
  const imported=[], origin=[];
  for (const file of inputs) {
    try { imported.push(...Stock.fromFile(file.name,file.text,imported.length+1)); }
    catch(error) { throw new Error(file.name+': '+error.message); }
    origin.push(file.name);
    if (imported.length>2500) throw new Error('This demo supports up to 2,500 product rows per review.');
  }
  rows=imported;
  sources=origin;
  log=[];
  render();
}
function loadSample() {
  importFiles(Stock.samples);
  message('');
}
function renderIssue(issue) {
  if (issue.kind==='duplicate') {
    const entries=issue.rows.map(row=>'<div class="candidate"><span class="label">'+escape(row.data.name)+' · ₹'+escape(row.data.price)+'</span><span class="loc">'+auditLabel(row)+'</span><strong>'+escape(row.data.stock)+' in stock</strong><button class="button primary" data-keep="'+row.id+'">Keep this row<span class="visually-hidden">, stock '+escape(row.data.stock)+'</span></button></div>').join('');
    return '<article class="issue"><h3>Duplicate SKU · '+escape(issue.sku)+'</h3><p>Two or more rows use this SKU. Verify the count before choosing a source.</p><details><summary>Compare source rows</summary><div class="choices">'+entries+'</div></details></article>';
  }
  const {row,field,message}=issue, value=row.data[field];
  const title=field==='price'&&!value?'Missing price':field==='stock'&&value.startsWith('-')?'Negative stock':'Check '+Stock.fields[field].toLowerCase();
  const id='edit-'+row.id+'-'+field;
  return '<article class="issue"><h3>'+title+' · '+escape(row.data.sku||row.data.name||'Unlabelled row')+'</h3><p><span class="loc">'+auditLabel(row)+'</span>'+ (value ? ' · Current value '+escape(value) : '')+'</p><details><summary>'+ (title==='Missing price'?'Add price':'Edit '+Stock.fields[field].toLowerCase())+'</summary><form class="inline-form" data-fix="'+row.id+'" data-field="'+field+'"><label class="visually-hidden" for="'+id+'">'+Stock.fields[field]+' for '+escape(row.data.sku||'this row')+'</label><input id="'+id+'" name="value" type="text" '+(['price','stock'].includes(field)?'inputmode="decimal" ':'')+'maxlength="200" value="'+escape(value)+'" required><button class="button primary">Save '+Stock.fields[field].toLowerCase()+'</button><span class="error" role="status">'+escape(message)+'</span></form></details></article>';
}
function render() {
  const open=Stock.issues(rows);
  const live=rows.filter(row=>!row.dropped);
  const ready=open.length===0&&live.length>0;
  $('sources').textContent=sources.length?sources.join(' · '):'Import one or more CSV files.';
  $('open-count').textContent=ready?'Ready to export':open.length+' '+(open.length===1?'issue':'issues');
  $('open-count').classList.toggle('done',ready);
  $('issues').innerHTML=open.length?open.slice(0,50).map(renderIssue).join('')+(open.length>50?'<p>Resolve the first 50 issues to see the remaining rows.</p>':'') : '<p>'+(ready?'Every row passed the checks.':'No files loaded.')+'</p>';
  $('download').disabled=!ready;
  $('download-log').disabled=!ready;
  $('export-status').textContent=ready?live.length+' products · '+log.length+' review decisions':open.length?'Resolve every open issue to unlock export.':'Import a CSV first.';
  $('records').innerHTML=ready?'<table><thead><tr><th>SKU</th><th>Product</th><th>Stock</th><th>Price (INR)</th></tr></thead><tbody>'+Stock.records(Stock.cleaned(rows)).slice(1,41).map(({cells})=>'<tr>'+cells.map(value=>'<td>'+escape(value)+'</td>').join('')+'</tr>').join('')+'</tbody></table>'+(live.length>40?'<p>Showing 40 of '+live.length+' products. The CSV includes every accepted row.</p>':''):'';
  $('history').hidden=!log.length;
  $('log').innerHTML=log.map(([source,line,sku,field,before,after,decision])=>'<li>'+escape(sku)+' · '+escape(source)+' line '+line+' · '+escape(field)+' '+escape(before||'blank')+' → '+escape(after)+' · '+escape(decision)+'</li>').join('');
}
$('files').onchange=async event=>{
  const files=[...event.target.files];
  if (!files.length) return;
  event.target.value='';
  try {
    if (files.length>10||files.some(file=>file.size>2*1024*1024)) throw new Error('Choose at most 10 CSV files, each up to 2 MB.');
    importFiles(await Promise.all(files.map(async file=>({name:file.name,text:await file.text()}))));
    message('Imported '+files.length+' '+(files.length===1?'file':'files')+'.');
  } catch(error) {message(error.message,true);}
};
$('sample').onclick=loadSample;
$('issues').onclick=event=>{
  const button=event.target.closest('[data-keep]');
  if (!button) return;
  const id=Number(button.dataset.keep);
  const match=Stock.issues(rows).find(issue=>issue.kind==='duplicate'&&issue.rows.some(row=>row.id===id));
  if (!match) return;
  Stock.keep(match.rows,id,log);
  render();
  message('Kept the selected row. The other source rows are recorded in the change log.');
};
$('issues').onsubmit=event=>{
  const form=event.target.closest('[data-fix]');
  if (!form) return;
  event.preventDefault();
  const row=rows.find(candidate=>candidate.id===Number(form.dataset.fix));
  if (!row||row.dropped) return;
  try {Stock.fix(row,form.dataset.field,new FormData(form).get('value'),log);}
  catch(error) {form.querySelector('.error').textContent=error.message;return;}
  render();
  message('Recorded the correction in the change log.');
};
function download(file,content) {
  const url=URL.createObjectURL(new Blob([content],{type:'text/csv;charset=utf-8'}));
  const link=document.createElement('a');
  link.href=url;link.download=file;link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
$('download').onclick=()=>download('clean-inventory.csv',Stock.cleaned(rows));
$('download-log').onclick=()=>download('inventory-change-log.csv',Stock.changelog(log));
loadSample();
