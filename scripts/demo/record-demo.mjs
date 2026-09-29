// Records the RecipeBrowser demo (about 80 seconds) against a running production build.
//
//   1. Reseed the fictional data:  npx tsx prisma/seed.ts
//   2. Build and start:            npm run build && npx next start -p 5500
//   3. Record:                     node scripts/demo/record-demo.mjs <rawDir> [baseUrl]
//   4. Encode:                     node scripts/demo/encode.mjs <rawDir>/recipebrowser.webm \
//                                    <rawDir>/recipebrowser.cues.json <outDir> recipebrowser-demo
//
// Set DEMO_PLAYWRIGHT to a file URL of another playwright/index.mjs to reuse an installed browser.
// The demo signs in as the fictional cook "Sam" before recording starts, so no login is on screen.
import { startDemo } from './recorder.mjs';

const [rawDir, baseUrl = 'http://localhost:5500'] = process.argv.slice(2);
if (!rawDir) {
  console.error('usage: node scripts/demo/record-demo.mjs <rawDir> [baseUrl]');
  process.exit(2);
}

const demo = await startDemo({ outDir: rawDir });
const { page, context } = demo;

// Sign in off camera with the seed's demo account.
const signIn = await context.request.post(`${baseUrl}/api/auth/sign-in/email`, {
  data: { email: 'sam@example.com', password: 'kitchen-demo-2026' },
  headers: { Origin: baseUrl },
});
if (!signIn.ok()) throw new Error(`demo sign-in failed: ${signIn.status()}`);

await page.goto(`${baseUrl}/`, { waitUntil: 'load' });
await page.getByRole('heading', { name: /Welcome back/ }).waitFor();
await demo.pause(600);
demo.begin();

// 1. Home and search
demo.say("Sam keeps the family's recipes in RecipeBrowser. Tonight it's a US pancake recipe from a friend.");
await demo.pause(2600);
const search = page.getByRole('searchbox', { name: /Search recipes/ });
await demo.type(search, 'pancakes', { delay: 90, pauseAfter: 300 });
await page.keyboard.press('Enter');
await page.waitForURL(/search=pancakes/);
await demo.pause(1400);
await demo.click(page.getByRole('link', { name: 'Buttermilk Pancakes' }), { pauseAfter: 1200 });

// 2. Cook it the Aussie way
demo.say('It is written in US cups, sticks and Fahrenheit. A US cup is smaller than an Australian one.');
await demo.moveTo(page.getByRole('heading', { level: 1 }));
await demo.pause(1800);
await demo.scrollBy(520, { pauseAfter: 900 });
const ingredients = page.getByTestId('ingredient-list');
await demo.moveTo(ingredients.getByText('all-purpose flour'));
await demo.pause(1500);
demo.say('One tap cooks it the Aussie way: grams, millilitres, Australian spoons and degrees Celsius.');
await demo.click(page.getByRole('button', { name: 'Cook it the Aussie way' }).first(), { pauseAfter: 1200 });
await page.getByRole('heading', { name: 'Ingredients' }).scrollIntoViewIfNeeded();
await demo.moveTo(ingredients.getByText('250 g', { exact: false }).first());
await demo.pause(2400);
await demo.moveTo(page.getByText('Heat the oven to 90°C', { exact: false }));
await demo.pause(1600);

// 3. Scale servings
demo.say('Feeding eight instead of four? Scale it and every amount follows.');
const more = page.getByRole('button', { name: 'More servings' });
for (let i = 0; i < 4; i += 1) await demo.click(more, { pauseAfter: 350 });
await demo.moveTo(ingredients.getByText('500 g', { exact: false }).first());
await demo.pause(2000);

// 4. Cook Mode
demo.say('Cook Mode keeps the screen on and walks through one step at a time.');
await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
await demo.pause(700);
await demo.click(page.getByRole('button', { name: 'Cook Mode' }), { pauseAfter: 1200 });
const cook = page.getByRole('dialog');
await demo.click(cook.getByRole('checkbox', { name: /500 g plain flour/ }), { pauseAfter: 500 });
await demo.click(cook.getByRole('checkbox', { name: /950 ml buttermilk/ }), { pauseAfter: 700 });
await cook.getByRole('heading', { name: 'Method' }).scrollIntoViewIfNeeded();
await demo.pause(500);
await demo.click(cook.getByRole('button', { name: /Next step/ }), { pauseAfter: 1200 });
await demo.click(cook.getByRole('button', { name: /Next step/ }), { pauseAfter: 1500 });
await demo.click(cook.getByRole('button', { name: 'Exit' }), { pauseAfter: 800 });

// 5. Remix Nan's recipe and see the family tree
demo.say("Now Nan's lamb shanks. The family tree shows her original and the versions Kate and Tom made.");
await page.goto(`${baseUrl}/recipes/nans-lamb-shanks`, { waitUntil: 'load' });
await demo.pause(900);
const tree = page.getByRole('region', { name: 'Family recipe tree' });
await demo.moveTo(tree.getByText("Kate's Slow-Cooker Lamb Shanks", { exact: true }));
await demo.pause(4000);
demo.say('Sam remixes it and notes what will change. The copy opens ready to edit.');
await demo.click(page.getByRole('button', { name: 'Remix' }), { pauseAfter: 700 });
const remix = page.getByRole('dialog', { name: 'Make your own version' });
await demo.type(remix.getByLabel(/What will you change/), 'Pressure cooker, 45 minutes. Extra garlic.', { delay: 40 });
await demo.click(remix.getByRole('button', { name: 'Create my version' }), { pauseAfter: 400 });
await page.waitForURL(/\/edit$/);
await demo.pause(1000);
const title = page.getByLabel('Recipe name');
await demo.click(title, { pauseAfter: 200 });
await title.fill('');
await title.pressSequentially("Sam's Pressure-Cooker Lamb Shanks", { delay: 40 });
await demo.pause(600);
const garlic = page.getByLabel('Ingredient 7 amount');
await demo.click(garlic, { pauseAfter: 200 });
await garlic.fill('5');
await demo.pause(600);
await demo.click(page.getByRole('button', { name: 'Save changes' }), { pauseAfter: 300 });
await page.getByRole('heading', { level: 1, name: "Sam's Pressure-Cooker Lamb Shanks" }).waitFor();
await demo.pause(800);

demo.say("Sam's version joins the tree, still linked to Nan's original.");
const newTree = page.getByRole('region', { name: 'Family recipe tree' });
await demo.moveTo(newTree.getByText("Sam's Pressure-Cooker Lamb Shanks", { exact: true }));
await demo.pause(2600);

// 6. What changed
demo.say('And anyone can see exactly what changed from the original.');
await demo.click(newTree.getByRole('link', { name: /What changed from/ }), { pauseAfter: 400 });
await page.waitForURL(/\/compare$/);
await demo.pause(1500);
await demo.moveTo(page.getByRole('row', { name: /garlic/ }));
await demo.pause(2200);
await demo.scrollBy(-200, { pauseAfter: 400 });
demo.say('RecipeBrowser: family recipes, in Australian measures. Free during the beta.');
await demo.pause(3200);

const { rawPath, cuesPath } = await demo.finish('recipebrowser');
console.log(rawPath);
console.log(cuesPath);
