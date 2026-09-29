-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('user', 'admin');

-- CreateEnum
CREATE TYPE "MeasureSystem" AS ENUM ('metric', 'us');

-- AlterTable
ALTER TABLE "Recipe" ADD COLUMN     "measureSystem" "MeasureSystem" NOT NULL DEFAULT 'metric',
ADD COLUMN     "remixNote" TEXT;

-- AlterTable
ALTER TABLE "user" ADD COLUMN     "role" "UserRole" NOT NULL DEFAULT 'user';


-- Ratings are on a 1 to 5 scale. The API validates this too; the constraint
-- stops any other path from storing an out-of-range value.
UPDATE "Rating" SET "value" = LEAST(GREATEST("value", 1), 5) WHERE "value" < 1 OR "value" > 5;
ALTER TABLE "Rating" ADD CONSTRAINT "Rating_value_range" CHECK ("value" BETWEEN 1 AND 5);
