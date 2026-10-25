import { iso as localIso } from './lib.js';

// Seed data. Everything here is editable in-app or via JSON import.

const ex = (id, name, o = {}) => ({
  id, name,
  kind: o.kind || 'strength',
  sets: o.sets ?? 3,
  reps: o.reps || '8-10',
  restSec: o.restSec ?? 90,
  startWeight: o.startWeight ?? 0,
  increment: o.increment ?? 2.5,
  durationMin: o.durationMin ?? 0,
  cue: o.cue || '',
});

const cardio = (id, name, durationMin, cue) => ex(id, name, { kind: 'cardio', sets: 1, reps: `${durationMin} min`, restSec: 0, durationMin, cue });

export const ROUTINE = {
  sessionBudgetMin: 75,
  days: [
    {
      id: 'upper-a', name: 'Upper A', focus: 'Push emphasis', weekday: 'mon',
      exercises: [
        cardio('warm-incline-1', 'Incline treadmill walk (warm-up)', 8, '10% incline, 4.5–5 km/h. No holding the rails.'),
        ex('chest-press', 'Machine chest press', { sets: 3, reps: '8-10', restSec: 120, startWeight: 40, cue: 'Shoulder blades pinned, 2s down.' }),
        ex('lat-pulldown', 'Lat pulldown', { sets: 3, reps: '10-12', restSec: 90, startWeight: 45, cue: 'Pull elbows to back pockets.' }),
        ex('db-shoulder-press', 'Seated dumbbell shoulder press', { sets: 3, reps: '8-10', restSec: 90, startWeight: 14, increment: 2, cue: 'Per dumbbell. Back on the pad.' }),
        ex('cable-row', 'Seated cable row', { sets: 3, reps: '10-12', restSec: 90, startWeight: 45, cue: 'Chest tall, pause 1s at the squeeze.' }),
        ex('triceps-pushdown', 'Cable triceps pushdown', { sets: 3, reps: '12-15', restSec: 60, startWeight: 20, cue: 'Elbows glued to ribs.' }),
        ex('db-curl', 'Dumbbell curl', { sets: 3, reps: '10-12', restSec: 60, startWeight: 10, increment: 2, cue: 'Per dumbbell. No swinging.' }),
        cardio('bike-intervals-1', 'Bike intervals (finisher)', 15, '1 min hard / 2 min easy × 5.'),
      ],
    },
    {
      id: 'lower-a', name: 'Lower A', focus: 'Quads + hinge', weekday: 'tue',
      exercises: [
        cardio('warm-bike-1', 'Stationary bike (warm-up)', 8, 'Easy spin, cadence 80+.'),
        ex('leg-press', 'Leg press', { sets: 4, reps: '10-12', restSec: 120, startWeight: 75, increment: 5, cue: 'Full depth you control. Never lock the knees.' }),
        ex('db-rdl', 'Dumbbell Romanian deadlift', { sets: 3, reps: '8-10', restSec: 120, startWeight: 10, increment: 2, cue: 'Per dumbbell. Hips back, flat back, feel hamstrings.' }),
        ex('leg-curl', 'Lying/seated leg curl', { sets: 3, reps: '10-12', restSec: 75, startWeight: 45, cue: 'Slow on the way back.' }),
        ex('leg-extension', 'Leg extension', { sets: 3, reps: '12-15', restSec: 60, startWeight: 35, cue: 'Pause at the top.' }),
        ex('calf-raise', 'Standing calf raise', { sets: 3, reps: '12-15', restSec: 60, startWeight: 40, increment: 5, cue: 'Full stretch at the bottom.' }),
        ex('plank', 'Plank', { kind: 'bodyweight', sets: 3, reps: '30s', restSec: 45, increment: 0, cue: 'Squeeze glutes. Add 5s per week.' }),
        cardio('incline-finisher-1', 'Incline walk (finisher)', 15, 'Steady pace, nasal breathing.'),
      ],
    },
    {
      id: 'conditioning', name: 'Engine', focus: 'Conditioning + core', weekday: 'wed',
      exercises: [
        cardio('rower-warm', 'Rower (warm-up)', 5, 'Legs-body-arms. Easy.'),
        cardio('zone2-walk', 'Zone 2 incline walk', 30, 'You can talk, but not sing. HR ~ 120–135.'),
        ex('farmer-carry', 'Farmer carry', { sets: 4, reps: '30m', restSec: 60, startWeight: 20, increment: 2, cue: 'Per hand. Tall, slow, controlled.' }),
        ex('back-extension', '45° back extension', { kind: 'bodyweight', sets: 3, reps: '10', restSec: 60, increment: 0, cue: 'Neutral spine. Stop at a straight line, no arching at the top. Glutes do the work.' }),
        ex('dead-bug', 'Dead bug', { kind: 'bodyweight', sets: 3, reps: '10/side', restSec: 45, increment: 0, cue: 'Low back pressed into the floor.' }),
        ex('cable-woodchop', 'Cable woodchop', { sets: 3, reps: '12/side', restSec: 45, startWeight: 20, cue: 'Rotate from the hips.' }),
        cardio('mobility', 'Mobility flow', 10, 'Hips, T-spine, hamstrings. Breathe.'),
      ],
    },
    {
      id: 'upper-b', name: 'Upper B', focus: 'Pull emphasis', weekday: 'thu',
      exercises: [
        cardio('warm-rower-2', 'Rower (warm-up)', 8, 'Easy, build the last 2 min.'),
        ex('neutral-pulldown', 'Neutral-grip pulldown', { sets: 4, reps: '8-10', restSec: 120, startWeight: 35, cue: 'Chest up, pull the handle to your upper chest.' }),
        ex('incline-db-press', 'Incline dumbbell press', { sets: 3, reps: '8-10', restSec: 120, startWeight: 12.5, increment: 2, cue: 'Per dumbbell. 30° bench.' }),
        ex('neutral-cable-row', 'Seated cable row (neutral grip)', { sets: 3, reps: '10-12', restSec: 90, startWeight: 30, cue: 'Chest tall, elbows close. Use straps if your grip gives out first.' }),
        ex('cable-lateral', 'Cable lateral raise', { sets: 3, reps: '12-15', restSec: 60, startWeight: 5, increment: 1.25, cue: 'Lead with the elbow.' }),
        ex('face-pull', 'Face pull', { sets: 3, reps: '15', restSec: 60, startWeight: 20, cue: 'Thumbs back, elbows high. Shoulder health.' }),
        ex('hammer-curl', 'Hammer curl', { sets: 2, reps: '12', restSec: 60, startWeight: 6, increment: 2, cue: 'Per dumbbell.' }),
        ex('overhead-triceps', 'Overhead cable triceps extension', { sets: 2, reps: '12', restSec: 60, startWeight: 20, cue: 'Full stretch.' }),
        cardio('bike-finisher-2', 'Bike steady (finisher)', 12, 'Moderate, constant.'),
      ],
    },
    {
      id: 'lower-b', name: 'Lower B', focus: 'Glutes + single leg', weekday: 'fri',
      exercises: [
        cardio('warm-bike-2', 'Stationary bike (warm-up)', 8, 'Easy spin.'),
        ex('goblet-squat', 'Goblet squat to box', { sets: 4, reps: '8-10', restSec: 120, startWeight: 16, increment: 2, cue: 'Sit back to the box, stand tall.' }),
        ex('hip-thrust', 'Hip thrust (machine or barbell)', { sets: 3, reps: '8-10', restSec: 90, startWeight: 30, increment: 5, cue: '2s pause at the top, chin tucked, shins vertical. Feel glutes, not hamstrings.' }),
        ex('cable-pull-through', 'Cable pull-through', { sets: 3, reps: '12', restSec: 75, startWeight: 20, cue: 'Hips back, soft knees, squeeze glutes to stand. Low back stays neutral.' }),
        ex('seated-leg-curl', 'Seated leg curl', { sets: 3, reps: '12', restSec: 60, startWeight: 50, cue: 'Hips pinned.' }),
        ex('seated-calf', 'Seated calf raise', { sets: 3, reps: '15', restSec: 45, startWeight: 60, increment: 5, cue: 'Pause at the bottom.' }),
        ex('pallof-press', 'Pallof press', { sets: 3, reps: '12/side', restSec: 45, startWeight: 10, cue: 'Anti-rotation. Do not let it twist you.' }),
        cardio('incline-finisher-2', 'Incline walk (finisher)', 12, 'Cool down.'),
      ],
    },
  ],
};

