import React, { useState, useEffect } from 'react';
import { parseApiKeys, normalizeApiKeys, maskApiKey } from '../../../shared/apiKeys';

interface ApiKeyModalProps {
  isOpen: boolean;
  onSave: (key: string, baseUrl?: string, model?: string) => void;
  onClose?: () => void;
}

const ApiKeyModal: React.FC<ApiKeyModalProps> = ({ isOpen, onSave, onClose }) => {
  const [inputKey, setInputKey] = useState('');
  const [error, setError] = useState('');
  // Saved keys are shown masked by default; the eye toggle reveals the
  // editable textarea. With nothing saved yet, start in edit mode.
  const [showKeys, setShowKeys] = useState(false);

  const parsedKeys = parseApiKeys(inputKey);

  useEffect(() => {
    if (isOpen) {
      const savedKey = localStorage.getItem('miux_api_key') || '';
      setInputKey(savedKey);
      setShowKeys(parseApiKeys(savedKey).length === 0);
      setError('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = () => {
    if (!inputKey.trim()) {
      setError('Silakan masukkan API Key Google AI Studio Anda.');
      return;
    }

    // Set base URL empty (official Google AI Studio endpoint) and model auto-rotate
    localStorage.setItem('miux_base_url', '');
    localStorage.setItem('miux_model', 'auto');
    const normalizedKey = normalizeApiKeys(inputKey);
    localStorage.setItem('miux_api_key', normalizedKey);

    onSave(normalizedKey, '', 'auto');
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center sm:p-4">
      {/* Backdrop */}
      <div className="modal-backdrop absolute inset-0 bg-zinc-950/40 backdrop-blur-sm" onClick={onClose} />

      {/* Content Container */}
      <div className="modal-panel relative w-full max-w-md bg-white border border-zinc-200 rounded-t-3xl sm:rounded-3xl p-6 md:p-8 shadow-[0_24px_64px_rgba(0,0,0,0.16)] ring-1 ring-zinc-100 overflow-y-auto">

        {/* Close Button */}
        {onClose && (
          <button
            onClick={onClose}
            className="absolute top-3 right-3 w-11 h-11 rounded-full bg-zinc-100 border border-zinc-200 text-zinc-400 hover:text-zinc-950 hover:border-zinc-600 flex items-center justify-center transition-colors"
            title="Tutup"
          >
            ✕
          </button>
        )}

        <div className="text-center mb-6">
          <div className="w-14 h-14 bg-white border border-zinc-950 rounded-2xl mx-auto flex items-center justify-center mb-3 shadow-sm">
            <span className="text-2xl font-mono text-zinc-950 font-black">M</span>
          </div>
          <h2 className="text-xl font-mono tracking-widest text-zinc-950 mb-1">
            MIUX <span className="text-zinc-950">STUDIO</span>
          </h2>
          <p className="text-xs text-zinc-400 font-mono">
            Aktivasi Google AI Studio Engine
          </p>
        </div>

        {/* Free API Key Guide */}
        <div className="mb-5 p-4 bg-zinc-100 border border-zinc-950 rounded-2xl">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-zinc-950 uppercase tracking-wider flex items-center gap-1.5 font-mono">
              <span>⚡</span> Dapatkan API Key Gratis
            </span>
            <a
              href="https://aistudio.google.com/app/apikey"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] font-mono text-zinc-950 underline hover:text-zinc-950 transition-colors"
            >
              Buka AI Studio ↗
            </a>
          </div>
          <ol className="text-[11px] text-zinc-800 space-y-1.5 list-decimal list-inside font-sans leading-relaxed">
            <li>Buka <strong className="text-zinc-950">aistudio.google.com/app/apikey</strong></li>
            <li>Login akun Google & klik <strong className="text-zinc-950">"Create API key"</strong></li>
            <li>Salin API Key lalu tempelkan pada kolom di bawah</li>
          </ol>
        </div>

        {/* API Key Input */}
        <div className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-[11px] font-bold text-zinc-400 uppercase tracking-widest font-mono">
                API Key Google AI Studio
              </label>
              <div className="flex items-center gap-2">
                {parsedKeys.length > 0 && (
                  <span className={`text-[11px] font-mono px-2 py-0.5 rounded-full border ${
                    parsedKeys.length > 1
                      ? 'bg-zinc-100 border-zinc-950 text-zinc-950 shadow-sm'
                      : 'bg-zinc-200 border-zinc-300 text-zinc-400'
                  }`}>
                    {parsedKeys.length > 1 ? `⚡ ${parsedKeys.length} Keys Pool (Rotasi Otomatis)` : '1 Key'}
                  </span>
                )}
                {parsedKeys.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowKeys((v) => !v)}
                    className="text-[11px] font-mono px-3 min-h-11 rounded-full border border-zinc-300 bg-zinc-200 text-zinc-800 hover:text-zinc-950 hover:border-zinc-500 transition-colors"
                    title={showKeys ? 'Sembunyikan API Key' : 'Lihat / edit API Key'}
                    aria-label={showKeys ? 'Sembunyikan API Key' : 'Lihat / edit API Key'}
                  >
                    {showKeys ? '🙈 Sembunyikan' : '👁 Lihat / Edit'}
                  </button>
                )}
              </div>
            </div>

            {showKeys || parsedKeys.length === 0 ? (
              <textarea
                rows={parsedKeys.length > 1 ? 4 : 3}
                value={inputKey}
                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => {
                  setInputKey(e.target.value);
                  setError('');
                }}
                placeholder="Tempel API Key Google AI Studio Anda di sini... (contoh: AIzaSy...)"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                className="w-full bg-zinc-100 border border-zinc-200 rounded-xl px-4 py-3 text-zinc-950 focus:outline-none focus:border-zinc-950 transition-all font-mono text-xs leading-relaxed resize-none"
              />
            ) : (
              <div
                className="w-full bg-zinc-100 border border-zinc-200 rounded-xl px-4 py-3 font-mono text-xs leading-relaxed text-zinc-800 select-none"
                aria-label={`${parsedKeys.length} API Key tersimpan (disensor)`}
              >
                {parsedKeys.map((key, i) => (
                  <div key={i} className="flex items-center gap-2 py-0.5">
                    <span className="text-zinc-500">{i + 1}.</span>
                    <span>{maskApiKey(key)}</span>
                  </div>
                ))}
                <p className="text-[11px] text-zinc-500 mt-1.5 font-sans">
                  Key tersimpan disensor. Klik "Lihat / Edit" untuk melihat atau mengubahnya.
                </p>
              </div>
            )}

            <p className="text-[11px] text-zinc-400 mt-2 font-sans leading-normal">
              💡 <span className="text-zinc-800 font-medium">Auto-Rotation:</span> Model AI (Gemini Flash, Pro, dll) otomatis dirotasi di latar belakang untuk performa maksimal dan anti-kuota limit. Dukung multi-key (pisahkan dengan baris baru, koma, atau spasi).
            </p>

            {error && (
              <p className="text-zinc-950 text-xs mt-2 font-mono flex items-center gap-1.5">
                <span>⚠️</span> {error}
              </p>
            )}
          </div>

          <button
            onClick={handleSubmit}
            className="w-full py-3.5 mt-2 bg-zinc-950 hover:bg-zinc-800 text-white rounded-xl font-bold font-mono text-xs tracking-widest uppercase transition-all shadow-sm active:scale-[0.99]"
          >
            SIMPAN & AKTIFKAN ENGINE
          </button>
        </div>

      </div>
    </div>
  );
};

export default ApiKeyModal;
