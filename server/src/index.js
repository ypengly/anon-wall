import 'dotenv/config';
import express from 'express';
import http from 'http';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { Server } from 'socket.io';
import roomRoutes from './routes/rooms.js';
import { attachSockets } from './socket/index.js';
import { initStore } from './services/store.js';

const origin = process.env.CLIENT_ORIGIN || '*';
const app = express();
app.disable('x-powered-by');
app.use(cors({ origin }));
app.use(express.json({ limit: '10kb' }));
app.get('/api/health', (_, res) => res.json({ ok: true }));
app.use('/api/rooms', roomRoutes);

// Serve built client in production (single-service deploy)
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../client/dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get('*', (_, res) => res.sendFile(path.join(dist, 'index.html')));
}

const server = http.createServer(app);
const io = new Server(server, { cors: { origin }, maxHttpBufferSize: 2e4 });
attachSockets(io);

await initStore();
const port = process.env.PORT || 4000;
server.listen(port, '0.0.0.0', () => console.log(`ANON WALL server on :${port}`));
