import { once } from 'node:events';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.mjs';

test('web endpoints can retrieve a source, abstain, list drawing fixtures, and enforce draft review', async (context) => {
  const server = createApp().listen(0, '127.0.0.1');
  context.after(() => new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())));
  await once(server, 'listening');
  const url = 'http://127.0.0.1:' + server.address().port;
  const post = (route, body) => fetch(url + route, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });

  const answer = await (await post('/api/answer', { question: 'How much cable tray clearance is required?' })).json();
  assert.match(answer.answer, /150 mm/);
  assert.equal(answer.citations[0].id, 'spec-2');
  assert.deepEqual((await (await post('/api/answer', { question: 'Which router uses BGP?' })).json()).citations, []);
  assert.equal((await post('/api/answer', { question: '   ' })).status, 400);
  const drawings = await (await fetch(url + '/api/drawings')).json();
  assert.ok(drawings.some((drawing) => drawing.status === 'review'));

  const route = '/api/tools/draft_jira_item';
  const draft = { role: 'consultant', title: 'Review missing revisions', approved: false };
  assert.equal((await post(route, draft)).status, 403);
  assert.equal((await post(route, { ...draft, role: 'viewer', approved: true })).status, 403);
  const accepted = await post(route, { ...draft, approved: true });
  assert.equal(accepted.status, 200);
  assert.equal((await accepted.json()).status, 'completed');
});

test('a separate MCP client discovers the tools and reads a Jira fixture over stdio', async (context) => {
  const client = new Client({ name: 'verification-client', version: '1.0.0' });
  context.after(() => client.close());
  await client.connect(new StdioClientTransport({
    command: process.execPath,
    args: [fileURLToPath(new URL('./stdio.mjs', import.meta.url))],
  }));
  const { tools } = await client.listTools();
  assert.equal(tools.length, 4);
  const result = await client.callTool({ name: 'list_jira_items', arguments: { role: 'viewer' } });
  assert.match(result.structuredContent.detail, /DEMO-17/);
});
