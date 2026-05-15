import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function seed() {
  console.log('Seeding recipes...');

  const dummyUser = await prisma.user.upsert({
    where: { email: 'chef@example.com' },
    update: {},
    create: {
      email: 'chef@example.com',
      name: 'masterchef',
      emailVerified: true
    }
  });

  const recipes = [
    {
      title: 'Classic Garlic Butter Steak Bites',
      slug: 'classic-garlic-butter-steak-bites',
      description: 'Tender, juicy steak bites seared in brown butter and garlic. This makes a perfect quick dinner or appetizer for sharing!',
      ingredients: JSON.stringify([
        { quantity: 1.5, unit: 'lbs', name: 'Sirloin steak, cut into 1-inch cubes' },
        { quantity: 1, unit: 'tbsp', name: 'Olive oil' },
        { quantity: 4, unit: 'tbsp', name: 'Unsalted butter' },
        { quantity: 4, unit: 'cloves', name: 'Garlic, minced' },
        { quantity: 1, unit: 'tsp', name: 'Fresh parsley, chopped' }
      ]),
      instructions: JSON.stringify([
        { text: 'Season the steak cubes generously with salt and pepper.', image: '' },
        { text: 'Heat olive oil in a large skillet over high heat until smoking hot.', image: '' },
        { text: 'Add the steak bites in a single layer. Sear for 2 minutes without moving them to get a nice crust.', image: '' },
        { text: 'Flip and sear the other sides for 1 more minute.', image: '' },
        { text: 'Reduce heat to medium. Add butter and garlic to the skillet. Cook for 1 minute, tossing the steak to coat in the butter sauce.', image: '' },
        { text: 'Garnish with fresh parsley and serve immediately.', image: '' }
      ]),
      prepTime: 10,
      cookTime: 10,
      servings: 4,
      photos: JSON.stringify(['https://images.unsplash.com/photo-1600891964092-4316c288032e?auto=format&fit=crop&q=80&w=1000']),
      authorId: dummyUser.id,
      importCode: 'MstChf01',
    },
    {
      title: 'Creamy Tuscan Chicken',
      slug: 'creamy-tuscan-chicken',
      description: 'A restaurant-quality dinner featuring pan-seared chicken breasts in a rich garlic, sun-dried tomato, and spinach cream sauce.',
      ingredients: JSON.stringify([
        { quantity: 2, unit: 'large', name: 'Chicken breasts, halved horizontally' },
        { quantity: 0.5, unit: 'cup', name: 'Sun-dried tomatoes, diced' },
        { quantity: 2, unit: 'cups', name: 'Fresh baby spinach' },
        { quantity: 1, unit: 'cup', name: 'Heavy cream' },
        { quantity: 0.5, unit: 'cup', name: 'Chicken broth' },
        { quantity: 0.25, unit: 'cup', name: 'Parmesan cheese, grated' },
        { quantity: 3, unit: 'cloves', name: 'Garlic, minced' }
      ]),
      instructions: JSON.stringify([
        { text: 'Season chicken cutlets with salt, pepper, and Italian seasoning.', image: '' },
        { text: 'Heat oil in a skillet over medium-high heat. Sear chicken for 5 minutes per side until golden and cooked through. Remove and set aside.', image: '' },
        { text: 'In the same skillet, add garlic and sun-dried tomatoes. Cook for 1 minute until fragrant.', image: '' },
        { text: 'Pour in chicken broth and heavy cream. Bring to a gentle simmer.', image: '' },
        { text: 'Stir in parmesan cheese and spinach. Let it simmer until spinach wilts and sauce slightly thickens.', image: '' },
        { text: 'Return chicken to the skillet, spoon the sauce over top, and serve warm!', image: '' }
      ]),
      prepTime: 15,
      cookTime: 20,
      servings: 4,
      photos: JSON.stringify(['https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?auto=format&fit=crop&q=80&w=1000']),
      authorId: dummyUser.id,
      importCode: 'MstChf02',
    },
    {
      title: 'Avocado Toast with Poached Egg',
      slug: 'avocado-toast-with-poached-egg',
      description: 'The ultimate breakfast or brunch! Crispy sourdough toast topped with creamy mashed avocado, a perfectly runny poached egg, and everything bagel seasoning.',
      ingredients: JSON.stringify([
        { quantity: 2, unit: 'slices', name: 'Sourdough bread, thick cut' },
        { quantity: 1, unit: 'large', name: 'Avocado, ripe' },
        { quantity: 2, unit: 'large', name: 'Eggs' },
        { quantity: 1, unit: 'tbsp', name: 'White vinegar' },
        { quantity: 1, unit: 'tsp', name: 'Everything bagel seasoning' }
      ]),
      instructions: JSON.stringify([
        { text: 'Bring a pot of water to a gentle simmer. Add the white vinegar.', image: '' },
        { text: 'Crack one egg into a small ramekin. Create a vortex in the simmering water with a spoon, and gently slide the egg into the center. Cook for 3 minutes for a runny yolk. Remove with a slotted spoon.', image: '' },
        { text: 'While eggs are poaching, toast the sourdough slices until golden brown.', image: '' },
        { text: 'Halve the avocado, remove the pit, and mash the flesh in a bowl with a pinch of salt and a squeeze of lemon juice if desired.', image: '' },
        { text: 'Spread the mashed avocado generously over the toasted bread.', image: '' },
        { text: 'Top each toast with a poached egg and sprinkle generously with Everything Bagel seasoning. Serve immediately.', image: '' }
      ]),
      prepTime: 10,
      cookTime: 5,
      servings: 2,
      photos: JSON.stringify(['https://images.unsplash.com/photo-1525351484163-f52963b524bf?auto=format&fit=crop&q=80&w=1000']),
      authorId: dummyUser.id,
      importCode: 'MstChf03',
    }
  ];

  for (const recipe of recipes) {
    const existing = await prisma.recipe.findFirst({ where: { importCode: recipe.importCode } });
    if (!existing) {
      await prisma.recipe.create({ data: recipe });
    }
  }

  console.log('Successfully seeded recipes!');
}

seed().catch((e) => {
  console.error(e);
  process.exit(1);
}).finally(async () => {
  await prisma.$disconnect();
});
