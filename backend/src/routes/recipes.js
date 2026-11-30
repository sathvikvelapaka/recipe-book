import express from "express";
import pool from "../db.js";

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

export default router;
