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
        ex('leg-press', 'Leg press', { sets: 4, reps: '10-12', restSec: 120, startWeight: 100, increment: 5, cue: 'Full depth you control. Never lock the knees.' }),
        ex('db-rdl', 'Dumbbell Romanian deadlift', { sets: 3, reps: '8-10', restSec: 120, startWeight: 20, increment: 2, cue: 'Per dumbbell. Hips back, flat back, feel hamstrings.' }),
        ex('leg-curl', 'Lying/seated leg curl', { sets: 3, reps: '10-12', restSec: 75, startWeight: 35, cue: 'Slow on the way back.' }),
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
        ex('back-extension', '45° back extension', { kind: 'bodyweight', sets: 3, reps: '12', restSec: 60, increment: 0, cue: 'Glutes do the work.' }),
        ex('dead-bug', 'Dead bug', { kind: 'bodyweight', sets: 3, reps: '10/side', restSec: 45, increment: 0, cue: 'Low back pressed into the floor.' }),
        ex('cable-woodchop', 'Cable woodchop', { sets: 3, reps: '12/side', restSec: 45, startWeight: 10, cue: 'Rotate from the hips.' }),
        cardio('mobility', 'Mobility flow', 10, 'Hips, T-spine, hamstrings. Breathe.'),
      ],
    },
    {
      id: 'upper-b', name: 'Upper B', focus: 'Pull emphasis', weekday: 'thu',
      exercises: [
        cardio('warm-rower-2', 'Rower (warm-up)', 8, 'Easy, build the last 2 min.'),
        ex('neutral-pulldown', 'Neutral-grip pulldown / assisted pull-up', { sets: 4, reps: '8-10', restSec: 120, startWeight: 45, cue: 'Assisted pull-up: log the assistance as negative.' }),
        ex('incline-db-press', 'Incline dumbbell press', { sets: 3, reps: '8-10', restSec: 120, startWeight: 16, increment: 2, cue: 'Per dumbbell. 30° bench.' }),
        ex('chest-supported-row', 'Chest-supported row', { sets: 3, reps: '10-12', restSec: 90, startWeight: 40, cue: 'No chest lift off the pad.' }),
        ex('cable-lateral', 'Cable lateral raise', { sets: 3, reps: '12-15', restSec: 60, startWeight: 5, increment: 1.25, cue: 'Lead with the elbow.' }),
        ex('face-pull', 'Face pull', { sets: 3, reps: '15', restSec: 60, startWeight: 20, cue: 'Thumbs back, elbows high. Shoulder health.' }),
        ex('hammer-curl', 'Hammer curl', { sets: 2, reps: '12', restSec: 60, startWeight: 10, increment: 2, cue: 'Per dumbbell.' }),
        ex('overhead-triceps', 'Overhead cable triceps extension', { sets: 2, reps: '12', restSec: 60, startWeight: 15, cue: 'Full stretch.' }),
        cardio('bike-finisher-2', 'Bike steady (finisher)', 12, 'Moderate, constant.'),
      ],
    },
    {
      id: 'lower-b', name: 'Lower B', focus: 'Glutes + single leg', weekday: 'fri',
      exercises: [
        cardio('warm-bike-2', 'Stationary bike (warm-up)', 8, 'Easy spin.'),
        ex('goblet-squat', 'Goblet squat to box', { sets: 4, reps: '8-10', restSec: 120, startWeight: 16, increment: 2, cue: 'Sit back to the box, stand tall.' }),
        ex('hip-thrust', 'Hip thrust (machine or barbell)', { sets: 3, reps: '10-12', restSec: 90, startWeight: 40, increment: 5, cue: 'Chin tucked, 1s lockout.' }),
        ex('split-squat', 'Supported split squat', { sets: 3, reps: '10/leg', restSec: 75, startWeight: 0, increment: 2, cue: 'Hold a rack for balance. Add dumbbells when easy.' }),
        ex('seated-leg-curl', 'Seated leg curl', { sets: 3, reps: '12', restSec: 60, startWeight: 35, cue: 'Hips pinned.' }),
        ex('seated-calf', 'Seated calf raise', { sets: 3, reps: '15', restSec: 45, startWeight: 20, increment: 5, cue: 'Pause at the bottom.' }),
        ex('pallof-press', 'Pallof press', { sets: 3, reps: '12/side', restSec: 45, startWeight: 10, cue: 'Anti-rotation. Do not let it twist you.' }),
        cardio('incline-finisher-2', 'Incline walk (finisher)', 12, 'Cool down.'),
      ],
    },
  ],
};

