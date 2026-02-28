# RecipeBrowser 🥘

A modern, "organic" social recipe sharing platform built with the latest web technologies. Browse, share, and cook with a community of food lovers.

![RecipeBrowser Hero](https://images.unsplash.com/photo-1495521821757-a1efb6729352?q=80&w=2626&auto=format&fit=crop&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D)
_(Placeholder image - Replace with actual screenshot)_

## 🌟 Features

- **Organic UI:** A visually soothing interface with soft colors (Emerald/Stone), fluid typography, and responsive grid layouts.
- **Rich Recipe Creation:**
  - **WYSIWYG Editor:** Craft beautiful stories behind your dishes with bold, italics, headers, and images.
  - **Ingredient & Instruction Lists:** easy-to-use dynamic list builders.
  - **Tagging:** Smart tag autocomplete.
  - **FAQs:** Add curated Q&A for your recipes.
- **Social Interactions:**
  - **Like & Favorite:** Save recipes to your personal cookbook.
  - **Comments & Ratings:** Discuss recipes and leave 1-10 star ratings.
- **Smart Sharing:**
  - **QR Codes:** Instantly generate a QR code for your recipe to share in the real world.
  - **Import Codes:** Share a short 8-character code for friends to import directly.
- **Discovery:**
  - **Trending Algorithm:** See what's hot based on recent likes.
  - **Search:** Powerful global search by title, description, or tag.

## 🛠️ Tech Stack (The "Gemini Protocol")

This project adheres to a strict "Bleeding Edge" architectural protocol:

- **Framework:** [Next.js 15](https://nextjs.org/) (App Router)
- **Language:** TypeScript (Strict Mode)
- **Styling:** [Tailwind CSS v4](https://tailwindcss.com/)
- **Database:** SQLite (via [Prisma ORM](https://www.prisma.io/) v6)
- **Authentication:** [Better Auth](https://better-auth.com/)
- **State Management:** Nuqs (URL state) & React Query

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- npm

### Installation

1.  **Clone the repository:**

    ```bash
    git clone https://github.com/FishyDanny/Recipe-browser.git
    cd Recipe-browser
    ```

2.  **Install dependencies:**

    ```bash
    npm install
    ```

3.  **Setup Environment Variables:**
    Copy the example environment file:

    ```bash
    cp .env.example .env
    ```

    Then open `.env` and fill in your secrets:
    - `DATABASE_URL`: Connection string for SQLite (default is `file:./prisma/dev.db`).
    - `BETTER_AUTH_SECRET`: Random string for auth encryption (generate with `openssl rand -hex 32`).
    - `BETTER_AUTH_URL`: The full URL of your app (e.g., `http://localhost:3000`).

4.  **Initialize Database:**

    ```bash
    npx prisma migrate dev --name init
    ```

5.  **Run the Development Server:**

    ```bash
    npm run dev
    ```

    Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Docker

Run the app in Docker using the production build:

```bash
docker compose up --build
```

The SQLite database is stored in a named volume (`prisma-data`) at `/app/prisma`.
Automated backups are created every 6 hours by the `sqlite-backup` service and
stored in `prisma-backups` as timestamped `.bak` files.

## Docs

Reference docs live in `docs/`:

- `docs/production.md`
- `docs/proposal.md`
- `docs/TASKS.md`
- `docs/unchecked-user-stories-implementation.md`

## 📂 Project Structure

```
src/
├── app/                # Next.js App Router pages and API routes
│   ├── api/            # Backend API endpoints (recipes, auth, etc.)
│   ├── recipes/        # Recipe listing, creation, and detail pages
│   └── ...
├── components/         # Reusable React components
│   ├── RecipeCard.tsx  # The main UI card component
│   ├── RichTextEditor.tsx # Tiptap editor wrapper
│   └── ...
├── lib/                # Utilities and configurations
│   ├── auth.ts         # Better Auth server config
│   ├── auth-client.ts  # Better Auth client config
│   └── prisma.ts       # Database client singleton
└── ...
```

## 🤝 Contributing

Contributions are welcome! Please follow the "Gemini Protocol" guidelines:

1.  **Plan First:** Update `GEMINI_PROTOCOL.md` if changing architecture.
2.  **Strict Types:** No `any` types allowed.
3.  **Server Actions:** Prefer Server Actions over API routes for mutations.

## 📄 License

This project is licensed under the MIT License.
