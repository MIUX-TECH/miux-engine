// ScenePlan: matriks diversitas per scene + micro-sequence video 10 detik.
// Keputusan Tzep: 4 beat semua chaos; foto = momen pendamping berkorelasi
// SEBELUM aksi tujuan video (produk jelas, aksi tujuan belum dimulai).
// KONTINUITAS PER SCENE (2026-12-27): satu scene = satu spot tetap dari
// frame pertama sampai akhir (spot foto = spot video scene itu); prop dan
// aksesori hanya yang sudah ada sejak foto, tidak ada barang/aksesori yang
// muncul tiba-tiba; 4 beat adalah tahapan SATU gerakan yang sama
// diteruskan, bukan aksi berbeda atau pindah lokasi. Beda scene lokasi
// tetap berbeda namun berdekatan dan terkorelasi satu area seperti semula.

export interface BeatPlan { time: string; role: string; action: string; camera: string; product: string }
// Sisi produk per scene. 'back' HANYA bila foto belakang
// diupload (kedua sisi terreferensi); tanpa foto belakang semua 'front'.
export type SceneSide = 'front' | 'back';
// Kategori produk dari analyze foto (bukan undian). Kategori menentukan
// pool shot/target/detail/trait yang boleh diundi: template atasan tidak
// boleh bocor ke bawahan/rok/outer, dan sebaliknya.
export type ProductCategory = 'top' | 'hoodie' | 'jacket' | 'outer' | 'bottom' | 'skirt' | 'dress' | 'unknown';
export const normalizeProductCategory = (raw?: string): ProductCategory => {
  const t = (raw || '').toLowerCase();
  if (/hoodie|hooded/.test(t)) return 'hoodie';
  if (/outer|kimono|cardigan|drape|shawl|poncho|cape/.test(t)) return 'outer';
  if (/jacket|jaket|blazer|coat|parka|bomber/.test(t)) return 'jacket';
  if (/skirt|rok/.test(t)) return 'skirt';
  if (/dress|gaun|gamis/.test(t)) return 'dress';
  if (/bottom|pants|celana|jeans|denim|kulot|trousers|shorts|legging/.test(t)) return 'bottom';
  if (/top|atasan|tee|t-shirt|kaos|shirt|blouse|sweater|knit/.test(t)) return 'top';
  return 'unknown';
};
export const inferCategoryFromDesign = (front?: string, back?: string): ProductCategory =>
  normalizeProductCategory(`${front || ''} ${back || ''}`);
export interface ScenePlan {
  index: number; family: string; spot: string; photoSpot: string; side: SceneSide;
  shot: string; composition: string; camera: string;
  photoAction: string; targetAction: string; beats: BeatPlan[]; area: string; photoLighting: string; videoLighting: string;
  chain: string; prop: string; fabric: string; label: string; category: ProductCategory;
}

const combo = (a: string[], b: string[], joiner = ', '): string[] =>
  a.flatMap(x => b.map(y => `${x}${joiner}${y}`));

// --- Pool beat (mulai-di-spot 60, reveal 70, detail 50, penutup 190)
// Beat 1 BUKAN masuk frame: karakter sudah berada di spot sejak frame
// pertama (sama seperti foto pendamping) dan mulai gerakan yang sama.
const START_A = ['already standing at the spot, begins shifting weight side to side in place', 'already at the spot, settles shoulders and starts a loose in-place sway', 'already in frame at the spot, breathes in and lets the fabric settle', 'already standing at the spot, begins rocking weight heel to toe without leaving the spot', 'already at the spot, starts loosening both shoulders in place', 'already in frame at the spot, begins a small bounce on both heels in place', 'already standing at the spot, starts swaying hips gently in place', 'already at the spot, begins rolling both wrists low beside the hips', 'already in frame at the spot, starts tapping one heel in place to an imaginary beat', 'already standing at the spot, begins a slow shoulder roll in place', 'already at the spot, starts shifting posture three-quarter then back, feet staying planted', 'already in frame at the spot, begins nodding along to an imaginary beat, feet staying planted'];
const START_B = ['product catching the first flash', 'shoulders loose, candid energy', 'fabric settling naturally', 'same spot and background as the companion photo', 'caught mid-moment, nothing new entering the frame'];
export const POOL_BEAT_START = combo(START_A, START_B); // 60
// Alias lama dipertahankan untuk kompatibilitas impor; isinya kini
// mulai-di-spot, bukan masuk frame.
export const POOL_BEAT_ENTER = POOL_BEAT_START;

// Beat 2 BUKAN aksi garment terpisah (tarik hem/sapu dada/cubit kain =
// gerakan baru yang memutus kontinuitas dan tangan menutup desain).
// Beat 2 adalah kelanjutan gerakan yang sama dari beat 1: postur/sway
// yang sama diteruskan sampai produk terbaca, tangan menjauh dari desain.
const REVEAL_A = ['the same sway continues as the shoulders settle back and the chest opens to camera', 'the same weight shift continues three-quarter in place, feet staying planted, product drape swinging into view', 'the same bounce continues softer as both hands drop low away from the product', 'the same shoulder roll continues and settles, product front fully uncovered', 'the same heel-to-toe rock continues, torso upright so the product reads clearly', 'the same in-place sway continues with arms relaxed low at the sides', 'the same movement continues as the posture straightens and the drape settles naturally', 'the same loose bounce continues, hands staying low beside the hips, product centered', 'the same weight shift continues back to frontal, product front clear of hands and straps', 'the same sway continues slower, silhouette edgy against the spot, product sharp'];
const REVEAL_B = ['product centered and sharp', 'product front exactly as in the reference, fully readable for a beat', 'fabric drape doing the talking', 'product front clear of hands and straps', 'silhouette edgy against the spot', 'texture catching the ambient light', 'fit shown without posing'];
export const POOL_BEAT_REVEAL = combo(REVEAL_A, REVEAL_B); // 70
// Aksi garment terpisah di beat 2 = error kontinuitas.
export const BEAT2_GARMENT_ACTION_RE = /\b(pulls?|tugs?|pinches?|sweeps?|smooths?|shakes? the garment|adjusts? the (product|garment|front opening)|lifts? the (hem|upper edge)|hand (over|across) the (print|design|chest|product front))\b/i;

const DETAIL_A = ['fingertips trace the fabric edge', 'camera pushes to the seam stitching', 'cuff texture fills the lower frame', 'hem weight swings in close view', 'front surface texture catches light as it moves', 'fabric creases fold and release', 'sleeve drape over the wrist in macro', 'upper-edge fabric texture in sharp focus', 'side seam line leads the eye down', 'fabric surface texture under harsh flash'];
const DETAIL_B = ['while the same in-place movement continues', 'with handheld micro-shake', 'product still the hero', 'background melting into bokeh', 'candid, not a studio macro'];
export const POOL_BEAT_DETAIL = combo(DETAIL_A, DETAIL_B); // 50

const CLOSE_A = ['leans too close into the lens grinning', 'fixes hair with both hands, product still centered', 'throws a casual peace sign past the chest', 'adjusts the cap brim with one hand', 'covers a laugh with the sleeve cuff', 'points toward the product then at camera', 'shrugs with palms up, still moving candidly', 'tucks hair behind the ear smiling', 'waves off-camera mid-laugh',
  // Aksi penutup tambahan semantik berbeda & aman Faceless/Hijab (tanpa
  // wajah/rambut/aksesori) agar target bisa unik lintas 3 konsep.
  'bounces on both heels twice, product bouncing with the motion', 'does a tiny shoulder dance in place', 'snaps fingers to an imaginary beat beside the hip', 'stretches both arms overhead then drops them loose', 'fist-pumps the air once beside the shoulder', 'rolls both shoulders back confidently', 'shuffles both feet in place then settles, staying at the same spot', 'sways hips to an imaginary beat, product swinging', 'claps hands low twice in rhythm', 'taps one heel side to side in rhythm', 'waves one hand overhead at someone off-camera', 'gives a thumbs-up toward camera beside the chest', 'does playful jazz hands low beside the hips', 'dips into a playful half-bow, product still centered', 'marches in place for two candid steps without leaving the spot', 'leans side to side in a loose sway', 'twists shoulders three-quarter then returns front, drape swinging', 'shakes both shoulders loose with a bounce', 'hops once in place then settles, staying at the same spot', 'taps the product front twice with fingertips then drops the hand',
  'adjusts the sleeve cuff over the knuckles then shakes the hand loose', 'brushes dust off the product front lightly with one palm', 'pats the hem flat twice then sways in place', 'rotates both wrists in a loose circle beside the hips', 'taps one foot twice in place candidly, staying at the same spot', 'lifts one knee in a playful in-place step, product swinging', 'rocks weight heel to toe in place, product swinging gently', 'wiggles fingers low beside the hips to an imaginary beat', 'taps both thighs twice in rhythm, staying at the same spot', 'raises both hands low with open palms then drops them loose', 'bounces both shoulders twice in place, product bouncing with the motion'];
const CLOSE_B = ['flash blowout, raw snapshot', 'motion blur on the hands only', 'product readable through the gesture', 'edgy candid motion continuing to the last frame', 'loop-ready back to the starting pose at the same spot'];
export const POOL_BEAT_CLOSING = combo(CLOSE_A, CLOSE_B); // 190

// --- Rantai kontinuitas satu gerakan (tahapan gerakan yang sama, satu spot)
export const POOL_CHAIN = combo(
  ['start pose at the spot', 'begin the movement in place at the spot', 'settle into the movement at the same spot', 'start from the companion-photo pose at the spot'],
  ['reveal the product in place', 'hold the product detail while the same movement continues', 'continue the same movement into the target action, same spot throughout', 'finish the target action in place, background unchanged'],
  ' -> '); // 16