// Product catalog for S-kaupat (Prisma Kuopio). Products picked on price and quality from live Prisma Kuopio data (2026-10-19);
// prices are approximate — tap a price in the shopping list to correct it. Products without a link fall back to a search.
const prod = (id, name, search, packQty, unit, price, url = '', pantry = false) =>
  ({ id, name, search, packQty, unit, price, url: url ? `https://www.s-kaupat.fi/tuote/${url}` : '', pantry });
const PANTRY = true;

export const PRODUCTS = [
  prod('chicken-breast', 'Chicken fillet minute steaks, unseasoned (Kariniemen 690 g)', 'kananpojan minuuttipihvi maustamaton', 690, 'g', 7.99, 'kariniemen-kananpojan-minuuttipihvi-maustamaton-690-g/6409100028121'),
  prod('chicken-thigh', 'Chicken thigh fillet, unseasoned (Kotimaista 600 g)', 'kanan paistileike maustamaton', 600, 'g', 5.99, 'kotimaista-kanan-paistileike-maustamaton-600g/6414891801051'),
  prod('turkey-mince', 'Chicken mince 4% (Kotimaista)', 'kanan jauheliha 4%', 400, 'g', 3.25, 'kotimaista-kanan-jauheliha-4-400-g/6414891801488'),
  prod('beef-mince', 'Beef mince 10% (Atria Parempi)', 'naudan jauheliha 10%', 400, 'g', 5.99, 'atria-parempi-nauta-jauheliha-10-400g/6407840041172'),
  prod('beef-strips', 'Beef strips (Kotimaista)', 'naudan paistisuikale', 400, 'g', 9.9, 'kotimaista-naudan-paistisuikale-400g/6414893500976'),
  prod('salmon', 'Salmon fillet, frozen (Rainbow)', 'lohifilee', 250, 'g', 11.29, 'rainbow-250g-lohifilee-pakaste/7340011484592'),
  prod('tuna', 'Tuna flakes in water (Xtra, drained)', 'tonnikala vedessä', 105, 'g', 0.65, 'xtra-tonnikalaa-hienonnettuna-vedessa-msc-150105g/7340191188419'),
  prod('eggs', 'Free-range eggs M10 (Kotimaista)', 'kananmuna 10 kpl', 10, 'pcs', 1.95, 'kotimaista-vapaan-kanan-munat-m10/6414893094918'),
  prod('egg-whites', 'Egg whites (Dava whitePRO 1 kg)', 'munanvalkuainen', 1000, 'ml', 8.99, 'dava-whitepro-vapaa-kananmunan-valkuainen-1-kg/5701607585789'),
  prod('whey', 'Whey protein, unflavoured (SportLife Whey100 700 g)', 'heraproteiini', 700, 'g', 26.95, 'sportlife-nutrition-whey100-700g-maustamaton-heraproteiinijauhe/6430018361628', PANTRY),
  prod('skim-milk', 'Skimmed milk (Kotimaista)', 'rasvaton maito', 1000, 'ml', 0.77, 'kotimaista-rasvaton-maito-1l/6415712506032'),
  prod('greek-yogurt', 'Greek yogurt 0% (Salakis 900 g)', 'kreikkalainen jogurtti 0%', 900, 'g', 4.19, 'salakis-kreikkalainen-jogurtti-0-900g/7310867800624'),
  prod('protein-rahka', 'Plain fat-free quark (Xtra 500 g)', 'maustamaton rasvaton rahka', 500, 'g', 1.49, 'xtra-maustamaton-rasvaton-rahka-500-g/6414893393004'),
  prod('cottage', 'Cottage cheese 0.2% (Coop 400 g)', 'raejuusto rasvaton', 400, 'g', 1.69, 'coop-400-g-0-2-vahalaktoosinen-raejuusto/7340191178304'),
  prod('light-cheese', 'Grated cheese 15% (Xtra 500 g)', 'juustoraaste 15%', 500, 'g', 4.75, 'xtra-juustoraaste-15-rasvaa-500g/7340011300106'),
  prod('light-mozzarella', 'Light mozzarella 10% (Xtra 125 g)', 'mozzarella 10%', 125, 'g', 1.15, 'xtra-mozzarellajuusto-210125g-10-rasvaa/7340011436898'),
  prod('parmesan', 'Parmigiano Reggiano 12 mo (Coop 150 g)', 'parmigiano reggiano', 150, 'g', 4.15, 'coop-parmigiano-reggiano-juusto-12kk-150g-san/7340191182585'),
  prod('cooking-cream', 'Light cooking cream 10% (Kotimaista 2 dl)', 'kevytkerma 2 dl', 200, 'ml', 0.93, 'kotimaista-kevytkerma-2-dl-laktoositon-uht/6414893391307'),
  prod('oats', 'Rolled oats 1 kg (Kotimaista)', 'kaurahiutale 1 kg', 1000, 'g', 0.97, 'kotimaista-kaurahiutale-1-kg/6415712000813', PANTRY),
  prod('granola', 'Granola, raspberry & cocoa (Coop 450 g)', 'granola', 450, 'g', 3.59, 'coop-granola-vadelma-ja-kaakao-450-g/7340191159600'),
  prod('bread', 'Whole-grain rye bread (Fazer Real Ruis 360 g, ~9 slices)', 'täysjyväruisleipä', 9, 'slices', 1.75, 'fazer-real-ruis-360g-taysjyvaruisleipa/6413467589508'),
  prod('basmati', 'Basmati rice 1 kg (Xtra)', 'basmatiriisi 1 kg', 1000, 'g', 2.75, 'xtra-basmati-pitkajyvainen-riisi-1-kg/7340191184169', PANTRY),
  prod('pasta', 'Wholegrain penne (Coop 500 g)', 'täysjyväpenne', 500, 'g', 1.39, 'coop-penne-rigate-taysjyvapasta-500-g/7340191177529'),
  prod('egg-noodles', 'Egg noodles (Coop 250 g)', 'munanuudelit', 250, 'g', 0.93, 'coop-taste-of-asia-munanuudelit-250-g/7340011317869'),
  prod('potatoes', 'Waxy potatoes 2 kg (Kotimaista)', 'kiinteä peruna 2 kg', 2000, 'g', 1.59, 'kotimaista-kiintea-peruna-2-kg/6414894501224'),
  prod('rice-cakes', 'Rice cakes, sea salt (Coop 100 g)', 'riisikakut', 12, 'pcs', 0.59, 'coop-riisikakut-merisuola-100-g/7340191159570'),
  prod('kidney-beans', 'Kidney beans (Xtra, drained)', 'kidneypavut', 230, 'g', 0.75, 'xtra-punaiset-kidneypavut-suolaliemessa-380230-g/7340191171534'),
  prod('chopped-tomato', 'Chopped tomatoes (Xtra 400 g)', 'tomaattimurska', 400, 'g', 0.32, 'xtra-tomaattimurska-400-g/7340191171480'),
  prod('passata', 'Passata (Coop 500 g)', 'paseerattu tomaatti', 500, 'g', 0.75, 'coop-paseerattu-tomaatti-500-g/7340191180116'),
  prod('salsa', 'Salsa, medium (Coop 300 g)', 'salsakastike', 300, 'g', 1.98, 'coop-salsakastike-medium-300-g/7340191148772'),
  prod('broccoli', 'Broccoli, frozen 1 kg (Xtra)', 'parsakaali pakaste', 1000, 'g', 2.19, 'xtra-parsakaali-1-kg-pakaste/7340191174573'),
  prod('green-beans', 'Green beans, frozen (Coop 500 g)', 'vihreät pavut pakaste', 500, 'g', 1.05, 'coop-ohuet-vihreat-pavut-500-g-pakaste/7340191151376'),
  prod('peas', 'Peas, frozen (Coop 600 g)', 'herneet pakaste', 600, 'g', 1.49, 'coop-herneet-600-g-pakaste/7340191170995'),
  prod('wok-veg', 'Wok vegetables Thai, frozen (Coop 500 g)', 'wokvihannekset', 500, 'g', 1.89, 'coop-taste-of-asia-wokvihannekset-thai-500-g-pakaste/7340191151420'),
  prod('spinach', 'Chopped spinach, frozen (Sellers Brand 450 g)', 'pinaatti pakaste', 450, 'g', 0.79, 'sellers-brand-pinaatti-hienonnettu-450-g-pakaste/5903154545425'),
  prod('pepper', 'Red bell pepper', 'paprika punainen', 200, 'g', 1, 'paprika-punainen/2000631800008'),
  prod('onion', 'Onion 1 kg (Kotimaista)', 'sipuli 1 kg', 1000, 'g', 1.49, 'kotimaista-sipuli-1kg/6414894500029'),
  prod('carrot', 'Carrots 2 kg (Kotimaista)', 'porkkana 2 kg', 2000, 'g', 1.79, 'kotimaista-porkkana-2-kg/6414894502351'),
  prod('garlic', 'Garlic (Coop 100 g)', 'valkosipuli', 100, 'g', 0.79, 'coop-valkosipuli-100-g/6414894501255'),
  prod('ginger', 'Ginger, organic (loose)', 'inkivääri', 100, 'g', 0.54, 'inkivaari-luomu/2001405900009'),
  prod('lemon', 'Lemon', 'sitruuna', 1, 'pcs', 0.62, 'fresh-servant-sitruuna/2005093100000'),
  prod('basil', 'Basil, potted (Järvikylä)', 'basilika ruukku', 1, 'pcs', 1.55, 'jarvikyla-min30g-basilika/6416046672127'),
  prod('cherry-tomato', 'Mini plum tomatoes (500 g)', 'kirsikkatomaatti', 500, 'g', 4.29, 'miniluumutomaatti-500g/8710147606561'),
  prod('berries', 'Mixed berries, frozen (Xtra 500 g)', 'marjasekoitus pakaste', 500, 'g', 3.65, 'xtra-marjasekoitus-500-g-pakaste/7340191153615'),
  prod('banana', 'Banana (Coop)', 'banaani', 6, 'pcs', 1.62, 'coop-banaani/2005603200008'),
  prod('apple', 'Red apples 1 kg (Xtra, ~6 pcs)', 'omena 1 kg', 6, 'pcs', 1.25, 'xtra-punainen-omena-1-kg/6438460817632'),
  prod('almonds', 'Almonds (Coop 200 g)', 'mantelit', 200, 'g', 3.15, 'coop-mantelit-200-g/7340191148307'),
  prod('coconut-milk-light', 'Coconut milk 400 ml (Xtra)', 'kookosmaito', 400, 'ml', 1.15, 'xtra-kookosmaito-400-ml/7340191176027'),
  prod('olive-oil', 'Extra virgin olive oil (La Espaniola 500 ml)', 'oliiviöljy extra virgin', 500, 'ml', 5.29, 'la-espaniola-extra-virgin-oliivioljy-500-ml/8410660105038', PANTRY),
  prod('sesame-oil', 'Toasted sesame oil (Coop 250 ml)', 'seesamiöljy', 250, 'ml', 4.27, 'coop-paahdettu-seesamioljy-250-ml/7340191160996', PANTRY),
  prod('soy-sauce', 'Soy sauce, less salt (Coop 500 ml)', 'soijakastike vähemmän suolaa', 500, 'ml', 3.99, 'coop-taste-of-asia-soijakastike-vahemman-suolaa-500-ml/7340191183650', PANTRY),
  prod('curry-paste', 'Red curry paste (Coop 100 g)', 'punainen currytahna', 100, 'g', 1.34, 'coop-taste-of-asia-punainen-currytahna-100-g/7340191155596', PANTRY),
  prod('stock-cube', 'Vegetable stock cubes 12 pcs (Coop)', 'kasvisliemikuutio', 12, 'pcs', 0.82, 'coop-kasvisliemikuutiot-120-g-12-kpl/7340191152212', PANTRY),
  prod('paprika-spice', 'Paprika powder (Santa Maria 22 g)', 'paprikajauhe', 22, 'g', 0.65, 'santa-maria-22g-paprika/7311311026263', PANTRY),
  prod('chili-spice', 'Chili powder (Meira 22 g)', 'chilijauhe', 22, 'g', 0.99, 'meira-chilijauhe-tulinen-22g/6420101886596', PANTRY),
  prod('fajita-spice', 'Fajita spice mix, mild (Coop 36 g)', 'fajitamauste', 36, 'g', 0.49, 'coop-fajitamausteseos-mild-36-g/7340191154360', PANTRY),
  prod('cinnamon', 'Cinnamon, ground (Meira 27 g)', 'kaneli jauhettu', 27, 'g', 0.85, 'meira-kaneli-jauhettu-27g/6414200136355', PANTRY),
  prod('dill', 'Dill (Järvikylä 50 g)', 'tilli', 50, 'g', 1.29, 'jarvikyla-min50g-tilli/6416046654123'),
];

