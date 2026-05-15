import { PrismaClient, Difficulty } from "@prisma/client";
import bcryptjs from "bcryptjs";
import { nanoid } from "nanoid";

const prisma = new PrismaClient();

// --- Tag Definitions ---
const TAG_NAMES = [
  "Breakfast",
  "Lunch",
  "Dinner",
  "Dessert",
  "Vegan",
  "Quick & Easy",
  "Healthy",
  "Comfort Food",
  "Italian",
  "Asian",
  "Mediterranean",
  "One-Pot",
];

// --- User Definitions ---
const USERS = [
  {
    name: "Emma Richardson",
    email: "emma@example.com",
    password: "Password123!",
    bio: "Home cook with a passion for Mediterranean flavours. Love sharing family recipes passed down through generations.",
    image: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200",
  },
  {
    name: "Marcus Chen",
    email: "marcus@example.com",
    password: "Password123!",
    bio: "Street food enthusiast and amateur chef. Always experimenting with Asian-fusion dishes in my tiny kitchen.",
    image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200",
  },
  {
    name: "Sofia Andersson",
    email: "sofia@example.com",
    password: "Password123!",
    bio: "Vegan baker and sustainability advocate. I believe plant-based food can be just as indulgent and satisfying.",
    image: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=200",
  },
];

// --- Recipe Definitions ---
interface RecipeDefinition {
  title: string;
  slug: string;
  description: string;
  prepTime: number;
  cookTime: number;
  servings: number;
  difficulty: Difficulty;
  ingredients: Array<{ name: string; quantity: string | number; unit?: string }>;
  instructions: Array<{ text: string }>;
  photos: string[];
  story?: string;
  faqs?: Array<{ question: string; answer: string }>;
  tags: string[];
  authorIndex: number;
}

