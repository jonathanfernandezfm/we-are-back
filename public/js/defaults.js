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

// Product catalog for S-kaupat (Prisma Kuopio). Prices are approximate — edit them to what you pay.
// `search` is the Finnish search term used to build the S-kaupat link; paste an exact product URL into `url` when you have it.
const prod = (id, name, search, packQty, unit, price, pantry = false) => ({ id, name, search, packQty, unit, price, url: '', pantry });

export const PRODUCTS = [
  prod('chicken-breast', 'Chicken breast fillet', 'broilerin rintafilee', 1000, 'g', 12.99),
  prod('chicken-thigh', 'Chicken thigh fillet, skinless', 'broilerin koipireisifilee', 600, 'g', 8.49),
  prod('turkey-mince', 'Turkey mince', 'kalkkunan jauheliha', 400, 'g', 5.49),
  prod('beef-strips', 'Lean beef strips', 'naudan suikale', 400, 'g', 7.99),
  prod('salmon', 'Salmon fillet', 'lohifilee', 400, 'g', 9.99),
  prod('tuna', 'Tuna in water (drained)', 'tonnikala vedessä', 130, 'g', 1.89),
  prod('eggs', 'Eggs', 'kananmuna 10 kpl', 10, 'pcs', 2.99),
  prod('egg-whites', 'Liquid egg whites', 'munanvalkuainen', 1000, 'ml', 5.99),
  prod('whey', 'Whey protein', 'heraproteiini', 1000, 'g', 29.9, true),
  prod('skim-milk', 'Skimmed milk', 'rasvaton maito', 1000, 'ml', 1.09),
  prod('greek-yogurt', 'Greek yogurt 0%', 'kreikkalainen jogurtti 0%', 1000, 'g', 4.49),
  prod('skyr', 'Skyr, plain', 'skyr maustamaton', 400, 'g', 1.99),
  prod('cottage', 'Cottage cheese, light', 'raejuusto kevyt', 200, 'g', 1.39),
  prod('light-cheese', 'Light grated cheese', 'kevyt juustoraaste', 150, 'g', 2.29),
  prod('light-mozzarella', 'Light mozzarella', 'kevyt mozzarella', 125, 'g', 1.49),
  prod('oats', 'Rolled oats', 'kaurahiutale', 1000, 'g', 1.59, true),
  prod('granola', 'Granola', 'granola', 500, 'g', 3.49),
  prod('bread', 'Wholegrain bread (slices)', 'täysjyväleipä', 16, 'slices', 2.49),
  prod('basmati', 'Basmati rice', 'basmatiriisi', 1000, 'g', 3.29, true),
  prod('pasta', 'Wholegrain pasta', 'täysjyväpasta', 500, 'g', 1.29),
  prod('egg-noodles', 'Egg noodles', 'munanuudeli', 250, 'g', 1.59),
  prod('potatoes', 'Baby potatoes', 'peruna', 1000, 'g', 1.49),
  prod('rice-cakes', 'Rice cakes', 'riisikakku', 12, 'pcs', 1.39),
  prod('kidney-beans', 'Kidney beans (drained)', 'kidneypapu', 230, 'g', 1.19),
  prod('chopped-tomato', 'Chopped tomatoes', 'tomaattimurska', 400, 'g', 0.89),
  prod('passata', 'Passata', 'passata', 500, 'g', 1.49),
  prod('salsa', 'Salsa', 'salsakastike', 300, 'g', 2.49),
  prod('broccoli', 'Broccoli, frozen', 'parsakaali pakaste', 500, 'g', 2.29),
  prod('green-beans', 'Green beans, frozen', 'vihreä papu pakaste', 500, 'g', 2.49),
  prod('peas', 'Peas, frozen', 'herne pakaste', 500, 'g', 1.99),
  prod('wok-veg', 'Stir-fry vegetables, frozen', 'wokkivihannekset pakaste', 450, 'g', 2.29),
  prod('spinach', 'Baby spinach', 'babypinaatti', 100, 'g', 2.29),
  prod('pepper', 'Bell pepper', 'paprika', 500, 'g', 2.99),
  prod('onion', 'Onion', 'keltasipuli', 1000, 'g', 1.29),
  prod('garlic', 'Garlic', 'valkosipuli', 100, 'g', 0.99),
  prod('ginger', 'Ginger', 'inkivääri', 100, 'g', 0.79),
  prod('lemon', 'Lemon', 'sitruuna', 1, 'pcs', 0.49),
  prod('cherry-tomato', 'Cherry tomatoes', 'kirsikkatomaatti', 250, 'g', 2.49),
  prod('berries', 'Mixed berries, frozen', 'marjasekoitus pakaste', 1000, 'g', 6.49),
  prod('banana', 'Banana', 'banaani', 6, 'pcs', 1.59),
  prod('apple', 'Apple', 'omena', 6, 'pcs', 2.49),
  prod('almonds', 'Almonds', 'manteli', 200, 'g', 3.49),
  prod('olive-oil', 'Olive oil', 'oliiviöljy', 500, 'ml', 7.99, true),
  prod('sesame-oil', 'Sesame oil', 'seesamiöljy', 250, 'ml', 4.49, true),
  prod('soy-sauce', 'Soy sauce', 'soijakastike', 150, 'ml', 2.29, true),
  prod('paprika-spice', 'Paprika powder', 'paprikajauhe', 40, 'g', 1.89, true),
  prod('chili-spice', 'Chili / cumin spice', 'chilimauste', 40, 'g', 1.99, true),
  prod('fajita-spice', 'Fajita spice mix', 'fajita mausteseos', 28, 'g', 1.29, true),
  prod('cinnamon', 'Cinnamon', 'kaneli', 40, 'g', 1.79, true),
  prod('dill', 'Dill', 'tilli', 20, 'g', 1.49),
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

  // Snacks
  { id: 'skyr-almonds', name: 'Skyr + almonds', slot: 'snack', kcal: 260, protein: 31, carbs: 12, fat: 10, prepPortions: 1,
    ingredients: [ing('skyr', 250), ing('almonds', 20)], method: 'Grab and go.' },
  { id: 'shake-apple', name: 'Protein shake + apple', slot: 'snack', kcal: 240, protein: 27, carbs: 28, fat: 2, prepPortions: 1,
    ingredients: [ing('whey', 35), ing('apple', 1)], method: 'Shaker in the gym bag.' },
  { id: 'cottage-ricecakes', name: 'Cottage cheese & rice cakes', slot: 'snack', kcal: 256, protein: 26, carbs: 29, fat: 4, prepPortions: 1,
    ingredients: [ing('cottage', 200), ing('rice-cakes', 3), ing('cherry-tomato', 80)], method: 'Pepper on top. Done.' },
];

