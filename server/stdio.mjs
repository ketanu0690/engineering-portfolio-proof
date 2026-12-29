import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { createWorkflowServer } from './tools.mjs';

await createWorkflowServer().connect(new StdioServerTransport());