const RECIPES: RecipeDefinition[] = [
  {
    title: "Classic Eggs Benedict with Hollandaise",
    slug: "classic-eggs-benedict-with-hollandaise",
    description:
      "Perfectly poached eggs on toasted English muffins, drizzled with rich homemade hollandaise sauce. A weekend brunch staple that is easier than you think.",
    prepTime: 20,
    cookTime: 15,
    servings: 4,
    difficulty: Difficulty.Medium,
    ingredients: [
      { name: "English muffins", quantity: 4, unit: "whole" },
      { name: "Eggs", quantity: 8, unit: "whole" },
      { name: "Canadian bacon", quantity: 4, unit: "slices" },
      { name: "Egg yolks", quantity: 3, unit: "whole" },
      { name: "Unsalted butter", quantity: "125", unit: "g" },
      { name: "Lemon juice", quantity: 1, unit: "tbsp" },
      { name: "White vinegar", quantity: 1, unit: "tbsp" },
      { name: "Cayenne pepper", quantity: "1/8", unit: "tsp" },
      { name: "Fresh chives", quantity: 2, unit: "tbsp" },
      { name: "Salt and pepper", quantity: "to taste" },
    ],
    instructions: [
      { text: "Make the hollandaise: melt butter in a small saucepan until foaming. Whisk egg yolks and lemon juice in a heatproof bowl over simmering water until thick and pale." },
      { text: "Slowly drizzle in the melted butter while whisking constantly until the sauce is thick and glossy. Season with cayenne, salt, and pepper. Keep warm." },
      { text: "Bring a deep pan of water to a gentle simmer and add the white vinegar. Create a whirlpool and carefully crack each egg into the water. Poach for 3-4 minutes until whites are set but yolks remain runny." },
      { text: "Toast the English muffins and warm the Canadian bacon in a skillet over medium heat." },
      { text: "Assemble: place a muffin half on each plate, top with bacon, a poached egg, and generous hollandaise. Garnish with fresh chives." },
    ],
    photos: ["https://images.unsplash.com/photo-1773091839506-26ecff84172c?w=800"],
    story:
      "My grandmother made eggs benedict every Sunday morning. She would wake up at dawn to prep the hollandaise from scratch, and the smell of butter and lemon would drift through the house. This recipe is her original, unchanged, and still the best I have ever tasted.",
    faqs: [
      { question: "Can I make the hollandaise ahead of time?", answer: "It is best served immediately, but you can keep it warm in a thermos for up to 2 hours. Do not reheat as the eggs may scramble." },
      { question: "How do I know when the poached eggs are done?", answer: "Gently press the yolk area with a spoon. It should feel soft and jiggly. The whites should be fully opaque and set." },
    ],
    tags: ["Breakfast", "Comfort Food"],
    authorIndex: 0,
  },
  {
    title: "Creamy Tuscan Chicken Pasta",
    slug: "creamy-tuscan-chicken-pasta",
    description:
      "Sun-dried tomatoes, spinach, and tender chicken in a luscious garlic-parmesan cream sauce tossed with penne. Ready in 30 minutes.",
    prepTime: 10,
    cookTime: 20,
    servings: 4,
    difficulty: Difficulty.Easy,
    ingredients: [
      { name: "Chicken breast", quantity: 500, unit: "g" },
      { name: "Penne pasta", quantity: 400, unit: "g" },
      { name: "Heavy cream", quantity: 300, unit: "ml" },
      { name: "Sun-dried tomatoes", quantity: 80, unit: "g" },
      { name: "Fresh baby spinach", quantity: 150, unit: "g" },
      { name: "Parmesan cheese", quantity: 80, unit: "g" },
      { name: "Garlic cloves", quantity: 4, unit: "whole" },
      { name: "Italian seasoning", quantity: 1, unit: "tbsp" },
      { name: "Olive oil", quantity: 2, unit: "tbsp" },
      { name: "Salt and pepper", quantity: "to taste" },
    ],
    instructions: [
      { text: "Season chicken with Italian seasoning, salt, and pepper. Sear in olive oil over medium-high heat until golden and cooked through, about 5-6 minutes per side. Remove and slice." },
      { text: "Cook penne according to package directions until al dente. Reserve 1 cup of pasta water before draining." },
      { text: "In the same skillet, saute minced garlic for 30 seconds. Add heavy cream and bring to a gentle simmer." },
      { text: "Stir in parmesan until melted and smooth. Add sun-dried tomatoes and spinach, cooking until spinach wilts." },
      { text: "Toss in the pasta and sliced chicken. Add pasta water as needed to reach your desired consistency. Serve immediately with extra parmesan." },
    ],
    photos: ["https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?w=800"],
    story:
      "This dish saved my weeknight dinners. It tastes like something from a fancy Italian restaurant but comes together in the time it takes to boil pasta. My partner requests it every Monday.",
    tags: ["Dinner", "Italian", "Quick & Easy"],
    authorIndex: 1,
  },
  {
    title: "Vegan Black Bean Buddha Bowl",
    slug: "vegan-black-bean-buddha-bowl",
    description:
      "A vibrant plant-powered bowl with roasted sweet potato, spiced black beans, avocado, and a tangy tahini-lime dressing. Wholesome and deeply satisfying.",
    prepTime: 15,
    cookTime: 25,
    servings: 2,
    difficulty: Difficulty.Easy,
    ingredients: [
      { name: "Sweet potato", quantity: 1, unit: "large" },
      { name: "Canned black beans", quantity: 400, unit: "g" },
      { name: "Quinoa", quantity: 120, unit: "g" },
      { name: "Ripe avocado", quantity: 1, unit: "whole" },
      { name: "Red cabbage", quantity: 100, unit: "g" },
      { name: "Tahini", quantity: 3, unit: "tbsp" },
      { name: "Lime", quantity: 1, unit: "whole" },
      { name: "Cumin", quantity: 1, unit: "tsp" },
      { name: "Smoked paprika", quantity: "1/2", unit: "tsp" },
      { name: "Fresh cilantro", quantity: "a handful" },
    ],
    instructions: [
      { text: "Preheat oven to 200C. Cube sweet potato, toss with olive oil, cumin, and smoked paprika. Roast for 25 minutes until caramelised." },
      { text: "Cook quinoa according to package directions. Drain and rinse black beans, then warm through in a small pot." },
      { text: "Make the dressing: whisk tahini, juice of one lime, 2 tbsp water, and a pinch of salt until smooth." },
      { text: "Slice avocado and shred red cabbage." },
      { text: "Assemble bowls: quinoa base, roasted sweet potato, black beans, shredded cabbage, and avocado. Drizzle generously with tahini-lime dressing and top with fresh cilantro." },
    ],
    photos: ["https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=800"],
    story:
      "When I transitioned to a plant-based diet, I thought I would miss hearty meals. This bowl proved me wrong. The combination of creamy avocado, smoky beans, and tangy tahini is pure comfort.",
    tags: ["Vegan", "Healthy", "Lunch", "Quick & Easy"],
    authorIndex: 2,
  },
  {
    title: "Slow-Braised Lamb Shanks with Red Wine",
    slug: "slow-braised-lamb-shanks-with-red-wine",
    description:
      "Fall-off-the-bone lamb shanks braised in a rich red wine and tomato sauce with rosemary and garlic. Perfect for a cosy weekend dinner.",
    prepTime: 15,
    cookTime: 180,
    servings: 4,
    difficulty: Difficulty.Hard,
    ingredients: [
      { name: "Lamb shanks", quantity: 4, unit: "whole" },
      { name: "Red wine", quantity: 375, unit: "ml" },
      { name: "Crushed tomatoes", quantity: 400, unit: "g" },
      { name: "Carrots", quantity: 3, unit: "whole" },
      { name: "Onion", quantity: 1, unit: "large" },
      { name: "Garlic cloves", quantity: 6, unit: "whole" },
      { name: "Fresh rosemary", quantity: 3, unit: "sprigs" },
      { name: "Fresh thyme", quantity: 3, unit: "sprigs" },
      { name: "Beef stock", quantity: 500, unit: "ml" },
      { name: "Olive oil", quantity: 3, unit: "tbsp" },
      { name: "Plain flour", quantity: 2, unit: "tbsp" },
      { name: "Salt and pepper", quantity: "to taste" },
    ],
    instructions: [
      { text: "Preheat oven to 160C. Season lamb shanks generously with salt and pepper, then dust lightly with flour." },
      { text: "Heat olive oil in a large Dutch oven over high heat. Sear lamb shanks on all sides until deeply browned, about 3 minutes per side. Remove and set aside." },
      { text: "Reduce heat to medium. Saute diced onion and carrots for 5 minutes until softened. Add garlic and cook 1 minute more." },
      { text: "Pour in red wine, scraping up any browned bits from the bottom. Add crushed tomatoes, stock, rosemary, and thyme. Bring to a simmer." },
      { text: "Nestle the lamb shanks back into the sauce. Cover and transfer to the oven. Braise for 2.5 to 3 hours, turning shanks halfway through, until meat is falling off the bone." },
      { text: "Remove shanks and reduce sauce on the stovetop if needed for thickness. Serve shanks over creamy mashed potatoes with the braising liquid spooned over." },
    ],
    photos: ["https://images.unsplash.com/photo-1544025162-d76694265947?w=800"],
    story:
      "This is the kind of dish that fills the house with the most incredible aroma for hours. My father used to make lamb shanks on cold Sunday afternoons, and the smell alone was worth the wait. The low-and-slow method transforms a humble cut into something extraordinary.",
    faqs: [
      { question: "Can I use a slow cooker instead?", answer: "Absolutely. Sear the shanks first, then transfer everything to a slow cooker on Low for 6-8 hours." },
      { question: "What red wine works best?", answer: "A full-bodied wine like Shiraz, Cabernet Sauvignon, or Merlot. Avoid anything too sweet." },
    ],
    tags: ["Dinner", "Comfort Food", "Mediterranean"],
    authorIndex: 0,
  },
  {
    title: "Thai Green Curry with Jasmine Rice",
    slug: "thai-green-curry-with-jasmine-rice",
    description:
      "Fragrant coconut-based curry loaded with vegetables and tender chicken. Bright, aromatic, and ready in 25 minutes.",
    prepTime: 10,
    cookTime: 15,
    servings: 4,
    difficulty: Difficulty.Easy,
    ingredients: [
      { name: "Chicken thighs", quantity: 400, unit: "g" },
      { name: "Coconut milk", quantity: 400, unit: "ml" },
      { name: "Green curry paste", quantity: 3, unit: "tbsp" },
      { name: "Bamboo shoots", quantity: 120, unit: "g" },
      { name: "Thai aubergine", quantity: 2, unit: "whole" },
      { name: "Green beans", quantity: 100, unit: "g" },
      { name: "Thai basil leaves", quantity: 1, unit: "cup" },
      { name: "Fish sauce", quantity: 2, unit: "tbsp" },
      { name: "Palm sugar", quantity: 1, unit: "tbsp" },
      { name: "Jasmine rice", quantity: 300, unit: "g" },
      { name: "Kaffir lime leaves", quantity: 4, unit: "whole" },
    ],
    instructions: [
      { text: "Cook jasmine rice according to package directions." },
      { text: "Slice chicken thighs into bite-sized pieces. Cut Thai aubergine into quarters and trim green beans." },
      { text: "Heat a tablespoon of the thick cream from the top of the coconut milk in a wok over medium-high heat. Add curry paste and fry until fragrant, about 2 minutes." },
      { text: "Add chicken and stir-fry until sealed on the outside. Pour in the remaining coconut milk and add kaffir lime leaves." },
      { text: "Add aubergine and bamboo shoots. Simmer for 8 minutes. Add green beans and cook 2 more minutes." },
      { text: "Season with fish sauce and palm sugar. Stir in Thai basil leaves just before serving. Spoon over jasmine rice." },
    ],
    photos: ["https://images.unsplash.com/photo-1455619452474-d2be8b1e70cd?w=800"],
    tags: ["Dinner", "Asian", "Quick & Easy"],
    authorIndex: 1,
  },
  {
    title: "Fluffy Japanese Souffle Pancakes",
    slug: "fluffy-japanese-souffle-pancakes",
    description:
      "Cloud-like, jiggly pancakes that are a Tokyo cafe specialty. Lighter than air and impossibly photogenic.",
    prepTime: 15,
    cookTime: 20,
    servings: 2,
    difficulty: Difficulty.Hard,
    ingredients: [
      { name: "Egg yolks", quantity: 2, unit: "whole" },
      { name: "Egg whites", quantity: 3, unit: "whole" },
      { name: "Whole milk", quantity: 2, unit: "tbsp" },
      { name: "Vanilla extract", quantity: 1, unit: "tsp" },
      { name: "Cake flour", quantity: 30, unit: "g" },
      { name: "Baking powder", quantity: "1/2", unit: "tsp" },
      { name: "Caster sugar", quantity: 25, unit: "g" },
      { name: "Cream of tartar", quantity: "1/4", unit: "tsp" },
      { name: "Butter", quantity: "for the pan" },
      { name: "Maple syrup", quantity: "to serve" },
      { name: "Fresh berries", quantity: "to serve" },
    ],
    instructions: [
      { text: "Whisk egg yolks with milk and vanilla until smooth. Sift in cake flour and baking powder, then mix until just combined." },
      { text: "In a spotlessly clean bowl, beat egg whites with cream of tartar until foamy. Gradually add caster sugar in three additions, beating to stiff glossy peaks." },
      { text: "Fold one-third of the meringue into the yolk batter to lighten it. Then gently fold in the remaining meringue in two additions, being careful not to deflate." },
      { text: "Heat a non-stick pan over the lowest heat. Brush with butter. Use a piping bag or large spoon to form tall, round pancake stacks in the pan." },
      { text: "Add 2 tablespoons of water to the pan, cover tightly, and cook on the lowest heat for 6-7 minutes. Flip carefully, add another splash of water, cover, and cook 5-6 minutes more." },
      { text: "Serve immediately with maple syrup, fresh berries, and a dusting of icing sugar. They deflate quickly once off the heat." },
    ],
    photos: ["https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=800"],
    story:
      "The first time I had souffle pancakes in Harajuku, I was convinced there was some kind of trick. How can pancakes be this airy? It took me about twelve attempts to perfect the technique at home, but the payoff is enormous.",
    faqs: [
      { question: "Why did my pancakes deflate?", answer: "The most common reasons are over-folding the meringue (deflates the batter) or cooking on heat that is too high. Low and slow is the key." },
    ],
    tags: ["Breakfast", "Dessert", "Asian"],
    authorIndex: 2,
  },
  {
    title: "One-Pot Chicken and Chickpea Tagine",
    slug: "one-pot-chicken-and-chickpea-tagine",
    description:
      "A Moroccan-inspired tagine with warming spices, tender chicken, creamy chickpeas, and dried apricots. All in one pot.",
    prepTime: 10,
    cookTime: 40,
    servings: 4,
    difficulty: Difficulty.Medium,
    ingredients: [
      { name: "Chicken thighs", quantity: 600, unit: "g" },
      { name: "Canned chickpeas", quantity: 400, unit: "g" },
      { name: "Diced tomatoes", quantity: 400, unit: "g" },
      { name: "Dried apricots", quantity: 80, unit: "g" },
      { name: "Red onion", quantity: 1, unit: "large" },
      { name: "Garlic cloves", quantity: 4, unit: "whole" },
      { name: "Ras el hanout", quantity: 2, unit: "tsp" },
      { name: "Ground cumin", quantity: 1, unit: "tsp" },
      { name: "Ground cinnamon", quantity: "1/2", unit: "tsp" },
      { name: "Chicken stock", quantity: 200, unit: "ml" },
      { name: "Fresh coriander", quantity: "a bunch" },
      { name: "Couscous", quantity: 250, unit: "g" },
    ],
    instructions: [
      { text: "Season chicken with ras el hanout, cumin, cinnamon, salt, and pepper." },
      { text: "Heat olive oil in a large pot over medium-high heat. Brown chicken pieces on all sides, about 4 minutes. Remove and set aside." },
      { text: "In the same pot, saute diced red onion until softened, about 5 minutes. Add garlic and cook 1 minute." },
      { text: "Pour in diced tomatoes and chicken stock. Add chickpeas and dried apricots. Nestle chicken back into the sauce." },
      { text: "Cover and simmer on low heat for 30 minutes until chicken is tender and the sauce has thickened." },
      { text: "Meanwhile, prepare couscous according to package directions. Serve tagine over couscous, garnished with fresh coriander." },
    ],
    photos: ["https://images.unsplash.com/photo-1591386767153-987783380885?w=800"],
    tags: ["Dinner", "Mediterranean", "One-Pot"],
    authorIndex: 0,
  },
  {
    title: "Crispy Salmon Bowl with Miso Dressing",
    slug: "crispy-salmon-bowl-with-miso-dressing",
    description:
      "Pan-seared salmon with a shatteringly crispy skin over brown rice, edamame, pickled cucumber, and a white miso-sesame dressing.",
    prepTime: 15,
    cookTime: 12,
    servings: 2,
    difficulty: Difficulty.Medium,
    ingredients: [
      { name: "Salmon fillets", quantity: 2, unit: "whole" },
      { name: "Brown rice", quantity: 200, unit: "g" },
      { name: "Edamame beans", quantity: 100, unit: "g" },
      { name: "Cucumber", quantity: 1, unit: "whole" },
      { name: "Avocado", quantity: 1, unit: "whole" },
      { name: "White miso paste", quantity: 2, unit: "tbsp" },
      { name: "Rice vinegar", quantity: 2, unit: "tbsp" },
      { name: "Sesame oil", quantity: 1, unit: "tbsp" },
      { name: "Soy sauce", quantity: 1, unit: "tbsp" },
      { name: "Sesame seeds", quantity: 1, unit: "tbsp" },
      { name: "Sriracha", quantity: "1/2", unit: "tsp" },
    ],
    instructions: [
      { text: "Cook brown rice according to package directions." },
      { text: "Quick-pickle the cucumber: slice thin, toss with rice vinegar, a pinch of sugar, and salt. Set aside." },
      { text: "Make miso dressing: whisk white miso, sesame oil, soy sauce, rice vinegar, sriracha, and 1 tbsp warm water until smooth." },
      { text: "Pat salmon fillets very dry with paper towels. Season with salt. Heat oil in a non-stick skillet over medium-high heat. Place salmon skin-side down and press gently for 30 seconds." },
      { text: "Cook without moving for 4 minutes until skin is deeply golden and crispy. Flip and cook 2-3 more minutes for medium." },
      { text: "Assemble bowls: brown rice base, topped with sliced avocado, edamame, pickled cucumber, and crispy salmon skin-side up. Drizzle with miso dressing and sprinkle with sesame seeds." },
    ],
    photos: ["https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800"],
    story:
      "The key to crispy salmon skin is patience and a dry surface. Press it down gently when it hits the pan and do not touch it. The reward is that shatteringly crisp texture that makes this bowl feel like something from a top-tier restaurant.",
    tags: ["Dinner", "Healthy", "Asian"],
    authorIndex: 1,
  },
  {
    title: "Vegan Chocolate Avocado Mousse",
    slug: "vegan-chocolate-avocado-mousse",
    description:
      "Rich, silky mousse made with ripe avocados and dark chocolate. You would never guess it is dairy-free. A five-ingredient dessert.",
    prepTime: 10,
    cookTime: 0,
    servings: 4,
    difficulty: Difficulty.Easy,
    ingredients: [
      { name: "Ripe avocados", quantity: 2, unit: "whole" },
      { name: "Dark chocolate (70%)", quantity: 100, unit: "g" },
      { name: "Maple syrup", quantity: 3, unit: "tbsp" },
      { name: "Cocoa powder", quantity: 2, unit: "tbsp" },
      { name: "Vanilla extract", quantity: 1, unit: "tsp" },
      { name: "Pinch of sea salt", quantity: 1, unit: "pinch" },
      { name: "Fresh raspberries", quantity: "to garnish" },
    ],
    instructions: [
      { text: "Melt dark chocolate in a heatproof bowl over simmering water or in 20-second microwave bursts. Stir until smooth and let cool slightly." },
      { text: "Scoop avocado flesh into a food processor. Add maple syrup, cocoa powder, vanilla, and a pinch of sea salt. Blend until completely smooth, scraping down the sides." },
      { text: "Add the melted chocolate and blend again until silky and well combined. Taste and add more maple syrup if needed." },
      { text: "Divide among four small glasses or ramekins. Chill for at least 30 minutes to set." },
      { text: "Serve topped with fresh raspberries and a light dusting of cocoa powder." },
    ],
    photos: ["https://images.unsplash.com/photo-1541783245831-57d6fb0926d3?w=800"],
    story:
      "I served this at a dinner party and no one believed me when I said the main ingredient was avocado. The texture is impossibly creamy, and the dark chocolate completely masks any avocado flavour. It is become my go-to make-ahead dessert.",
    tags: ["Dessert", "Vegan", "Quick & Easy"],
    authorIndex: 2,
  },
  {
    title: "Homemade Margherita Pizza from Scratch",
    slug: "homemade-margherita-pizza-from-scratch",
    description:
      "Thin, crispy crust with San Marzano tomato sauce, fresh mozzarella, and basil. Nothing fancy, just perfect pizza.",
    prepTime: 30,
    cookTime: 12,
    servings: 2,
    difficulty: Difficulty.Medium,
    ingredients: [
      { name: "Bread flour", quantity: 350, unit: "g" },
      { name: "Instant yeast", quantity: 7, unit: "g" },
      { name: "Warm water", quantity: 225, unit: "ml" },
      { name: "Olive oil", quantity: 2, unit: "tbsp" },
      { name: "Salt", quantity: 1, unit: "tsp" },
      { name: "San Marzano tomatoes", quantity: 400, unit: "g" },
      { name: "Fresh mozzarella", quantity: 200, unit: "g" },
      { name: "Fresh basil leaves", quantity: "a bunch" },
      { name: "Garlic clove", quantity: 1, unit: "whole" },
      { name: "Semolina flour", quantity: "for dusting" },
    ],
    instructions: [
      { text: "Mix flour, yeast, and salt in a large bowl. Add warm water and olive oil. Stir until a shaggy dough forms, then knead on a floured surface for 8-10 minutes until smooth and elastic." },
      { text: "Place dough in an oiled bowl, cover, and let rise for 1 hour or until doubled in size." },
      { text: "Meanwhile, make the sauce: crush San Marzano tomatoes by hand into a bowl, add minced garlic, a drizzle of olive oil, and salt to taste. Do not cook the sauce." },
      { text: "Preheat oven to its highest setting (ideally 260C+). Place a baking stone or inverted baking sheet inside to preheat." },
      { text: "Divide dough in half. Stretch each piece into a thin round on semolina-dusted parchment. Spread sauce, tear mozzarella over the top, and drizzle with olive oil." },
      { text: "Slide onto the preheated stone. Bake 10-12 minutes until crust is charred in spots and cheese is bubbling. Top with fresh basil and serve." },
    ],
    photos: ["https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=800"],
    story:
      "I spent three years perfecting this dough. The secret is a very hot oven, minimal toppings, and resisting the urge to overload the pizza. When the crust blisters and chars in spots, you know you have got it right.",
    faqs: [
      { question: "Can I make this with all-purpose flour?", answer: "You can, but bread flour gives a chewier, more authentic texture. If using all-purpose, reduce water by about 15ml." },
      { question: "Do I need a pizza stone?", answer: "It helps enormously for the crispy bottom. An inverted preheated baking sheet works as a substitute." },
    ],
    tags: ["Dinner", "Italian", "Comfort Food"],
    authorIndex: 0,
  },
  {
    title: "Overnight Oats with Mango and Coconut",
    slug: "overnight-oats-with-mango-and-coconut",
    description:
      "Creamy overnight oats layered with tropical mango, toasted coconut, and a drizzle of honey. Breakfast prep that feels like a holiday.",
    prepTime: 5,
    cookTime: 0,
    servings: 2,
    difficulty: Difficulty.Easy,
    ingredients: [
      { name: "Rolled oats", quantity: 120, unit: "g" },
      { name: "Coconut milk", quantity: 200, unit: "ml" },
      { name: "Greek yoghurt", quantity: 120, unit: "g" },
      { name: "Chia seeds", quantity: 1, unit: "tbsp" },
      { name: "Ripe mango", quantity: 1, unit: "whole" },
      { name: "Desiccated coconut", quantity: 2, unit: "tbsp" },
      { name: "Honey", quantity: 1, unit: "tbsp" },
      { name: "Vanilla extract", quantity: "1/2", unit: "tsp" },
      { name: "Pinch of salt", quantity: 1, unit: "pinch" },
    ],
    instructions: [
      { text: "In a jar or container, combine rolled oats, coconut milk, greek yoghurt, chia seeds, vanilla, and a pinch of salt. Stir well." },
      { text: "Cover and refrigerate overnight or for at least 4 hours." },
      { text: "In the morning, dice the mango. Toast desiccated coconut in a dry pan for 1-2 minutes until golden." },
      { text: "Layer the oats with mango and toasted coconut. Drizzle with honey and serve cold." },
    ],
    photos: ["https://images.unsplash.com/photo-1517673400267-0251440c45dc?w=800"],
    tags: ["Breakfast", "Healthy", "Quick & Easy"],
    authorIndex: 2,
  },
  {
    title: "Beef Rendang",
    slug: "beef-rendang",
    description:
      "A dry Indonesian curry where beef simmers in coconut milk and spices until deeply caramelised and intensely flavourful. Worth every minute.",
    prepTime: 20,
    cookTime: 180,
    servings: 6,
    difficulty: Difficulty.Hard,
    ingredients: [
      { name: "Beef chuck", quantity: 1, unit: "kg" },
      { name: "Coconut milk", quantity: 800, unit: "ml" },
      { name: "Lemongrass", quantity: 3, unit: "stalks" },
      { name: "Galangal", quantity: 30, unit: "g" },
      { name: "Fresh turmeric", quantity: 15, unit: "g" },
      { name: "Shallots", quantity: 6, unit: "whole" },
      { name: "Garlic cloves", quantity: 6, unit: "whole" },
      { name: "Dried chillies", quantity: 8, unit: "whole" },
      { name: "Kaffir lime leaves", quantity: 6, unit: "whole" },
      { name: "Tamarind paste", quantity: 1, unit: "tbsp" },
      { name: "Palm sugar", quantity: 2, unit: "tbsp" },
      { name: "Vegetable oil", quantity: 3, unit: "tbsp" },
    ],
    instructions: [
      { text: "Cut beef into 3cm chunks. Blend shallots, garlic, dried chillies, galangal, and turmeric into a smooth paste with a little oil." },
      { text: "Heat oil in a large heavy-bottomed pot over medium heat. Fry the spice paste for 5 minutes until fragrant and the oil separates." },
      { text: "Add beef pieces and stir to coat in the paste. Cook for 3-4 minutes until the beef changes colour." },
      { text: "Pour in coconut milk, bruised lemongrass stalks, and kaffir lime leaves. Bring to a boil, then reduce to a gentle simmer." },
      { text: "Cook uncovered for 2-3 hours, stirring occasionally. As the liquid reduces, the curry will transform from soupy to a dry, dark, caramelised mass. Add tamarind paste and palm sugar in the last 30 minutes." },
      { text: "The rendang is ready when the beef is fork-tender and the sauce has reduced to a thick, oil-rich coating. Serve with steamed rice." },
    ],
    photos: ["https://images.unsplash.com/photo-1604152135912-04d0332b9178?w=800"],
    story:
      "Rendang is not a dish you rush. It is a meditation in curry form. My friend Aminah taught me that the magic happens in the last hour, when the coconut milk caramelises and the spices fuse into something completely different. It is the best thing I know how to cook.",
    faqs: [
      { question: "Can I use a slow cooker?", answer: "You can cook on Low for 6-8 hours, but you will need to finish on the stovetop uncovered for the last 30-45 minutes to reduce and caramelise properly." },
      { question: "How spicy is this?", answer: "With 8 dried chillies, it is moderately spicy. Reduce to 4-5 for a milder version. The heat mellows as it cooks." },
    ],
    tags: ["Dinner", "Asian", "Comfort Food"],
    authorIndex: 1,
  },
  {
    title: "Honey Garlic Butter Roast Chicken",
    slug: "honey-garlic-butter-roast-chicken",
    description:
      "A whole roast chicken glazed with honey, garlic, and butter. The skin is impossibly golden and crisp, and the meat stays juicy.",
    prepTime: 15,
    cookTime: 75,
    servings: 4,
    difficulty: Difficulty.Medium,
    ingredients: [
      { name: "Whole chicken", quantity: 1.8, unit: "kg" },
      { name: "Unsalted butter", quantity: 60, unit: "g" },
      { name: "Honey", quantity: 3, unit: "tbsp" },
      { name: "Garlic cloves", quantity: 8, unit: "whole" },
      { name: "Lemon", quantity: 1, unit: "whole" },
      { name: "Fresh thyme", quantity: 4, unit: "sprigs" },
      { name: "Fresh rosemary", quantity: 2, unit: "sprigs" },
      { name: "Olive oil", quantity: 1, unit: "tbsp" },
      { name: "Salt and pepper", quantity: "to taste" },
      { name: "Baby potatoes", quantity: 500, unit: "g" },
    ],
    instructions: [
      { text: "Preheat oven to 200C. Pat the chicken very dry with paper towels. Season generously inside and out with salt and pepper." },
      { text: "Stuff the cavity with halved lemon, 4 crushed garlic cloves, and the thyme and rosemary sprigs." },
      { text: "Melt butter with honey, minced garlic, and a splash of olive oil. Brush half over the chicken." },
      { text: "Place chicken on a bed of halved baby potatoes in a roasting tin. Roast for 50 minutes." },
      { text: "Baste with remaining honey garlic butter. Roast another 20-25 minutes until the internal temperature reaches 74C and the skin is deep golden." },
      { text: "Rest for 15 minutes before carving. The juices will redistribute and the skin stays crisp. Serve with the pan potatoes." },
    ],
    photos: ["https://images.unsplash.com/photo-1598103442097-8b74394b95c6?w=800"],
    story:
      "There is nothing more comforting than a perfectly roasted chicken. This recipe is my fail-safe for Sunday dinners. The combination of honey and garlic in the butter glaze creates this amazing caramelised skin that people always comment on.",
    tags: ["Dinner", "Comfort Food", "Mediterranean"],
    authorIndex: 0,
  },
  {
    title: "Greek Lemon Orzo Soup",
    slug: "greek-lemon-orzo-soup",
    description:
      "A bright, creamyAvgolemono-inspired soup with tender orzo, shredded chicken, and a velvet egg-lemon finish. Comfort in a bowl.",
    prepTime: 10,
    cookTime: 25,
    servings: 4,
    difficulty: Difficulty.Easy,
    ingredients: [
      { name: "Chicken breast", quantity: 300, unit: "g" },
      { name: "Orzo pasta", quantity: 150, unit: "g" },
      { name: "Chicken stock", quantity: 1.2, unit: "litres" },
      { name: "Eggs", quantity: 3, unit: "whole" },
      { name: "Lemons", quantity: 2, unit: "whole" },
      { name: "Fresh dill", quantity: 3, unit: "tbsp" },
      { name: "Fresh spinach", quantity: 100, unit: "g" },
      { name: "Garlic cloves", quantity: 3, unit: "whole" },
      { name: "Olive oil", quantity: 1, unit: "tbsp" },
      { name: "Salt and pepper", quantity: "to taste" },
    ],
    instructions: [
      { text: "Bring chicken stock to a boil. Add chicken breasts and simmer for 15 minutes until cooked through. Remove chicken and shred with two forks." },
      { text: "Add orzo to the simmering stock. Cook for 8-9 minutes until al dente, stirring occasionally to prevent sticking." },
      { text: "In a bowl, whisk eggs with lemon juice until frothy. Slowly ladle in about 1 cup of hot broth while whisking constantly to temper the eggs." },
      { text: "Pour the egg-lemon mixture back into the pot, stirring gently. Do not boil after this point or the eggs may scramble." },
      { text: "Add shredded chicken and spinach. Stir until spinach wilts. Season with salt, pepper, and a drizzle of olive oil." },
      { text: "Serve in warm bowls with fresh dill and an extra squeeze of lemon." },
    ],
    photos: ["https://images.unsplash.com/photo-1543339308-d78a4d4ffa48?w=800"],
    tags: ["Lunch", "Mediterranean", "Healthy", "Quick & Easy"],
    authorIndex: 2,
  },
];

