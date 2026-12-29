import { GoogleGenAI, Type, Schema, GenerateContentResponse } from "@google/genai";
import { parseApiKeys, sanitizeErrorMessage } from "../../shared/apiKeys.js";

export { parseApiKeys, sanitizeErrorMessage };
import { AnalysisResponse, GenerationOptions, UGCConcept, ProductData, UploadedImage } from "./types.js";
import {
    pickWeightedRandom,
    getHandPoolForModel,
    resolveCameraMotion,
    getHandActivityPool,
    getHumanActivityPool,
    getCameraAnglePool,
    getStylePool,
    getHumanImperfectionPool,
    POOL_HAND_ACTIVITY,
    POOL_HAND_LOCATION,
    POOL_HAND_IMPERFECTION,
    HUMAN_STYLE_POOLS,
    POOL_HUMAN_LOCATION,
    POOL_HUMAN_ACTIVITY,
    POOL_HUMAN_IMPERFECTION,
    POOL_LIGHTING_STYLES,
    POOL_CAMERA_ANGLE,
    POOL_CAMERA_ANGLE_FACELESS,
    POOL_VIDEO_ARTIFACTS,
    mapModelToStyleKey,
    pickConditioned,
    pickLocationConditioned,
    findHardConflicts,
    pickLookAndLocation
} from "./entropyEngine.js";
import { sampleSceneMatrix, sceneMatrixPromptBlock, ScenePlan, validateScenePlans, targetSemanticKey, cameraBase, areaKeyFor, locationAreaExplicit, scrubForeignLocationText, AREA_LABEL_ID, stripConditionalHood, spotContextOk, accessoryOk, scrubAccessoryText, artifactOkForArea, sanitizeVideoArtifact, seatSpotOk, CONTINUITY_RELOCATE_RE, CONTINUITY_NEW_ELEMENT_RE, CONTINUITY_NEW_PROP_RE, CONTINUITY_CAMERA_RE, NO_ADDED_PROP, BEAT2_GARMENT_ACTION_RE, scrubStrategyContradictions, STRATEGY_CONTRADICTION_RE, ProductCategory, normalizeProductCategory, inferCategoryFromDesign, categoryTextOk, lookOkForCategory, scrubLookForCategory } from "./scenePlan.js";

// === 1. VISUAL DNA & NEGATIVE PROMPTS ===
const HYPER_REALISM_BASE = `
(RAW PHOTO, IPHONE 15 PRO MAX SNAPSHOT 9 16). style of viral tiktok photo, amateur photography style, authentic look, unedited, natural film grain.
SKIN/FACE RULES: authentic unretouched skin texture, natural skin details, imperfect lighting, raw candid photo, 4k, ultra-realistic.
DETAILS: natural hair dynamics, sharp eyes, realistic skin texture without AI smoothing. Natural beauty marks permitted.
`;

// Scene belakang: wajah tidak terlihat, base foto TIDAK membawa
// SKIN/FACE RULES / sharp eyes (kontradiksi back perspective).
const HYPER_REALISM_BASE_BACK = `
(RAW PHOTO, IPHONE 15 PRO MAX SNAPSHOT 9 16). style of viral tiktok photo, amateur photography style, authentic look, unedited, natural film grain, back view.
BACK RULES: back design fully visible and readable, natural fabric texture, imperfect lighting, raw candid photo, 4k, ultra-realistic.
DETAILS: natural hair dynamics from behind, realistic garment drape without AI smoothing.
`;

const RAW_NEGATIVE_PROMPT = `
cartoon, 3D render, anime, illustration, painting, extra text, watermark, screenshot UI, phone status bar, app buttons, distorted lettering, low quality, distorted face, bad anatomy, extra fingers,
posing, model behavior, expressive acting,
cinematic lighting, studio lighting, beauty filter, AI glow, plastic skin, skin smoothing,
perfect symmetry, airbrushed, digital art, professional photoshoot.
`;

const VIDEO_NEGATIVE_PROMPT = `
no face morphing
no extra fingers
no limb distortion
no logo distortion
no text warping
no background warping
no garment morphing
no uncontrolled spin
no garment side without a reference photo
no extra text beyond the referenced garment design
no watermark
no screenshot UI, phone status bar or app buttons
no camera jump
no location change
no background change
no teleporting
no new props appearing
no new accessories appearing
no people or animals entering the frame
no lighting shift
no flicker
no blur pumping
no artificial glow
no beauty filter
`;

// Faceless: base tanpa aturan kulit/wajah/rambut/mata sama sekali.
const HYPER_REALISM_BASE_FACELESS = `
(RAW PHOTO, IPHONE 15 PRO MAX SNAPSHOT 9 16). style of viral tiktok photo, amateur photography style, authentic look, unedited, natural film grain.
BODY-ONLY RULES: neck-down torso framing only, authentic fabric texture, imperfect lighting, raw candid photo, 4k, ultra-realistic.
DETAILS: realistic garment drape, seam and fabric texture without AI smoothing.
`;
export const FACELESS_LOCK = `FACELESS / BODY-ONLY LOCK (MANDATORY, OVERRIDES EVERYTHING ABOVE): Neck-down crop only. The frame starts below the neck at collarbone level. Head and face completely outside the frame for the entire shot. Focus only on torso, arms, hands, garment drape, silhouette, and fabric motion.`;
export const FACELESS_NEGATIVE = `NEGATIVE (FACELESS): no face, no head, no eyes, no mouth, no chin, no jawline, no ears, no hair, no makeup, no portrait, no headshot, no eye-level framing, no facial expression.`;
export const isFacelessModel = (modelType?: string): boolean => {
    const t = (modelType || '').toLowerCase();
    return t.includes('faceless') || t.includes('body only');
};
// Scrub deterministik teks Gemini untuk Faceless: klausa yang menyebut
// wajah/kepala/rambut/ekspresi dibuang utuh, bukan diganti kata per kata,
// supaya prompt final tidak membawa instruksi berwajah yang tersisa.
const FACELESS_LEAK_RE = /\b(face|facial|head|chin|jawline|ears?|eyes?|eyelash|mouth|lips?|teeth|smile|smiling|grin|grinning|laughing|laugh|hair|makeup|lipstick|sunglasses|glasses|forehead|cheeks?|nose|portrait|headshot|selfie|expression|gaze|glance|glancing|blink|wink|winking|nod|nodding|eyeliner|mascara|freckles|blush|pupils|temples)\b|eye[-\s]level|looking (at|towards?|into) (the )?camera|eye contact/i;
export const sanitizeFacelessText = (raw: any, fallback: string): string => {
    const text = typeof raw === 'string' ? raw.trim() : '';
    if (!text) return fallback;
    const clauses = text.split(/(?<=[.!?])\s+|;\s*|,\s+(?=(?:with|wearing|holding|standing|sitting|walking|looking|smiling|laughing)\b)/i)
        .map(c => c.trim()).filter(Boolean);
    const kept = clauses.filter(c => !FACELESS_LEAK_RE.test(c));
    const out = kept.join(' ').replace(/\s{2,}/g, ' ').replace(/\s+([,.;])/g, '$1').trim();
    return out && !FACELESS_LEAK_RE.test(out) ? out : fallback;
};

const HYPER_REALISM_VIDEO_BASE = `
(RAW VIDEO, IPHONE 15 PRO MAX FOOTAGE).
viral tiktok style, authentic kinetic realism, unedited, natural film grain, realistic fabric drape and gravity physics, no cinematic grading, no HDR look.
`;

// Artefak video dipilih setelah lokasi konsep diketahui, difilter per area
// indoor/outdoor lokasi itu (fluorescent bukan outdoor, hujan bukan indoor).
export const pickVideoArtifact = (locationDesc: string, chaosLevel: number, recentPicks: Set<string>): { label: string; weight: number } => {
    const area = areaKeyFor(locationDesc);
    const pool = POOL_VIDEO_ARTIFACTS.filter(a => artifactOkForArea(a.label, area));
    return pickWeightedRandom(pool.length ? pool : POOL_VIDEO_ARTIFACTS, chaosLevel, true, recentPicks);
};

const VIDEO_TRAINING_RULES = `
>>> VIDEO GENERATION TRAINING & KINETIC RULES <<<
- One continuous 10-second shot, 4 beats (0-2, 2-4.5, 4.5-7, 7-10s), no cuts. Product clearly visible in every beat, stylish edgy candid.
- CONTINUITY PER SCENE: one scene stays at ONE fixed spot from the first frame to the last; the subject is already at that spot in the companion photo and in frame 1. The 4 beats are stages of ONE movement continued in place, never separate actions and never a move to another spot. Props and accessories are only those already visible in the companion photo; nothing and nobody new appears mid-video. Different scenes may use different nearby correlated spots in the same area.
- Realistic subject motion in place: natural weight shift, adjusting posture, breathing, natural hand gestures, or casual in-place interaction.
- Natural garment & fabric physics: fabric sways naturally with the in-place movement, folds crease organically under gravity, seams and hemline respond to motion.
- CRITICAL PERSPECTIVE LOCK:
  * Strict single-perspective consistency with the scene's starting frame and active reference ('front' or 'back').
  * NEVER rotate 180° or 360° around the subject, in any scene. Front scenes stay front and back scenes stay back for the whole shot; there is no turn-reveal.
  * If the scene shows front, camera and model stay within a frontal 35° arc. If showing back (side=back, back reference supplied), stay exclusively on the rear angle and keep the back design readable.
- Controlled camera dynamics at the same spot: gentle push-in, small arc or slide, tilt to the product detail, or authentic handheld micro-shake. The camera never reveals a new location or foreground prop. Avoid abrupt jerky pan/tilt while zooming.
`;

// === 5. SCHEMAS ===
const visualStructureSchema = {
    type: Type.OBJECT,
    description: "Detailed visual breakdown for Image Generation. MUST BE IN ENGLISH.",
    properties: {
        subject_desc: { type: Type.STRING, description: "FULL VISUAL DESCRIPTION. Include specific details: 'authentic skin', 'natural texture', 'real lighting'." },
        action_pose: { type: Type.STRING, description: "EXACT action in ENGLISH. e.g. 'shielding eyes from light'." },
        product_placement: { type: Type.STRING, description: "Where is the product? e.g. 'worn naturally' OR 'placed on marble table'." },
        lighting_atmosphere: { type: Type.STRING, description: "Specific lighting instruction in ENGLISH." },
        camera_angle: { type: Type.STRING, description: "Specific camera angle in ENGLISH." },
        spot: { type: Type.STRING, description: "Nearby correlated spot from scene matrix." },
        shot_size: { type: Type.STRING, description: "Shot size from scene matrix." }
    },
    required: ["subject_desc", "action_pose", "product_placement", "lighting_atmosphere", "camera_angle"]
};

const videoStructureSchema = {
    type: Type.OBJECT,
    description: "Detailed motion breakdown for Video Generation. MUST BE IN ENGLISH.",
    properties: {
        subject_movement: { type: Type.STRING, description: "Stages of ONE in-place movement at the scene spot with realistic fabric drape and gravity physics (e.g., 'Already at the spot, she shifts weight in place, reveals the product, holds the detail, then finishes the target gesture without leaving the spot'). Same spot and background throughout; no new props, accessories, people or animals appear. KEEP SUBJECT ANGLE CONSISTENT WITH ACTIVE REFERENCE. NO 180-degree or 360-degree turns in any scene; front stays front, back stays back." },
        scene_atmosphere: { type: Type.STRING, description: "Lighting and mood details. e.g. 'Harsh overhead fluorescent, slight green tint, natural shadows'." },
        micro_story: { type: Type.STRING, description: "Short emotional context and kinetic intention. e.g. 'Subject is feeling confident, striding down the street, checking cuff before pausing.'" },
        camera_motion: { type: Type.STRING, description: "Specific camera movement and framing at the same spot. e.g. 'Gentle push-in on the product then hold, subtle handheld micro-shake, background unchanged'." },
        product_placement: { type: Type.STRING, description: "How the product is shown and remains stable. e.g. 'Logo and graphic print on chest clearly visible, fabric creases responding naturally to movement'." },
        engine_safety_rules: { type: Type.STRING, description: "Safety rules and perspective lock: no 180-degree or 360-degree turns in any scene; the scene side (front or back) is held for the whole shot." },
        beats: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Exactly 4 short beat strings for 10s video in order: stages of one in-place movement at the same spot (start, reveal, detail, target)." }
    },
    required: ["subject_movement", "scene_atmosphere", "micro_story", "camera_motion", "product_placement", "engine_safety_rules"]
};

const conceptProperties = {
  title: { type: Type.STRING, description: "Judul konsep (Bahasa Indonesia)." },
  product_design: {
    type: Type.OBJECT,
    description: "Garment design read from the reference photos. Transcribe clearly legible garment text EXACTLY; ignore watermarks, screenshot UI and background text. If text is not legible, describe placement/size/color only, never invent words.",
    properties: {
      front_design: { type: Type.STRING, description: "Front design in English: garment color, placement, size, artwork color and EXACT legible text in single quotes. Inspect the chest closely: small lettering still counts. Only say 'Plain front, no visible design' if the front truly has no text, logo or artwork at all." },
      back_design: { type: Type.STRING, description: "Back design in English from the back reference: placement, size, artwork color and EXACT legible text in single quotes, every line. Generic wording like 'large text on the back' without the transcribed words is a failure. 'No back reference supplied' only if there is no back photo." },
      category: { type: Type.STRING, description: "Product category, exactly one of: top, hoodie, jacket, outer, bottom, skirt, dress. Judge by the garment itself, not the styling around it." },
      motif: { type: Type.STRING, description: "Pattern/motif/artwork description in English (e.g. plaid weave, landscape print, lace hem, rhinestone side panels), or 'none'." },
      label_text: { type: Type.STRING, description: "Visible garment label/brand text transcribed exactly in single quotes, or 'none'. Watermark text is NOT a label." },
      watermark_text: { type: Type.STRING, description: "Watermark or shop-name overlay text visible in the photo, transcribed, or 'none'. This must be excluded from generated output." },
      is_screenshot: { type: Type.BOOLEAN, description: "True if the reference is a phone screenshot with status bar, app UI or video controls." }
    },
    required: ["front_design", "back_design", "category", "motif", "label_text", "watermark_text", "is_screenshot"]
  },
  strategy: { type: Type.STRING, description: "Strategi (Bahasa Indonesia)." },
  viralCaption: { type: Type.STRING, description: "Caption sosmed (Bahasa Indonesia)." },
  hashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
  scenes: {
    type: Type.ARRAY,
    items: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        description: { type: Type.STRING },
        textOverlay: { type: Type.STRING },
        narration: { type: Type.STRING },
        voice_direction: { type: Type.STRING, description: "Instruksi cara membaca narasi (misal: nada, kecepatan, emosi)." },
        active_reference: { type: Type.STRING, description: "Copy the scene matrix side exactly: 'front' or 'back'." },
        visual_logic: visualStructureSchema,
        video_logic: videoStructureSchema
      },
      required: ["title", "description", "textOverlay", "narration", "voice_direction", "visual_logic", "video_logic"],
    },
  },
};

const fullResponseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
      concepts: {
          type: Type.ARRAY,
          description: "List of EXACTLY 3 unique video concepts. Must contain exactly 3 concept items.",
          items: {
              type: Type.OBJECT,
              properties: conceptProperties,
              required: ["title", "product_design", "strategy", "viralCaption", "hashtags", "scenes"]
          }
      }
  },
  required: ["concepts"]
};

const singleConceptSchema: Schema = {
  type: Type.OBJECT,
  properties: conceptProperties,
  required: ["title", "product_design", "strategy", "viralCaption", "hashtags", "scenes"],
};

const productScanSchema: Schema = {
    type: Type.OBJECT,
    properties: {
        name: { type: Type.STRING },
        category: { type: Type.STRING },
        usp: { type: Type.STRING },
        targetAudience: { type: Type.STRING },
        isWearable: { type: Type.BOOLEAN },
        visualSuggestions: {
            type: Type.OBJECT,
            properties: {
                setting: { type: Type.STRING },
                lighting: { type: Type.STRING },
                mood: { type: Type.STRING },
                cameraAngle: { type: Type.STRING }
            },
            required: ["setting", "lighting", "mood", "cameraAngle"]
        }
    },
    required: ["name", "category", "usp", "targetAudience", "isWearable", "visualSuggestions"]
};

// === 6. PROMPT ASSEMBLERS ===

const getVoicePersonaPrompt = (style: string): string => {
    switch(style) {
        case 'jaksel':
            return "Gaya Narasi: Anak Jaksel (Trendy & Campur Inggris). Gunakan kata-kata seperti 'literally', 'which is', 'jujurly', 'vibes'. Nada bicara santai tapi flexing.";
        case 'reviewer':
            return "Gaya Narasi: Reviewer Jujur (Sarkas & To-the-point). Kritis, tidak basa-basi, fokus pada detail material/jahitan/kualitas. Nada bicara tegas dan sedikit galak.";
        case 'asmr':
            return "Gaya Narasi: Soft Girl ASMR (Berbisik & Estetik). Sangat pelan, fokus pada suara gesekan material, gunakan kata-kata puitis/lembut dan menenangkan.";
        case 'hype':
            return "Gaya Narasi: Hypebeast / Streetwear Bro (Energetik). Cepat, agresif, gunakan kata 'Bro', 'Gils', 'Cop or Drop', 'Sumpah ini keren banget'.";
        case 'sales':
            return "Gaya Narasi: Sales SPG (Hard Selling & Ramah). Fokus jualan, gunakan kata 'Kakak', 'Promo', 'Checkout sekarang', 'Jangan sampai kehabisan'.";
        case 'storytime':
            return "Gaya Narasi: Storytime (Curhat TikTok). Dimulai dengan 'Get ready with me sambil cerita...' atau 'Sumpah kalian harus tau...'. Mengalir seperti sedang bercerita ke teman dekat.";
        case 'monolog':
        default:
            return "Gaya Narasi: Monolog (Satu Suara). Natural, informatif, dan engaging seperti kreator TikTok pada umumnya.";
    }
};

// Guard pasca-generate: Gemini kadang menggabungkan dua aktivitas pool
// dengan " or " (mis. "Holding bouquet ... or browsing vinyl ...").
// Potong alternatif kedua hanya bila pola itu jelas dua aksi utuh:
// segmen sebelum " or " panjang (>=4 kata), kata sebelum "or" bukan gerund
// (itu alternatif verba sah, mis. "talking or looking aside"), dan segmen
// sesudahnya diawali gerund. Frasa sah "collar or neckline" tidak tersentuh.
export const sanitizeActionText = (raw: any): string => {
    const text = typeof raw === 'string' ? raw.trim() : '';
    if (!text) return text;
    const match = text.match(/^(.+?)\s+or\s+([A-Za-z]+ing\b.*)$/i);
    if (!match) return text;
    const before = match[1].trim();
    const beforeWords = before.split(/\s+/);
    const lastWord = beforeWords[beforeWords.length - 1].replace(/[^A-Za-z]/g, '');
    if (beforeWords.length < 4) return text;
    if (/ing$/i.test(lastWord)) return text;
    return before.replace(/[\s,;]+$/, '');
};


