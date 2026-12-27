// ScenePlan: matriks diversitas per scene + micro-sequence video 10 detik.
// Keputusan Tzep: 4 beat semua chaos; foto = momen pendamping berkorelasi
// SEBELUM aksi tujuan video (produk jelas, aksi tujuan belum dimulai);
// spot antar-scene boleh beda asal berdekatan & terkorelasi satu area.

export interface BeatPlan { time: string; role: string; action: string; camera: string; product: string }
// Sisi produk per scene. 'back' dan 'turn-reveal' HANYA bila foto belakang
// diupload (kedua sisi terreferensi); tanpa foto belakang semua 'front'.
export type SceneSide = 'front' | 'back' | 'turn-reveal';
export interface ScenePlan {
  index: number; family: string; spot: string; photoSpot: string; side: SceneSide;
  shot: string; composition: string; camera: string;
  photoAction: string; targetAction: string; beats: BeatPlan[]; area: string; photoLighting: string; videoLighting: string;
  chain: string; prop: string; fabric: string; label: string;
}

const combo = (a: string[], b: string[], joiner = ', '): string[] =>
  a.flatMap(x => b.map(y => `${x}${joiner}${y}`));

// --- Pool beat (masuk 60, reveal 70, detail 50, penutup 190)
const ENTER_A = ['steps into frame mid-stride', 'pushes through the doorway toward camera', 'slides into frame from the left', 'walks in from the right edge', 'drops into the seat beside the spot', 'comes down the last steps', 'leans in from behind a foreground prop', 'crosses the frame then stops short', 'steps in sideways then settles three-quarter facing camera', 'hops off the curb into frame', 'emerges from the crowd gap', 'swings around the corner post'];
const ENTER_B = ['hem swinging with the stride', 'product catching the first flash', 'shoulders loose, candid energy', 'one hand already brushing the fabric', 'gaze off-camera, caught mid-moment'];
export const POOL_BEAT_ENTER = combo(ENTER_A, ENTER_B); // 60

const REVEAL_A = ['both hands pull the hem down then release', 'one hand sweeps lightly across the product front exactly as in the reference', 'adjusts the product front opening only if present in the reference, otherwise smooths the front', 'tugs the sleeve cuff over the knuckles', 'pinches the fabric and lets it snap back', 'turns three-quarter showing the drape', 'lifts the upper edge then lets it fall', 'smooths the front panel with a flat palm', 'hands rest low at the sides, chest forward', 'shakes the garment once so it settles'];
const REVEAL_B = ['product centered and sharp', 'product front exactly as in the reference, fully readable for a beat', 'fabric drape doing the talking', 'product front clear of hands and straps', 'silhouette edgy against the spot', 'texture catching the ambient light', 'fit shown without posing'];
export const POOL_BEAT_REVEAL = combo(REVEAL_A, REVEAL_B); // 70

const DETAIL_A = ['fingertips trace the fabric edge', 'camera pushes to the seam stitching', 'cuff texture fills the lower frame', 'hem weight swings in close view', 'front surface texture catches light as it moves', 'fabric creases fold and release', 'sleeve drape over the wrist in macro', 'upper-edge fabric texture in sharp focus', 'side seam line leads the eye down', 'fabric surface texture under harsh flash'];
const DETAIL_B = ['while the walk continues', 'with handheld micro-shake', 'product still the hero', 'background melting into bokeh', 'candid, not a studio macro'];
export const POOL_BEAT_DETAIL = combo(DETAIL_A, DETAIL_B); // 50

const CLOSE_A = ['drops onto the curb laughing', 'leans too close into the lens grinning', 'fixes hair with both hands, product still centered', 'throws a casual peace sign past the chest', 'checks the phone then looks up caught', 'sips the iced drink held low beside the hip', 'adjusts the cap brim with one hand', 'covers a laugh with the sleeve cuff', 'points toward the product then at camera', 'shrugs with palms up, still moving candidly', 'tucks hair behind the ear smiling', 'waves off-camera mid-laugh',
  // Aksi penutup tambahan semantik berbeda & aman Faceless/Hijab (tanpa
  // wajah/rambut/aksesori) agar target bisa unik lintas 3 konsep.
  'bounces on both heels twice, product bouncing with the motion', 'does a tiny shoulder dance in place', 'snaps fingers to an imaginary beat beside the hip', 'stretches both arms overhead then drops them loose', 'fist-pumps the air once beside the shoulder', 'rolls both shoulders back confidently', 'side-steps in a quick shuffle then settles', 'sways hips to an imaginary beat, product swinging', 'claps hands low twice in rhythm', 'taps one heel side to side in rhythm', 'waves one hand overhead at someone off-camera', 'gives a thumbs-up toward camera beside the chest', 'does playful jazz hands low beside the hips', 'dips into a playful half-bow, product still centered', 'marches in place for two candid steps', 'leans side to side in a loose sway', 'twists shoulders three-quarter then returns front, drape swinging', 'shakes both shoulders loose with a bounce', 'steps back once then hops forward into frame', 'taps the product front twice with fingertips then drops the hand',
  'adjusts the sleeve cuff over the knuckles then shakes the hand loose', 'brushes dust off the product front lightly with one palm', 'pats the hem flat twice then steps sideways', 'rotates both wrists in a loose circle beside the hips', 'taps one foot twice then steps sideways candidly', 'lifts one knee in a playful step, product swinging'];
const CLOSE_B = ['flash blowout, raw snapshot', 'motion blur on the hands only', 'product readable through the gesture', 'edgy candid motion continuing to the last frame', 'loop-ready back to the entry pose'];
export const POOL_BEAT_CLOSING = combo(CLOSE_A, CLOSE_B); // 190

// --- Rantai aksi siap pakai (40)
export const POOL_CHAIN = combo(
  ['enter the spot', 'arrive beside the spot', 'step into the foreground', 'come through the nearby opening', 'slide along the edge of the spot', 'cross the foreground', 'move down toward the spot', 'lean off the nearby surface'],
  ['reveal the product to camera', 'reveal the product front with a hem tug', 'turn three-quarter for the drape', 'touch the fabric edge then drop the hand', 'let the fabric settle in flash light'],
  ' -> '); // 40

