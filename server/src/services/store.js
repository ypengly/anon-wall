// Storage layer: PostgreSQL when DATABASE_URL is set, otherwise in-memory.
import pg from 'pg';
const mem = { rooms: new Map(), msgs: new Map() };
let pool = null;

export async function initStore() {
  if (!process.env.DATABASE_URL) { console.log('[store] in-memory mode (no DATABASE_URL)'); return; }
  pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, ssl: process.env.PGSSL === 'true' ? { rejectUnauthorized: false } : undefined });
  const fs = await import('fs'); const url = await import('url'); const path = await import('path');
  const sql = fs.readFileSync(path.join(path.dirname(url.fileURLToPath(import.meta.url)), '../../../database/schema.sql'), 'utf8');
  await pool.query(sql);
  console.log('[store] PostgreSQL connected');
}

const rowRoom = r => r && ({ id: r.id, code: r.code.trim(), name: r.name, hostHash: r.host_token_hash, paused: r.paused, moderation: r.moderation, closed: r.closed });
const rowMsg = r => ({ id: r.id, nickname: r.nickname, text: r.text, approved: r.approved, color: r.color, createdAt: new Date(r.created_at).getTime() });

export const store = {
  async createRoom(room) {
    if (!pool) { mem.rooms.set(room.code, { ...room }); mem.msgs.set(room.id, []); return; }
    await pool.query('INSERT INTO rooms(id,code,name,host_token_hash) VALUES($1,$2,$3,$4)', [room.id, room.code, room.name, room.hostHash]);
  },
  async getRoom(code) {
    if (!pool) return mem.rooms.get(code) || null;
    return rowRoom((await pool.query('SELECT * FROM rooms WHERE code=$1', [code])).rows[0]);
  },
  async updateRoom(code, patch) {
    if (!pool) { Object.assign(mem.rooms.get(code), patch); return; }
    const map = { paused: 'paused', moderation: 'moderation', closed: 'closed' };
    for (const [k, col] of Object.entries(map)) if (k in patch) await pool.query(`UPDATE rooms SET ${col}=$1 WHERE code=$2`, [patch[k], code]);
  },
  async addMessage(roomId, m) {
    if (!pool) { mem.msgs.get(roomId).push(m); return; }
    await pool.query('INSERT INTO messages(id,room_id,nickname,text,approved,color) VALUES($1,$2,$3,$4,$5,$6)', [m.id, roomId, m.nickname, m.text, m.approved, m.color]);
  },
  async listMessages(roomId) {
    if (!pool) return [...mem.msgs.get(roomId)];
    return (await pool.query('SELECT * FROM messages WHERE room_id=$1 ORDER BY created_at', [roomId])).rows.map(rowMsg);
  },
  async approve(roomId, id) {
    if (!pool) { const m = mem.msgs.get(roomId).find(x => x.id === id); if (m) m.approved = true; return; }
    await pool.query('UPDATE messages SET approved=TRUE WHERE id=$1 AND room_id=$2', [id, roomId]);
  },
  async deleteMessage(roomId, id) {
    if (!pool) { mem.msgs.set(roomId, mem.msgs.get(roomId).filter(x => x.id !== id)); return; }
    await pool.query('DELETE FROM messages WHERE id=$1 AND room_id=$2', [id, roomId]);
  },
  async clear(roomId) {
    if (!pool) { mem.msgs.set(roomId, []); return; }
    await pool.query('DELETE FROM messages WHERE room_id=$1', [roomId]);
  }
};