const ing = (productId, qty) => ({ productId, qty });

export const DISHES = [
  // Breakfast
  { id: 'protein-oats', name: 'Overnight protein oats', slot: 'breakfast', kcal: 480, protein: 40, carbs: 62, fat: 8, prepPortions: 5,
    ingredients: [ing('oats', 60), ing('whey', 30), ing('skim-milk', 200), ing('berries', 100), ing('cinnamon', 1)],
    method: 'Mix in jars the night before (or 5 jars on Sunday). Keeps 4–5 days in the fridge.' },
  { id: 'egg-scramble', name: 'Egg & egg-white scramble + toast', slot: 'breakfast', kcal: 520, protein: 42, carbs: 34, fat: 22, prepPortions: 1,
    ingredients: [ing('eggs', 3), ing('egg-whites', 150), ing('spinach', 50), ing('bread', 2)],
    method: '5 minutes, non-stick pan, spray oil only.' },
  { id: 'yogurt-bowl', name: 'Greek yogurt power bowl', slot: 'breakfast', kcal: 440, protein: 35, carbs: 61, fat: 6, prepPortions: 1,
    ingredients: [ing('greek-yogurt', 300), ing('granola', 40), ing('banana', 1)],
    method: 'Assemble in 2 minutes.' },

  { id: 'rahka-bowl', name: 'Protein rahka, oats & berries bowl', slot: 'breakfast', kcal: 405, protein: 40, carbs: 48, fat: 4, prepPortions: 1,
    ingredients: [ing('protein-rahka', 350), ing('oats', 40), ing('berries', 100), ing('cinnamon', 1)],
    method: 'Two rahka cups in a bowl, oats + frozen berries on top. 2 minutes, zero cooking.' },
  { id: 'egg-muffins', name: 'Egg muffins + toast (prep)', slot: 'breakfast', kcal: 430, protein: 35, carbs: 34, fat: 16, prepPortions: 5,
    ingredients: [ing('eggs', 2), ing('egg-whites', 100), ing('spinach', 30), ing('pepper', 50), ing('light-cheese', 20), ing('bread', 2)],
    method: 'Whisk 10 eggs + 500 ml whites, chopped spinach and pepper, cheese on top. Muffin tin, 20 min at 180°C → 15 muffins = 5 breakfasts of 3. Microwave 40 s.' },

  // Mains (meal prep)
  { id: 'chicken-rice', name: 'Chicken, rice & broccoli', slot: 'main', kcal: 700, protein: 58, carbs: 88, fat: 13, prepPortions: 4,
    ingredients: [ing('chicken-breast', 200), ing('basmati', 100), ing('broccoli', 150), ing('olive-oil', 10), ing('paprika-spice', 2), ing('garlic', 5), ing('lemon', 0.25)],
    method: 'Oven 200°C 22 min for the chicken, rice cooker, steam broccoli. Box it.' },
  { id: 'turkey-chili', name: 'Chicken chili con carne + rice', slot: 'main', kcal: 665, protein: 53, carbs: 86, fat: 12, prepPortions: 5,
    ingredients: [ing('turkey-mince', 200), ing('kidney-beans', 80), ing('chopped-tomato', 150), ing('pepper', 80), ing('onion', 40), ing('basmati', 80), ing('chili-spice', 3), ing('garlic', 5)],
    method: 'One big pot, 35 min simmer. Freezes perfectly.' },
  { id: 'salmon-potato', name: 'Salmon, potatoes & green beans', slot: 'main', kcal: 540, protein: 38, carbs: 50, fat: 20, prepPortions: 3,
    ingredients: [ing('salmon', 150), ing('potatoes', 250), ing('green-beans', 150), ing('lemon', 0.25), ing('dill', 2)],
    method: 'Tray bake 200°C: potatoes 25 min, add salmon + beans for the last 12 min. Eat within 3 days.' },
  { id: 'beef-stirfry', name: 'Beef & veg stir-fry with noodles', slot: 'main', kcal: 600, protein: 50, carbs: 64, fat: 16, prepPortions: 4,
    ingredients: [ing('beef-strips', 180), ing('egg-noodles', 70), ing('wok-veg', 200), ing('soy-sauce', 15), ing('ginger', 5), ing('garlic', 5), ing('sesame-oil', 5)],
    method: 'Hot wok, beef in batches. Undercook veg slightly so it reheats well.' },
  { id: 'fajita-bowl', name: 'Chicken fajita bowl', slot: 'main', kcal: 620, protein: 62, carbs: 60, fat: 15, prepPortions: 4,
    ingredients: [ing('chicken-thigh', 200), ing('basmati', 60), ing('pepper', 100), ing('onion', 50), ing('salsa', 50), ing('light-cheese', 30), ing('fajita-spice', 5)],
    method: 'Sheet pan chicken + peppers 25 min at 210°C. Salsa and cheese added when serving.' },
  { id: 'tuna-pasta', name: 'Tuna pasta bake', slot: 'main', kcal: 555, protein: 51, carbs: 74, fat: 6, prepPortions: 4,
    ingredients: [ing('tuna', 120), ing('pasta', 80), ing('passata', 200), ing('light-mozzarella', 40), ing('peas', 80)],
    method: 'Mix, top with mozzarella, 20 min at 190°C. Slice into boxes.' },

  { id: 'italian-tomato-soup', name: 'Italian tomato soup (pappa al pomodoro) + chicken polpette', slot: 'main', kcal: 570, protein: 56, carbs: 40, fat: 20, prepPortions: 5,
    ingredients: [ing('chopped-tomato', 400), ing('onion', 50), ing('garlic', 6), ing('olive-oil', 5), ing('bread', 1), ing('stock-cube', 0.4), ing('basil', 0.2), ing('turkey-mince', 200), ing('parmesan', 15)],
    method: '1) Soft onion + garlic in the oil, 5 min. 2) Add tomatoes, 300 ml water per portion and the stock cube, simmer 25 min. 3) Tear in the bread and basil, blend half for body. 4) Polpette: chicken mince + a little parmesan + salt/pepper, roll walnut-size balls, bake 15 min at 200°C, drop into the soup. Parmesan on top. Freezes perfectly.' },
  { id: 'bolognese', name: 'Lean beef bolognese', slot: 'main', kcal: 690, protein: 48, carbs: 76, fat: 20, prepPortions: 5,
    ingredients: [ing('beef-mince', 150), ing('passata', 150), ing('onion', 40), ing('carrot', 50), ing('garlic', 5), ing('pasta', 90), ing('parmesan', 10), ing('olive-oil', 5)],
    method: '1) Brown the mince in a hot pot. 2) Add grated carrot, onion, garlic, 5 min. 3) Passata + a splash of water, simmer 20 min. 4) Boil pasta 1 min less than the pack says (it softens when reheated). Box sauce and pasta, parmesan when eating.' },
  { id: 'chicken-curry', name: 'Chicken red curry + rice', slot: 'main', kcal: 620, protein: 50, carbs: 72, fat: 13, prepPortions: 4,
    ingredients: [ing('chicken-breast', 180), ing('coconut-milk-light', 60), ing('curry-paste', 10), ing('wok-veg', 150), ing('basmati', 80)],
    method: '1) Fry the curry paste 1 min. 2) Add diced chicken, 5 min. 3) Coconut milk + frozen veg, simmer 10 min. 4) Rice in the rice cooker. 20 minutes total.' },
  { id: 'lohikeitto', name: 'Lohikeitto (Finnish salmon soup)', slot: 'main', kcal: 540, protein: 35, carbs: 44, fat: 24, prepPortions: 3,
    ingredients: [ing('salmon', 150), ing('potatoes', 200), ing('carrot', 60), ing('onion', 40), ing('cooking-cream', 50), ing('stock-cube', 0.3), ing('dill', 3)],
    method: '1) Potatoes, carrot and onion in 400 ml water per portion with the stock cube, 15 min. 2) Salmon cubes in, 5 min on low heat. 3) Cream + dill, do not boil. Keeps 3 days — mid-week cook.' },

  // Snacks
  { id: 'rahka-snack', name: 'Protein rahka + berries + almonds', slot: 'snack', kcal: 240, protein: 21, carbs: 17, fat: 8, prepPortions: 1,
    ingredients: [ing('protein-rahka', 175), ing('berries', 100), ing('almonds', 15)], method: 'Berries straight from the freezer — they thaw in 10 minutes.' },
  { id: 'eggs-carrots', name: 'Boiled eggs + carrots', slot: 'snack', kcal: 255, protein: 19, carbs: 10, fat: 15, prepPortions: 5,
    ingredients: [ing('eggs', 3), ing('carrot', 100)], method: 'Boil 15 eggs on Sunday (9 min), peel, keep in a box. Carrot sticks next to them.' },
  { id: 'shake-apple', name: 'Protein shake + apple', slot: 'snack', kcal: 240, protein: 27, carbs: 28, fat: 2, prepPortions: 1,
    ingredients: [ing('whey', 35), ing('apple', 1)], method: 'Shaker in the gym bag.' },
  { id: 'cottage-ricecakes', name: 'Cottage cheese & rice cakes', slot: 'snack', kcal: 256, protein: 26, carbs: 29, fat: 4, prepPortions: 1,
    ingredients: [ing('cottage', 200), ing('rice-cakes', 3), ing('cherry-tomato', 80)], method: 'Pepper on top. Done.' },
];

