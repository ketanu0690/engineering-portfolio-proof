import express from 'express';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.mjs';

const app = createApp();
const build = fileURLToPath(new URL('../dist/', import.meta.url));
app.use(express.static(build));
const port = Number(process.env.PORT ?? 5173);
app.listen(port, process.env.HOST ?? '127.0.0.1', () => console.log('Demo: http://localhost:' + port));
