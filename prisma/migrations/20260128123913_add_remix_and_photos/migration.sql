-- AlterTable
ALTER TABLE "Comment" ADD COLUMN "photos" TEXT;

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Recipe" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "prepTime" INTEGER,
    "cookTime" INTEGER,
    "servings" INTEGER NOT NULL DEFAULT 4,
    "ingredients" TEXT NOT NULL,
    "instructions" TEXT NOT NULL,
    "photos" TEXT,
    "story" TEXT,
    "faqs" TEXT,
    "importCode" TEXT NOT NULL,
    "parentRecipeId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "authorId" TEXT NOT NULL,
    CONSTRAINT "Recipe_parentRecipeId_fkey" FOREIGN KEY ("parentRecipeId") REFERENCES "Recipe" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Recipe_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "user" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Recipe" ("authorId", "cookTime", "createdAt", "description", "faqs", "id", "importCode", "ingredients", "instructions", "photos", "prepTime", "servings", "story", "title", "updatedAt") SELECT "authorId", "cookTime", "createdAt", "description", "faqs", "id", "importCode", "ingredients", "instructions", "photos", "prepTime", "servings", "story", "title", "updatedAt" FROM "Recipe";
DROP TABLE "Recipe";
ALTER TABLE "new_Recipe" RENAME TO "Recipe";
CREATE UNIQUE INDEX "Recipe_importCode_key" ON "Recipe"("importCode");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