const item = (id, label, time, durationMin, days, alarmMin, note = '', kind = 'routine') =>
  ({ id, label, time, durationMin, days, alarmMin, note, kind, enabled: true });

const WEEKDAYS = ['mon', 'tue', 'wed', 'thu', 'fri'];
const ALL = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

const WEEKEND = ['sat', 'sun'];

// Morning training: out 06:45, home ~08:45 (2h block), shower at home, then work.
export const SCHEDULE = [
  item('wake', 'Wake up + weigh-in', '06:30', 10, ALL, 0, 'Toilet, scale, log it. Glass of water + coffee. Out the door at 06:45.', 'body'),
  item('commute-out', 'Leave for the gym', '06:45', 15, WEEKDAYS, 5, 'Bag packed last night. Shoes on, go. No thinking.', 'gym'),
  item('training', 'Training', '07:00', 75, WEEKDAYS, 0, 'Open the app, start the session.', 'gym'),
  item('commute-back', 'Head home', '08:15', 30, WEEKDAYS, 0, 'Shaker or water on the way.', 'gym'),
  item('shower', 'Shower', '08:45', 20, WEEKDAYS, 0, '', 'body'),
  item('breakfast', 'Breakfast (post-workout)', '09:05', 20, WEEKDAYS, 0, 'Protein first. Log it in Fuel.', 'meal'),
  item('work-1', 'Work', '09:30', 210, WEEKDAYS, 0, '', 'work'),
  item('walk-desk-1', 'Treadmill walk while working', '10:30', 45, WEEKDAYS, 0, '3–4 km/h, 0–2% incline. Email, calls, reading. Log steps tonight.', 'move'),
  item('lunch', 'Lunch (prepped box)', '13:00', 30, ALL, 5, '', 'meal'),
  item('work-2', 'Work', '13:30', 240, WEEKDAYS, 0, '', 'work'),
  item('walk-desk-2', 'Treadmill walk while working', '15:00', 45, WEEKDAYS, 0, 'Second walk. Together ≈ 8,000 steps before dinner.', 'move'),
  item('snack', 'Snack', '16:00', 10, ALL, 0, '', 'meal'),
  item('free', 'Free time / extra work', '17:30', 120, WEEKDAYS, 0, 'Your time. If you work, walk on the treadmill.', 'routine'),
  item('dinner', 'Dinner', '19:30', 30, ALL, 0, '', 'meal'),
  item('bag', 'Pack gym bag + check tomorrow', '21:30', 10, ['sun', 'mon', 'tue', 'wed', 'thu'], 0, 'Clothes, shoes, towel, shaker, lock, headphones.', 'routine'),
  item('sleep', 'Screens off, bed', '22:45', 465, ALL, 30, 'Lights out 22:45 = 7.5 h before the 06:30 alarm. Sleep is part of the program.', 'sleep'),
  item('breakfast-weekend', 'Breakfast', '07:30', 20, WEEKEND, 0, '', 'meal'),
  item('walk', 'Long walk outside', '10:30', 60, ['sat'], 15, 'Steps target counts on weekends too.', 'move'),
  item('meal-prep', 'Meal prep', '11:00', 150, ['sun'], 60, 'Open Fuel → Prep & shop. Cook mains for Mon–Thu, boil eggs, make muffins.', 'meal'),
  item('review', 'Weekly review', '20:30', 20, ['sun'], 0, 'Data → Weekly review. Adjust one thing.', 'routine'),
];

