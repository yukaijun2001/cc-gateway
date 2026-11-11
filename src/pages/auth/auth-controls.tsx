import { ClaudeMark } from './claude-mark.tsx';

/** Step track where a small Claude spark rolls to the current step. */
export function AuthProgress({ current }: { current: string }) {
  const steps = ['email', 'verify', 'username'];
  const currentIndex = Math.max(0, steps.indexOf(current));
  const position = `${currentIndex * 50}%`;
  return <div className="relative h-6 w-[104px] mb-7 mt-1" aria-hidden="true">
    <div className="absolute inset-x-0 bottom-1 h-[2px] rounded-full bg-[var(--rule)]" />
    <div className="absolute left-0 bottom-1 h-[2px] rounded-full bg-[var(--accent)] transition-[width] duration-700 ease-out" style={{ width: position }} />
    {steps.map((step, index) => <span key={step} className={`absolute bottom-[1px] w-2 h-2 -translate-x-1/2 rounded-full transition-colors duration-500 ${index <= currentIndex ? 'bg-[var(--accent)]' : 'bg-[var(--rule)]'}`} style={{ left: `${index * 50}%` }} />)}
    <span className="auth-spark absolute top-[12px] text-[var(--accent)] transition-[left] duration-700 ease-[cubic-bezier(.34,1.56,.64,1)]" style={{ left: position }}>
      <span className="block transition-transform duration-700 ease-[cubic-bezier(.34,1.56,.64,1)]" style={{ transform: `rotate(${currentIndex * 360}deg)` }}>
        <ClaudeMark size={15} className="auth-spark-breathe" />
      </span>
    </span>
  </div>;
}

export function AuthEmailIcon() {
  return <div className="w-14 h-14 rounded-2xl bg-[var(--accent-weak)] flex items-center justify-center mb-5 mx-auto">
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="4" width="20" height="16" rx="3" />
      <path d="m2 7 9.3 6.2a1.5 1.5 0 0 0 1.4 0L22 7" />
    </svg>
  </div>;
}

export function AuthLoadingDot() {
  return <span className="relative inline-flex h-2 w-2 mx-0.5">
    <span className="absolute inline-flex h-full w-full rounded-full bg-[var(--accent)] opacity-60" style={{ animation: 'ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite' }} />
    <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--accent)]" />
  </span>;
}
