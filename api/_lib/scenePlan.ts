// ScenePlan: matriks diversitas per scene + micro-sequence video 10 detik.
// Keputusan Tzep: 4 beat semua chaos; foto = momen pendamping berkorelasi
// SEBELUM aksi tujuan video (produk jelas, aksi tujuan belum dimulai);
// spot antar-scene boleh beda asal berdekatan & terkorelasi satu area.

export interface BeatPlan { time: string; role: string; action: string; camera: string; product: string }
export interface ScenePlan {
  index: number; family: string; spot: string; photoSpot: string;
  shot: string; composition: string; camera: string;
  photoAction: string; targetAction: string; beats: BeatPlan[];
  chain: string; prop: string; fabric: string; label: string;
}

const combo = (a: string[], b: string[], joiner = ', '): string[] =>
  a.flatMap(x => b.map(y => `${x}${joiner}${y}`));

// --- Pool beat (target rencana: masuk 60, reveal 70, detail 50, penutup 60)
const ENTER_A = ['steps into frame mid-stride', 'pushes through the doorway toward camera', 'slides into frame from the left', 'walks in from the right edge', 'drops into the seat beside the spot', 'comes down the last steps', 'leans in from behind a foreground prop', 'crosses the frame then stops short', 'backs into frame then turns three-quarter', 'hops off the curb into frame', 'emerges from the crowd gap', 'swings around the corner post'];
const ENTER_B = ['hem swinging with the stride', 'product catching the first flash', 'shoulders loose, candid energy', 'one hand already brushing the fabric', 'gaze off-camera, caught mid-moment'];
export const POOL_BEAT_ENTER = combo(ENTER_A, ENTER_B); // 60

const REVEAL_A = ['both hands pull the hem down then release', 'one hand sweeps across the chest print', 'unzips halfway then zips back up', 'tugs the sleeve cuff over the knuckles', 'pinches the fabric and lets it snap back', 'turns three-quarter showing the drape', 'lifts the collar edge then lets it fall', 'smooths the front panel with a flat palm', 'hooks thumbs in pockets, chest forward', 'shakes the garment once so it settles'];
const REVEAL_B = ['product centered and sharp', 'print fully readable for a beat', 'fabric drape doing the talking', 'logo clear of hands and straps', 'silhouette edgy against the spot', 'texture catching the ambient light', 'fit shown without posing'];
export const POOL_BEAT_REVEAL = combo(REVEAL_A, REVEAL_B); // 70

const DETAIL_A = ['fingertips trace the print edge', 'camera pushes to the seam stitching', 'cuff texture fills the lower frame', 'hem weight swings in close view', 'zipper teeth glint as it moves', 'fabric creases fold and release', 'sleeve drape over the wrist in macro', 'collar ribbing texture in sharp focus', 'side seam line leads the eye down', 'print ink texture under harsh flash'];
const DETAIL_B = ['while the walk continues', 'with handheld micro-shake', 'product still the hero', 'background melting into bokeh', 'candid, not a studio macro'];
export const POOL_BEAT_DETAIL = combo(DETAIL_A, DETAIL_B); // 50

const CLOSE_A = ['drops onto the curb laughing', 'leans too close into the lens grinning', 'fixes hair with both hands, product still centered', 'throws a casual peace sign past the chest', 'checks the phone then looks up caught', 'sips the iced drink, straw near the print', 'adjusts the cap brim with one hand', 'covers a laugh with the sleeve cuff', 'points at the print then at camera', 'shrugs with palms up, candid freeze', 'tucks hair behind the ear smiling', 'waves off-camera mid-laugh'];
const CLOSE_B = ['flash blowout, raw snapshot', 'motion blur on the hands only', 'product readable through the gesture', 'edgy candid freeze', 'loop-ready back to the entry pose'];
export const POOL_BEAT_CLOSING = combo(CLOSE_A, CLOSE_B); // 60

// --- Rantai aksi siap pakai (40)
export const POOL_CHAIN = combo(
  ['enter the spot', 'arrive at the counter edge', 'step off the curb', 'come through the doorway', 'slide along the bench', 'cross the aisle', 'descend the steps', 'lean off the wall'],
  ['reveal the product to camera', 'flash the print with a hem tug', 'turn three-quarter for the drape', 'touch the logo then drop the hand', 'let the fabric settle in flash light'],
  ' -> '); // 40

