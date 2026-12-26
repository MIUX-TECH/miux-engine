import React, { useEffect, useState } from 'react';

interface WelcomeModalProps { isOpen: boolean; onClose: () => void; }

/** Intro motion ±2,4 detik: titik -> MIUX -> kartu fan-out -> chip -> judul.
 *  Bisa dilewati klik/tombol apa saja; reduced-motion langsung ke judul. */
const WelcomeModal: React.FC<WelcomeModalProps> = ({ isOpen, onClose }) => {
  const [leaving, setLeaving] = useState(false);
  useEffect(() => { if (isOpen) setLeaving(false); }, [isOpen]);
  if (!isOpen) return null;
  const close = () => { setLeaving(true); window.setTimeout(onClose, 280); };
  return (
    <div role="dialog" aria-modal="true" aria-label="Intro MIUX Studio"
      className={`fixed inset-0 z-[100] bg-white flex flex-col items-center justify-center px-6 overflow-hidden ${leaving ? 'intro-leaving' : ''}`}
      onClick={close}>
      <button onClick={close} className="absolute top-5 right-5 h-9 px-4 rounded-full border border-zinc-200 text-xs font-medium text-zinc-500 hover:border-zinc-950 hover:text-zinc-950 transition-colors">
        Lewati
      </button>
      <div className="intro-dot w-3 h-3 rounded-full bg-zinc-950 mb-5" />
      <div className="intro-word text-6xl sm:text-7xl font-extrabold text-zinc-950 leading-none">MIUX</div>
      <div className="intro-line h-[3px] w-40 bg-zinc-950 rounded-full mt-4" />
      <div className="relative h-44 sm:h-52 w-full max-w-md mt-10" aria-hidden>
        {[-14, 0, 14].map((tilt, i) => (
          <div key={tilt} className="intro-card absolute left-1/2 top-0 w-28 sm:w-32 h-40 sm:h-44 -ml-14 sm:-ml-16 rounded-2xl border border-zinc-200 bg-white shadow-[0_16px_40px_rgba(0,0,0,0.08)] p-3"
            style={{ ['--tilt' as string]: `${tilt / 3}deg`, transform: `translateX(${(i - 1) * 72}px)`, animationDelay: `${0.95 + i * 0.12}s`, zIndex: i === 1 ? 2 : 1 }}>
            <div className="w-full h-24 sm:h-28 rounded-xl bg-zinc-100 flex items-center justify-center text-2xl font-extrabold text-zinc-300">{i + 1}</div>
            <div className="mt-3 h-2 rounded bg-zinc-200 w-4/5" />
            <div className="mt-2 h-2 rounded bg-zinc-100 w-3/5" />
          </div>
        ))}
      </div>
      <div className="flex gap-2 mt-2" aria-hidden>
        {['Archetype', 'Seberapa liar', 'Narasi'].map((c, i) => (
          <span key={c} className="intro-chip px-3.5 py-1.5 rounded-full border border-zinc-950 text-xs font-semibold text-zinc-950 bg-white" style={{ animationDelay: `${1.45 + i * 0.12}s` }}>{c}</span>
        ))}
      </div>
      <div className="intro-title text-center mt-8">
        <p className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950">Foto produk jadi konsep konten.</p>
        <p className="text-sm text-zinc-500 mt-2">Tiga konsep UGC, prompt, caption, dan narasi dalam sekali generate.</p>
        <button onClick={(e) => { e.stopPropagation(); close(); }}
          className="mt-6 h-12 px-8 rounded-full bg-zinc-950 text-white text-sm font-semibold hover:bg-zinc-800 active:scale-[.98] transition">
          Mulai
        </button>
      </div>
    </div>
  );
};

export default WelcomeModal;
