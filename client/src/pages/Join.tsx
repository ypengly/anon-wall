import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { emitAck, getRoom } from '../services/api';
import { useSocket } from '../hooks/useSocket';
import { MAX_LEN, randomName, Room } from '../services/config';
import { Err, Privacy, Spinner } from '../components/Status';

export default function Join() {
  const { code: param } = useParams(); const nav = useNavigate();
  const [code, setCode] = useState((param || '').toUpperCase());
  const [room, setRoom] = useState<Room | null>(null);
  const [nick, setNick] = useState(sessionStorage.getItem('nick') || randomName());
  const [joined, setJoined] = useState(false);
  const [text, setText] = useState(''); const [err, setErr] = useState(''); const [ok, setOk] = useState('');
  const [sent, setSent] = useState<{ t: string; pending: boolean }[]>([]);
  const [loading, setLoading] = useState(!!param); const [closed, setClosed] = useState(false);
  const joinedRef = useRef(false); const roomCode = useRef(''); const nickRef = useRef(nick);
  nickRef.current = nick;

  const { socket, online } = useSocket(async s => {
    s.off('room:update'); s.off('room:closed');
    s.on('room:update', (r: Room) => setRoom(r));
    s.on('room:closed', () => setClosed(true));
    if (joinedRef.current) { // auto re-join after reconnect
      const r = await emitAck(s, 'join', { code: roomCode.current, nickname: nickRef.current });
      if (!r.ok) setErr(r.error); else setRoom(r.room);
    }
  });

  useEffect(() => { if (!param) return; getRoom(param).then(setRoom).catch(e => setErr(e.message)).finally(() => setLoading(false)); }, [param]);

  async function join() {
    setErr('');
    const c = code.toUpperCase();
    const r = await emitAck(socket.current!, 'join', { code: c, nickname: nick });
    if (!r.ok) return setErr(r.error);
    sessionStorage.setItem('nick', nick); roomCode.current = c; joinedRef.current = true;
    setRoom(r.room); setJoined(true); if (!param) nav(`/join/${c}`, { replace: true });
  }
  async function send() {
    const t = text.trim(); if (!t) return;
    setErr(''); setOk('');
    const r = await emitAck(socket.current!, 'message:send', { text: t });
    if (!r.ok) return setErr(r.error);
    setSent(x => [{ t, pending: r.pending }, ...x]); setText('');
    setOk(r.pending ? 'Sent — waiting for host approval' : 'Sent to the wall!');
  }

  if (loading) return <Spinner label="Finding room…" />;
  if (closed) return <main className="p-10 text-center"><h1 className="text-3xl font-bold">This room has been closed</h1><button className="btn-primary mt-6" onClick={() => nav('/')}>Home</button></main>;

  if (!joined) return (
    <main className="max-w-md mx-auto px-5 py-12">
      <div className="card">
        <h1 className="text-2xl font-bold">{room ? room.name : 'Join a room'}</h1>
        {!param && <input className="input mt-4 uppercase tracking-[.4em] text-center" maxLength={6} placeholder="ROOM CODE" value={code} onChange={e => setCode(e.target.value.toUpperCase())} />}
        <label className="block mt-5 text-sm text-white/60">Pick a fake name</label>
        <div className="flex gap-2 mt-1">
          <input className="input" maxLength={24} value={nick} onChange={e => setNick(e.target.value)} />
          <button className="btn-ghost shrink-0" title="Generate random name" onClick={() => setNick(randomName())}>🎲</button>
        </div>
        <button className="btn-primary w-full mt-5" disabled={!online || !nick.trim() || code.length !== 6} onClick={join}>{online ? 'Enter room' : 'Connecting…'}</button>
        <Err text={err} />
      </div>
      <Privacy />
    </main>
  );

  return (
    <main className="max-w-xl mx-auto px-4 py-6 flex flex-col min-h-screen">
      <header className="flex items-center justify-between mb-4">
        <div><h1 className="text-xl font-bold">{room?.name}</h1><p className="text-sm text-fuchsia-300">You are {nick}</p></div>
        <span className={`text-xs px-2 py-1 rounded-full ${online ? 'bg-lime-400/20 text-lime-300' : 'bg-rose-400/20 text-rose-300'}`}>{online ? 'Live' : 'Reconnecting…'}</span>
      </header>
      {room?.paused && <div className="card !p-3 mb-3 text-amber-300 text-center">Submissions are paused by the host</div>}
      <div className="flex-1 space-y-2 overflow-y-auto">
        {sent.length === 0 && <div className="text-center text-white/40 mt-16">💬<br />Your messages will show up on the big screen.</div>}
        {sent.map((m, i) => <div key={i} className="pop card !p-3 break-words">{m.t}{m.pending && <span className="block text-xs text-amber-300 mt-1">Awaiting approval</span>}</div>)}
      </div>
      <div className="sticky bottom-0 pt-3 pb-2 bg-[#0a0f2c]/80 backdrop-blur">
        <textarea className="input h-24 resize-none" maxLength={MAX_LEN} placeholder="Type your anonymous message… 😀" value={text} onChange={e => setText(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }} />
        <div className="flex items-center justify-between mt-2">
          <span className="text-xs text-white/40">{text.length}/{MAX_LEN}</span>
          <button className="btn-primary" disabled={!online || !text.trim() || room?.paused} onClick={send}>Send</button>
        </div>
        <Err text={err} />{ok && <p className="text-lime-300 text-sm mt-2">{ok}</p>}
      </div>
    </main>
  );
}
