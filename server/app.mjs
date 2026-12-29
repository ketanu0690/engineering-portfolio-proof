import express from 'express';
import { readFileSync } from 'node:fs';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { answerFromPassages } from './search.mjs';
import { createWorkflowServer, toolNames } from './tools.mjs';

const drawings = JSON.parse(readFileSync(new URL('../dotnet-api/drawings.json', import.meta.url), 'utf8'));

async function callTool(name, args) {
  const server = createWorkflowServer();
  const client = new Client({ name: 'portfolio-web', version: '1.0.0' });
  const [consumer, provider] = InMemoryTransport.createLinkedPair();
  try {
    await server.connect(provider);
    await client.connect(consumer);
    return await client.callTool({ name, arguments: args });
  } finally {
    await Promise.allSettled([client.close(), server.close()]);
  }
}

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '8kb' }));
  app.get('/api/health', (_request, response) => response.json({ status: 'ok' }));
  app.get('/api/drawings', (_request, response) => response.json(drawings));
  app.post('/api/answer', (request, response) => {
    const question = request.body?.question;
    if (typeof question !== 'string' || !question.trim() || question.length > 500) {
      return response.status(400).json({ error: 'Enter a question of up to 500 characters.' });
    }
    response.json(answerFromPassages(question));
  });
  app.post('/api/tools/:name', async (request, response) => {
    const { name } = request.params;
    const { role, approved, title } = request.body ?? {};
    if (!toolNames.includes(name) || !['consultant', 'viewer'].includes(role)) {
      return response.status(400).json({ error: 'Choose a listed tool and a demo role.' });
    }
    if (name === 'draft_jira_item' && (
      typeof title !== 'string' || !title.trim() || title.length > 150
    )) {
      return response.status(400).json({ error: 'Enter a draft title of up to 150 characters.' });
    }
    const args = name === 'draft_jira_item' ? { role, approved: approved === true, title } : { role };
    const result = await callTool(name, args);
    if (!result.structuredContent) {
      return response.status(502).json({ error: 'No structured result from the tool.' });
    }
    response.status(result.isError ? 403 : 200).json(result.structuredContent);
  });
  app.use('/api', (_request, response) => response.status(404).json({ error: 'API route not found.' }));
  return app;
}