export const DATA_VERSION = 6;
// Day 1 of the comeback. A fresh install before this date starts here; later installs start the day they're created.
export const PROGRAM_START = '2026-10-20';

export function seed() {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return {
    version: DATA_VERSION,
    createdAt: new Date().toISOString(),
    profile: { heightCm: 185, startWeightKg: 130, goalWeightKg: 100, age: 30, sex: 'male', activity: 1.4, startDate: [localIso(new Date()), PROGRAM_START].sort().at(-1) },
    settings: {
      timezone: tz,
      kcal: 2400, protein: 190, carbs: 240, fat: 75,
      waterL: 3.5, steps: 10000, sleepH: 7.5,
      nudges: true, trainNudgeTime: '10:00', foodNudgeTime: '21:30',
      rotation: 'alternate',
    },
    shop: {
      name: 'Prisma Kuopio',
      storeUrl: 'https://www.s-kaupat.fi/myymala/prisma-kuopio/590778791',
      searchUrl: 'https://www.s-kaupat.fi/hakutulokset?queryString={q}',
    },
    routine: structuredClone(ROUTINE),
    products: structuredClone(PRODUCTS),
    dishes: structuredClone(DISHES),
    shopping: {},
    schedule: structuredClone(SCHEDULE),
    plan: {},
    workouts: {},
    food: {},
    body: {},
    habits: {},
    journal: {},
  };
}
