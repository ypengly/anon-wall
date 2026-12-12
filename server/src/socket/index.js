import crypto from 'crypto';
import { store } from '../services/store.js';
import { publicRoom, verifyHost, clean } from '../services/rooms.js';
import { MAX_LEN, MSG_COOLDOWN_MS, MAX_MSGS_PER_MIN } from '../config.js';

const pub = m => ({ id: m.id, nickname: m.nickname, text: m.text, approved: m.approved, color: m.color, createdAt: m.createdAt });

export function attachSockets(io) {
  const count = code => io.sockets.adapter.rooms.get(`${code}:p`)?.size || 0;
  const pushStats = async (room) => io.to(`${room.code}:host`).emit('stats', { participants: count(room.code) });

  io.on('connection', socket => {
    let ctx = null; // { code, role, nickname }
    const stamps = [];

    socket.on('join', async ({ code, nickname } = {}, ack = () => {}) => {
      const room = await store.getRoom(String(code || '').toUpperCase());
      if (!room || room.closed) return ack({ ok: false, error: 'Room not found or closed' });
      const nick = clean(nickname, 24);
      if (!nick) return ack({ ok: false, error: 'Nickname required' });
      ctx = { code: room.code, role: 'p', nickname: nick };
      socket.join(`${room.code}:p`);
      ack({ ok: true, room: publicRoom(room) });
      pushStats(room);
    });

    socket.on('host:join', async ({ code, hostToken } = {}, ack = () => {}) => {
      const room = await store.getRoom(String(code || '').toUpperCase());
      if (!room || !verifyHost(room, hostToken)) return ack({ ok: false, error: 'Invalid host token' });
      ctx = { code: room.code, role: 'host' };
      socket.join(`${room.code}:host`);
      ack({ ok: true, room: publicRoom(room), messages: (await store.listMessages(room.id)).map(pub), participants: count(room.code) });
    });

    socket.on('message:send', async ({ text } = {}, ack = () => {}) => {
      if (ctx?.role !== 'p') return ack({ ok: false, error: 'Join a room first' });
      const room = await store.getRoom(ctx.code);
      if (!room || room.closed) return ack({ ok: false, error: 'Room is closed' });
      if (room.paused) return ack({ ok: false, error: 'The host paused submissions' });
      const body = clean(text, MAX_LEN);
      if (!body) return ack({ ok: false, error: 'Message is empty' });
      const now = Date.now();
      while (stamps.length && now - stamps[0] > 60_000) stamps.shift();
      if (stamps.length && now - stamps[stamps.length - 1] < MSG_COOLDOWN_MS) return ack({ ok: false, error: 'Slow down a little' });
      if (stamps.length >= MAX_MSGS_PER_MIN) return ack({ ok: false, error: 'Too many messages, try again soon' });
      stamps.push(now);
      const msg = { id: crypto.randomUUID(), nickname: ctx.nickname, text: body, approved: !room.moderation, color: Math.floor(Math.random() * 6), createdAt: now };
      await store.addMessage(room.id, msg);
      io.to(`${room.code}:host`).emit('message:new', pub(msg));
      ack({ ok: true, pending: !msg.approved });
    });

    // ---- host-only actions ----
    const host = (fn) => async (payload, ack = () => {}) => {
      if (ctx?.role !== 'host') return ack({ ok: false, error: 'Not authorized' });
      const room = await store.getRoom(ctx.code);
      if (!room) return ack({ ok: false, error: 'Room missing' });
      await fn(room, payload); ack({ ok: true });
    };
    const sync = room => io.to(`${room.code}:host`).to(`${room.code}:p`).emit('room:update', publicRoom(room));

    socket.on('host:approve', host(async (room, id) => { await store.approve(room.id, id); io.to(`${room.code}:host`).emit('message:approved', id); }));
    socket.on('host:delete', host(async (room, id) => { await store.deleteMessage(room.id, id); io.to(`${room.code}:host`).emit('message:deleted', id); }));
    socket.on('host:clear', host(async room => { await store.clear(room.id); io.to(`${room.code}:host`).emit('messages:cleared'); }));
    socket.on('host:pause', host(async (room, v) => { await store.updateRoom(room.code, { paused: !!v }); sync(await store.getRoom(room.code)); }));
    socket.on('host:moderation', host(async (room, v) => { await store.updateRoom(room.code, { moderation: !!v }); sync(await store.getRoom(room.code)); }));
    socket.on('host:close', host(async room => {
      await store.updateRoom(room.code, { closed: true });
      io.to(`${room.code}:host`).to(`${room.code}:p`).emit('room:closed');
    }));

    socket.on('disconnect', async () => {
      if (ctx?.role === 'p') { const room = await store.getRoom(ctx.code); if (room) pushStats(room); }
    });
  });
}