const item = (id, label, time, durationMin, days, alarmMin, note = '', kind = 'routine') =>
  ({ id, label, time, durationMin, days, alarmMin, note, kind, enabled: true });

const WEEKDAYS = ['mon', 'tue', 'wed', 'thu', 'fri'];
const ALL = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

export const SCHEDULE = [
  item('wake', 'Wake up + weigh-in', '06:45', 10, ALL, 0, 'Toilet, then scale. Log it before coffee.', 'body'),
  item('breakfast', 'Breakfast', '07:15', 20, ALL, 0, '', 'meal'),
  item('lunch', 'Lunch (prepped box)', '13:00', 30, WEEKDAYS, 5, '', 'meal'),
  item('snack', 'Snack', '16:30', 10, WEEKDAYS, 0, '', 'meal'),
  item('commute-out', 'Leave for the gym', '17:45', 15, WEEKDAYS, 15, 'Bag packed the night before. Just walk out the door.', 'gym'),
  item('training', 'Training', '18:00', 75, WEEKDAYS, 0, 'Open the app, start the session.', 'gym'),
  item('shower', 'Shower & reset', '19:15', 15, WEEKDAYS, 0, '', 'gym'),
  item('commute-back', 'Head home', '19:30', 15, WEEKDAYS, 0, '', 'gym'),
  item('dinner', 'Dinner', '20:00', 30, ALL, 0, '', 'meal'),
  item('bag', 'Pack gym bag + check tomorrow', '21:30', 10, ['sun', 'mon', 'tue', 'wed', 'thu'], 0, 'Clothes, shoes, towel, shaker, lock.', 'routine'),
  item('sleep', 'Screens off, bed', '23:00', 480, ALL, 30, '7.5h sleep is part of the program.', 'sleep'),
  item('walk', 'Long walk outside', '10:30', 60, ['sat'], 15, 'Steps target counts on weekends too.', 'routine'),
  item('meal-prep', 'Meal prep', '11:00', 150, ['sun'], 60, 'Open Fuel → Prep list. Cook everything for Mon–Thu.', 'meal'),
  item('review', 'Weekly review', '20:30', 20, ['sun'], 0, 'Progress → Weekly review. Adjust one thing.', 'routine'),
];

export function seed() {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return {
    version: 1,
    createdAt: new Date().toISOString(),
    profile: { heightCm: 185, startWeightKg: 130, goalWeightKg: 100, age: 30, sex: 'male', activity: 1.4 },
    settings: {
      timezone: tz,
      kcal: 2400, protein: 190, carbs: 240, fat: 75,
      waterL: 3.5, steps: 8000, sleepH: 7.5,
      nudges: true, trainNudgeTime: '21:00', foodNudgeTime: '22:00',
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
