import React, { useState, useEffect } from 'react';
import ConceptCard from './components/ConceptCard';
import WelcomeModal from './components/WelcomeModal';
import ApiKeyModal from './components/ApiKeyModal';
import OutfitStudio from './components/OutfitStudio';
import HistoryGallery from './components/HistoryGallery'; 
import ToastContainer from './components/Toast'; 
import Header from './components/layout/Header';
import BottomNav from './components/layout/BottomNav';
import StudioBackground from './components/layout/StudioBackground';
import { UploadedImage, AnalysisResponse, GenerationOptions, ToastMessage, ToastType, HistoryItem, NarrationStyle } from './types';
import { regenerateSingleConcept } from './services/geminiService';
import { saveHistoryItem } from './services/historyService';
import { uploadedImageSrc, restoreUploadedImage } from './utils/imageSrc';
import { parseApiKeys, sanitizeErrorMessage } from '../../shared/apiKeys'; 

// TYPE DEFINITION FOR NAVIGATION
type NavPage = 'create' | 'library';

const App: React.FC = () => {
  const [activePage, setActivePage] = useState<NavPage>('create');
  
  const [image, setImage] = useState<UploadedImage | null>(null); 
  const [backImage, setBackImage] = useState<UploadedImage | null>(null);
  const [analysis, setAnalysis] = useState<AnalysisResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingPhase, setLoadingPhase] = useState(0); 
  const [regeneratingIndices, setRegeneratingIndices] = useState<Set<number>>(new Set());
  const [showWelcome, setShowWelcome] = useState(true); // intro beranimasi setiap kunjungan
  const [introKey, setIntroKey] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [pageLeaving, setPageLeaving] = useState(false);
  const [generateFloating, setGenerateFloating] = useState(false);
  const [resultKey, setResultKey] = useState(0); 
  const [showApiKeyModal, setShowApiKeyModal] = useState(false);
  const [apiKey, setApiKey] = useState<string>('');
  const [modelName, setModelName] = useState<string>('Google AI (Auto)');

  // Toast State
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Generation Parameters Store (for regeneration consistency)
  const [lastModelType, setLastModelType] = useState<string | undefined>(undefined);
  const [currentSceneCount, setCurrentSceneCount] = useState<number>(5);
  const [currentChaosLevel, setCurrentChaosLevel] = useState<number>(3);
  const [currentNarrationStyle, setCurrentNarrationStyle] = useState<NarrationStyle>('monolog');

  // Shared Options (Minimal)
  const options: GenerationOptions = {
    textOverlayMode: 'none',
    narrationMode: 'none',
    narrationStyle: currentNarrationStyle,
    sceneCount: currentSceneCount, // Synced with state
  };

  // --- STUDIO MESSAGES ---
  const LOADING_MESSAGES = [
      "Membaca foto produk…",
      "Mengundi gaya dan lokasi…",
      "Menulis tiga konsep…",
      "Menyusun prompt dan caption…",
      "Hampir selesai…"
  ];

  useEffect(() => {
    let storedKey = localStorage.getItem('miux_api_key') || '';
    if (/^sk-/.test(storedKey)) { // legacy router keys are not Google AI Studio keys; drop them
        storedKey = '';
        localStorage.removeItem('miux_api_key');
    }
    setApiKey(storedKey);

    // Clean up local proxy and reset to pure Google AI Studio direct
    let storedBaseUrl = localStorage.getItem('miux_base_url') || '';
    if (storedBaseUrl.includes('localhost:20128') || storedBaseUrl.includes('127.0.0.1:20128')) {
        storedBaseUrl = '';
        localStorage.setItem('miux_base_url', '');
    }

    let storedModel = localStorage.getItem('miux_model');
    if (!storedModel || storedModel === 'gemini-2.5-flash' || storedModel === 'gemini-1.5-flash' || storedModel === 'ag/gemini-3.7-flash-medium') {
        storedModel = 'auto';
        localStorage.setItem('miux_model', 'auto');
    }
    setModelName(storedModel === 'auto' ? 'Google AI (Auto)' : storedModel);

  }, []);

  // Intro selesai: semua tombol/aset muncul bersamaan smooth dari segala arah.
  useEffect(() => {
    if (!revealed) return;
    // Mobile: WAAPI reveal dimatikan. Menganimasi banyak section sekaligus
    // (termasuk ancestor elemen fixed) memicu ghost duplikat di Brave
    // Android; elemen langsung terlihat saat intro tutup.
    if (window.matchMedia('(max-width: 1023px)').matches) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    document.querySelectorAll<HTMLElement>('[data-reveal]').forEach((el) => {
      const x = Number(el.dataset.rx || 0);
      const y = Number(el.dataset.ry || 24);
      const delay = Number(el.dataset.rdelay || 0);
      const animation = el.animate(
        [
          { opacity: 0.25, transform: `translate3d(${x}px, ${y}px, 0)` },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 560, delay, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' },
      );
      // Jangan biarkan WAAPI menggantung: transform sisa pada ancestor
      // mengubah containing block elemen fixed (Generate melayang) dan
      // memicu ghost compositing di Brave Android.
      animation.onfinish = () => animation.cancel();
    });
  }, [revealed]);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>; 
    if (isLoading) {
        setLoadingPhase(0);
        interval = setInterval(() => {
            setLoadingPhase(prev => (prev + 1) % LOADING_MESSAGES.length);
        }, 2500);
    }
    return () => clearInterval(interval);
  }, [isLoading]);

  useEffect(() => {
    return () => {
        if (image?.previewUrl && image.previewUrl.startsWith('blob:')) {
            URL.revokeObjectURL(image.previewUrl);
        }
        if (backImage?.previewUrl && backImage.previewUrl.startsWith('blob:')) {
            URL.revokeObjectURL(backImage.previewUrl);
        }
    };
  }, [image, backImage]);

  const showToast = (message: string, type: ToastType = 'info') => {
    const id = Date.now().toString();
    // Toasts get screenshotted/shared: never show key material in them.
    const safeMessage = sanitizeErrorMessage(
      message,
      parseApiKeys(localStorage.getItem('miux_api_key'))
    );
    setToasts((prev) => [...prev, { id, type, message: safeMessage }]);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const scrollTopInstant = () => {
    // behavior auto mengalahkan scroll-behavior smooth global: posisi lama
    // (mis. dalam di arsip) tidak terbawa ke halaman hasil/input.
    window.requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'auto' }));
  };

  // Transisi halaman terarah: elemen lama keluar, halaman baru masuk dari arah tujuannya.
  const navigate = (page: NavPage) => {
    if (pageLeaving) return;
    // Mobile: halaman lama langsung unmount, halaman baru masuk dengan satu
    // animasi .tx-page. Tanpa fase exit yang menumpuk dua halaman.
    if (window.matchMedia('(max-width: 1023px)').matches) {
      if (page === 'create' && analysis && !isLoading) setAnalysis(null);
      setActivePage(page);
      scrollTopInstant();
      return;
    }
    if (page === activePage) {
      // STUDIO saat hasil tampil = kembali ke input studio, bukan no-op.
      if (page === 'create' && analysis && !isLoading) {
        setPageLeaving(true);
        window.setTimeout(() => {
          setAnalysis(null);
          setPageLeaving(false);
          scrollTopInstant();
        }, 190);
      } else {
        scrollTopInstant();
      }
      return;
    }
    setPageLeaving(true);
    window.setTimeout(() => {
      setActivePage(page);
      setPageLeaving(false);
      scrollTopInstant();
    }, 190);
  };

  const handleSaveApiKey = (key: string, baseUrl?: string, model?: string) => {
      const cleanBaseUrl = baseUrl || '';
      const cleanModel = model || 'auto';
      localStorage.setItem('miux_api_key', key);
      localStorage.setItem('miux_base_url', cleanBaseUrl);
      localStorage.setItem('miux_model', cleanModel);
      setModelName('Google AI (Auto)');
      setApiKey(key);
      setShowApiKeyModal(false);
      showToast("API Key Google AI Studio Berhasil Diaktifkan", 'success');
  };

  const clearApiKey = () => {
      localStorage.removeItem('miux_api_key');
      setApiKey('');
      setShowApiKeyModal(true);
      showToast("API Key Direset", 'info');
  };

  const autoSaveToHistory = async (img: UploadedImage, result: AnalysisResponse, modelType: string, sceneCount: number, chaosLevel: number, narrationStyle: NarrationStyle, secondaryImage?: UploadedImage | null) => {
      try {
          const newItem: HistoryItem = {
              id: Date.now().toString(),
              timestamp: Date.now(),
              mode: 'outfit',
              image: img,
              backImage: secondaryImage || undefined,
              analysis: result,
              modelType: modelType,
              genParams: {
                  sceneCount,
                  chaosLevel,
                  narrationStyle
              }
          };
          await saveHistoryItem(newItem);
      } catch (e) {
          console.error("Auto-save failed", e);
      }
  };

  // HANDLER: Outfit Realism Mode (The Only Mode)
  const handleOutfitAnalysisCompleteWithModel = (result: AnalysisResponse, mainImage: UploadedImage, modelType: string, sceneCount: number, chaosLevel: number, narrationStyle: NarrationStyle, secondaryImage?: UploadedImage | null) => {
      setImage(mainImage);
      setBackImage(secondaryImage || null);
      setAnalysis(result);
      setLastModelType(modelType);
      setCurrentSceneCount(sceneCount);
      setCurrentChaosLevel(chaosLevel);
      setCurrentNarrationStyle(narrationStyle);
      setResultKey(k => k + 1);
      scrollTopInstant();
      showToast("Visual Studio Tercipta.", 'success');
      autoSaveToHistory(mainImage, result, modelType, sceneCount, chaosLevel, narrationStyle, secondaryImage);
  }

  // HANDLER: Load From History
  const handleLoadHistory = (item: HistoryItem) => {
      setImage(restoreUploadedImage(item.image));
      setBackImage(restoreUploadedImage(item.backImage));
      setAnalysis(item.analysis);
      setLastModelType(item.modelType);
      // Restore params if available, otherwise default
      if (item.genParams) {
          setCurrentSceneCount(item.genParams.sceneCount);
          setCurrentChaosLevel(item.genParams.chaosLevel);
          if (item.genParams.narrationStyle) setCurrentNarrationStyle(item.genParams.narrationStyle);
      } else {
          // Fallback based on result length
          setCurrentSceneCount(item.analysis.concepts[0]?.scenes.length || 5);
          setCurrentChaosLevel(3);
          setCurrentNarrationStyle('monolog');
      }
      setResultKey(k => k + 1);
      setPageLeaving(false);
      setActivePage('create');
      scrollTopInstant();
      showToast("Arsip Studio Dimuat.", 'success');
  };

  const handleRegenerateSingle = async (index: number) => {
    if (!image || !analysis) return;
    setRegeneratingIndices(prev => new Set(prev).add(index));
    
    try {
        // Use currentSceneCount and currentChaosLevel
        const newConcept = await regenerateSingleConcept(
            apiKey, 
            image.base64, 
            image.mimeType, 
            { ...options, sceneCount: currentSceneCount }, 
            lastModelType,
            currentChaosLevel,
            backImage
        );
        
        setAnalysis(prevAnalysis => {
            if (!prevAnalysis) return prevAnalysis;
            const updatedConcepts = [...prevAnalysis.concepts];
            updatedConcepts[index] = newConcept;
            const newAnalysis = { ...prevAnalysis, concepts: updatedConcepts };
            
            autoSaveToHistory(image, newAnalysis, lastModelType || 'Viral Cute Asian Girl (TikTok Celeb Aesthetic)', currentSceneCount, currentChaosLevel, currentNarrationStyle, backImage);
            return newAnalysis;
        });
        
        showToast(`Konsep ${index + 1} Diperbarui (Lv.${currentChaosLevel}).`, 'success');
        
    } catch (err: any) {
        console.error("Failed to regenerate single concept", err);
        showToast(`Gagal: ${err?.message || 'Terjadi kesalahan sistem.'}`, 'error');
    } finally {
        setRegeneratingIndices(prev => {
            const next = new Set(prev);
            next.delete(index);
            return next;
        });
    }
  };

  const backToStudio = () => {
    setAnalysis(null);
    scrollTopInstant();
  };

  const handleClearImage = () => {
    if (image?.previewUrl && image.previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(image.previewUrl);
    }
    if (backImage?.previewUrl && backImage.previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(backImage.previewUrl);
    }
    setImage(null);
    setBackImage(null);
    setAnalysis(null);
  };

  return (
    <div className={`min-h-dvh relative text-zinc-800 font-sans overflow-hidden selection:bg-zinc-100 selection:text-zinc-700 flex flex-col bg-[#fafafa] ${revealed ? '' : 'pre-reveal'}`}>

      <ToastContainer toasts={toasts} removeToast={removeToast} />

      {/* STUDIO BACKGROUND */}
      <StudioBackground />

      <WelcomeModal key={introKey} isOpen={showWelcome} onRevealStart={() => setRevealed(true)} onClose={() => setShowWelcome(false)} />
      <ApiKeyModal isOpen={showApiKeyModal} onSave={handleSaveApiKey} onClose={() => setShowApiKeyModal(false)} />

      {/* HEADER: STUDIO EDITION */}
      <Header onOpenSettings={() => setShowApiKeyModal(true)} onShowWelcome={() => { setRevealed(false); setIntroKey(k => k + 1); setShowWelcome(true); }} revealed={revealed} modelName={modelName} keyCount={parseApiKeys(apiKey).length} />

      <main className={`app-main max-w-7xl mx-auto px-4 sm:px-6 flex-grow w-full relative z-10 ${revealed ? '' : 'pointer-events-none'}`}>

        {activePage === 'create' && (
            <div key={`create-${analysis ? resultKey : 'studio'}`} className={`tx-page w-full min-w-0 ${pageLeaving ? 'tx-exit tx-from-left' : analysis ? 'tx-result' : 'tx tx-from-left'}`} style={analysis && !pageLeaving ? { ["--tx-opacity" as string]: ".65", ["--tx-x" as string]: "0px", ["--tx-y" as string]: "10px", ["--tx-dur" as string]: ".38s" } : undefined}>
                {!analysis ? (
                    <div className="bg-white border border-zinc-200 rounded-3xl shadow-[0_24px_64px_rgba(0,0,0,0.16)] relative">
                         {/* Top Accent Line */}
                         <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-white to-transparent"></div>

                         <OutfitStudio
                            apiKey={apiKey}
                            onAnalysisComplete={handleOutfitAnalysisCompleteWithModel}
                            isLoading={isLoading}
                            initialImage={image}
                            initialBackImage={backImage}
                            initialModelType={lastModelType}
                            initialSceneCount={currentSceneCount}
                            initialChaosLevel={currentChaosLevel}
                            initialNarrationStyle={currentNarrationStyle}
                            onClearImage={handleClearImage}
                            onOpenApiKeyModal={() => setShowApiKeyModal(true)}
                            onGenerateFloatChange={setGenerateFloating}
                            onNavigate={navigate}
                         />
                    </div>
                ) : (
                    <div className="space-y-8 w-full min-w-0">
                         {/* Result Header */}
                         <div className="tx-result flex items-center gap-4 sm:gap-6 p-4 bg-white border border-zinc-200 rounded-2xl shadow-[0_1px_2px_rgba(0,0,0,0.04)]" style={{ ["--tx-opacity" as string]: ".6", ["--tx-delay" as string]: "20ms", ["--tx-x" as string]: "0px", ["--tx-y" as string]: "-14px" }}>
                            <div className="flex gap-2 shrink-0">
                                <img src={uploadedImageSrc(image)} alt="Depan" className="w-16 h-16 sm:w-20 sm:h-20 object-cover rounded-xl border border-zinc-300 shadow-md" />
                                {backImage && (
                                    <img src={uploadedImageSrc(backImage)} alt="Belakang" className="w-16 h-16 sm:w-20 sm:h-20 object-cover rounded-xl border border-zinc-300 shadow-md" />
                                )}
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                    <span className="w-1.5 h-1.5 rounded-full bg-zinc-950"></span>
                                    <span className="text-[11px] font-mono uppercase tracking-widest text-zinc-950 font-semibold">3 · Hasil</span>
                                </div>
                                <h3 className="text-zinc-950 font-bold text-base sm:text-lg truncate mt-0.5">Tiga konsep siap</h3>
                                <p className="text-[11px] sm:text-xs text-zinc-400 mt-1 uppercase tracking-widest font-mono">
                                    {isLoading ? LOADING_MESSAGES[loadingPhase] : `Selesai · ${currentSceneCount} scene per konsep`}
                                </p>
                            </div>
                            {!isLoading && (
                                <button
                                    onClick={backToStudio}
                                    title="Kembali ke Studio Input"
                                    className="w-11 h-11 flex items-center justify-center bg-zinc-100 border border-zinc-200 hover:border-zinc-300 text-zinc-800 hover:text-zinc-950 rounded-xl transition-all shadow-sm shrink-0"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-5 h-5">
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 15L3 9m0 0l6-6M3 9h12a6 6 0 010 12h-3" />
                                    </svg>
                                </button>
                            )}
                         </div>

                         {/* Loading Bar */}
                         {isLoading && (
                             <div className="h-1 w-full bg-zinc-100 rounded-full overflow-hidden">
                                 <div className="h-full bg-zinc-950 animate-progress "></div>
                             </div>
                         )}

                         {/* Concepts */}
                         {analysis && (
                             <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 xl:grid-cols-3 items-start w-full min-w-0">
                                 {analysis.concepts.map((concept, idx) => (
                                    <div key={idx} className="tx-result w-full min-w-0" style={{ ["--tx-opacity" as string]: ".55", ["--tx-delay" as string]: `${45 + idx * 45}ms`, ["--tx-x" as string]: `${(idx - 1) * 22}px`, ["--tx-y" as string]: "20px" }}>
                                    <ConceptCard
                                        key={idx}
                                        concept={concept}
                                        index={idx}
                                        defaultOpen={idx === 0}
                                        options={options}
                                        onRegenerate={() => handleRegenerateSingle(idx)}
                                        isRegenerating={regeneratingIndices.has(idx)}
                                        originalImage={image}
                                        backImage={backImage}
                                        apiKey={apiKey}
                                    />
                                    </div>
                                ))}
                             </div>
                         )}
                    </div>
                )}
            </div>
        )}

        {activePage === 'library' && (
            <div className={`tx-page ${pageLeaving ? 'tx-exit tx-from-right' : 'tx tx-from-right'}`}>
                <div className="text-center mb-6">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-zinc-950 bg-zinc-100 text-zinc-950 font-mono text-[11px] uppercase tracking-widest mb-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-zinc-950"></span>
                      Arsip
                    </div>
                    <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950">Hasil sebelumnya</h2>
                </div>
                <HistoryGallery isActive={activePage === 'library'} onLoadItem={handleLoadHistory} />
            </div>
        )}

      </main>

      {/* BOTTOM NAVIGATION BAR */}
      <BottomNav activePage={activePage} setActivePage={navigate} revealed={revealed} forceHidden={generateFloating && activePage === 'create' && !analysis} />

    </div>
  );
};

export default App;