// --- Spot berdekatan per area (10 area x 12 = 120)
const SPOT_AREAS: Record<string, string[]> = {
  street: ['curb edge by the parked motorbikes', 'under the street lamp pool of light', 'beside the shuttered shopfront', 'on the zebra crossing corner', 'against the graffiti wall end', 'by the food cart steam', 'at the alley mouth', 'next to the bus stop pole', 'on the cracked sidewalk tiles', 'under the shop awning drip line', 'beside the stacked crates', 'at the parking row gap'],
  cafe: ['window seat with street behind', 'counter edge near the menu board', 'corner table under the pendant lamp', 'doorway threshold of the cafe', 'beside the pastry display glass', 'stool row facing the street', 'near the neon sign reflection', 'by the stacked chairs', 'under the hanging plants', 'at the takeaway pickup shelf', 'beside the chalkboard menu', 'window reflection double frame'],
  minimarket: ['drinks fridge door glow', 'snack aisle end cap', 'checkout queue side', 'entrance mat with door chime', 'instant noodle shelf row', 'freezer chest edge', 'promo stand corner', 'window poster backdrop', 'coffee machine corner', 'parking line outside the glass', 'basket stack beside the door', 'bright aisle vanishing point'],
  campus: ['stairwell landing window', 'corridor pillar shadow', 'canteen bench end', 'library steps edge', 'classroom doorway frame', 'notice board wall', 'courtyard tree shade', 'bike rack row', 'lecture hall side door', 'vending machine glow', 'open field fence line', 'shuttle stop bench'],
  transit: ['platform yellow line edge', 'train door window reflection', 'station stair mid-landing', 'ticket gate side', 'bench row under the sign', 'pillar with route map', 'escalator side glass', 'waiting area window light', 'footbridge railing', 'exit tunnel mouth', 'vending corner of the station', 'platform end open sky'],
  home: ['bedroom door frame', 'desk chair spun sideways', 'window curtain light edge', 'kitchen counter corner', 'balcony railing view', 'sofa arm perch', 'wardrobe mirror side', 'staircase bottom step', 'laundry rack backdrop', 'floor cushion corner', 'bookshelf aisle gap', 'front porch step'],
  market: ['stall awning shade edge', 'produce crate stack side', 'narrow aisle passing point', 'hanging lamp row', 'scale counter corner', 'plastic stool cluster', 'tarpaulin color backdrop', 'ice box beside the stall', 'alley between stalls', 'motorbike parking fringe', 'banner pole base', 'wet concrete reflection patch'],
  mall: ['escalator landing glass', 'storefront window glow', 'food court table edge', 'atrium railing overlook', 'elevator lobby mirror', 'promo booth corner', 'cinema poster wall', 'parking basement pillar', 'skylight pool on tiles', 'bench by the fountain', 'fitting room corridor mouth', 'rooftop garden door'],
  gym: ['rack row aisle', 'mirror wall side angle', 'bench press end', 'treadmill window line', 'locker corridor corner', 'mat area edge', 'cable machine frame', 'water station side', 'entrance turnstile', 'stretching corner light', 'dumbbell rack foreground', 'studio door glass'],
  nature: ['mangrove boardwalk rail', 'beach rock perch', 'park bench under banyan shade', 'riverbank stone step', 'hill viewpoint fence', 'bamboo grove gap', 'waterfall mist edge', 'rice field path bund', 'lake pier end', 'forest trail bend', 'sunset field fence', 'garden stone lantern side'],
};
export const POOL_SPOT = Object.values(SPOT_AREAS).flat(); // 120

// --- Shot & komposisi (40), kamera bermotivasi (60)
export const POOL_SHOT = combo(
  ['wide full shot', 'medium shot', 'medium close shot', 'detail close shot', 'low wide shot', 'high candid shot', 'over-shoulder-free three-quarter shot', 'waist-up shot'],
  ['subject left third, foreground prop blur', 'subject center, leading lines to product', 'subject right third, negative space left', 'subject low in frame, spot towering', 'tight crop, product fills center'],
  ', '); // 40
export const POOL_CAMERA_BEAT = combo(
  ['retreats two steps as subject enters', 'pushes in on the product then holds', 'tilts down following the hem', 'pans short with the turn', 'handheld bob pacing alongside', 'drops to waist level for the reveal', 'rises slightly for the closing freeze', 'arcs within the frontal 35 degree arc', 'holds still, micro-shake only', 'pulls back revealing the spot', 'slides sideways past a foreground prop', 'leans in close then settles'],
  ['motivated by the action', 'one direction change only', 'flash-synced stop', 'candid amateur timing', 'product stays centered'],
  ', '); // 60

// --- Interaksi properti (50), fabric physics (30), interupsi (40)
export const POOL_PROP = combo(
  ['holds an iced tea against the chest print', 'tosses a tote over the shoulder, strap clears the logo', 'balances a snack bag against the hem', 'swings a keychain past the pocket', 'lifts a helmet by the strap beside the torso', 'rests a phone against the sleeve', 'carries a paper bag low by the hip', 'spins a cap on one finger near the chest', 'holds sunglasses hooked on the collar', 'grips a water bottle at waist level'],
  ['condensation catching light', 'prop never covers the product', 'candid mid-gesture', 'edgy street styling', 'product remains the hero'],
  ', '); // 50
