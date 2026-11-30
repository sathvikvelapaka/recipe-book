import express from "express";
import pool from "../db.js";
import { requireAuth } from "../middleware/requireAuth.js";

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const { category } = req.query;

    const allowedCategories = ["breakfast", "dinner", "dessert"];

    if (
      category !== undefined &&
      (typeof category !== "string" ||
        !allowedCategories.includes(category.toLowerCase()))
    ) {
      return res.status(400).json({
        message: "Invalid category",
      });
    }

    let result;

    if (category) {
      result = await pool.query(
        `SELECT * FROM recipes
         WHERE LOWER(category) = $1
         ORDER BY id DESC`,
        [category.toLowerCase()],
      );
    } else {
      result = await pool.query("SELECT * FROM recipes ORDER BY id DESC");
    }

    res.status(200).json(result.rows);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Failed to fetch recipes",
    });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);

    // Kontrollera receptets ID
    if (!Number.isSafeInteger(id) || id < 1) {
      return res.status(400).json({
        message: "Invalid recipe ID",
      });
    }

    // Hämta recept med angivet ID
    const result = await pool.query("SELECT * FROM recipes WHERE id = $1", [
      id,
    ]);

    // Kontrollera om receptet finns
    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Recipe not found",
      });
    }

    res.status(200).json(result.rows[0]);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Failed to fetch recipe",
    });
  }
});

router.post("/", requireAuth, async (req, res) => {
  try {
    const {
      title,
      description,
      ingredients,
      instructions,
      cooking_time,
      category,
    } = req.body ?? {};

    // Kontrollera textfälten
    const textFields = [title, description, ingredients, instructions];

    if (
      textFields.some(
        (value) => typeof value !== "string" || value.trim() === "",
      )
    ) {
      return res.status(400).json({
        message: "All text fields are required",
      });
    }

    // Kontrollera tillagningstid
    if (!Number.isInteger(cooking_time) || cooking_time <= 0) {
      return res.status(400).json({
        message: "Invalid cooking time",
      });
    }

    // Kontrollera kategori
    const allowedCategories = ["Breakfast", "Dinner", "Dessert"];

    if (!allowedCategories.includes(category)) {
      return res.status(400).json({
        message: "Invalid category",
      });
    }

    // Hämta användarens ID från Firebase
    const owner_uid = req.user.uid;

    // Spara receptet i PostgreSQL
    const result = await pool.query(
      `INSERT INTO recipes
       (title, description, ingredients,
        instructions, cooking_time,
        category, owner_uid)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        title.trim(),
        description.trim(),
        ingredients.trim(),
        instructions.trim(),
        cooking_time,
        category,
        owner_uid,
      ],
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error("Error creating recipe:", error);

    res.status(500).json({
      message: "Failed to create recipe",
    });
  }
});

router.put("/:id", requireAuth, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const owner_uid = req.user.uid;

    // Kontrollera receptets ID
    if (!Number.isSafeInteger(id) || id < 1) {
      return res.status(400).json({
        message: "Invalid recipe ID",
      });
    }

    const {
      title,
      description,
      ingredients,
      instructions,
      cooking_time,
      category,
    } = req.body ?? {};

    // Validera textfälten
    const textFields = [title, description, ingredients, instructions];

    if (
      textFields.some(
        (value) => typeof value !== "string" || value.trim() === "",
      ) ||
      title.length > 150
    ) {
      return res.status(400).json({
        message: "Invalid recipe information",
      });
    }

    // Kontrollera tillagningstid
    if (!Number.isInteger(cooking_time) || cooking_time <= 0) {
      return res.status(400).json({
        message: "Invalid cooking time",
      });
    }

    // Kontrollera kategori
    const allowedCategories = ["Breakfast", "Dinner", "Dessert"];

    if (!allowedCategories.includes(category)) {
      return res.status(400).json({
        message: "Invalid category",
      });
    }

    // Uppdatera endast användarens eget recept
    const result = await pool.query(
      `UPDATE recipes
       SET title = $1,
           description = $2,
           ingredients = $3,
           instructions = $4,
           cooking_time = $5,
           category = $6
       WHERE id = $7 AND owner_uid = $8
       RETURNING *`,
      [
        title.trim(),
        description.trim(),
        ingredients.trim(),
        instructions.trim(),
        cooking_time,
        category,
        id,
        owner_uid,
      ],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Recipe not found or not owned by user",
      });
    }

    res.status(200).json(result.rows[0]);
  } catch (error) {
    console.error("Error updating recipe:", error);

    res.status(500).json({
      message: "Failed to update recipe",
    });
  }
});

router.delete("/:id", requireAuth, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const owner_uid = req.user.uid;

    // Kontrollera receptets ID
    if (!Number.isSafeInteger(id) || id < 1) {
      return res.status(400).json({
        message: "Invalid recipe ID",
      });
    }

    // Radera endast användarens eget recept
    const result = await pool.query(
      `DELETE FROM recipes
       WHERE id = $1 AND owner_uid = $2
       RETURNING id`,
      [id, owner_uid],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Recipe not found or not owned by user",
      });
    }

    res.status(200).json({
      message: "Recipe deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting recipe:", error);

    res.status(500).json({
      message: "Failed to delete recipe",
    });
  }
});

export default router;
