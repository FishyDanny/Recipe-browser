/**
 * Demo seed for RecipeBrowser.
 *
 * Every person, recipe and comment here is fictional and was written for this
 * project. Demo logins use @example.com addresses and are safe to publish.
 * Running the seed deletes all existing data, so it refuses to run with
 * NODE_ENV=production unless SEED_ALLOW_RESET=true.
 */
import { PrismaClient, Difficulty, MeasureSystem, UserRole } from '@prisma/client';
import { hashPassword } from 'better-auth/crypto';
import { isValidImportCode } from '../src/lib/import-code';

const prisma = new PrismaClient();

const DEMO_PASSWORD = 'kitchen-demo-2026';

const TAG_NAMES = [
  'breakfast',
  'dinner',
  'dessert',
  'baking',
  'comfort food',
  'quick & easy',
  'one-pot',
  'slow cooker',
  'vegetarian',
  'family favourite',
  'from the us',
  'soup',
] as const;

type TagName = (typeof TAG_NAMES)[number];

interface SeedUser {
  key: string;
  name: string;
  email: string;
  bio: string;
  role?: UserRole;
}

const USERS: SeedUser[] = [
  {
    key: 'pearl',
    name: 'Nan Pearl',
    email: 'pearl@example.com',
    bio: 'Cooking for a crowd since the sixties. My recipe cards live in a biscuit tin, and these are the ones the grandkids keep asking for.',
  },
  {
    key: 'kate',
    name: 'Kate',
    email: 'kate@example.com',
    bio: "Pearl's daughter. Full-time job, two kids and a slow cooker that does a lot of the heavy lifting.",
  },
  {
    key: 'sam',
    name: 'Sam',
    email: 'sam@example.com',
    bio: "Kate's youngest. Learning Nan's recipes one Sunday at a time.",
  },
  {
    key: 'tom',
    name: 'Tom',
    email: 'tom@example.com',
    bio: 'Married into the family, lives in Hobart, will add red wine to almost anything.',
  },
  {
    key: 'casey',
    name: 'Casey',
    email: 'casey@example.com',
    bio: 'Grew up in Ohio, moved to Newcastle NSW. Still writes recipes in cups and Fahrenheit, sorry.',
  },
  {
    key: 'admin',
    name: 'Site Admin',
    email: 'admin@example.com',
    bio: 'Moderation account for the demo.',
    role: UserRole.admin,
  },
];

interface SeedIngredient {
  name: string;
  quantity: string | number;
  unit?: string;
}

interface SeedRecipe {
  key: string;
  title: string;
  slug: string;
  importCode: string;
  author: string;
  parent?: string;
  remixNote?: string;
  description: string;
  story?: string;
  prepTime: number;
  cookTime: number;
  servings: number;
  difficulty: Difficulty;
  measureSystem: MeasureSystem;
  ingredients: SeedIngredient[];
  instructions: string[];
  faqs?: Array<{ question: string; answer: string }>;
  tags: TagName[];
  daysAgo: number;
}

