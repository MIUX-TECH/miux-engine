import type { VercelRequest, VercelResponse } from '@vercel/node';
import { generateOutfitConcepts } from '../_lib/geminiService.js';
import { parseApiKeys, sanitizeErrorMessage } from '../../shared/apiKeys.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const { apiKey, base64, mimeType, modelType, sceneCount, chaosLevel, narrationStyle, backImage, baseUrl, model, isWearable } = req.body;

    if (!base64) return res.status(400).json({ error: 'Missing base64 image data' });

    const result = await generateOutfitConcepts(
      apiKey || process.env.API_KEY || '',
      base64,
      mimeType || 'image/jpeg',
      modelType || 'Viral Cute Asian Girl (TikTok Celeb Aesthetic)',
      sceneCount || 3,
      chaosLevel || 3,
      narrationStyle || 'monolog',
      backImage || null,
      baseUrl,
      model,
      typeof isWearable === 'boolean' ? isWearable : undefined
    );

    res.json(result);
  } catch (error: any) {
    console.error('[API] analyze-outfit error:', sanitizeErrorMessage(error?.message || error, parseApiKeys(req.body?.apiKey || process.env.API_KEY)));
    res.status(500).json({ error: sanitizeErrorMessage(error?.message || 'Internal server error', parseApiKeys(req.body?.apiKey || process.env.API_KEY)) });
  }
}