export const POOL_FABRIC = combo(
  ['hem lifts in passing wind then settles', 'hood bounces once per step', 'sleeve fabric ripples on the turn', 'front panel creases fold under gravity', 'collar edge flutters then rests', 'drape swings opposite the stride'],
  ['realistic gravity', 'no garment morphing', 'texture stays sharp', 'candid physics', 'print never warps'],
  ', '); // 30
export const POOL_INTERRUPTION = combo(
  ["a friend's hand steals a fry from the side", 'wind gusts the hem upward', 'a motorbike passes blurring the background', 'the door chime rings as someone enters', 'a flash from another phone pops', 'she almost trips then laughs it off', 'a cat crosses the lower frame', 'rain starts spotting the fabric'],
  ['focus returns to product within a second', 'candid chaos, product recentered', 'reaction sells the moment', 'edgy unscripted feel', 'no camera jump'],
  ', '); // 40

export const POOL_COUNTS = {
  enter: POOL_BEAT_ENTER.length, reveal: POOL_BEAT_REVEAL.length,
  detail: POOL_BEAT_DETAIL.length, closing: POOL_BEAT_CLOSING.length,
  chain: POOL_CHAIN.length, spot: POOL_SPOT.length, shot: POOL_SHOT.length,
  camera: POOL_CAMERA_BEAT.length, prop: POOL_PROP.length,
  fabric: POOL_FABRIC.length, interruption: POOL_INTERRUPTION.length,
};
export const POOL_TOTAL = Object.values(POOL_COUNTS).reduce((a, b) => a + b, 0);

const FACE_RE = /\b(face|head|chin|jawline|ears?|eyes?|mouth|lips?|teeth|smile|smiling|grin|laugh|hair|makeup|sunglasses|glasses|forehead|cheeks?|nose|portrait|headshot|selfie|expression|gaze|blink|cap|beanie)\b|eye[- ]level/i;
const HIJAB_RE = /\b(hair|neck|earrings?|cap|beanie)\b/i;
const shuffle = <T,>(arr: T[]): T[] => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
const pickDistinct = (pool: string[], n: number, recent: Set<string>): string[] => {
  const fresh = shuffle(pool.filter(p => !recent.has(p)));
  const rest = shuffle(pool.filter(p => recent.has(p)));
  const out = [...fresh, ...rest].slice(0, Math.max(n, 1));
  out.forEach(p => recent.add(p));
  return out;
};
const areaFor = (locationDesc: string): string[] => {
  const t = (locationDesc || '').toLowerCase();
  const rules: [RegExp, string][] = [
    [/minimarket|indomaret|alfamart|convenience/, 'minimarket'],
    [/cafe|coffee|kopi|warung kopi|angkringan/, 'cafe'],
    [/campus|kampus|university|sekolah|library/, 'campus'],
    [/station|stasiun|train|krl|mrt|platform|transit/, 'transit'],
    [/bedroom|kos|room|home|house|apartment|dapur|kitchen/, 'home'],
    [/market|pasar|stall/, 'market'],
    [/mall|atrium|food court/, 'mall'],
    [/gym|fitness|workout/, 'gym'],
    [/beach|park|forest|mangrove|nature|garden|field|river|lake/, 'nature'],
  ];
  for (const [re, key] of rules) if (re.test(t)) return SPOT_AREAS[key];
  return SPOT_AREAS.street;
};

export interface SceneMatrixOptions {
  sceneCount: number; chaosLevel: number; locationDesc: string;
  isFaceless?: boolean; isHijab?: boolean; isHandsOnly?: boolean;
  recentPicks?: Set<string>;
}

