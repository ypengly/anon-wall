import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { emitAck } from '../services/api';
import { useSocket } from '../hooks/useSocket';
import { COLORS, Msg, Room, TEXT } from '../services/config';
import { Err, Spinner } from '../components/Status';

export default function Host() {
  const { code = '' } = useParams(); const nav = useNavigate();
  const token = localStorage.getItem(`host:${code}`);
  const [room, setRoom] = useState<Room | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [people, setPeople] = useState(0);
  const [mode, setMode] = useState<'wall' | 'spotlight'>('wall');
  const [idx, setIdx] = useState(-1); const [err, setErr] = useState(''); const [copied, setCopied] = useState(false);
  const [presenting, setPresenting] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const joinUrl = `${location.origin}/join/${code}`;

  const { socket, online } = useSocket(async s => {
    ['message:new', 'message:approved', 'message:deleted', 'messages:cleared', 'room:update', 'room:closed', 'stats'].forEach(e => s.off(e));
    s.on('message:new', (m: Msg) => setMsgs(x => [...x, m]));
    s.on('message:approved', (id: string) => setMsgs(x => x.map(m => m.id === id ? { ...m, approved: true } : m)));
    s.on('message:deleted', (id: string) => setMsgs(x => x.filter(m => m.id !== id)));
    s.on('messages:cleared', () => setMsgs([]));
    s.on('room:update', (r: Room) => setRoom(r));
    s.on('room:closed', () => setRoom(r => r && { ...r, closed: true }));
    s.on('stats', (d: { participants: number }) => setPeople(d.participants));
    const r = await emitAck(s, 'host:join', { code, hostToken: token });
    if (!r.ok) return setErr(r.error);
    setErr(''); setRoom(r.room); setMsgs(r.messages); setPeople(r.participants);
  });

  const act = (ev: string, payload?: unknown) => emitAck(socket.current!, ev, payload).then(r => { if (!r.ok) setErr(r.error); });
  const approved = useMemo(() => msgs.filter(m => m.approved), [msgs]);
  const pending = useMemo(() => msgs.filter(m => !m.approved), [msgs]);

  useEffect(() => { if (mode === 'wall') endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [approved.length, mode]);
  useEffect(() => { if (mode === 'spotlight') setIdx(approved.length - 1); }, [approved.length, mode]);
  useEffect(() => { const f = () => setPresenting(!!document.fullscreenElement); document.addEventListener('fullscreenchange', f); return () => document.removeEventListener('fullscreenchange', f); }, []);

  if (!token) return <main className="p-10 text-center"><h1 className="text-2xl font-bold">Host token not found on this device</h1><p className="text-white/60 mt-2">Only the browser that created the room can host it.</p><button className="btn-primary mt-6" onClick={() => nav('/')}>Home</button></main>;
  if (!room) return err ? <main className="p-10 text-center"><Err text={err} /></main> : <Spinner label="Opening dashboard…" />;
  if (room.closed) return <main className="p-10 text-center"><h1 className="text-3xl font-bold">Room closed</h1><button className="btn-primary mt-6" onClick={() => nav('/')}>Home</button></main>;

  const cur = approved[idx];
  const card = (m: Msg, big = false) => (
    <div key={m.id} className={`pop group relative rounded-2xl border-2 bg-white/5 shadow-xl p-5 break-words ${COLORS[m.color % 6]} ${big ? 'max-w-4xl text-center' : ''}`}>
      <p className={`font-semibold ${TEXT[m.color % 6]} ${big ? 'text-2xl mb-4' : 'text-sm mb-1'}`}>{m.nickname}</p>
      <p className={big ? 'text-4xl sm:text-6xl font-bold leading-tight' : 'text-xl sm:text-2xl'}>{m.text}</p>
      {!presenting && <button className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 text-xs bg-rose-500/80 rounded px-2 py-1" onClick={() => act('host:delete', m.id)}>Delete</button>}
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {!presenting && (
        <aside className="lg:w-80 p-5 space-y-4 lg:border-r border-white/10 lg:h-screen lg:overflow-y-auto">
          <h1 className="text-2xl font-black">{room.name}</h1>
          <div className="card !p-4 text-center">
            <div className="bg-white p-3 rounded-xl inline-block"><QRCodeSVG value={joinUrl} size={180} /></div>
            <p className="text-3xl font-black tracking-[.3em] mt-3">{code}</p>
            <button className="btn-ghost w-full mt-3 !py-2 text-sm" onClick={() => { navigator.clipboard.writeText(joinUrl); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>{copied ? 'Copied ✓' : 'Copy invitation link'}</button>
            {/localhost|127\.0\.0\.1/.test(location.host) && <p className="text-xs text-amber-300 mt-2">Phones can't reach “localhost”. Open this page via your computer's LAN IP (or deploy) so the QR works.</p>}
          </div>
          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="card !p-3"><p className="text-3xl font-black">{people}</p><p className="text-xs text-white/50">Participants</p></div>
            <div className="card !p-3"><p className="text-3xl font-black">{msgs.length}</p><p className="text-xs text-white/50">Messages</p></div>
          </div>
          <div className="space-y-2">
            <button className="btn-primary w-full" onClick={() => document.documentElement.requestFullscreen()}>Presentation mode</button>
            <button className="btn-ghost w-full" onClick={() => act('host:pause', !room.paused)}>{room.paused ? '▶ Resume submissions' : '⏸ Pause submissions'}</button>
            <label className="btn-ghost w-full flex items-center justify-between cursor-pointer">Moderation<input type="checkbox" checked={room.moderation} onChange={e => act('host:moderation', e.target.checked)} /></label>
            <button className="btn-ghost w-full" onClick={() => confirm('Delete all messages?') && act('host:clear')}>Clear all messages</button>
            <button className="btn-ghost w-full text-rose-300" onClick={() => confirm('Close this room for everyone?') && act('host:close')}>Close room</button>
          </div>
          {pending.length > 0 && (
            <div className="card !p-3"><h3 className="font-bold mb-2">Pending ({pending.length})</h3>
              {pending.map(m => <div key={m.id} className="border-t border-white/10 py-2 text-sm"><b className="text-fuchsia-300">{m.nickname}</b>: {m.text}
                <div className="flex gap-2 mt-1"><button className="text-lime-300" onClick={() => act('host:approve', m.id)}>Approve</button><button className="text-rose-300" onClick={() => act('host:delete', m.id)}>Reject</button></div></div>)}
            </div>)}
          <Err text={err} />
        </aside>
      )}
      <main className="flex-1 p-5 flex flex-col min-h-screen lg:h-screen">
        <div className="flex items-center gap-2 mb-4">
          {(['wall', 'spotlight'] as const).map(m => <button key={m} className={mode === m ? 'btn-primary !py-2' : 'btn-ghost !py-2'} onClick={() => setMode(m)}>{m === 'wall' ? 'Live Wall' : 'Spotlight'}</button>)}
          <span className={`ml-auto text-xs px-2 py-1 rounded-full ${online ? 'bg-lime-400/20 text-lime-300' : 'bg-rose-400/20 text-rose-300'}`}>{online ? 'Live' : 'Reconnecting…'}</span>
          {presenting && <button className="btn-ghost !py-2" onClick={() => document.exitFullscreen()}>Exit</button>}
        </div>
        {approved.length === 0 ? (
          <div className="flex-1 grid place-items-center text-center text-white/50"><div><div className="text-7xl mb-4">🫥</div><p className="text-2xl font-bold text-white/80">Waiting for the first message…</p><p>Scan the QR code, pick a fake name, and say something.</p></div></div>
        ) : mode === 'wall' ? (
          <div className="flex-1 overflow-y-auto"><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 content-start">{approved.map(m => card(m))}</div><div ref={endRef} /></div>
        ) : (
          <div className="flex-1 grid place-items-center relative">
            {cur && card(cur, true)}
            <div className="absolute bottom-2 flex gap-3">
              <button className="btn-ghost" disabled={idx <= 0} onClick={() => setIdx(i => i - 1)}>← Prev</button>
              <span className="self-center text-white/50">{idx + 1}/{approved.length}</span>
              <button className="btn-ghost" disabled={idx >= approved.length - 1} onClick={() => setIdx(i => i + 1)}>Next →</button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
