import { useEffect, useState } from "react";
import axios from "axios";

// Anslutning till vår Express-backend
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5001",
});

// Tomt formulär för ett nytt recept
const emptyForm = {
  title: "",
  description: "",
  ingredients: "",
  instructions: "",
  cooking_time: "",
  category: "Breakfast",
};

const categories = ["Breakfast", "Dinner", "Dessert"];

function RecipeBook({ user }) {
  const [recipes, setRecipes] = useState([]);
  const [category, setCategory] = useState("All");
  const [selectedRecipe, setSelectedRecipe] = useState(null);

  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ ...emptyForm });

  const [refresh, setRefresh] = useState(0);

  // 1. Hämta recept när sidan eller filtret ändras
  useEffect(() => {
    let cancelled = false;

    const fetchRecipes = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await api.get("/api/recipes", {
          params: category === "All" ? {} : { category },
        });

        if (!cancelled) {
          setRecipes(response.data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.message || "Could not load recipes");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchRecipes();

    return () => {
      cancelled = true;
    };
  }, [category, refresh]);

  // Stäng formuläret när användaren byts eller loggar ut
  useEffect(() => {
    setShowForm(false);
    setEditingId(null);
    setForm({ ...emptyForm });
  }, [user?.uid]);

  // 2. Visa detaljer för ett recept
  const viewRecipe = async (id) => {
    setDetailLoading(true);
    setError("");

    try {
      const response = await api.get(`/api/recipes/${id}`);

      setSelectedRecipe(response.data);
      setShowForm(false);
      setEditingId(null);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load recipe");
    } finally {
      setDetailLoading(false);
    }
  };

  // 3. Öppna formulär för nytt recept
  const startCreate = () => {
    setEditingId(null);
    setForm({ ...emptyForm });
    setShowForm(true);
    setError("");
    setMessage("");
  };

  // 4. Öppna formulär för redigering
  const startEdit = (recipe) => {
    if (!user || recipe.owner_uid !== user.uid) {
      return;
    }

    setEditingId(recipe.id);

    setForm({
      title: recipe.title,
      description: recipe.description,
      ingredients: recipe.ingredients,
      instructions: recipe.instructions,
      cooking_time: String(recipe.cooking_time),
      category: recipe.category,
    });

    setShowForm(true);
    setError("");
    setMessage("");
  };

  // Uppdatera formuläret när vi skriver
  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // 5. Skapa eller uppdatera recept
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!user) {
      setError("You must be logged in");
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    const recipeData = {
      title: form.title.trim(),
      description: form.description.trim(),
      ingredients: form.ingredients.trim(),
      instructions: form.instructions.trim(),
      cooking_time: Number(form.cooking_time),
      category: form.category,
    };

    try {
      // Hämta Firebase ID-token
      const token = await user.getIdToken();

      const config = {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      };

      let response;

      if (editingId !== null) {
        // PUT - uppdatera recept
        response = await api.put(
          `/api/recipes/${editingId}`,
          recipeData,
          config,
        );

        setMessage("Recipe updated successfully!");
      } else {
        // POST - skapa recept
        response = await api.post("/api/recipes", recipeData, config);

        setMessage("Recipe created successfully!");
      }

      setSelectedRecipe(response.data);
      setShowForm(false);
      setEditingId(null);
      setForm({ ...emptyForm });

      // Visa alla recept och ladda om listan
      setCategory("All");
      setRefresh((previous) => previous + 1);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save recipe");
    } finally {
      setSaving(false);
    }
  };

  // 6. Radera recept
  const handleDelete = async (recipe) => {
    if (!user || recipe.owner_uid !== user.uid) {
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to delete "${recipe.title}"?`,
    );

    if (!confirmed) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const token = await user.getIdToken();

      await api.delete(`/api/recipes/${recipe.id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setSelectedRecipe(null);
      setShowForm(false);
      setEditingId(null);

      setMessage("Recipe deleted successfully!");

      // Uppdatera listan
      setRefresh((previous) => previous + 1);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete recipe");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="recipes-section">
      <h2>All Recipes</h2>

      <p>Discover delicious recipes!</p>

      {/* Kategorifilter */}
      <div className="filter-section">
        <label htmlFor="categoryFilter">Filter by category:</label>

        <select
          id="categoryFilter"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="All">All</option>

          {categories.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </div>

      {/* Skapa-knappen visas bara för inloggade */}
      {user && (
        <button type="button" onClick={startCreate}>
          + Add New Recipe
        </button>
      )}

      {message && <p className="success">{message}</p>}

      {error && <p className="error">{error}</p>}

      {/* Receptlista */}
      {loading ? (
        <p>Loading recipes...</p>
      ) : recipes.length === 0 ? (
        <p>No recipes found.</p>
      ) : (
        <div className="recipe-grid">
          {recipes.map((recipe) => (
            <article className="recipe-card" key={recipe.id}>
              <h3>{recipe.title}</h3>

              <p>{recipe.description}</p>

              <p>
                <strong>Category:</strong> {recipe.category}
              </p>

              <p>
                <strong>Cooking time:</strong> {recipe.cooking_time} minutes
              </p>

              <button type="button" onClick={() => viewRecipe(recipe.id)}>
                View Details
              </button>
            </article>
          ))}
        </div>
      )}

      {/* Receptdetaljer */}
      {detailLoading && <p>Loading details...</p>}

      {selectedRecipe && (
        <section className="recipe-details">
          <h2>{selectedRecipe.title}</h2>

          <p>{selectedRecipe.description}</p>

          <h3>Ingredients</h3>
          <p className="recipe-text">{selectedRecipe.ingredients}</p>

          <h3>Cooking Instructions</h3>
          <p className="recipe-text">{selectedRecipe.instructions}</p>

          <p>
            <strong>Cooking time:</strong> {selectedRecipe.cooking_time} minutes
          </p>

          <p>
            <strong>Category:</strong> {selectedRecipe.category}
          </p>

          {/* Bara ägaren får ändra eller radera */}
          {user && selectedRecipe.owner_uid === user.uid && (
            <div className="recipe-actions">
              <button type="button" onClick={() => startEdit(selectedRecipe)}>
                Edit Recipe
              </button>

              <button
                type="button"
                className="delete-button"
                onClick={() => handleDelete(selectedRecipe)}
                disabled={saving}
              >
                Delete Recipe
              </button>
            </div>
          )}

          <button
            type="button"
            className="secondary"
            onClick={() => {
              setSelectedRecipe(null);
              setShowForm(false);
            }}
          >
            Close Details
          </button>
        </section>
      )}

      {/* Formulär för att skapa och redigera */}
      {user && showForm && (
        <section className="recipe-form-section">
          <h2>{editingId !== null ? "Edit Recipe" : "Create New Recipe"}</h2>

          <form className="recipe-form" onSubmit={handleSubmit}>
            <label htmlFor="recipe-title">Title</label>
            <input
              id="recipe-title"
              name="title"
              value={form.title}
              onChange={handleChange}
              maxLength={150}
              required
            />

            <label htmlFor="recipe-description">Description</label>
            <textarea
              id="recipe-description"
              name="description"
              value={form.description}
              onChange={handleChange}
              required
            />

            <label htmlFor="recipe-ingredients">Ingredients</label>
            <textarea
              id="recipe-ingredients"
              name="ingredients"
              value={form.ingredients}
              onChange={handleChange}
              required
            />

            <label htmlFor="recipe-instructions">Cooking Instructions</label>
            <textarea
              id="recipe-instructions"
              name="instructions"
              value={form.instructions}
              onChange={handleChange}
              required
            />

            <label htmlFor="recipe-time">Cooking Time (minutes)</label>
            <input
              id="recipe-time"
              type="number"
              name="cooking_time"
              min="1"
              step="1"
              value={form.cooking_time}
              onChange={handleChange}
              required
            />

            <label htmlFor="recipe-category">Category</label>
            <select
              id="recipe-category"
              name="category"
              value={form.category}
              onChange={handleChange}
            >
              {categories.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>

            <button type="submit" disabled={saving}>
              {saving
                ? "Saving..."
                : editingId !== null
                  ? "Update Recipe"
                  : "Create Recipe"}
            </button>

            <button
              type="button"
              className="secondary"
              onClick={() => setShowForm(false)}
            >
              Cancel
            </button>
          </form>
        </section>
      )}
    </section>
  );
}

export default RecipeBook;
