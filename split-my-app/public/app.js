"use strict";
const $=id=>document.getElementById(id);
const sample=[
 "Trip: Goa weekend",
 "People: Ketan, Meera, Riya, Neha, Dev",
 "",
 "Ketan paid ₹1,500 for petrol by UPI, all five",
 "Neha paid ₹600 cash for toll, everyone",
 "Riya paid ₹900 for lunch, Ketan, Riya and Meera only",
 "Dev paid ₹400 for a souvenir, personal",
 "Meera sent ₹100 to Ketan",
 "Ketan paid ₹250 for water",
].join('\n');
const cache='split-my-app-notes-v1';
const format=new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',minimumFractionDigits:0,maximumFractionDigits:2});
const money=n=>format.format(n/100);
const html=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[ch]);
const key=s=>s.trim().toLocaleLowerCase('en-IN');
let currentBook=null;
let currentResult=null;
function names(text) {
 return text.split(/\s*(?:,|&|\band\b)\s*/i).map(s=>s.trim()).filter(Boolean);
}
function readAmount(text) {
 if(!/^(?:\d{1,9}|\d{1,2}(?:,\d{2})*,\d{3}|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(text))return 0;
 const [rupees,paise='']=text.replace(/,/g,'').split('.');
 const n=Number(rupees)*100+Number(paise.padEnd(2,'0'));
 return n>0&&n<=99999999999?n:0;
}
function parse(note){
 const rows=note.split(/\r?\n/).map((s,i)=>({text:s.trim(),line:i+1})).filter(r=>r.text);
 const candidate=rows.find(r=>/^people\s*:/i.test(r.text));
 const trip=rows.find(r=>/^trip\s*:/i.test(r.text))?.text.replace(/^trip\s*:\s*/i,'').slice(0,75)||'Trip notebook';
 const people=names(candidate?.text.replace(/^people\s*:\s*/i,'')||'');
 const byName=new Map(people.map((n,i)=>[key(n),i]));
 const peopleValid=people.length>=2&&people.length<=20&&byName.size===people.length&&people.every(n=>n.length<=36&&/^[\p{L}][\p{L} .'-]*$/u.test(n));
 const out={trip,people:peopleValid?people:[],shared:[],personal:[],transfers:[],review:[]};
 if(!peopleValid) {
  out.review.push({line:candidate?.line||null,text:candidate?.text||'',why:'Add two or more distinct names on a People line.'});
  return out;
 }
 const reject=(row,why)=>out.review.push({...row,why});
 const member=name=>byName.get(key(name));
 const scopeOf=(label,payer)=>{
  const scope=key(label||'').replace(/[.!]$/,'').replace(/^for\s+/,'').replace(/\s+only$/,'');
  if(/^(?:everyone|all|all of us|whole group)$/.test(scope))return people.map((_,i)=>i);
  const count=scope.match(/^all\s+(two|three|four|five|six|seven|eight|nine|ten|\d{1,2})$/);
  if(count) {
   const words=['','one','two','three','four','five','six','seven','eight','nine','ten'];
   const n=/^\d/.test(count[1])?Number(count[1]):words.indexOf(count[1]);
   return n===people.length?people.map((_,i)=>i):null;
  }
  if(/^(?:personal|just me|myself|me only|my own)$/.test(scope))return [payer];
  if(!scope)return null;
  const who=names(scope).map(member);
  return who.length>0&&who.every(i=>i!==undefined)?[...new Set(who)].sort((a,b)=>a-b):null;
 };
 const currency='(?:₹|Rs\\.?|INR)?\\s*([0-9][0-9,]*(?:\\.[0-9]{1,2})?)';
 const payment=new RegExp('^(.+?)\\s+(?:sent|repaid|transferred)\\s+'+currency+'\\s+to\\s+(.+?)\\s*\\.?$','i');
 const expense=new RegExp('^(.+?)\\s+(?:paid|spent)\\s+'+currency+'(?:\\s+(?:in\\s+)?(cash|upi|card))?\\s+(?:for|on)\\s+(.+)$','i');
 const compact=new RegExp('^(.+?)\\s+([^,]+?)\\s+'+currency+'\\s*,\\s*(.+)$','i');
 const commaStyle=new RegExp('^([^,]+),\\s*([^,]+),\\s*'+currency+'\\s*,\\s*(.+)$','i');
 const seen=new Set();
 for(const row of rows) {
  const line=row.text;
  if(/^(?:people|trip)\s*:/i.test(line))continue;
  const normalized=key(line).replace(/\s+/g,' ');
  if(seen.has(normalized)){reject(row,'This repeats an earlier note. Check whether it is a second payment.');continue;}
  seen.add(normalized);
  const pay=line.match(payment);
  if(pay) {
   const [,from,amount,to]=pay;
   const a=member(from),b=member(to),value=readAmount(amount);
   if(a===undefined||b===undefined||a===b||!value)reject(row,'Check the amount and the two people in this transfer.');
   else out.transfers.push({from:a,to:b,amount:value});
   continue;
  }
  const normal=line.match(expense);
  const short=line.match(commaStyle)||line.match(compact);
  if(!normal&&!short){reject(row,'Add who paid, the amount, and who shares it.');continue;}
  const rest=normal?normal[4].split(/,(.*)/s):[short[2],short[4]];
  let [label,scope]=rest;
  const payer=member(normal?normal[1]:short[1]);
  const amount=readAmount(normal?normal[2]:short[3]);
  const method=normal?(normal[3]||label.match(/\bby\s+(cash|upi|card)\s*$/i)?.[1]||''):'';
  label=label.replace(/\s+by\s+(cash|upi|card)\s*$/i,'').trim();
  if(payer===undefined||!amount||!label){reject(row,'Check the payer, label, and amount.');continue;}
  const share=scopeOf(scope,payer);
  if(!share){reject(row,'Say who shares this expense or label it personal.');continue;}
  if(share.length===1&&share[0]===payer)out.personal.push({label,payer,amount,method});
  else out.shared.push({label,payer,amount,method,share});
 }
 return out;
}
function calculate(book){
 const remaining=book.people.map(()=>0);
 let total=0;
 for(const {payer,amount,share} of book.shared) {
  total+=amount;
  remaining[payer]+=amount;
  share.forEach((person,i)=>{remaining[person]-=Math.floor(amount/share.length)+(i<amount%share.length?1:0);});
 }
 for(const {from,to,amount} of book.transfers){remaining[from]+=amount;remaining[to]-=amount;}
 const positive=remaining.map((v,i)=>[i,v]).filter(([,v])=>v>0);
 const negative=remaining.map((v,i)=>[i,-v]).filter(([,v])=>v>0);
 const moves=[];
 let d=0,c=0;
 while(d<negative.length&&c<positive.length) {
  const debtor=negative[d],creditor=positive[c];
  const amount=Math.min(debtor[1],creditor[1]);
  moves.push({from:debtor[0],to:creditor[0],amount});
  debtor[1]-=amount;
  creditor[1]-=amount;
  if(debtor[1]===0)d++;
  if(creditor[1]===0)c++;
 }
 return {total,remaining,moves};
}
function list(entries,fallback) {
 return entries.length?'<ul class="clear">'+entries.map(e=>'<li class="result-row"><div>'+html(e.title)+(e.detail?'<small>'+html(e.detail)+'</small>':'')+'</div>'+(e.amount===undefined?'':'<strong>'+money(e.amount)+'</strong>')+'</li>').join('')+'</ul>':'<p class="empty">'+html(fallback)+'</p>';
}
const section=(title,content)=>'<h2 class="section-title">'+title+'</h2>'+content;
function render(){
 const book=parse($('notes').value);
 const result=calculate(book);
 currentBook=book;
 currentResult=result;
 const person=i=>book.people[i];
 const method=e=>e.method?' · '+e.method.toUpperCase():'';
 document.querySelector('h1').textContent=book.trip;
 $('people').innerHTML=section('People','<div class="people">'+book.people.map(n=>'<span class="badge">'+html(n)+'</span>').join('')+'</div><p class="sub muted">Shared expenses</p><strong class="metric">'+money(result.total)+'</strong>');
 $('settlement').innerHTML=section('Who owes whom',(book.review.length?'<p class="muted">Provisional until you check the notes below.</p>':'')+list(result.moves.map(m=>({title:person(m.from)+' → '+person(m.to),amount:m.amount})), 'No transfers to settle from these notes.'));
 $('review').hidden=book.review.length===0;
 $('review').innerHTML=section('Check these notes','<ul class="clear">'+book.review.map(r=>'<li class="result-row"><div>'+
   (r.line?'<button class="review-link" data-line="'+r.line+'">Line '+r.line+' · '+html(r.text)+'</button>':'')+
   '<small>'+html(r.why)+'</small></div></li>').join('')+'</ul>');
 $('groups').innerHTML=section('Shared expenses',list(book.shared.map(e=>({title:e.label,detail:person(e.payer)+' paid'+method(e)+' · '+e.share.map(person).join(', '),amount:e.amount})),'No confirmed shared expenses.'));
 $('private').innerHTML=section('Personal purchases',list(book.personal.map(e=>({title:e.label,detail:person(e.payer)+' · Kept out of the group bill',amount:e.amount})),'No personal purchases recorded.'));
 $('transfers').innerHTML=section('Transfers already made',list(book.transfers.map(e=>({title:person(e.from)+' sent money to '+person(e.to),amount:e.amount})),'No repayments recorded.'));
 $('balances').innerHTML=section('Person balances',list(result.remaining.map((amount,i)=>({title:person(i),detail:amount>0?'Gets back':amount<0?'Still owes':'Settled',amount:Math.abs(amount)})),'Add people in the notebook to see balances.'));
 $('notice').textContent=book.shared.length+' shared expenses, '+book.personal.length+' personal purchases, '+book.review.length+' notes to check.';
}
function tab(view,focus=false){
 const split=view==='split';
 if(split)render();
 $('notesView').hidden=split;
 $('splitView').hidden=!split;
 $('splitTab').setAttribute('aria-pressed',String(split));
 $('notesTab').setAttribute('aria-pressed',String(!split));
 if(focus)(split?$('splitTab'):$('notesTab')).focus();
}
function save(){try{localStorage.setItem(cache,$('notes').value);}catch{}}
function addNote(line) {
 const input=$('notes');
 const next=input.value.trimEnd()+(input.value.trim() ? '\n' : '')+line.trim();
 if(next.length>input.maxLength){$('captureStatus').textContent='The notebook has reached its text limit.';return false;}
 input.value=next;save();input.focus();input.setSelectionRange(next.length,next.length);
 input.scrollTop=input.scrollHeight;
 return true;
}
const numberWords={
 zero:0,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,
 thirteen:13,fourteen:14,fifteen:15,sixteen:16,seventeen:17,eighteen:18,nineteen:19,
 twenty:20,thirty:30,forty:40,fifty:50,sixty:60,seventy:70,eighty:80,ninety:90
};
function spokenNumbers(text) {
 const words=Object.keys(numberWords).join('|')+'|hundred|thousand|and';
 const amount=new RegExp('\\b(paid|spent|sent|repaid|transferred)\\s+((?:(?:'+words+')[ -]+)*(?:'+words+'))\\b(?:\\s+rupees)?','gi');
 return text.replace(amount,(_,verb,speech)=>{
  let value=0, chunk=0;
  for(const word of speech.toLowerCase().split(/[ -]+/)) {
   if(word==='thousand') {value+=(chunk||1)*1000;chunk=0;}
   else if(word==='hundred') chunk=(chunk||1)*100;
   else if(word!=='and') chunk+=numberWords[word]??0;
  }
  return verb+' ₹'+(value+chunk);
 }).replace(/\brupees?\b(?=\s+(?:for|on|in|cash|upi|to)\b)/gi,'')
   .replace(/\s+(and\s+)?(everyone|all of us|all (?:two|three|four|five|six|seven|eight|nine|ten)|whole group|personal)([.!]?)$/i, ', $2$3');
}
function startDictation() {
 const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
 const status=$('captureStatus');
 if(!Recognition){status.textContent='Dictation is unavailable in this browser. You can use your keyboard’s dictation or type instead.';return;}
 const recognition=new Recognition();
 recognition.lang='en-IN';
 recognition.interimResults=false;
 recognition.maxAlternatives=1;
 recognition.onresult=event=>{
  const transcript=Array.from(event.results,r=>r[0].transcript).join(' ');
  if(addNote(spokenNumbers(transcript)))status.textContent='Dictation added. Check the words and amount before splitting.';
 };
 recognition.onerror=()=>{status.textContent='Dictation could not start or finish. Check microphone access or type your note.';};
 recognition.onend=()=>{$('dictate').disabled=false;};
 try {recognition.start();$('dictate').disabled=true;status.textContent='Listening…';}
 catch {status.textContent='Microphone access is unavailable here. You can type into the notebook.';}
}
function summaryText(book,result) {
 const lines=[book.trip,'Shared expenses: '+money(result.total)];
 if(book.review.length)lines.push('Provisional · '+book.review.length+' note(s) still need review.');
 for(const e of book.shared)lines.push(e.label+': '+money(e.amount)+' · paid by '+book.people[e.payer]+' · '+e.share.map(i=>book.people[i]).join(', '));
 if(result.moves.length)lines.push('Suggested payments');
 for(const m of result.moves)lines.push(book.people[m.from]+' → '+book.people[m.to]+' '+money(m.amount));
 return lines.join('\n');
}
$('copySplit').onclick=async()=>{
 const value=summaryText(currentBook,currentResult);
 try { await navigator.clipboard.writeText(value); $('copyStatus').textContent='Group summary copied.'; }
 catch {const field=$('copyBackup');field.hidden=false;field.value=value;field.focus();field.select();$('copyStatus').textContent='Copy the selected summary.';}
};
$('review').onclick=event=>{
 const button=event.target.closest('[data-line]');
 if(!button)return;
 const line=Number(button.dataset.line);
 tab('notes');
 const input=$('notes'), lines=input.value.split('\n');
 const start=lines.slice(0,line-1).reduce((sum,value)=>sum+value.length+1,0);
 input.focus();input.setSelectionRange(start,start+lines[line-1].length);
};
$('dictate').onclick=startDictation;
const useBrowserOcr = location.protocol === 'https:' && !['localhost','127.0.0.1','[::1]'].includes(location.hostname);
let ocrLoading;
function loadBrowserOcr() {
 if(window.Tesseract?.createWorker)return Promise.resolve(window.Tesseract);
 if(!ocrLoading)ocrLoading=new Promise((resolve,reject)=>{
  const script=document.createElement('script');
  script.src='https://cdn.jsdelivr.net/npm/tesseract.js@6.0.1/dist/tesseract.min.js';
  const failed=()=>{
   clearTimeout(timer);
   script.remove();
   reject(new Error('The receipt reader could not load. You can still type the receipt into your notes.'));
  };
  const timer=setTimeout(failed,15000);
  script.onload=()=>{
   clearTimeout(timer);
   if(window.Tesseract?.createWorker)resolve(window.Tesseract);
   else failed();
  };
  script.onerror=failed;
  document.head.append(script);
 }).catch(error=>{ocrLoading=null;throw error;});
 return ocrLoading;
}
function totalFromText(text) {
 const matches=[...text.matchAll(/^\s*(?:grand\s+total|total|amount\s+paid|total\s+due|net\s+payable)\s*[:=-]?\s*(?:(?:₹|INR|RS\.?)\s*)?([\d,]+(?:\.\d{1,2})?)\s*$/gim)];
 return matches.length?readAmount(matches.at(-1)[1]):null;
}
async function extractOnDevice(image) {
 const engine=await loadBrowserOcr();
 const worker=await engine.createWorker('eng',1,{corePath:'https://cdn.jsdelivr.net/npm/tesseract.js-core@6.0.0'});
 try {
  await worker.setParameters({tessedit_pageseg_mode:'6'});
  const result=await worker.recognize(image);
  const text=result.data.text.trim();
  if(!text)throw new Error('No readable text was found. Try a clear, cropped photo.');
  return {text,amount:totalFromText(text)};
 } finally {await worker.terminate();}
}
async function extractOnLocalServer(image) {
 const response=await fetch('./api/receipt',{method:'POST',headers:{'Content-Type':image.type},body:image});
 const data=await response.json();
 if(!response.ok)throw new Error(data.error||'Receipt reading is unavailable.');
 return data;
}
$('receipt').onclick=()=>{
 $('receiptStatus').textContent=location.protocol==='file:'?'Receipt photo reading uses the local server included in the source ZIP.':useBrowserOcr?'Choose a receipt photo up to 5 MB. Your browser reads it on this device.':'Choose a JPG, PNG, or WebP up to 5 MB. Text is extracted on the local server.';
 $('extractReceipt').disabled=location.protocol==='file:';
 $('receiptResult').hidden=true;
 $('receiptForm').reset();
 $('receiptDialog').showModal();
};
$('closeReceipt').onclick=()=>$('receiptDialog').close();
$('receiptForm').onsubmit=async event=>{
 event.preventDefault();
 const image=$('receiptImage').files[0];
 if(!image||image.size>5*1024*1024){$('receiptStatus').textContent='Choose a supported image up to 5 MB.';return;}
 $('extractReceipt').disabled=true;
 $('receiptResult').hidden=true;
 $('receiptStatus').textContent='Reading your photo…';
 try {
  const data=await (useBrowserOcr?extractOnDevice(image):extractOnLocalServer(image));
  $('receiptText').value=data.text;
  $('receiptDraft').value='[payer] paid '+(data.amount?money(data.amount):'[amount]')+' for receipt';
  $('receiptResult').hidden=false;
  $('receiptStatus').textContent='Check the amount, fill in who paid, and add who shares it.';
 } catch(error) {
  $('receiptStatus').textContent=error instanceof SyntaxError?'Start the local demo server to read a receipt.':error.message;
 } finally {$('extractReceipt').disabled=false;}
};
$('insertReceipt').onclick=()=>{
 const draft=$('receiptDraft').value.trim();
 if(!draft||draft.includes('[payer]')||draft.includes('[amount]')){$('receiptStatus').textContent='Fill in the payer and amount before adding the note.';return;}
 $('receiptDialog').close();
 if(addNote(draft))$('captureStatus').textContent='Receipt note added. Check it in Split.';
};
try{$('notes').value=localStorage.getItem(cache)??sample;}catch{$('notes').value=sample;}
$('sample').onclick=()=>{if($('notes').value.trim()&&$('notes').value!==sample&&!confirm('Replace the current notes with the example?'))return;$('notes').value=sample;save();render();$('notes').focus();};
$('notes').addEventListener('input',save);
$('splitTab').onclick=()=>tab('split');
$('showSplit').onclick=()=>tab('split',true);
$('notesTab').onclick=()=>tab('notes');
render();
