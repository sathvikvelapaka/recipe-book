-- Create the single table required for Recipe Book.
-- Safe to re-run if this table already exists.
CREATE TABLE IF NOT EXISTS recipes (
    id SERIAL PRIMARY KEY,
    title VARCHAR(150) NOT NULL,
    description TEXT NOT NULL,
    ingredients TEXT NOT NULL,
    instructions TEXT NOT NULL,
    cooking_time INTEGER NOT NULL CHECK (cooking_time > 0),
    category VARCHAR(20) NOT NULL CHECK (category IN ('Breakfast', 'Dinner', 'Dessert')),
    owner_uid TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
