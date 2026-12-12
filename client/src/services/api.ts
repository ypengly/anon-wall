import { io, Socket } from 'socket.io-client';
import type { Room } from './config';
export async function createRoom(name: string): Promise<{ room: Room; hostToken: string }> {
  const r = await fetch('/api/rooms', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name }) });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'Could not create room');
  return r.json();
}
export async function getRoom(code: string): Promise<Room> {
  const r = await fetch(`/api/rooms/${code.toUpperCase()}`);
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'Room not found');
  return r.json();
}
export const connect = (): Socket => io({ reconnection: true, reconnectionDelayMax: 4000 });
export const emitAck = <T = any>(s: Socket, ev: string, payload?: unknown) =>
  new Promise<T>(res => s.timeout(8000).emit(ev, payload, (err: unknown, r: T) => res(err ? ({ ok: false, error: 'Server timeout' } as any) : r)));
