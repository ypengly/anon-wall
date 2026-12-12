import { useEffect, useRef, useState } from 'react';
import type { Socket } from 'socket.io-client';
import { connect } from '../services/api';
// Creates one socket; calls onConnect on every (re)connect so callers can re-join their room.
export function useSocket(onConnect: (s: Socket) => void) {
  const ref = useRef<Socket | null>(null);
  const [online, setOnline] = useState(false);
  const cb = useRef(onConnect); cb.current = onConnect;
  useEffect(() => {
    const s = connect(); ref.current = s;
    s.on('connect', () => { setOnline(true); cb.current(s); });
    s.on('disconnect', () => setOnline(false));
    return () => { s.disconnect(); };
  }, []);
  return { socket: ref, online };
}
