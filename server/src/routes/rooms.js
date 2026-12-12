import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { createRoom, publicRoom, clean } from '../services/rooms.js';
import { store } from '../services/store.js';
const r = Router();
r.post('/', rateLimit({ windowMs: 60_000, limit: 10 }), async (req, res) => {
  const name = clean(req.body?.name, 60);
  if (!name) return res.status(400).json({ error: 'Room name is required' });
  res.status(201).json(await createRoom(name));
});
r.get('/:code', async (req, res) => {
  const room = await store.getRoom(String(req.params.code).toUpperCase());
  if (!room || room.closed) return res.status(404).json({ error: 'Room not found or closed' });
  res.json(publicRoom(room));
});
export default r;
