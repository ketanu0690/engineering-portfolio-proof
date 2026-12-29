import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Background, Controls, ReactFlow, useNodesState } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import './style.css';

const views = [
  { id: 'workflow', label: 'Consultant workflow' },
  { id: 'documents', label: 'Document Q&A' },
  { id: 'analytics', label: 'Drawing analytics' },
];

const workflow = [
  { id: 'teams', name: 'Teams transcript', caption: 'Read call notes', tool: 'get_teams_transcript' },
  { id: 'miro', name: 'Miro notes', caption: 'Read workshop notes', tool: 'get_miro_notes' },
  { id: 'jira', name: 'Jira items', caption: 'Inspect work items', tool: 'list_jira_items' },
  { id: 'draft', name: 'Jira draft', caption: 'Review before drafting', tool: 'draft_jira_item' },
];

const nodes = workflow.map((step, index) => ({
  id: step.id,
  position: { x: 175 * index, y: index % 2 === 0 ? 20 : 92 },
  data: { label: <><strong>{step.name}</strong><small>{step.caption}</small></> },
  sourcePosition: 'right',
  targetPosition: 'left',
  className: 'step-node',
}));
const edges = workflow.slice(1).map((step, index) => ({
  id: step.id, source: workflow[index].id, target: step.id, type: 'smoothstep',
}));

async function request(path, data) {
  const options = data && {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  };
  const response = await fetch(path, options);
  const result = await response.json();
  if (!response.ok && result.status !== 'denied') throw new Error(result.error || 'Request failed.');
  return result;
}

function SectionHeading({ title, description }) {
  return <header className="section-heading"><h1>{title}</h1><p>{description}</p></header>;
}