// Guard pasca-generate: pool sudah bersih dari angle belakang, tapi Gemini
// kadang menulis sendiri frasa over-the-shoulder / back POV yang melawan
// frontal lock. Ganti frasa itu dengan padanan frontal aman. Scene dengan
// active_reference 'back' (ada foto belakang) tidak disentuh.
const FRONTAL_REPLACEMENTS: Array<[RegExp, string]> = [
    [/over[-\s]the[-\s]shoulder\s*(pov|view|shot|angle|perspective)?/gi, 'front-facing eye-level view'],
    [/behind[-\s]the[-\s]shoulder\s*(pov|view|shot|angle|perspective)?/gi, 'front-facing eye-level view'],
    [/\bover[-\s]shoulder\b/gi, 'front-facing'],
    [/\b(rear|back)[-\s](view|pov|angle|shot|perspective)\b/gi, 'front view'],
    [/\b(view|shot|angle|perspective)\s+from\s+behind\b/gi, 'front-facing view'],
    [/\bcamera\s+behind\s+(her|him|them|the\s+(model|subject|girl|woman|man|person))\b/gi, 'camera in front of the subject'],
    [/\bbehind\s+(her|his|their)\s+(back|shoulder|head)\b/gi, 'in front of the subject'],
    [/\bback\s+of\s+(her|his|their|the)\s+(head|neck|shoulder)\b/gi, 'front of the subject'],
    [/\b(turns?|turning|turned)\s+(her|his|their)?\s*back\s+(to|toward|towards)\s+(the\s+)?camera\b/gi, 'turns slightly toward the camera'],
    [/\bwalking\s+away\s+from\s+(the\s+)?camera\b/gi, 'walking toward the camera'],
    [/\bbacks?\s+into\s+(the\s+)?frame(\s+then\s+turns?\s+three[-\s]quarter)?\b/gi, 'steps into frame three-quarter facing camera'],
    [/\benters?\s+backwards?(\s+into\s+(the\s+)?frame)?\b/gi, 'enters facing camera three-quarter'],
    [/\bback[-\s]first\s+(entry|entrance)\b/gi, 'front three-quarter entry'],
    // Deskripsi Bahasa Indonesia
    [/\bdari\s+belakang\b/gi, 'dari depan'],
    [/\btampak\s+belakang\b/gi, 'tampak depan'],
    [/\bsudut\s+belakang\b/gi, 'sudut depan'],
];
const FACELESS_FRONTAL_REPLACEMENTS: Array<[RegExp, string]> = [
    [/over[-\s]the[-\s]shoulder\s*(pov|view|shot|angle|perspective)?/gi, 'neck-down front torso view'],
    [/behind[-\s]the[-\s]shoulder\s*(pov|view|shot|angle|perspective)?/gi, 'neck-down front torso view'],
    [/\bover[-\s]shoulder\b/gi, 'neck-down torso'],
    [/\b(rear|back)[-\s](view|pov|angle|shot|perspective)\b/gi, 'front torso view'],
    [/\b(view|shot|angle|perspective)\s+from\s+behind\b/gi, 'front torso view'],
    [/\bcamera\s+behind\s+(her|him|them|the\s+(model|subject|girl|woman|man|person))\b/gi, 'camera in front of the torso'],
    [/\bbehind\s+(her|his|their)\s+(back|shoulder|head)\b/gi, 'in front of the torso'],
    [/\bback\s+of\s+(her|his|their|the)\s+(head|neck|shoulder)\b/gi, 'front of the torso below the neck'],
    [/\b(turns?|turning|turned)\s+(her|his|their)?\s*back\s+(to|toward|towards)\s+(the\s+)?camera\b/gi, 'turns the torso slightly'],
    [/\bwalking\s+away\s+from\s+(the\s+)?camera\b/gi, 'walking toward the camera, neck-down framing'],
    [/\bbacks?\s+into\s+(the\s+)?frame(\s+then\s+turns?\s+three[-\s]quarter)?\b/gi, 'steps into frame neck-down front torso'],
    [/\benters?\s+backwards?(\s+into\s+(the\s+)?frame)?\b/gi, 'enters neck-down front torso'],
    [/\bback[-\s]first\s+(entry|entrance)\b/gi, 'neck-down front torso entry'],
    [/\bdari\s+belakang\b/gi, 'dari depan torso'],
    [/\btampak\s+belakang\b/gi, 'tampak depan torso'],
    [/\bsudut\s+belakang\b/gi, 'sudut depan torso'],
    [/eye[-\s]level/gi, 'waist-level neck-down'],
];
export const sanitizeFrontalAngleText = (raw: any, activeReference?: string, isFaceless: boolean = false): string => {
    const text = typeof raw === 'string' ? raw : '';
    if (!text) return text;
    // Scene back tetap boleh belakang, tapi Faceless tetap neck-down.
    if (activeReference === 'back' && !isFaceless) return text;
    let out = text;
    const replacements = isFaceless ? FACELESS_FRONTAL_REPLACEMENTS : FRONTAL_REPLACEMENTS;
    for (const [re, replacement] of replacements) {
        if (isFaceless && activeReference === 'back' && /rear|back|belakang|behind/.test(re.source) && !/over|behind[-\s]the/.test(re.source)) continue;
        out = out.replace(re, replacement);
    }
    return out.replace(/\s{2,}/g, ' ').replace(/\s+([,.;])/g, '$1').trim();
};

// Label strategi diturunkan dari lock pool yang benar-benar terundi
// (look/framing/hand + lokasi + aktivitas), bukan ditulis bebas Gemini,
// supaya label selalu sinkron dengan look konsepnya. Penjelasan marketing
// Gemini dipertahankan sesudahnya.
export interface ConceptLockLabel { look?: string; location?: string; activity?: string; hasBackImage?: boolean }

// Sanitasi ciri khas sebelum ditempel ke CHARACTER LOCK / label strategi:
// pool look lama mencampur pose dan outfit vibe ke dalam frasa Vibe
// (mis. "sitting comfortably on floor", "oversized tee energy"). Pose
// melawan aksi ScenePlan dan outfit vibe melawan produk referensi, jadi
// keduanya dibuang per frasa; yang dipertahankan hanya ciri karakter
// (rambut/hijab, wajah, makeup, ekspresi, aksesori signature).
const CHARACTER_POSE_PHRASE_RE = /\b(?:sitting|seated|standing|walking|leaning|lying|kneeling|crouching|perched|rotting in bed)\b[^,.;]*/gi;
const CHARACTER_OUTFIT_PHRASE_RE = /\b(?:oversized\s+)?(?:tee|t-shirt|shirt|hoodie|sweater|jacket|coat|blazer|dress|blouse|long-sleeve top)\b[^,.;]*|\b(?:oversized graphic streetwear|layered outfit|relaxed layers|tennis-inspired whites|all-black styling|wide-leg utility pants|baggy parachute cargo pants|low-rise cargo|relaxed fit denim|loose washed denim|loose vintage washed denim|selvedge denim|corduroy trousers|tailored trousers|tailored high-waist slacks|tailored pleated trousers|crisp neutral slacks|chunky sneakers|clean white sneakers|clean retro sneakers|worn-in sneakers|platform shoes)\b/gi;
export const sanitizeCharacterTrait = (look?: string): string => {
    let out = (look || '').trim();
    if (!out) return '';
    out = out
        .replace(CHARACTER_POSE_PHRASE_RE, '')
        .replace(CHARACTER_OUTFIT_PHRASE_RE, '')
        .replace(/\s+,/g, ',')
        .replace(/,\s*,+/g, ',')
        .replace(/,\s*\./g, '.')
        .replace(/\b(?:with|in|on|at|over|around)\s*([,.])/gi, '$1')
        .replace(/\s{2,}/g, ' ')
        .trim();
    return out;
};
export const deriveStrategyLabel = (lock: ConceptLockLabel | undefined, geminiStrategy: any, area?: string, plans?: ScenePlan[]): string => {
    const rawExplanation = typeof geminiStrategy === 'string' ? geminiStrategy.trim() : '';
    const planArea = plans?.[0]?.area || area;
    // Penjelasan Gemini dibersihkan dari lokasi asing DAN aktivitas yang
    // melawan prompt final (prop/phone/tangan menutup desain).
    const explanation = scrubStrategyContradictions(
        scrubAccessoryText(scrubForeignLocationText(rawExplanation, planArea), lock?.look));
    if (!lock || (!lock.look && !lock.location && !plans?.length)) return explanation;
    const parts: string[] = [];
    if (lock?.look) parts.push(`Look terkunci: ${sanitizeCharacterTrait(lock.look)}`);
    if (plans?.length && planArea) {
        // Lokasi strategi DARI PLAN: area spot yang benar-benar dipakai +
        // spot berdekatan antar-scene, bukan nama lokasi lock/Gemini yang
        // bisa mismatch dengan spot prompt.
        const spots = [...new Set(plans.map(pl => pl.spot))];
        parts.push(`lokasi ${AREA_LABEL_ID[planArea] || planArea} (spot berdekatan: ${spots.join('; ')})`);
        // Aktivitas strategi DARI PLAN: satu gerakan di tempat per scene
        // menuju target beat 4 plan, bukan aktivitas pool bebas yang bisa
        // menjanjikan plastic bag/phone/hand-over-print.
        const targets = plans.map(pl => pl.targetAction.replace(/,.*$/, ''));
        parts.push(`aktivitas satu gerakan diteruskan di spot yang sama tiap scene, target: ${targets.join('; ')}`);
    } else {
        if (lock?.location) {
            const lockArea = locationAreaExplicit(lock.location);
            const locationLabel = area && lockArea && lockArea !== area
                ? (AREA_LABEL_ID[area] || area)
                : lock.location.toLowerCase();
            parts.push(`lokasi ${locationLabel}`);
        }
        if (lock?.activity && accessoryOk(lock.activity, lock.look) && !STRATEGY_CONTRADICTION_RE.test(lock.activity)) {
            parts.push(`aktivitas ${lock.activity.trim().toLowerCase()}`);
        }
    }
    if (lock?.hasBackImage) parts.push('desain depan-belakang: scene depan dan belakang terpisah, tanpa berbalik');
    const head = parts.join(' · ') + '.';
    return explanation ? `${head} ${explanation}` : head;
};


// Fitur produk spesifik tidak terverifikasi dari referensi i2i tidak boleh
// dikarang Gemini/pool: print/logo/zipper/grafis dsb dibuang per klausa.
// Deskripsi produk tetap generik, permukaan persis foto referensi.
const INVENTED_FEATURE_RE = /\b(print|printed|logo|graphic|zipper|embroidery|embroidered|pocket|collar|hood|brand mark|chest emblem)\b/i;
export const scrubInventedProductFeatures = (raw: any, fallback: string): string => {
    const text = typeof raw === 'string' ? raw.trim() : '';
    if (!text) return fallback;
    const kept = text.split(/(?<=[.!?])\s+|;\s*|,\s+(?=(?:with|wearing|holding|standing|sitting|walking)\b)/i)
        .map(c => c.trim()).filter(c => c && !INVENTED_FEATURE_RE.test(stripConditionalHood(c)));
    const out = kept.join(' ').replace(/\s{2,}/g, ' ').trim();
    return out && !INVENTED_FEATURE_RE.test(stripConditionalHood(out)) ? out : fallback;
};
const GENERIC_PRODUCT = 'Product worn naturally, front surface exactly as in the reference photo, no invented print, logo, graphic, zipper or other unverified product features; product fully visible and unobstructed by hands, straps or props';

// Bagian negative prompt memang menyebut kata terlarang (mis. "no logo
// distortion", "logo" di daftar negative). Validator tidak boleh
// menghitung kata di bagian itu sebagai fitur karangan positif — bug
// lama: "logo" di VIDEO_NEGATIVE_PROMPT sendiri memicu
// video-invented-feature di SETIAP scene, fallback membuang subject_desc
// Gemini, dan ciri khas karakter hilang dari semua prompt final.
export const stripNegativeSections = (prompt: string): string => prompt
    // CHARACTER LOCK adalah teks pool sistem terpercaya (mis. look sah
    // "loosening collar button"), bukan karangan Gemini.
    .replace(/CHARACTER LOCK[^\n]*/gi, '')
    .replace(/PRODUCT DESIGN LOCK[^\n]*/gi, '')
    .replace(/NEGATIVE PROMPT:[\s\S]*$/i, '')
    .replace(/NEGATIVE \(FACELESS\):[^\n]*/gi, '')
    .replace(/no invented[^.;]*/gi, '')
    .replace(/no logo distortion/gi, '')
    .replace(/^\s*no [^\n]*$/gim, '');

