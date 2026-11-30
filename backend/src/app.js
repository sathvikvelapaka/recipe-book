// import express from "express";
// import cors from "cors";

// const app = express();

// app.use(
//   cors({
//     origin: process.env.CLIENT_URL || "http://localhost:5173",
//   }),
// );

// app.use(express.json());

// app.get("/api/health", (req, res) => {
//   res.status(200).json({
//     message: "Recipe Book API is running!",
//   });
// });

// export default app;

import express from "express";
import cors from "cors";
import pool from "./db.js";
import recipeRoutes from "./routes/recipes.js";

const app = express();

// Tillåt anrop från frontend
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
  }),
);

// Gör det möjligt att ta emot JSON
app.use(express.json());

// Testa att Express fungerar
app.get("/api/health", (req, res) => {
  res.status(200).json({
    message: "Recipe Book API is running!",
  });
});

// Testa anslutningen till PostgreSQL
app.get("/api/db-test", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW() AS current_time");

    res.status(200).json({
      message: "Database connected successfully!",
      databaseTime: result.rows[0].current_time,
    });
  } catch (error) {
    console.error("Database error:", error);

    res.status(500).json({
      message: "Database connection failed",
    });
  }
});

app.use("/api/recipes", recipeRoutes);
export default app;
