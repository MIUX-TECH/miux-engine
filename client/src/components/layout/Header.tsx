import React from 'react';

interface HeaderProps {
  onOpenSettings: () => void;
  onShowWelcome: () => void;
  modelName?: string;
  keyCount?: number;
  revealed?: boolean;
}

const Header: React.FC<HeaderProps> = ({ onOpenSettings, onShowWelcome, keyCount = 0, revealed = true }) => (
  <header className={`app-header fixed top-0 inset-x-0 z-50 bg-white/85 backdrop-blur-md border-b border-zinc-200`} data-reveal data-rx="0" data-ry="-28" data-rdelay="0">
    <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-3">
      <button onClick={() => window.location.reload()} className="flex items-center gap-2.5 group min-h-11 pr-2" aria-label="MIUX Studio, muat ulang">
        <span className="w-8 h-8 bg-zinc-950 text-white rounded-lg flex items-center justify-center font-extrabold text-sm transition-transform group-hover:-rotate-6">M</span>
        <span className="text-left leading-none">
          <span className="block font-extrabold tracking-tight text-zinc-950 text-lg">MIUX</span>
          <span className="block text-[11px] font-semibold tracking-[0.28em] text-zinc-500 uppercase mt-0.5">Studio</span>
        </span>
      </button>
      <div className="flex items-center gap-2">
        <button onClick={onOpenSettings} title="Pengaturan API key Google AI Studio"
          className="flex items-center gap-2 h-11 px-4 rounded-full border border-zinc-200 bg-white text-xs font-medium text-zinc-700 hover:border-zinc-950 hover:text-zinc-950 transition-colors">
          <span className={`w-2 h-2 rounded-full ${keyCount > 0 ? 'bg-zinc-950' : 'bg-zinc-300'}`} />
          <span className="hidden sm:inline">{keyCount > 0 ? `${keyCount} key siap` : 'Tambah API key'}</span>
          <span className="sm:hidden">{keyCount > 0 ? `${keyCount} key` : 'API key'}</span>
        </button>
        <button onClick={onShowWelcome} aria-label="Lihat intro" title="Lihat intro"
          className="w-11 h-11 rounded-full border border-zinc-200 bg-white text-zinc-500 hover:border-zinc-950 hover:text-zinc-950 transition-colors text-sm font-semibold">?</button>
      </div>
    </div>
  </header>
);

export default Header;