// --- Spot berdekatan per area (20 area, street 18, rooftop 16, total 250). Area diturunkan dari
// lokasi konsep terundi (areaKeyFor); spot WAJIB satu area dengan lokasi itu,
// bukan selalu street. Urutan spot = rute jalan kaki, tetangga indeks berdekatan.
const SPOT_AREAS: Record<string, string[]> = {
  street: ['curb edge by the parked motorbikes', 'under the street lamp pool of light', 'beside the shuttered shopfront', 'on the zebra crossing corner', 'against the graffiti wall end', 'by the food cart steam', 'alley entrance', 'next to the bus stop pole', 'on the cracked sidewalk tiles', 'under the shop awning drip line', 'beside the stacked crates', 'at the parking row gap', 'by the mural wall corner', 'under the pedestrian bridge shadow', 'beside the row of potted plants', 'at the minimarket frontage edge', 'by the traffic cone cluster', 'along the painted curb line', 'skatepark ledge corner'],
  cafe: ['window seat with street behind', 'counter edge near the menu board', 'corner table under the pendant lamp', 'doorway threshold of the cafe', 'beside the pastry display glass', 'stool row facing the street', 'near the neon sign glow', 'by the stacked chairs', 'under the hanging plants', 'at the takeaway pickup shelf', 'beside the chalkboard menu', 'cafe window ledge', 'matcha bar counter edge', 'warteg bench row'],
  minimarket: ['drinks fridge door glow', 'snack aisle end cap', 'checkout queue side', 'entrance mat by the glass door', 'instant noodle shelf row', 'freezer chest edge', 'promo stand corner', 'window poster backdrop', 'coffee machine corner', 'parking line outside the glass', 'basket stack beside the door', 'bright aisle vanishing point'],
  campus: ['stairwell landing window', 'corridor pillar shadow', 'classroom doorway frame', 'notice board wall', 'library steps edge', 'canteen bench end', 'courtyard tree shade', 'vending machine glow', 'lecture hall side door', 'shuttle stop bench', 'bike rack row', 'open field fence line'],
  transit: ['platform yellow line edge', 'train door side panel', 'station stair mid-landing', 'ticket gate side', 'bench row under the sign', 'pillar with route map', 'escalator side glass', 'waiting area window light', 'footbridge railing', 'exit tunnel entrance', 'vending corner of the station', 'platform end open sky'],
  home: ['bedroom door frame', 'wardrobe door side', 'bookshelf aisle gap', 'desk chair spun sideways', 'window curtain light edge', 'balcony railing view', 'sofa arm perch', 'floor cushion corner', 'kitchen counter corner', 'laundry rack backdrop', 'staircase bottom step', 'front porch step', 'bedroom mirror selfie corner'],
  market: ['stall awning shade edge', 'produce crate stack side', 'narrow aisle passing point', 'hanging lamp row', 'scale counter corner', 'plastic stool cluster', 'tarpaulin color backdrop', 'ice box beside the stall', 'alley between stalls', 'motorbike parking fringe', 'banner pole base', 'wet concrete sheen patch'],
  mall: ['escalator landing glass', 'storefront window glow', 'food court table edge', 'atrium railing overlook', 'elevator lobby pillar', 'promo booth corner', 'cinema poster wall', 'parking basement pillar', 'skylight pool on tiles', 'bench by the fountain', 'fitting room corridor entrance', 'rooftop garden door', 'fitting room mirror selfie'],
  gym: ['rack row aisle', 'gym wall padding side', 'bench press end', 'treadmill window line', 'locker corridor corner', 'mat area edge', 'cable machine frame', 'water station side', 'entrance turnstile', 'stretching corner light', 'dumbbell rack foreground', 'studio door glass', 'padel court glass side', 'padel court bench edge', 'gym mirror selfie wall'],
  nature: ['mangrove boardwalk rail', 'beach rock perch', 'park bench under banyan shade', 'riverbank stone step', 'hill viewpoint fence', 'bamboo grove gap', 'waterfall mist edge', 'rice field path bund', 'lake pier end', 'forest trail bend', 'sunset field fence', 'garden stone lantern side'],
  laundry: ['laundromat entrance glass door', 'payment kiosk side', 'plastic basket stack', 'washer row drum doors', 'detergent vending corner', 'folding counter edge', 'dryer wall warm vent', 'waiting bench row', 'front window seat glass', 'tile floor sheen patch', 'lost-and-found shelf', 'laundry bag pile corner'],
  coastal: ['promenade palm shade', 'pier entrance gate', 'mooring post row', 'harbor railing overlook', 'wooden pier plank stretch', 'boat rope coil side', 'canal stone embankment', 'beach rock perch', 'lifeguard tower base', 'seaside bench row', 'sunset viewpoint fence', 'harbor lamp pool of light'],
  rooftop: ['rooftop stair door threshold', 'railing skyline overlook', 'water tank shadow side', 'drying rack terrace line', 'ledge seating edge', 'planter box corner', 'string light pole', 'glass balustrade corner', 'outdoor sofa terrace edge', 'pool deck lounger row', 'infinity pool glass edge', 'pergola shade frame', 'terrace bar ledge side', 'skyline bench row', 'city view corner', 'rooftop garden path'],
  venue: ['venue entrance queue barrier', 'ticket gate side', 'poster wall lightbox', 'arcade cabinet row glow', 'stage barrier front row', 'amplifier stack side', 'dance floor edge', 'booth seating corner', 'neon sign backdrop', 'photobox curtain entrance', 'bowling lane approach', 'foyer staircase landing', 'skatepark ramp edge'],
  studio: ['studio door glass', 'gallery white wall bench', 'craft workbench edge', 'shelving aisle gap', 'fitting curtain entrance', 'display frame side', 'display table corner', 'record shelf row', 'pottery wheel side', 'flower plinth row', 'warehouse rack aisle', 'skylight pool on floor'],
  workshop: ['open garage doorway daylight', 'cafe racer display side', 'wrench rack wall', 'motorcycle workbench edge', 'tool cabinet corner', 'leather saddle display stand', 'chrome parts shelf row', 'coffee counter beside the workshop window', 'cafe stool row by the garage glass', 'pendant lamp table corner', 'helmet shelf row', 'tire stack beside the roller door'],
  airport: ['departure hall glass wall', 'check-in counter row side', 'luggage carousel edge', 'boarding gate seating row', 'terminal pillar with flight board', 'security queue barrier side', 'duty-free storefront glow', 'arrival hall railing', 'terminal escalator glass', 'passport control counter side', 'waiting bench by the window', 'baggage trolley row'],
  parking: ['basement parking pillar', 'concrete ramp edge', 'parked car row gap', 'fluorescent tube pool of light', 'painted parking line corner', 'ventilation duct shadow', 'ticket machine side', 'concrete wall pipe run', 'stairwell door of the basement', 'motorbike parking row end', 'speed bump crossing point', 'exit sign glow corner'],
  library: ['bookshelf stack aisle', 'reading table lamp row', 'window seat between stacks', 'catalog shelf end', 'quiet corner carrel', 'staircase between floors', 'book return counter side', 'tall shelf ladder side', 'reading amphitheater step', 'archive shelf gap', 'study table partition edge', 'library entrance glass door'],
  interior: ['doorway threshold frame', 'wall panel edge', 'window light corner', 'seat edge by the wall', 'curtain backdrop side', 'desk corner glow', 'wardrobe door side', 'sofa arm perch', 'floor cushion corner', 'balcony door glass', 'hallway pillar shadow', 'staircase bottom step', 'full-length mirror selfie wall'],
};
export const POOL_SPOT = Object.values(SPOT_AREAS).flat(); // 250

// --- Shot & komposisi (56), kamera bermotivasi (60)
export const POOL_SHOT = combo(
  ['wide full shot', 'medium shot', 'medium close shot', 'detail close shot', 'low wide shot', 'high candid shot', 'over-shoulder-free three-quarter shot', 'waist-up shot'],
  ['subject left third, foreground depth blur', 'subject center, leading lines to product', 'subject right third, negative space left', 'subject low in frame, spot towering', 'tight crop, product fills center', 'off-center subject, spot depth behind', 'subject left third, leading lines to product'],
  ', '); // 56
export const POOL_CAMERA_BEAT = combo(
  ['holds still at the spot, micro-shake only', 'pushes in slowly on the product then holds', 'pulls back slightly then holds, same spot in frame', 'tilts down to the hem then back up to the product', 'tilts up from the hem to the product then holds', 'arcs a small step left within the frontal 35 degree arc', 'arcs a small step right within the frontal 35 degree arc', 'slides a small step left keeping the same spot centered', 'slides a small step right keeping the same spot centered', 'drops to waist level then holds', 'rises to chest level then holds', 'leans in close then settles back to the same framing', 'handheld bob in place, spot never changes', 'slow push-in on the design detail then holds'],
  ['motivated by the action', 'one direction change only', 'flash-synced stop', 'candid amateur timing', 'product stays centered'],
  ', '); // 70

// --- Prop: DIHAPUS. Barang yang hanya disebut di prompt video muncul
// tiba-tiba di tengah video (glitch). Aksesori hanya yang terkunci di
// CHARACTER LOCK dan sudah ada sejak foto pendamping.
export const NO_ADDED_PROP = 'no added prop; only the accessories already visible in the companion photo, nothing new appears in frame';
export const POOL_PROP: string[] = [];
export const POOL_FABRIC = combo(
  ['hem sways gently with the in-place movement then settles', 'upper fabric bounces softly with the movement, hood only if present in the reference', 'sleeve fabric ripples as the arms move in place', 'front panel creases fold under gravity', 'upper edge flutters then rests', 'drape swings gently with the in-place sway'],
  ['realistic gravity', 'no garment morphing', 'texture stays sharp', 'candid physics', 'product surface never warps or gains invented details'],
  ', '); // 30
