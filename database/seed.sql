-- Optional public demonstration recipe. Not owned by a real Firebase user.
-- Re-running will not insert a duplicate demo seed record.
INSERT INTO recipes (title, description, ingredients, instructions, cooking_time, category, owner_uid)
SELECT 'Pannkakor',
       'Klassiska svenska pannkakor',
       '2 ägg, 3 dl mjölk, 2 dl mjöl, salt',
       'Blanda ingredienserna och stek i en panna.',
       20, 'Breakfast', 'demo-seed'
WHERE NOT EXISTS (
    SELECT 1 FROM recipes WHERE title = 'Pannkakor' AND owner_uid = 'demo-seed'
);