const RECIPES: SeedRecipe[] = [
  {
    key: 'nan-shanks',
    title: "Nan's Lamb Shanks",
    slug: 'nans-lamb-shanks',
    importCode: 'NANSHNK1',
    author: 'pearl',
    description:
      'Lamb shanks braised low and slow in the oven with tomato, rosemary and plenty of vegetables until the meat falls off the bone.',
    story:
      '<p>This is the Sunday dinner I made every winter when the kids were small. The shanks were cheap back then, and the long, slow oven meant I could get the washing done while it cooked.</p><p>Serve it with mashed potato and something green. It is even better the next day.</p>',
    prepTime: 25,
    cookTime: 150,
    servings: 4,
    difficulty: Difficulty.Medium,
    measureSystem: MeasureSystem.metric,
    ingredients: [
      { name: 'lamb shanks', quantity: 4 },
      { name: 'plain flour', quantity: 2, unit: 'tbsp' },
      { name: 'olive oil', quantity: 2, unit: 'tbsp' },
      { name: 'brown onion, diced', quantity: 1 },
      { name: 'carrots, cut into chunks', quantity: 2 },
      { name: 'celery sticks, sliced', quantity: 2 },
      { name: 'garlic', quantity: 3, unit: 'clove' },
      { name: 'tomato paste', quantity: 2, unit: 'tbsp' },
      { name: 'diced tomatoes', quantity: 400, unit: 'g' },
      { name: 'beef stock', quantity: 500, unit: 'ml' },
      { name: 'rosemary sprigs', quantity: 2 },
      { name: 'brown sugar', quantity: 1, unit: 'tsp' },
    ],
    instructions: [
      'Heat the oven to 160°C (140°C fan-forced).',
      'Toss the shanks in the flour with a good pinch of salt and pepper, shaking off the extra.',
      'Heat the oil in a large flameproof casserole dish over medium-high heat. Brown the shanks two at a time, about 6 minutes each batch, then set aside.',
      'Lower the heat to medium. Cook the onion, carrot and celery for 5 minutes until soft, then stir in the garlic and tomato paste for another minute.',
      'Add the tomatoes, stock, rosemary and sugar. Scrape up the brown bits from the bottom of the dish, then return the shanks.',
      'Cover and bake for 2 to 2 and a half hours, turning the shanks once, until the meat pulls away from the bone.',
      'Skim off any fat, taste the sauce for salt, and serve with mash.',
    ],
    faqs: [
      {
        question: 'Can I make it a day ahead?',
        answer: 'Yes. Cool it, refrigerate it overnight and lift the set fat off the top before reheating.',
      },
    ],
    tags: ['dinner', 'comfort food', 'one-pot', 'family favourite'],
    daysAgo: 60,
  },
  {
    key: 'kate-shanks',
    title: "Kate's Slow-Cooker Lamb Shanks",
    slug: 'kates-slow-cooker-lamb-shanks',
    importCode: 'KATESLW2',
    author: 'kate',
    parent: 'nan-shanks',
    remixNote:
      "Slow cooker on low for 8 hours so it's ready after work. Less stock because nothing boils off, extra garlic, and potatoes go straight in the pot.",
    description:
      "Mum's lamb shanks, adapted for the slow cooker so dinner is waiting when you get home.",
    story:
      "<p>I love Mum's shanks but I am never home for two and a half hours on a weeknight. This version goes on before school drop-off.</p>",
    prepTime: 20,
    cookTime: 480,
    servings: 4,
    difficulty: Difficulty.Easy,
    measureSystem: MeasureSystem.metric,
    ingredients: [
      { name: 'lamb shanks', quantity: 4 },
      { name: 'plain flour', quantity: 2, unit: 'tbsp' },
      { name: 'olive oil', quantity: 1, unit: 'tbsp' },
      { name: 'brown onion, diced', quantity: 1 },
      { name: 'carrots, cut into chunks', quantity: 2 },
      { name: 'celery sticks, sliced', quantity: 2 },
      { name: 'garlic', quantity: 5, unit: 'clove' },
      { name: 'tomato paste', quantity: 2, unit: 'tbsp' },
      { name: 'diced tomatoes', quantity: 400, unit: 'g' },
      { name: 'beef stock', quantity: 250, unit: 'ml' },
      { name: 'rosemary sprigs', quantity: 2 },
      { name: 'Worcestershire sauce', quantity: 1, unit: 'tbsp' },
      { name: 'washed potatoes, halved', quantity: 500, unit: 'g' },
    ],
    instructions: [
      'Toss the shanks in the flour with salt and pepper.',
      'Heat the oil in a frying pan over medium-high heat and brown the shanks all over. This step is optional on a busy morning, but it gives a deeper flavour.',
      'Put the onion, carrot, celery, garlic and potatoes in the slow cooker and sit the shanks on top.',
      'Whisk the tomato paste, tomatoes, stock and Worcestershire sauce together, pour over the shanks and tuck in the rosemary.',
      'Cook on low for 8 hours, or on high for 5 hours.',
      'Lift out the shanks and potatoes. If the sauce is thin, simmer it in a saucepan for 10 minutes before serving.',
    ],
    tags: ['dinner', 'comfort food', 'slow cooker', 'family favourite'],
    daysAgo: 21,
  },
  {
    key: 'tom-shanks',
    title: "Tom's Red Wine Lamb Shanks",
    slug: 'toms-red-wine-lamb-shanks',
    importCode: 'TOMWINE3',
    author: 'tom',
    parent: 'nan-shanks',
    remixNote: 'Half the stock swapped for a Tasmanian pinot, an extra sprig of rosemary, and soft polenta instead of mash.',
    description: "Pearl's shanks with red wine and rosemary, served on soft polenta.",
    prepTime: 25,
    cookTime: 150,
    servings: 4,
    difficulty: Difficulty.Medium,
    measureSystem: MeasureSystem.metric,
    ingredients: [
      { name: 'lamb shanks', quantity: 4 },
      { name: 'plain flour', quantity: 2, unit: 'tbsp' },
      { name: 'olive oil', quantity: 2, unit: 'tbsp' },
      { name: 'brown onion, diced', quantity: 1 },
      { name: 'carrots, cut into chunks', quantity: 2 },
      { name: 'celery sticks, sliced', quantity: 2 },
      { name: 'garlic', quantity: 3, unit: 'clove' },
      { name: 'tomato paste', quantity: 2, unit: 'tbsp' },
      { name: 'diced tomatoes', quantity: 400, unit: 'g' },
      { name: 'red wine', quantity: 250, unit: 'ml' },
      { name: 'beef stock', quantity: 250, unit: 'ml' },
      { name: 'rosemary sprigs', quantity: 3 },
      { name: 'instant polenta, to serve', quantity: 1, unit: 'cup' },
    ],
    instructions: [
      'Heat the oven to 160°C (140°C fan-forced).',
      'Dust the shanks in seasoned flour and brown them in the oil in a casserole dish, then set aside.',
      'Soften the onion, carrot and celery for 5 minutes, then add the garlic and tomato paste.',
      'Pour in the wine and let it bubble for 2 minutes before adding the tomatoes, stock and rosemary.',
      'Return the shanks, cover and bake for 2 to 2 and a half hours.',
      'Make the polenta following the packet directions and serve the shanks on top.',
    ],
    tags: ['dinner', 'comfort food', 'one-pot'],
    daysAgo: 12,
  },
  {
    key: 'oat-biscuits',
    title: 'Golden Syrup Oat Biscuits',
    slug: 'golden-syrup-oat-biscuits',
    importCode: 'OATBISC4',
    author: 'pearl',
    description:
      'Chewy in the middle and crisp at the edges. The biscuit tin was never full for long.',
    story: '<p>Every school holidays the grandkids rolled these into balls while I melted the butter. Flatten them more if you like them crunchy.</p>',
    prepTime: 15,
    cookTime: 15,
    servings: 24,
    difficulty: Difficulty.Easy,
    measureSystem: MeasureSystem.metric,
    ingredients: [
      { name: 'rolled oats', quantity: 1, unit: 'cup' },
      { name: 'plain flour', quantity: 1, unit: 'cup' },
      { name: 'desiccated coconut', quantity: '3/4', unit: 'cup' },
      { name: 'brown sugar', quantity: '1/2', unit: 'cup' },
      { name: 'butter', quantity: 125, unit: 'g' },
      { name: 'golden syrup', quantity: 2, unit: 'tbsp' },
      { name: 'bicarbonate of soda', quantity: '1/2', unit: 'tsp' },
      { name: 'boiling water', quantity: 2, unit: 'tbsp' },
    ],
    instructions: [
      'Heat the oven to 170°C (150°C fan-forced) and line two trays with baking paper.',
      'Mix the oats, flour, coconut and sugar in a large bowl.',
      'Melt the butter and golden syrup together in a small saucepan.',
      'Stir the bicarbonate of soda into the boiling water. It will foam, so do this over the saucepan, then stir it into the butter mixture.',
      'Pour the wet mixture into the dry ingredients and mix well.',
      'Roll tablespoons of the mixture into balls, place them 5 cm apart on the trays and press down lightly.',
      'Bake for 12 to 15 minutes until golden. Cool on the trays for 5 minutes before moving them to a rack.',
    ],
    tags: ['baking', 'family favourite', 'quick & easy'],
    daysAgo: 45,
  },
  {
    key: 'pancakes',
    title: 'Buttermilk Pancakes',
    slug: 'buttermilk-pancakes',
    importCode: 'PANCAKE5',
    author: 'casey',
    description:
      'Thick, fluffy diner-style pancakes the way my mom made them in Ohio, written in US cups and Fahrenheit.',
    story:
      '<p>These are Saturday morning in our house. I have written them exactly how I learned them, cups and all. Tap "Cook it the Aussie way" if your measuring cups are Australian.</p>',
    prepTime: 10,
    cookTime: 20,
    servings: 4,
    difficulty: Difficulty.Easy,
    measureSystem: MeasureSystem.us,
    ingredients: [
      { name: 'all-purpose flour', quantity: 2, unit: 'cup' },
      { name: 'granulated sugar', quantity: 2, unit: 'tbsp' },
      { name: 'baking powder', quantity: 2, unit: 'tsp' },
      { name: 'baking soda', quantity: 1, unit: 'tsp' },
      { name: 'kosher salt', quantity: '1/2', unit: 'tsp' },
      { name: 'buttermilk', quantity: 2, unit: 'cup' },
      { name: 'large eggs', quantity: 2 },
      { name: 'unsalted butter, melted', quantity: '1/2', unit: 'stick' },
      { name: 'vanilla extract', quantity: 1, unit: 'tsp' },
    ],
    instructions: [
      'Heat the oven to 200°F so you can keep the first batches warm.',
      'Whisk the flour, sugar, baking powder, baking soda and salt in a large bowl.',
      'In a second bowl, whisk the buttermilk, eggs, melted butter and vanilla.',
      'Pour the wet ingredients into the dry and stir until just combined. A few lumps are fine; overmixing makes tough pancakes.',
      'Heat a nonstick skillet over medium heat and brush it with a little butter.',
      'Pour in 1/4 cup of batter per pancake. Flip when bubbles form and the edges look set, about 2 minutes, then cook 1 minute more.',
      'Keep cooked pancakes on a sheet pan in the oven while you finish the batch.',
    ],
    faqs: [
      {
        question: "What if I can't find buttermilk?",
        answer: 'Stir a tablespoon of lemon juice into the milk and let it stand for 5 minutes.',
      },
    ],
    tags: ['breakfast', 'from the us', 'quick & easy'],
    daysAgo: 6,
  },
  {
    key: 'enchiladas',
    title: 'Weeknight Chicken Enchiladas',
    slug: 'weeknight-chicken-enchiladas',
    importCode: 'ENCHILA6',
    author: 'casey',
    description:
      'Creamy chicken enchiladas with salsa verde and plenty of cilantro. On the table in under an hour.',
    prepTime: 20,
    cookTime: 25,
    servings: 4,
    difficulty: Difficulty.Easy,
    measureSystem: MeasureSystem.us,
    ingredients: [
      { name: 'boneless chicken breast', quantity: 1, unit: 'lb' },
      { name: 'olive oil', quantity: 1, unit: 'tbsp' },
      { name: 'red bell pepper, diced', quantity: 1 },
      { name: 'scallions, sliced', quantity: 4 },
      { name: 'ground cumin', quantity: 1, unit: 'tsp' },
      { name: 'heavy cream', quantity: 1, unit: 'cup' },
      { name: 'salsa verde', quantity: 1, unit: 'cup' },
      { name: 'shredded Monterey Jack cheese', quantity: 2, unit: 'cup' },
      { name: 'cilantro, chopped', quantity: '1/2', unit: 'cup' },
      { name: 'flour tortillas', quantity: 8 },
    ],
    instructions: [
      'Heat the oven to 375°F and grease a 9x13 inch baking dish.',
      'Poach the chicken in simmering water for 15 minutes, then shred it with two forks.',
      'Warm the oil in a skillet over medium heat and cook the bell pepper and most of the scallions for 4 minutes. Stir in the cumin.',
      'Take the skillet off the heat and mix in the chicken, half the cream, half the cheese and most of the cilantro.',
      'Fill and roll the tortillas and lay them seam side down in the dish.',
      'Stir the rest of the cream into the salsa verde, pour it over, and top with the remaining cheese.',
      'Bake for 20 to 25 minutes until bubbling. Scatter over the last of the scallions and cilantro.',
    ],
    tags: ['dinner', 'from the us'],
    daysAgo: 9,
  },
  {
    key: 'cookies',
    title: 'Brown Butter Chocolate Chip Cookies',
    slug: 'brown-butter-chocolate-chip-cookies',
    importCode: 'COOKIES7',
    author: 'casey',
    description: 'Big, chewy cookies with nutty brown butter and pools of chocolate.',
    prepTime: 20,
    cookTime: 12,
    servings: 18,
    difficulty: Difficulty.Medium,
    measureSystem: MeasureSystem.us,
    ingredients: [
      { name: 'unsalted butter', quantity: 2, unit: 'stick' },
      { name: 'light brown sugar, packed', quantity: 1, unit: 'cup' },
      { name: 'granulated sugar', quantity: '1/2', unit: 'cup' },
      { name: 'large eggs', quantity: 2 },
      { name: 'vanilla extract', quantity: 2, unit: 'tsp' },
      { name: 'all-purpose flour', quantity: '2 1/4', unit: 'cup' },
      { name: 'baking soda', quantity: 1, unit: 'tsp' },
      { name: 'kosher salt', quantity: 1, unit: 'tsp' },
      { name: 'semisweet chocolate chips', quantity: 2, unit: 'cup' },
    ],
    instructions: [
      'Melt the butter in a saucepan over medium heat and keep cooking, swirling, until it smells nutty and the solids turn brown, about 5 minutes. Pour it into a bowl and cool for 15 minutes.',
      'Heat the oven to 350°F and line two cookie sheets with parchment paper.',
      'Whisk both sugars into the butter, then the eggs and vanilla.',
      'Stir in the flour, baking soda and salt, then fold through the chocolate chips.',
      'Scoop 3 tablespoon balls onto the sheets, 3 inches apart.',
      'Bake for 11 to 12 minutes, until the edges are golden but the centres still look soft.',
    ],
    tags: ['baking', 'dessert', 'from the us'],
    daysAgo: 16,
  },
  {
    key: 'zucchini-slice',
    title: 'Lunchbox Zucchini Slice',
    slug: 'lunchbox-zucchini-slice',
    importCode: 'ZUCSLIC8',
    author: 'kate',
    description: 'The slice that gets zucchini into the kids. Cut it into squares and freeze half for school lunches.',
    prepTime: 15,
    cookTime: 35,
    servings: 8,
    difficulty: Difficulty.Easy,
    measureSystem: MeasureSystem.metric,
    ingredients: [
      { name: 'zucchini, grated', quantity: 375, unit: 'g' },
      { name: 'brown onion, finely diced', quantity: 1 },
      { name: 'bacon, chopped', quantity: 200, unit: 'g' },
      { name: 'grated tasty cheese', quantity: 1, unit: 'cup' },
      { name: 'self-raising flour', quantity: 1, unit: 'cup' },
      { name: 'olive oil', quantity: 60, unit: 'ml' },
      { name: 'eggs', quantity: 5 },
    ],
    instructions: [
      'Heat the oven to 180°C (160°C fan-forced). Grease and line a 20 x 30 cm slice tin.',
      'Squeeze as much liquid out of the grated zucchini as you can with a clean tea towel.',
      'Mix the zucchini, onion, bacon, cheese and flour in a large bowl.',
      'Whisk the eggs and oil together, then stir them through the zucchini mixture.',
      'Pour into the tin and bake for 30 to 35 minutes until golden and set in the middle.',
      'Cool for 10 minutes before cutting into squares.',
    ],
    tags: ['quick & easy', 'family favourite', 'baking'],
    daysAgo: 30,
  },
  {
    key: 'pumpkin-soup',
    title: 'Roast Pumpkin Soup with Toasted Seeds',
    slug: 'roast-pumpkin-soup-with-toasted-seeds',
    importCode: 'PUMPKIN9',
    author: 'sam',
    description: 'Roasting the pumpkin first makes this sweeter and deeper than the boiled version. Keep the seeds for the top.',
    prepTime: 15,
    cookTime: 50,
    servings: 6,
    difficulty: Difficulty.Easy,
    measureSystem: MeasureSystem.metric,
    ingredients: [
      { name: 'butternut pumpkin, peeled and cubed', quantity: 1.2, unit: 'kg' },
      { name: 'brown onion, quartered', quantity: 1 },
      { name: 'garlic', quantity: 3, unit: 'clove' },
      { name: 'olive oil', quantity: 2, unit: 'tbsp' },
      { name: 'ground cumin', quantity: 1, unit: 'tsp' },
      { name: 'chicken or vegetable stock', quantity: 1, unit: 'l' },
      { name: 'pouring cream', quantity: 125, unit: 'ml' },
      { name: 'pumpkin seeds (pepitas)', quantity: '1/4', unit: 'cup' },
    ],
    instructions: [
      'Heat the oven to 200°C (180°C fan-forced).',
      'Toss the pumpkin, onion and garlic with the oil and cumin on a large tray and roast for 35 minutes until soft and caramelised at the edges.',
      'Tip everything into a large saucepan with the stock and simmer for 10 minutes.',
      'Blend until smooth, stir in most of the cream and season well.',
      'Toast the pumpkin seeds in a dry frying pan for 3 minutes, shaking the pan, until they pop.',
      'Serve with a swirl of the remaining cream and the seeds on top.',
    ],
    tags: ['soup', 'vegetarian', 'comfort food'],
    daysAgo: 4,
  },
  {
    key: 'lemon-delicious',
    title: 'Lemon Delicious Pudding',
    slug: 'lemon-delicious-pudding',
    importCode: 'LEMOND10',
    author: 'pearl',
    description: 'A light lemon sponge on top with its own tangy lemon sauce underneath. Use the lemons off the tree.',
    prepTime: 20,
    cookTime: 40,
    servings: 6,
    difficulty: Difficulty.Medium,
    measureSystem: MeasureSystem.metric,
    ingredients: [
      { name: 'butter, softened', quantity: 60, unit: 'g' },
      { name: 'caster sugar', quantity: '3/4', unit: 'cup' },
      { name: 'eggs, separated', quantity: 3 },
      { name: 'finely grated lemon zest', quantity: 1, unit: 'tbsp' },
      { name: 'lemon juice', quantity: 80, unit: 'ml' },
      { name: 'self-raising flour', quantity: '1/3', unit: 'cup' },
      { name: 'milk', quantity: 250, unit: 'ml' },
    ],
    instructions: [
      'Heat the oven to 180°C (160°C fan-forced) and grease a 1.5 litre ovenproof dish.',
      'Beat the butter, sugar and zest until pale, then beat in the egg yolks one at a time.',
      'Stir in the flour, then gradually the milk and lemon juice. The mixture will look curdled, which is fine.',
      'Whisk the egg whites to soft peaks in a clean bowl and fold them through in two batches.',
      'Pour into the dish, stand it in a roasting pan and add hot water to come halfway up the sides.',
      'Bake for 40 minutes until the top is golden and springs back. Serve warm with cream or ice cream.',
    ],
    tags: ['dessert', 'baking', 'family favourite'],
    daysAgo: 38,
  },
  {
    key: 'fried-rice',
    title: "Sam's Leftover Fried Rice",
    slug: 'sams-leftover-fried-rice',
    importCode: 'FRIEDR11',
    author: 'sam',
    description: 'What I make on Monday with the rice from Sunday. Day-old rice is the trick, because fresh rice goes gluggy.',
    prepTime: 10,
    cookTime: 10,
    servings: 3,
    difficulty: Difficulty.Easy,
    measureSystem: MeasureSystem.metric,
    ingredients: [
      { name: 'cold cooked jasmine rice', quantity: 3, unit: 'cup' },
      { name: 'eggs, beaten', quantity: 2 },
      { name: 'bacon rashers, chopped', quantity: 3 },
      { name: 'frozen peas and corn', quantity: 1, unit: 'cup' },
      { name: 'spring onions, sliced', quantity: 3 },
      { name: 'soy sauce', quantity: 2, unit: 'tbsp' },
      { name: 'oyster sauce', quantity: 1, unit: 'tbsp' },
      { name: 'sesame oil', quantity: 1, unit: 'tsp' },
      { name: 'vegetable oil', quantity: 1, unit: 'tbsp' },
    ],
    instructions: [
      'Heat half the vegetable oil in a wok over high heat. Scramble the eggs until just set, then tip them onto a plate.',
      'Add the rest of the oil and the bacon and cook for 3 minutes until crisp.',
      'Add the peas and corn and the white part of the spring onions and stir-fry for 2 minutes.',
      'Add the rice, breaking up any clumps, and stir-fry for 3 minutes until hot.',
      'Stir in the soy sauce, oyster sauce and sesame oil, then fold the egg back through. Top with the green spring onion.',
    ],
    tags: ['dinner', 'quick & easy'],
    daysAgo: 2,
  },
  {
    key: 'banana-bread',
    title: 'One-Bowl Banana Bread',
    slug: 'one-bowl-banana-bread',
    importCode: 'BANANA12',
    author: 'kate',
    description: 'For the bananas nobody will eat. One bowl, no mixer, and it toasts beautifully.',
    prepTime: 15,
    cookTime: 55,
    servings: 10,
    difficulty: Difficulty.Easy,
    measureSystem: MeasureSystem.metric,
    ingredients: [
      { name: 'very ripe bananas, mashed', quantity: 3 },
      { name: 'butter, melted', quantity: 125, unit: 'g' },
      { name: 'brown sugar', quantity: '3/4', unit: 'cup' },
      { name: 'eggs', quantity: 2 },
      { name: 'vanilla extract', quantity: 1, unit: 'tsp' },
      { name: 'self-raising flour', quantity: 2, unit: 'cup' },
      { name: 'ground cinnamon', quantity: 1, unit: 'tsp' },
    ],
    instructions: [
      'Heat the oven to 170°C (150°C fan-forced). Grease and line a 10 x 20 cm loaf tin.',
      'Mash the bananas in a large bowl, then whisk in the butter, sugar, eggs and vanilla.',
      'Sift in the flour and cinnamon and fold until just combined.',
      'Pour into the tin and bake for 50 to 55 minutes, until a skewer comes out clean.',
      'Cool in the tin for 10 minutes, then turn out onto a rack.',
    ],
    tags: ['baking', 'breakfast', 'family favourite'],
    daysAgo: 8,
  },
];

