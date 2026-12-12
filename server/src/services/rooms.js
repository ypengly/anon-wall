import crypto from 'crypto';
import { store } from './store.js';
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no ambiguous chars
export const hash = t => crypto.createHash('sha256').update(t).digest('hex');
export const publicRoom = r => ({ code: r.code, name: r.name, paused: r.paused, moderation: r.moderation, closed: r.closed }); // never includes hostHash

export async function createRoom(name) {
  let code;
  do { code = Array.from(crypto.randomBytes(6), b => ALPHABET[b % ALPHABET.length]).join(''); } while (await store.getRoom(code));
  const hostToken = crypto.randomBytes(24).toString('hex');
  const room = { id: crypto.randomUUID(), code, name, hostHash: hash(hostToken), paused: false, moderation: false, closed: false };
  await store.createRoom(room);
  return { room: publicRoom(room), hostToken };
}
export const verifyHost = (room, token) =>
  typeof token === 'string' && crypto.timingSafeEqual(Buffer.from(hash(token)), Buffer.from(room.hostHash));
export const clean = (s, max) => String(s ?? '').replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