export const sampleSceneMatrix = (opts: SceneMatrixOptions): ScenePlan[] => {
  const n = Math.max(1, opts.sceneCount || 5);
  const recent = opts.recentPicks || new Set<string>();
  const clean = (pool: string[]) => pool.filter(p =>
    !(opts.isFaceless && FACE_RE.test(p)) && !(opts.isHijab && HIJAB_RE.test(p)));
  const spots = pickDistinct(areaFor(opts.locationDesc), n, recent);
  const shotsArc = ['wide full shot', 'medium shot', 'detail close shot', 'medium close shot', 'medium shot'];
  const shotPool = clean(POOL_SHOT);
  const shots = Array.from({ length: n }, (_, i) => {
    const want = shotsArc[i % shotsArc.length];
    const cands = shotPool.filter(s => s.startsWith(want) && !recent.has(s));
    const pick = cands.length ? cands[Math.floor(Math.random() * cands.length)]
      : pickDistinct(shotPool, 1, recent)[0];
    recent.add(pick); return pick;
  });
  const families = shuffle(['enter-walk', 'reveal-touch', 'detail-texture', 'prop-interaction', 'closing-reaction'])
    .concat(shuffle(['enter-walk', 'reveal-touch', 'detail-texture', 'prop-interaction', 'closing-reaction']))
    .slice(0, n);
  const enters = pickDistinct(clean(POOL_BEAT_ENTER), n, recent);
  const reveals = pickDistinct(clean(POOL_BEAT_REVEAL), n, recent);
  const details = pickDistinct(clean(POOL_BEAT_DETAIL), n, recent);
  const closings = pickDistinct(clean(POOL_BEAT_CLOSING), n, recent);
  const props = pickDistinct(clean(POOL_PROP), n, recent);
  const fabrics = pickDistinct(clean(POOL_FABRIC), n, recent);
  const chains = pickDistinct(clean(POOL_CHAIN), n, recent);
  const cameras = pickDistinct(clean(POOL_CAMERA_BEAT), n * 4, recent);
  const interruptions = pickDistinct(clean(POOL_INTERRUPTION), n, recent);
  const comps = ['subject left third', 'subject center', 'subject right third', 'subject low in frame', 'tight center crop'];

  return Array.from({ length: n }, (_, i) => {
    const target = families[i] === 'prop-interaction' ? props[i] : closings[i];
    const interrupt = opts.chaosLevel >= 4 ? ` Interruption: ${interruptions[i]}.` : '';
    const beats: BeatPlan[] = [
      { time: '0.0-2.0s', role: 'hook-enter', action: enters[i], camera: cameras[i * 4], product: 'product enters frame clearly, never covered' },
      { time: '2.0-4.5s', role: 'product-reveal', action: reveals[i], camera: cameras[i * 4 + 1], product: 'product is the hero, print and drape readable' },
      { time: '4.5-7.0s', role: 'detail-texture', action: `${details[i]}; ${fabrics[i]}${interrupt}`, camera: cameras[i * 4 + 2], product: 'fabric texture and product detail in focus' },
      { time: '7.0-10.0s', role: 'target-candid', action: target, camera: cameras[i * 4 + 3], product: 'product stays clearly visible through the target action' },
    ];
    // Foto pendamping: momen SEBELUM aksi tujuan, spot berdekatan, produk jelas.
    const photoAction = `candid companion still at a nearby spot, moments before the video target action begins: relaxed ${families[i].replace(/-/g, ' ')} energy, hands not yet performing the target action, product fully visible and unobstructed, stylish edgy candid`;
    return {
      index: i, family: families[i], spot: spots[i],
      photoSpot: spots[(i + 1) % spots.length] === spots[i] ? spots[i] : spots[(i + 1) % spots.length],
      shot: shots[i], composition: comps[i % comps.length], camera: cameras[i * 4 + 1],
      photoAction, targetAction: target, beats, chain: chains[i],
      prop: props[i], fabric: fabrics[i],
      label: `${spots[i].split(' ').slice(0, 4).join(' ')} · ${shots[i].split(',')[0]}`,
    };
  });
};

export const diversityScore = (plans: ScenePlan[]) => {
  const uniq = (f: (p: ScenePlan) => string) => new Set(plans.map(f)).size;
  const tuples = plans.map(p => `${p.family}|${p.spot}|${p.shot}`);
  return {
    scenes: plans.length,
    uniqueFamily: uniq(p => p.family), uniqueSpot: uniq(p => p.spot),
    uniqueShot: uniq(p => p.shot), uniqueTarget: uniq(p => p.targetAction),
    identicalPairs: tuples.length - new Set(tuples).size,
  };
};

export const sceneMatrixPromptBlock = (plans: ScenePlan[]): string => `
>>> SCENE MATRIX (DETERMINISTIC, PER SCENE - FOLLOW EXACTLY) <<<
Video tiap scene: 10 detik, 4 beat. Foto tiap scene: momen pendamping berkorelasi
SEBELUM aksi tujuan video, produk selalu terlihat jelas, aksi tujuan BELUM dimulai
di foto (mis. video menuju fix hair, foto jangan sudah fix hair).
Spot antar-scene berbeda tapi berdekatan dan terkorelasi dalam area yang sama.
${plans.map(p => `Scene ${p.index + 1}: family=${p.family}; video spot=${p.spot}; photo spot (nearby)=${p.photoSpot}; shot=${p.shot}; composition=${p.composition}; photo companion=${p.photoAction}; video target action (beat 4 only)=${p.targetAction}; beats: ${p.beats.map(b => `[${b.time} ${b.role}] ${b.action}`).join(' | ')}`).join('\n')}
Tulis description/visual_logic mengikuti foto pendamping scene itu, dan
video_logic.subject_movement merangkum 4 beat scene itu berurutan.`;
