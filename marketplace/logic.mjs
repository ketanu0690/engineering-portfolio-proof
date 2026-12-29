const omit = new Set(['the','a','an','is','are','can','what','when','which','how','should','i','of','to','in','for','do','does','be','my','we','need','about','this','and','or','a','our','on','it']);

export function words(text) {
  return (text.normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [])
    .filter((word) => !omit.has(word))
    .map((word) => word.length > 4 && word.endsWith('s') ? word.slice(0,-1) : word);
}

export function passagesFor(title,text,source='Local file') {
  return text.split(/\r?\n\s*\r?\n/).flatMap((paragraph) => {
    const body=paragraph.trim();
    if (!body) return [];
    return body.match(/[\s\S]{1,720}(?:\s|$)|[\s\S]{1,720}/g).map((block) => block.trim()).filter(Boolean);
  }).map((text,index)=>({title,source,number:index+1,text}));
}

export function findSource(question,passages) {
  const terms=[...new Set(words(question))];
  if (!terms.length) return null;
  const indexed=passages.map((passage)=>({passage,terms:new Set(words(passage.text))}));
  const frequencies=new Map(terms.map((term)=>[term,indexed.reduce((count,item)=>count+Number(item.terms.has(term)),0)]));
  const results=indexed.map(({passage,terms:documentTerms})=>{
    const hits=terms.filter((term)=>documentTerms.has(term));
    return {passage,hits,score:hits.reduce((score,term)=>score+1+Math.log((indexed.length+1)/(1+frequencies.get(term))),0)};
  }).filter(({hits})=>hits.length>=Math.max(Math.min(2,terms.length),Math.ceil(terms.length*.35)))
    .sort((left,right)=>right.score-left.score);
  return results[0] ?? null;
}

export const supportSamples=[
  {id:'T-214',order:'SO-104',subject:'Charged twice for one order',message:'My card shows two charges for order SO-104. Can you refund the second charge?',payment:'One settled payment and one pending authorization'},
  {id:'T-215',order:'SO-105',subject:'Parcel has not arrived',message:'My shipment was expected yesterday. The parcel has not arrived.',payment:'Payment settled'},
  {id:'T-216',order:'SO-106',subject:'Please cancel the order',message:'I ordered the wrong size. Can you cancel it before the shipment?',payment:'Payment settled'},
];

export function suggestTicket(ticket) {
  const term=ticket.message.toLowerCase();
  if (/refund|charge|payment/.test(term)) return {
    type:'Billing',priority:'Review today',action:'Review payment evidence',
    reply:'I’ll check the payment records for '+ticket.order+' and confirm whether a refund is needed.',
  };
  if (/cancel|return/.test(term)) return {
    type:'Order change',priority:'Review today',action:'Review cancellation',
    reply:'I’ll check the fulfilment status for '+ticket.order+' before confirming any cancellation.',
  };
  return {type:'Delivery',priority:'Standard',action:'Review shipment status',
    reply:'I’ll check the shipment record for '+ticket.order+' and share the next update.'};
}

export function reviewTicket(reviews,ticket,suggestion,reply,decision) {
  if (!new Set(['approved','rejected']).has(decision)) throw new Error('Choose approve or reject.');
  if (!reply.trim()) throw new Error('Write a draft reply before reviewing it.');
  if (reviews.some((entry)=>entry.id===ticket.id)) throw new Error('This sample ticket already has a decision.');
  return [...reviews,{id:ticket.id,decision,action:suggestion.action,reply:reply.trim()}];
}