interface SeedComment {
  user: string;
  recipe: string;
  content: string;
  daysAgo: number;
}

const COMMENTS: SeedComment[] = [
  { user: 'kate', recipe: 'nan-shanks', content: 'Still the best thing about winter. I finally wrote down the quantities instead of guessing.', daysAgo: 40 },
  { user: 'sam', recipe: 'nan-shanks', content: 'Made this for my housemates. Two hours felt like forever but it was worth it.', daysAgo: 14 },
  { user: 'pearl', recipe: 'kate-shanks', content: 'Good idea with the potatoes in the pot. Less washing up.', daysAgo: 19 },
  { user: 'kate', recipe: 'tom-shanks', content: 'The polenta is a great call. The kids asked for it again.', daysAgo: 10 },
  { user: 'sam', recipe: 'pancakes', content: 'Used the Aussie conversion and they came out perfectly. Our cups are bigger, who knew.', daysAgo: 3 },
  { user: 'kate', recipe: 'oat-biscuits', content: 'These disappear the same day every time.', daysAgo: 25 },
  { user: 'tom', recipe: 'pumpkin-soup', content: 'Roasting it first makes such a difference. Added a pinch of chilli flakes.', daysAgo: 2 },
  { user: 'pearl', recipe: 'fried-rice', content: 'Proud of you, love. Save me some next time.', daysAgo: 1 },
];