// Product catalog for S-kaupat (Prisma Kuopio). Links point to real product pages (checked 2026-10-19);
// prices are approximate — tap a price in the shopping list to correct it. Products without a link fall back to a search.
const prod = (id, name, search, packQty, unit, price, url = '', pantry = false) =>
  ({ id, name, search, packQty, unit, price, url: url ? `https://www.s-kaupat.fi/tuote/${url}` : '', pantry });
const PANTRY = true;

export const PRODUCTS = [
  prod('chicken-breast', 'Chicken breast fillet (Kariniemen)', 'broilerin rintafilee', 1000, 'g', 12.99, 'kariniemen-broilerin-rintafilee-maustamaton/2000058300006'),
  prod('chicken-thigh', 'Chicken thigh fillet, skinless', 'broilerin koipireisifilee', 600, 'g', 8.49),
  prod('turkey-mince', 'Turkey mince (Kariniemen)', 'kalkkunan jauheliha', 400, 'g', 5.49, 'kariniemen-kalkkunan-jauheliha-400-g/6407720022451'),
  prod('beef-mince', 'Beef mince 10% (Atria)', 'naudan jauheliha 10%', 400, 'g', 4.99, 'atria-naudan-0-jauheliha-10/2001020800005'),
  prod('beef-strips', 'Beef strips (Kotimaista)', 'naudan paistisuikale', 400, 'g', 9.9, 'kotimaista-naudan-paistisuikale-400g/6414893500976'),
  prod('salmon', 'Salmon fillet, frozen (Rainbow)', 'lohifilee', 250, 'g', 11.29, 'rainbow-250g-lohifilee-pakaste/7340011484592'),
  prod('tuna', 'Tuna in water (Rainbow, drained)', 'tonnikala vedessä', 105, 'g', 1.29, 'rainbow-150105g-tonnikalaa-hiutaleina-vedessa/7340011484776'),
  prod('eggs', 'Eggs 10 pcs', 'kananmuna 10 kpl', 10, 'pcs', 1.99, 'kananmunat-s-10-kpl/6417183043535'),
  prod('egg-whites', 'Egg whites (Dava whitePRO 1 kg)', 'munanvalkuainen', 1000, 'ml', 8.99, 'dava-whitepro-kananmunan-valkuainen-1kg/5701607585789'),
  prod('whey', 'Whey protein (SportLife 700 g)', 'heraproteiini', 700, 'g', 26.95, 'sportlife-nutrition-whey100-700g-maustamaton-heraproteiinijauhe/6430018361628', PANTRY),
  prod('skim-milk', 'Skimmed milk (Valio)', 'rasvaton maito', 1000, 'ml', 1.18, 'valio-vapaan-lehman-rasvaton-maito-1-l/6408430000104'),
  prod('greek-yogurt', 'Greek yogurt, fat-free (Valio 1 kg)', 'kreikkalainen jogurtti rasvaton', 1000, 'g', 3.79, 'valio-atm-kreikkalainen-luonnonjogurtti-1-kg-rasvaton-laktoositon/6408430407545'),
  prod('protein-rahka', 'Protein rahka 175 g (Valio PROfeel, sugar-free)', 'proteiinirahka', 175, 'g', 1.29, 'valio-profeelr-proteiinirahka-sokeroimaton-175-g-ananas-laktoositon/6408430401307'),
  prod('cottage', 'Cottage cheese, fat-free (Valio)', 'raejuusto rasvaton', 200, 'g', 1.39, 'valio-raejuusto-200-g-rasvaton-laktoositon/6408430043132'),
  prod('light-cheese', 'Light grated cheese 17%', 'kevytjuustoraaste', 150, 'g', 2.78, 'kotimaista-kevytjuustoraaste-17-150g/6438460331916'),
  prod('light-mozzarella', 'Mozzarella (Rainbow)', 'mozzarella', 125, 'g', 1.29, 'rainbow-mozzarella-125-g/7340191138179'),
  prod('parmesan', 'Parmigiano Reggiano (Rainbow)', 'parmigiano reggiano', 125, 'g', 3.99, 'rainbow-parmigiano-reggiano-juusto-125-g-pdo-30-rasvaa/7340191134034'),
  prod('cooking-cream', 'Light cooking cream (Valio 2 dl)', 'kevytkerma', 200, 'ml', 1.19, 'valio-keittion-kevytkerma-uht-laktoositon-2-dl/6408430014903'),
  prod('oats', 'Rolled oats 1 kg', 'kaurahiutale', 1000, 'g', 1.49, 'kotimaista-iso-kaurahiutale-1-kg/6438574537310', PANTRY),
  prod('granola', 'Granola (Pauluns)', 'granola', 450, 'g', 4.49, 'pauluns-kaakao-ja-vadelma-granola-muromysli-450g/6417801801202'),
  prod('bread', 'Rye bread, sliced (about 12 slices)', 'ruisleipä viipaloitu', 12, 'slices', 2.49, 'ruisleipa-viipaloitu-500-g/6416037001172'),
  prod('basmati', 'Basmati rice 1 kg', 'basmatiriisi', 1000, 'g', 2.75, 'xtra-basmati-pitkajyvainen-riisi-1-kg/7340191184169', PANTRY),
  prod('pasta', 'Wholegrain penne', 'täysjyväpasta', 500, 'g', 1.69, 'coop-penne-rigate-taysjyvapasta-500-g/7340191140127'),
  prod('egg-noodles', 'Egg noodles', 'munanuudeli', 250, 'g', 0.95, 'coop-taste-of-asia-munanuudelit-250-g/7340011317869'),
  prod('potatoes', 'Potatoes, waxy', 'peruna kiinteä', 1000, 'g', 1.49, 'peruna-pesty-kiintea/2006094800005'),
  prod('rice-cakes', 'Corn-rice cakes', 'riisikakku', 12, 'pcs', 1.39, 'coop-maissi-riisikakut-100-g/7340191159587'),
  prod('kidney-beans', 'Kidney beans (drained)', 'kidneypapu', 230, 'g', 0.99, 'xtra-punaiset-kidneypavut-suolaliemessa-380230-g/7340191171534'),
  prod('chopped-tomato', 'Chopped tomatoes', 'tomaattimurska', 400, 'g', 0.95, 'coop-tomaattimurska-polpa-fine-400-g/7340191182578'),
  prod('passata', 'Passata', 'paseerattu tomaatti', 500, 'g', 0.75, 'coop-paseerattu-tomaatti-500-g/7340191180116'),
  prod('salsa', 'Chunky salsa (Santa Maria)', 'salsa', 230, 'g', 2.49, 'santa-maria-230g-chunky-salsa-medium/7311312000873'),
  prod('broccoli', 'Broccoli, frozen', 'parsakaali pakaste', 400, 'g', 1.74, 'anglamark-parsakaali-luomu-pakaste-400-g/7340191112582'),
  prod('green-beans', 'Green beans, frozen', 'vihreät pavut pakaste', 500, 'g', 1.05, 'coop-ohuet-vihreat-pavut-500-g-pakaste/7340191151376'),
  prod('peas', 'Peas, frozen', 'herneet pakaste', 450, 'g', 1.99),
  prod('wok-veg', 'Wok vegetables, frozen (Apetit)', 'wokkivihannekset pakaste', 450, 'g', 2.45, 'apetit-kotimainen-wok-vihannekset-pakaste-450g/6430104926601'),
  prod('spinach', 'Baby spinach', 'babypinaatti', 50, 'g', 0.99, 'coop-baby-pinaatti-50-g/6438574409938'),
  prod('pepper', 'Red bell pepper', 'paprika punainen', 200, 'g', 1.29, 'paprika-punainen-pakattu/2005156700000'),
  prod('onion', 'Onion 1 kg', 'sipuli', 1000, 'g', 2.15, 'kotimaista-sipuli-1kg/6414894500029'),
  prod('carrot', 'Carrots 1 kg', 'porkkana', 1000, 'g', 1.99, 'coop-porkkana-1-kg/6438574538331'),
  prod('garlic', 'Garlic', 'valkosipuli', 100, 'g', 0.99, 'kotimaista-valkosipuli-100g/6415350015507'),
  prod('ginger', 'Ginger', 'inkivääri', 200, 'g', 3.35, 'inkivaari-luomu-200-g/8713037000593'),
  prod('lemon', 'Lemon', 'sitruuna', 1, 'pcs', 0.49),
  prod('basil', 'Basil, potted', 'basilikaruukku', 1, 'pcs', 1.79, 'basilikaruukku/6430060940147'),
  prod('cherry-tomato', 'Cherry tomatoes', 'kirsikkatomaatti', 250, 'g', 4.59, 'jannen-kirsikkatomaatti-250-g/6430032920207'),
  prod('berries', 'Blueberries, frozen 1 kg', 'mustikka pakaste', 1000, 'g', 13.15, 'pakkasmarja-1kg-100-suomalainen-mustikka/6411810002100'),
  prod('banana', 'Banana', 'banaani', 6, 'pcs', 1.59, 'banaani/2000517800009'),
  prod('apple', 'Apple', 'omena', 6, 'pcs', 2.49, 'omena-suomalainen/2003533300003'),
  prod('almonds', 'Almonds', 'mantelit', 200, 'g', 2.89, 'coop-mantelit-200-g/7340191148307'),
  prod('coconut-milk-light', 'Coconut milk 400 ml', 'kookosmaito', 400, 'ml', 1.09, 'xtra-kookosmaito-400-ml/7340191119451'),
  prod('olive-oil', 'Olive oil', 'oliiviöljy', 500, 'ml', 6.9, 'pons-extra-virgin-oliivioljy-500ml/8429671350061', PANTRY),
  prod('sesame-oil', 'Sesame oil', 'seesamiöljy', 250, 'ml', 4.65, 'lanfranchi-250ml-seesamioljy/5011776009475', PANTRY),
  prod('soy-sauce', 'Soy sauce', 'soijakastike', 150, 'ml', 1.49, 'coop-taste-of-asia-soijakastike-150-ml/7340191123038', PANTRY),
  prod('curry-paste', 'Red curry paste', 'punainen currytahna', 100, 'g', 1.35, 'coop-taste-of-asia-punainen-currytahna-100-g/7340191155596', PANTRY),
  prod('stock-cube', 'Vegetable stock cubes (12)', 'kasvisliemikuutio', 12, 'pcs', 1.88, 'bong-kasvisliemikuutiot-12-pack-120g/7322550049609', PANTRY),
  prod('paprika-spice', 'Paprika powder', 'paprikajauhe', 37, 'g', 1.55, 'santa-maria-37g-paprikajauhe/7311311015182', PANTRY),
  prod('chili-spice', 'Chili powder', 'chilijauhe', 38, 'g', 1.85, 'meira-chilijauhe-tulinen-38g/6414201100669', PANTRY),
  prod('fajita-spice', 'Fajita spice mix', 'fajita mausteseos', 28, 'g', 1.18, 'santa-maria-fajita-spice-mix-original-mausteseos-kanalle-28-g/7311310031367', PANTRY),
  prod('cinnamon', 'Cinnamon', 'kaneli', 27, 'g', 0.85, 'meira-kaneli-jauhettu-27g/6414200136355', PANTRY),
  prod('dill', 'Dill', 'tilli', 80, 'g', 1.95, 'tilli-80g-suomi-1-lk/6415352230366'),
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

  { id: 'rahka-bowl', name: 'Protein rahka, oats & blueberries bowl', slot: 'breakfast', kcal: 405, protein: 40, carbs: 48, fat: 4, prepPortions: 1,
    ingredients: [ing('protein-rahka', 350), ing('oats', 40), ing('berries', 100), ing('cinnamon', 1)],
    method: 'Two rahka cups in a bowl, oats + frozen berries on top. 2 minutes, zero cooking.' },
  { id: 'egg-muffins', name: 'Egg muffins + toast (prep)', slot: 'breakfast', kcal: 430, protein: 35, carbs: 34, fat: 16, prepPortions: 5,
    ingredients: [ing('eggs', 2), ing('egg-whites', 100), ing('spinach', 30), ing('pepper', 50), ing('light-cheese', 20), ing('bread', 2)],
    method: 'Whisk 10 eggs + 500 ml whites, chopped spinach and pepper, cheese on top. Muffin tin, 20 min at 180°C → 15 muffins = 5 breakfasts of 3. Microwave 40 s.' },

  // Mains (meal prep)
  { id: 'chicken-rice', name: 'Chicken, rice & broccoli', slot: 'main', kcal: 700, protein: 58, carbs: 88, fat: 13, prepPortions: 4,
    ingredients: [ing('chicken-breast', 200), ing('basmati', 100), ing('broccoli', 150), ing('olive-oil', 10), ing('paprika-spice', 2), ing('garlic', 5), ing('lemon', 0.25)],
    method: 'Oven 200°C 22 min for the chicken, rice cooker, steam broccoli. Box it.' },
  { id: 'turkey-chili', name: 'Turkey chili con carne + rice', slot: 'main', kcal: 665, protein: 53, carbs: 86, fat: 12, prepPortions: 5,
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

  { id: 'italian-tomato-soup', name: 'Italian tomato soup (pappa al pomodoro) + turkey polpette', slot: 'main', kcal: 570, protein: 56, carbs: 40, fat: 20, prepPortions: 5,
    ingredients: [ing('chopped-tomato', 400), ing('onion', 50), ing('garlic', 6), ing('olive-oil', 5), ing('bread', 1), ing('stock-cube', 0.4), ing('basil', 0.2), ing('turkey-mince', 200), ing('parmesan', 15)],
    method: '1) Soft onion + garlic in the oil, 5 min. 2) Add tomatoes, 300 ml water per portion and the stock cube, simmer 25 min. 3) Tear in the bread and basil, blend half for body. 4) Polpette: turkey mince + a little parmesan + salt/pepper, roll walnut-size balls, bake 15 min at 200°C, drop into the soup. Parmesan on top. Freezes perfectly.' },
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
  { id: 'rahka-snack', name: 'Protein rahka + blueberries + almonds', slot: 'snack', kcal: 240, protein: 21, carbs: 17, fat: 8, prepPortions: 1,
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

export const DATA_VERSION = 2;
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
