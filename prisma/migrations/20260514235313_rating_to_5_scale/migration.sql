-- Convert rating values from 1-10 scale to 1-5 scale
-- 1→1, 2→1, 3→2, 4→2, 5→3, 6→3, 7→4, 8→4, 9→5, 10→5
UPDATE "Rating" SET value = CEIL(value / 2.0);