interface SeedRating {
  user: string;
  recipe: string;
  value: number;
}

const RATINGS: SeedRating[] = [
  { user: 'kate', recipe: 'nan-shanks', value: 5 },
  { user: 'sam', recipe: 'nan-shanks', value: 5 },
  { user: 'tom', recipe: 'nan-shanks', value: 4 },
  { user: 'pearl', recipe: 'kate-shanks', value: 4 },
  { user: 'kate', recipe: 'tom-shanks', value: 5 },
  { user: 'sam', recipe: 'pancakes', value: 5 },
  { user: 'kate', recipe: 'oat-biscuits', value: 5 },
  { user: 'tom', recipe: 'pumpkin-soup', value: 4 },
];

const LIKES: Array<[string, string, number]> = [
  ['kate', 'nan-shanks', 30],
  ['sam', 'nan-shanks', 5],
  ['tom', 'nan-shanks', 20],
  ['casey', 'nan-shanks', 3],
  ['pearl', 'kate-shanks', 4],
  ['sam', 'kate-shanks', 2],
  ['sam', 'pancakes', 3],
  ['kate', 'pancakes', 1],
  ['pearl', 'oat-biscuits', 2],
  ['tom', 'pumpkin-soup', 1],
  ['pearl', 'fried-rice', 1],
  ['casey', 'banana-bread', 2],
];

