import React, { useCallback, useEffect, useRef, useState } from 'react';

interface WelcomeModalProps { isOpen: boolean; onClose: () => void; onRevealStart?: () => void; }

/**
 * Intro motion graphic 2,8 detik — tampil setiap kunjungan (keputusan Tzep).
 * Storyboard: titik+garis -> MIUX huruf per huruf -> frame 1 foto ->
 * membelah jadi 3 kartu konsep -> judul + tick beat video -> Mulai.
 * Tombol Mulai bisa ditekan; bila dibiarkan, auto-buka setelah bar progres
 * (total ±4,6 detik). Ketuk di mana saja / swipe ke atas / Esc = masuk.
 * Reduced-motion: frame akhir statis, auto-buka tetap berjalan.
 */
const AUTO_OPEN_MS = 4600;
const EXIT_MS = 520;

const WelcomeModal: React.FC<WelcomeModalProps> = ({ isOpen, onClose, onRevealStart }) => {
  const [leaving, setLeaving] = useState(false);
  const timers = useRef<number[]>([]);
  const touchY = useRef<number | null>(null);
  const startRef = useRef<HTMLButtonElement>(null);
  const closedRef = useRef(false);

  const close = useCallback(() => {
    if (closedRef.current) return;
    closedRef.current = true;
    timers.current.forEach(clearTimeout);
    // Reveal studio bersamaan dengan intro keluar, bukan setelah overlay
    // putih selesai memudar — mencegah flash near-white di tengah transisi.
    onRevealStart?.();
    setLeaving(true);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    timers.current.push(window.setTimeout(onClose, reduced ? 40 : EXIT_MS));
  }, [onClose, onRevealStart]);

  useEffect(() => {
    if (!isOpen) return;
    closedRef.current = false;
    setLeaving(false);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Auto-buka bila dibiarkan; jeda saat tab tak terlihat.
    let remaining = reduced ? 3200 : AUTO_OPEN_MS;
    let startedAt = Date.now();
    let autoTimer = window.setTimeout(close, remaining);
    const onVisibility = () => {
      if (document.hidden) {
        remaining -= Date.now() - startedAt;
        clearTimeout(autoTimer);
      } else {
        startedAt = Date.now();
        autoTimer = window.setTimeout(close, Math.max(remaining, 0));
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    // Fokus ke Mulai saat tombol muncul (2,5 dtk) agar Enter langsung masuk.
    const focusTimer = window.setTimeout(() => startRef.current?.focus({ preventScroll: true }), reduced ? 60 : 2550);
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(autoTimer);
      clearTimeout(focusTimer);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, close]);

  if (!isOpen) return null;

  const cards = [
    { n: 1, chip: 'Archetype', tilt: '-rotate-3 translate-y-1.5' },
    { n: 2, chip: 'Liar', tilt: '' },
    { n: 3, chip: 'Narasi', tilt: 'rotate-3 translate-y-1.5' },
  ];

  return (
    <div role="dialog" aria-modal="true" aria-label="Intro MIUX Studio. Foto produk jadi tiga konsep konten."
      className={`fixed inset-0 z-[100] bg-white flex items-center justify-center overflow-hidden ${leaving ? 'intro-leaving' : ''}`}
      style={{ height: '100svh', maxHeight: '100dvh', paddingTop: 'env(safe-area-inset-top)', paddingBottom: 'env(safe-area-inset-bottom)' }}
      onClick={close}
      onTouchStart={(e) => { touchY.current = e.touches[0].clientY; }}
      onTouchEnd={(e) => {
        if (touchY.current !== null && touchY.current - e.changedTouches[0].clientY > 56) close();
        touchY.current = null;
      }}>
      <button onClick={(e) => { e.stopPropagation(); close(); }} aria-label="Lewati intro"
        className="absolute right-4 min-h-[44px] min-w-[96px] px-6 rounded-full border border-zinc-300 text-sm font-semibold text-zinc-700 hover:border-zinc-950 hover:text-zinc-950 bg-white z-10"
        style={{ top: 'calc(1rem + env(safe-area-inset-top))' }}>
        Lewati
      </button>

      <div className="intro-stage intro-scale flex w-full max-w-[430px] flex-col items-center px-5 sm:px-6 max-h-full">
        <div className="intro-dot w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-zinc-950 mb-2.5 sm:mb-4" aria-hidden />
        <div className="intro-wordmark text-center">
          <div className="overflow-hidden leading-none" aria-hidden>
            {'MIUX'.split('').map((ch, i) => (
              <span key={i} className="intro-letter text-5xl sm:text-7xl font-extrabold tracking-tight text-zinc-950"
                style={{ animationDelay: `${0.35 + i * 0.11}s` }}>{ch}</span>
            ))}
          </div>
          <div className="intro-line h-[3px] w-32 sm:w-40 bg-zinc-950 rounded-full mt-3 sm:mt-4 mx-auto" aria-hidden />
          <p className="intro-sub text-[11px] font-mono font-semibold tracking-[0.28em] sm:tracking-[0.32em] text-zinc-500 uppercase mt-2.5 sm:mt-3">Studio Konten Produk</p>
        </div>

        {/* Tiga kartu konsep sejajar dalam baris flex: selalu terlihat,
            tidak bertumpuk absolut, judul di bawahnya tidak tertimpa. */}
        <div className="w-full max-w-[340px] sm:max-w-[400px] mt-5 sm:mt-8 shrink-0" aria-hidden>
          <div className="flex items-start justify-center gap-2.5 sm:gap-3.5">
            {cards.map((c, i) => (
              <div key={c.n} className="intro-card-wrap flex-1 min-w-0" style={{ animationDelay: `${1.05 + i * 0.18}s` }}>
                <div className={`${c.tilt} w-full h-36 sm:h-44 overflow-hidden flex flex-col rounded-2xl border border-zinc-200 bg-white shadow-[0_16px_40px_rgba(0,0,0,0.08)] p-2.5 sm:p-3`}>
                  <div className="w-full h-20 sm:h-28 rounded-xl bg-zinc-100 flex items-center justify-center text-2xl font-extrabold text-zinc-300">{c.n}</div>
                  <div className="mt-2.5 sm:mt-3 h-2 rounded bg-zinc-200 w-4/5" />
                  <div className="mt-2 h-2 rounded bg-zinc-100 w-3/5" />
                  <span className="intro-chip inline-block max-w-full truncate whitespace-nowrap mt-2 sm:mt-2.5 px-2 sm:px-2.5 py-1 rounded-full border border-zinc-950 text-[11px] font-semibold text-zinc-950 bg-white self-start"
                    style={{ animationDelay: `${1.7 + i * 0.12}s` }}>{c.chip}</span>
                </div>
              </div>
            ))}
          </div>
          <p className="intro-sub text-center text-[11px] font-mono font-semibold tracking-[0.24em] text-zinc-500 uppercase mt-4" style={{ animationDelay: '1.55s' }}>
            1 foto → 3 konsep
          </p>
        </div>

        <div className="intro-title text-center mt-3 sm:mt-6 px-1">
          <p className="text-[22px] leading-tight sm:text-3xl font-bold tracking-tight text-zinc-950">Foto produk jadi konsep konten.</p>
          <p className="text-[13px] leading-snug sm:text-sm text-zinc-500 mt-1.5 sm:mt-2">Tiga konsep UGC, prompt, caption, dan narasi dalam sekali generate.</p>
          {/* Empat tick beat video 10 detik */}
          <div className="flex items-end justify-center gap-1.5 mt-3 sm:mt-4" aria-hidden>
            {[0, 1, 2, 3].map(i => (
              <span key={i} className="intro-tick block w-1.5 rounded-full bg-zinc-950"
                style={{ height: `${10 + i * 4}px`, animationDelay: `${2.2 + i * 0.09}s` }} />
            ))}
            <span className="text-[11px] font-mono text-zinc-500 ml-2">video 10d · 4 beat</span>
          </div>
        </div>

        <div className="intro-start mt-5 sm:mt-7 flex flex-col items-center gap-2.5 sm:gap-3">
          <button ref={startRef} onClick={(e) => { e.stopPropagation(); close(); }}
            className="h-[52px] px-10 rounded-full bg-zinc-950 text-white text-sm font-bold hover:bg-zinc-800 shadow-[0_12px_32px_rgba(0,0,0,0.18)]">
            Mulai
          </button>
          <div className="w-36 h-1 rounded-full bg-zinc-100 overflow-hidden" aria-hidden>
            <div className="intro-auto-bar h-full w-full bg-zinc-950 rounded-full" />
          </div>
          <p className="text-[11px] text-zinc-500">Ketuk Mulai, atau biarkan — studio terbuka sendiri.</p>
        </div>
      </div>
    </div>
  );
};

export default WelcomeModal;