// --- Spot berdekatan per area (20 area, street 18, rooftop 16, total 250). Area diturunkan dari
// lokasi konsep terundi (areaKeyFor); spot WAJIB satu area dengan lokasi itu,
// bukan selalu street. Urutan spot = rute jalan kaki, tetangga indeks berdekatan.
const SPOT_AREAS: Record<string, string[]> = {
  street: ['curb edge by the parked motorbikes', 'under the street lamp pool of light', 'beside the shuttered shopfront', 'on the zebra crossing corner', 'against the graffiti wall end', 'by the food cart steam', 'alley entrance', 'next to the bus stop pole', 'on the cracked sidewalk tiles', 'under the shop awning drip line', 'beside the stacked crates', 'at the parking row gap', 'by the mural wall corner', 'under the pedestrian bridge shadow', 'beside the row of potted plants', 'at the minimarket frontage edge', 'by the traffic cone cluster', 'along the painted curb line'],
  cafe: ['window seat with street behind', 'counter edge near the menu board', 'corner table under the pendant lamp', 'doorway threshold of the cafe', 'beside the pastry display glass', 'stool row facing the street', 'near the neon sign reflection', 'by the stacked chairs', 'under the hanging plants', 'at the takeaway pickup shelf', 'beside the chalkboard menu', 'window reflection double frame'],
  minimarket: ['drinks fridge door glow', 'snack aisle end cap', 'checkout queue side', 'entrance mat with door chime', 'instant noodle shelf row', 'freezer chest edge', 'promo stand corner', 'window poster backdrop', 'coffee machine corner', 'parking line outside the glass', 'basket stack beside the door', 'bright aisle vanishing point'],
  campus: ['stairwell landing window', 'corridor pillar shadow', 'classroom doorway frame', 'notice board wall', 'library steps edge', 'canteen bench end', 'courtyard tree shade', 'vending machine glow', 'lecture hall side door', 'shuttle stop bench', 'bike rack row', 'open field fence line'],
  transit: ['platform yellow line edge', 'train door window reflection', 'station stair mid-landing', 'ticket gate side', 'bench row under the sign', 'pillar with route map', 'escalator side glass', 'waiting area window light', 'footbridge railing', 'exit tunnel entrance', 'vending corner of the station', 'platform end open sky'],
  home: ['bedroom door frame', 'wardrobe mirror side', 'bookshelf aisle gap', 'desk chair spun sideways', 'window curtain light edge', 'balcony railing view', 'sofa arm perch', 'floor cushion corner', 'kitchen counter corner', 'laundry rack backdrop', 'staircase bottom step', 'front porch step'],
  market: ['stall awning shade edge', 'produce crate stack side', 'narrow aisle passing point', 'hanging lamp row', 'scale counter corner', 'plastic stool cluster', 'tarpaulin color backdrop', 'ice box beside the stall', 'alley between stalls', 'motorbike parking fringe', 'banner pole base', 'wet concrete reflection patch'],
  mall: ['escalator landing glass', 'storefront window glow', 'food court table edge', 'atrium railing overlook', 'elevator lobby mirror', 'promo booth corner', 'cinema poster wall', 'parking basement pillar', 'skylight pool on tiles', 'bench by the fountain', 'fitting room corridor entrance', 'rooftop garden door'],
  gym: ['rack row aisle', 'mirror wall side angle', 'bench press end', 'treadmill window line', 'locker corridor corner', 'mat area edge', 'cable machine frame', 'water station side', 'entrance turnstile', 'stretching corner light', 'dumbbell rack foreground', 'studio door glass'],
  nature: ['mangrove boardwalk rail', 'beach rock perch', 'park bench under banyan shade', 'riverbank stone step', 'hill viewpoint fence', 'bamboo grove gap', 'waterfall mist edge', 'rice field path bund', 'lake pier end', 'forest trail bend', 'sunset field fence', 'garden stone lantern side'],
  laundry: ['laundromat entrance glass door', 'payment kiosk side', 'plastic basket stack', 'washer row drum doors', 'detergent vending corner', 'folding counter edge', 'dryer wall warm vent', 'waiting bench row', 'front window seat glass', 'tile floor reflection patch', 'lost-and-found shelf', 'laundry bag pile corner'],
  coastal: ['promenade palm shade', 'pier entrance gate', 'mooring post row', 'harbor railing overlook', 'wooden pier plank stretch', 'boat rope coil side', 'canal stone embankment', 'beach rock perch', 'lifeguard tower base', 'seaside bench row', 'sunset viewpoint fence', 'harbor lamp pool of light'],
  rooftop: ['rooftop stair door threshold', 'railing skyline overlook', 'water tank shadow side', 'drying rack terrace line', 'ledge seating edge', 'planter box corner', 'string light pole', 'glass balustrade corner', 'outdoor sofa terrace edge', 'pool deck lounger row', 'infinity pool glass edge', 'pergola shade frame', 'terrace bar ledge side', 'skyline bench row', 'city view corner', 'rooftop garden path'],
  venue: ['venue entrance queue barrier', 'ticket gate side', 'poster wall lightbox', 'arcade cabinet row glow', 'stage barrier front row', 'amplifier stack side', 'dance floor edge', 'booth seating corner', 'neon sign backdrop', 'photobox curtain entrance', 'bowling lane approach', 'foyer staircase landing'],
  studio: ['studio door glass', 'gallery white wall bench', 'craft workbench edge', 'shelving aisle gap', 'fitting curtain entrance', 'mirror frame side', 'display table corner', 'record shelf row', 'pottery wheel side', 'flower plinth row', 'warehouse rack aisle', 'skylight pool on floor'],
  workshop: ['open garage doorway daylight', 'cafe racer display side', 'wrench rack wall', 'motorcycle workbench edge', 'tool cabinet corner', 'leather saddle display stand', 'chrome parts shelf row', 'coffee counter beside the workshop window', 'cafe stool row by the garage glass', 'pendant lamp table corner', 'helmet shelf row', 'tire stack beside the roller door'],
  airport: ['departure hall glass wall', 'check-in counter row side', 'luggage carousel edge', 'boarding gate seating row', 'terminal pillar with flight board', 'security queue barrier side', 'duty-free storefront glow', 'arrival hall railing', 'terminal escalator glass', 'passport control counter side', 'waiting bench by the window', 'baggage trolley row'],
  parking: ['basement parking pillar', 'concrete ramp edge', 'parked car row gap', 'fluorescent tube pool of light', 'painted parking line corner', 'ventilation duct shadow', 'ticket machine side', 'concrete wall pipe run', 'stairwell door of the basement', 'motorbike parking row end', 'speed bump crossing point', 'exit sign glow corner'],
  library: ['bookshelf stack aisle', 'reading table lamp row', 'window seat between stacks', 'catalog shelf end', 'quiet corner carrel', 'staircase between floors', 'book return counter side', 'tall shelf ladder side', 'reading amphitheater step', 'archive shelf gap', 'study table partition edge', 'library entrance glass door'],
  interior: ['doorway threshold frame', 'mirror wall edge', 'window light corner', 'seat edge by the wall', 'curtain backdrop side', 'desk corner glow', 'wardrobe door side', 'sofa arm perch', 'floor cushion corner', 'balcony door glass', 'hallway pillar shadow', 'staircase bottom step'],
};
export const POOL_SPOT = Object.values(SPOT_AREAS).flat(); // 250

// --- Shot & komposisi (56), kamera bermotivasi (60)
export const POOL_SHOT = combo(
  ['wide full shot', 'medium shot', 'medium close shot', 'detail close shot', 'low wide shot', 'high candid shot', 'over-shoulder-free three-quarter shot', 'waist-up shot'],
  ['subject left third, foreground prop blur', 'subject center, leading lines to product', 'subject right third, negative space left', 'subject low in frame, spot towering', 'tight crop, product fills center', 'off-center subject, spot depth behind', 'subject left third, leading lines to product'],
  ', '); // 56
export const POOL_CAMERA_BEAT = combo(
  ['retreats two steps as subject enters', 'pushes in on the product then holds', 'tilts down following the hem', 'pans short with the turn', 'handheld bob pacing alongside', 'drops to waist level for the reveal', 'rises slightly through the closing action', 'arcs within the frontal 35 degree arc', 'holds still, micro-shake only', 'pulls back revealing the spot', 'slides sideways past a foreground prop', 'leans in close then settles'],
  ['motivated by the action', 'one direction change only', 'flash-synced stop', 'candid amateur timing', 'product stays centered'],
  ', '); // 60

// --- Interaksi properti (60), fabric physics (30), interupsi (40)
export const POOL_PROP = combo(
  ['holds an iced tea low beside the hip, away from the product front', 'tosses a tote over one shoulder with the strap routed beside, never across, the product front', 'balances a snack bag low beside the hip, clear of the product', 'swings a keychain low beside the hip', 'lifts a helmet by the strap beside the torso', 'holds a phone low beside the hip', 'carries a paper bag low by the hip', 'spins a cap on one finger low beside the hip', 'holds sunglasses low in one hand beside the hip', 'grips a water bottle at waist level', 'holds a notebook low beside the hip, clear of the product', 'swings a lanyard low beside the hip, away from the product front'],
  ['condensation catching light', 'prop never covers the product', 'candid mid-gesture', 'edgy street styling', 'product remains the hero'],
  ', '); // 50
