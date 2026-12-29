import React, { useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { opportunities } from './briefs.mjs';
import { passagesFor, findSource, supportSamples, suggestTicket, reviewTicket, paymentLedger,
  fixtureDelivery, parseMetricsCsv, metrics, sampleMetrics, filterMetrics, totalMetrics, exportMetrics } from './logic.mjs';
import './style.css';

const labels={views:'Views',downloads:'Downloads',plays:'Browser plays'};
const artwork=import.meta.glob('./assets/*.jpg',{eager:true,query:'?url',import:'default'});
const clips=import.meta.glob('./assets/*.mp4',{eager:true,query:'?url',import:'default'});
const initialDocs=[
  ...passagesFor('Mechanical maintenance manual','## AHU 3 filters\nInspect the pre-filter monthly. Replace AHU 3 filters every 90 days. Log the replacement in the maintenance register.\n\n## Emergency isolation\nSwitch off the unit at the isolator before opening the fan access panel.','Sample library'),
  ...passagesFor('Site visitor policy','## Guest access\nThe host must collect each guest badge at departure. Guest badges expire at 18:00 on the issued date.','Sample library'),
];
const number=(value)=>value.toLocaleString('en-IN');
const clipNames={docs:'Freelancer-Document-Search',support:'Upwork-Support-Review',payments:'Razorpay-Webhook-Retry',dashboard:'Itch-IO-Browser-Plays'};

function Result({children,title}) {
  return <section className="result" aria-label={title}><h3>{title}</h3>{children}</section>;
}

function Documents() {
  const [question,setQuestion]=useState('When should AHU 3 filters be replaced?');
  const [passages,setPassages]=useState(initialDocs);
  const [answer,setAnswer]=useState(undefined);
  const [message,setMessage]=useState('');
  const [sourceOpen,setSourceOpen]=useState(false);
  const [loading,setLoading]=useState(false);
  async function addFile(event) {
    const file=event.target.files[0];
    if (!file) return;
    setLoading(true);
    try {
      if (!/\.(txt|md)$/i.test(file.name) || file.size>1024*1024) throw new Error('Choose a TXT or Markdown file up to 1 MB.');
      const added=passagesFor(file.name,await file.text());
      if (!added.length) throw new Error('The file needs some readable text.');
      setPassages((existing)=>[...existing.filter((passage)=>passage.title!==file.name),...added]);
      setMessage(added.length+' passages loaded locally.');
      setAnswer(undefined);
      setSourceOpen(false);
    } catch (error) {setMessage(error.message);}
    finally {setLoading(false);event.target.value='';}
  }
  return <div className="columns">
    <form className="panel" onSubmit={(event)=>{event.preventDefault();setAnswer(findSource(question,passages));setSourceOpen(false);}}>
      <h3>Search the documents</h3>
      <label>Question<input value={question} onChange={(event)=>setQuestion(event.target.value)} maxLength={300} required /></label>
      <div className="actions">
        <button type="submit">Find the source</button>
        <button className="secondary" type="button" onClick={()=>{setQuestion('What is the payroll tax for Mars?');setAnswer(undefined);setSourceOpen(false);}}>Use an unanswered question</button>
      </div>
      <label>Add a local TXT or Markdown file<input type="file" accept=".txt,.md" onChange={addFile} disabled={loading}/></label>
      <p className="status" role="status">{message || passages.length+' sample and uploaded passages available.'}</p>
    </form>
    <Result title="Document evidence">
      {answer===undefined && <p>Search for an answer to see the cited passage.</p>}
      {answer===null && <p role="status">No supporting passage found.</p>}
      {answer && <>
        <p>{answer.passage.text.replace(/^#+[^\n]+\n/,'')}</p>
        <button className="secondary" onClick={()=>setSourceOpen((open)=>!open)}>{sourceOpen?'Hide cited passage':'Open cited passage'}</button>
        <p className="status">{answer.passage.title} · Passage {answer.passage.number}</p>
        {sourceOpen && <blockquote><strong>{answer.passage.title}</strong><pre>{answer.passage.text}</pre><small>{answer.passage.source}</small></blockquote>}
      </>}
    </Result>
  </div>;
}

function Support() {
  const [selected,setSelected]=useState(supportSamples[0].id);
  const [proposal,setProposal]=useState(null);
  const [reply,setReply]=useState('');
  const [ledger,setLedger]=useState([]);
  const ticket=supportSamples.find((entry)=>entry.id===selected);
  const decision=ledger.find((entry)=>entry.id===ticket.id);
  function draft() {
    const generated=suggestTicket(ticket);
    setProposal(generated);setReply(generated.reply);
  }
  return <div className="columns">
    <section className="panel" aria-label="Support ticket">
      <h3>Investigate a ticket</h3>
      <label>Sample ticket<select value={selected} onChange={(event)=>{setSelected(event.target.value);setProposal(null);setReply('');}}>
        {supportSamples.map((entry)=><option key={entry.id} value={entry.id}>{entry.subject}</option>)}
      </select></label>
      <p>{ticket.message}</p><dl><dt>Sandbox order</dt><dd>{ticket.order}</dd><dt>Payment evidence</dt><dd>{ticket.payment}</dd></dl>
      <button onClick={draft} disabled={Boolean(decision)}>Draft a reply</button>
    </section>
    <Result title="Review queue">
      {decision && <div className="notice" role="status"><strong>{decision.decision==='approved'?'Approved in sandbox':'Rejected by reviewer'}</strong><p>{decision.reply}</p></div>}
      {!decision && !proposal && <p>Draft a reply using the sample ticket and order record.</p>}
      {!decision && proposal && <div>
        <p>{proposal.type} · {proposal.priority}</p>
        <p><strong>{proposal.action}</strong></p>
        <label>Editable reply<textarea value={reply} onChange={(event)=>setReply(event.target.value)} rows={3}/></label>
        <div className="actions">
          <button onClick={()=>setLedger(reviewTicket(ledger,ticket,proposal,reply,'approved'))} disabled={!reply.trim()}>Approve draft</button>
          <button className="secondary" onClick={()=>setLedger(reviewTicket(ledger,ticket,proposal,reply,'rejected'))} disabled={!reply.trim()}>Reject draft</button>
        </div>
      </div>}
      <p className="status">No customer message is sent and no refund is issued.</p>
      {ledger.length>0 && <div className="audit"><h4>Decision log</h4>{ledger.map((entry)=><p key={entry.id}>{entry.id} · {entry.decision} · {entry.action}</p>)}</div>}
    </Result>
  </div>;
}

function Payments() {
  const ledger=useRef(paymentLedger());
  const [refresh,setRefresh]=useState(0);
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState('');
  const current=ledger.current;
  async function deliver(mode) {
    setBusy(true);
    try {await fixtureDelivery(ledger.current,mode);setNotice('');setRefresh((index)=>index+1);}
    catch {setNotice('Could not simulate the webhook. Open the lab on HTTPS or localhost.');}
    finally {setBusy(false);}
  }
  return <div className="columns">
    <section className="panel" aria-label="Payment scenario">
      <h3>Synthetic payment event</h3>
      <dl><dt>Order</dt><dd>{current.order.id}</dd><dt>Amount</dt><dd>₹200.00</dd></dl>
      <div className="actions stack">
        <button onClick={()=>deliver('valid')} disabled={busy}>Deliver signed capture</button>
        <button className="secondary" onClick={()=>deliver('duplicate')} disabled={busy||current.writes===0}>Replay same event</button>
        <button className="secondary" onClick={()=>deliver('tampered')} disabled={busy}>Send modified body</button>
        <button className="secondary" onClick={()=>{ledger.current=paymentLedger();setRefresh((index)=>index+1);setNotice('');}} disabled={busy}>Reset scenario</button>
      </div>
      <p role="status" className="status">{notice || 'No real checkout or merchant data.'}</p>
    </section>
    <Result title="Verified order ledger">
      <div className="kpis" key={refresh}><div><small>Order status</small><strong>{current.order.status==='paid'?'Paid':'Pending'}</strong></div>
      <div><small>State changes</small><strong>{current.writes}</strong></div></div>
      {current.log.length===0&&<p>Deliver an event to inspect the result.</p>}
      <div className="audit">{current.log.slice(-5).map((entry,i)=><div key={i}><strong>{entry.http} · {entry.outcome}</strong><p>{entry.message}</p></div>)}</div>
    </Result>
  </div>;
}

function Dashboard() {
  const [data,setData]=useState(sampleMetrics);
  const [project,setProject]=useState('');
  const [month,setMonth]=useState('');
  const [columns,setColumns]=useState(['views','downloads']);
  const [status,setStatus]=useState('');
  const projects=[...new Set(data.map((row)=>row.project))].sort();
  const months=[...new Set(data.map((row)=>row.date.slice(0,7)))].sort();
  const rows=filterMetrics(data,{project,month});
  const totals=totalMetrics(rows);
  const projectTotals=projects.map((name)=>({name,plays:totalMetrics(rows.filter((row)=>row.project===name)).plays}));
  const max=Math.max(1,...projectTotals.map(({plays})=>plays));
  async function load(event) {
    const file=event.target.files[0];
    if (!file) return;
    try {
      if (file.size>1024*1024) throw new Error('Choose a CSV up to 1 MB.');
      const imported=parseMetricsCsv(await file.text());
      setData(imported);setProject('');setMonth('');
      setStatus(imported.length+' rows loaded locally.');
    } catch (error) {setStatus(error.message);}
    finally {event.target.value='';}
  }
  function download() {
    const url=URL.createObjectURL(new Blob([exportMetrics(rows,columns)],{type:'text/csv'}));
    const link=document.createElement('a');link.href=url;link.download='filtered-metrics.csv';link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
    setStatus('Exported '+rows.length+' filtered rows.');
  }
  return <section className="panel" aria-label="Creator analytics">
    <h3>Compare project metrics</h3>
    <div className="filters">
      <label>Project<select value={project} onChange={(event)=>setProject(event.target.value)}><option value="">All projects</option>{projects.map((name)=><option key={name}>{name}</option>)}</select></label>
      <label>Month<select value={month} onChange={(event)=>setMonth(event.target.value)}><option value="">All months</option>{months.map((name)=><option key={name}>{name}</option>)}</select></label>
      <label>Upload normalized CSV<input type="file" accept=".csv,text/csv" onChange={load}/></label>
    </div>
    <fieldset><legend>Visible metrics</legend>{metrics.map((metric)=><label className="tick" key={metric}><input type="checkbox" checked={columns.includes(metric)} onChange={()=>setColumns((current)=>current.includes(metric)?current.length>1?current.filter((name)=>name!==metric):current:metrics.filter((name)=>name===metric||current.includes(name)))}/>{labels[metric]}</label>)}</fieldset>
    <div className="kpis">{columns.map((metric)=><div key={metric}><small>{labels[metric]}</small><strong>{number(totals[metric])}</strong></div>)}</div>
    {columns.includes('plays')&&<div className="chart" aria-label="Browser plays by project">{projectTotals.filter((item)=>item.plays>0).map((item)=><div key={item.name}><span>{item.name}</span><span className="bar" style={{width:(100*item.plays/max)+'%'}}/><strong>{number(item.plays)}</strong></div>)}</div>}
    <div className="table-wrap"><table><thead><tr><th>Date</th><th>Project</th>{columns.map((metric)=><th key={metric}>{labels[metric]}</th>)}</tr></thead><tbody>{rows.map((row,i)=><tr key={i}><td>{row.date}</td><td>{row.project}</td>{columns.map((metric)=><td key={metric}>{number(row[metric])}</td>)}</tr>)}</tbody></table></div>
    {rows.length===0&&<p>No rows match these filters.</p>}
    <div className="actions"><button onClick={download} disabled={rows.length===0}>Export filtered CSV</button><span className="status" role="status">{status}</span></div>
  </section>;
}

const views={docs:Documents,support:Support,payments:Payments,dashboard:Dashboard};

function App() {
  const requested=new URLSearchParams(location.search).get('brief');
  const [selected,setSelected]=useState(views[requested]?requested:'docs');
  const chosen=opportunities.find((entry)=>entry.id===selected);
  const View=views[selected];
  const video=clips['./assets/'+clipNames[selected]+'.mp4'];
  return <>
    <header><div className="wrap topline"><a href="/">Engineering Workbench</a><a href="https://github.com/ketanu0690/engineering-portfolio-proof/tree/main/marketplace">Source code</a></div></header>
    <main className="wrap">
      <div className="intro"><h1>Real briefs. Working demos.</h1><p>Public requests from Freelancer, Upwork and itch.io, built as independent portfolio demos with synthetic data.</p></div>
      <nav aria-label="Marketplace briefs" className="cards">{opportunities.map((entry)=><button key={entry.id} aria-pressed={selected===entry.id}
        onClick={()=>{setSelected(entry.id);history.replaceState(null,'','?brief='+entry.id);}}
        style={{'--shade':entry.color,'--art':'url('+artwork['./assets/'+entry.art]+')'}}>
        <small>{entry.platform}</small><strong>{entry.title}</strong><span>{entry.service}</span>
      </button>)}</nav>
      <article className="brief">
        <div className="brief-text"><div><h2>{chosen.title}</h2><p><strong>The problem.</strong> {chosen.problem}</p>
          <p><strong>The built slice.</strong> {chosen.proof}</p></div>
          <span className="badge">{chosen.sample}</span></div>
        <p className="sources">{chosen.links.map(([label,url])=><a key={url} href={url} target="_blank" rel="noreferrer">{label}</a>)}</p>
        <View key={selected}/>
        {video&&<details className="reel"><summary>Watch the 24-second case study</summary>
          <video controls preload="none" src={video} aria-label={chosen.title+' reel'}/></details>}
        <p className="contact">{chosen.cta} <a href="https://contra.com/ketan_upadhyay_ti47htye">Contact Ketan Upadhyay</a></p>
      </article>
    </main>
  </>;
}

createRoot(document.getElementById('root')).render(<App/>);