// --- Interupsi: DIHAPUS. Orang/barang/hewan yang masuk frame di tengah
// beat adalah sumber glitch muncul-tiba-tiba; chaos diekspresikan lewat
// energi gerakan target di spot yang sama, bukan elemen baru.
export const POOL_INTERRUPTION: string[] = [];

export const POOL_COUNTS = {
  start: POOL_BEAT_START.length, reveal: POOL_BEAT_REVEAL.length,
  detail: POOL_BEAT_DETAIL.length, closing: POOL_BEAT_CLOSING.length,
  chain: POOL_CHAIN.length, spot: POOL_SPOT.length, shot: POOL_SHOT.length,
  camera: POOL_CAMERA_BEAT.length, prop: POOL_PROP.length,
  fabric: POOL_FABRIC.length, interruption: POOL_INTERRUPTION.length,
};
export const POOL_TOTAL = Object.values(POOL_COUNTS).reduce((a, b) => a + b, 0);

const FACE_RE = /\b(face|facial|head|chin|jawline|ears?|eyes?|mouth|lips?|teeth|smile|smiling|grin|grinning|laugh|laughing|hair|makeup|sunglasses|glasses|forehead|cheeks?|nose|portrait|headshot|selfie|expression|gaze|glance|glancing|blink|wink|winking|nod|nodding|cap|beanie)\b|eye[- ]level/i;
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
// Picker bias kategori: entri pool kategori didahulukan (detail/target
// produknya sendiri), pool generik hanya pengisi variasi yang lolos filter.
const pickBiased = (catPool: string[], genericPool: string[], n: number, recent: Set<string>): string[] => {
  const out: string[] = [];
  for (const pool of [catPool, genericPool]) {
    const fresh = shuffle([...new Set(pool)].filter(x => !recent.has(x) && !out.includes(x)));
    const rest = shuffle([...new Set(pool)].filter(x => !out.includes(x)));
    for (const x of [...fresh, ...rest]) { if (out.length >= n) break; out.push(x); }
    if (out.length >= n) break;
  }
  out.forEach(x => recent.add(x));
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
  recentPicks?: Set<string>; lookDesc?: string; category?: ProductCategory;
}

export const targetSemanticKey = (t: string): string => {
  const x = t.toLowerCase();
  if (/reveal the back design/.test(x)) return 'back-design-reveal';
  if (/back design/.test(x)) return 'back-design:' + x.split(',')[0].trim();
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
// Keputusan Tzep 2026-12-29: saringan cermin dilonggarkan untuk semua
// generate. Spot mirror/glass/reflection/window boleh kembali diundi;
// perlindungan yang tetap: spot cermin hanya scene depan (pantulan tidak
// menampilkan desain depan di scene belakang) + MIRROR LOCK di prompt
// final (satu orang, tulisan terbaca normal tidak terbalik cermin).
export const GLASS_WINDOW_SPOT_RE = /\b(mirror|glass|reflection|window)\b/i;
export const contextSpots = (area: string, locationDesc?: string): string[] =>
  (SPOT_AREAS[area] || []).filter(sp => spotContextOk(sp, area, locationDesc));
// Jarak rute antar spot dalam daftar spot yang lolos konteks lokasi.
// Kontinuitas per scene menuntut jarak spot foto-video = 0 (spot sama);
// jarak antar-scene dipakai untuk klaster berdekatan.
export const spotDistance = (area: string, a: string, b: string, locationDesc?: string): number => {
  const arr = contextSpots(area, locationDesc); const ia = arr.indexOf(a), ib = arr.indexOf(b);
  return ia < 0 || ib < 0 ? 99 : Math.abs(ia - ib);
};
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
  const surface = side === 'back' ? 'back design' : 'product front';
  const x = spot.toLowerCase();
  if (/neon|fridge|freezer|vending|glow|poster|storefront|display/.test(x)) return `ambient glow from the ${spot}, ${surface} evenly lit and clearly readable`;
  if (/window|skylight|sunset|open sky|field|beach|pier|viewpoint/.test(x)) return `natural daylight around ${spot}, soft shadows, ${surface} clearly readable`;
  if (/lamp|pendant|street lamp|hanging lamp/.test(x)) return `warm lamp light around ${spot}, candid flash fill, ${surface} clearly readable`;
  if (/shade|awning|tree|bamboo|forest|mangrove/.test(x)) return `open shade around ${spot}, dappled ambient light, ${surface} clearly readable`;
  if (area === 'mall' || area === 'minimarket') return `bright indoor ambient light around ${spot}, ${surface} clearly readable`;
  return `natural ambient light around ${spot}, candid flash fill, ${surface} clearly readable`;
};
const PHOTO_ACTIONS = [
  'standing at the spot, weight shifted casually, hands relaxed low, about to begin the movement',
  'standing three-quarter at the spot, one hand lightly holding the fabric edge low, movement not yet started',
  'standing at the spot facing camera, product front fully visible, shoulders relaxed before the movement',
  'leaning lightly at the spot with relaxed shoulders, product unobstructed, movement not yet started',
  'standing at the spot with arms relaxed low, candid still moment before the movement',
  'standing at the spot with torso upright, product clear, movement not yet started',
  'glancing off-camera at the spot, candid still moment, product clear, movement not yet started',
  'standing at the spot adjusting stance, hands away from the product front, movement not yet started',
  'standing in the light at the spot, product front facing camera, about to begin the movement',
  'relaxed candid stand at the spot, fabric drape settled and readable, movement not yet started',
];

// Pool khusus sisi belakang: aksi/reveal/detail/target yang memang
// menampilkan desain belakang, bukan aksi depan yang dipaksa membelakangi
// kamera. Target belakang tidak memakai wajah/rambut/aksesori depan.
const START_BACK = [
  'already standing at the spot with the back three-quarter to camera, begins shifting weight in place, back design catching the first flash',
  'already at the spot back to camera, settles shoulders so the back design is fully readable',
  'already in frame at the spot back three-quarter, begins a loose in-place sway, design readable',
  'already standing at the spot with the back to camera, begins rocking weight heel to toe in place, design centered',
  'already at the spot back three-quarter, begins rolling both shoulders in place, back design emerging into light',
  'already in frame at the spot, begins a small bounce on both heels in place, back design readable',
];
const REVEAL_BACK = [
  'continuing the same in-place movement, the shoulders settle back so the back design stretches flat and readable',
  'continuing the same sway, weight shifts side to side and the back drape settles, design placement staying readable',
  'continuing the same bounce softer, both hands drop low away from the back design',
  'continuing the same shoulder roll, the back panel settles naturally and the design centers itself',
  'continuing the same heel-to-toe rock, torso upright so the back design reads clearly',
  'continuing the same movement, arms relaxed low at the sides, back design unobstructed and sharp',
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
  'settles into a still back pose, head angled away from camera, back design fully readable',
  'does a tiny shoulder dance with the back to camera, back design bouncing readable',
  'sways side to side, back design swinging but readable to the last frame',
  'points a thumb over the shoulder toward the back design then drops the hand',
  'bounces on both heels twice, back design bouncing with the motion',
  'hops once in place then settles, back design recentered and readable, staying at the same spot',
  'rolls both shoulders back, back panel flat and back design sharp',
  'taps the back design twice with fingertips over the shoulder then drops the hand',
], ['flash blowout, raw snapshot', 'motion blur on the hands only', 'back design readable through the gesture', 'edgy candid motion continuing to the last frame', 'loop-ready back to the starting pose at the same spot']); // 40
const PHOTO_ACTIONS_BACK = [
  'standing at the spot with the back three-quarter to camera, back design fully visible and unobstructed, movement not yet started',
  'standing at the spot with the back to camera, back design centered and readable, about to begin the movement',
  'leaning lightly at the spot with the back to camera, design flat and clear, movement not yet started',
  'standing at the spot with head angled away from camera, back design fully readable, movement not yet started',
  'relaxed candid stand back-to-camera at the spot, back panel drape settled, movement not yet started',
];
// Kuota sisi deterministik bila ada foto belakang. TANPA turn-reveal:
// scene depan dan belakang terpisah, model tidak pernah berbalik dalam
// satu scene (risiko halusinasi morph putaran di generator i2i).
// Pola 5 scene: depan, depan, belakang (detail-close ke desain
// belakang), belakang, depan = 3 depan / 2 belakang. Scene detail
// selalu sisi belakang agar tipografi/artwork belakang dapat close-up.
export const assignSceneSides = (n: number, hasBackImage?: boolean): SceneSide[] => {
  if (!hasBackImage) return Array.from({ length: n }, () => 'front' as SceneSide);
  if (n === 1) return ['front'];
  if (n === 2) return ['front', 'back'];
  if (n === 3) return ['front', 'back', 'front'];
  if (n === 4) return ['front', 'back', 'back', 'front'];
  const pattern: SceneSide[] = ['front', 'front', 'back', 'back', 'front'];
  return Array.from({ length: n }, (_, i) => pattern[i % pattern.length]);
};