const FAVOURITES: Array<[string, string]> = [
  ['sam', 'nan-shanks'],
  ['kate', 'nan-shanks'],
  ['sam', 'pancakes'],
  ['kate', 'oat-biscuits'],
  ['tom', 'lemon-delicious'],
  ['kate', 'zucchini-slice'],
];

const FOLLOWS: Array<[string, string]> = [
  ['sam', 'pearl'],
  ['sam', 'kate'],
  ['kate', 'pearl'],
  ['tom', 'pearl'],
  ['pearl', 'kate'],
];

function daysAgo(days: number): Date {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date;
}

async function clearDatabase(): Promise<void> {
  await prisma.sponsorImpression.deleteMany();
  await prisma.mealPlan.deleteMany();
  await prisma.shoppingListItem.deleteMany();
  await prisma.shoppingList.deleteMany();
  await prisma.like.deleteMany();
  await prisma.favorite.deleteMany();
  await prisma.comment.deleteMany();
  await prisma.rating.deleteMany();
  await prisma.recipe.updateMany({ data: { parentRecipeId: null } });
  await prisma.recipe.deleteMany();
  await prisma.sponsor.deleteMany();
  await prisma.tag.deleteMany();
  await prisma.follows.deleteMany();
  await prisma.session.deleteMany();
  await prisma.account.deleteMany();
  await prisma.verification.deleteMany();
  await prisma.user.deleteMany();
}

