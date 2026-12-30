import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { API_SERVER_URL } from "./api.js";

// רשימת המתכונים נשמרת בזיכרון ובדפדפן: מציגים מיד את מה ששמור,
// ובמקביל מביאים מהשרת רשימה מעודכנת.
const STORAGE_KEY = "recipes-cache-v1";
const FRESH_MS = 60 * 1000;

let cached = null; // { at, recipes }
let inFlight = null;
let generation = 0;

// שומרים רק את השדות שהרשימות מציגות
const toListItem = ({ _id, title, description, imageUrl, categories, favorites, preparationTime, cookingTime, difficulty }) => ({
  _id,
  title,
  description,
  imageUrl,
  categories,
  favorites,
  preparationTime,
  cookingTime,
  difficulty,
});

const readCache = () => {
  if (cached) return cached;
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (Array.isArray(stored?.recipes)) cached = stored;
  } catch {
    // אין שמירה תקינה, נביא מהשרת
  }
  return cached;
};

const writeCache = (entry) => {
  cached = entry;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entry));
  } catch {
    // האחסון מלא או חסום, הזיכרון מספיק
  }
};

export const fetchRecipes = () => {
  if (inFlight) return inFlight;
  const startedAt = generation;
  const request = axios
    .get(`${API_SERVER_URL}/recipe`)
    .then(({ data }) => {
      const recipes = data.map(toListItem);
      // אם מתכון השתנה בזמן הבקשה, לא שומרים תשובה ישנה
      if (startedAt === generation) writeCache({ at: Date.now(), recipes });
      return recipes;
    })
    .finally(() => {
      if (inFlight === request) inFlight = null;
    });
  inFlight = request;
  return request;
};

// לקרוא אחרי יצירה או עריכה של מתכון
export const invalidateRecipes = () => {
  generation += 1;
  inFlight = null;
  if (readCache()) writeCache({ ...cached, at: 0 });
};

// לקרוא אחרי מחיקה
export const removeCachedRecipe = (recipeId) => {
  invalidateRecipes();
  if (cached) {
    writeCache({
      ...cached,
      recipes: cached.recipes.filter((recipe) => recipe._id !== recipeId),
    });
  }
};

export const useRecipes = ({ enabled = true } = {}) => {
  const [recipes, setRecipes] = useState(() => readCache()?.recipes ?? null);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    const entry = readCache();
    if (attempt === 0 && entry && Date.now() - entry.at < FRESH_MS) return;

    let active = true;
    fetchRecipes()
      .then((fresh) => active && setRecipes(fresh))
      .catch((err) => active && setError(err));
    return () => {
      active = false;
    };
  }, [enabled, attempt]);

  const retry = useCallback(() => {
    setError(null);
    setAttempt((n) => n + 1);
  }, []);

  return {
    recipes: recipes ?? [],
    loading: enabled && !recipes && !error,
    // שגיאה חשובה למסך רק כשאין שום דבר להציג
    error: recipes ? null : error,
    retry,
  };
};