function Workflow() {
  const [graphNodes, , onNodesChange] = useNodesState(nodes);
  const [selected, setSelected] = useState('jira');
  const [role, setRole] = useState('consultant');
  const [title, setTitle] = useState('Flag drawings with a missing revision');
  const [approved, setApproved] = useState(false);
  const [audit, setAudit] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const step = workflow.find(({ id }) => id === selected);
  const result = audit.find((entry) => entry.tool === step.tool);

  async function runTool() {
    setBusy(true);
    setError('');
    try {
      const run = await request('/api/tools/' + step.tool, { role, title, approved });
      setAudit((current) => [{ ...run, id: crypto.randomUUID() }, ...current]);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
      setApproved(false);
    }
  }

  return <>
    <SectionHeading title="Client call workspace" description="Inspect workshop inputs and review a draft work item from a single canvas." />
    <div className="split">
      <section className="panel canvas-panel" aria-label="Consultant workflow canvas">
        <div className="panel-heading"><h2>Workflow canvas</h2><span className="tag">Sample adapters</span></div>
        <div className="canvas">
          <ReactFlow
            nodes={graphNodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onNodeClick={(_event, node) => setSelected(node.id)}
            nodesConnectable={false}
            deleteKeyCode={null}
            fitView
            fitViewOptions={{ padding: 0.18 }}
            minZoom={0.25}
            proOptions={{ hideAttribution: true }}
          >
            <Background gap={19} color="#bac9be" />
            <Controls showInteractive={false} />
          </ReactFlow>
        </div>
        <div className="step-links" aria-label="Workflow steps">
          {workflow.map((item) => <button key={item.id} aria-pressed={item.id === selected}
            onClick={() => setSelected(item.id)}>{item.name}</button>)}
        </div>
      </section>
      <section className="panel inspector" aria-label="Tool inspector">
        <div className="panel-heading"><h2>{step.name}</h2><span className="tag">MCP</span></div>
        <label className="field">Demo role
          <select value={role} onChange={(event) => { setRole(event.target.value); setApproved(false); }} disabled={busy}>
            <option value="consultant">Consultant</option><option value="viewer">Viewer</option>
          </select>
        </label>
        {selected === 'draft' && <>
          <label className="field">Work item title
            <input value={title} onChange={(event) => { setTitle(event.target.value); setApproved(false); }} maxLength={150} />
          </label>
          <label className="check"><input type="checkbox" checked={approved}
            onChange={(event) => setApproved(event.target.checked)} /> I reviewed the draft title</label>
        </>}
        <button className="primary" onClick={runTool} disabled={busy}>{busy ? 'Running…' : selected === 'draft' ? 'Generate draft' : 'Run selected tool'}</button>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="result" aria-live="polite">
          {result ? <><strong>{result.title}</strong><p className="preserve">{result.detail}</p></> :
            <p>Run this step to see its result.</p>}
        </div>
      </section>
    </div>
    <section className="panel audit">
      <div className="panel-heading"><h2>Tool activity</h2><span className="tag">This page session</span></div>
      {audit.length ? <ul>{audit.map((entry) => <li key={entry.id}>
        <code>{entry.tool}</code><span>{entry.role}</span><strong className={entry.status === 'denied' ? 'error' : ''}>{entry.status}</strong>
      </li>)}</ul> : <p>Tool runs and blocked drafts appear here.</p>}
    </section>
  </>;
}

function Documents() {
  const [question, setQuestion] = useState('How much clearance is required above the cable tray?');
  const [answer, setAnswer] = useState(null);
  const [citation, setCitation] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setAnswer(null);
    setCitation(null);
    try {
      setAnswer(await request('/api/answer', { question }));
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return <>
    <SectionHeading title="Ask a drawing specification" description="Find the passage that supports an answer in the sample engineering documents." />
    <div className="split document-split">
      <section className="panel">
        <div className="panel-heading"><h2>Question and answer</h2><span className="tag">Extractive search</span></div>
        <form onSubmit={submit}>
          <label className="field">Question
            <textarea value={question} onChange={(event) => setQuestion(event.target.value)} rows={3} maxLength={500} required />
          </label>
          <button className="primary" type="submit" disabled={busy}>{busy ? 'Searching…' : 'Find answer'}</button>
        </form>
        {error && <p className="error" role="alert">{error}</p>}
        {answer && <div className="result" aria-live="polite">
          <h3>Answer</h3><p>{answer.answer}</p>
          {answer.citations.map((item) => <button className="source-link" key={item.id}
            onClick={() => setCitation(item)}>Source · p. {item.page} · {item.section}</button>)}
        </div>}
      </section>
      <section className="panel source-panel" aria-live="polite">
        <div className="panel-heading"><h2>Source passage</h2></div>
        {citation ? <>
          <p className="document-name">{citation.document}</p>
          <h3>{citation.section}</h3>
          <p>Page {citation.page}</p>
          <blockquote><mark>{citation.text}</mark></blockquote>
        </> : <p>Open a citation to view the passage here.</p>}
      </section>
    </div>
  </>;
}

function Analytics() {
  const [drawings, setDrawings] = useState(null);
  const [error, setError] = useState('');
  const [project, setProject] = useState('');
  const [status, setStatus] = useState('');
  useEffect(() => {
    let active = true;
    request('/api/drawings').then((rows) => { if (active) setDrawings(rows); })
      .catch((failure) => { if (active) setError(failure.message); });
    return () => { active = false; };
  }, []);

  const projects = [...new Set(drawings?.map((row) => row.project))].sort();
  const filtered = (drawings ?? []).filter((row) => (!project || row.project === project) && (!status || row.status === status));
  const parsed = filtered.filter((row) => row.status === 'parsed').length;
  const dates = [...new Set(drawings?.map((row) => row.date))].sort();
  const counts = dates.map((date) => filtered.filter((row) => row.date === date).length);
  const max = Math.max(1, ...counts);
  const shortDate = (date) => new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' })
    .format(new Date(date));

  return <>
    <SectionHeading title="Drawing extraction review" description="Check which sample drawings were parsed and which still need a reviewer." />
    <div className="filters">
      <label className="field">Project<select aria-label="Project" value={project} onChange={(event) => setProject(event.target.value)}>
        <option value="">All projects</option>{projects.map((name) => <option key={name}>{name}</option>)}
      </select></label>
      <label className="field">Status<select aria-label="Status" value={status} onChange={(event) => setStatus(event.target.value)}>
        <option value="">All statuses</option><option value="parsed">Parsed</option><option value="review">Needs review</option>
      </select></label>
    </div>
    {error && <p className="error" role="alert">{error}</p>}
    {!drawings && !error && <p role="status">Loading sample drawings…</p>}
    {drawings && <>
      <dl className="metrics">
        <div><dt>Drawings</dt><dd>{filtered.length}</dd></div>
        <div><dt>Parsed</dt><dd>{parsed}</dd></div>
        <div><dt>Needs review</dt><dd>{filtered.length - parsed}</dd></div>
      </dl>
      <section className="panel">
        <div className="panel-heading"><h2>Drawings by day</h2></div>
        <ol className="bars">{dates.map((date, index) => <li key={date}>
          <time dateTime={date}>{shortDate(date)}</time>
          <div className="bar-track"><span style={{ width: (counts[index] * 100 / max) + '%' }} /></div>
          <strong>{counts[index]}</strong>
        </li>)}</ol>
      </section>
      <section className="panel table-panel">
        <div className="panel-heading"><h2>Drawing register</h2></div>
        <div className="table-wrap"><table>
          <thead><tr><th scope="col">Drawing</th><th scope="col">Project</th><th scope="col">Sheet</th>
            <th scope="col">Date</th><th scope="col">Status</th><th scope="col">Fields</th></tr></thead>
          <tbody>{filtered.map((row) => <tr key={row.id}>
            <th scope="row">{row.id}</th><td>{row.project}</td><td>{row.sheet}</td>
            <td>{shortDate(row.date)}</td><td><span className={'tag ' + row.status}>
              {row.status === 'parsed' ? 'Parsed' : 'Needs review'}</span></td><td>{row.fields}</td>
          </tr>)}</tbody>
        </table></div>
        {!filtered.length && <p>No drawings match these filters.</p>}
      </section>
    </>}
  </>;
}

function App() {
  const [view, setView] = useState('workflow');
  return <>
    <header className="site-header"><div>
      <span className="brand">Engineering Workbench</span><a className="tag" href="/marketplace/">Real marketplace briefs</a>
    </div></header>
    <main>
      <nav aria-label="Demo views">{views.map(({ id, label }) => <button key={id}
        aria-current={view === id ? 'page' : undefined} onClick={() => setView(id)}>{label}</button>)}</nav>
      {view === 'workflow' && <Workflow />}
      {view === 'documents' && <Documents />}
      {view === 'analytics' && <Analytics />}
    </main>
  </>;
}

createRoot(document.getElementById('root')).render(<App />);
