export const MAX_LEN = 280;
export const COLORS = ['border-fuchsia-400 shadow-fuchsia-500/30','border-cyan-400 shadow-cyan-500/30','border-lime-400 shadow-lime-500/30','border-amber-400 shadow-amber-500/30','border-rose-400 shadow-rose-500/30','border-sky-400 shadow-sky-500/30'];
export const TEXT = ['text-fuchsia-300','text-cyan-300','text-lime-300','text-amber-300','text-rose-300','text-sky-300'];
const A = ['Secret','Midnight','Blue','Funny','Sneaky','Cosmic','Silent','Neon','Mystery','Happy','Lucky','Wild'];
const B = ['Panda','Fox','Ghost','Potato','Owl','Taco','Ninja','Walrus','Comet','Pickle','Llama','Badger'];
export const randomName = () => `${A[Math.floor(Math.random()*A.length)]} ${B[Math.floor(Math.random()*B.length)]}`;
export type Room = { code: string; name: string; paused: boolean; moderation: boolean; closed: boolean };
export type Msg = { id: string; nickname: string; text: string; approved: boolean; color: number; createdAt: number };
