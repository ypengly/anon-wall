import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createRoom } from '../services/api';
import { Err, Privacy } from '../components/Status';
export default function Home() {
  const nav = useNavigate();
  const [code, setCode] = useState(''); const [name, setName] = useState('');
  const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  async function create() {
    setBusy(true); setErr('');
    try { const { room, hostToken } = await createRoom(name || 'Untitled Room'); localStorage.setItem(`host:${room.code}`, hostToken); nav(`/host/${room.code}`); }
    catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  }
  return (
    <main className="max-w-4xl mx-auto px-5 py-14">
      <h1 className="text-5xl sm:text-7xl font-black text-center bg-gradient-to-r from-fuchsia-400 via-violet-300 to-cyan-300 bg-clip-text text-transparent">ANON WALL</h1>
      <p className="text-center text-white/70 mt-4 text-lg">Say it anonymously. Watch it light up the big screen.</p>
      <div className="grid sm:grid-cols-2 gap-6 mt-12">
        <section className="card">
          <h2 className="text-2xl font-bold mb-4">Join a Room</h2>
          <input className="input uppercase tracking-[.4em] text-center text-xl" maxLength={6} placeholder="ROOM CODE" value={code} onChange={e => setCode(e.target.value.toUpperCase())} />
          <button className="btn-primary w-full mt-4" disabled={code.length !== 6} onClick={() => nav(`/join/${code}`)}>Join</button>
        </section>
        <section className="card">
          <h2 className="text-2xl font-bold mb-4">Create a Room (Host)</h2>
          <input className="input" maxLength={60} placeholder="Room name, e.g. Friday Q&A" value={name} onChange={e => setName(e.target.value)} />
          <button className="btn-ghost w-full mt-4" disabled={busy} onClick={create}>{busy ? 'Creating…' : 'Create room'}</button>
          <Err text={err} />
        </section>
      </div>
      <Privacy />
    </main>
  );
}