// CHARACTER LOCK: look/ciri khas terundi sistem ditempel deterministik ke
// prompt foto+video manusia (sejajar FACELESS_LOCK), tidak bergantung
// parafrase subject_desc Gemini. Faceless & hands-only dikecualikan.
export const isHandsOnlyModel = (modelType?: string): boolean => /hands|review/i.test(modelType || '');
export const EXPLICIT_EXPRESSION_RE = /\b(expression|smile|smiling|smirk|deadpan|nonchalant|laughing|laugh|gaze|glance|glancing|cheerful|playful|confident|demeanor|attitude|focused|serene|calm|relaxed|contemplative|tired eyes|soft eyes|direct eyes|wink|grin|pout)\b/i;
export const DEFINED_HAIRSTYLE_RE = /\b(hijab|pashmina|bawal|bergo|shawl|turban|inner ninja|syar'i|segi empat|voile|scarf|curtain|comb-over|styling|blow dry|money piece|roots|buns?|cut|curls|braided|mop|braid|braids|ponytail|bangs|pigtails|fringe|bob|shag|mullet|perm|fade|chignon|updo|blowout|waves|layers|layered|wolf|hime|bed hair|bedhead|top knot|half-up|straight hair|curly hair|natural layers|wet hair|claw-clip|butterfly clips|ribbon braids|space buns|buzz|bowl|spiky|tied back|middle part|side part|comma hair|shadow perm|dandy|taper|crew|crop|fringe|mop-top|curtains|pompadour|pixie|undercut|shaved head|buzz cut|tips|strands|flyaways|side part|middle part|center part|parted|brushed back|slicked|tucked behind ears|hair)\b/i;
export const hasDefinedHairstyle = (trait: string): boolean => {
    const hairSegment = (trait.match(/Hair:\s*([^.]*)/i)?.[1] || trait).replace(/\b(bleached\s+)?(eye)?brows?\b/gi, '');
    return DEFINED_HAIRSTYLE_RE.test(hairSegment);
};
const ARCHETYPE_EXPRESSION_DEFAULT: Record<string, string> = {
    TIKTOK_GIRL: 'friendly candid smile with soft direct gaze',
    KOREAN_SOFTBOY: 'relaxed gentle gaze with a subtle smile',
    HIJAB_MUSLIMAH: 'warm gentle smile with calm gaze',
    HIJAB_CREATOR: 'cheerful candid smile with bright gaze',
    REALISTIC_STREET: 'relaxed candid smile with natural gaze',
    ELEGANT_POLISHED: 'polished calm expression with confident gaze',
    CLEAN_GIRL: 'fresh soft smile with relaxed gaze',
    EDGY_Y2K: 'deadpan confident expression with direct gaze',
    CORPORATE_SCBD: 'composed confident expression with a subtle smile',
    ATHLEISURE_RUNNER: 'focused energetic expression with determined gaze',
    VINTAGE_INDIE: 'contemplative relaxed expression with soft gaze',
    INDIE_SLEAZE_GRUNGE: 'deadpan nonchalant expression with direct gaze',
};
// Identitas archetype deterministik: subject prompt TIDAK lagi parafrase
// bebas Gemini (identitas "Viral Cute Asian Girl" bisa hilang dan trait
// ekstra karangan bisa inkonsisten antar scene). Subject dirakit sistem:
// identitas archetype + trait terkunci yang sama persis dengan CHARACTER
// LOCK, identik di foto dan video semua scene satu konsep.
export const ARCHETYPE_IDENTITY: Record<string, string> = {
    TIKTOK_GIRL: 'Viral Cute Asian Girl (TikTok Celeb aesthetic)',
    KOREAN_SOFTBOY: 'Handsome Korean Guy (cool softboy aesthetic)',
    HIJAB_MUSLIMAH: 'Hijab Muslimah Model (modest daily aesthetic)',
    HIJAB_CREATOR: 'Hijab Fashion Creator (modern pashmina aesthetic)',
    REALISTIC_STREET: 'Cool Gen-Z Boy (streetwear aesthetic)',
    ELEGANT_POLISHED: 'Chindo Girl (luxury elegant aesthetic)',
    CLEAN_GIRL: 'Clean Girl (minimalist glowing aesthetic)',
    EDGY_Y2K: 'Edgy Y2K Girl (flash photography aesthetic)',
    CORPORATE_SCBD: 'Corporate SCBD professional (smart casual aesthetic)',
    ATHLEISURE_RUNNER: 'Athleisure Runner (sporty lifestyle aesthetic)',
    VINTAGE_INDIE: 'Vintage Indie Blok M creative (retro chic aesthetic)',
    INDIE_SLEAZE_GRUNGE: 'Asian Indie Sleaze (grungy candid flash aesthetic)',
};
export const archetypeIdentity = (modelType?: string): string =>
    ARCHETYPE_IDENTITY[mapModelToStyleKey(modelType || '')] || ARCHETYPE_IDENTITY.TIKTOK_GIRL;
// Varian ekspresi default per archetype (3 varian semua archetype).
// Dipilih rotasi indeks konsep: konsep 0/1/2 dalam satu request pasti
// memakai ekspresi default berbeda, deterministik, tidak bergantung
// hash look yang bisa tabrakan antar konsep.
export const ARCHETYPE_EXPRESSION_VARIANTS: Record<string, string[]> = {
    TIKTOK_GIRL: ['friendly candid smile with soft direct gaze', 'playful half-smile with a sideways glance at the camera', 'cheerful grin with relaxed direct eyes'],
    KOREAN_SOFTBOY: ['relaxed gentle gaze with a subtle smile', 'soft half-smile glancing slightly off-camera', 'calm warm expression with direct eyes'],
    HIJAB_MUSLIMAH: ['warm gentle smile with calm gaze', 'soft cheerful smile with relaxed direct eyes', 'serene friendly expression glancing slightly off-camera'],
    HIJAB_CREATOR: ['cheerful candid smile with bright gaze', 'playful grin with a sideways glance at the camera', 'warm relaxed smile with soft direct eyes'],
    REALISTIC_STREET: ['relaxed candid smile with natural gaze', 'easy half-smile glancing off-camera', 'cheerful grin straight into the lens'],
    ELEGANT_POLISHED: ['polished calm expression with confident gaze', 'soft poised smile with relaxed direct eyes', 'serene confident look glancing slightly off-camera'],
    CLEAN_GIRL: ['fresh soft smile with relaxed gaze', 'calm gentle smile glancing slightly off-camera', 'bright natural smile with soft direct eyes'],
    EDGY_Y2K: ['deadpan confident expression with direct gaze', 'nonchalant smirk with a bored sideways glance', 'cool unimpressed stare straight into the lens'],
    CORPORATE_SCBD: ['composed confident expression with a subtle smile', 'relaxed professional smile with direct gaze', 'calm assured look glancing slightly off-camera'],
    ATHLEISURE_RUNNER: ['focused energetic expression with determined gaze', 'bright post-run grin with relaxed eyes', 'calm confident smile glancing off-camera'],
    VINTAGE_INDIE: ['contemplative relaxed expression with soft gaze', 'gentle half-smile glancing off-camera', 'warm candid smile with direct eyes'],
    INDIE_SLEAZE_GRUNGE: ['deadpan nonchalant expression with direct gaze', 'bored smirk with a sideways glance', 'cool tired stare straight into the lens'],
};
export const defaultExpressionFor = (look?: string, modelType?: string, conceptIndex: number = 0): string => {
    const key = mapModelToStyleKey(modelType || '');
    const variants = ARCHETYPE_EXPRESSION_VARIANTS[key] || ARCHETYPE_EXPRESSION_VARIANTS.TIKTOK_GIRL;
    const idx = ((conceptIndex % variants.length) + variants.length) % variants.length;
    return variants[idx];
};
// Scene belakang: wajah membelakangi kamera, ekspresi/gaze tidak terlihat
// dan tidak boleh dijanjikan (direct gaze di scene back = kontradiksi).
// Klausa ekspresi dibuang dari trait khusus sisi back, diganti postur.
// Trait wajah (makeup/blush/lip/brows/cheeks/skin wajah/ekspresi) tidak
// terlihat dari belakang: klausanya dibuang dari lock scene back SAJA,
// trait rambut/hijab/aksesori signature dipertahankan utuh.
export const BACK_FACE_TRAIT_RE = /\b(makeup|blush|lip tint|lip gloss|lip oil|lip balm|lipstick|eyeliner|mascara|eyeshadow|foundation|brows?|cheeks?|acne patch|glitter on cheeks|freckles|dimples?|septum|nose piercing|forehead|chin|jawline|chewing gum|bubblegum|gum bubble|mouth|teeth|tongue|dewy (skin|cheekbones)|glazed donut skin|skin glow|flushed|smile|smiling|smirk|deadpan|gaze|glance|glancing|eyes|grin|wink|pout|expression|laugh\w*)\b/i;
export const traitForSide = (look?: string, side?: string): string => {
    const trait = sanitizeCharacterTrait(look);
    if (!trait || side !== 'back') return trait;
    const kept = trait.split(/(?<=[.!?])\s+/).flatMap(sentence =>
        sentence.split(/,\s+/).filter(clause => clause.trim() && !BACK_FACE_TRAIT_RE.test(clause)));
    // Frasa wajah yang menempel di klausa rambut (mis. "wolf cut with
    // heavy eyeliner") dibuang per frasa, rambutnya dipertahankan.
    return kept.join(', ')
        .replace(/\bwith\s+(heavy\s+)?(eyeliner|mascara|blush|makeup|acne patch|septum piercing|glitter on cheeks)\b/gi, '')
        .replace(/\b(heavy eyeliner|septum piercing|acne patch on (the )?cheek|glitter on cheeks|chewing gum|bubblegum bubble)\b/gi, '')
        .replace(/\s+([.!?])/g, '$1').replace(/,\s*,+/g, ',').replace(/\s{2,}/g, ' ').trim();
};
// Ekspresi eksplisit WAJIB di semua konsep scene depan: klausa
// "Expression: ..." selalu ditempel, bukan hanya bila trait pool tidak
// menyebut kata mirip ekspresi ("cool attitude" bukan ekspresi eksplisit
// dan generator mengarang ekspresi berbeda antar scene/konsep). Bila
// trait memang mendefinisikan ekspresi kuat, klausa diturunkan darinya
// agar tidak melawan trait; selain itu varian default rotasi konsep.
export const explicitExpressionFor = (trait: string, look?: string, modelType?: string, conceptIndex: number = 0): string => {
    const t = trait.toLowerCase();
    if (/deadpan/.test(t)) return 'deadpan expression with direct gaze';
    if (/soft expression/.test(t)) return 'soft relaxed expression with gentle gaze';
    if (/tired eyes/.test(t)) return 'tired-eyes candid expression with relaxed gaze';
    if (/cool attitude|nonchalant/.test(t)) return 'cool nonchalant expression with direct gaze';
    if (/quirky smile/.test(t)) return 'quirky smile with playful gaze';
    if (/crying makeup/.test(t)) return 'soft melancholic expression with gentle gaze';
    if (/\bsmirk|bored|unimpressed/.test(t)) return 'relaxed smirk with a sideways glance at the camera';
    if (/glancing away|looking away|glancing off/.test(t)) return 'relaxed expression glancing slightly off-camera';
    if (/laugh/.test(t)) return 'candid laughing expression with relaxed gaze';
    if (/serene|calm|polished|contemplative/.test(t)) return 'calm serene expression with soft gaze';
    if (/focused|determined/.test(t)) return 'focused expression with determined gaze';
    if (/smile|smiling|grin/.test(t)) return 'candid smile with soft direct gaze';
    return defaultExpressionFor(look, modelType, conceptIndex);
};
const traitWithExpression = (look?: string, modelType?: string, side?: string, conceptIndex: number = 0): string => {
    const trait = traitForSide(look, side);
    if (!trait) return '';
    if (side === 'back') return `${trait.replace(/\.?\s*$/, '.')} Posture: relaxed shoulders, head angled naturally away from the camera, face not visible.`;
    return `${trait.replace(/\.?\s*$/, '.')} Expression: ${explicitExpressionFor(trait, look, modelType, conceptIndex)}.`;
};
export const deterministicSubject = (look?: string, modelType?: string, side?: string, conceptIndex: number = 0): string => {
    const trait = traitWithExpression(look, modelType, side, conceptIndex);
    const identity = archetypeIdentity(modelType);
    return trait
        ? `${identity} with exactly the locked traits: ${trait} Authentic skin, natural texture, real lighting, wearing the product exactly as in the reference. No extra traits, accessories or hairstyle changes beyond the lock.`
        : `${identity}, authentic skin, natural texture, real lighting, wearing the product exactly as in the reference.`;
};
export const characterLockBlock = (look?: string, modelType?: string, side?: string, conceptIndex: number = 0): string => {
    const trait = sanitizeCharacterTrait(look);
    if (!trait || isFacelessModel(modelType) || isHandsOnlyModel(modelType)) return '';
    // Ekspresi wajib eksplisit: bila trait pool tidak mendefinisikannya,
    // pakai ekspresi default archetype agar generator tidak mengarang
    // ekspresi berbeda antar scene.
    const withExpression = traitWithExpression(look, modelType, side, conceptIndex);
    // Kalimat keep hanya menyebut dimensi yang benar-benar didefinisikan
    // trait terundi — alis bukan hairstyle, dan lock tidak boleh bilang
    // "makeup unchanged" bila makeup tidak pernah disebut.
    const dims: string[] = [];
    if (hasDefinedHairstyle(withExpression)) dims.push('hairstyle');
    // Scene belakang: keep tidak menyebut brows/makeup/expression
    // (wajah tidak terlihat; menyebutnya = face rules bocor ke back).
    if (side !== 'back' && /\b(eye)?brows?\b/i.test(withExpression)) dims.push('brows');
    if (side !== 'back' && /\b(makeup|blush|lip tint|lip gloss|lip oil|lip balm|eyeliner|mascara|eyeshadow|foundation|glitter on cheeks|acne patch|kohl|lipstick)\b/i.test(withExpression)) dims.push('makeup');
    if (side !== 'back' && EXPLICIT_EXPRESSION_RE.test(withExpression)) dims.push('expression'); // scene belakang wajah tidak terlihat: keep tidak menyebut expression
    if (/\b(headphones|earphones|earbuds|glasses|sunglasses|chains|earrings|necklace|bag|watch|ring|piercing|bracelet|choker|lanyard|camera|tote|clutch|brooch|hairpin|barrette|wristband|ear cuffs)\b/i.test(withExpression)) dims.push('signature accessory');
    const keep = dims.length
        ? `Keep this exact ${dims.join(', ').replace(/, ([^,]*)$/, ' and $1')} unchanged in photo and video; do not redesign the character.`
        : 'Keep this exact character identity unchanged in photo and video; do not redesign the character.';
    return `CHARACTER LOCK (MANDATORY, SAME PERSON IN EVERY SCENE): ${withExpression} ${keep}`;
};

// PRODUCT DESIGN LOCK: desain depan/belakang dari analyze Gemini dalam
// respons yang sama (transkripsi teks garment yang terbaca), ditempel
// deterministik ke prompt final. Bila analyze kosong/generik, fallback
// generik terverifikasi: desain persis foto referensi masing-masing sisi,
// tanpa mengarang kata/artwork. Watermark/UI screenshot bukan desain.
export interface ProductDesign { front?: string; back?: string; hasBackImage?: boolean; frontConfirmedPlain?: boolean; backConfirmedPlain?: boolean;
    category?: ProductCategory; motif?: string; labelText?: string; watermarkText?: string; isScreenshot?: boolean }
// Regresi PR31: Gemini kadang mengembalikan "Plain front, no visible
// design" / back generik padahal desain berteks jelas. Wording kosong/
// generik itu BUKAN desain: diperlakukan hilang agar memicu design scan
// khusus dan validator design-text-missing, bukan ditempel ke prompt.
export const DESIGN_EMPTY_RE = /^(plain( front| back)?[, ]*(no visible design|no design|nothing)?|no visible design|no design|no back reference( supplied)?|not supplied|unknown|generic|large (white )?text( layout)? on the back|text on the (front|back))\.?$/i;
export const sanitizeDesignText = (raw: any): string => {
    const text = typeof raw === 'string' ? raw.replace(/\s+/g, ' ').trim() : '';
    if (!text || /no back reference|not supplied/i.test(text) || DESIGN_EMPTY_RE.test(text)) return '';
    const kept = text.split(/(?<=[.!?])\s+/).filter(c => !/watermark|screenshot|ketemut/i.test(c) && !DESIGN_EMPTY_RE.test(c.trim()));
    const out = kept.join(' ').trim();
    // Deskripsi generik tanpa teks terquote dan tanpa detail artwork
    // (mis. "large text on the back") juga dianggap hilang.
    if (!/['"\u2018\u2019]/.test(out) && /^(large|big|small)? ?(white|black|colored)? ?(text|typography|lettering|print|graphic)( layout)?( on the (front|back|chest))?\.?$/i.test(out)) return '';
    return out.slice(0, 400).trim().replace(/\.'(?=\s|$)/g, "'").replace(/\.+$/, '').trim();
};
// Kekayaan desain: teks terquote persis menang atas deskripsi generik.
export const designRichness = (raw: any): number => {
    const t = sanitizeDesignText(raw);
    if (!t) return 0;
    const quoted = (t.match(/'[^']{2,}'/g) || []).join('').length;
    return quoted * 3 + t.length;
};
// product_design diulang tiap konsep: ambil yang terkaya per sisi dari
// semua konsep, satu desain produk yang sama untuk semua konsep.
export const pickBestProductDesign = (concepts: any[], hasBackImage: boolean): ProductDesign => {
    const best = (field: string) => (concepts || [])
        .map(c => c?.product_design?.[field])
        .sort((a, b) => designRichness(b) - designRichness(a))[0];
    const designs = (concepts || []).map(c => c?.product_design).filter(Boolean);
    const firstText = (field: string) => designs.map(d => typeof d[field] === 'string' ? d[field].trim() : '')
        .find(t => t && !/^none$/i.test(t)) || '';
    // Label garment hanya sah bila terquote persis, cukup panjang, dan
    // konsisten lintas konsep (atau satu-satunya konsep): fragmen
    // karangan seperti 'EX' dari satu konsep tidak boleh masuk lock.
    const labelText = (() => {
        const vals = designs.map(d => typeof d.label_text === 'string' ? d.label_text.trim() : '')
            .filter(t => t && !/^none$/i.test(t));
        const norm = (t: string) => t.replace(/['"\u2018\u2019]/g, '').replace(/\.+$/, '').trim().toUpperCase();
        const counts = new Map<string, { n: number; raw: string }>();
        vals.forEach(t => { const k = norm(t); const e = counts.get(k) || { n: 0, raw: t }; e.n++; counts.set(k, e); });
        const bestLabel = [...counts.entries()].sort((a, b) => b[1].n - a[1].n)[0];
        if (!bestLabel) return '';
        const [key, { n, raw }] = bestLabel;
        if (key.length < 3 || !/['"\u2018\u2019]/.test(raw)) return '';
        if (designs.length > 1 && n < 2) return '';
        return raw.replace(/\.'(?=\s|$)/g, "'").replace(/\.+$/, '');
    })();
    const category = normalizeProductCategory(designs.map(d => d.category).find(Boolean))
        !== 'unknown' ? normalizeProductCategory(designs.map(d => d.category).find(Boolean))
        : inferCategoryFromDesign(best('front_design'), best('back_design'));
    return { front: best('front_design'), back: best('back_design'), hasBackImage, category,
        motif: firstText('motif').replace(/\.+$/, ''), labelText,
        watermarkText: firstText('watermark_text'),
        isScreenshot: designs.some(d => d.is_screenshot === true) };
};
export const designTextMissing = (design?: ProductDesign): boolean => {
    if (!design) return false;
    if (!sanitizeDesignText(design.front) && !design.frontConfirmedPlain) return true;
    if (design.hasBackImage && !sanitizeDesignText(design.back) && !design.backConfirmedPlain) return true;
    return false;
};
export const productDesignLockBlock = (design: ProductDesign | undefined, side?: string): string => {
    if (!design) return '';
    const front = sanitizeDesignText(design?.front) || 'front design exactly as in the front reference photo, same placement, size and colors';
    const back = design?.hasBackImage
        ? (sanitizeDesignText(design?.back) || 'back design exactly as in the back reference photo, same placement, size and colors')
        : 'no back reference; never show or invent a back design';
    const sideRule = side === 'back'
        ? 'THIS SCENE SHOWS THE BACK: back design fully visible, unobstructed and readable for the whole shot; front design not visible.'
        : 'THIS SCENE SHOWS THE FRONT: front design fully visible and readable; back design not visible and never invented.';
    const smallChestRule = isSmallFrontDesign(design) && side !== 'back'
        ? ' The small chest design must stay fully uncovered and readable: no scarf, headphones, strap or hand across the chest.'
        : '';
    // Daftar periksa desain: kategori, motif, label dari analyze;
    // watermark dan UI screenshot SELALU dikecualikan eksplisit di
    // setiap prompt, bukan hanya bila Gemini ingat menyebutnya.
    const checklist = [
        design.category && design.category !== 'unknown' ? `Product category: ${design.category}.` : '',
        design.motif && !/^none$/i.test(design.motif) ? `Motif/pattern: ${design.motif.replace(/\.?$/, '')}, reproduce exactly.` : '',
        design.labelText && !/^none$/i.test(design.labelText) && design.labelText.replace(/['"\u2018\u2019]/g, '').replace(/\.+$/, '').trim().length >= 3 ? `Garment label: ${design.labelText.replace(/\.'(?=\s|$)/g, "'").replace(/\.+$/, '')}, keep exactly as referenced.` : '',
    ].filter(Boolean).join(' ');
    return `PRODUCT DESIGN LOCK (MANDATORY, FROM THE REFERENCED GARMENT): ${checklist ? checklist + ' ' : ''}Front design: ${front}. Back design: ${back}. ${sideRule}${smallChestRule} Reproduce referenced artwork and lettering exactly; no extra text, no distorted lettering. Ignore any watermark, screenshot UI, phone status bar, app buttons and background text in the reference photo; never reproduce them.`;
};
// Aksesori yang menggantung di leher/dada (syal rajut oversized,
// headphone/earphone/kamera/lanyard/handuk around neck) menutup logo
// dada kecil. Bila desain depan kecil di dada, klausa aksesori itu
// disaring dari look terkunci sebelum masuk prompt/strategi; hijab/
// pashmina BUKAN syal penutup dada dan tidak disentuh.
export const CHEST_COVER_ACCESSORY_RE = /\b(knitted scarf|oversized scarf|neck scarf|scarf around (the )?neck|headphones? around (the )?neck|earphones? around (the )?neck|earbuds around (the )?neck|camera around (the )?neck|lanyard around (the )?neck|towel around (the )?neck|discman headphones)\b/i;
export const isSmallFrontDesign = (design?: ProductDesign): boolean => {
    const front = sanitizeDesignText(design?.front);
    return !!front && /\b(small|kecil)\b/i.test(front) && /\b(chest|dada)\b/i.test(front);
};
export const lookForDesign = (look?: string, design?: ProductDesign): string | undefined => {
    if (!look || !isSmallFrontDesign(design) || !CHEST_COVER_ACCESSORY_RE.test(look)) return look;
    const kept = look.split(/(?<=[.!?])\s+/).flatMap(sentence =>
        sentence.split(/,\s+/).filter(clause => clause.trim() && !CHEST_COVER_ACCESSORY_RE.test(clause)));
    return kept.join(', ').replace(/\s+([.!?])/g, '$1').replace(/,\s*,+/g, ',').trim() || look;
};
const productLineFor = (side?: string, design?: ProductDesign): string => {
    if (side === 'back') return 'Product worn naturally, back design exactly as in the back reference photo, fully visible, unobstructed and readable; no invented artwork or lettering beyond the reference';
    switch (design?.category) {
        case 'bottom': return 'Bottoms worn naturally, full leg line and hem exactly as in the reference photo, fully visible and unobstructed; no invented details beyond the reference';
        case 'skirt': return 'Skirt worn naturally, full drape, pleats and hem exactly as in the reference photo, fully visible and unobstructed; no invented details beyond the reference';
        case 'dress': return 'Dress worn naturally, full silhouette and hem exactly as in the reference photo, fully visible and unobstructed; no invented details beyond the reference';
        case 'outer': return 'Open outer worn naturally over the inner layer, drape and motif exactly as in the reference photo, fully visible and unobstructed; no invented details beyond the reference';
        case 'jacket': return 'Jacket worn naturally, front structure, pattern and fastenings exactly as in the reference photo, fully visible and unobstructed; no invented details beyond the reference';
        case 'hoodie': return 'Hoodie worn naturally, drawstring neckline and front panel exactly as in the reference photo, fully visible and unobstructed; no invented details beyond the reference';
        default: return GENERIC_PRODUCT;
    }
};

// MIRROR LOCK: saringan cermin dilonggarkan (keputusan Tzep 2026-12-29),
// jadi scene mirror/reflection wajib membawa kunci pantulan deterministik:
// satu orang saja, pantulan orang yang sama, tulisan desain terbaca
// normal kiri-ke-kanan seperti referensi (bukan terbalik cermin).
const MIRROR_SCENE_RE = /\b(mirror|reflection)\b/i;
export const mirrorLockBlock = (plan?: ScenePlan): string => {
    if (!plan || plan.side === 'back') return '';
    const text = [plan.spot, plan.photoSpot, plan.photoAction, plan.targetAction, plan.shot].join(' ');
    if (!MIRROR_SCENE_RE.test(text)) return '';
    return 'MIRROR LOCK (MANDATORY): one person only; the reflection is the same person, no second person and no duplicated face in the mirror. Garment artwork and lettering must read normally left-to-right exactly as in the reference photo, never mirror-reversed. The phone stays at chest height and must not cover the design.';
};

// Validator koherensi prompt final vs ScenePlan (sumber tunggal).
export const validateCoherence = (imagePrompt: string, videoPrompt: string, plan?: ScenePlan, locationDesc?: string, characterLook?: string, design?: ProductDesign, modelType?: string, conceptIndex: number = 0, chaosLevel: number = 3): string[] => {
    if (!plan) return [];
    const errs: string[] = [...validateScenePlans([plan], locationDesc, characterLook, { category: design?.category || plan.category, chaosLevel })];
    const photoCore = imagePrompt.replace(/must NOT already perform it:[^.]*\./i, '');
    if (!imagePrompt.includes(plan.photoSpot)) errs.push('photo-spot-missing');
    if (!imagePrompt.includes(plan.photoLighting)) errs.push('photo-lighting-mismatch');
    if (photoCore.includes(plan.spot) && plan.spot !== plan.photoSpot) errs.push('photo-video-spot-contradiction');
    if (photoCore.toLowerCase().includes(plan.beats[0].action.toLowerCase())) errs.push('photo-beat1-verbatim');
    if (photoCore.toLowerCase().includes(plan.targetAction.toLowerCase())) errs.push('photo-target-leak');
    if (INVENTED_FEATURE_RE.test(stripConditionalHood(stripNegativeSections(photoCore)))) errs.push('photo-invented-feature');
    if (INVENTED_FEATURE_RE.test(stripConditionalHood(stripNegativeSections(videoPrompt)))) errs.push('video-invented-feature');
    // Ciri khas terkunci wajib hadir verbatim di kedua prompt final.
    const trait = traitForSide(characterLook, plan.side);
    if (trait) {
        if (!imagePrompt.includes('CHARACTER LOCK') || !imagePrompt.includes(trait)) errs.push('trait-missing-photo');
        if (!videoPrompt.includes('CHARACTER LOCK') || !videoPrompt.includes(trait)) errs.push('trait-missing-video');
        // Lock tidak boleh membawa pose/outfit konflik, dan tidak boleh
        // menyebut makeup bila trait tidak mendefinisikannya.
        const lockLine = (imagePrompt.match(/CHARACTER LOCK[^\n]*/) || [''])[0];
        if (/\b(sitting|seated|standing|walking|leaning|lying|perched)\b/i.test(lockLine)) errs.push('character-lock-pose-contradiction');
        if (/\b(oversized tee|tee energy|oversized shirt|oversized graphic streetwear)\b/i.test(lockLine)) errs.push('character-lock-outfit-contradiction');
        if (/\bmakeup\b/i.test(lockLine) && !/\b(makeup|blush|lip tint|lip gloss|lip oil|lip balm|eyeliner|mascara|brows|eyeshadow|foundation|glitter on cheeks|acne patch)\b/i.test(trait)) errs.push('character-lock-undefined-makeup');
        if (!hasDefinedHairstyle(lockLine)) errs.push('character-lock-hairstyle-undefined');
        if (plan.side !== 'back' && !EXPLICIT_EXPRESSION_RE.test(lockLine)) errs.push('character-lock-expression-missing');
        if (plan.side !== 'back' && !/\bExpression:/.test(lockLine)) errs.push('character-lock-expression-not-explicit');
        if (plan.side === 'back' && (/SKIN\/FACE RULES|sharp eyes/i.test(imagePrompt) || /no face morphing/i.test(videoPrompt))) errs.push('back-face-rules');
        if (plan.side === 'back' && /\b(expression|makeup|brows)\b/i.test(lockLine.split('Keep this exact')[1] || '')) errs.push('back-keep-face-dims');
        if (isSmallFrontDesign(design) && CHEST_COVER_ACCESSORY_RE.test(lockLine)) errs.push('chest-cover-accessory');
        if (plan.side === 'back' && /direct gaze|smile|smirk|deadpan/i.test(lockLine)) errs.push('back-expression-gaze');
        if (plan.side === 'back' && BACK_FACE_TRAIT_RE.test(lockLine.split('Keep this exact')[0].replace(/face not visible/gi, ''))) errs.push('back-lock-face-trait');
        // Klausa Expression tidak boleh melawan trait terkunci konsep
        // (deadpan/bored/crying/tired/glancing-away + smile/grin/direct
        // gaze = dua ekspresi bertabrakan dalam satu lock).
        const exprClause = (lockLine.match(/Expression: ([^.]*)/) || [])[1] || '';
        if (plan.side !== 'back' && /\b(deadpan|bored|nonchalant|crying makeup|tired eyes|glancing away|looking away)\b/i.test(trait)
            && /\b(candid smile|cheerful grin|friendly candid smile)\b/i.test(exprClause)) errs.push('trait-expression-contradiction');
        if (plan.side === 'back' && /\bexpression\b/i.test(lockLine.split('Keep this exact')[1] || '')) errs.push('back-keep-expression');
        if (plan.side === 'back' && /\b(glanc\w*|look\w*|peek\w*)[^.\n]*\bover (one|the) shoulder\b/i.test(stripNegativeSections(imagePrompt + '\n' + videoPrompt))) errs.push('back-glance-over-shoulder');
        if (/\bhairstyle\b/i.test(lockLine) && !hasDefinedHairstyle(lockLine)) errs.push('character-lock-keep-hairstyle-undefined');
        if (/\bbrows\b/i.test(lockLine.split('Keep this exact')[1] || '') && !/\b(eye)?brows?\b/i.test(lockLine.split('Keep this exact')[0])) errs.push('character-lock-keep-brows-undefined');
    }
    // Desain depan-belakang: lock wajib hadir bila ada foto belakang,
    // sisi scene wajib konsisten dengan perspective/design lock.
    if (design?.hasBackImage || sanitizeDesignText(design?.front)) {
        if (!imagePrompt.includes('PRODUCT DESIGN LOCK') || !videoPrompt.includes('PRODUCT DESIGN LOCK')) errs.push('design-lock-missing');
        // Teks desain persis wajib hadir; plain/generik = hilang.
        if (designTextMissing(design)) errs.push('design-text-missing');
        if (/plain front, no visible design|no visible design/i.test(imagePrompt + videoPrompt)) errs.push('design-text-missing');
        for (const sideText of [sanitizeDesignText(design?.front), sanitizeDesignText(design?.back)]) {
            for (const q of sideText.match(/'[^']{2,}'/g) || []) {
                if (!imagePrompt.includes(q) || !videoPrompt.includes(q)) errs.push('design-text-missing');
            }
        }
    }
    if (design?.hasBackImage) {
        if (plan.side === 'back' && !/BACK|REAR/.test(videoPrompt)) errs.push('back-perspective-missing');
        // Turn-reveal dimatikan (keputusan Tzep, risiko morph putaran):
        // wording putaran 180 positif di prompt final = error. Baris
        // larangan di perspective lock/negative tidak dihitung.
        const turnCore = (imagePrompt + '\n' + videoPrompt)
            .replace(/no (uncontrolled )?(180|360)[^.;\n]*/gi, '')
            .replace(/never rotate 180[^.;\n]*/gi, '')
            .replace(/no turns?\b[^.;\n]*/gi, '');
        if (/180[- ]degree turn|turn[- ]reveal|turns? (her|his|their|the) back to/i.test(turnCore)) errs.push('turn-reveal-forbidden');
        if (plan.shot.toLowerCase().startsWith('detail close shot') && !/design artwork and lettering in sharp focus/i.test(videoPrompt)) errs.push('detail-not-design');
    }
    if (isFacelessModel(modelType) && /\b(nodding|grinning|glancing|glances|winking)\b/i.test(stripNegativeSections(imagePrompt + '\n' + videoPrompt))) errs.push('faceless-face-action-final');
    if (['bottom', 'skirt', 'dress'].includes(design?.category || plan.category) && /chest[- ]level/i.test(imagePrompt + videoPrompt)) errs.push('bottom-chest-camera-final');
    if (/\.\./.test(imagePrompt + videoPrompt)) errs.push('double-period-final');
    // Helmet hanya area jalan/transit/pasar (bukan minimarket/indoor).
    if (/helmet/i.test(stripNegativeSections(imagePrompt + videoPrompt)) && !['street', 'transit', 'market', 'parking', 'workshop'].includes(plan.area)) errs.push('helmet-area');
    if (/\bbacks? into (the )?frame\b|\benters? backwards\b|\bback[- ]first\b/i.test(imagePrompt + videoPrompt)) errs.push('perspective-risk-back-entry');
    if (!spotContextOk(plan.spot, plan.area, locationDesc) || !spotContextOk(plan.photoSpot, plan.area, locationDesc)) errs.push('spot-context');
    const camSection = videoPrompt.split('CAMERA MOTION & FRAMING:')[1]?.split('VISUAL TEXTURE')[0] || '';
    for (const b of plan.beats) if (!camSection.includes(b.camera)) errs.push('camera-motion-contradicts-beats');
    if (new Set(plan.beats.map(b => cameraBase(b.camera))).size !== plan.beats.length) errs.push('camera-repeat');
    if (/\bfreeze\b/i.test(videoPrompt.replace(/no freeze[^.;]*/gi, ''))) errs.push('closing-freeze');
    // Flicker positif melawan negative "no flicker" + lighting konsisten.
    const flickerCore = (imagePrompt + '\n' + videoPrompt).replace(/no flicker/gi, '');
    if (/flicker/i.test(flickerCore)) errs.push('flicker-contradiction');
    // Fluorescent hanya indoor berfluorescent, bukan outdoor.
    if (/fluorescent/i.test(videoPrompt) && !artifactOkForArea('fluorescent', plan.area)) errs.push('fluorescent-outdoor');
    // Seated/perched hanya di spot foto/video yang bisa diduduki
    // (stair landing bukan tempat duduk).
    if (/seated or perched|\bseated\b|\bperched\b/i.test(photoCore) && !seatSpotOk(plan.photoSpot)) errs.push('seated-spot-mismatch');
    if (/seated or perched|\bseated\b|\bperched\b/i.test(videoPrompt) && !seatSpotOk(plan.spot)) errs.push('seated-video-spot-mismatch');
    // Kontinuitas per scene di prompt final: lock hadir, spot foto =
    // spot video, beat tidak memindahkan lokasi / menambah elemen/prop,
    // kamera tidak mengungkap lokasi baru.
    if (plan.spot !== plan.photoSpot) errs.push('continuity-photo-video-spot');
    if (!videoPrompt.includes('CONTINUITY LOCK') || !videoPrompt.includes(plan.spot)) errs.push('continuity-lock-missing');
    if (!imagePrompt.includes('same spot')) errs.push('continuity-photo-spot-missing');
    if (mirrorLockBlock(plan) && (!imagePrompt.includes('MIRROR LOCK') || !videoPrompt.includes('MIRROR LOCK'))) errs.push('mirror-lock-missing');
    if (plan.side === 'back' && /\b(mirror|reflection)\b/i.test(plan.spot + ' ' + plan.photoSpot)) errs.push('mirror-spot-back');
    const beatSection = videoPrompt.split('BEAT 1')[1]?.split('Chain:')[0] || '';
    if (CONTINUITY_RELOCATE_RE.test(beatSection)) errs.push('continuity-relocate-final');
    if (CONTINUITY_NEW_ELEMENT_RE.test(stripNegativeSections(videoPrompt))) errs.push('continuity-new-element-final');
    if (CONTINUITY_NEW_PROP_RE.test(beatSection)) errs.push('continuity-new-prop-final');
    if (CONTINUITY_CAMERA_RE.test(beatSection)) errs.push('continuity-camera-relocate-final');
    if (plan.prop !== NO_ADDED_PROP) errs.push('continuity-prop-added');
    // Beat 2 kelanjutan gerakan yang sama, bukan aksi garment terpisah.
    if (!/continuing the same/i.test(plan.beats[1]?.action || '')) errs.push('beat2-not-continuation');
    if (BEAT2_GARMENT_ACTION_RE.test(plan.beats[1]?.action || '')) errs.push('beat2-garment-action');
    // Kategori produk di prompt final: residu template kategori lain,
    // watermark/screenshot selalu dikecualikan, ekspresi kolom wajib,
    // detail-close ke detail produk kategori itu.
    const category = design?.category || plan.category || 'unknown';
    const promptCore = stripNegativeSections(photoCore + '\n' + videoPrompt);
    if (!categoryTextOk(promptCore, category, chaosLevel)) errs.push('category-residue-final');
    if (!/ignore any watermark, screenshot ui/i.test(imagePrompt) || !/ignore any watermark, screenshot ui/i.test(videoPrompt)) errs.push('watermark-screenshot-exclude-missing');
    if (design && (!imagePrompt.includes('PRODUCT DESIGN LOCK') || !videoPrompt.includes('PRODUCT DESIGN LOCK'))) errs.push('design-lock-missing');
    if (plan.shot.toLowerCase().startsWith('detail close shot') && plan.side !== 'back' &&
        !/detail|texture|motif|hem|pleat|clasp|drawstring|pattern|artwork|lettering|seam|waistband|fringe|border/i.test(plan.beats[2]?.action || '')) errs.push('detail-not-product');
    // Subject identitas archetype + trait lock konsisten foto/video.
    if (characterLook && modelType && !isFacelessModel(modelType) && !isHandsOnlyModel(modelType)) {
        const expected = deterministicSubject(characterLook, modelType, plan?.side, conceptIndex);
        if (!imagePrompt.includes(expected)) errs.push('subject-identity-photo');
        if (!videoPrompt.includes(expected)) errs.push('subject-identity-video');
        if (!imagePrompt.includes(archetypeIdentity(modelType))) errs.push('subject-archetype-missing');
    }
    return [...new Set(errs)];
};

const assembleImagePrompt = (logic: any, fallbackDesc?: string, isFaceless: boolean = false, plan?: ScenePlan, characterLook?: string, modelType?: string, design?: ProductDesign, conceptIndex: number = 0): string => {
    const l = logic || {};
    // Dengan ScenePlan: Action/Lighting/Angle deterministik dari spot FOTO
    // tetangga (sumber tunggal), bukan teks Gemini yang bisa menyebut spot
    // video / aksi tujuan / fitur produk karangan.
    const subjectRaw = scrubInventedProductFeatures(l.subject_desc, 'Authentic candid subject wearing the product exactly as in the reference');
    const subject = isFaceless
        ? `Neck-down ${design?.category && design.category !== 'unknown' ? design.category : 'garment'} framing, head and face completely outside the frame, product drape and fabric texture in focus, wearing the product exactly as in the reference`
        : (!isHandsOnlyModel(modelType) && (characterLook || modelType))
        ? deterministicSubject(characterLook, modelType, plan?.side, conceptIndex)
        : plan ? subjectRaw.split(plan.spot).join(plan.photoSpot) : subjectRaw;
    const action = plan ? plan.photoAction : scrubInventedProductFeatures(sanitizeActionText(l.action_pose), 'Natural relaxed pose, product fully visible');
    const product = productLineFor(plan?.side, design);
    const designLock = productDesignLockBlock(design, plan?.side);
    const lighting = plan ? plan.photoLighting : scrubInventedProductFeatures(l.lighting_atmosphere, 'Natural ambient lighting, product clearly readable');
    const angle = plan ? `${plan.shot}, at ${plan.photoSpot}` : scrubInventedProductFeatures(l.camera_angle, 'Eye-level handheld snapshot');
    const planBlock = plan ? `\nSCENE PLAN (PHOTO COMPANION): spot (same spot as the video, fixed for the whole scene): ${plan.spot}; shot: ${plan.shot}; composition: ${plan.composition}; action: ${plan.photoAction}. Product always clearly visible and unobstructed. Only accessories already visible in this photo may appear in the video; no added prop. This photo is the starting pose at the same spot, moments BEFORE the video target action, and must NOT already perform it: ${plan.targetAction}.` : '';
    if (isFaceless) {
        return `${HYPER_REALISM_BASE_FACELESS}${designLock ? '\n' + designLock : ''}${mirrorLockBlock(plan) ? '\n' + mirrorLockBlock(plan) : ''}
Subject: ${sanitizeFacelessText(subject, 'Neck-down torso wearing the product, garment drape and fabric texture in focus')}
Action: ${sanitizeFacelessText(action, 'Natural relaxed torso pose, hands resting naturally')}
Product: ${product}
Lighting: ${sanitizeFacelessText(lighting, 'Natural ambient lighting')}
Angle: ${sanitizeFacelessText(angle, 'Waist-level neck-down handheld snapshot, frame starts below the neck, product and hem visible')}${planBlock}
${FACELESS_LOCK}
${FACELESS_NEGATIVE}`.trim();
    }
    const charLock = characterLockBlock(characterLook, modelType, plan?.side, conceptIndex);
    return `${plan?.side === 'back' ? HYPER_REALISM_BASE_BACK : HYPER_REALISM_BASE}
${designLock ? designLock + '\n' : ''}${mirrorLockBlock(plan) ? mirrorLockBlock(plan) + '\n' : ''}${charLock ? charLock + '\n' : ''}Subject: ${subject}
Action: ${action}
Product: ${product}
Lighting: ${lighting}
Angle: ${angle}${planBlock}`.trim();
};

export const assembleVideoPrompt = (logic: any, videoArtifacts: string, isCinematic: boolean, fallbackDesc?: string, activeReference?: string, isFaceless: boolean = false, plan?: ScenePlan, characterLook?: string, modelType?: string, design?: ProductDesign, conceptIndex: number = 0): string => {
    // Artefak difilter per area spot: fluorescent outdoor / flicker yang
    // melawan "no flicker" diganti artefak aman deterministik.
    videoArtifacts = sanitizeVideoArtifact(videoArtifacts, plan?.area);
    const l = logic || {};
    const subject = isFaceless
        ? `Neck-down ${design?.category && design.category !== 'unknown' ? design.category : 'garment'} framing, head and face completely outside the frame, product drape and fabric texture in focus, wearing the product exactly as in the reference`
        : (!isHandsOnlyModel(modelType) && (characterLook || modelType))
        ? deterministicSubject(characterLook, modelType, plan?.side, conceptIndex)
        : scrubInventedProductFeatures(l.subject_desc || fallbackDesc, 'Authentic candid subject wearing the product exactly as in the reference');
    const movement = plan
        ? `Follow the 4 beats exactly in order as stages of one movement continued in place at the same spot; target action only in beat 4 (${plan.targetAction}); motion continues through the final frame without stopping before the closing beat ends`
        : isFaceless
        ? sanitizeFacelessText(sanitizeActionText(l.subject_movement), 'Natural torso movement and subtle garment fabric sway, neck-down framing held')
        : scrubInventedProductFeatures(sanitizeActionText(l.subject_movement), 'Natural walking cadence and subtle garment fabric sway');
    const product = productLineFor(plan?.side, design);
    const designLock = productDesignLockBlock(design, plan?.side);
    const scene = plan ? `${plan.videoLighting}; spot: ${plan.spot} (same spot and background as the companion photo, fixed for the whole scene)`
        : isFaceless
        ? sanitizeFacelessText(l.scene_atmosphere, 'Natural ambient lighting')
        : scrubInventedProductFeatures(l.scene_atmosphere, 'Natural ambient lighting');
    const camera = plan
        ? plan.beats.map((b, i) => `Beat ${i + 1}: ${b.camera}`).join('; ')
        : isFaceless
        ? sanitizeFacelessText(l.camera_motion, 'Smooth waist-level neck-down handheld glide, frame starts below the neck, product and hem visible')
        : scrubInventedProductFeatures(l.camera_motion, 'Smooth eye-level handheld glide pacing alongside subject');
    const sideForRules = plan?.side || (activeReference === 'back' ? 'back' : 'front');
    const rawRules = isFaceless
        ? sanitizeFacelessText(l.engine_safety_rules, 'strict neck-down framing lock, stable lighting across frames')
        : (l.engine_safety_rules || 'strict single-perspective lock, stable lighting across frames');
    // Tail safety rules tidak boleh melawan perspective lock scene:
    // scene belakang tidak mewarisi larangan blanket no-180-turns dari
    // Gemini (ia memang mulai membelakangi kamera), tapi tetap tanpa
    // putaran; scene depan mempertahankan larangan berbalik.
    const rules = sideForRules === 'back'
        ? rawRules.replace(/[^.;]*\bno (180|360)[^.;]*/gi, '').replace(/\s{2,}/g, ' ').replace(/^[,; ]+/, '') +
          ' Rear perspective held for the whole shot, back design readable, no turns.'
        : rawRules;
    const side = plan?.side || (activeReference === 'back' ? 'back' : 'front');
    const ref = isFaceless
        ? (side === 'back' ? 'NECK-DOWN REAR TORSO PERSPECTIVE ONLY, BACK DESIGN READABLE'
          : 'NECK-DOWN FRONT / THREE-QUARTER TORSO PERSPECTIVE ONLY')
        : (side === 'back' ? 'BACK / REAR PERSPECTIVE ONLY, BACK DESIGN READABLE'
          : 'FRONTAL / THREE-QUARTER PERSPECTIVE ONLY');

    const beatBlock = plan ? `DURATION: 10 seconds, one continuous shot, no cuts, 4 beats.
CONTINUITY LOCK: same model, outfit, product, lighting, spot and background as the companion photo (spot: ${plan.spot}). The subject is already at this spot in the first frame and stays at this same spot for the whole shot. The 4 beats are stages of one movement continued in place. Only accessories already visible in the companion photo may appear; nothing and nobody new appears in frame. The photo shows the starting pose moments BEFORE the target action; this video continues that same movement into it, do not start already performing it.
${plan.beats.map((b, i) => `BEAT ${i + 1} (${b.time} ${b.role}): ${b.action}. Camera: ${b.camera}. Product: ${b.product}.`).join('\n')}
Chain: ${plan.chain}. Prop: ${plan.prop}. Fabric: ${plan.fabric}.
` : '';
    const charLock = characterLockBlock(characterLook, modelType, plan?.side, conceptIndex);
    return `${HYPER_REALISM_VIDEO_BASE}

${designLock ? designLock + '\n\n' : ''}${mirrorLockBlock(plan) ? mirrorLockBlock(plan) + '\n\n' : ''}${charLock ? charLock + '\n\n' : ''}${beatBlock}SUBJECT:
${subject}

ACTION & KINETIC DYNAMICS:
${movement}

PRODUCT & FABRIC PHYSICS:
${product}

LIGHTING & SCENE ATMOSPHERE:
${scene}

CAMERA MOTION & FRAMING:
${camera}

VISUAL TEXTURE & CAMERA ARTIFACTS:
- Artifacts: ${videoArtifacts}
- Camera Dynamics: ${isCinematic ? "Smooth cinematic stabilization and subtle glide" : "Natural handheld micro-shake with authentic amateur POV feel"}

PERSPECTIVE LOCK & ENGINE SAFETY RULES:
- Active Angle: ${ref}
- Strict single-perspective consistency with initial frame for the whole shot; the model never turns around.
- NO 180-degree or 360-degree body turns in any scene; never expose a garment side that has no reference photo. Referenced back design is allowed and required in back scenes only, which start and stay rear-facing.
- Pacing: 10 seconds, 4 beats as above; one movement continued through all beats at the same spot, product visible in every beat.
- Keep lighting and color grading strictly consistent across all frames; no flicker.
- ${rules}

${isFaceless ? FACELESS_LOCK + '\n' : ''}NEGATIVE PROMPT:
${side === 'back' && !isFaceless ? VIDEO_NEGATIVE_PROMPT.replace('no face morphing\n', '') : VIDEO_NEGATIVE_PROMPT}${isFaceless ? '\n' + FACELESS_NEGATIVE : ''}`.trim();
};

// P0: hashtag guard per archetype. Hashtag hijab hanya untuk archetype hijab,
// ejaan marketplace dinormalisasi, duplikat dibuang.
const HASHTAG_SPELLING_FIXES: Record<string, string> = {
    shoppeehaul: 'shopeehaul', shoppehaul: 'shopeehaul', shopehaul: 'shopeehaul',
    tiktokshophaul: 'tiktokshop', racunshopeehaul: 'racunshopee',
};
export const sanitizeHashtags = (raw: any, modelType?: string): string[] => {
    if (!raw) return [];
    let tags: string[] = [];
    if (Array.isArray(raw)) {
        tags = raw.flatMap(t => typeof t === 'string' ? t.split(/[\s,]+/) : []);
    } else if (typeof raw === 'string') {
        tags = raw.split(/[\s,]+/);
    }
    const styleKey = modelType ? mapModelToStyleKey(modelType) : '';
    const isHijab = styleKey.startsWith('HIJAB');
    const seen = new Set<string>();
    return tags
        .map(t => String(t).trim().replace(/^#+/, '').replace(/[^a-zA-Z0-9_]/g, ''))
        .map(t => HASHTAG_SPELLING_FIXES[t.toLowerCase()] || t)
        .filter(t => {
            if (t.length === 0) return false;
            if (!isHijab && /hijab/i.test(t)) return false;
            const key = t.toLowerCase();
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
        });
};

// Caption Gemini sering sudah berisi hashtag, lalu daftar hashtags ditambah
// client di belakangnya sehingga muncul duplikat beda kapitalisasi
// (#BlokM ... #blokm). Dedupe case-insensitive lintas keduanya di server:
// kemunculan pertama (di caption) dipertahankan, duplikat di caption dan
// di daftar hashtags dibuang.
export const dedupeCaptionHashtags = (caption: any, hashtags: string[]): { viralCaption: string; hashtags: string[] } => {
    const seen = new Set<string>();
    let text = typeof caption === 'string' ? caption : '';
    text = text.replace(/#([A-Za-z0-9_]+)/g, (whole, tag: string) => {
        const key = tag.toLowerCase();
        if (seen.has(key)) return '';
        seen.add(key);
        return whole;
    });
    text = text.replace(/[ \t]{2,}/g, ' ').replace(/[ \t]+([.!?…])/g, '$1').trim();
    return { viralCaption: text, hashtags: hashtags.filter(t => !seen.has(t.toLowerCase())) };
};

export const processConcept = (concept: any, options: GenerationOptions, videoArtifacts?: string, locationDesc?: string, chaosLevel: number = 3, modelType?: string, lock?: ConceptLockLabel, scenePlans?: ScenePlan[], designOverride?: ProductDesign, conceptIndex: number = 0): UGCConcept => {
  if (!concept || !Array.isArray(concept.scenes)) {
      if (!concept) return { title: "", strategy: "", viralCaption: "", hashtags: [], scenes: [] };
      const area0 = locationDesc ? areaKeyFor(locationDesc) : undefined;
      const cleaned = dedupeCaptionHashtags(scrubForeignLocationText(concept.viralCaption || '', area0) || concept.viralCaption, sanitizeHashtags(concept.hashtags, modelType));
      return { ...concept, strategy: deriveStrategyLabel(lock, concept.strategy, area0), viralCaption: cleaned.viralCaption, hashtags: cleaned.hashtags };
  }

  const isFaceless = isFacelessModel(modelType);
  // Spot-area wajib mengikuti lokasi konsep terundi: bila plan lama/beda area
  // (mis. lokasi laundromat tapi spot street), sample ulang matriksnya.
  if (scenePlans?.length && locationDesc && scenePlans[0].area !== areaKeyFor(locationDesc)) {
      scenePlans = sampleSceneMatrix({
          sceneCount: concept.scenes.length, chaosLevel, locationDesc,
          isFaceless, isHijab: /hijab/i.test(modelType || ''), lookDesc: lock?.look,
          hasBackImage: !!lock?.hasBackImage,
          category: designOverride?.category || inferCategoryFromDesign(concept.product_design?.front_design, concept.product_design?.back_design),
      });
  }
  const design: ProductDesign = designOverride || pickBestProductDesign([concept], !!lock?.hasBackImage);
  if (!design.category || design.category === 'unknown') design.category = inferCategoryFromDesign(design.front, design.back);
  // Look efektif: syal/headphone penutup dada disaring bila desain
  // depan kecil, trait tidak praktis kategori/karakter disaring;
  // dipakai konsisten prompt, strategi, dan caption.
  if (lock?.look) lock = { ...lock, look: scrubLookForCategory(lookForDesign(lock.look, design), design.category, /hijab/i.test(modelType || '')) };
  // Judul tema konsep wajib selaras lokasi/spot plan: judul berlokasi
  // asing diganti, judul tanpa penanda area diberi penanda area spot.
  if (scenePlans?.length) {
      const areaLabel = AREA_LABEL_ID[scenePlans[0].area] || scenePlans[0].area;
      const rawTitle = typeof concept.title === 'string' ? concept.title.trim() : '';
      const titleArea = rawTitle ? locationAreaExplicit(rawTitle) : undefined;
      // Judul sub-lokasi spesifik (fitting room, matcha bar, photobox,
      // arcade, karaoke, bowling) hanya sah bila spot plan benar-benar
      // memuatnya di >=2 scene; selain itu judul generik area saja,
      // jangan menjanjikan tempat yang tidak tampil di scene mana pun.
      const SPECIFIC_TITLE_TERMS: [RegExp, RegExp][] = [
          [/fitting room/i, /fitting/i], [/matcha bar/i, /matcha/i],
          [/photobox|photobooth/i, /photobox|photobooth/i], [/\barcade\b/i, /arcade/i],
          [/karaoke/i, /karaoke/i], [/bowling/i, /bowling/i],
          [/rooftop bar/i, /rooftop|terrace bar/i], [/coffee bar/i, /coffee|counter/i],
          [/padel/i, /padel/i], [/warteg/i, /warteg/i], [/angkringan/i, /angkringan/i],
          [/skatepark/i, /skatepark/i], [/wisuda|graduation|toga/i, /campus|library|lecture/i],
          [/night run|lari malam/i, /running track|gym/i], [/muddy|festival lumpur/i, /festival|field/i],
          [/pecel lele/i, /pecel|stall|market/i], [/basketball|basket/i, /gym|court/i],
          [/\b(drive|driving|road trip|nyetir)\b/i, /drive|driving|road/i],
          [/\b(ojol|ojek online)\b/i, /ojol|motorbike parking/i],
          [/\bfestival\b/i, /festival/i],
          [/\bbench\b/i, /bench/i],
          [/\b(travel|traveling|travelling|liburan)\b/i, /travel|airport|terminal|station/i],
          [/\b(airplane|pesawat|flight)\b/i, /airplane|flight|boarding|departure/i],
          [/\b(elevator|lift)\b/i, /elevator/i],
          [/\b(mirror|cermin|glass window|jendela kaca)\b/i, /mirror|glass|window/i],
      ];
      const specificTitleMismatch = SPECIFIC_TITLE_TERMS.some(([term, spotRe]) =>
          term.test(rawTitle) && scenePlans.filter(pl => spotRe.test(pl.spot)).length < 2);
      if (!rawTitle || specificTitleMismatch || (titleArea && titleArea !== scenePlans[0].area) || scrubForeignLocationText(rawTitle, scenePlans[0].area) !== rawTitle) {
          concept.title = `Candid di ${areaLabel}`;
      } else if (!rawTitle.toLowerCase().includes(areaLabel.split('/')[0].toLowerCase())) {
          // Judul wajib menyebut area spot yang benar-benar dipakai plan,
          // bukan lokasi bebas Gemini yang tidak ada di scene mana pun.
          concept.title = `${rawTitle.replace(/\s+di\s+\S+$/i, '')} di ${areaLabel}`;
      }
  }
  const processedScenes = concept.scenes.map((scene: any, sceneIdx: number) => {
    const plan = scenePlans?.[sceneIdx];
    // Sisi scene ditentukan matriks sistem, bukan pilihan bebas Gemini:
    // tanpa foto belakang selalu front; dengan foto belakang kuota
    // front/back terpisah dari ScenePlan (tanpa turn-reveal).
    if (plan) scene.active_reference = plan.side;
    else if (!lock?.hasBackImage) scene.active_reference = 'front';
    const visualLogic = scene.visual_logic || null;
    const videoLogic = scene.video_logic || null;
    const activeRefEarly = scene.active_reference || 'front';
    // Guard angle: teks Gemini tidak boleh melawan frontal lock.
    if (visualLogic) {
        for (const field of ['subject_desc', 'action_pose', 'camera_angle']) {
            if (visualLogic[field]) visualLogic[field] = sanitizeFrontalAngleText(visualLogic[field], activeRefEarly, isFaceless);
        }
    }
    if (videoLogic) {
        for (const field of ['subject_desc', 'subject_movement', 'camera_motion', 'product_placement']) {
            if (videoLogic[field]) videoLogic[field] = sanitizeFrontalAngleText(videoLogic[field], activeRefEarly, isFaceless);
        }
    }
    if (scene.description) scene.description = sanitizeFrontalAngleText(scene.description, activeRefEarly, isFaceless);
    // Aksesori karangan Gemini (cap/sunglasses/helmet) tanpa look terkunci dibuang.
    for (const logic of [visualLogic, videoLogic]) {
        if (logic?.subject_desc) logic.subject_desc = scrubAccessoryText(logic.subject_desc, lock?.look) || 'Authentic candid subject wearing the product exactly as in the reference';
    }

    if (visualLogic && videoLogic && !videoLogic.subject_desc) {
        // Fallback to visual_logic if video_logic doesn't have a specific subject description
        videoLogic.subject_desc = visualLogic.subject_desc;
    }

    if (plan) {
        // Narasi/deskripsi/label satu sumber: spot foto scene ini.
        for (const f of ['description', 'narration', 'title']) {
            if (typeof scene[f] === 'string') scene[f] = scrubStrategyContradictions(scrubForeignLocationText(scrubInventedProductFeatures(scene[f].split(plan.spot).join(plan.photoSpot), f === 'narration' ? `Produknya jelas terlihat di ${plan.photoSpot}, candid dan stylish.` : f === 'description' ? `Momen candid di ${plan.photoSpot}, produk terlihat jelas sebelum aksi tujuan video.` : scene[f]), plan.area)) || (f === 'narration' ? `Produknya jelas terlihat di ${plan.photoSpot}, candid dan stylish.` : f === 'description' ? `Momen candid di ${plan.photoSpot}, produk terlihat jelas sebelum aksi tujuan video.` : scene[f]);
        }
    }
    const characterLook = (!isFaceless && !isHandsOnlyModel(modelType)) ? lock?.look : undefined;
    let compiledImagePrompt = assembleImagePrompt(visualLogic, scene.description || scene.title, isFaceless, plan, characterLook, modelType, design, conceptIndex);

    // Dynamically resolve camera motion per scene if not provided by Gemini, or use Gemini's if valid
    let sceneCamera = videoLogic?.camera_motion;
    let isCinematic = false;

    if (!sceneCamera || sceneCamera.trim() === "") {
        const resolved = resolveCameraMotion(locationDesc || videoLogic?.scene_atmosphere || scene.description || "", chaosLevel);
        sceneCamera = resolved.label;
        isCinematic = resolved.isCinematic;
    } else {
        isCinematic = sceneCamera.toLowerCase().includes('cinematic') || sceneCamera.toLowerCase().includes('smooth') || sceneCamera.toLowerCase().includes('tracking');
    }

    if (isFaceless && videoLogic) {
        videoLogic.camera_motion = sanitizeFacelessText(sceneCamera, 'Smooth waist-level neck-down handheld glide, frame starts below the neck, product and hem visible');
    }
    const artifacts = videoArtifacts || "Slight motion blur";
    const activeRef = scene.active_reference || 'front';
    let compiledVideoPrompt = assembleVideoPrompt(videoLogic, artifacts, isCinematic, scene.description || scene.title, activeRef, isFaceless, plan, characterLook, modelType, design, conceptIndex);
    // Validator koherensi + resample deterministik: bila teks Gemini masih
    // bocor, rakit ulang tanpa logic Gemini (plan saja) sampai bersih.
    if (plan && validateCoherence(compiledImagePrompt, compiledVideoPrompt, plan, locationDesc, characterLook, design, modelType, conceptIndex, chaosLevel).length > 0) {
        // Rakit ulang dari plan saja, TAPI subject_desc Gemini yang sudah
        // ter-scrub dipertahankan — ciri khas karakter tidak boleh hilang
        // hanya karena teks scene lain bocor.
        const keptSubject = scrubAccessoryText(
            scrubInventedProductFeatures(visualLogic?.subject_desc || videoLogic?.subject_desc, ''),
            lock?.look) || undefined;
        const keptLogic = keptSubject ? { subject_desc: keptSubject } : null;
        compiledImagePrompt = assembleImagePrompt(keptLogic, undefined, isFaceless, plan, characterLook, modelType, design, conceptIndex);
        compiledVideoPrompt = assembleVideoPrompt(keptLogic, artifacts, false, undefined, activeRef, isFaceless, plan, characterLook, modelType, design, conceptIndex);
    }

    const newScene = {
        ...scene,
        imageEditPrompt: compiledImagePrompt,
        videoGenPrompt: compiledVideoPrompt,
        sceneLabel: plan?.label
    };
    delete newScene.visual_logic;
    delete newScene.video_logic;
    return newScene;
  });
  const conceptArea = scenePlans?.[0]?.area || (locationDesc ? areaKeyFor(locationDesc) : undefined);
  const cleanedCaption = scrubAccessoryText(scrubForeignLocationText(concept.viralCaption || '', conceptArea), lock?.look);
  const cleaned = dedupeCaptionHashtags(cleanedCaption || 'Candid stylish, produk terlihat jelas.', sanitizeHashtags(concept.hashtags, modelType));
  return {
      ...concept,
      strategy: deriveStrategyLabel(lock, concept.strategy, conceptArea, scenePlans),
      viralCaption: cleaned.viralCaption,
      hashtags: cleaned.hashtags,
      scenes: processedScenes
  };
};


// Client-supplied baseUrl is untrusted: only the official Google AI endpoint
// is honored. Anything else is ignored so a request can never redirect the
// server (and the API key it carries) to a foreign host. A base URL set by
// the owner via the AI_BASE_URL environment variable remains trusted.
const ALLOWED_CLIENT_BASE_HOSTS = new Set(['generativelanguage.googleapis.com']);
export const sanitizeClientBaseUrl = (input?: string | null): string => {
    if (!input || input.trim() === '') return '';
    try {
        const url = new URL(input.trim());
        if (url.protocol !== 'https:') return '';
        if (!ALLOWED_CLIENT_BASE_HOSTS.has(url.hostname)) return '';
        return url.origin + url.pathname.replace(/\/+$/, '');
    } catch {
        return '';
    }
};

export interface AiSettings {
    baseUrl: string;
    model: string;
    apiKey: string;
}

export const getAiSettings = (): AiSettings => {
    const baseUrl = process.env.AI_BASE_URL || '';
    const apiKey = process.env.API_KEY || process.env.VITE_9ROUTER_API_KEY || '';
    let model = process.env.AI_MODEL || (baseUrl ? 'ag/gemini-3.7-flash-medium' : 'auto');

    // Auto-normalize legacy or shorthand models
    if (model === 'ag/gemini-3.7-flash' || model === 'gemini-3.7-flash') {
        model = baseUrl ? 'ag/gemini-3.7-flash-medium' : 'auto';
    }

    return { baseUrl, model, apiKey };
};

let globalKeyIndex = 0;
let globalModelIndex = 0;

// All verified Google AI Studio models supporting multimodal vision + structured JSON output
const GOOGLE_STUDIO_MODELS = [
    'gemini-3.5-flash-lite',
    'gemini-flash-lite-latest',
    'gemini-3.1-flash-lite',
    'gemini-3.1-flash-lite-preview',
    'gemini-3.5-flash',
    'gemini-3.6-flash',
    'gemini-3.7-flash',
    'gemini-3.8-flash',
    'gemini-flash-latest',
    'gemini-3-flash-preview',
    'gemini-2.5-pro'
];

const PROXY_ROUTER_MODELS = [
    'ag/gemini-3.8-flash-high',
    'ag/gemini-3.8-flash-medium',
    'ag/gemini-3.7-flash-medium',
    'ag/gemini-3.8-flash',
    'ag/gemini-pro-agent'
];

export const executeWithKeyPool = async <T>(
    explicitKey: string | undefined,
    operation: (ai: GoogleGenAI, model: string, key: string) => Promise<T>,
    options?: {
        baseUrl?: string;
        preferredModel?: string;
        isImageGeneration?: boolean;
        isAudioGeneration?: boolean;
        budgetMs?: number;
    }
): Promise<T> => {
    const settings = getAiSettings();
    const userKeys = parseApiKeys(explicitKey);
    const envKeys = parseApiKeys(settings.apiKey);
    const keys = userKeys.length > 0 ? userKeys : envKeys;

    if (keys.length === 0) {
        throw new Error("API Key tidak ditemukan. Silakan masukkan API Key Google AI Studio di Pengaturan.");
    }

    const clientBaseUrl = sanitizeClientBaseUrl(options?.baseUrl);
    const effectiveBaseUrl = clientBaseUrl !== '' ? clientBaseUrl : settings.baseUrl;

    // Determine candidate models with automatic rotation & failover
    let candidateModels: string[] = [];
    if (options?.isImageGeneration) {
        const imageModels = ['imagen-3.0-generate-002', 'gemini-3.1-flash-image', 'gemini-3.1-flash-image-preview', 'gemini-3-pro-image-preview'];
        const startImgIdx = globalModelIndex % imageModels.length;
        candidateModels = [...imageModels.slice(startImgIdx), ...imageModels.slice(0, startImgIdx)];
    } else if (options?.isAudioGeneration) {
        const audioModels = effectiveBaseUrl
            ? ['ag/gemini-3.8-flash-tts', 'gemini-3.8-flash-tts', 'gemini-2.5-flash-preview-tts']
            : ['gemini-3.8-flash-tts', 'gemini-3.8-flash-lite-tts', 'gemini-2.5-flash-preview-tts', 'gemini-3.1-flash-tts-preview'];
        const startAudIdx = globalModelIndex % audioModels.length;
        candidateModels = [...audioModels.slice(startAudIdx), ...audioModels.slice(0, startAudIdx)];
    } else {
        const isAuto = !options?.preferredModel || options.preferredModel === 'auto' || options.preferredModel === '';

        if (effectiveBaseUrl) {
            const startProxyIdx = globalModelIndex % PROXY_ROUTER_MODELS.length;
            const rotatedProxy = [...PROXY_ROUTER_MODELS.slice(startProxyIdx), ...PROXY_ROUTER_MODELS.slice(0, startProxyIdx)];
            candidateModels = (!isAuto && options?.preferredModel)
                ? [options.preferredModel, ...rotatedProxy]
                : rotatedProxy;
        } else {
            // Google AI Studio: rotate starting model smoothly across all available models
            const startGoogleIdx = globalModelIndex % GOOGLE_STUDIO_MODELS.length;
            const rotatedGoogle = [...GOOGLE_STUDIO_MODELS.slice(startGoogleIdx), ...GOOGLE_STUDIO_MODELS.slice(0, startGoogleIdx)];
            candidateModels = (!isAuto && options?.preferredModel && !GOOGLE_STUDIO_MODELS.includes(options.preferredModel))
                ? [options.preferredModel, ...rotatedGoogle]
                : rotatedGoogle;
        }
    }
    candidateModels = Array.from(new Set(candidateModels.filter(Boolean)));

    // Increment global rotation index for next call
    globalModelIndex = (globalModelIndex + 1) % 10000;

    // Round-robin key rotation
    const startIdx = globalKeyIndex % keys.length;
    globalKeyIndex = (globalKeyIndex + 1) % keys.length;
    const prioritizedKeys = [...keys.slice(startIdx), ...keys.slice(0, startIdx)];

    let attemptedErrors: string[] = [];

    // Budget waktu server: function Vercel mati di 60 detik. Berhenti
    // mencoba kombinasi baru sebelum batas itu dan kembalikan error
    // terstruktur supaya klien bisa retry otomatis, bukan 504 mentah.
    const budgetMs = options?.budgetMs ?? 50_000;
    const startedAt = Date.now();
    const remainingMs = () => budgetMs - (Date.now() - startedAt);

    for (let ki = 0; ki < prioritizedKeys.length; ki++) {
        const currentKey = prioritizedKeys[ki];

        for (let mi = 0; mi < candidateModels.length; mi++) {
            if (remainingMs() < 8_000) break;
            const currentModel = candidateModels[mi];
            try {
                const clientConfig: any = { apiKey: currentKey };
                if (effectiveBaseUrl) {
                    const cleanBaseUrl = effectiveBaseUrl.replace(/\/+$/, '');
                    clientConfig.httpOptions = {
                        baseUrl: cleanBaseUrl,
                        headers: {
                            'Authorization': `Bearer ${currentKey}`
                        }
                    };
                }
                const ai = new GoogleGenAI(clientConfig);
                const attemptMs = Math.max(5_000, remainingMs() - 2_000);
                return await Promise.race([
                    operation(ai, currentModel, currentKey),
                    new Promise<never>((_, reject) => {
                        const timer = setTimeout(
                            () => reject(Object.assign(new Error('GENERATION_TIMEOUT'), { status: 408 })), attemptMs);
                        (timer as any)?.unref?.();
                    }),
                ]);
            } catch (err: any) {
                const status = err.status || err.statusCode;
                // Never let key material (whole or fragment) reach logs,
                // API responses, or the client's error toast.
                const msg = sanitizeErrorMessage(err.message || String(err), prioritizedKeys);
                const logTag = `[KeyPool ${ki + 1}/${prioritizedKeys.length} | Model: ${currentModel}]`;
                attemptedErrors.push(`${logTag} -> ${status || 'ERR'}: ${msg.substring(0, 150)}`);
                console.warn(`${logTag} Error:`, status || '', msg.substring(0, 150));

                const isKeyAuthError = status === 401 ||
                                       msg.includes('API_KEY_INVALID') ||
                                       msg.includes('Invalid API key') ||
                                       msg.includes('invalid_api_key');

                const isProjectDenied = status === 403 ||
                                        msg.includes('denied access') ||
                                        msg.includes('PERMISSION_DENIED');

                const isKeyQuotaExhausted = status === 429 ||
                                            msg.includes('RESOURCE_EXHAUSTED') ||
                                            msg.includes('insufficient_quota');

                // If key is definitely invalid or denied access, skip remaining models for this key immediately
                if (isKeyAuthError || isProjectDenied || (isKeyQuotaExhausted && prioritizedKeys.length > 1)) {
                    break;
                }
            }
        }
    }

    const detailedErr = attemptedErrors.join('\n');
    console.error("[KeyPool Exhausted] Semua kombinasi API Key & Model gagal:\n" + detailedErr);

    let userFriendlyMsg = "Semua kombinasi model dan API Key gagal.";
    if (detailedErr.includes("GENERATION_TIMEOUT") || remainingMs() < 8_000) {
        userFriendlyMsg = "Generate melewati batas waktu server (GENERATION_TIMEOUT). Sistem akan mencoba lagi otomatis.";
    }
    if (detailedErr.includes("denied access") || detailedErr.includes("403")) {
        userFriendlyMsg = "Akses ditolak (HTTP 403 - Project denied access). API Key Google AI Studio Anda ditolak atau project dinonaktifkan. Silakan buat API Key baru gratis di https://aistudio.google.com/app/apikey.";
    } else if (detailedErr.includes("API_KEY_INVALID") || detailedErr.includes("401")) {
        userFriendlyMsg = "API Key tidak valid (HTTP 401). Silakan periksa kembali API Key Google AI Studio di Pengaturan.";
    } else if (detailedErr.includes("RESOURCE_EXHAUSTED") || detailedErr.includes("429")) {
        userFriendlyMsg = "Batas kuota API tercapai (HTTP 429 - Quota Exceeded). Silakan coba lagi beberapa saat lagi atau tambahkan API Key cadangan di Pengaturan.";
    } else if (detailedErr.includes("404")) {
        userFriendlyMsg = "Model tidak ditemukan (HTTP 404). Sistem sedang merotasi ke model lain secara otomatis.";
    }

    throw new Error(`${userFriendlyMsg}\n\nRincian error:\n${detailedErr}`);
};

export const getGenAIClient = (explicitKey?: string) => {
    const settings = getAiSettings();
    const keys = parseApiKeys(explicitKey || settings.apiKey);
    const key = keys[0] || '';
    const clientConfig: any = { apiKey: key };

    if (settings.baseUrl && settings.baseUrl.trim() !== '') {
        const cleanBaseUrl = settings.baseUrl.replace(/\/+$/, '');
        clientConfig.httpOptions = {
            baseUrl: cleanBaseUrl,
            headers: {
                'Authorization': `Bearer ${key}`
            }
        };
    }

    return { client: new GoogleGenAI(clientConfig), model: settings.model };
};

const cleanJsonString = (text: string): string => {
    let clean = text.trim();
    clean = clean.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
    return clean;
};

const safeJsonParse = (text: string, fallback: any = {}) => {
    try {
        return JSON.parse(cleanJsonString(text));
    } catch (error) {
        console.warn("JSON Parsing failed. Attempting recovery with regex...", error);
        try {
            const match = text.match(/\{[\s\S]*\}/);
            if (match) return JSON.parse(match[0]);
        } catch (e) {
            console.error("Recovery failed.", e);
        }
        return fallback;
    }
};

// === 7. AUDIO HELPERS ===
const addWavHeader = (pcmData: Uint8Array, sampleRate: number = 24000, numChannels: number = 1): Uint8Array => {
    const headerLength = 44;
    const dataLength = pcmData.length;
    const fileSize = dataLength + headerLength - 8;
    const buffer = new ArrayBuffer(headerLength + dataLength);
    const view = new DataView(buffer);
    writeString(view, 0, 'RIFF');
    view.setUint32(4, fileSize, true);
    writeString(view, 8, 'WAVE');
    writeString(view, 12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * numChannels * 2, true);
    view.setUint16(32, numChannels * 2, true);
    view.setUint16(34, 16, true);
    writeString(view, 36, 'data');
    view.setUint32(40, dataLength, true);
    const headerBytes = new Uint8Array(buffer, 0, headerLength);
    const finalBuffer = new Uint8Array(headerLength + dataLength);
    finalBuffer.set(headerBytes);
    finalBuffer.set(pcmData, headerLength);
    return finalBuffer;
};

const writeString = (view: DataView, offset: number, string: string) => {
    for (let i = 0; i < string.length; i++) {
        view.setUint8(offset + i, string.charCodeAt(i));
    }
};

const base64ToUint8Array = (base64: string): Uint8Array => {
    const binaryString = atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
};

const uint8ArrayToBase64 = (bytes: Uint8Array): string => {
    let binary = '';
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
}

// === PUBLIC API METHODS ===

export const analyzeProductImageOnly = async (
    apiKey: string,
    base64Image: string,
    mimeType: string,
    baseUrl?: string,
    preferredModel?: string
): Promise<ProductData> => {
    try {
        const response: GenerateContentResponse = await executeWithKeyPool(apiKey, async (ai, model) => {
            return await ai.models.generateContent({
                model: model,
                contents: {
                    parts: [
                        { inlineData: { mimeType, data: base64Image } },
                        { text: "Analyze product. Output raw JSON format in Bahasa Indonesia following product schema. Return JSON only." }
                    ]
                },
                config: {
                    responseMimeType: "application/json",
                    responseSchema: productScanSchema
                }
            });
        }, { baseUrl, preferredModel });
        const data = safeJsonParse(response.text || "{}");
        return { ...data, promo: "" };
    } catch (e) {
        throw e;
    }
};

/**
 * GENERATE OUTFIT CONCEPTS (UPDATED WITH ENTROPY ENGINE)
 */
const designScanSchema: Schema = {
    type: Type.OBJECT,
    properties: {
        front_design: { type: Type.STRING, description: "Front garment design: color, placement, size, artwork color, EXACT legible text in single quotes. Small chest lettering counts." },
        back_design: { type: Type.STRING, description: "Back garment design from second image if supplied: placement, size, artwork color, EXACT legible text in single quotes, every line." },
        front_has_visible_design: { type: Type.BOOLEAN, description: "True if front has any text, logo or artwork, however small." },
        back_has_visible_design: { type: Type.BOOLEAN, description: "True if back has any text, logo or artwork." },
        category: { type: Type.STRING, description: "Product category, exactly one of: top, hoodie, jacket, outer, bottom, skirt, dress." },
        motif: { type: Type.STRING, description: "Pattern/motif/artwork description in English, or 'none'." },
        label_text: { type: Type.STRING, description: "Visible garment label/brand text exactly in single quotes, or 'none'. Watermark is not a label." },
        watermark_text: { type: Type.STRING, description: "Watermark/shop overlay text in the photo, or 'none'." },
        is_screenshot: { type: Type.BOOLEAN, description: "True if reference is a phone screenshot with status bar/app UI/video controls." },
    },
    required: ["front_design", "back_design", "front_has_visible_design", "back_has_visible_design", "category", "motif", "label_text", "watermark_text", "is_screenshot"],
};
// Design scan khusus: dipanggil hanya bila product_design dari respons
// konsep hilang/plain/generik (regresi PR31). Satu tugas sempit membaca
// desain garment dari foto, tanpa beban copywriting/scene.
export const scanProductDesign = async (
    apiKey: string | undefined, base64Image: string, mimeType: string,
    backImage?: UploadedImage | null, baseUrl?: string, preferredModel?: string,
): Promise<ProductDesign> => {
    const parts: any[] = [{ inlineData: { mimeType, data: base64Image } }];
    if (backImage) parts.push({ inlineData: { mimeType: backImage.mimeType, data: backImage.base64 } });
    parts.push({ text: `Read ONLY the garment facts from the reference photo(s). ${backImage ? 'First image = FRONT of the garment, second image = BACK.' : 'The image shows the FRONT.'}
Checklist, every field: (1) category of the garment itself, exactly one of top, hoodie, jacket, outer, bottom, skirt, dress; (2) for each side: garment color, design placement, size, artwork/text color, and transcribe EVERY legible word of garment lettering EXACTLY inside single quotes, preserving capitalization and line order; (3) motif/pattern/artwork (plaid, lace hem, rhinestone panels, landscape print) or 'none'; (4) garment label/brand text exactly or 'none'; (5) watermark/shop overlay text or 'none'; (6) is_screenshot if phone status bar, app UI or video controls are visible.
Look closely: small chest lettering is a design. Never answer plain/no design if any lettering, logo or artwork is visible. Watermark and screenshot UI are NOT garment design and NOT a label. If a word is truly illegible, describe its placement without inventing the word. Generic answers without the transcribed words are a failure.` });
    const response: GenerateContentResponse = await executeWithKeyPool(apiKey, async (ai, model) => {
        return await ai.models.generateContent({
            model, contents: { parts },
            config: { responseMimeType: "application/json", responseSchema: designScanSchema },
        });
    }, { baseUrl, preferredModel });
    const parsed = safeJsonParse(response.text || "{}");
    const cleanField = (v: any) => typeof v === 'string' && !/^none$/i.test(v.trim()) ? v.trim() : '';
    return {
        front: parsed.front_design, back: parsed.back_design, hasBackImage: !!backImage,
        frontConfirmedPlain: parsed.front_has_visible_design === false && !sanitizeDesignText(parsed.front_design),
        backConfirmedPlain: parsed.back_has_visible_design === false && !sanitizeDesignText(parsed.back_design),
        category: normalizeProductCategory(parsed.category) !== 'unknown'
            ? normalizeProductCategory(parsed.category)
            : inferCategoryFromDesign(parsed.front_design, parsed.back_design),
        motif: cleanField(parsed.motif).replace(/\.+$/, ''), labelText: (() => { const t = cleanField(parsed.label_text); return t.replace(/['"\u2018\u2019]/g, '').replace(/\.+$/, '').trim().length >= 3 && /['"\u2018\u2019]/.test(t) ? t.replace(/\.'(?=\s|$)/g, "'").replace(/\.+$/, '') : ''; })(),
        watermarkText: cleanField(parsed.watermark_text), isScreenshot: parsed.is_screenshot === true,
    };
};
// Gabung dua hasil desain: per sisi ambil yang terkaya (teks persis menang).
export const mergeProductDesign = (a: ProductDesign, b: ProductDesign): ProductDesign => ({
    front: designRichness(b.front) > designRichness(a.front) ? b.front : a.front,
    back: designRichness(b.back) > designRichness(a.back) ? b.back : a.back,
    hasBackImage: a.hasBackImage || b.hasBackImage,
    category: (b.category && b.category !== 'unknown') ? b.category : a.category,
    motif: b.motif || a.motif, labelText: [b.labelText, a.labelText].find(t => t && t.replace(/['"\u2018\u2019]/g, '').replace(/\.+$/, '').trim().length >= 3) || '',
    watermarkText: b.watermarkText || a.watermarkText,
    isScreenshot: !!(a.isScreenshot || b.isScreenshot),
    frontConfirmedPlain: !!(a.frontConfirmedPlain || b.frontConfirmedPlain) && !sanitizeDesignText(designRichness(b.front) > designRichness(a.front) ? b.front : a.front),
    backConfirmedPlain: !!(a.backConfirmedPlain || b.backConfirmedPlain) && !sanitizeDesignText(designRichness(b.back) > designRichness(a.back) ? b.back : a.back),
});

export const generateOutfitConcepts = async (
    apiKey: string,
    base64Image: string,
    mimeType: string,
    modelType: string, // User Selection
    sceneCount: number = 3,
    chaosLevel: number = 3, // New: Chaos Intensity (1-5)
    narrationStyle: string = 'monolog',
    backImage?: UploadedImage | null,
    baseUrl?: string,
    preferredModel?: string,
    isWearable?: boolean
): Promise<AnalysisResponse> => {
    try {
        const recentPicks = new Set<string>();
        
        // 1. ANALYZE MODEL TYPE & GENERATE RANDOM ATTRIBUTES
        const lowerType = modelType.toLowerCase();
        const isProductOnly = lowerType.includes('review') || lowerType.includes('hands only');
        const isFacelessBody = lowerType.includes('faceless') || lowerType.includes('body only');

        let coreStyle = "";
        let negativePrompt = RAW_NEGATIVE_PROMPT;
        if (isProductOnly) {
            coreStyle = `FOCUS: PRODUCT DETAILS & HANDS ONLY. NO FACES. NO FULL BODY.`;
            negativePrompt += ` face, head, eyes, mouth, human body, full body, cinematic, studio lighting, perfect composition.`;
        } else if (isFacelessBody) {
            coreStyle = `TARGET FRAMING: FACELESS / BODY ONLY. The model MUST WEAR the product. Neck-down crop only: frame starts below the neck at collarbone level, head and face completely outside the frame in every scene. Never describe hair, makeup, eyes, smile, or facial expression. Focus on outfit drape, silhouette, and fabric motion.`;
            negativePrompt += ` face, head, eyes, mouth, chin, jawline, ears, hair, makeup, smiling face, portrait, headshot, eye-level framing.`;
        } else {
            coreStyle = `TARGET MODEL BASE: "${modelType}"`;
        }

        // Video specific chaos (capped at level 3 for safety)
        const videoChaosLevel = Math.min(chaosLevel, 3);

        // ANALYZE DULU, UNDI KEMUDIAN: kategori + checklist desain dari
        // foto menentukan pool yang boleh diundi. Gemini hanya membaca
        // fakta garment; sistem yang mengundi konsep/scene. Scan gagal
        // -> kategori unknown (pool generik tersaring ketat), generate
        // tetap jalan dan design scan pasca-konsep jadi cadangan.
        let productProfile: ProductDesign = { hasBackImage: !!backImage, category: 'unknown' };
        try {
            productProfile = await scanProductDesign(apiKey, base64Image, mimeType, backImage, baseUrl, preferredModel);
        } catch (e) { console.error('Product profile scan gagal, kategori unknown:', e); }
        const productCategory = productProfile.category || 'unknown';
        const isHijabModel = /hijab/i.test(modelType);
        const filterPool = <T extends { label: string }>(pool: T[]): T[] => {
            const ok = pool.filter(item => categoryTextOk(item.label, productCategory, chaosLevel)
                && lookOkForCategory(item.label, productCategory, isHijabModel));
            return ok.length >= 3 ? ok : pool;
        };

        interface ConceptEntropy {
            conceptNum: number;
            videoArtifacts: { label: string };
            coreCameraAngle: { label: string };
            selectedLocationDesc: string;
            promptBlock: string;
            lock: ConceptLockLabel;
        }

        // P1: validasi pasca-rakit + resample terbatas dimensi yang konflik keras.
        const validateAndResample = (
            getParts: () => { look?: string; location: any; activity?: string; angle?: string; imperfections?: string[] },
            resample: (dimension: string) => void) => {
            for (let attempt = 0; attempt < 3; attempt++) {
                const conflicts = findHardConflicts({ ...getParts(), allowBack: !!backImage }, chaosLevel);
                if (conflicts.length === 0) return;
                [...new Set(conflicts.map(c => c.dimension))].forEach(resample);
            }
        };

        // Anti-repeat look antar konsep: look/framing/hand yang sudah dipakai
        // konsep sebelumnya dikeluarkan dari pool konsep berikutnya.
        const usedLookLabels = new Set<string>();
        const freshPool = <T extends { label: string }>(pool: T[]): T[] => {
            const fresh = pool.filter(item => !usedLookLabels.has(item.label));
            return fresh.length >= 3 ? fresh : pool;
        };
        const sampleConceptEntropy = (conceptNum: number): ConceptEntropy => {
            let coreCameraAngle = pickWeightedRandom(filterPool(getCameraAnglePool(isFacelessBody, !!backImage)), chaosLevel, true, recentPicks);

            if (isProductOnly) {
                const coreHand = pickWeightedRandom(filterPool(freshPool(getHandPoolForModel(modelType || ""))), chaosLevel, true, recentPicks);
                const coreLocation = pickWeightedRandom(POOL_HAND_LOCATION, chaosLevel, true, recentPicks);
                const coreActivity = pickConditioned(filterPool(getHandActivityPool(isWearable)), chaosLevel, recentPicks, coreLocation);
                const selectedLocationDesc = `${coreLocation.name} ${coreLocation.desc}`;

                const overlayImperfections: string[] = [];
                if (chaosLevel >= 3) overlayImperfections.push(pickConditioned(POOL_HAND_IMPERFECTION, chaosLevel, recentPicks, coreLocation).label);
                if (chaosLevel >= 4) overlayImperfections.push(pickConditioned(POOL_HAND_IMPERFECTION, chaosLevel, recentPicks, coreLocation).label);
                if (chaosLevel === 5) overlayImperfections.push(pickConditioned(POOL_HAND_IMPERFECTION, chaosLevel, recentPicks, coreLocation).label);

                const videoArtifacts = pickVideoArtifact(selectedLocationDesc, videoChaosLevel, recentPicks);
                const promptBlock = `
            >>> KONSEP ${conceptNum} VISUAL LOCK (POOL KHUSUS KONSEP ${conceptNum}) <<<
            - Hand Detail: ${coreHand.label}
            - Location & Environment: ${coreLocation.name} (${coreLocation.desc})
            - Lighting: ${coreLocation.lighting || 'Natural Ambient Light'}
            - Activity: ${coreActivity.label}
            - Camera Angle: ${coreCameraAngle.label}
            - Imperfections: ${overlayImperfections.length > 0 ? overlayImperfections.join(" + ") : "None (Clean)"}
            - Video Motion Artifact: ${videoArtifacts.label}
            `;
                return { conceptNum, videoArtifacts, coreCameraAngle, selectedLocationDesc, promptBlock, lock: { look: coreHand.label, location: coreLocation.name, activity: coreActivity.label, hasBackImage: !!backImage } };
            } else if (isFacelessBody) {
                const styleKey = mapModelToStyleKey(modelType);
                const { look: coreFraming0, location: coreLocation } = pickLookAndLocation(filterPool(freshPool(getStylePool(styleKey, !!backImage))), POOL_HUMAN_LOCATION, chaosLevel, recentPicks, conceptNum);
                let coreFraming = coreFraming0;
                let coreActivity = pickConditioned(filterPool(getHumanActivityPool(isWearable ?? true, !!backImage, isFacelessBody)), chaosLevel, recentPicks, coreLocation);
                const selectedLocationDesc = `${coreLocation.name} ${coreLocation.desc}`;

                const overlayImperfections: string[] = [];
                if (chaosLevel >= 2) overlayImperfections.push(pickConditioned(filterPool(getHumanImperfectionPool({ styleKey, locationName: coreLocation.name })), chaosLevel, recentPicks, coreLocation).label);
                if (chaosLevel >= 4) overlayImperfections.push(pickConditioned(filterPool(getHumanImperfectionPool({ styleKey, locationName: coreLocation.name })), chaosLevel, recentPicks, coreLocation).label);
                if (chaosLevel === 5) overlayImperfections.push(pickConditioned(filterPool(getHumanImperfectionPool({ styleKey, locationName: coreLocation.name })), chaosLevel, recentPicks, coreLocation).label);
                coreCameraAngle = pickConditioned(filterPool(getCameraAnglePool(true, !!backImage)), chaosLevel, recentPicks, coreLocation);
                validateAndResample(
                    () => ({ look: coreFraming.label, location: coreLocation, activity: coreActivity.label, angle: coreCameraAngle.label, imperfections: overlayImperfections }),
                    (dim) => {
                        if (dim === 'look') coreFraming = pickConditioned(filterPool(freshPool(getStylePool(styleKey, !!backImage))), chaosLevel, recentPicks, coreLocation);
                        else if (dim === 'activity') coreActivity = pickConditioned(filterPool(getHumanActivityPool(isWearable ?? true, !!backImage, isFacelessBody)), chaosLevel, recentPicks, coreLocation);
                        else if (dim === 'angle') coreCameraAngle = pickConditioned(filterPool(getCameraAnglePool(true, !!backImage)), chaosLevel, recentPicks, coreLocation);
                        else if (dim.startsWith('imperfection')) { const i = Number(dim.slice(12)); overlayImperfections[i] = pickConditioned(filterPool(getHumanImperfectionPool({ styleKey, locationName: coreLocation.name })), chaosLevel, recentPicks, coreLocation).label; }
                    });

                const videoArtifacts = pickVideoArtifact(selectedLocationDesc, videoChaosLevel, recentPicks);
                const promptBlock = `
            >>> KONSEP ${conceptNum} VISUAL LOCK (POOL KHUSUS KONSEP ${conceptNum}) <<<
            - Framing & Silhouette: ${coreFraming.label}
            - Location & Environment: ${coreLocation.name} (${coreLocation.desc})
            - Lighting: ${coreLocation.lighting || 'Natural Ambient Light'}
            - Activity: ${coreActivity.label}
            - Vibe: ${coreLocation.vibe}
            - Camera Angle: ${coreCameraAngle.label}
            - Imperfections: ${overlayImperfections.length > 0 ? overlayImperfections.join(" + ") : "Clean (Level 1)"}
            - Video Motion Artifact: ${videoArtifacts.label}
            `;
                return { conceptNum, videoArtifacts, coreCameraAngle, selectedLocationDesc, promptBlock, lock: { look: coreFraming.label, location: coreLocation.name, activity: coreActivity.label, hasBackImage: !!backImage } };
            } else {
                const styleKey = mapModelToStyleKey(modelType);
                const { look: coreLook0, location: coreLocation } = pickLookAndLocation(filterPool(freshPool(getStylePool(styleKey, !!backImage))), POOL_HUMAN_LOCATION, chaosLevel, recentPicks, conceptNum);
                let coreLook = coreLook0;
                let coreActivity = pickConditioned(filterPool(getHumanActivityPool(isWearable ?? true, !!backImage, isFacelessBody)), chaosLevel, recentPicks, coreLocation);
                const selectedLocationDesc = `${coreLocation.name} ${coreLocation.desc}`;

                const overlayImperfections: string[] = [];
                if (chaosLevel >= 2) overlayImperfections.push(pickConditioned(filterPool(getHumanImperfectionPool({ styleKey, locationName: coreLocation.name })), chaosLevel, recentPicks, coreLocation).label);
                if (chaosLevel >= 4) overlayImperfections.push(pickConditioned(filterPool(getHumanImperfectionPool({ styleKey, locationName: coreLocation.name })), chaosLevel, recentPicks, coreLocation).label);
                if (chaosLevel === 5) overlayImperfections.push(pickConditioned(filterPool(getHumanImperfectionPool({ styleKey, locationName: coreLocation.name })), chaosLevel, recentPicks, coreLocation).label);
                coreCameraAngle = pickConditioned(filterPool(getCameraAnglePool(false, !!backImage)), chaosLevel, recentPicks, coreLocation);
                validateAndResample(
                    () => ({ look: coreLook.label, location: coreLocation, activity: coreActivity.label, angle: coreCameraAngle.label, imperfections: overlayImperfections }),
                    (dim) => {
                        if (dim === 'look') coreLook = pickConditioned(filterPool(freshPool(getStylePool(styleKey, !!backImage))), chaosLevel, recentPicks, coreLocation);
                        else if (dim === 'activity') coreActivity = pickConditioned(filterPool(getHumanActivityPool(isWearable ?? true, !!backImage, isFacelessBody)), chaosLevel, recentPicks, coreLocation);
                        else if (dim === 'angle') coreCameraAngle = pickConditioned(filterPool(getCameraAnglePool(false, !!backImage)), chaosLevel, recentPicks, coreLocation);
                        else if (dim.startsWith('imperfection')) { const i = Number(dim.slice(12)); overlayImperfections[i] = pickConditioned(filterPool(getHumanImperfectionPool({ styleKey, locationName: coreLocation.name })), chaosLevel, recentPicks, coreLocation).label; }
                    });

                const videoArtifacts = pickVideoArtifact(selectedLocationDesc, videoChaosLevel, recentPicks);
                const promptBlock = `
            >>> KONSEP ${conceptNum} VISUAL LOCK (POOL KHUSUS KONSEP ${conceptNum}) <<<
            - Look & Aesthetic: ${coreLook.label}
            - Location & Environment: ${coreLocation.name} (${coreLocation.desc})
            - Lighting: ${coreLocation.lighting || 'Natural Ambient Light'}
            - Activity: ${coreActivity.label}
            - Vibe: ${coreLocation.vibe}
            - Camera Angle: ${coreCameraAngle.label}
            - Imperfections: ${overlayImperfections.length > 0 ? overlayImperfections.join(" + ") : "Clean (Level 1)"}
            - Video Motion Artifact: ${videoArtifacts.label}
            `;
                return { conceptNum, videoArtifacts, coreCameraAngle, selectedLocationDesc, promptBlock, lock: { look: coreLook.label, location: coreLocation.name, activity: coreActivity.label, hasBackImage: !!backImage } };
            }
        };

        const conceptEntropies = [1, 2, 3].map(num => {
            const entropy = sampleConceptEntropy(num);
            if (entropy.lock.look) usedLookLabels.add(entropy.lock.look);
            return entropy;
        });
        const conceptScenePlans = conceptEntropies.map(e => sampleSceneMatrix({
            sceneCount, chaosLevel, locationDesc: e.selectedLocationDesc,
            isFaceless: isFacelessBody, isHijab: /hijab/i.test(modelType),
            isHandsOnly: isProductOnly, recentPicks, lookDesc: e.lock.look,
            hasBackImage: !!backImage, category: productCategory,
        }));

        if (backImage) negativePrompt = negativePrompt.replace('text, watermark, logo,', 'extra text beyond the referenced garment design, watermark, distorted lettering,');
        const voicePersona = getVoicePersonaPrompt(narrationStyle);

        const outfitRule = isProductOnly ? `
        CRITICAL PRODUCT RULE:
        The user's PRODUCT is the absolute priority. Focus entirely on the texture, details, and material of the product. The product should be held, touched, or placed in the scene. DO NOT put the product on a human body. DO NOT describe a person wearing the product.` : `
        CRITICAL OUTFIT RULE:
        The user's PRODUCT is the absolute priority. If the product is a piece of clothing (shirt, jacket, dress, pants), the model MUST wear it as their primary outfit. If the 'Core Look' from the engine suggests a conflicting outfit (e.g., Engine suggests 'Batik Shirt' but Product is 'Denim Jacket', or Engine suggests 'Mukena' but Product is 'T-Shirt'), you MUST adapt the Core Look. Do NOT cover the product. Instead, turn the conflicting Core Look item into an accessory (e.g., tied around the waist, draped over the shoulder, held in hand, or worn open/unbuttoned to reveal the product underneath).`;

        const parts: any[] = [
            { inlineData: { mimeType, data: base64Image } }
        ];

        let backImageContext = "";
        if (backImage) {
            parts.push({ inlineData: { mimeType: backImage.mimeType, data: backImage.base64 } });
            backImageContext = `
            - PENTING (DUAL IMAGE REFERENCE): Anda menerima 2 gambar referensi. Gambar pertama adalah tampak DEPAN ('front'), gambar kedua adalah tampak BELAKANG ('back'). Kedua sisi terreferensi, jadi scene tampak belakang DIIZINKAN dan WAJIB ada sesuai kuota matriks, terpisah dari scene depan.
            - ANALYZE DESAIN (PRIORITAS PERTAMA, sebelum copywriting): isi 'product_design' tiap konsep dari kedua foto: front_design dan back_design (warna garment, penempatan, ukuran, warna artwork, dan teks garment ditranskrip PERSIS dalam tanda kutip tunggal, semua baris). Periksa dada dari dekat: tulisan kecil tetap desain, DILARANG menjawab plain/no visible design bila ada tulisan/logo/artwork apa pun. Back generik tanpa kata tertranskrip = gagal. Abaikan watermark, UI screenshot, dan teks latar. Bila kata benar-benar tidak terbaca, jelaskan penempatan saja, JANGAN mengarang kata.
            - KUOTA SISI DETERMINISTIK dari SCENE MATRIX: tiap scene punya side=front/back. Isi 'active_reference' PERSIS mengikuti side itu. Scene back: deskripsi/narasi menyebut desain belakang terlihat, foto dan video tampak belakang dari awal sampai akhir. TIDAK ADA turn-reveal: model tidak pernah berbalik dalam satu scene.
            - PERSPECTIVE LOCK: dilarang memutar kamera/model 180°/360° di scene mana pun atau menampilkan sisi yang tidak ada foto referensinya.
            `;
        }

        const promptText = `
        ROLE: Viral TikTok Visual Director (Specialist in 'Ugly-Chic' & Flash Photography).
        TASK: Create EXACTLY 3 distinct Video Concepts (each having ${sceneCount} scenes) based on the uploaded image(s). All 3 concepts must be included in the "concepts" array.
        ${backImageContext}

        ${coreStyle}
        >>> PRODUCT PROFILE (DARI ANALYZE FOTO, FAKTA TERKUNCI) <<<
        Kategori produk: ${productCategory}. Motif: ${productProfile.motif || 'none'}. Label garment: ${productProfile.labelText || 'none'}.
        Judul/strategi/caption/narasi WAJIB sesuai kategori ini dan area spot SCENE MATRIX tiap konsep; JANGAN menyebut tempat/sub-lokasi (padel, warteg, matcha bar, skatepark, fitting room, photobox, arcade, wisuda) yang tidak ada di daftar spot konsep itu. Watermark dan UI screenshot di foto referensi BUKAN desain: jangan disebut sebagai fitur produk.

        >>> STRICT DISTINCT VISUAL & POOL LOCKS (EACH CONCEPT MUST USE ITS ASSIGNED POOL) <<<
        PENTING: Setiap konsep (1, 2, 3) HARUS menggunakan pool visual, lokasi, aktivitas, dan vibe yang BERBEDA sesuai pembagian di bawah ini. JANGAN mencampuradukkan lokasi antar konsep!

        ${conceptEntropies.map((c,i) => c.promptBlock + sceneMatrixPromptBlock(conceptScenePlans[i])).join("\n")}

        CRITICAL VISUAL INSTRUCTIONS:
        ${isFacelessBody
            ? `- FACELESS LOCK: neck-down crop only, frame starts below the neck, head and face completely outside the frame in every scene. NEVER mention hair, makeup, eyes, smile, or facial expression in visual_logic or video_logic. Camera is chest-level or waist-level, never eye-level.`
            : isProductOnly
            ? `- No faces, no full body. Hands and product only.`
            : `- Hair and makeup should match the requested vibe (can be messy or neat, but must look real).
        - Eyes must be sharp but natural.`}
        - Background must feel like a real, lived-in space.

        >>> YOUR JOB (COPYWRITING, SCENE BREAKDOWN & STRATEGY) <<<
        - Tulis 'title': Judul konsep yang singkat, catchy, dan relevan (Bahasa Indonesia).
        - Tulis 'strategy': PENJELASAN SINGKAT per konsep (Bahasa Indonesia, 1-2 kalimat padat menjelaskan angle marketing & alasan konsep ini bekerja).
        - Untuk setiap scene:
          * Tulis 'title': Judul scene singkat (Bahasa Indonesia).
          * Tulis 'description': PENJELASAN SINGKAT visual scene (Bahasa Indonesia, 1-2 kalimat ringkas menjelaskan apa yang terjadi di layar).
          * Tulis 'textOverlay': Teks hook ringkas di layar (Bahasa Indonesia).
          * Tulis 'narration': Naskah narasi/voiceover singkat & natural (Bahasa Indonesia).
          * Tulis 'voice_direction': Arahan intonasi dan gaya vokal membaca narasi.
          * Isi 'visual_logic' (in ENGLISH) dengan breakdown visual terkunci sesuai pool konsepnya masing-masing:
            - subject_desc: Full visual subject description in English matching the assigned concept's look/talent.
            - action_pose: Exact action in English matching the assigned concept's activity.
            - product_placement: Where and how the product is shown in English.
            - lighting_atmosphere: Specific lighting and atmosphere in English matching the assigned concept's location.
            - camera_angle: Specific camera angle in English matching the assigned concept's camera angle.
          * Isi 'video_logic' (in ENGLISH) dengan breakdown motion terkunci di atas:
            - subject_movement: Fluid, natural human kinetic motion with realistic fabric drape in English (strictly matching active_reference angle).
            - scene_atmosphere: Environmental motion matching the assigned concept's location in English.
            - micro_story: Short emotional context in English.
            - camera_motion: Specific mathematical camera movement in English.
            - product_placement: How product remains stable and sharp in English.
            - engine_safety_rules: Safety rules in English.

        >>> AUDIO & NARRATION INSTRUCTIONS <<<
        ${voicePersona}
        - Tulis naskah narasi yang SANGAT SESUAI dengan gaya di atas.
        - Isi kolom 'voice_direction' dengan instruksi cara membaca (misal: "Nada tinggi, cepat", "Berbisik pelan").

        ${outfitRule}

        ${VIDEO_TRAINING_RULES}

        ${negativePrompt}

        OUTPUT RULES:
        1. **Concept Count (CRITICAL)**: You MUST ALWAYS generate EXACTLY 3 unique video concepts (Concept 1, Concept 2, and Concept 3) in the "concepts" array. NEVER return only 1 or 2 concepts. The "concepts" array length MUST BE EXACTLY 3.
        2. **Distinct Pools Per Concept (CRITICAL)**:
           - Concept 1 follows KONSEP 1 lock for look/location area, but each scene MUST follow its own SCENE MATRIX row (different nearby spot, shot, family).
           - Concept 2 follows KONSEP 2 lock area, scenes differ per SCENE MATRIX row.
           - Concept 3 follows KONSEP 3 lock area, scenes differ per SCENE MATRIX row.
           - Within each concept, scene spots may differ but stay nearby and correlated in the same area; within one scene the spot is fixed from photo to final frame, one movement continued in place, no new props/accessories/people appearing; vibe consistent.
        3. **Scene Count**: Exactly ${sceneCount} scenes per concept.
        4. **Language Rules**:
           - Judul konsep, strategi (penjelasan singkat konsep 1-2 kalimat), deskripsi scene (penjelasan singkat visual scene 1-2 kalimat), textOverlay, narasi: **BAHASA INDONESIA**.
           - visual_logic dan video_logic: **ENGLISH**.
        5. **Visual Consistency**: ALWAYS USE THE LOCKED VISUALS ABOVE. Scene spots stay nearby and correlated in the same area; never change spot, background, props or accessories within one scene.
        6. **Realism**: Prompt must mention 'iPhone 15 Pro Max', 'Noise', 'Unedited'.
        7. **Hashtags**: Provide EXACTLY 5 relevant hashtags per concept WITHOUT the '#' symbol (e.g. ["ootd", "outfitinspo", "tiktokfashion", "style", "racuntiktok"]).

        OUTPUT FORMAT (STRICT RAW JSON ONLY):
        {
          "concepts": [
            {
              "title": "Konsep 1: Judul Konsep Pertama (Bahasa Indonesia)",
              "product_design": { "front_design": "Black tee, small white text 'EXACT FRONT WORDS' on the chest", "back_design": "Large white text 'EXACT BACK WORDS' centered on the back" },
              "strategy": "Penjelasan singkat strategi & angle marketing konsep 1 (Bahasa Indonesia, 1-2 kalimat)",
              "viralCaption": "Caption media sosial konsep 1 yang engaging",
              "hashtags": ["tag1", "tag2", "tag3", "tag4", "tag5"],
              "scenes": [
                {
                  "title": "Judul Scene (Bahasa Indonesia)",
                  "description": "Penjelasan singkat visual scene (Bahasa Indonesia, 1-2 kalimat)",
                  "textOverlay": "Teks singkat di layar video",
                  "narration": "Naskah narasi/voiceover singkat",
                  "voice_direction": "Instruksi intonasi vokal",
                  "active_reference": "front",
                  "visual_logic": {
                    "subject_desc": "Detailed visual description of subject in English matching the locked look",
                    "action_pose": "Exact action in English",
                    "product_placement": "Product placement in English",
                    "lighting_atmosphere": "Lighting instruction in English",
                    "camera_angle": "Camera angle in English"
                  },
                  "video_logic": {
                    "subject_movement": "Natural kinetic motion with fabric drape in English",
                    "scene_atmosphere": "Scene atmosphere in English",
                    "micro_story": "Short emotional context in English",
                    "camera_motion": "Camera motion in English",
                    "product_placement": "Product stability description in English",
                    "engine_safety_rules": "Safety rules in English"
                  }
                }
              ]
            },
            {
              "title": "Konsep 2: Judul Konsep Kedua (Bahasa Indonesia)",
              "product_design": { "front_design": "Same exact front design as concept 1", "back_design": "Same exact back design as concept 1" },
              "strategy": "Penjelasan singkat strategi & angle marketing konsep 2 (Bahasa Indonesia, 1-2 kalimat)",
              "viralCaption": "Caption media sosial konsep 2 yang engaging",
              "hashtags": ["tag1", "tag2", "tag3", "tag4", "tag5"],
              "scenes": [
                {
                  "title": "Judul Scene (Bahasa Indonesia)",
                  "description": "Penjelasan singkat visual scene (Bahasa Indonesia, 1-2 kalimat)",
                  "textOverlay": "Teks singkat di layar video",
                  "narration": "Naskah narasi/voiceover singkat",
                  "voice_direction": "Instruksi intonasi vokal",
                  "active_reference": "front",
                  "visual_logic": {
                    "subject_desc": "Detailed visual description of subject in English matching the locked look",
                    "action_pose": "Exact action in English",
                    "product_placement": "Product placement in English",
                    "lighting_atmosphere": "Lighting instruction in English",
                    "camera_angle": "Camera angle in English"
                  },
                  "video_logic": {
                    "subject_movement": "Natural kinetic motion with fabric drape in English",
                    "scene_atmosphere": "Scene atmosphere in English",
                    "micro_story": "Short emotional context in English",
                    "camera_motion": "Camera motion in English",
                    "product_placement": "Product stability description in English",
                    "engine_safety_rules": "Safety rules in English"
                  }
                }
              ]
            },
            {
              "title": "Konsep 3: Judul Konsep Ketiga (Bahasa Indonesia)",
              "product_design": { "front_design": "Same exact front design as concept 1", "back_design": "Same exact back design as concept 1" },
              "strategy": "Penjelasan singkat strategi & angle marketing konsep 3 (Bahasa Indonesia, 1-2 kalimat)",
              "viralCaption": "Caption media sosial konsep 3 yang engaging",
              "hashtags": ["tag1", "tag2", "tag3", "tag4", "tag5"],
              "scenes": [
                {
                  "title": "Judul Scene (Bahasa Indonesia)",
                  "description": "Penjelasan singkat visual scene (Bahasa Indonesia, 1-2 kalimat)",
                  "textOverlay": "Teks singkat di layar video",
                  "narration": "Naskah narasi/voiceover singkat",
                  "voice_direction": "Instruksi intonasi vokal",
                  "active_reference": "front",
                  "visual_logic": {
                    "subject_desc": "Detailed visual description of subject in English matching the locked look",
                    "action_pose": "Exact action in English",
                    "product_placement": "Product placement in English",
                    "lighting_atmosphere": "Lighting instruction in English",
                    "camera_angle": "Camera angle in English"
                  },
                  "video_logic": {
                    "subject_movement": "Natural kinetic motion with fabric drape in English",
                    "scene_atmosphere": "Scene atmosphere in English",
                    "micro_story": "Short emotional context in English",
                    "camera_motion": "Camera motion in English",
                    "product_placement": "Product stability description in English",
                    "engine_safety_rules": "Safety rules in English"
                  }
                }
              ]
            }
          ]
        }
        Return ONLY valid JSON matching this schema. No markdown code fences, no conversational text.
        `;

        const response: GenerateContentResponse = await executeWithKeyPool(apiKey, async (ai, model) => {
            return await ai.models.generateContent({
                model: model,
                contents: {
                    parts: [
                        ...parts,
                        { text: promptText }
                    ]
                },
                config: {
                    responseMimeType: "application/json",
                    responseSchema: fullResponseSchema,
                    systemInstruction: "You are an AI that creates HYPER-REALISTIC, imperfect, candid content. You hate 'AI-look'. You love 'Raw TikTok' look.",
                },
            });
        }, { baseUrl, preferredModel });

        const parsed = safeJsonParse(response.text || "{}");
        let conceptsList: any[] = [];
        if (Array.isArray(parsed)) {
            conceptsList = parsed;
        } else if (parsed.concepts && Array.isArray(parsed.concepts)) {
            conceptsList = parsed.concepts;
        } else if (parsed.scenes && Array.isArray(parsed.scenes)) {
            conceptsList = [parsed];
        }

        const data: AnalysisResponse = { concepts: conceptsList };

        const options: GenerationOptions = { textOverlayMode: 'none', narrationMode: 'none', narrationStyle: narrationStyle, sceneCount };

        // Satu desain produk untuk semua konsep: ambil product_design
        // terkaya per sisi lintas konsep; bila masih plain/generik,
        // design scan khusus membaca ulang foto (regresi PR31).
        let sharedDesign = mergeProductDesign(productProfile, pickBestProductDesign(data.concepts, !!backImage));
        if (designTextMissing(sharedDesign) && !productProfile.front && !productProfile.back) {
            try {
                sharedDesign = mergeProductDesign(sharedDesign,
                    await scanProductDesign(apiKey, base64Image, mimeType, backImage, baseUrl, preferredModel));
            } catch (e) { console.error('Design scan gagal, pakai desain konsep:', e); }
        }
        data.concepts = data.concepts.map((c, idx) => {
            const entropy = conceptEntropies[idx] || conceptEntropies[0];
            return processConcept(c, options, entropy.videoArtifacts.label, entropy.selectedLocationDesc, videoChaosLevel, modelType, entropy.lock, conceptScenePlans[idx], sharedDesign, idx);
        });

        return data;

    } catch (error) {
        console.error("Error generating Outfit prompts:", error);
        throw error;
    }
};

/**
 * REGENERATE SINGLE CONCEPT (ADAPTED FOR REALISM & CHAOS)
 */
export const regenerateSingleConcept = async (
    apiKey: string,
    base64Image: string,
    mimeType: string,
    options: GenerationOptions,
    modelType?: string,
    chaosLevel: number = 3, // Add Chaos Level Parameter
    backImage?: UploadedImage | null,
    baseUrl?: string,
    preferredModel?: string
): Promise<UGCConcept> => {
  try {
    const recentPicks = new Set<string>();
    
    let specificPrompt = "";
    let negativePrompt = RAW_NEGATIVE_PROMPT;
    let selectedLocationDesc = "";
    let regenLock: ConceptLockLabel | undefined;
    
    const videoChaosLevel = Math.min(chaosLevel, 3);
    let videoArtifacts = pickWeightedRandom(POOL_VIDEO_ARTIFACTS, videoChaosLevel);

    if (modelType) {
        const lowerType = modelType.toLowerCase();
        const isProductOnly = lowerType.includes('review') || lowerType.includes('hands');
        const isFacelessBody = lowerType.includes('faceless') || lowerType.includes('body only');
        const coreCameraAngle = pickWeightedRandom(getCameraAnglePool(isFacelessBody, !!backImage), chaosLevel, true, recentPicks);
        const voicePersona = getVoicePersonaPrompt(options.narrationStyle || 'monolog');

        if (isProductOnly) {
             const hand = pickWeightedRandom(getHandPoolForModel(modelType || ""), chaosLevel, true, recentPicks);
             const location = pickWeightedRandom(POOL_HAND_LOCATION, chaosLevel, true, recentPicks);
             const activity = pickConditioned(getHandActivityPool(options.isWearable), chaosLevel, recentPicks, location);
             const flaw = pickConditioned(POOL_HAND_IMPERFECTION, chaosLevel, recentPicks, location);
             selectedLocationDesc = `${location.name} ${location.desc}`;
             regenLock = { look: hand.label, location: location.name, activity: activity.label, hasBackImage: !!backImage };

             specificPrompt = `
             MODE: Product Realism Regeneration.
             
             >>> STRICT VISUAL LOCK (FROM SYSTEM) <<<
             YOU MUST USE THESE EXACT VISUALS FOR ALL SCENES (DO NOT INVENT NEW ONES):
             - Hand: ${hand.label}
             - Location & Environment: ${location.name} (${location.desc})
             - Lighting: ${location.lighting || 'Natural Ambient Light'}
             - Activity: ${activity.label}
             - Flaw: ${flaw.label}
             - Camera Angle: ${coreCameraAngle.label}
             - Video Artifact: ${videoArtifacts.label}
             - Camera: Choose a suitable camera motion for each scene.
             No Faces. No Full Body.

             >>> YOUR JOB (COPYWRITING, SCENE BREAKDOWN & STRATEGY) <<<
             - Tulis 'title': Judul konsep yang singkat, catchy, dan relevan (Bahasa Indonesia).
             - Tulis 'strategy': PENJELASAN SINGKAT per konsep (Bahasa Indonesia, 1-2 kalimat padat menjelaskan angle marketing).
             - Untuk setiap scene:
               * Tulis 'title': Judul scene singkat (Bahasa Indonesia).
               * Tulis 'description': PENJELASAN SINGKAT visual scene (Bahasa Indonesia, 1-2 kalimat ringkas apa yang terjadi di layar).
               * Tulis 'textOverlay': Teks hook ringkas di layar (Bahasa Indonesia).
               * Tulis 'narration': Naskah narasi/voiceover singkat & natural (Bahasa Indonesia).
               * Tulis 'voice_direction': Arahan intonasi dan gaya vokal membaca narasi.
               * Isi 'visual_logic' (in ENGLISH) dengan breakdown visual terkunci di atas.
               * Isi 'video_logic' (in ENGLISH) dengan breakdown motion terkunci di atas:
                 - subject_movement: Fluid natural product interaction and motion in English.

             CRITICAL PRODUCT RULE:
             The user's PRODUCT is the absolute priority. Focus entirely on the texture, details, and material of the product. The product should be held, touched, or placed in the scene. DO NOT put the product on a human body. DO NOT describe a person wearing the product.

             >>> AUDIO & NARRATION INSTRUCTIONS <<<
             ${voicePersona}
             - Tulis naskah narasi yang SANGAT SESUAI dengan gaya di atas.
             - Isi kolom 'voice_direction' dengan instruksi cara membaca (misal: "Nada tinggi, cepat", "Berbisik pelan").

             ${VIDEO_TRAINING_RULES}
             `;
        } else if (isFacelessBody) {
             negativePrompt += ` face, head, eyes, mouth, chin, jawline, ears, hair, makeup, smiling face, portrait, headshot, eye-level framing.`;
             const styleKey = mapModelToStyleKey(modelType);
             
             const { look: selectedFraming, location: selectedLocation } = pickLookAndLocation(getStylePool(styleKey, !!backImage), POOL_HUMAN_LOCATION, chaosLevel, recentPicks, 2);
             const selectedActivity = pickConditioned(getHumanActivityPool(options.isWearable ?? true, !!backImage, isFacelessBody), chaosLevel, recentPicks, selectedLocation);
             const selectedImperfection = pickConditioned(getHumanImperfectionPool({ styleKey, locationName: selectedLocation.name }), chaosLevel, recentPicks, selectedLocation);
             selectedLocationDesc = `${selectedLocation.name} ${selectedLocation.desc}`;
             regenLock = { look: selectedFraming.label, location: selectedLocation.name, activity: selectedActivity.label, hasBackImage: !!backImage };

             specificPrompt = `
             MODE: Faceless / Body Only Outfit Regeneration.
             BASE MODEL: ${modelType} (TARGET FRAMING: Neck-down crop only, frame starts below the neck at collarbone level, head and face completely outside the frame in every scene. Never describe hair, makeup, eyes, smile, or facial expression. Camera chest-level or waist-level, never eye-level. Focus on outfit drape, silhouette, and fabric motion)
             
             >>> STRICT VISUAL LOCK (FROM SYSTEM) <<<
             YOU MUST USE THESE EXACT VISUALS FOR ALL SCENES (DO NOT INVENT NEW ONES):
             - Framing: ${selectedFraming.label}
             - Location & Environment: ${selectedLocation.name} (${selectedLocation.desc})
             - Lighting: ${selectedLocation.lighting || 'Natural Ambient Light'}
             - Activity: ${selectedActivity.label}
             - Imperfection: ${selectedImperfection.label}
             - Camera Angle: ${coreCameraAngle.label}
             - Video Artifact: ${videoArtifacts.label}
             - Camera: Chest-level or waist-level neck-down motion only, never eye-level.
             No Faces. No head, hair, makeup, eyes, smile, or facial expression in any scene text.
             
             >>> YOUR JOB (COPYWRITING, SCENE BREAKDOWN & STRATEGY) <<<
             - Tulis 'title': Judul konsep yang singkat, catchy, dan relevan (Bahasa Indonesia).
             - Tulis 'strategy': PENJELASAN SINGKAT per konsep (Bahasa Indonesia, 1-2 kalimat padat menjelaskan angle marketing).
             - Untuk setiap scene:
               * Tulis 'title': Judul scene singkat (Bahasa Indonesia).
               * Tulis 'description': PENJELASAN SINGKAT visual scene (Bahasa Indonesia, 1-2 kalimat ringkas apa yang terjadi di layar).
               * Tulis 'textOverlay': Teks hook ringkas di layar (Bahasa Indonesia).
               * Tulis 'narration': Naskah narasi/voiceover singkat & natural (Bahasa Indonesia).
               * Tulis 'voice_direction': Arahan intonasi dan gaya vokal membaca narasi.
               * Isi 'visual_logic' (in ENGLISH) dengan breakdown visual terkunci di atas.
               * Isi 'video_logic' (in ENGLISH) dengan breakdown motion terkunci di atas:
                 - subject_movement: Fluid, natural human kinetic motion with realistic fabric drape in English (strictly matching active_reference angle).

             CRITICAL OUTFIT RULE:
             The user's PRODUCT is the absolute priority. If the product is a piece of clothing, the model MUST wear it as their primary outfit. If the 'New Random Variation' suggests a conflicting outfit, you MUST adapt it. Do NOT cover the product. Instead, turn the conflicting item into an accessory (e.g., tied around the waist, draped over the shoulder, held in hand, or worn open/unbuttoned).

             >>> AUDIO & NARRATION INSTRUCTIONS <<<
             ${voicePersona}
             - Tulis naskah narasi yang SANGAT SESUAI dengan gaya di atas.
             - Isi kolom 'voice_direction' dengan instruksi cara membaca (misal: "Nada tinggi, cepat", "Berbisik pelan").

             ${VIDEO_TRAINING_RULES}
             `;
        } else {
             const styleKey = mapModelToStyleKey(modelType);

             const { look: selectedStyle, location: selectedLocation } = pickLookAndLocation(getStylePool(styleKey, !!backImage), POOL_HUMAN_LOCATION, chaosLevel, recentPicks, 2);
             const selectedActivity = pickConditioned(getHumanActivityPool(options.isWearable ?? true, !!backImage, isFacelessBody), chaosLevel, recentPicks, selectedLocation);
             const selectedImperfection = pickConditioned(getHumanImperfectionPool({ styleKey, locationName: selectedLocation.name }), chaosLevel, recentPicks, selectedLocation);
             selectedLocationDesc = `${selectedLocation.name} ${selectedLocation.desc}`;
             regenLock = { look: selectedStyle.label, location: selectedLocation.name, activity: selectedActivity.label, hasBackImage: !!backImage };

             specificPrompt = `
             MODE: Human Realism Regeneration.
             BASE MODEL: ${modelType}

             >>> STRICT VISUAL LOCK (FROM SYSTEM) <<<
             YOU MUST USE THESE EXACT VISUALS FOR ALL SCENES (DO NOT INVENT NEW ONES):
             - Look: ${selectedStyle.label}
             - Location & Environment: ${selectedLocation.name} (${selectedLocation.desc})
             - Lighting: ${selectedLocation.lighting || 'Natural Ambient Light'}
             - Activity: ${selectedActivity.label}
             - Imperfection: ${selectedImperfection.label}
             - Camera Angle: ${coreCameraAngle.label}
             - Video Artifact: ${videoArtifacts.label}
             - Camera: Choose a suitable camera motion for each scene.

             >>> YOUR JOB (COPYWRITING, SCENE BREAKDOWN & STRATEGY) <<<
             - Tulis 'title': Judul konsep yang singkat, catchy, dan relevan (Bahasa Indonesia).
             - Tulis 'strategy': PENJELASAN SINGKAT per konsep (Bahasa Indonesia, 1-2 kalimat padat menjelaskan angle marketing).
             - Untuk setiap scene:
               * Tulis 'title': Judul scene singkat (Bahasa Indonesia).
               * Tulis 'description': PENJELASAN SINGKAT visual scene (Bahasa Indonesia, 1-2 kalimat ringkas apa yang terjadi di layar).
               * Tulis 'textOverlay': Teks hook ringkas di layar (Bahasa Indonesia).
               * Tulis 'narration': Naskah narasi/voiceover singkat & natural (Bahasa Indonesia).
               * Tulis 'voice_direction': Arahan intonasi dan gaya vokal membaca narasi.
               * Isi 'visual_logic' (in ENGLISH) dengan breakdown visual terkunci di atas.
               * Isi 'video_logic' (in ENGLISH) dengan breakdown motion terkunci di atas:
                 - subject_movement: Fluid, natural human kinetic motion with realistic fabric drape in English (strictly matching active_reference angle).

             CRITICAL OUTFIT RULE:
             The user's PRODUCT is the absolute priority. If the product is a piece of clothing, the model MUST wear it as their primary outfit. If the 'New Random Variation' suggests a conflicting outfit, you MUST adapt it. Do NOT cover the product. Instead, turn the conflicting item into an accessory (e.g., tied around the waist, draped over the shoulder, held in hand, or worn open/unbuttoned).

             >>> AUDIO & NARRATION INSTRUCTIONS <<<
             ${voicePersona}
             - Tulis naskah narasi yang SANGAT SESUAI dengan gaya di atas.
             - Isi kolom 'voice_direction' dengan instruksi cara membaca (misal: "Nada tinggi, cepat", "Berbisik pelan").

             ${VIDEO_TRAINING_RULES}
             `;
        }
    } else {
        specificPrompt = "Create a viral UGC concept.";
    }

    const parts: any[] = [
      { inlineData: { mimeType: mimeType, data: base64Image } }
    ];

    let backImageContext = "";
    if (backImage) {
        parts.push({ inlineData: { mimeType: backImage.mimeType, data: backImage.base64 } });
        backImageContext = `
        - PENTING (DUAL IMAGE REFERENCE): Gambar pertama tampak DEPAN ('front'), gambar kedua tampak BELAKANG ('back'). Kedua sisi terreferensi; scene belakang terpisah diizinkan dan wajib sesuai kuota SCENE MATRIX, tanpa berbalik.
        - ANALYZE DESAIN: isi 'product_design' (front_design + back_design, teks garment terbaca ditranskrip persis, abaikan watermark/UI/latar, jangan mengarang kata yang tidak terbaca).
        - Isi 'active_reference' PERSIS mengikuti side matriks tiap scene ('front'/'back'). Dilarang putaran 180°/360° di scene mana pun dan sisi tanpa referensi; scene depan tetap depan, scene belakang tetap belakang.
        `;
    }

    // Artefak regenerate difilter per area lokasi terundi; label di
    // specificPrompt diganti bila artefak awal tidak cocok area.
    if (selectedLocationDesc && !artifactOkForArea(videoArtifacts.label, areaKeyFor(selectedLocationDesc))) {
        const replacement = pickVideoArtifact(selectedLocationDesc, videoChaosLevel, recentPicks);
        specificPrompt = specificPrompt.split(videoArtifacts.label).join(replacement.label);
        videoArtifacts = replacement;
    }
    let regenProfile: ProductDesign = { hasBackImage: !!backImage, category: 'unknown' };
    try {
        regenProfile = await scanProductDesign(apiKey, base64Image, mimeType, backImage, baseUrl, preferredModel);
    } catch (e) { console.error('Product profile scan gagal, kategori unknown:', e); }
    const regenScenePlans = sampleSceneMatrix({
        sceneCount: options.sceneCount, chaosLevel, locationDesc: selectedLocationDesc,
        isFaceless: !!modelType && isFacelessModel(modelType),
        isHijab: !!modelType && /hijab/i.test(modelType),
        isHandsOnly: !!modelType && /hands|review/i.test(modelType), recentPicks, lookDesc: regenLock.look,
        hasBackImage: !!backImage, category: regenProfile.category || 'unknown',
    });
    const requestContents = {
      parts: [
        ...parts,
        {
          text: `Create ONE unique UGC video concept. ${options.sceneCount} Scenes.
          ${backImageContext}
          ${specificPrompt}
          ${sceneMatrixPromptBlock(regenScenePlans)}
          ${negativePrompt}
          Provide EXACTLY 5 relevant hashtags WITHOUT the '#' symbol (e.g. ["ootd", "outfitinspo", "tiktokfashion", "style", "racuntiktok"]).

          OUTPUT FORMAT (STRICT RAW JSON ONLY):
          {
            "title": "Judul Konsep Singkat & Menarik (Bahasa Indonesia)",
            "product_design": { "front_design": "Black tee, small white text 'EXACT FRONT WORDS' on the chest", "back_design": "Large white text 'EXACT BACK WORDS' centered on the back" },
            "strategy": "Penjelasan singkat strategi & angle marketing (Bahasa Indonesia, 1-2 kalimat)",
            "viralCaption": "Caption media sosial yang engaging",
            "hashtags": ["tag1", "tag2", "tag3", "tag4", "tag5"],
            "scenes": [
              {
                "title": "Judul Scene (Bahasa Indonesia)",
                "description": "Penjelasan singkat visual scene (Bahasa Indonesia, 1-2 kalimat)",
                "textOverlay": "Teks singkat di layar video",
                "narration": "Naskah narasi/voiceover singkat",
                "voice_direction": "Instruksi intonasi vokal",
                "active_reference": "front",
                "visual_logic": {
                  "subject_desc": "Detailed visual description of subject in English matching the locked look",
                  "action_pose": "Exact action in English",
                  "product_placement": "Product placement in English",
                  "lighting_atmosphere": "Lighting instruction in English",
                  "camera_angle": "Camera angle in English"
                },
                "video_logic": {
                  "subject_movement": "Fluid human kinetic movement in English with fabric drape and perspective lock",
                  "scene_atmosphere": "Scene atmosphere in English",
                  "micro_story": "Short emotional context in English",
                  "camera_motion": "Camera motion in English",
                  "product_placement": "Product stability description in English",
                  "engine_safety_rules": "Safety rules in English"
                }
              }
            ]
          }
          Output strict RAW JSON ONLY. Must start with '{' and end with '}'. No markdown or conversational text.`
        }
      ],
    };

    const response: GenerateContentResponse = await executeWithKeyPool(apiKey, async (ai, model) => {
      return await ai.models.generateContent({
        model: model,
        contents: requestContents,
        config: {
          responseMimeType: "application/json",
          responseSchema: singleConceptSchema,
        },
      });
    }, { baseUrl, preferredModel });

    const parsed = safeJsonParse(response.text || "{}");
    const concept = (parsed.concepts && Array.isArray(parsed.concepts) && parsed.concepts[0]) ? parsed.concepts[0] : parsed;
    let regenDesign = mergeProductDesign(regenProfile, pickBestProductDesign([concept], !!backImage));
    if (designTextMissing(regenDesign) && !regenProfile.front && !regenProfile.back) {
        try {
            regenDesign = mergeProductDesign(regenDesign,
                await scanProductDesign(apiKey, base64Image, mimeType, backImage, baseUrl, preferredModel));
        } catch (e) { console.error('Design scan gagal, pakai desain konsep:', e); }
    }
    return processConcept(concept, options, videoArtifacts.label, selectedLocationDesc, videoChaosLevel, modelType, regenLock, regenScenePlans, regenDesign);

  } catch (error) {
    throw error;
  }
};

export const generateEditedImage = async (
    apiKey: string,
    base64Image: string,
    mimeType: string,
    prompt: string,
    references?: { talent?: UploadedImage; background?: UploadedImage },
    baseUrl?: string,
    preferredModel?: string
): Promise<string> => {
    try {
        const parts: any[] = [{ inlineData: { mimeType, data: base64Image } }];

        let systemContext = `ROLE: Photo Retoucher. Composite Product into scene.
        PROMPT: ${prompt}
        STYLE: ${HYPER_REALISM_BASE}`;

        if (references?.background) {
            parts.push({ inlineData: { mimeType: references.background.mimeType, data: references.background.base64 } });
            systemContext += `\nRef Background provided.`;
        }
        if (references?.talent) {
             parts.push({ inlineData: { mimeType: references.talent.mimeType, data: references.talent.base64 } });
             systemContext += `\nRef Talent provided.`;
        }
        parts.push({ text: systemContext });

        return await executeWithKeyPool(apiKey, async (ai, model) => {
            const response = await ai.models.generateContent({
                model: model,
                contents: { parts },
            });

            const part = response.candidates?.[0]?.content?.parts?.find(p => p.inlineData);
            if (part?.inlineData?.data) return part.inlineData.data;
            throw new Error("No image generated");
        }, { baseUrl, preferredModel, isImageGeneration: true });
    } catch (error: any) {
        if (error?.status === 429 || error?.message?.includes('429')) {
            throw new Error("RATE_LIMIT");
        }
        throw error;
    }
};

export const generateSpeech = async (
    apiKey: string,
    text: string,
    config: any,
    baseUrl?: string,
    preferredModel?: string
): Promise<string> => {
    try {
        const isMulti = !!config.voiceName2;
        let speechConfig: any = { voiceConfig: { prebuiltVoiceConfig: { voiceName: config.voiceName1 } } };

        if (isMulti) {
             speechConfig = {
                multiSpeakerVoiceConfig: {
                    speakerVoiceConfigs: [
                        { speaker: 'Speaker A', voiceConfig: { prebuiltVoiceConfig: { voiceName: config.voiceName1 } } },
                        { speaker: 'Speaker B', voiceConfig: { prebuiltVoiceConfig: { voiceName: config.voiceName2 } } }
                    ]
                }
             };
        }

        // Sanitize text: normalize newlines to prevent unnatural multi-second pauses in Gemini TTS
        let sanitizedText = text;
        if (!isMulti) {
            sanitizedText = sanitizedText
                .replace(/\r\n/g, '\n')
                .replace(/\n{2,}/g, '. ')
                .replace(/\n/g, ', ')
                .replace(/\s+/g, ' ')
                .trim();
        } else {
            // Keep dialogue speaker turns intact while collapsing internal blank lines
            sanitizedText = sanitizedText
                .replace(/\r\n/g, '\n')
                .split('\n')
                .map(line => line.trim())
                .filter(Boolean)
                .join('\n');
        }

        let promptText = sanitizedText;
        if (config.style === 'asmr') {
            promptText = `<speak><prosody volume="soft" pitch="low" rate="medium">${sanitizedText.replace(/[<>&]/g, '')}</prosody></speak>`;
        } else if (config.style === 'hype') {
            promptText = `<speak><prosody volume="loud" pitch="high" rate="fast">${sanitizedText.replace(/[<>&]/g, '')}</prosody></speak>`;
        }

        const base64PCM = await executeWithKeyPool(apiKey, async (ai, model) => {
            const response = await ai.models.generateContent({
                model: model,
                contents: [{ parts: [{ text: promptText }] }],
                config: { responseModalities: ["AUDIO"] as any, speechConfig },
            });

            const candidate = response.candidates?.[0];
            if (candidate?.finishReason === 'SAFETY') {
                throw new Error("Audio diblokir oleh filter keamanan (Safety Filter). Coba ubah teks Anda.");
            } else if (candidate?.finishReason === 'OTHER') {
                throw new Error("Gagal memproses audio (Internal Model Error). Coba ubah atau perpendek teks Anda.");
            }

            const pcm = candidate?.content?.parts?.[0]?.inlineData?.data;
            if (!pcm) {
                console.error("No audio returned. Full response:", JSON.stringify(response, null, 2));
                throw new Error(`Tidak ada audio yang dihasilkan oleh model. (Finish Reason: ${candidate?.finishReason || 'Unknown'})`);
            }
            return pcm;
        }, { baseUrl, preferredModel, isAudioGeneration: true });

        let pcmBytes = base64ToUint8Array(base64PCM);

        // Ensure 16-bit word alignment (even byte count)
        if (pcmBytes.length % 2 !== 0) {
            pcmBytes = pcmBytes.subarray(0, pcmBytes.length - 1);
        }

        // Apply smooth linear fade-out over last 480 samples (~20ms at 24kHz) to eliminate ending click/kresek
        const sampleCount = Math.floor(pcmBytes.length / 2);
        const fadeLength = Math.min(480, sampleCount);
        if (fadeLength > 0) {
            const dataView = new DataView(pcmBytes.buffer, pcmBytes.byteOffset, pcmBytes.byteLength);
            for (let i = 0; i < fadeLength; i++) {
                const sampleIndex = sampleCount - fadeLength + i;
                const byteOffset = sampleIndex * 2;
                const currentVal = dataView.getInt16(byteOffset, true);
                const factor = (fadeLength - 1 - i) / fadeLength;
                dataView.setInt16(byteOffset, Math.round(currentVal * factor), true);
            }
        }

        const sampleRate = config.sampleRate || 24000;
        // Pad 100ms of clean silence (zero-padding) at the end to prevent abrupt decoder cutoff
        const silenceSamples = Math.floor(sampleRate * 0.1);
        const silenceBytes = new Uint8Array(silenceSamples * 2);
        const cleanPcmBytes = new Uint8Array(pcmBytes.length + silenceBytes.length);
        cleanPcmBytes.set(pcmBytes, 0);
        cleanPcmBytes.set(silenceBytes, pcmBytes.length);

        const wavBytes = addWavHeader(cleanPcmBytes, sampleRate, 1);
        const base64Wav = uint8ArrayToBase64(wavBytes);

        return `data:audio/wav;base64,${base64Wav}`;
    } catch (e) { throw e; }
}