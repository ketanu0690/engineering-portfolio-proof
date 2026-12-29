import { createServer } from 'vite';
import { createApp } from './app.mjs';

const app = createApp();
const vite = await createServer({ server: { middlewareMode: true }, appType: 'spa' });
app.use(vite.middlewares);
const port = Number(process.env.PORT ?? 5173);
app.listen(port, '127.0.0.1', () => console.log('Demo: http://localhost:' + port));
