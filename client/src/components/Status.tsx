export const Err = ({ text }: { text: string }) => text ? <p className="text-rose-300 text-sm mt-2">{text}</p> : null;
export const Spinner = ({ label = 'Loading…' }: { label?: string }) => <div className="p-10 text-center text-white/60 animate-pulse">{label}</div>;
export const Privacy = () => <p className="text-xs text-white/40 mt-6 text-center max-w-md mx-auto">“Anonymous” means no public identity is displayed on the wall. It is not a guarantee of technical anonymity — servers may log network data such as IP addresses.</p>;