export const POOL_FABRIC = combo(
  ['hem lifts in passing wind then settles', 'upper fabric bounces once per step, hood only if present in the reference', 'sleeve fabric ripples on the turn', 'front panel creases fold under gravity', 'upper edge flutters then rests', 'drape swings opposite the stride'],
  ['realistic gravity', 'no garment morphing', 'texture stays sharp', 'candid physics', 'product surface never warps or gains invented details'],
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
// Pemetaan lokasi konsep -> area spot. Urutan spesifik-ke-umum: lokasi
// bernama khas (laundromat, pier, rooftop cafe, minimarket curb) harus menang
// atas kata umum di deskripsinya (cafe, curb, street). Tanpa kata kunci
// eksplisit, fallback area terdekat = street (area publik generik).
const AREA_RULES: [RegExp, string][] = [
  [/parking lot|basement parking|parking basement|parkiran|parking garage/, 'parking'],
  [/library|perpustakaan|reading amphitheater|bookshelf stacks/, 'library'],
  [/airport|bandara|boarding pass|luggage carousel|passport control|departure terminal|terminal glass/, 'airport'],
  [/laundromat|laundry/, 'laundry'],
  [/minimarket|indomaret|alfamart|convenience store|supermarket/, 'minimarket'],
  [/pier|harbor|seaside|promenade|canal|coastal|pantjokan|pik 2/, 'coastal'],
  [/rooftop|infinity pool|pool deck|drying rack terrace/, 'rooftop'],
  [/motorcycle workshop|workshop (cafe|coffee)|bengkel( motor)?|garage cafe|custom (bike|motorcycle)|cafe racer (workshop|garage|cafe)/, 'workshop'],
  [/concert|club bathroom|arcade|bowling|cinema|bioskop|\bgig\b|festival ground|photobox|photobooth|warnet|live music|music basement|venue gate/, 'venue'],
  [/thrift|gallery|boutique|record|cassette|flower studio|ceramics|warehouse|vinyl|listening (booth|bar)|antique furniture|craft workshop|pottery workshop/, 'studio'],
  [/padel|climbing|bouldering|\bgym\b|fitness|workout/, 'gym'],
  [/mall|atrium|food court|fitting room queue|escalator/, 'mall'],
  [/station|stasiun|train|krl|mrt|platform|transit|bus stop|busway|ojol|pickup point|pedestrian bridge|jpo|underpass|passageway|shuttle/, 'transit'],
  [/campus|kampus|university|sekolah|library|graduation|amphitheater/, 'campus'],
  [/night market|traditional market|pasar|market stall|kaki lima|pecel lele|market morning/, 'market'],
  [/cafe|coffee|kopi|warung|warteg|kuliner|angkringan|izakaya|diner|warkop|bakery|matcha|roastery|fast food|restaurant|bukber|brunch|boba/, 'cafe'],
  [/bedroom|\bkos\b|boarding room|\bhome\b|house|apartment|dapur|kitchen|balcony|messy bedroom|residential/, 'home'],
  [/car interior|elevator|bathroom|flight cabin|rideshare|backseat|office cubicle|capsule hotel|fitting room|stairwell/, 'interior'],
  [/beach|park bench|forest|mangrove|nature|botanical|garden|rice field|river|lake|waterfall|bamboo/, 'nature'],
  [/street|alley|sidewalk|crossing|scbd|parking|gas station|skatepark|plaza|cobblestone|boulevard|curbside|running track/, 'street'],
];
export const locationAreaExplicit = (locationDesc: string): string | null => {
  const t = (locationDesc || '').toLowerCase();
  for (const [re, key] of AREA_RULES) if (re.test(t)) return key;
  return null;
};
export const areaKeyFor = (locationDesc: string): string =>
  locationAreaExplicit(locationDesc) || 'street';
export const SPOT_AREA_KEYS = Object.keys(SPOT_AREAS);

export interface SceneMatrixOptions {
  sceneCount: number; chaosLevel: number; locationDesc: string; hasBackImage?: boolean;
  isFaceless?: boolean; isHijab?: boolean; isHandsOnly?: boolean;
  recentPicks?: Set<string>; lookDesc?: string;
}

export const targetSemanticKey = (t: string): string => {
  const x = t.toLowerCase();
  if (/controlled 180-degree turn|reveal the back design/.test(x)) return 'turn-reveal';
  if (/back design/.test(x)) return 'back-design:' + x.trim();
  if (/hair/.test(x)) return 'hair';
  if (/laugh|grin/.test(x)) return 'laugh';
  if (/phone/.test(x)) return 'phone';
  if (/drink|sips/.test(x)) return 'drink';
  if (/cap/.test(x)) return 'cap';
  if (/peace sign/.test(x)) return 'peace';
  if (/points/.test(x)) return 'point';
  if (/shrug/.test(x)) return 'shrug';
  if (/leans too close/.test(x)) return 'lean-lens';
  if (/curb/.test(x)) return 'curb-sit';
  if (/waves/.test(x)) return 'wave';
  if (/bounces on both heels/.test(x)) return 'heel-bounce';
  if (/shoulder dance/.test(x)) return 'shoulder-dance';
  if (/snaps fingers/.test(x)) return 'finger-snap';
  if (/stretches both arms/.test(x)) return 'arm-stretch';
  if (/fist-pumps/.test(x)) return 'fist-pump';
  if (/rolls both shoulders/.test(x)) return 'shoulder-roll';
  if (/side-steps/.test(x)) return 'side-shuffle';
  if (/sways hips/.test(x)) return 'hip-sway';
  if (/claps hands/.test(x)) return 'low-clap';
  if (/taps one heel/.test(x)) return 'heel-tap';
  if (/thumbs-up/.test(x)) return 'thumbs-up';
  if (/jazz hands/.test(x)) return 'jazz-hands';
  if (/half-bow/.test(x)) return 'half-bow';
  if (/marches in place/.test(x)) return 'march-in-place';
  if (/leans side to side/.test(x)) return 'side-lean';
  if (/twists shoulders/.test(x)) return 'shoulder-twist';
  if (/shakes both shoulders/.test(x)) return 'shoulder-shake';
  if (/hops forward/.test(x)) return 'hop-forward';
  if (/taps the product front/.test(x)) return 'product-tap';
  if (/sleeve cuff over the knuckles/.test(x)) return 'cuff-adjust';
  if (/brushes dust off/.test(x)) return 'dust-brush';
  if (/pats the hem flat/.test(x)) return 'hem-pat';
  if (/rotates both wrists/.test(x)) return 'wrist-roll';
  if (/taps one foot/.test(x)) return 'foot-tap';
  if (/lifts one knee/.test(x)) return 'knee-lift';
  if (/iced tea|snack|tote|keychain|helmet|paper bag|sunglasses|water bottle/.test(x)) return 'prop:' + x.split(' ').slice(0, 4).join(' ');
  return x.split(',')[0].trim();
};
// Aksesori target/prop (cap, beanie, sunglasses, helmet) hanya boleh muncul
// bila look terkunci memang memuatnya; cap-brim tanpa cap di look = karangan.
const ACCESSORY_FAMILIES: [RegExp, RegExp][] = [
  [/\b(cap|baseball cap|snapback)\b/i, /\b(cap|baseball cap|snapback)\b/i],
  [/\bbeanie\b/i, /\bbeanie\b/i],
  [/\bsunglasses\b/i, /\b(sunglasses|glasses|shades)\b/i],
  [/\bhelmet\b/i, /\bhelmet\b/i],
  [/\bbandana\b/i, /\bbandana\b/i],
];
// Look bandana: rambut terikat/tertutup bandana, aksi fix/tuck hair tidak
// masuk akal dan harus disaring dari target/pool/teks Gemini.
const HAIR_ACTION_RE = /\b(fixes?|fixing|tucks?|tucking|adjusts?|adjusting|smooths?|smoothing|brushes?|brushing|runs? (a |her |his )?hand through)\b[^,.;]*\bhair\b|\bhair\b[^,.;]*\bbehind (the |her |his )?ear\b/i;
export const hairActionOk = (text: string, lookDesc?: string): boolean =>
  !(/\bbandana\b/i.test(lookDesc || '') && HAIR_ACTION_RE.test(text));
export const accessoryOk = (text: string, lookDesc?: string): boolean => {
  if (!lookDesc) return true;
  return hairActionOk(text, lookDesc) && ACCESSORY_FAMILIES.every(([inText, inLook]) => !inText.test(text) || inLook.test(lookDesc));
};
export const scrubAccessoryText = (text: string, lookDesc?: string): string => {
  if (!text || !lookDesc || accessoryOk(text, lookDesc)) return text || '';
  const kept = text.split(/(?<=[.!?])\s+/).flatMap(sentence =>
    sentence.split(/,\s+/).filter(clause => clause.trim() && accessoryOk(clause, lookDesc)));
  return kept.join(', ').replace(/\s{2,}/g, ' ').trim();
};
export const cameraBase = (c: string): string => c.split(',')[0].trim().toLowerCase();
const INVENTED_FEATURE_RE = /\b(print|printed|logo|graphic|zipper|embroidery|embroidered|pocket|collar|hood|hoodie hood|brand mark)\b/i;
// Hood hanya boleh disebut kondisional (produk mungkin tanpa hood).
export const stripConditionalHood = (t: string): string => t.replace(/hood only if present in the reference/gi, '').replace(/if (a |the )?hood (is )?present[^,.;]*/gi, '');
const propAreaOk = (prop: string, area: string): boolean => {
  const x = prop.toLowerCase();
  if (/helmet/.test(x)) return ['street', 'transit', 'market', 'parking', 'workshop'].includes(area);
  if (/iced tea|snack/.test(x)) return ['cafe', 'market', 'minimarket', 'mall', 'street', 'campus', 'nature', 'laundry', 'venue', 'studio', 'rooftop', 'coastal', 'interior', 'workshop', 'parking', 'transit', 'airport', 'home'].includes(area);
  if (/paper bag/.test(x)) return ['mall', 'market', 'minimarket', 'street', 'cafe', 'studio', 'venue', 'laundry', 'workshop', 'library', 'parking', 'campus', 'home', 'interior', 'gym', 'coastal', 'nature', 'rooftop', 'airport', 'transit'].includes(area);
  if (/sunglasses/.test(x)) return ['street', 'cafe', 'nature', 'campus', 'market', 'transit', 'coastal', 'rooftop', 'venue', 'studio', 'parking', 'workshop'].includes(area);
  if (/\bcap\b/.test(x)) return ['street', 'cafe', 'nature', 'campus', 'market', 'transit', 'coastal', 'rooftop', 'venue', 'studio', 'parking', 'library', 'mall', 'minimarket', 'workshop'].includes(area);
  if (/water bottle/.test(x)) return ['gym', 'transit', 'campus', 'street', 'nature', 'home', 'laundry', 'venue', 'studio', 'rooftop', 'coastal', 'workshop', 'library', 'parking', 'mall', 'minimarket', 'airport', 'market', 'cafe', 'interior', 'venue'].includes(area);
  return true;
};
const spotSemanticOk = (text: string, area: string): boolean => {
  const x = text.toLowerCase();
  if (/\bcurb\b/.test(x) && !['street', 'market'].includes(area)) return false;
  if (/\bcounter\b/.test(x) && !['cafe', 'minimarket', 'market', 'mall', 'home', 'laundry', 'venue', 'studio', 'interior', 'airport', 'library', 'workshop'].includes(area)) return false;
  if (/\bbench\b/.test(x) && !['campus', 'transit', 'nature', 'mall', 'market', 'laundry', 'coastal', 'venue', 'studio', 'rooftop', 'interior', 'cafe', 'gym', 'home', 'airport', 'workshop'].includes(area)) return false;
  if (/\baisle\b/.test(x) && !['minimarket', 'market', 'gym', 'home', 'studio', 'laundry', 'library', 'workshop'].includes(area)) return false;
  return true;
};
// Spot harus cocok konteks lokasi, bukan cuma area: drying rack/water tank
// hanya rooftop residensial (bukan luxury infinity-pool), spot pool hanya
// bila lokasi memang pool/hotel/luxury/resort.
export const spotContextOk = (spot: string, area: string, locationDesc?: string): boolean => {
  const sp = spot.toLowerCase(), loc = (locationDesc || '').toLowerCase();
  if (area === 'rooftop') {
    const luxuryPool = /infinity|pool|luxury|hotel|resort|sky ?bar/.test(loc);
    const residential = /drying|residential|apartment|kos|boarding|home|house|clothesline/.test(loc);
    if (/drying rack|water tank/.test(sp)) return residential && !luxuryPool;
    if (/pool deck|infinity pool/.test(sp)) return luxuryPool;
  }
  return true;
};
export const contextSpots = (area: string, locationDesc?: string): string[] =>
  (SPOT_AREAS[area] || []).filter(sp => spotContextOk(sp, area, locationDesc));
// Spot foto harus tetangga rute spot video (jarak indeks <=2 dalam daftar
// spot yang lolos konteks lokasi).
export const spotDistance = (area: string, a: string, b: string, locationDesc?: string): number => {
  const arr = contextSpots(area, locationDesc); const ia = arr.indexOf(a), ib = arr.indexOf(b);
  return ia < 0 || ib < 0 ? 99 : Math.abs(ia - ib);
};
// Entry beat 1 harus cocok dengan spot video.
const enterSpotOk = (enter: string, spot: string): boolean => {
  const e = enter.toLowerCase(), sp = spot.toLowerCase();
  if (/drops into the seat/.test(e)) return /seat|bench|stool|sofa|chair|cushion|perch|table edge/.test(sp);
  if (/comes down the last steps/.test(e)) return /stair|steps|step|landing/.test(sp);
  if (/pushes through the doorway/.test(e)) return !/alley/.test(sp) && /door|doorway|threshold|gate|tunnel/.test(sp);
  if (/hops off the curb/.test(e)) return /curb|sidewalk|zebra|parking|street|alley/.test(sp);
  if (/emerges from the crowd/.test(e)) return /crossing|market|aisle|platform|queue|atrium|stall|gate/.test(sp);
  if (/swings around the corner post/.test(e)) return /corner|pillar|pole|post|wall|fence/.test(sp);
  return true;
};
const condensationOk = (prop: string): boolean =>
  !/condensation/i.test(prop) || /iced tea|iced drink|water bottle/i.test(prop);
// Aksi duduk/perched hanya di spot yang memang bisa diduduki (bukan tiang
// bus stop, zebra crossing, dinding, tangga/stair landing, dsb).
export const seatSpotOk = (spot: string): boolean =>
  /seat|bench|stool|sofa|chair|cushion|perch|ledge|rock|embankment|table edge|booth|lounger/.test(spot.toLowerCase());
// Komposisi "subject low, spot towering" hanya masuk akal di shot lebar/rendah,
// bukan medium/medium-close/detail.
export const shotCompositionOk = (shot: string): boolean => {
  const s = shot.toLowerCase();
  if (!/subject low in frame, spot towering/.test(s)) return true;
  return /^(wide full shot|low wide shot)/.test(s);
};
// Artefak video harus cocok area: fluorescent hanya indoor berfluorescent,
// hujan/pavement basah/sky banding hanya outdoor, debu hanya indoor.
// Frasa flicker/exposure-shift/white-balance-shifting/focus-hunting selalu
// ditolak karena melawan negative prompt "no flicker / no lighting shift /
// no blur pumping" dan aturan lighting konsisten.
const FLUORESCENT_AREAS = ['cafe', 'minimarket', 'mall', 'gym', 'laundry', 'library', 'parking', 'transit', 'airport', 'interior', 'home', 'studio', 'workshop', 'campus', 'venue'];
const OUTDOOR_AREAS = ['street', 'market', 'coastal', 'nature', 'rooftop', 'campus', 'transit', 'minimarket', 'cafe'];
const DUST_AREAS = ['home', 'studio', 'library', 'interior', 'workshop', 'cafe', 'mall', 'gym', 'laundry', 'venue'];
export const artifactOkForArea = (artifact: string, area?: string): boolean => {
  const x = (artifact || '').toLowerCase();
  if (/flicker/.test(x)) return false;
  if (/exposure shift|exposure pulse|white balance shifting|flash firing randomly|auto-focus hunting|blur pumping/.test(x)) return false;
  if (!area) return true;
  if (/fluorescent/.test(x)) return FLUORESCENT_AREAS.includes(area);
  if (/rain droplets|wet pavement|banding in the sky/.test(x)) return OUTDOOR_AREAS.includes(area);
  if (/dust particles/.test(x)) return DUST_AREAS.includes(area);
  return true;
};
export const sanitizeVideoArtifact = (artifact: string, area?: string): string => {
  if (artifactOkForArea(artifact, area)) return artifact;
  if (/fluorescent/i.test(artifact || '') && area && FLUORESCENT_AREAS.includes(area)) return 'Steady fluorescent tube glow in the background';
  return 'Slight motion blur on fast movements';
};
const lightingFor = (spot: string, area: string, side: SceneSide = 'front'): string => {
  const surface = side === 'back' ? 'back design' : side === 'turn-reveal' ? 'front then back design' : 'product front';
  const x = spot.toLowerCase();
  if (/neon|fridge|freezer|vending|glow|poster|storefront|display/.test(x)) return `ambient glow from the ${spot}, ${surface} evenly lit and clearly readable`;
  if (/window|skylight|sunset|open sky|field|beach|pier|viewpoint/.test(x)) return `natural daylight around ${spot}, soft shadows, ${surface} clearly readable`;
  if (/lamp|pendant|street lamp|hanging lamp/.test(x)) return `warm lamp light around ${spot}, candid flash fill, ${surface} clearly readable`;
  if (/shade|awning|tree|bamboo|forest|mangrove/.test(x)) return `open shade around ${spot}, dappled ambient light, ${surface} clearly readable`;
  if (area === 'mall' || area === 'minimarket') return `bright indoor ambient light around ${spot}, ${surface} clearly readable`;
  return `natural ambient light around ${spot}, candid flash fill, ${surface} clearly readable`;
};
const PHOTO_ACTIONS = [
  'paused mid-step beside the spot, weight shifted casually, hands relaxed low',
  'standing three-quarter near the spot, one hand lightly holding the fabric edge low',
  'caught turning toward camera beside the spot, product front fully visible',
  'leaning lightly near the spot with relaxed shoulders, product unobstructed',
  'mid-walk pause near the spot, arms swinging naturally low',
  'seated or perched casually near the spot, torso upright, product clear',
  'glancing off-camera beside the spot, candid still moment, product clear',
  'adjusting stance near the spot, hands away from the product front',
  'stepping into the light near the spot, product front facing camera',
  'relaxed candid stand near the spot, fabric drape settled and readable',
];

// Pool khusus sisi belakang: aksi/reveal/detail/target yang memang
// menampilkan desain belakang, bukan aksi depan yang dipaksa membelakangi
// kamera. Target belakang tidak memakai wajah/rambut/aksesori depan.
const ENTER_BACK = [
  'steps into frame with the back three-quarter to camera, back design catching the first flash',
  'walks in away from camera then settles, back design fully readable',
  'slides into frame back three-quarter in a controlled entry, shoulders squared to show the back panel',
  'crosses the frame then stops with the back to camera, design centered',
  'leans in from behind a foreground prop, back design emerging into light',
  'steps in sideways then settles back three-quarter, design readable',
];
const REVEAL_BACK = [
  'both hands pull the back hem down then release, back design flat and readable',
  'one hand sweeps lightly across the back panel exactly as in the back reference',
  'shoulders roll back so the back design stretches flat for a beat',
  'turns three-quarter then back, showing back drape and design placement',
  'shakes the garment once so the back panel settles, design centered',
  'hands rest low at the sides, back design unobstructed and sharp',
];
const DETAIL_BACK = [
  'camera pushes into the back design artwork and lettering, every line readable',
  'back typography fills the frame under candid flash, texture sharp',
  'fingertips trace the edge of the back design without covering it',
  'back design surface catches light as the fabric moves, lettering stays readable',
  'macro on the back artwork placement, seam and fabric texture around it',
  'back panel creases fold and release around the design, artwork never warps',
];
const DETAIL_FRONT_DESIGN = [
  'camera pushes into the front design detail exactly as in the front reference, artwork readable',
  'front chest design fills the frame under candid flash, lettering sharp',
  'fingertips trace beside the front design without covering it',
  'front design surface catches light as the fabric moves, artwork stays readable',
];
const CLOSE_BACK = combo([
  'glances over one shoulder at camera, back design still fully readable',
  'does a tiny shoulder dance with the back to camera, back design bouncing readable',
  'sways side to side, back design swinging but readable to the last frame',
  'points a thumb over the shoulder toward the back design then drops the hand',
  'bounces on both heels twice, back design bouncing with the motion',
  'steps back once then hops forward, back design recentered and readable',
  'rolls both shoulders back, back panel flat and back design sharp',
  'taps the back design twice with fingertips over the shoulder then drops the hand',
], ['flash blowout, raw snapshot', 'motion blur on the hands only', 'back design readable through the gesture', 'edgy candid motion continuing to the last frame', 'loop-ready back to the entry pose']); // 40
const PHOTO_ACTIONS_BACK = [
  'standing with the back three-quarter to camera beside the spot, back design fully visible and unobstructed',
  'paused mid-step walking away beside the spot, back design centered and readable',
  'leaning lightly near the spot with the back to camera, design flat and clear',
  'glancing over one shoulder beside the spot, back design still fully readable',
  'relaxed candid stand back-to-camera near the spot, back panel drape settled',
];
// Beat 4 turn-reveal: putaran SUDAH selesai di beat 3, beat 4 hanya
// menahan desain belakang terbaca (tanpa putaran kedua).
const TURN_HOLDS = [
  'holds the back design flat and readable to camera, slight shoulder sway, design sharp to the final frame',
  'settles back-to-camera, back panel drape smoothing out, design centered and readable',
  'glances over one shoulder with a candid grin, back design still fully readable',
  'bounces lightly on both heels, back design bouncing gently and staying readable',
  'rolls both shoulders back once, back design flat, lettering sharp to the last frame',
  'steps half a pace sideways then settles, back design recentered and readable',
];
// Kuota sisi deterministik bila ada foto belakang. Pola 5 scene:
// depan, depan, belakang (detail-close ke desain belakang), belakang,
// turn-reveal. Scene detail selalu sisi belakang agar tipografi/artwork
// belakang dapat panggung close-up-nya.
export const assignSceneSides = (n: number, hasBackImage?: boolean): SceneSide[] => {
  if (!hasBackImage) return Array.from({ length: n }, () => 'front' as SceneSide);
  if (n === 1) return ['turn-reveal'];
  if (n === 2) return ['front', 'back'];
  if (n === 3) return ['front', 'back', 'turn-reveal'];
  if (n === 4) return ['front', 'turn-reveal', 'back', 'front'];
  const pattern: SceneSide[] = ['front', 'front', 'back', 'back', 'turn-reveal'];
  return Array.from({ length: n }, (_, i) => pattern[i % pattern.length]);
};

export const validateScenePlans = (plans: ScenePlan[], locationDesc?: string, lookDesc?: string): string[] => {
  const errs: string[] = [];
  const area = plans[0]?.area;
  // Spot-area wajib sama dengan area lokasi konsep terundi.
  if (locationDesc && area && area !== areaKeyFor(locationDesc)) errs.push('spot-area-location-mismatch');
  if (plans.some(p => p.area !== area)) errs.push('spot-area-mixed');
  const areaSpots = area ? contextSpots(area, locationDesc) : [];
  const uniq = (vals: string[], name: string) => { if (new Set(vals).size !== vals.length) errs.push(`repeat:${name}`); };
  uniq(plans.map(p => p.spot), 'spot'); uniq(plans.map(p => p.photoSpot), 'photoSpot');
  // Kuota skala shot: detail-close maks 1 per 5 scene (jangan dua detail-close).
  const detailCount = plans.filter(p => p.shot.toLowerCase().startsWith('detail close shot')).length;
  if (detailCount > Math.max(1, Math.ceil(plans.length / 5))) errs.push('shot-quota:detail-close');
  uniq(plans.map(p => targetSemanticKey(p.targetAction)), 'targetSemantic');
  // Kuota sisi: scene belakang/turn hanya sah bila memang direncanakan;
  // detail-close wajib sisi belakang bila ada scene belakang (desain
  // belakang dapat close-up), turn-reveal wajib ada untuk n>=3 berfoto belakang.
  const sides = plans.map(p => p.side || 'front');
  if (sides.some(x => x !== 'front')) {
    if (plans.length >= 3 && !sides.includes('turn-reveal')) errs.push('side-quota:no-turn-reveal');
    if (!sides.includes('back')) errs.push('side-quota:no-back');
    plans.forEach(p => {
      if (p.shot.toLowerCase().startsWith('detail close shot') && p.side !== 'back') errs.push(`detail-not-back-design:${p.index}`);
    });
  }
  const camCounts = new Map<string, number>();
  plans.forEach(p => p.beats.forEach(b => camCounts.set(cameraBase(b.camera), (camCounts.get(cameraBase(b.camera)) || 0) + 1)));
  // Kuota kamera berskala jumlah scene: 4n slot dari 12 gerakan dasar
  // (n=5 -> maks 2, n=10 -> maks 4); kuota tetap 2 mustahil di n besar dan
  // membuat semua retry sampling gagal.
  const camQuota = Math.max(2, Math.ceil(plans.length / 3));
  camCounts.forEach((c, b) => { if (c > camQuota) errs.push(`camera-overused:${b}`); });
  for (const p of plans) {
    if (!areaSpots.includes(p.spot) || !areaSpots.includes(p.photoSpot)) errs.push(`spot-area:${p.index}`);
    if (p.spot === p.photoSpot) errs.push(`photo-spot-same:${p.index}`);
    if (!p.label.startsWith(p.photoSpot.split(' ').slice(0, 4).join(' '))) errs.push(`label-shift:${p.index}`);
    if (new Set(p.beats.map(b => cameraBase(b.camera))).size !== p.beats.length) errs.push(`camera-repeat:${p.index}`);
    const all = [p.photoAction, p.targetAction, p.chain, p.prop, p.fabric, ...p.beats.map(b => `${b.action} ${b.camera} ${b.product}`)].join(' | ');
    if (INVENTED_FEATURE_RE.test(stripConditionalHood(all))) errs.push(`invented-feature:${p.index}`);
    if (!spotSemanticOk(all, p.area)) errs.push(`semantic-spot:${p.index}`);
    if (!propAreaOk(p.prop, p.area)) errs.push(`prop-area:${p.index}`);
    if (/helmet/i.test(p.targetAction) && !propAreaOk(p.targetAction, p.area)) errs.push(`helmet-area:${p.index}`);
    if (!accessoryOk(`${p.targetAction} ${p.prop}`, lookDesc)) errs.push(`accessory-look:${p.index}`);
    if (!hairActionOk(all, lookDesc)) errs.push(`bandana-hair-action:${p.index}`);
    // Entry membelakangi kamera = risiko perspektif belakang melawan
    // frontal lock (backs into frame lalu berbalik 180 derajat).
    // Membelakangi kamera hanya sah di scene belakang/turn yang memang
    // terreferensi foto belakang; entry mundur tetap dilarang di semua sisi.
    if (/\bbacks? into (the )?frame\b|\benters? backwards\b|\bback[- ]first\b|\brear[- ]facing entry\b/i.test(all)) errs.push(`perspective-risk-back-entry:${p.index}`);
    if ((p.side || 'front') === 'front' && /\bback to (the )?camera\b|\bback design\b/i.test(all)) errs.push(`front-scene-back-leak:${p.index}`);
    if (!spotContextOk(p.spot, p.area, locationDesc) || !spotContextOk(p.photoSpot, p.area, locationDesc)) errs.push(`spot-context:${p.index}`);
    if (/against the (chest|product)|strap across|covering the product/.test(p.prop)) errs.push(`prop-covers:${p.index}`);
    if (/\bfreeze\b/i.test(all)) errs.push(`early-freeze:${p.index}`);
    if (p.photoAction.toLowerCase().includes(p.beats[0].action.toLowerCase())) errs.push(`photo-beat1-verbatim:${p.index}`);
    if (targetSemanticKey(p.photoAction) === targetSemanticKey(p.targetAction)) errs.push(`photo-target-leak:${p.index}`);
    if (!p.photoLighting.includes(p.photoSpot)) errs.push(`photo-lighting-spot:${p.index}`);
    if (!p.videoLighting.includes(p.spot)) errs.push(`video-lighting-spot:${p.index}`);
    if (spotDistance(p.area, p.spot, p.photoSpot, locationDesc) > 2) errs.push(`spot-not-nearby:${p.index}`);
    if (!enterSpotOk(p.beats[0].action, p.spot)) errs.push(`enter-spot-mismatch:${p.index}`);
    if (!condensationOk(p.prop)) errs.push(`condensation-non-drink:${p.index}`);
    p.beats.forEach((b, bi) => { if (bi < 3 && /closing/i.test(b.camera)) errs.push(`closing-camera-early:${p.index}`); });
    if (!p.shot.toLowerCase().includes(p.composition.toLowerCase().replace('tight center crop','tight crop'))) errs.push(`composition-contradiction:${p.index}`);
    if (/seated or perched/i.test(p.photoAction) && !seatSpotOk(p.photoSpot)) errs.push(`seated-spot-mismatch:${p.index}`);
    if (!shotCompositionOk(p.shot)) errs.push(`towering-shot-mismatch:${p.index}`);
  }
  return errs;
};

// Label area Bahasa Indonesia untuk label strategi: diturunkan dari area
// spot yang benar-benar dipakai, bukan nama lokasi bebas Gemini/lock.
export const AREA_LABEL_ID: Record<string, string> = {
  street: 'jalanan', cafe: 'kafe', minimarket: 'minimarket', campus: 'kampus',
  transit: 'stasiun/transit', airport: 'bandara', home: 'rumah/kos', market: 'pasar',
  mall: 'mall', gym: 'gym', nature: 'alam terbuka', laundry: 'laundromat',
  coastal: 'pesisir/pier', rooftop: 'rooftop', venue: 'venue acara',
  studio: 'studio/galeri', workshop: 'bengkel motor/kafe workshop', interior: 'interior', parking: 'parkiran basement', library: 'perpustakaan',
};
// Istilah tempat dalam teks bebas (strategi/caption Gemini) yang areanya
// bukan area spot konsep = lokasi karangan/asing, klausanya dibuang.
const PLACE_TERMS: [RegExp, string[]][] = [
  [/\b(airport|bandara)\b/i, ['airport']],
  [/\b(stasiun|station|krl|peron|platform kereta)\b/i, ['transit']],
  [/\b(laundromat|laundry)\b/i, ['laundry']],
  [/\b(pier|dermaga|pelabuhan|harbor)\b/i, ['coastal']],
  [/\b(pantai|beach)\b/i, ['coastal', 'nature']],
  [/\b(mall|atrium)\b/i, ['mall']],
  [/\b(minimarket|indomaret|alfamart)\b/i, ['minimarket']],
  [/\b(kafe|cafe|coffee shop|warung kopi)\b/i, ['cafe', 'workshop']],
  [/\b(workshop|bengkel|garage cafe|cafe racer)\b/i, ['workshop']],
  [/\b(studio|fitting room)\b/i, ['studio', 'mall', 'gym']],
  [/\b(kampus|campus|universitas)\b/i, ['campus']],
  [/\b(pasar|night market)\b/i, ['market']],
  [/\brooftop\b/i, ['rooftop']],
  [/\b(gym|fitness center)\b/i, ['gym']],
  [/\b(konser|concert|arcade)\b/i, ['venue']],
  [/\b(galeri|gallery|thrift shop)\b/i, ['studio']],
  [/\b(parking lot|parkiran|basement parking|parking basement)\b/i, ['parking']],
  [/\b(library|perpustakaan|library stacks)\b/i, ['library', 'campus']],
];
export const scrubForeignLocationText = (text: string, area?: string): string => {
  if (!text || !area) return text || '';
  const foreign = (clause: string) => PLACE_TERMS.some(([re, areas]) => re.test(clause) && !areas.includes(area));
  const kept = text.split(/(?<=[.!?])\s+/).flatMap(sentence =>
    sentence.split(/,\s+/).filter(clause => clause.trim() && !foreign(clause)));
  return kept.join(', ').replace(/\s{2,}/g, ' ').replace(/\s+([.!?])/g, '$1').trim();
};
// Overlap spot antar konsep se-area: spot video berpasangan maks 2 dari 5,
// gabungan spot foto+video maks 3. Anti-repeat least-used lintas konsep
// (termasuk photo spot) membuat batas ini tercapai bahkan di area 12 spot.
export const validateConceptSet = (sets: ScenePlan[][]): string[] => {
  const errs: string[] = [];
  for (let i = 0; i < sets.length; i++) for (let j = i + 1; j < sets.length; j++) {
    // Target tidak boleh berulang antar konsep (persis maupun semantik),
    // apa pun areanya.
    const aTargets = new Set(sets[i].map(p => p.targetAction));
    const sharedTarget = sets[j].filter(p => aTargets.has(p.targetAction)).length;
    if (sharedTarget > 0) errs.push(`target-repeat:${i}-${j}:${sharedTarget}`);
    const aTargetSem = new Set(sets[i].map(p => targetSemanticKey(p.targetAction)));
    const sharedTargetSem = sets[j].filter(p => targetSemanticKey(p.targetAction) !== 'turn-reveal' && aTargetSem.has(targetSemanticKey(p.targetAction))).length;
    if (sharedTargetSem > 0) errs.push(`target-semantic-repeat:${i}-${j}:${sharedTargetSem}`);
    if (sets[i][0]?.area !== sets[j][0]?.area) continue;
    // Batas overlap berskala: di area 12 spot dengan n=10, overlap minimum
    // matematis 8; batas tetap 2/3 hanya feasible untuk n=5.
    const areaCount = contextSpots(sets[i][0].area).length || 12;
    const sameArea = sets.filter(x => x[0]?.area === sets[i][0].area);
    const denom = Math.max(1, sameArea.length - 1);
    const aVideo = new Set(sets[i].map(p => p.spot));
    const sharedVideo = sets[j].filter(p => aVideo.has(p.spot)).length;
    const totalVideo = sameArea.reduce((a, x) => a + x.length, 0);
    const maxVideo = Math.max(2, Math.ceil(Math.max(0, totalVideo - areaCount) / denom));
    if (sharedVideo > maxVideo) errs.push(`spot-overlap:${i}-${j}:${sharedVideo}`);
    const aAll = new Set(sets[i].flatMap(p => [p.spot, p.photoSpot]));
    const bAll = new Set(sets[j].flatMap(p => [p.spot, p.photoSpot]));
    const sharedAll = [...bAll].filter(sp => aAll.has(sp)).length;
    const totalUnion = sameArea.reduce((a, x) => a + new Set(x.flatMap(p => [p.spot, p.photoSpot])).size, 0);
    const maxUnion = Math.max(3, Math.ceil(Math.max(0, totalUnion - areaCount) / denom));
    if (sharedAll > maxUnion) errs.push(`spot-union-overlap:${i}-${j}:${sharedAll}`);
  }
  return errs;
};

const sampleOnce = (opts: SceneMatrixOptions, recent: Set<string>): ScenePlan[] => {
  const n = Math.max(1, opts.sceneCount || 5);
  const area = areaKeyFor(opts.locationDesc);
  const clean = (pool: string[]) => pool.filter(p =>
    !(opts.isFaceless && FACE_RE.test(p)) && !(opts.isHijab && HIJAB_RE.test(p)) && spotSemanticOk(p, area) && accessoryOk(p, opts.lookDesc));
  const areaSpots = contextSpots(area, opts.locationDesc);
  const sides = assignSceneSides(n, opts.hasBackImage);
  const spotUseCount = (sp: string) => [1, 2, 3, 4, 5, 6].filter(k => recent.has(`__spotuse:${sp}:${k}`)).length;
  const markSpotUsed = (sp: string) => { recent.add(sp); recent.add(`__spotuse:${sp}:${spotUseCount(sp) + 1}`); };
  // Anti-overlap lintas konsep: greedy meminimalkan overlap maksimum
  // terhadap set spot konsep sebelumnya (bukan sekadar least-used, yang
  // masih bisa menumpuk 3 spot dari satu konsep lama di area 12 spot).
  const prevSets = [...recent].filter(k => k.startsWith(`__prevspots:${area}:`))
    .map(k => new Set(k.slice(`__prevspots:${area}:`.length).split('|')));
  const prevUnions = [...recent].filter(k => k.startsWith(`__prevunion:${area}:`))
    .map(k => new Set(k.slice(`__prevunion:${area}:`.length).split('|')));
  const spots: string[] = [];
  const candidates = shuffle(areaSpots);
  while (spots.length < n && candidates.length) {
    let best = candidates[0], bestScore: number[] | null = null;
    for (const cand of candidates) {
      const trial = [...spots, cand];
      const overlaps = prevSets.map(prev => trial.filter(sp => prev.has(sp)).length);
      // Klaster rute: spot berdekatan dengan spot terpilih memudahkan
      // photo spot memakai spot video scene lain (gabungan tetap 5).
      const adjacent = spots.filter(sp => Math.abs(areaSpots.indexOf(sp) - areaSpots.indexOf(cand)) <= 2).length;
      const score = [Math.max(0, ...overlaps), overlaps.reduce((a, b) => a + b, 0), -adjacent, spotUseCount(cand)];
      if (!bestScore || score.some((v, i) => v !== bestScore![i] && v < bestScore![i] && score.slice(0, i).every((u, j) => u === bestScore![j]))) { best = cand; bestScore = score; }
    }
    spots.push(best); candidates.splice(candidates.indexOf(best), 1);
  }
  spots.forEach(markSpotUsed);
  // Penugasan photo spot: pencarian menyeluruh (n kecil) memaksimalkan
  // photo spot = spot video scene lain (gabungan foto+video tetap 5),
  // lalu meminimalkan tumpang tindih gabungan konsep sebelumnya.
  // Jarak rute <=2 dan unik selalu ditegakkan; tidak ada fallback jauh.
  const neighborOptions = spots.map(sp => {
    const idx = areaSpots.indexOf(sp);
    return [1, -1, 2, -2].map(d => areaSpots[idx + d]).filter(x => x && x !== sp);
  });
  let bestAssign: string[] | null = null; let bestAssignScore: number[] | null = null;
  const assignDfs = (i: number, used: Set<string>, cur: string[]) => {
    if (i === n) {
      const own = cur.filter(x => spots.includes(x)).length;
      const union = new Set([...spots, ...cur]);
      const unionOverlap = Math.max(0, ...prevUnions.map(u => [...union].filter(x => u.has(x)).length));
      const score = [-own, unionOverlap, cur.reduce((a, x) => a + spotUseCount(x), 0)];
      if (!bestAssignScore || score.some((v, k) => v !== bestAssignScore![k] && v < bestAssignScore![k] && score.slice(0, k).every((u, j) => u === bestAssignScore![j]))) {
        bestAssign = [...cur]; bestAssignScore = score;
      }
      return;
    }
    for (const cand of neighborOptions[i]) {
      if (used.has(cand)) continue;
      used.add(cand); cur.push(cand); assignDfs(i + 1, used, cur); cur.pop(); used.delete(cand);
    }
  };
  assignDfs(0, new Set(), []);
  const photoSpots: string[] = bestAssign || spots.map((sp, i) => neighborOptions[i][0] || sp);
  photoSpots.forEach(pick => { if (!spots.includes(pick)) markSpotUsed(pick); });
  const shotsArc = ['wide full shot', 'medium shot', 'detail close shot', 'medium close shot', 'medium shot'];
  const shotPool = clean(POOL_SHOT).filter(shotCompositionOk);
  const detailQuota = Math.max(1, Math.ceil(n / 5));
  const shots: string[] = [];
  for (let i = 0; i < n; i++) {
    const want = shotsArc[i % shotsArc.length];
    const detailUsed = shots.filter(s => s.startsWith('detail close shot')).length;
    const quotaOk = (s: string) => !s.startsWith('detail close shot') || detailUsed < detailQuota;
    const tiers = [
      shotPool.filter(s => s.startsWith(want) && !recent.has(s) && quotaOk(s)),
      shotPool.filter(s => s.startsWith(want) && quotaOk(s)),
      shotPool.filter(s => !recent.has(s) && quotaOk(s)),
      shotPool.filter(quotaOk),
    ];
    const cands = tiers.find(t => t.length) || shotPool;
    const pick = cands[Math.floor(Math.random() * cands.length)];
    shots.push(pick); recent.add(pick);
  }
  const families = shuffle(['enter-walk', 'reveal-touch', 'detail-texture', 'prop-interaction', 'closing-reaction'])
    .concat(shuffle(['enter-walk', 'reveal-touch', 'detail-texture', 'prop-interaction', 'closing-reaction'])).slice(0, n);
  const enterPool = clean(POOL_BEAT_ENTER);
  const enterBackPool = clean(ENTER_BACK);
  const enters: string[] = [];
  for (let i = 0; i < n; i++) {
    const pool = sides[i] === 'back' ? enterBackPool : enterPool;
    const spotOk = (e: string) => sides[i] === 'back' || enterSpotOk(e, spots[i]);
    const cands = shuffle(pool.filter(e => spotOk(e) && !enters.includes(e) && !recent.has(e)));
    const fallback = shuffle(pool.filter(e => spotOk(e) && !enters.includes(e)));
    const pick = cands[0] || fallback[0] || pool[0];
    enters.push(pick); recent.add(pick);
  }
  const reveals = pickDistinct(clean(POOL_BEAT_REVEAL), n, recent);
  const revealsBack = pickDistinct(clean(REVEAL_BACK), n, recent);
  const details = pickDistinct(clean(POOL_BEAT_DETAIL), n, recent);
  const detailsBack = pickDistinct(clean(DETAIL_BACK), n, recent);
  const detailsFrontDesign = pickDistinct(clean(DETAIL_FRONT_DESIGN), n, recent);
  // Anti-repeat target lintas konsep: semantik target konsep sebelumnya
  // dicatat di recentPicks (__targetsem:<key>:<hitungan>); sampling
  // mengutamakan semantik yang belum pernah jadi target konsep lain.
  const prevTargetSemCount = (key: string): number =>
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter(k => recent.has(`__targetsem:${key}:${k}`)).length;
  // Target semantik unik dalam konsep: satu keluarga makna per scene.
  const closingPool = shuffle(clean(POOL_BEAT_CLOSING))
    .sort((a, b) => prevTargetSemCount(targetSemanticKey(a)) - prevTargetSemCount(targetSemanticKey(b)));
  const closings: string[] = []; const usedSem = new Set<string>();
  for (const c of closingPool) { const k = targetSemanticKey(c); if (!usedSem.has(k) && prevTargetSemCount(k) === 0 && !recent.has(c)) { closings.push(c); usedSem.add(k); if (closings.length === n) break; } }
  for (const c of closingPool) { if (closings.length === n) break; const k = targetSemanticKey(c); if (!usedSem.has(k) && prevTargetSemCount(k) === 0 && !closings.includes(c)) { closings.push(c); usedSem.add(k); } }
  for (const c of closingPool) { if (closings.length === n) break; const k = targetSemanticKey(c); if (!usedSem.has(k) && !closings.includes(c)) { closings.push(c); usedSem.add(k); } }
  closings.forEach(c => recent.add(c));
  const closingsBack = pickDistinct(clean(CLOSE_BACK), n, recent);
  // Prop: utamakan semantik yang belum jadi target konsep sebelumnya dan
  // berbeda semantik antar-scene, baru distinct persis.
  const propPool = shuffle(clean(POOL_PROP).filter(p => propAreaOk(p, area) && condensationOk(p) && (!sides.includes('back') || !/tote|over one shoulder|strap routed/i.test(p))))
    .sort((a, b) => prevTargetSemCount(targetSemanticKey(a)) - prevTargetSemCount(targetSemanticKey(b)));
  const props: string[] = []; const propSem = new Set<string>();
  for (const p of propPool) { if (props.length === n) break; const k = targetSemanticKey(p); if (!propSem.has(k) && !recent.has(p)) { props.push(p); propSem.add(k); } }
  for (const p of propPool) { if (props.length === n) break; if (!props.includes(p)) props.push(p); }
  props.forEach(p => recent.add(p));
  const fabrics = pickDistinct(clean(POOL_FABRIC), n, recent);
  const chains = pickDistinct(clean(POOL_CHAIN), n, recent);
  const interruptions = pickDistinct(clean(POOL_INTERRUPTION).filter(x => {
    const t = x.toLowerCase();
    if (/motorbike|rain starts|wind gusts/.test(t)) return ['street','market','transit','minimarket','nature','campus','coastal','rooftop'].includes(area);
    if (/cat crosses/.test(t)) return ['street','market','cafe','home','nature','campus','workshop'].includes(area);
    if (/door chime/.test(t)) return ['cafe','minimarket','mall','home','campus','laundry','venue','studio','workshop'].includes(area);
    if (/steals a fry/.test(t)) return ['cafe','mall','market','minimarket','campus','street','venue','rooftop','coastal','workshop'].includes(area);
    return true;
  }), n, recent);
  // Aksi foto per scene: seated/perched hanya bila spot foto bisa diduduki.
  const photoActionPool = clean(PHOTO_ACTIONS);
  const photoActionBackPool = clean(PHOTO_ACTIONS_BACK);
  const photoActions: string[] = [];
  for (let i = 0; i < n; i++) {
    const pool = sides[i] === 'back' ? photoActionBackPool : photoActionPool;
    const ok = (a: string) => !/seated or perched/i.test(a) || seatSpotOk(photoSpots[i]);
    const cands = shuffle(pool.filter(a => ok(a) && !photoActions.includes(a) && !recent.has(a)));
    const fallback = shuffle(pool.filter(a => ok(a) && !photoActions.includes(a)));
    const pick = cands[0] || fallback[0] || pool.find(ok) || pool[0];
    photoActions.push(pick); recent.add(pick);
  }
  const targets: string[] = [];
  {
    const usedTargetSem = new Set<string>();
    const targetBad = (t: string) => usedTargetSem.has(targetSemanticKey(t)) || prevTargetSemCount(targetSemanticKey(t)) > 0;
    for (let i = 0; i < n; i++) {
      let t = sides[i] === 'turn-reveal' ? (TURN_HOLDS.find(x => !recent.has(x)) || TURN_HOLDS[0])
        : sides[i] === 'back' ? closingsBack[i]
        : families[i] === 'prop-interaction' ? props[i] : closings[i];
      if (sides[i] === 'front' && targetBad(t)) {
        // Prop target bisa ditukar dengan prop scene non-prop-interaction
        // yang semantiknya segar; bila tidak ada, pakai closing cadangan
        // yang belum jadi target (semantik segar lintas konsep diutamakan).
        let swapped = false;
        if (families[i] === 'prop-interaction') {
          const j = props.findIndex((p, pj) => pj !== i && families[pj] !== 'prop-interaction' && !targetBad(p));
          if (j >= 0) { [props[i], props[j]] = [props[j], props[i]]; t = props[i]; swapped = true; }
        }
        if (!swapped) {
          const alt = closings.find(c => !targets.includes(c) && !targetBad(c))
            || closings.find(c => !targets.includes(c) && !usedTargetSem.has(targetSemanticKey(c)));
          if (alt) t = alt;
        }
      }
      targets.push(t); usedTargetSem.add(targetSemanticKey(t)); recent.add(t);
    }
    // Catat semantik target konsep ini untuk anti-repeat konsep berikutnya.
    // recent di sini trial copy sampleSceneMatrix: hanya ter-commit bila
    // validasi lolos, jadi retry tidak mengotori hitungan.
    targets.forEach(t => {
      const k = targetSemanticKey(t);
      recent.add(`__targetsem:${k}:${prevTargetSemCount(k) + 1}`);
    });
  }
  const cameraPool = clean(POOL_CAMERA_BEAT);
  const camUse = new Map<string, number>();
  return Array.from({ length: n }, (_, i) => {
    const target = targets[i];
    const interrupt = opts.chaosLevel >= 4 ? ` Interruption: ${interruptions[i]}.` : '';
    // Kamera: 4 gerakan dasar berbeda dalam satu video.
    const cams: string[] = []; const usedBase = new Set<string>();
    for (let bi = 0; bi < 4; bi++) {
      const cands = shuffle(cameraPool.filter(c => !usedBase.has(cameraBase(c)) && (bi === 3 || !/closing/i.test(c))));
      cands.sort((a, b) => (camUse.get(cameraBase(a)) || 0) - (camUse.get(cameraBase(b)) || 0));
      const pick = cands[0];
      cams.push(pick); usedBase.add(cameraBase(pick));
      camUse.set(cameraBase(pick), (camUse.get(cameraBase(pick)) || 0) + 1);
    }
    const side = sides[i];
    const sideCams = cams.map(c => side === 'back'
      ? c.replace('arcs within the frontal 35 degree arc', 'arcs within the rear 35 degree arc, back design stays readable')
      : side === 'turn-reveal'
      ? c.replace('arcs within the frontal 35 degree arc', 'arcs following the controlled turn, design readable before and after')
      : c);
    const isDetailShot = shots[i].toLowerCase().startsWith('detail close shot');
    const detailAction = side === 'back' ? detailsBack[i]
      : side === 'turn-reveal' ? 'completes the single controlled 180-degree turn inside this beat, front design rotating out and back design landing flat and readable by the end of the beat, fabric swinging with the turn; no second turn after this'
      : isDetailShot ? detailsFrontDesign[i] : details[i];
    const beats: BeatPlan[] = [
      { time: '0.0-2.0s', role: 'hook-enter', action: enters[i], camera: sideCams[0], product: side === 'back' ? 'back design enters frame clearly, never covered' : 'product enters frame clearly, never covered' },
      { time: '2.0-4.5s', role: 'product-reveal', action: side === 'back' ? revealsBack[i] : reveals[i], camera: sideCams[1], product: side === 'back' ? 'back design is the hero, exactly as in the back reference and fully readable' : 'product is the hero, front exactly as in the front reference and drape readable' },
      { time: '4.5-7.0s', role: 'detail-texture', action: `${detailAction}; ${fabrics[i]}${interrupt}`, camera: sideCams[2], product: side === 'back' ? 'back design artwork and lettering in sharp focus, readable, no invented design features' : side === 'turn-reveal' ? 'front design readable before the turn, back design readable after it, no invented design features' : isDetailShot ? 'front design artwork and lettering in sharp focus, readable, no invented design features' : 'fabric texture and product detail in focus, no invented product features' },
      { time: '7.0-10.0s', role: 'target-candid', action: target, camera: sideCams[3], product: side === 'back' ? 'back design stays clearly visible, uncovered and readable through the target action, motion continues to the final frame' : side === 'turn-reveal' ? 'back design held clearly visible and readable after the turn through the final frame' : 'product stays clearly visible and uncovered through the target action, motion continues to the final frame' },
    ];
    const photoAction = side === 'back'
      ? `${photoActions[i]} at ${photoSpots[i]}; moments before the video target action, not yet performing it; back design fully visible, unobstructed and readable, stylish edgy candid`
      : side === 'turn-reveal'
      ? `${photoActions[i]} at ${photoSpots[i]}; front design fully visible before the turn, moments before the video target action, not yet turning; product unobstructed, stylish edgy candid`
      : `${photoActions[i]} at ${photoSpots[i]}; moments before the video target action, not yet performing it; product fully visible, unobstructed, stylish edgy candid`;
    if (i === n - 1) {
      recent.add(`__prevspots:${area}:${spots.join('|')}`);
      recent.add(`__prevunion:${area}:${[...new Set([...spots, ...photoSpots])].join('|')}`);
    }
    return {
      index: i, family: families[i], spot: spots[i], photoSpot: photoSpots[i], area, side,
      shot: shots[i], composition: shots[i].split(', ').slice(1).join(', '), camera: sideCams[1],
      photoAction, targetAction: target, beats,
      chain: side === 'back' ? 'arrive at the spot -> reveal the back design to camera'
        : side === 'turn-reveal' ? 'enter front-facing -> reveal front design -> one controlled turn -> hold back design readable'
        : chains[i],
      prop: props[i], fabric: fabrics[i],
      photoLighting: lightingFor(photoSpots[i], area, side === 'back' ? 'back' : 'front'),
      videoLighting: lightingFor(spots[i], area, side),
      label: `${photoSpots[i].split(' ').slice(0, 4).join(' ')} · ${shots[i].split(',')[0]}${side === 'back' ? ' · tampak belakang' : side === 'turn-reveal' ? ' · turn reveal' : ''}`,
    };
  });
};

export const sampleSceneMatrix = (opts: SceneMatrixOptions): ScenePlan[] => {
  const baseRecent = opts.recentPicks || new Set<string>();
  let last: ScenePlan[] = [];
  let lastTrialRecent: Set<string> | null = null;
  for (let attempt = 0; attempt < 25; attempt++) {
    const trialRecent = new Set(baseRecent);
    last = sampleOnce(opts, trialRecent);
    lastTrialRecent = trialRecent;
    if (validateScenePlans(last, opts.locationDesc, opts.lookDesc).length === 0) {
      trialRecent.forEach(x => baseRecent.add(x));
      return last;
    }
  }
  // Semua attempt gagal validasi: state anti-repeat attempt terakhir tetap
  // di-commit agar konsep berikutnya tidak mengulang spot/target konsep ini.
  lastTrialRecent?.forEach(x => baseRecent.add(x));
  return last;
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
Area spot konsep ini: ${plans[0]?.area || 'street'} (mengikuti lokasi konsep
terundi). Judul, deskripsi, dan narasi WAJIB berada di area itu; JANGAN
mengarang lokasi lain (mis. laundromat/pier/mall) bila area bukan itu.
${plans.map(p => `Scene ${p.index + 1}: side=${p.side || 'front'} (active_reference WAJIB '${p.side === 'turn-reveal' ? 'turn' : (p.side || 'front')}'); family=${p.family}; LABEL=${p.label}; photo spot=${p.photoSpot}; photo lighting=${p.photoLighting}; video spot (nearby, same area)=${p.spot}; video lighting=${p.videoLighting}; shot=${p.shot}; composition=${p.composition}; photo companion action=${p.photoAction}; video target action (beat 4 ONLY, never in photo/description/narration as already happening)=${p.targetAction}; prop=${p.prop} (never covers product); beats: ${p.beats.map(b => `[${b.time} ${b.role}] ${b.action} / camera: ${b.camera}`).join(' | ')}`).join('\n')}
SUMBER TUNGGAL per scene: title/description/narration/visual_logic WAJIB memakai
photo spot + photo lighting scene itu persis (bukan spot scene lain, bukan video
spot). Scene side=back: deskripsi/narasi menyebut desain belakang yang terlihat; foto dan video tampak belakang. Scene side=turn-reveal: foto tampak depan sebelum berputar, video SATU putaran terkontrol 180 derajat selesai di beat 3, beat 4 hanya menahan desain belakang terbaca tanpa putaran kedua; ini satu-satunya putaran yang diizinkan karena kedua sisi terreferensi. Scene side=front: hanya desain depan yang terlihat.
visual_logic.action_pose = photo companion action; lighting_atmosphere =
photo lighting; camera_angle = shot+composition di photo spot. Jangan karang
fitur produk (print/logo/zipper/grafis) yang tidak terverifikasi dari referensi;
deskripsi produk generik, permukaan produk persis referensi i2i. Prop tidak
boleh menutup produk. video_logic mengikuti 4 beat + kamera beat persis.`;
