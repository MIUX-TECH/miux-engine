import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import FileUpload from './FileUpload';
import { UploadedImage, AnalysisResponse, NarrationStyle } from '../types';
import { generateOutfitConcepts } from '../services/geminiService';
import { ARCHETYPES } from './ArchetypeSelectorModal';
import { uploadedImageSrc } from '../utils/imageSrc';

interface OutfitStudioProps {
  onAnalysisComplete: (
    analysis: AnalysisResponse,
    image: UploadedImage,
    modelType: string,
    sceneCount: number,
    chaosLevel: number,
    narrationStyle: NarrationStyle,
    backImage?: UploadedImage | null
  ) => void;
  isLoading: boolean;
  apiKey: string;
  initialImage?: UploadedImage | null;
  initialBackImage?: UploadedImage | null;
  initialModelType?: string;
  initialSceneCount?: number;
  initialChaosLevel?: number;
  initialNarrationStyle?: NarrationStyle;
  onClearImage?: () => void;
  onOpenApiKeyModal?: () => void;
  onGenerateFloatChange?: (visible: boolean) => void;
  onNavigate?: (page: 'create' | 'library') => void;
}

interface ChaosPreset {
  level: number;
  label: string;
  sublabel: string;
  lighting: string;
  grain: string;
  shutter: string;
  colorClass: string;
}

const CHAOS_PRESETS: Record<number, ChaosPreset> = {
  1: {
    level: 1,
    label: 'Clean',
    sublabel: 'Studio Pristine',
    lighting: 'Simetris & Soft Studio Light',
    grain: '0% (Tanpa Noise / AI Pristine)',
    shutter: 'Tripod Locked 1/250s',
    colorClass: 'border-zinc-300 bg-zinc-100 text-zinc-800'
  },
  2: {
    level: 2,
    label: 'Light',
    sublabel: 'Commercial Editorial',
    lighting: 'Daylight Lembut & Bayangan Halus',
    grain: 'Micro-Grain Kulit Alami',
    shutter: 'Daylight 1/160s',
    colorClass: 'border-zinc-300 bg-zinc-100 text-zinc-700'
  },
  3: {
    level: 3,
    label: 'Real',
    sublabel: 'Street Candid (Rekomendasi)',
    lighting: 'Ambient Daylight & Imperfeksi Nyata',
    grain: 'Tekstur Kamera Smartphone Alami',
    shutter: 'Handheld Walking 1/120s',
    colorClass: 'border-zinc-950 bg-zinc-950 text-white'
  },
  4: {
    level: 4,
    label: 'Raw',
    sublabel: 'Direct Flash & Motion',
    lighting: 'Direct Hard Point-and-Shoot Flash',
    grain: 'ISO 800 Natural Color Grain',
    shutter: 'Candid Motion Trace Terarah',
    colorClass: 'border-zinc-400 bg-zinc-100 text-zinc-900'
  },
  5: {
    level: 5,
    label: 'Chaos',
    sublabel: 'Underground Lo-Fi',
    lighting: 'Night Club Glare & Harsh Flare',
    grain: 'Heavy ISO 3200 Raw Street Texture',
    shutter: 'Artifacts & Natural Rolling Flare',
    colorClass: 'border-zinc-950 bg-zinc-100 text-zinc-950 '
  }
};