async function main(): Promise<void> {
  if (process.env.NODE_ENV === 'production' && process.env.SEED_ALLOW_RESET !== 'true') {
    throw new Error('Refusing to seed: this deletes all data. Set SEED_ALLOW_RESET=true to override.');
  }

  for (const recipe of RECIPES) {
    if (!isValidImportCode(recipe.importCode)) {
      throw new Error(`Seed import code ${recipe.importCode} is not 8 upper-case letters or digits`);
    }
  }

  console.log('Clearing existing data...');
  await clearDatabase();

  const tagIds = new Map<string, string>();
  for (const name of TAG_NAMES) {
    const tag = await prisma.tag.create({ data: { name } });
    tagIds.set(name, tag.id);
  }

  const passwordHash = await hashPassword(DEMO_PASSWORD);
  const userIds = new Map<string, string>();
  for (const seedUser of USERS) {
    const user = await prisma.user.create({
      data: {
        name: seedUser.name,
        email: seedUser.email,
        emailVerified: true,
        bio: seedUser.bio,
        role: seedUser.role ?? UserRole.user,
      },
    });
    // Better Auth reads email and password logins from the account table.
    await prisma.account.create({
      data: {
        userId: user.id,
        accountId: user.id,
        providerId: 'credential',
        password: passwordHash,
      },
    });
    userIds.set(seedUser.key, user.id);
  }

  const recipeIds = new Map<string, string>();
  for (const recipe of RECIPES) {
    const authorId = userIds.get(recipe.author);
    if (!authorId) throw new Error(`Unknown author ${recipe.author}`);
    const parentRecipeId = recipe.parent ? recipeIds.get(recipe.parent) : undefined;
    if (recipe.parent && !parentRecipeId) {
      throw new Error(`Parent ${recipe.parent} must be seeded before ${recipe.key}`);
    }

    const created = await prisma.recipe.create({
      data: {
        title: recipe.title,
        slug: recipe.slug,
        description: recipe.description,
        story: recipe.story ?? null,
        prepTime: recipe.prepTime,
        cookTime: recipe.cookTime,
        servings: recipe.servings,
        difficulty: recipe.difficulty,
        measureSystem: recipe.measureSystem,
        ingredients: JSON.stringify(recipe.ingredients),
        instructions: JSON.stringify(recipe.instructions.map((text) => ({ text }))),
        faqs: recipe.faqs ? JSON.stringify(recipe.faqs) : null,
        photos: null,
        importCode: recipe.importCode,
        authorId,
        parentRecipeId: parentRecipeId ?? null,
        remixNote: recipe.remixNote ?? null,
        createdAt: daysAgo(recipe.daysAgo),
        tags: {
          connect: recipe.tags.map((name) => {
            const id = tagIds.get(name);
            if (!id) throw new Error(`Unknown tag ${name}`);
            return { id };
          }),
        },
      },
    });
    recipeIds.set(recipe.key, created.id);
  }

  const idFor = (map: Map<string, string>, key: string): string => {
    const id = map.get(key);
    if (!id) throw new Error(`Unknown seed key ${key}`);
    return id;
  };

  for (const [user, recipe, days] of LIKES) {
    await prisma.like.create({
      data: { userId: idFor(userIds, user), recipeId: idFor(recipeIds, recipe), createdAt: daysAgo(days) },
    });
  }
  for (const [user, recipe] of FAVOURITES) {
    await prisma.favorite.create({
      data: { userId: idFor(userIds, user), recipeId: idFor(recipeIds, recipe) },
    });
  }
  for (const comment of COMMENTS) {
    await prisma.comment.create({
      data: {
        content: comment.content,
        authorId: idFor(userIds, comment.user),
        recipeId: idFor(recipeIds, comment.recipe),
        createdAt: daysAgo(comment.daysAgo),
      },
    });
  }
  for (const rating of RATINGS) {
    await prisma.rating.create({
      data: { value: rating.value, userId: idFor(userIds, rating.user), recipeId: idFor(recipeIds, rating.recipe) },
    });
  }
  for (const [follower, following] of FOLLOWS) {
    await prisma.follows.create({
      data: { followerId: idFor(userIds, follower), followingId: idFor(userIds, following) },
    });
  }

  console.log(
    `Seeded ${USERS.length} users, ${RECIPES.length} recipes, ${TAG_NAMES.length} tags, ` +
      `${LIKES.length} likes, ${FAVOURITES.length} favourites, ${COMMENTS.length} comments, ` +
      `${RATINGS.length} ratings and ${FOLLOWS.length} follows.`
  );
  console.log('Demo logins: pearl@, kate@, sam@, tom@, casey@ and admin@example.com, password in prisma/seed.ts.');
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error: unknown) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
