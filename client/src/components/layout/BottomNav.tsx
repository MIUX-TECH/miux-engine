import React, { useEffect, useRef, useState } from 'react';

type NavPage = 'create' | 'library';

interface BottomNavProps {
  activePage: NavPage;
  setActivePage: (page: NavPage) => void;
  revealed?: boolean;
  forceHidden?: boolean;
}

const NavButton = ({
  page,
  label,
  icon,
  activePage,
  setActivePage,
}: {
  page: NavPage;
  label: string;
  icon: React.ReactNode;
  activePage: NavPage;
  setActivePage: (page: NavPage) => void;
}) => {
  const isActive = activePage === page;
  return (
    <button
      onClick={() => setActivePage(page)}
      className={`flex items-center gap-2 px-5 h-12 rounded-full transition-all duration-200 ${
        isActive
          ? 'text-white bg-zinc-950 shadow-sm'
          : 'text-zinc-500 hover:text-zinc-800'
      }`}
    >
      {icon}
      <span className="text-[11px] font-mono font-bold uppercase tracking-widest">
        {label}
      </span>
    </button>
  );
};

const BottomNav: React.FC<BottomNavProps> = ({ activePage, setActivePage, revealed = true, forceHidden = false }) => {
  const [scrollHidden, setHidden] = useState(false);
  // Generate melayang dan bottom nav tidak pernah tampil bersamaan:
  // saat bar Generate tampil, nav sembunyi (navigasi ada di bar Generate).
  const hidden = scrollHidden || forceHidden;
  const lastY = useRef(0);

  // Nav melayang tidak menimpa konten saat membaca/scroll turun: sembunyi
  // saat scroll turun, muncul lagi saat scroll naik, diam, atau di ujung.
  useEffect(() => {
    if (!revealed) { setHidden(false); return; }
    let idle: number | undefined;
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        ticking = false;
        const y = window.scrollY;
        const nearBottom = window.innerHeight + y >= document.documentElement.scrollHeight - 96;
        if (y < 140 || nearBottom || y < lastY.current - 6) setHidden(false);
        else if (y > lastY.current + 10 && y > 220) setHidden(true);
        lastY.current = y;
        window.clearTimeout(idle);
        idle = window.setTimeout(() => setHidden(false), 1100);
      });
    };
    lastY.current = window.scrollY;
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { window.removeEventListener('scroll', onScroll); window.clearTimeout(idle); };
  }, [revealed, activePage]);

  return (
    <div aria-hidden={hidden}
      className={`bottom-nav-wrap fixed inset-x-0 z-50 flex justify-center pointer-events-none transition-[opacity,transform,visibility] duration-300 ${hidden ? 'invisible opacity-0 translate-y-[140%]' : 'visible opacity-100 translate-y-0'}`}
      data-reveal data-rx="0" data-ry="36" data-rdelay="160">
      <div className={`${hidden ? 'pointer-events-none' : 'pointer-events-auto'} flex items-center gap-1 p-1.5 rounded-full bg-white border border-zinc-200 shadow-[0_8px_30px_rgba(0,0,0,0.12)]`}>
        <NavButton
          page="create"
          label="Studio"
          activePage={activePage}
          setActivePage={setActivePage}
          icon={
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-5 h-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 0 0-2.456 2.456ZM16.894 20.567 16.5 21.75l-.394-1.183a2.25 2.25 0 0 0-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 0 0 1.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 0 0 1.423 1.423l1.183.394-1.183.394a2.25 2.25 0 0 0-1.423 1.423Z" />
            </svg>
          }
        />
        <NavButton
          page="library"
          label="Arsip"
          activePage={activePage}
          setActivePage={setActivePage}
          icon={
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-5 h-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12.75V12A2.25 2.25 0 0 1 4.5 9.75h15A2.25 2.25 0 0 1 21.75 12v.75m-8.69-6.44-2.12-2.12a1.5 1.5 0 0 0-1.061-.44H4.5A2.25 2.25 0 0 0 2.25 6v12a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18V9a2.25 2.25 0 0 0-2.25-2.25h-5.379a1.5 1.5 0 0 1-1.06-.44Z" />
            </svg>
          }
        />
      </div>
    </div>
  );
};

export default BottomNav;