const OutfitStudio: React.FC<OutfitStudioProps> = ({
  onAnalysisComplete,
  isLoading,
  apiKey,
  initialImage,
  initialBackImage,
  initialModelType,
  initialSceneCount,
  initialChaosLevel,
  initialNarrationStyle,
  onClearImage,
  onOpenApiKeyModal,
  onGenerateFloatChange,
  onNavigate
}) => {
  const [productImg, setProductImg] = useState<UploadedImage | null>(initialImage || null);
  const [productImgBack, setProductImgBack] = useState<UploadedImage | null>(initialBackImage || null);
  const [modelType, setModelType] = useState<string>(initialModelType || 'Viral Cute Asian Girl (TikTok Celeb Aesthetic)');
  const [localLoading, setLocalLoading] = useState(false);
  const [sceneCount, setSceneCount] = useState<number>(initialSceneCount ?? 5);
  const [chaosLevel, setChaosLevel] = useState<number>(initialChaosLevel ?? 3);
  const [narrationStyle, setNarrationStyle] = useState<NarrationStyle>(initialNarrationStyle || 'monolog');
  const summaryRef = useRef<HTMLElement>(null);
  const [summaryVisible, setSummaryVisible] = useState(false);

  // Generate melayang hanya saat ringkasan (dengan tombol Generate aslinya)
  // tidak terlihat — mencegah duplikat tombol menimpa ringkasan di mobile.
  useEffect(() => {
    const el = summaryRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => setSummaryVisible(entry.isIntersecting && entry.intersectionRatio > 0.08),
      { threshold: [0, 0.08, 0.25], rootMargin: '-72px 0px -112px 0px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Laporkan ke App: saat bar Generate melayang tampil, bottom nav
  // disembunyikan agar dua bar tidak bertumpuk. Navigasi Studio/Arsip
  // ikut di dalam bar Generate (satu bar mobile).
  useEffect(() => {
    onGenerateFloatChange?.(!summaryVisible);
    return () => onGenerateFloatChange?.(false);
  }, [summaryVisible, onGenerateFloatChange]);

  React.useEffect(() => {
    setProductImg(initialImage || null);
    setProductImgBack(initialBackImage || null);
  }, [initialImage, initialBackImage]);

  const handleUploadFront = async (img: UploadedImage) => {
    setProductImg(img);
  };

  const handleUploadBack = async (img: UploadedImage) => {
    setProductImgBack(img);
  };

  const handleGenerate = async () => {
    if (!productImg) return;
    if (!apiKey || apiKey.trim() === '') {
      if (onOpenApiKeyModal) {
        onOpenApiKeyModal();
      } else {
        alert('Silakan masukkan API Key Google AI Studio Anda terlebih dahulu.');
      }
      return;
    }

    setLocalLoading(true);
    try {
      const result = await generateOutfitConcepts(
        apiKey,
        productImg.base64,
        productImg.mimeType,
        modelType,
        sceneCount,
        chaosLevel,
        narrationStyle,
        productImgBack
      );
      onAnalysisComplete(result, productImg, modelType, sceneCount, chaosLevel, narrationStyle, productImgBack);
    } catch (e: any) {
      console.error(e);
      alert(`Gagal: ${e?.message || 'Terjadi kesalahan sistem.'}`);
    } finally {
      setLocalLoading(false);
    }
  };

  const isProcessing = isLoading || localLoading;
  const currentChaos = CHAOS_PRESETS[chaosLevel] || CHAOS_PRESETS[3];
  const selectedArchetype = ARCHETYPES.find(a => a.value === modelType) || {
    id: 'custom',
    value: modelType,
    label: modelType,
    category: 'viral' as const,
    categoryLabel: 'Kustom',
    description: 'Archetype terpilih untuk produksi visual.',
    tags: ['CustomModel'],
    visualAura: 'Studio Standard Lighting'
  };

  const NARRATION_OPTIONS: { value: NarrationStyle; label: string }[] = [
    { value: 'monolog', label: 'Monolog' }, { value: 'jaksel', label: 'Jaksel' },
    { value: 'reviewer', label: 'Reviewer' }, { value: 'asmr', label: 'ASMR' },
    { value: 'hype', label: 'Hype' }, { value: 'sales', label: 'Sales' },
    { value: 'storytime', label: 'Storytime' },
  ];
  const CHAOS_WORDS = ['Rapi', 'Natural', 'Hidup', 'Berani', 'Liar'];
  const step = !productImg ? 1 : 2;

  const uploadSlot = (
    label: string, sub: string, img: UploadedImage | null,
    onPick: (i: UploadedImage) => void, onRemove: () => void, required: boolean,
  ) => (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between">
        <span className="text-xs font-semibold text-zinc-950">{label}</span>
        <span className="text-[11px] text-zinc-500">{sub}</span>
      </div>
      {!img ? (
        <div className={`relative w-full aspect-[3/4] max-h-[420px] sm:max-h-[520px] rounded-2xl overflow-hidden border border-dashed ${required ? 'border-zinc-400' : 'border-zinc-300'} hover:border-zinc-950 bg-zinc-50 hover:bg-zinc-100 transition-colors flex flex-col items-center justify-center`}>
          <FileUpload variant="compact" onImageSelected={onPick} isLoading={isProcessing} />
        </div>
      ) : (
        <div className="relative w-full aspect-[3/4] max-h-[420px] sm:max-h-[520px] rounded-2xl overflow-hidden border border-zinc-200 bg-zinc-100 group">
          <img src={uploadedImageSrc(img)} alt={label} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
          <span className="absolute left-3 bottom-3 px-2.5 py-1 rounded-full bg-white/90 backdrop-blur text-[11px] font-semibold text-zinc-950">{label} · siap</span>
          <button onClick={onRemove} disabled={isProcessing} aria-label={`Hapus ${label.toLowerCase()}`}
            className="absolute top-2 right-2 w-11 h-11 rounded-full bg-white/90 backdrop-blur border border-zinc-200 text-zinc-700 hover:bg-zinc-950 hover:text-white flex items-center justify-center transition-colors">✕</button>
        </div>
      )}
    </div>
  );

  return (
    <div className="p-4 sm:p-8 pb-28 lg:pb-8 text-zinc-950">
      {/* Stepper */}
      <ol className="flex items-center gap-2 sm:gap-3 mb-7" aria-label="Langkah" data-reveal data-rx="-30" data-ry="0" data-rdelay="120">
        {['Foto produk', 'Gaya konten', 'Hasil'].map((label, i) => (
          <li key={label} className="flex items-center gap-2 sm:gap-3">
            <span className={`flex items-center gap-2 text-xs sm:text-sm font-semibold ${step === i + 1 ? 'text-zinc-950' : 'text-zinc-400'}`}>
              <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs ${step > i + 1 ? 'bg-zinc-950 text-white' : step === i + 1 ? 'bg-zinc-950 text-white' : 'bg-zinc-100 text-zinc-500 border border-zinc-200'}`}>{step > i + 1 ? '✓' : i + 1}</span>
              <span className="hidden sm:inline">{label}</span>
            </span>
            {i < 2 && <span className="w-6 sm:w-12 h-px bg-zinc-200" />}
          </li>
        ))}
      </ol>

      <div className="mb-7" data-reveal data-rx="-24" data-ry="14" data-rdelay="170">
        <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Foto produk jadi konsep konten.</h2>
        <p className="text-sm text-zinc-500 mt-2 max-w-xl">Unggah foto, pilih gaya, dapat tiga konsep UGC lengkap dengan prompt, caption, dan narasi.</p>
      </div>

      <div className="grid w-full min-w-0 gap-8 xl:grid-cols-[340px_minmax(0,1fr)_300px] lg:grid-cols-[minmax(0,1fr)_300px]">
        {/* Pilihan */}
        <section className="order-2 xl:order-1 min-w-0 space-y-7" aria-label="Gaya konten" data-reveal data-rx="-32" data-ry="10" data-rdelay="200">
          <div>
            <div className="flex items-baseline justify-between mb-3">
              <h3 className="text-sm font-bold">Modelnya siapa?</h3>
              <span className="text-[11px] text-zinc-500">{ARCHETYPES.length} archetype</span>
            </div>
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Archetype model">
              {ARCHETYPES.map((a, ai) => {
                const sel = a.value === modelType;
                return (
                  <button key={a.id} type="button" role="radio" aria-checked={sel} disabled={isProcessing}
                    onClick={() => setModelType(a.value)}
                    style={{ ["--tx-delay" as string]: `${ai * 35}ms`, ["--tx-x" as string]: ai % 2 ? "12px" : "-12px", ["--tx-y" as string]: "16px" }}
                    className={`tx tx-card tx-nested relative w-full min-w-0 text-left p-3 rounded-2xl border min-h-11 ${sel ? 'border-zinc-950 bg-zinc-950 text-white' : 'border-zinc-200 bg-white hover:border-zinc-400 text-zinc-950'}`}>
                    {sel && <span className="absolute top-2 right-2 w-5 h-5 rounded-full bg-white text-zinc-950 text-[11px] font-bold flex items-center justify-center">✓</span>}
                    <span className={`block text-[11px] font-semibold uppercase tracking-wider ${sel ? 'text-zinc-400' : 'text-zinc-500'}`}>{a.categoryLabel}</span>
                    <span className="block text-[13px] font-bold leading-snug mt-1 pr-5">{a.label}</span>
                    <span className={`block text-[11px] leading-snug mt-1 line-clamp-2 ${sel ? 'text-zinc-300' : 'text-zinc-500'}`}>{a.description}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="flex items-baseline justify-between mb-1">
              <h3 className="text-sm font-bold">Seberapa liar idenya?</h3>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-zinc-950 text-white">{CHAOS_WORDS[chaosLevel - 1]}</span>
            </div>
            <p className="text-[11px] text-zinc-500 mb-3">{currentChaos.label} — {currentChaos.sublabel}. {currentChaos.lighting}.</p>
            <input type="range" min="1" max="5" step="1" value={chaosLevel} disabled={isProcessing}
              aria-label="Seberapa liar idenya" aria-valuetext={`${CHAOS_WORDS[chaosLevel - 1]}, level ${chaosLevel} dari 5`}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setChaosLevel(parseInt(e.target.value))} className="w-full" />
            <div className="flex justify-between text-[11px] font-medium text-zinc-500 mt-2">
              {CHAOS_WORDS.map(w => <span key={w} className={w === CHAOS_WORDS[chaosLevel - 1] ? 'text-zinc-950 font-bold' : ''}>{w}</span>)}
            </div>
          </div>

          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold">Jumlah scene</h3>
              <p className="text-[11px] text-zinc-500 mt-0.5">Per konsep, 3–10 scene.</p>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" aria-label="Kurangi scene" disabled={isProcessing || sceneCount <= 3} onClick={() => setSceneCount(c => Math.max(3, c - 1))}
                className="w-11 h-11 rounded-full border border-zinc-200 bg-white text-lg font-semibold hover:border-zinc-950 disabled:opacity-30">−</button>
              <span className="w-8 text-center font-bold tabular-nums">{sceneCount}</span>
              <button type="button" aria-label="Tambah scene" disabled={isProcessing || sceneCount >= 10} onClick={() => setSceneCount(c => Math.min(10, c + 1))}
                className="w-11 h-11 rounded-full border border-zinc-200 bg-white text-lg font-semibold hover:border-zinc-950 disabled:opacity-30">+</button>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold mb-3">Gaya narasi</h3>
            <div className="flex flex-wrap gap-1.5 p-1.5 rounded-full bg-zinc-100 w-fit max-w-full" role="radiogroup" aria-label="Gaya narasi">
              {NARRATION_OPTIONS.map(o => (
                <button key={o.value} type="button" role="radio" aria-checked={narrationStyle === o.value} disabled={isProcessing}
                  onClick={() => setNarrationStyle(o.value)}
                  className={`h-11 px-4 rounded-full text-xs font-semibold ${narrationStyle === o.value ? 'bg-zinc-950 text-white shadow-sm' : 'text-zinc-600 hover:text-zinc-950'}`}>
                  {o.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Foto */}
        <section className="order-1 xl:order-2 min-w-0" aria-label="Foto produk" data-reveal data-rx="0" data-ry="30" data-rdelay="150">
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            {uploadSlot('Tampak depan', 'Wajib', productImg, handleUploadFront, () => { setProductImg(null); setProductImgBack(null); if (onClearImage) onClearImage(); }, true)}
            {uploadSlot('Tampak belakang', 'Opsional', productImgBack, handleUploadBack, () => setProductImgBack(null), false)}
          </div>
          <p className="text-[11px] text-zinc-500 mt-3">Format 3:4 direkomendasikan. Foto hanya dipakai sebagai referensi generate di browser kamu.</p>
        </section>

        {/* Ringkasan + Generate */}
        <aside ref={summaryRef} className="order-3 min-w-0 lg:sticky lg:top-24 self-start" data-reveal data-rx="32" data-ry="10" data-rdelay="240">
          <div className="rounded-3xl border border-zinc-200 bg-zinc-50 p-5 space-y-4">
            <h3 className="text-sm font-bold">Ringkasan</h3>
            <dl className="space-y-2.5 text-[13px]">
              <div className="flex justify-between gap-3"><dt className="text-zinc-500">Foto</dt><dd className="font-semibold text-right">{productImg ? (productImgBack ? 'Depan + belakang' : 'Depan') : 'Belum ada'}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-zinc-500">Model</dt><dd className="font-semibold text-right truncate max-w-[160px]">{selectedArchetype.label}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-zinc-500">Keliaran</dt><dd className="font-semibold">{CHAOS_WORDS[chaosLevel - 1]} · Lv.{chaosLevel}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-zinc-500">Scene</dt><dd className="font-semibold tabular-nums">{sceneCount} per konsep</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-zinc-500">Narasi</dt><dd className="font-semibold capitalize">{narrationStyle}</dd></div>
            </dl>
            {(!apiKey || apiKey.trim() === '') && (
              <button type="button" onClick={onOpenApiKeyModal} className="w-full text-left p-3.5 rounded-2xl border border-zinc-300 bg-white hover:border-zinc-950 transition-colors">
                <span className="block text-[13px] font-semibold">Tambahkan API key gratis untuk mulai</span>
                <span className="block text-[11px] text-zinc-500 mt-0.5">Key Google AI Studio milikmu, tersimpan di browser ini. Ketuk untuk konfigurasi.</span>
              </button>
            )}
            <button onClick={handleGenerate} disabled={isProcessing || !productImg}
              className={`w-full h-[52px] rounded-full text-sm font-bold transition-all active:scale-[.98] ${isProcessing || !productImg ? 'bg-zinc-200 text-zinc-400 cursor-not-allowed' : 'bg-zinc-950 hover:bg-zinc-800 text-white shadow-sm'}`}>
              {isProcessing ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" /></svg>
                  Menulis tiga konsep…
                </span>
              ) : !productImg ? 'Unggah foto dulu' : 'Generate 3 konsep'}
            </button>
            <p className="text-[11px] text-zinc-500 text-center">Server sibuk? Percobaan ulang otomatis berjalan di belakang.</p>
          </div>
        </aside>
      </div>


      {/* Satu bar mobile: navigasi Studio/Arsip + Generate. Di-portal ke
          body agar tidak berada di dalam ancestor bertransformasi (sumber
          ghost fixed di Brave Android). Tampil hanya saat ringkasan tidak
          terlihat; bottom nav sembunyi selama bar ini tampil. */}
      {createPortal(
        <div aria-hidden={summaryVisible}
          className={`generate-float fixed z-40 lg:hidden transition-[opacity,transform] duration-300 ${summaryVisible ? 'pointer-events-none opacity-0 translate-y-4' : 'opacity-100 translate-y-0'}`}>
          <div className="flex items-center gap-2 rounded-full border border-zinc-200 bg-white shadow-[0_16px_44px_rgba(0,0,0,0.16)] p-2">
            <div className="flex items-center gap-1 shrink-0" role="navigation" aria-label="Navigasi">
              <button type="button" tabIndex={summaryVisible ? -1 : 0} onClick={() => onNavigate?.('create')}
                className="h-11 px-3 rounded-full bg-zinc-950 text-white text-[11px] font-mono font-bold uppercase tracking-wider">Studio</button>
              <button type="button" tabIndex={summaryVisible ? -1 : 0} onClick={() => onNavigate?.('library')}
                className="h-11 px-3 rounded-full text-zinc-500 text-[11px] font-mono font-bold uppercase tracking-wider">Arsip</button>
            </div>
            <button onClick={handleGenerate} disabled={isProcessing || !productImg} tabIndex={summaryVisible ? -1 : 0}
              className={`h-[52px] flex-1 min-w-0 px-3 rounded-full text-[13px] sm:text-sm font-bold whitespace-nowrap truncate ${isProcessing || !productImg ? 'bg-zinc-200 text-zinc-400 cursor-not-allowed' : 'bg-zinc-950 hover:bg-zinc-800 text-white shadow-sm'}`}>
              {isProcessing ? 'Menulis…' : !productImg ? 'Unggah foto dulu' : 'Generate 3 konsep'}
            </button>
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
};

export default OutfitStudio;
