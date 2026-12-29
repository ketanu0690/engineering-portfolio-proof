import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

const role = z.enum(['consultant', 'viewer']);
const toolResult = (result) => ({
  content: [{ type: 'text', text: JSON.stringify(result) }],
  structuredContent: result,
  isError: result.status === 'denied',
});

export const toolNames = [
  'get_teams_transcript', 'get_miro_notes', 'list_jira_items', 'draft_jira_item',
];

export function createWorkflowServer() {
  const server = new McpServer({ name: 'consultant-workflow-demo', version: '1.0.0' });

  for (const [name, title, detail] of [
    ['get_teams_transcript', 'Teams transcript',
      'Client: Review the drawing intake. Flag uploads without a revision number and show them in the review queue.'],
    ['get_miro_notes', 'Miro workshop notes',
      'Intake → extract drawing metadata → send missing revisions to the discipline lead.'],
    ['list_jira_items', 'Jira items',
      'DEMO-17 · Review intake checklist\nDEMO-23 · Assign missing-revision queue owner'],
  ]) {
    server.registerTool(name, {
      description: 'Read a fixture from the simulated ' + title + ' adapter.',
      inputSchema: { role },
      annotations: { readOnlyHint: true, openWorldHint: false },
    }, ({ role }) => toolResult({ tool: name, role, status: 'completed', title, detail }));
  }

  server.registerTool('draft_jira_item', {
    description: 'Preview a text draft in memory after an explicit consultant review.',
    inputSchema: { role, approved: z.boolean(), title: z.string().trim().min(1).max(150) },
    annotations: { readOnlyHint: true, openWorldHint: false },
  }, ({ role, approved, title }) => {
    const tool = 'draft_jira_item';
    if (role !== 'consultant' || !approved) {
      return toolResult({ tool, role, status: 'denied', title: 'Draft blocked',
        detail: 'Choose the consultant role and approve the draft to continue.' });
    }
    return toolResult({ tool, role, status: 'completed', title: 'Jira draft ready',
      detail: title + '\nAcceptance criterion: drawings without a revision appear in the review queue.' });
  });
  return server;
}