async function main(): Promise<void> {
  console.log("Seeding database...");

  // Clean slate: delete existing data in correct order to respect foreign keys
  console.log("Cleaning existing data...");
  await prisma.like.deleteMany();
  await prisma.favorite.deleteMany();
  await prisma.comment.deleteMany();
  await prisma.rating.deleteMany();
  await prisma.recipe.deleteMany();
  await prisma.tag.deleteMany();
  await prisma.user.deleteMany();

  // --- Create Tags ---
  console.log("Creating tags...");
  const tagRecords: Record<string, { id: string }> = {};
  for (const name of TAG_NAMES) {
    const tag = await prisma.tag.upsert({
      where: { name },
      update: {},
      create: { name },
    });
    tagRecords[name] = tag;
  }

  // --- Create Users ---
  console.log("Creating users...");
  const userRecords: Array<{ id: string }> = [];
  for (const userData of USERS) {
    const hashedPassword = await bcryptjs.hash(userData.password, 10);
    const user = await prisma.user.create({
      data: {
        name: userData.name,
        email: userData.email,
        password: hashedPassword,
        image: userData.image,
        bio: userData.bio,
        emailVerified: true,
      },
    });
    userRecords.push(user);
    console.log(`  Created user: ${userData.name}`);
  }

  // --- Create Recipes ---
  console.log("Creating recipes...");
  const recipeRecords: Array<{ id: string }> = [];
  for (const recipeData of RECIPES) {
    const author = userRecords[recipeData.authorIndex];
    const tagConnections = recipeData.tags.map(
      (tagName) => tagRecords[tagName]
    ).filter((t): t is { id: string } => t !== undefined);

    const recipe = await prisma.recipe.create({
      data: {
        title: recipeData.title,
        slug: recipeData.slug,
        description: recipeData.description,
        prepTime: recipeData.prepTime,
        cookTime: recipeData.cookTime,
        servings: recipeData.servings,
        difficulty: recipeData.difficulty,
        ingredients: JSON.stringify(recipeData.ingredients),
        instructions: JSON.stringify(recipeData.instructions),
        photos: JSON.stringify(recipeData.photos),
        story: recipeData.story ?? null,
        faqs: recipeData.faqs ? JSON.stringify(recipeData.faqs) : null,
        importCode: nanoid(8),
        authorId: author.id,
        tags: {
          connect: tagConnections.map((t) => ({ id: t.id })),
        },
      },
    });
    recipeRecords.push(recipe);
    console.log(`  Created recipe: ${recipeData.title}`);
  }

  // --- Create Engagement Data ---
  console.log("Creating engagement data...");

  // Helper: dates spread across time for trending calculations
  const now = new Date();
  const daysAgo = (days: number): Date => {
    const date = new Date(now);
    date.setDate(date.getDate() - days);
    return date;
  };

  // 20+ Likes (spread across time, some within last 7 days for trending)
  const likeData: Array<{ userId: string; recipeId: string; createdAt: Date }> = [
    // Recent likes (last 7 days) for trending
    { userId: userRecords[1].id, recipeId: recipeRecords[0].id, createdAt: daysAgo(1) },
    { userId: userRecords[2].id, recipeId: recipeRecords[0].id, createdAt: daysAgo(2) },
    { userId: userRecords[0].id, recipeId: recipeRecords[1].id, createdAt: daysAgo(1) },
    { userId: userRecords[2].id, recipeId: recipeRecords[1].id, createdAt: daysAgo(3) },
    { userId: userRecords[0].id, recipeId: recipeRecords[2].id, createdAt: daysAgo(2) },
    { userId: userRecords[1].id, recipeId: recipeRecords[2].id, createdAt: daysAgo(4) },
    { userId: userRecords[0].id, recipeId: recipeRecords[3].id, createdAt: daysAgo(3) },
    { userId: userRecords[1].id, recipeId: recipeRecords[4].id, createdAt: daysAgo(1) },
    { userId: userRecords[2].id, recipeId: recipeRecords[5].id, createdAt: daysAgo(2) },
    { userId: userRecords[0].id, recipeId: recipeRecords[7].id, createdAt: daysAgo(5) },
    { userId: userRecords[1].id, recipeId: recipeRecords[9].id, createdAt: daysAgo(1) },
    { userId: userRecords[2].id, recipeId: recipeRecords[11].id, createdAt: daysAgo(4) },
    // Older likes (beyond 7 days)
    { userId: userRecords[2].id, recipeId: recipeRecords[3].id, createdAt: daysAgo(14) },
    { userId: userRecords[0].id, recipeId: recipeRecords[4].id, createdAt: daysAgo(20) },
    { userId: userRecords[1].id, recipeId: recipeRecords[6].id, createdAt: daysAgo(10) },
    { userId: userRecords[0].id, recipeId: recipeRecords[5].id, createdAt: daysAgo(8) },
    { userId: userRecords[2].id, recipeId: recipeRecords[8].id, createdAt: daysAgo(15) },
    { userId: userRecords[0].id, recipeId: recipeRecords[6].id, createdAt: daysAgo(12) },
    { userId: userRecords[1].id, recipeId: recipeRecords[10].id, createdAt: daysAgo(18) },
    { userId: userRecords[2].id, recipeId: recipeRecords[12].id, createdAt: daysAgo(6) },
    { userId: userRecords[0].id, recipeId: recipeRecords[10].id, createdAt: daysAgo(9) },
  ];

  for (const like of likeData) {
    await prisma.like.create({
      data: {
        userId: like.userId,
        recipeId: like.recipeId,
        createdAt: like.createdAt,
      },
    });
  }
  console.log(`  Created ${likeData.length} likes`);

  // 15+ Favorites
  const favoriteData: Array<{ userId: string; recipeId: string; createdAt: Date }> = [
    { userId: userRecords[0].id, recipeId: recipeRecords[1].id, createdAt: daysAgo(5) },
    { userId: userRecords[0].id, recipeId: recipeRecords[3].id, createdAt: daysAgo(12) },
    { userId: userRecords[0].id, recipeId: recipeRecords[7].id, createdAt: daysAgo(3) },
    { userId: userRecords[0].id, recipeId: recipeRecords[11].id, createdAt: daysAgo(8) },
    { userId: userRecords[1].id, recipeId: recipeRecords[0].id, createdAt: daysAgo(6) },
    { userId: userRecords[1].id, recipeId: recipeRecords[4].id, createdAt: daysAgo(2) },
    { userId: userRecords[1].id, recipeId: recipeRecords[9].id, createdAt: daysAgo(10) },
    { userId: userRecords[1].id, recipeId: recipeRecords[12].id, createdAt: daysAgo(1) },
    { userId: userRecords[2].id, recipeId: recipeRecords[2].id, createdAt: daysAgo(4) },
    { userId: userRecords[2].id, recipeId: recipeRecords[5].id, createdAt: daysAgo(7) },
    { userId: userRecords[2].id, recipeId: recipeRecords[6].id, createdAt: daysAgo(9) },
    { userId: userRecords[2].id, recipeId: recipeRecords[8].id, createdAt: daysAgo(15) },
    { userId: userRecords[0].id, recipeId: recipeRecords[10].id, createdAt: daysAgo(11) },
    { userId: userRecords[1].id, recipeId: recipeRecords[2].id, createdAt: daysAgo(3) },
    { userId: userRecords[2].id, recipeId: recipeRecords[1].id, createdAt: daysAgo(14) },
  ];

  for (const favorite of favoriteData) {
    await prisma.favorite.create({
      data: {
        userId: favorite.userId,
        recipeId: favorite.recipeId,
        createdAt: favorite.createdAt,
      },
    });
  }
  console.log(`  Created ${favoriteData.length} favorites`);

  // 10+ Comments
  const commentData: Array<{ userId: string; recipeId: string; content: string; createdAt: Date }> = [
    { userId: userRecords[1].id, recipeId: recipeRecords[0].id, content: "This hollandaise recipe is foolproof! I have tried so many and this is the one that finally worked for me.", createdAt: daysAgo(5) },
    { userId: userRecords[2].id, recipeId: recipeRecords[0].id, content: "Made this for Mother's Day brunch and it was a huge hit. The poaching tips are spot on.", createdAt: daysAgo(3) },
    { userId: userRecords[0].id, recipeId: recipeRecords[1].id, content: "Weeknight dinner sorted! Even my picky eater loved this one. Added a pinch of red pepper flakes.", createdAt: daysAgo(7) },
    { userId: userRecords[2].id, recipeId: recipeRecords[3].id, content: "The aroma that fills the house while this braises is incredible. Worth the 3-hour wait.", createdAt: daysAgo(10) },
    { userId: userRecords[1].id, recipeId: recipeRecords[4].id, content: "This curry has become our Friday night staple. I double the paste for extra kick.", createdAt: daysAgo(4) },
    { userId: userRecords[0].id, recipeId: recipeRecords[5].id, content: "Took me a few tries to get the flip right but when you do, it is magical. So fluffy!", createdAt: daysAgo(8) },
    { userId: userRecords[2].id, recipeId: recipeRecords[6].id, content: "The dried apricots make this tagine. Such a beautiful sweet-and-savoury contrast.", createdAt: daysAgo(6) },
    { userId: userRecords[1].id, recipeId: recipeRecords[7].id, content: "Crispy salmon skin is elite. The miso dressing is addictive, I have started putting it on everything.", createdAt: daysAgo(2) },
    { userId: userRecords[0].id, recipeId: recipeRecords[9].id, content: "This pizza dough is the real deal. I let it cold-ferment for 48 hours and it was even better.", createdAt: daysAgo(12) },
    { userId: userRecords[2].id, recipeId: recipeRecords[11].id, content: "The overnight oats taste like a tropical holiday. I add a tablespoon of protein powder for extra fuel.", createdAt: daysAgo(1) },
    { userId: userRecords[0].id, recipeId: recipeRecords[12].id, content: "The lemon-egg finish is so creamy and comforting. Perfect winter soup.", createdAt: daysAgo(9) },
  ];

  for (const comment of commentData) {
    await prisma.comment.create({
      data: {
        content: comment.content,
        authorId: comment.userId,
        recipeId: comment.recipeId,
        createdAt: comment.createdAt,
      },
    });
  }
  console.log(`  Created ${commentData.length} comments`);

  // 8+ Ratings
  const ratingData: Array<{ userId: string; recipeId: string; value: number; createdAt: Date }> = [
    { userId: userRecords[0].id, recipeId: recipeRecords[1].id, value: 5, createdAt: daysAgo(5) },
    { userId: userRecords[0].id, recipeId: recipeRecords[7].id, value: 5, createdAt: daysAgo(3) },
    { userId: userRecords[1].id, recipeId: recipeRecords[0].id, value: 4, createdAt: daysAgo(4) },
    { userId: userRecords[1].id, recipeId: recipeRecords[4].id, value: 5, createdAt: daysAgo(2) },
    { userId: userRecords[1].id, recipeId: recipeRecords[12].id, value: 4, createdAt: daysAgo(6) },
    { userId: userRecords[2].id, recipeId: recipeRecords[2].id, value: 5, createdAt: daysAgo(7) },
    { userId: userRecords[2].id, recipeId: recipeRecords[8].id, value: 5, createdAt: daysAgo(1) },
    { userId: userRecords[2].id, recipeId: recipeRecords[5].id, value: 4, createdAt: daysAgo(10) },
    { userId: userRecords[0].id, recipeId: recipeRecords[3].id, value: 5, createdAt: daysAgo(14) },
    { userId: userRecords[1].id, recipeId: recipeRecords[9].id, value: 5, createdAt: daysAgo(8) },
  ];

  for (const rating of ratingData) {
    await prisma.rating.create({
      data: {
        value: rating.value,
        userId: rating.userId,
        recipeId: rating.recipeId,
        createdAt: rating.createdAt,
      },
    });
  }
  console.log(`  Created ${ratingData.length} ratings`);

  // --- Update User XP ---
  console.log("Updating user XP...");
  const userXpUpdates: Record<number, number> = {
    0: 150, // Emma
    1: 120, // Marcus
    2: 135, // Sofia
  };
  for (const [index, xp] of Object.entries(userXpUpdates)) {
    await prisma.user.update({
      where: { id: userRecords[Number(index)].id },
      data: { xp },
    });
  }

  console.log("Seeding complete!");
  console.log(`  - ${TAG_NAMES.length} tags`);
  console.log(`  - ${USERS.length} users`);
  console.log(`  - ${RECIPES.length} recipes`);
  console.log(`  - ${likeData.length} likes`);
  console.log(`  - ${favoriteData.length} favorites`);
  console.log(`  - ${commentData.length} comments`);
  console.log(`  - ${ratingData.length} ratings`);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e: unknown) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });