import { AnalysisResponse, GenerationOptions, UGCConcept, UploadedImage } from '../types';
import { parseApiKeys, sanitizeErrorMessage } from '../../../shared/apiKeys';

const API_BASE = '/api/ai';

const getClientAiConfig = () => {
  const baseUrl = (typeof window !== 'undefined' && window.localStorage)
    ? localStorage.getItem('miux_base_url') || ''
    : '';
  const model = (typeof window !== 'undefined' && window.localStorage)
    ? localStorage.getItem('miux_model') || ''
    : '';
  return { baseUrl, model };
};


// Retry otomatis klien: generate sesekali menabrak batas function Vercel
// 60 detik (504) atau timeout server terstruktur. User tidak perlu melihat
// kegagalan itu — coba lagi dengan jeda, rotasi key/model di server akan
// mengambil kombinasi berikutnya. Error permanen (400/401/403) tidak di-retry.
const RETRYABLE_STATUS = new Set([408, 425, 429, 500, 502, 503, 504]);
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

async function fetchWithRetry(path: string, body: unknown, apiKey: string): Promise<any> {
  const maxAttempts = 3;
  let lastError: Error | null = null;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 55_000);
    try {
      const res = await fetch(path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (res.ok) return res.json();
      const err = await res.json().catch(() => ({ error: res.statusText }));
      const message = sanitizeErrorMessage(err.error || 'Generation failed', parseApiKeys(apiKey));
      lastError = new Error(message);
      const retryable = RETRYABLE_STATUS.has(res.status) || /GENERATION_TIMEOUT|timeout|timed out/i.test(message);
      if (!retryable || attempt === maxAttempts) throw lastError;
    } catch (e: any) {
      clearTimeout(timer);
      if (e === lastError) throw e;
      // Abort (timeout klien) dan error jaringan: retryable.
      lastError = e?.name === 'AbortError'
        ? new Error('Generate melewati batas waktu, mencoba lagi otomatis…')
        : e;
      if (attempt === maxAttempts) throw lastError;
    }
    await sleep(attempt === 1 ? 1_500 : 4_000);
  }
  throw lastError || new Error('Generation failed');
}

export async function generateOutfitConcepts(
  apiKey: string,
  base64: string,
  mimeType: string,
  modelType: string,
  sceneCount: number,
  chaosLevel: number,
  narrationStyle: string,
  backImage?: UploadedImage | null,
  isWearable?: boolean
): Promise<AnalysisResponse> {
  const { baseUrl, model } = getClientAiConfig();
  return fetchWithRetry(`${API_BASE}/analyze-outfit`, { apiKey, base64, mimeType, modelType, sceneCount, chaosLevel, narrationStyle, backImage, baseUrl, model, isWearable }, apiKey);
}

export async function regenerateSingleConcept(
  apiKey: string,
  base64: string,
  mimeType: string,
  options: GenerationOptions,
  modelType?: string,
  chaosLevel?: number,
  backImage?: UploadedImage | null
): Promise<UGCConcept> {
  const { baseUrl, model } = getClientAiConfig();
  return fetchWithRetry(`${API_BASE}/regenerate`, { apiKey, base64, mimeType, options, modelType, chaosLevel, backImage, baseUrl, model }, apiKey);
}

export async function generateEditedImage(
  apiKey: string,
  base64: string,
  mimeType: string,
  prompt: string,
  references?: UploadedImage | null
): Promise<string> {
  const { baseUrl, model } = getClientAiConfig();
  const data = await fetchWithRetry(`${API_BASE}/edit-image`, { apiKey, base64, mimeType, prompt, references, baseUrl, model }, apiKey);
  return data.image;
}

export async function generateSpeech(
  apiKey: string,
  text: string,
  config: any
): Promise<string> {
  const { baseUrl, model } = getClientAiConfig();
  const data = await fetchWithRetry(`${API_BASE}/generate-audio`, { apiKey, text, config, baseUrl, model }, apiKey);
  return data.audio;
}