export const eventSample={event:'payment.captured',payload:{payment:{entity:{
  id:'pay_demo_17',order_id:'order_demo_42',amount:20000,currency:'INR',status:'captured',
}}}};
export const sampleOrder={id:'order_demo_42',amount:20000,currency:'INR',status:'pending',paymentId:null};
const eventIdForSample='evt_demo_001';
const sampleSecret='public-fixture-key-used-only-for-synthetic-events';
function decodeHex(hex) {
  if (!/^[0-9a-f]{64}$/i.test(hex)) return null;
  return Uint8Array.from(hex.match(/../g), (byte)=>Number.parseInt(byte,16));
}
export async function webhookKey(secret) {
  return crypto.subtle.importKey('raw',new TextEncoder().encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
}

export function paymentLedger(order=sampleOrder) {
  return {order:{...order},events:new Set(),writes:0,log:[]};
}

export async function receivePayment(ledger,{eventId,raw,signature},key) {
  function record(outcome,http,message) {
    const result={outcome,http,message,eventId,orderStatus:ledger.order.status,writes:ledger.writes};
    ledger.log.push(result);
    return result;
  }
  const bytes=new TextEncoder().encode(raw);
  const hash=decodeHex(signature);
  if (!hash || !await crypto.subtle.verify('HMAC',key,hash,bytes)) {
    return record('Rejected',401,'The signature did not match the original request body.');
  }
  if (typeof eventId!=='string' || !eventId || eventId.length>128) return record('Rejected',400,'Missing or invalid event ID.');
  if (ledger.events.has(eventId)) return record('Duplicate',200,'This event ID was already recorded. No order update.');
  let event;
  try {event=JSON.parse(raw);}
  catch {return record('Rejected',400,'Verified request body is not valid JSON.');}
  const payment=event?.payload?.payment?.entity;
  if (event?.event!=='payment.captured' || payment?.status!=='captured') {
    return record('Ignored',200,'This event does not report a captured payment.');
  }
  if (!payment.id || payment.order_id!==ledger.order.id || payment.amount!==ledger.order.amount || payment.currency!==ledger.order.currency) {
    return record('Rejected',422,'Payment details do not match the order.');
  }
  if (ledger.order.paymentId && ledger.order.paymentId!==payment.id) {
    return record('Review',409,'The order already has a different captured payment.');
  }
  ledger.events.add(eventId);
  if (ledger.order.status==='paid') return record('Already paid',200,'The same payment is already recorded.');
  ledger.order={...ledger.order,status:'paid',paymentId:payment.id};
  ledger.writes+=1;
  return record('Applied',200,'Signature and order matched. Recorded one state change.');
}

export async function fixtureDelivery(ledger,mode) {
  const key=await webhookKey(sampleSecret);
  const raw=JSON.stringify(eventSample);
  const signature=new Uint8Array(await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(raw)));
  const hex=Array.from(signature,(byte)=>byte.toString(16).padStart(2,'0')).join('');
  return receivePayment(ledger,{eventId:eventIdForSample,raw:mode==='tampered'?raw.replace('20000','10000'):raw,signature:hex},key);
}

export const metrics=['views','downloads','plays'];
export function parseMetricsCsv(input) {
  const text=input.replace(/^\uFEFF/,'').trim();
  if (!text) throw new Error('Choose a CSV with date, project, views, downloads, plays columns.');
  const rows=[];
  let fields=[], field='', quoted=false;
  for (let index=0; index<text.length;index++) {
    const char=text[index];
    if (quoted) {
      if (char==='"' && text[index+1]==='"') {field+='"';index++;}
      else if (char==='"') quoted=false;
      else field+=char;
    } else if (char==='"' && !field) quoted=true;
    else if (char===',') {fields.push(field.trim());field='';}
    else if (char==='\n' || char==='\r') {
      if (char==='\r' && text[index+1]==='\n') index++;
      fields.push(field.trim());
      if (fields.some(Boolean)) rows.push(fields);
      fields=[];field='';
    } else field+=char;
  }
  if (quoted) throw new Error('A quoted CSV field was not closed.');
  fields.push(field.trim());
  if (fields.some(Boolean)) rows.push(fields);
  const header=rows.shift().map((value)=>value.toLowerCase());
  const wanted=['date','project',...metrics];
  const positions=wanted.map((name)=>header.indexOf(name));
  if (positions.some((position)=>position===-1) || !rows.length) throw new Error('CSV needs date, project, views, downloads, and plays with at least one row.');
  return rows.map((row,index)=>{
    const [date,project,...values]=positions.map((position)=>row[position]);
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !project ||
      values.some((value)=>!value || !/^\d+$/.test(value) || !Number.isSafeInteger(Number(value)))) {
      throw new Error('Check the date, project and whole number metrics on row '+(index+2)+'.');
    }
    return {date,project,...Object.fromEntries(metrics.map((metric,i)=>[metric,Number(values[i])]))};
  });
}
export const sampleMetrics=parseMetricsCsv(`date,project,views,downloads,plays
2026-11-01,Monsoon Tactics,220,24,72
2026-11-03,Paper Pilot,140,11,52
2026-11-06,Monsoon Tactics,180,15,45
2026-11-10,Paper Pilot,310,27,88
2026-12-02,Monsoon Tactics,410,41,121
2026-12-04,Paper Pilot,260,18,104
2026-12-12,Monsoon Tactics,520,38,168
2026-12-18,Paper Pilot,301,29,109`);

export function filterMetrics(rows,{project='',month=''}={}) {
  return rows.filter((row)=>(!project||row.project===project)&&(!month||row.date.startsWith(month)));
}
export function totalMetrics(rows) {
  return Object.fromEntries(metrics.map((metric)=>[metric,rows.reduce((sum,row)=>sum+row[metric],0)]));
}
function csvCell(value) {
  const text=String(value);
  const safe=/^[=+\-@\t\r]/.test(text)?"'"+text:text;
  return '"'+safe.replaceAll('"','""')+'"';
}
export function exportMetrics(rows,columns=metrics) {
  const fields=['date','project',...columns];
  return [fields.join(','),...rows.map((row)=>fields.map((field)=>csvCell(row[field])).join(','))].join('\n')+'\n';
}