// Kontinuitas per scene: wording yang memindahkan karakter ke spot lain
// atau memasukkan elemen baru di tengah video = glitch lokasi loncat /
// barang muncul tiba-tiba. Frasa negasi lock ("never leaves the spot",
// "nothing new appears") tidak dihitung: regex hanya menangkap aksi
// positifnya, dan assembler menulis lock dalam bentuk negasi terpisah.
export const CONTINUITY_RELOCATE_RE = /\b(steps? into (the )?frame|walks? into (the )?frame|enters? (the )?frame|slides? into (the )?frame|pushes through the doorway|crosses the frame|comes down the (last )?steps|hops off the curb|emerges from|drops into the seat|drops onto the curb|steps back|hops forward|side-steps|steps sideways|walks away|walking away|arrives? at the spot|arrive beside|enter the spot|come through the nearby opening|move down toward the spot|lean off the nearby surface|relocates? to|moves to a (new|different) (spot|location))\b/i;
export const CONTINUITY_NEW_ELEMENT_RE = /\b(interruption:|friend's hand|cat crosses|motorbike passes|door chime|rain starts|someone enters|another phone|steals a fry)\b/i;
export const CONTINUITY_NEW_PROP_RE = /\b(iced tea|iced drink|snack bag|tote bag|keychain|paper bag|water bottle|notebook|lanyard|checks the phone|sips the|holds a phone|helmet by the strap|spins a cap|holds sunglasses)\b/i;
export const CONTINUITY_CAMERA_RE = /\b(retreats two steps|pacing alongside|pulls back revealing|slides sideways past a foreground|pans short with the turn|follow tracking|tracking dolly|gliding forward alongside)\b/i;


// === POOL BERLABEL KATEGORI PRODUK ===
// Tiap kategori punya shot/detail/target/foto/fabric sendiri yang
// realistis untuk produknya. Pool generik lama hanya dipakai bila lolos
// filter kategori (categoryTextOk), jadi residu template atasan
// (manset lengan, samping dada, sentuh depan produk) tidak bocor ke
// bawahan/rok, dan detail-close mendarat di detail produk kategori itu
// (lace/rhinestone/hem, motif outer, gesper jaket, tali hoodie).
export interface CategoryPools { photo: string[]; detail: string[]; target: string[]; fabric: string[]; reveal: string[] }
export const CATEGORY_POOLS: Record<ProductCategory, CategoryPools> = {
  top: {
    photo: ['standing at the spot facing camera, front design fully visible, hands low away from the design, movement not yet started', 'standing three-quarter at the spot, torso upright, front design readable, movement not yet started'],
    detail: ['camera pushes into the front design detail exactly as in the front reference, artwork readable', 'front fabric texture and design surface catch light as it moves, lettering sharp', 'fingertips trace beside the front design without covering it, texture in focus'],
    target: ['shrugs with palms up, front design still readable', 'does a tiny shoulder dance in place, front design bouncing readable', 'points a thumb toward the front design then drops the hand', 'bounces on both heels twice, front design bouncing with the motion'],
    fabric: ['front panel creases fold and release under gravity, design never warps', 'hem sways gently with the in-place movement then settles, design readable'],
    reveal: ['continuing the same sway, shoulders settle back so the front design reads flat and clear', 'continuing the same movement, hands drop low away from the front design'],
  },
  hoodie: {
    photo: ['standing at the spot facing camera, drawstring neckline and front panel fully visible, hands low, movement not yet started', 'standing three-quarter at the spot, relaxed drape and ribbed texture readable, movement not yet started', 'standing at the spot with arms relaxed low, front panel unobstructed, movement not yet started'],
    detail: ['camera pushes into the drawstring and ribbed knit texture, front panel sharp', 'ribbed cuff texture fills the lower frame while the same movement continues', 'front panel fabric creases fold and release, texture readable under flash', 'drawstrings sway gently against the front panel, detail in focus'],
    target: ['sways side to side, drawstrings swinging with the motion', 'rolls both shoulders back, front panel settling flat and readable', 'bounces on both heels twice, drawstrings bouncing with the motion', 'does a tiny shoulder dance in place, ribbed texture catching light', 'shakes both shoulders loose, drape swinging then settling', 'leans side to side in a loose sway, front panel centered'],
    fabric: ['drawstrings swing with the in-place movement then settle, front panel never warps', 'ribbed fabric ripples as the arms move in place, texture stays sharp', 'front panel drape bounces softly with the movement, realistic gravity'],
    reveal: ['continuing the same sway, shoulders settle so the drawstring neckline and front panel read clearly', 'continuing the same movement, hands drop low and the drape settles naturally'],
  },
  jacket: {
    photo: ['standing at the spot facing camera, jacket front structure and pattern fully visible, hands low, movement not yet started', 'standing three-quarter at the spot, shoulder line and front panels readable, movement not yet started', 'standing at the spot with torso upright, jacket front unobstructed, movement not yet started'],
    detail: ['camera pushes into the metal clasp and pattern alignment on the jacket front, detail sharp', 'pattern weave and front panel texture fill the frame while the same movement continues', 'shoulder structure and sleeve drape in close view, fabric texture readable', 'front panel edge and fastening detail catch light as it moves'],
    target: ['rolls both shoulders back confidently, jacket front settling flat', 'does a tiny shoulder dance in place, pattern swinging readable', 'sways side to side, jacket panels moving with the motion', 'adjusts stance with hands low, jacket front centered and sharp', 'leans side to side in a loose sway, shoulder line readable', 'bounces both shoulders twice in place, jacket bouncing with the motion'],
    fabric: ['jacket panels swing gently with the in-place sway then settle, pattern never warps', 'sleeve fabric ripples as the arms move in place, texture stays sharp', 'front panel creases fold under gravity, fastenings stay exactly as referenced'],
    reveal: ['continuing the same movement, shoulders settle back so the jacket front structure reads clearly', 'continuing the same sway, hands drop low away from the jacket front'],
  },
  outer: {
    photo: ['standing at the spot facing camera, open outer drape and motif fully visible over the inner layer, movement not yet started', 'standing three-quarter at the spot, outer panels falling naturally, motif readable, movement not yet started', 'standing at the spot with arms relaxed low, outer drape unobstructed, movement not yet started'],
    detail: ['camera pushes into the outer motif and border pattern, artwork readable', 'outer panel fringe and border detail fill the frame while the same movement continues', 'motif surface catches light as the drape moves, pattern never warps', 'open front edge and inner layer contrast in close view, texture sharp'],
    target: ['sways side to side, outer panels swinging gently with the motif readable', 'rolls both shoulders back, drape settling over the shoulders', 'leans side to side in a loose sway, outer panels flowing', 'does a tiny shoulder dance in place, motif bouncing readable', 'bounces on both heels twice, drape bouncing with the motion', 'raises both hands low with open palms then drops them, panels settling'],
    fabric: ['outer panels flow with the in-place sway then settle, motif never warps', 'drape swings gently under gravity, border detail stays sharp', 'open front panels ripple as the arms move in place'],
    reveal: ['continuing the same sway, shoulders settle so the open drape and motif read clearly', 'continuing the same movement, hands drop low and the panels settle naturally'],
  },
  bottom: {
    photo: ['standing at the spot facing camera, full leg line and hem fully visible, hands beside the thighs, movement not yet started', 'standing three-quarter at the spot, waistband to hem readable in frame, movement not yet started', 'standing at the spot with weight shifted casually, both legs and hem unobstructed, movement not yet started', 'standing at the spot with one heel lightly raised, hem detail readable, movement not yet started'],
    detail: ['camera pushes into the hem detail and leg panel texture, detail sharp', 'side leg panel detail fills the frame while the same movement continues', 'waistband and front seam detail in close view, fabric texture readable', 'hem edge swings in close view, stitching and detail readable', 'leg fabric creases fold and release, panel detail never warps'],
    target: ['shifts weight side to side, hem swaying and leg line readable', 'taps one heel in place, hem detail bouncing readable', 'sways hips gently in place, leg panels swinging with the motion', 'does a small step in place then settles, full leg line visible', 'rocks weight heel to toe in place, hem swinging gently', 'bounces on both heels twice, hem bouncing with the motion', 'taps one toe twice in place, hem detail catching light', 'leans side to side in a loose sway, waistband to hem readable'],
    fabric: ['hem sways gently with the in-place movement then settles, leg line readable', 'leg fabric creases fold under gravity, panel detail never warps', 'drape swings gently with the hip sway, texture stays sharp'],
    reveal: ['continuing the same weight shift, posture straightens so the full leg line and hem read clearly', 'continuing the same sway, hands stay beside the thighs away from the leg panels'],
  },
  skirt: {
    photo: ['standing at the spot facing camera, full skirt drape and hem fully visible, hands low, movement not yet started', 'standing three-quarter at the spot, pleats and hem readable in frame, movement not yet started', 'standing at the spot with weight shifted casually, skirt falling naturally, movement not yet started'],
    detail: ['camera pushes into the pleat folds and hem detail, texture sharp', 'hem edge and fabric flow fill the frame while the same movement continues', 'waistband and pleat detail in close view, drape readable', 'skirt fabric creases fold and release, hem never warps'],
    target: ['sways side to side, skirt drape flowing and hem swinging gently', 'shifts weight side to side, pleats opening and settling readable', 'rocks weight heel to toe in place, hem arc swinging softly', 'does a tiny shoulder dance in place, skirt drape bouncing gently', 'leans side to side in a loose sway, full hem visible', 'taps one heel in place, hem detail bouncing readable'],
    fabric: ['skirt drape flows with the in-place sway then settles, pleats readable', 'hem swings gently under gravity, fabric texture stays sharp', 'pleat folds crease and release with the movement, never warping'],
    reveal: ['continuing the same sway, posture straightens so the full skirt drape and hem read clearly', 'continuing the same movement, hands drop low away from the pleats'],
  },
  dress: {
    photo: ['standing at the spot facing camera, full dress silhouette and hem fully visible, movement not yet started', 'standing three-quarter at the spot, waist drape and skirt flow readable, movement not yet started', 'standing at the spot with arms relaxed low, dress unobstructed, movement not yet started'],
    detail: ['camera pushes into the waist drape and fabric texture, detail sharp', 'hem flow and fabric surface fill the frame while the same movement continues', 'neckline and front panel texture in close view, readable under flash'],
    target: ['sways side to side, dress drape flowing and hem swinging gently', 'rolls both shoulders back, silhouette settling readable', 'shifts weight side to side, skirt flow opening and settling', 'does a tiny shoulder dance in place, drape bouncing gently', 'leans side to side in a loose sway, full silhouette visible'],
    fabric: ['dress drape flows with the in-place sway then settles, silhouette readable', 'hem swings gently under gravity, texture stays sharp'],
    reveal: ['continuing the same sway, posture straightens so the full silhouette reads clearly', 'continuing the same movement, hands drop low and the drape settles'],
  },
  unknown: {
    photo: ['standing at the spot facing camera, product fully visible and unobstructed, movement not yet started', 'standing three-quarter at the spot, product readable in frame, movement not yet started'],
    detail: ['camera pushes into the product surface detail exactly as referenced, texture sharp', 'product fabric detail fills the frame while the same movement continues'],
    target: ['sways side to side in place, product swinging gently readable', 'rolls both shoulders back, product settling centered', 'shifts weight side to side, product drape readable', 'does a tiny shoulder dance in place, product bouncing readable'],
    fabric: ['product drape moves with the in-place sway then settles, never warping', 'fabric creases fold under gravity, texture stays sharp'],
    reveal: ['continuing the same sway, posture straightens so the product reads clearly', 'continuing the same movement, hands drop low away from the product'],
  },
};
// Tambahan pool berkualitas per kategori (foto/detail/target/fabric/
// reveal realistis, satu gerakan di tempat, tanpa prop baru).
const CATEGORY_POOL_EXTRA: Record<ProductCategory, CategoryPools> = {
  top: { photo: ['standing at the spot with shoulders relaxed, front design centered, movement not yet started','standing three-quarter at the spot, hands low, design readable, movement not yet started'],
    detail: ['front design edge and fabric grain in macro, artwork sharp','sleeve drape and front panel texture catch light together'],
    target: ['waves one hand overhead, front design still centered','claps hands low twice, design bouncing readable','snaps fingers beside the hip, front design sharp','leans side to side, design swinging readable'],
    fabric: ['sleeve fabric ripples with the arm movement, design never warps'],
    reveal: ['continuing the same bounce softer, front design settling readable'] },
  hoodie: { photo: ['standing at the spot with hands low beside the hips, drawstrings hanging naturally, movement not yet started','standing three-quarter at the spot, ribbed texture readable, movement not yet started'],
    detail: ['drawstring tips and neckline ribbing in macro, texture sharp','front pouch panel seam detail fills the frame, fabric readable'],
    target: ['wiggles fingers low beside the hips, drawstrings swaying','taps one heel in place, front panel bouncing gently','raises both hands low then drops them, drape settling','snaps fingers to an imaginary beat, ribbed texture catching light'],
    fabric: ['back drape behind the shoulders moves softly with the sway, front panel readable'],
    reveal: ['continuing the same shoulder roll, drawstrings settling against the front panel'] },
  jacket: { photo: ['standing at the spot with hands low, pattern alignment readable, movement not yet started','standing three-quarter at the spot, sleeve drape natural, movement not yet started'],
    detail: ['pattern matching across the front panels in close view, weave sharp','cuff and sleeve seam texture fill the frame, jacket detail readable'],
    target: ['snaps fingers beside the hip, jacket front sharp','claps hands low twice, panels bouncing readable','waves one hand overhead, shoulder line readable','taps one heel in place, pattern swinging gently'],
    fabric: ['shoulder structure holds its shape through the sway, pattern never warps'],
    reveal: ['continuing the same bounce softer, jacket front settling flat'] },
  outer: { photo: ['standing at the spot with panels falling open naturally, motif centered, movement not yet started','standing three-quarter at the spot, border detail readable, movement not yet started'],
    detail: ['border pattern and fringe ends in macro, motif sharp','inner layer contrast against the motif panel in close view'],
    target: ['wiggles fingers low beside the hips, panels flowing','taps one heel in place, motif bouncing readable','snaps fingers beside the hip, drape swinging gently','claps hands low twice, border detail catching light'],
    fabric: ['fringe ends sway with the movement then settle, motif readable'],
    reveal: ['continuing the same bounce softer, panels settling over the shoulders'] },
  bottom: { photo: ['standing at the spot with feet apart casually, hem detail readable, movement not yet started','standing three-quarter at the spot, side panel line visible, movement not yet started'],
    detail: ['hem stitching and panel detail in macro, texture sharp','front seam and waistband detail in close view, fabric readable'],
    target: ['wiggles fingers low beside the thighs, hem swaying','snaps fingers beside the hip, leg line readable','claps hands low twice, hem bouncing gently','shuffles both feet in place then settles, hem detail visible'],
    fabric: ['side panel detail catches light through the sway, never warping'],
    reveal: ['continuing the same heel-to-toe rock, hem settling readable'] },
  skirt: { photo: ['standing at the spot with hands low, pleats falling naturally, movement not yet started','standing three-quarter at the spot, hem arc readable, movement not yet started'],
    detail: ['pleat fold shadows and hem stitching in macro, texture sharp','waistband seam and pleat tops in close view, drape readable'],
    target: ['wiggles fingers low beside the hips, pleats swaying','snaps fingers beside the hip, hem arc swinging','claps hands low twice, drape bouncing gently','shuffles both feet in place then settles, hem visible'],
    fabric: ['pleat folds open and close softly with the sway, hem readable'],
    reveal: ['continuing the same bounce softer, pleats settling naturally'] },
  dress: { photo: ['standing at the spot with hands low, silhouette centered, movement not yet started','standing three-quarter at the spot, waist drape readable, movement not yet started'],
    detail: ['waist seam and fabric grain in macro, texture sharp','hem stitching and drape flow in close view'],
    target: ['wiggles fingers low beside the hips, drape flowing','snaps fingers beside the hip, silhouette readable','claps hands low twice, hem bouncing gently','taps one heel in place, skirt flow swinging'],
    fabric: ['waist drape creases fold softly through the sway, silhouette readable'],
    reveal: ['continuing the same bounce softer, silhouette settling naturally'] },
  unknown: { photo: ['standing at the spot with hands low, product centered, movement not yet started'],
    detail: ['product edge and surface grain in macro, texture sharp'],
    target: ['snaps fingers beside the hip, product readable','claps hands low twice, product bouncing gently'],
    fabric: ['product surface catches light through the sway, never warping'],
    reveal: ['continuing the same bounce softer, product settling readable'] },
};
for (const cat of Object.keys(CATEGORY_POOLS) as ProductCategory[]) {
  const base = CATEGORY_POOLS[cat], extra = CATEGORY_POOL_EXTRA[cat];
  base.photo.push(...extra.photo); base.detail.push(...extra.detail);
  base.target.push(...extra.target); base.fabric.push(...extra.fabric);
  base.reveal.push(...extra.reveal);
}
// Tangga shot per kategori: bawahan/rok/dress wajib kaki+hem utuh
// (medium/waist-up memotong jualan produknya); faceless wajib neck-down
// (wide full shot melawan crop collarbone-down).
export const shotArcFor = (category: ProductCategory, isFaceless?: boolean): string[] => {
  if (isFaceless) {
    return (category === 'bottom' || category === 'skirt' || category === 'dress')
      ? ['neck-down full-length shot, head outside frame, legs and hem fully visible', 'neck-down wide shot, head outside frame, waistband to hem visible', 'detail close shot', 'neck-down medium shot, head outside frame, hem visible', 'neck-down wide shot, head outside frame, legs and hem fully visible']
      : ['neck-down wide shot, head outside frame, torso and product fully visible', 'neck-down medium shot, head outside frame', 'detail close shot', 'neck-down medium close shot, head outside frame', 'neck-down medium shot, head outside frame'];
  }
  if (category === 'bottom' || category === 'skirt' || category === 'dress')
    return ['wide full shot, legs and hem fully visible', 'wide full shot, waistband to hem visible', 'detail close shot', 'medium wide shot, hem fully visible', 'wide full shot, legs and hem fully visible'];
  if (category === 'outer' || category === 'jacket')
    return ['wide full shot', 'medium shot', 'detail close shot', 'medium close shot', 'medium shot'];
  return ['wide full shot', 'medium shot', 'detail close shot', 'medium close shot', 'medium shot'];
};
const HOP_RE = /\bhops?\b|\bhopping\b/i;
const ENERGETIC_RE = /\bhops?\b|lifts one knee|marches in place|jazz hands|fist-pumps/i;
// Filter kesesuaian teks pool terhadap kategori + chaos. Ini akar poin
// 1/2/4/5/8: pool yang sama tidak boleh diundi untuk semua produk.
export const categoryTextOk = (text: string, category: ProductCategory = 'unknown', chaosLevel: number = 3): boolean => {
  const t = (text || '').toLowerCase();
  // Lompat: hanya chaos tinggi dan kategori yang masuk akal.
  if (HOP_RE.test(t) && (chaosLevel < 4 || ['skirt', 'dress', 'jacket', 'outer'].includes(category))) return false;
  if (ENERGETIC_RE.test(t) && chaosLevel <= 1) return false;
  if (/lifts one knee/.test(t) && (chaosLevel < 3 || category === 'skirt' || category === 'dress')) return false;
  // Residu template atasan di bawahan/rok.
  if (['bottom', 'skirt', 'dress'].includes(category) &&
      /sleeve cuff|beside the chest|past the chest|thumbs-up toward camera beside the chest|taps the product front|brushes dust off the product front|chest design|front design|hood only|chest opens|chest[- ]level/.test(t)) return false;
  if (category === 'dress' && /sleeve cuff|taps the product front|brushes dust off/.test(t)) return false;
  // Hood/drawstring hanya hoodie; gesper hanya jaket; motif hanya outer/dress/top berdesain.
  if (/\bhood\b/.test(t) && category !== 'hoodie') return false;
  if (/drawstring/.test(t) && category !== 'hoodie') return false;
  if (/metal clasp|fastening detail/.test(t) && category !== 'jacket') return false;
  if (/leg line|waistband to hem|side leg panel/.test(t) && category !== 'bottom') return false;
  if (/pleat/.test(t) && !['skirt', 'bottom', 'dress'].includes(category)) return false;
  // Arah tubuh melawan lock: profil samping/twist/pantulan/cermin.
  if (/side[- ]profile|profile view|reflection double|twists? (shoulders|torso|body)|three-quarter then returns/.test(t)) return false;
  if (/lip balm.*phone|phone screen as mirror|delivery parcel|outfit on hanger|drink between knees|holding outfit/.test(t)) return false;
  // Prop tangan yang mengancam kontinuitas.
  if (/holding (a |the )?(phone|coffee|cup|bag|drink)|mask under|checks? (the )?phone|sips? (a |the )?drink/.test(t)) return false;
  return true;
};
// Trait karakter tidak praktis untuk kategori/karakter: lutut memar di
// balik celana/rok panjang, headphone leher di hijab, kalung di atas
// hijab, tangan cat di jaket formal, prop kopi/HP/masker di vibe.
export const lookOkForCategory = (look: string, category: ProductCategory = 'unknown', isHijab?: boolean): boolean => {
  const t = (look || '').toLowerCase();
  if (['bottom', 'skirt', 'dress'].includes(category) && /bruised knee|knee bruise|scraped knee/.test(t)) return false;
  if (isHijab && /headphones? around (the )?neck|earphones? around (the )?neck|gold necklace|necklace over/.test(t)) return false;
  if (category === 'jacket' && /paint on (the )?hands|paint-stained hands/.test(t)) return false;
  if (/holding (a |the )?(phone|coffee|cup|bag|drink)|mask under (the )?chin|iced coffee in hand|coffee cup in hand/.test(t)) return false;
  return true;
};
export const scrubLookForCategory = (look?: string, category: ProductCategory = 'unknown', isHijab?: boolean): string | undefined => {
  if (!look) return look;
  if (lookOkForCategory(look, category, isHijab)) return look;
  const kept = look.split(/(?<=[.!?])\s+/).flatMap(sentence =>
    sentence.split(/,\s+/).filter(clause => clause.trim() && lookOkForCategory(clause, category, isHijab)));
  return kept.join(', ').replace(/\s+([.!?])/g, '$1').replace(/,\s*,+/g, ',').trim() || look;
};

export interface ValidatePlanOptions { category?: ProductCategory; chaosLevel?: number; isFaceless?: boolean; isHijab?: boolean }
export const validateScenePlans = (plans: ScenePlan[], locationDesc?: string, lookDesc?: string, vopts: ValidatePlanOptions = {}): string[] => {
  const category = vopts.category || plans[0]?.category || 'unknown';
  const chaosLevel = vopts.chaosLevel ?? 3;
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
  // Kuota sisi: scene belakang hanya sah bila memang direncanakan;
  // detail-close wajib sisi belakang bila ada scene belakang (desain
  // belakang dapat close-up). Turn-reveal DILARANG: depan/belakang
  // terpisah, tidak ada putaran 180 dalam scene mana pun.
  const sides = plans.map(p => p.side || 'front');
  if (sides.some(x => x !== 'front')) {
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
    if (p.spot !== p.photoSpot) errs.push(`continuity-photo-video-spot:${p.index}`);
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
    if ((p.side || 'front') === 'back' && /facing camera|front (design )?(fully )?visible|front facing|product front/i.test(p.photoAction)) errs.push(`back-photo-front-action:${p.index}`);
    // Scene belakang: glance/look over shoulder memutar torso dan
    // menampilkan wajah, melawan face-not-visible + risiko torso turn.
    if ((p.side || 'front') === 'back' && /\b(glanc\w*|look\w*|peek\w*|turn\w* (her|his|their|the)? ?(head|face))[^|]*\bover (one|the) shoulder\b/i.test(all)) errs.push(`back-glance-over-shoulder:${p.index}`);
    // Spot cermin dilonggarkan untuk scene depan semua generate;
    // scene belakang tetap tanpa cermin/kaca agar pantulan tidak
    // menampilkan sisi depan/wajah melawan back perspective.
    if ((p.side || 'front') === 'back' && (GLASS_WINDOW_SPOT_RE.test(p.spot) || GLASS_WINDOW_SPOT_RE.test(p.photoSpot))) errs.push(`glass-window-spot-back:${p.index}`);
    if (/180[- ]degree turn|turn[- ]reveal|turns? (her|his|their|the) back to/i.test(all)) errs.push(`turn-reveal-forbidden:${p.index}`);
    if (!spotContextOk(p.spot, p.area, locationDesc) || !spotContextOk(p.photoSpot, p.area, locationDesc)) errs.push(`spot-context:${p.index}`);
    if (/against the (chest|product)|strap across|covering the product/.test(p.prop)) errs.push(`prop-covers:${p.index}`);
    if (/\bfreeze\b/i.test(all)) errs.push(`early-freeze:${p.index}`);
    if (p.photoAction.toLowerCase().includes(p.beats[0].action.toLowerCase())) errs.push(`photo-beat1-verbatim:${p.index}`);
    if (targetSemanticKey(p.photoAction) === targetSemanticKey(p.targetAction)) errs.push(`photo-target-leak:${p.index}`);
    if (!p.photoLighting.includes(p.photoSpot)) errs.push(`photo-lighting-spot:${p.index}`);
    if (!p.videoLighting.includes(p.spot)) errs.push(`video-lighting-spot:${p.index}`);
    if (spotDistance(p.area, p.spot, p.photoSpot, locationDesc) !== 0) errs.push(`continuity-spot-distance:${p.index}`);
    // Kontinuitas per scene: satu spot tetap, satu gerakan diteruskan,
    // tidak ada elemen/prop baru, kamera tidak memindahkan lokasi.
    const beatText = p.beats.map(b => b.action).join(' | ');
    if (CONTINUITY_RELOCATE_RE.test(`${beatText} | ${p.chain} | ${p.targetAction}`)) errs.push(`continuity-relocate:${p.index}`);
    if (CONTINUITY_NEW_ELEMENT_RE.test(all)) errs.push(`continuity-new-element:${p.index}`);
    if (CONTINUITY_NEW_PROP_RE.test(`${beatText} | ${p.targetAction} | ${p.prop}`)) errs.push(`continuity-new-prop:${p.index}`);
    if (p.prop !== NO_ADDED_PROP) errs.push(`continuity-prop-added:${p.index}`);
    if (p.beats.some(b => CONTINUITY_CAMERA_RE.test(b.camera))) errs.push(`continuity-camera-relocate:${p.index}`);
    if (p.beats.map(b => b.role).join(',') !== 'hook-start,product-reveal,detail-texture,target-candid') errs.push(`continuity-beat-roles:${p.index}`);
    // Beat 2 wajib kelanjutan gerakan yang sama, bukan aksi garment baru.
    if (!/continuing the same/i.test(p.beats[1]?.action || '')) errs.push(`beat2-not-continuation:${p.index}`);
    if (BEAT2_GARMENT_ACTION_RE.test(p.beats[1]?.action || '')) errs.push(`beat2-garment-action:${p.index}`);
    // Kategori produk: residu template kategori lain, lompat chaos
    // rendah/formal, profil samping/twist/pantulan, duduk vs target
    // berdiri, shot memotong hem bawahan, faceless wide/eye-level.
    const planText = [p.photoAction, p.targetAction, p.fabric, p.shot, ...p.beats.map(b => `${b.action} ${b.camera} ${b.product}`)].join(' | ');
    if (!categoryTextOk(planText, category, chaosLevel)) errs.push(`category-residue:${p.index}`);
    if (HOP_RE.test(p.targetAction) && (chaosLevel < 4 || ['skirt', 'dress', 'jacket', 'outer'].includes(category))) errs.push(`hop-chaos-category:${p.index}`);
    if (/side[- ]profile|twists? (shoulders|torso|body)/i.test(planText)) errs.push(`perspective-profile-twist:${p.index}`);
    if (/\b(seated|perched|sitting)\b/i.test(p.photoAction) && /\b(standing|heel|sway|bounce|dance|march|hop)/i.test(p.targetAction)) errs.push(`seated-standing-conflict:${p.index}`);
    if (['bottom', 'skirt', 'dress'].includes(category) && /^(medium shot|medium close shot|waist-up shot)/i.test(p.shot)) errs.push(`shot-crops-hem:${p.index}`);
    if (vopts.isFaceless && (/^wide full shot/i.test(p.shot) || /eye[- ]level/i.test(planText))) errs.push(`faceless-framing:${p.index}`);
    if (vopts.isFaceless && /\b(nodding|grinning|glancing|glances|winking|smiling|laughing)\b/i.test(planText)) errs.push(`faceless-face-action:${p.index}`);
    if (['bottom', 'skirt', 'dress'].includes(category) && /chest[- ]level/i.test(planText)) errs.push(`bottom-chest-camera:${p.index}`);
    if (p.shot.toLowerCase().startsWith('detail close shot') && (p.side || 'front') === 'front' &&
        !/detail|texture|motif|hem|pleat|clasp|drawstring|pattern|artwork|lettering|seam|waistband|fringe|border/i.test(p.beats[2]?.action || '')) errs.push(`detail-not-product:${p.index}`);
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
  [/\b(jalanan|street corner|sidewalk|trotoar|zebra crossing)\b/i, ['street']],
  [/\b(kamar kos|bedroom|kamar tidur|boarding room)\b/i, ['home']],
  [/\b(sekolah|school corridor)\b/i, ['campus']],
  [/\b(bandara|airport terminal)\b/i, ['airport']],
  [/\b(padel)\b/i, ['gym']],
  [/\b(warteg|angkringan)\b/i, ['cafe', 'market']],
  [/\b(matcha bar)\b/i, ['cafe']],
  [/\b(skatepark)\b/i, ['street', 'venue']],
  [/\b(wisuda|graduation|toga)\b/i, ['campus']],
  [/\b(pecel lele)\b/i, ['market', 'street']],
  [/\b(ojol|ojek online)\b/i, ['transit', 'street', 'parking', 'market']],
  [/\b(festival|konser|gig)\b/i, ['venue']],
  [/\b(airplane|pesawat|flight|terbang)\b/i, ['airport']],
  [/\b(travel|traveling|travelling|liburan|wisata)\b/i, ['airport', 'transit', 'coastal', 'nature']],
  [/\b(drive|driving|road trip|nyetir|berkendara)\b/i, ['street', 'parking', 'transit']],
];
// Aktivitas/strategi tidak boleh menjanjikan prop atau tangan menutup
// desain yang dilarang prompt final (plastic bag, phone, hand over print).
export const STRATEGY_CONTRADICTION_RE = /\b(mask under (the )?chin|masker di dagu|holding (a )?(coffee|cup of coffee)|pegang kopi|muddy festival|festival lumpur|night run|lari malam|formal evening guest|tamu formal|plastic bag|kantong plastik|shopping bag|paper bag|tote bag|hand over (the )?(print|design|logo|chest)|tangan menutup|menutupi (print|desain|logo|dada)|holding (a |the )?(phone|bag|drink|cup)|checks? (the |her |his )?phone|main (hp|ponsel)|pegang (hp|ponsel|kantong)|sips? (a |the )?drink|iced tea)\b/i;
export const scrubStrategyContradictions = (text: string): string => {
  if (!text) return '';
  const kept = text.split(/(?<=[.!?])\s+/).flatMap(sentence =>
    sentence.split(/,\s+/).filter(clause => clause.trim() && !STRATEGY_CONTRADICTION_RE.test(clause)));
  return kept.join(', ').replace(/\s{2,}/g, ' ').replace(/\s+([.!?])/g, '$1').trim();
};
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
    const sharedTargetSem = sets[j].filter(p => aTargetSem.has(targetSemanticKey(p.targetAction))).length;
    if (sharedTargetSem > 0) errs.push(`target-semantic-repeat:${i}-${j}:${sharedTargetSem}`);
    if (sets[i][0]?.area !== sets[j][0]?.area) continue;
    // Batas overlap berskala: di area 12 spot dengan n=10, overlap minimum
    // matematis 8; batas tetap 2/3 hanya feasible untuk n=5.
    const context = contextSpots(sets[i][0].area);
    // Pool efektif bisa menyusut (Faceless tanpa spot kaca/refleksi):
    // batas overlap dihitung dari pool yang benar-benar boleh diundi,
    // bukan pool area penuh yang mustahil dicapai.
    const effective = context.length;
    const areaCount = effective || 12;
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
  const category = opts.category || 'unknown';
  const catPools = CATEGORY_POOLS[category];
  const clean = (pool: string[]) => pool.filter(p =>
    !(opts.isFaceless && FACE_RE.test(p)) && !(opts.isHijab && HIJAB_RE.test(p)) && spotSemanticOk(p, area) && accessoryOk(p, opts.lookDesc)
    && categoryTextOk(p, category, opts.chaosLevel));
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
  const candidates = shuffle([...areaSpots]);
  while (spots.length < n && candidates.length) {
    let best = candidates[0], bestScore: number[] | null = null;
    for (const cand of candidates) {
      const trial = [...spots, cand];
      const overlaps = prevSets.map(prev => trial.filter(sp => prev.has(sp)).length);
      // Klaster rute: spot antar-scene berdekatan dan terkorelasi.
      const adjacent = spots.filter(sp => Math.abs(areaSpots.indexOf(sp) - areaSpots.indexOf(cand)) <= 2).length;
      const score = [Math.max(0, ...overlaps), overlaps.reduce((a, b) => a + b, 0), -adjacent, spotUseCount(cand)];
      if (!bestScore || score.some((v, i) => v !== bestScore![i] && v < bestScore![i] && score.slice(0, i).every((u, j) => u === bestScore![j]))) { best = cand; bestScore = score; }
    }
    spots.push(best); candidates.splice(candidates.indexOf(best), 1);
  }
  // Spot cermin hanya untuk scene depan: tukar spot cermin yang jatuh
  // di indeks belakang dengan spot non-cermin scene depan (set spot dan
  // urutan rute tidak berubah, hanya penugasan sisi yang diselaraskan).
  for (let i = 0; i < spots.length; i++) {
    if (sides[i] === 'back' && GLASS_WINDOW_SPOT_RE.test(spots[i])) {
      const j = spots.findIndex((sp, k) => sides[k] === 'front' && !GLASS_WINDOW_SPOT_RE.test(sp));
      if (j >= 0) { [spots[i], spots[j]] = [spots[j], spots[i]]; }
      else {
        const alt = areaSpots.find(sp => !spots.includes(sp) && !GLASS_WINDOW_SPOT_RE.test(sp));
        if (alt) spots[i] = alt;
      }
    }
  }
  spots.forEach(markSpotUsed);
  // Kontinuitas per scene: spot foto = spot video scene yang sama.
  // Beda scene spotnya berbeda (berdekatan, satu area), tapi dalam satu
  // scene karakter tidak berpindah spot dari foto ke akhir video.
  const photoSpots: string[] = [...spots];
  const shotsArc = shotArcFor(category, opts.isFaceless);
  // Shot kategori (neck-down/hem utuh) tidak ada di POOL_SHOT generik:
  // rakit dari arc kategori + komposisi pool, tetap satu sumber shot.
  const compositions = ['subject left third, foreground depth blur', 'subject center, leading lines to product', 'subject right third, negative space left', 'off-center subject, spot depth behind', 'subject left third, leading lines to product'];
  const categoryShots = [...new Set(shotsArc)].flatMap(arc => compositions.map(c => `${arc}, ${c}`));
  const shotPool = [...categoryShots, ...clean(POOL_SHOT).filter(shotCompositionOk)]
    .filter(sh => categoryTextOk(sh, category, opts.chaosLevel))
    .filter(sh => !opts.isFaceless || !/^wide full shot/i.test(sh))
    .filter(sh => !['bottom', 'skirt', 'dress'].includes(category) || !/^(medium shot|medium close shot|waist-up shot)/i.test(sh))
    .filter(sh => !['bottom', 'skirt', 'dress'].includes(category) || !/tight crop|subject low in frame/i.test(sh))
    .filter(sh => !opts.isFaceless || /^neck-down|^detail close shot/i.test(sh));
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
  const families = shuffle(['start-in-place', 'reveal-touch', 'detail-texture', 'gesture-reaction', 'closing-reaction'])
    .concat(shuffle(['start-in-place', 'reveal-touch', 'detail-texture', 'gesture-reaction', 'closing-reaction'])).slice(0, n);
  const startPool = clean(POOL_BEAT_START);
  const startBackPool = clean(START_BACK);
  const starts: string[] = [];
  for (let i = 0; i < n; i++) {
    const pool = sides[i] === 'back' ? startBackPool : startPool;
    const cands = shuffle(pool.filter(e => !starts.includes(e) && !recent.has(e)));
    const fallback = shuffle(pool.filter(e => !starts.includes(e)));
    const pick = cands[0] || fallback[0] || pool[0];
    starts.push(pick); recent.add(pick);
  }
  const reveals = pickBiased(clean(catPools.reveal.map(r => r.replace(/^continuing the same [^,]+, /, ''))), clean(POOL_BEAT_REVEAL), n, recent);
  const revealsBack = pickDistinct(clean(REVEAL_BACK), n, recent);
  const details = pickBiased(clean(catPools.detail), clean(POOL_BEAT_DETAIL), n, recent);
  const detailsBack = pickDistinct(clean(DETAIL_BACK), n, recent);
  const detailsFrontDesign = pickDistinct(clean(DETAIL_FRONT_DESIGN), n, recent);
  // Anti-repeat target lintas konsep: semantik target konsep sebelumnya
  // dicatat di recentPicks (__targetsem:<key>:<hitungan>); sampling
  // mengutamakan semantik yang belum pernah jadi target konsep lain.
  const prevTargetSemCount = (key: string): number =>
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter(k => recent.has(`__targetsem:${key}:${k}`)).length;
  // Target semantik unik dalam konsep: satu keluarga makna per scene.
  const closingPool = [...shuffle(clean(catPools.target.flatMap(t => CLOSE_B.map(b => `${t}, ${b}`)))), ...shuffle(clean(POOL_BEAT_CLOSING))]
    .sort((a, b) => prevTargetSemCount(targetSemanticKey(a)) - prevTargetSemCount(targetSemanticKey(b)));
  const closings: string[] = []; const usedSem = new Set<string>();
  for (const c of closingPool) { const k = targetSemanticKey(c); if (!usedSem.has(k) && prevTargetSemCount(k) === 0 && !recent.has(c)) { closings.push(c); usedSem.add(k); if (closings.length === n) break; } }
  for (const c of closingPool) { if (closings.length === n) break; const k = targetSemanticKey(c); if (!usedSem.has(k) && prevTargetSemCount(k) === 0 && !closings.includes(c)) { closings.push(c); usedSem.add(k); } }
  for (const c of closingPool) { if (closings.length === n) break; const k = targetSemanticKey(c); if (!usedSem.has(k) && !closings.includes(c)) { closings.push(c); usedSem.add(k); } }
  closings.forEach(c => recent.add(c));
  // Kandidat target belakang: urut semantik aksi dasar yang belum dipakai
// konsep sebelumnya dulu, semantik unik di depan; kandidat cadangan
// TIDAK di-commit ke recent (hanya target terpilih yang di-commit),
// agar varian aksi dasar lain tidak ikut habis.
  const closingsBack = (() => {
    const pool = shuffle(clean(CLOSE_BACK))
      .sort((a, b) => prevTargetSemCount(targetSemanticKey(a)) - prevTargetSemCount(targetSemanticKey(b)));
    const seenSem = new Set<string>(); const head: string[] = []; const tail: string[] = [];
    for (const c of pool) { const k = targetSemanticKey(c); if (!seenSem.has(k)) { seenSem.add(k); head.push(c); } else tail.push(c); }
    return [...head, ...tail].slice(0, Math.max(n * 3, 12));
  })();
  // Prop dihapus: tidak ada barang tambahan di scene mana pun.
  const fabrics = pickBiased(clean(catPools.fabric.flatMap(f => ['realistic gravity', 'texture stays sharp'].map(b => `${f}, ${b}`))), clean(POOL_FABRIC), n, recent);
  const chains = pickDistinct(clean(POOL_CHAIN), n, recent);
  // Interupsi dihapus: tidak ada elemen baru masuk frame di tengah beat.
  // Aksi foto per scene: seated/perched hanya bila spot foto bisa diduduki.
  const photoActionCatPool = clean(catPools.photo);
  const photoActionPool = clean(PHOTO_ACTIONS);
  const photoActionBackPool = clean(PHOTO_ACTIONS_BACK);
  const photoActions: string[] = [];
  for (let i = 0; i < n; i++) {
    const pool = sides[i] === 'back' ? photoActionBackPool : photoActionPool;
    const ok = (a: string) => !/seated or perched/i.test(a) || seatSpotOk(photoSpots[i]);
    const catCands = sides[i] === 'back' ? [] : shuffle(photoActionCatPool.filter(a => ok(a) && !photoActions.includes(a) && !recent.has(a)));
    const cands = [...catCands, ...shuffle(pool.filter(a => ok(a) && !photoActions.includes(a) && !recent.has(a)))];
    // Fallback scene back TIDAK BOLEH jatuh ke pool kategori/depan
    // (facing camera/front visible): pool back hanya 5 entri dan habis
    // lintas konsep via recent, fallback lama mengundi aksi depan.
    const fallback = sides[i] === 'back'
      ? shuffle(pool.filter(a => ok(a) && !photoActions.includes(a)))
      : [...shuffle(photoActionCatPool.filter(a => ok(a) && !photoActions.includes(a))), ...shuffle(pool.filter(a => ok(a) && !photoActions.includes(a)))];
    const pick = cands[0] || fallback[0] || pool.find(ok) || pool[0];
    photoActions.push(pick); recent.add(pick);
  }
  const targets: string[] = [];
  {
    const usedTargetSem = new Set<string>();
    const targetBad = (t: string) => usedTargetSem.has(targetSemanticKey(t)) || prevTargetSemCount(targetSemanticKey(t)) > 0;
    for (let i = 0; i < n; i++) {
      let t = sides[i] === 'back' ? closingsBack[i] : closings[i];
      if (targetBad(t)) {
        // Anti-repeat target berlaku SEMUA sisi: target belakang tidak
        // boleh mengulang aksi dasar konsep sebelumnya (sufiks beda
        // tetap dihitung aksi yang sama).
        const pool = sides[i] === 'back' ? closingsBack : closings;
        const alt = pool.find(c => !targets.includes(c) && !targetBad(c))
          || pool.find(c => !targets.includes(c) && !usedTargetSem.has(targetSemanticKey(c)));
        if (alt) t = alt;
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
      ? c.replace(/frontal/g, 'rear').replace('arcs a small step left', 'arcs a small step left, back design stays readable').replace('arcs a small step right', 'arcs a small step right, back design stays readable')
      : c);
    const isDetailShot = shots[i].toLowerCase().startsWith('detail close shot');
    const detailAction = side === 'back' ? detailsBack[i]
      : isDetailShot && category === 'top' ? detailsFrontDesign[i] : details[i];
    const beats: BeatPlan[] = [
      { time: '0.0-2.0s', role: 'hook-start', action: starts[i], camera: sideCams[0], product: side === 'back' ? 'back design clearly visible from the first frame at the same spot, never covered' : 'product clearly visible from the first frame at the same spot, never covered' },
      { time: '2.0-4.5s', role: 'product-reveal', action: side === 'back' ? revealsBack[i] : `continuing the same in-place movement, ${reveals[i]}`, camera: sideCams[1], product: side === 'back' ? 'back design is the hero, exactly as in the back reference and fully readable' : 'product is the hero, front exactly as in the front reference and drape readable' },
      { time: '4.5-7.0s', role: 'detail-texture', action: `${detailAction}; ${fabrics[i]}`, camera: sideCams[2], product: side === 'back' ? 'back design artwork and lettering in sharp focus, readable, no invented design features' : isDetailShot ? 'product detail exactly as referenced in sharp focus, readable, no invented design features' : 'fabric texture and product detail in focus, no invented product features' },
      { time: '7.0-10.0s', role: 'target-candid', action: target, camera: sideCams[3], product: side === 'back' ? 'back design stays clearly visible, uncovered and readable through the target action, motion continues to the final frame' : 'product stays clearly visible and uncovered through the target action, motion continues to the final frame' },
    ];
    const photoAction = side === 'back'
      ? `${photoActions[i]} at ${photoSpots[i]}; moments before the video target action, not yet performing it; back design fully visible, unobstructed and readable, stylish edgy candid`
      : `${photoActions[i]} at ${photoSpots[i]}; moments before the video target action, not yet performing it; product fully visible, unobstructed, stylish edgy candid`;
    if (i === n - 1) {
      recent.add(`__prevspots:${area}:${spots.join('|')}`);
      recent.add(`__prevunion:${area}:${[...new Set([...spots, ...photoSpots])].join('|')}`);
    }
    return {
      index: i, family: families[i], spot: spots[i], photoSpot: photoSpots[i], area, side,
      shot: shots[i], composition: shots[i].split(', ').slice(1).join(', '), camera: sideCams[1],
      photoAction, targetAction: target, beats,
      category,
      chain: side === 'back' ? 'start pose at the spot -> reveal the back design in place -> continue the same movement into the target action, same spot throughout'
        : chains[i],
      prop: NO_ADDED_PROP, fabric: fabrics[i],
      photoLighting: lightingFor(photoSpots[i], area, side === 'back' ? 'back' : 'front'),
      videoLighting: lightingFor(spots[i], area, side),
      label: `${photoSpots[i].split(' ').slice(0, 4).join(' ')} · ${shots[i].split(',')[0]}${side === 'back' ? ' · tampak belakang' : ''}`,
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
    if (validateScenePlans(last, opts.locationDesc, opts.lookDesc, { category: opts.category, chaosLevel: opts.chaosLevel, isFaceless: opts.isFaceless, isHijab: opts.isHijab }).length === 0) {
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
Video tiap scene: 10 detik, 4 beat. Foto tiap scene: momen pendamping
SEBELUM aksi tujuan video di SPOT YANG SAMA dengan video scene itu,
produk selalu terlihat jelas, aksi tujuan BELUM dimulai di foto
(mis. video menuju fix hair, foto jangan sudah fix hair).
KONTINUITAS PER SCENE: satu scene satu spot tetap dari frame pertama
sampai akhir; karakter sudah berada di spot sejak awal, tidak masuk
frame, tidak pindah lokasi; prop/aksesori hanya yang sudah ada sejak
foto, tidak ada barang/orang/hewan yang muncul tiba-tiba di tengah
video; 4 beat adalah tahapan satu gerakan yang sama diteruskan.
Spot antar-scene berbeda tapi berdekatan dan terkorelasi dalam area yang sama.
Kategori produk konsep ini: ${plans[0]?.category || 'unknown'} (pool shot/target/detail sudah disaring kategori ini; jangan menambah gerakan/template kategori lain). Area spot konsep ini: ${plans[0]?.area || 'street'} (mengikuti lokasi konsep
terundi). Judul, deskripsi, dan narasi WAJIB berada di area itu; JANGAN
mengarang lokasi lain (mis. laundromat/pier/mall) bila area bukan itu.
${plans.map(p => `Scene ${p.index + 1}: side=${p.side || 'front'} (active_reference WAJIB '${p.side || 'front'}'); family=${p.family}; LABEL=${p.label}; spot (foto dan video SAMA)=${p.spot}; lighting=${p.videoLighting}; shot=${p.shot}; composition=${p.composition}; photo companion action=${p.photoAction}; video target action (beat 4 ONLY, never in photo/description/narration as already happening)=${p.targetAction}; prop=${p.prop}; beats: ${p.beats.map(b => `[${b.time} ${b.role}] ${b.action} / camera: ${b.camera}`).join(' | ')}`).join('\n')}
SUMBER TUNGGAL per scene: title/description/narration/visual_logic WAJIB memakai
spot + lighting scene itu persis (bukan spot scene lain). Scene side=back: deskripsi/narasi menyebut desain belakang yang terlihat; foto dan video tampak belakang. Scene side=front: hanya desain depan yang terlihat. TIDAK ADA turn-reveal: model TIDAK PERNAH berbalik/berputar 180 derajat dalam scene mana pun; scene depan tetap depan, scene belakang tetap belakang dari awal sampai akhir.
visual_logic.action_pose = photo companion action; lighting_atmosphere =
lighting scene itu; camera_angle = shot+composition di spot itu. Jangan karang
fitur produk (print/logo/zipper/grafis) yang tidak terverifikasi dari referensi;
deskripsi produk generik, permukaan produk persis referensi i2i. Jangan
menambah prop/aksesori/orang baru di deskripsi, narasi, atau video_logic.
video_logic mengikuti 4 beat + kamera beat persis, satu gerakan diteruskan
di spot yang sama.`;
