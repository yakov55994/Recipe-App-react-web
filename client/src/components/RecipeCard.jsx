import { useCallback, useEffect, useMemo, useState } from "react";
import { API_SERVER_URL } from "../api/api.js";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { Heart, Pencil, Trash2 } from "lucide-react";
import Loader from "./Loader.jsx";
import EmptyState from "./EmptyState.jsx";
import ConfirmDialog from "./ConfirmDialog.jsx";
import RecipeTile, { RecipeGrid } from "./recipe/RecipeTile.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { SUB_CATEGORIES } from "../lib/recipeLabels.js";
import { cn } from "../lib/utils.js";
import { toast } from "sonner";

const authHeaders = () => ({
  Authorization: `Bearer ${localStorage.getItem("token")}`,
});

const RecipeCard = ({ mainCategory, subCategory = "", initialRecipes }) => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [recipes, setRecipes] = useState(initialRecipes || []);
  const [loading, setLoading] = useState(!initialRecipes);
  const [failed, setFailed] = useState(false);
  const [activeSub, setActiveSub] = useState(subCategory);
  const [likedIds, setLikedIds] = useState([]);
  const [itemToDelete, setItemToDelete] = useState(null);

  const fetchRecipes = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const response = await axios.get(`${API_SERVER_URL}/recipe/`, {
        headers: authHeaders(),
      });
      setRecipes(response.data);
    } catch (error) {
      console.error("Error fetching recipes:", error.message);
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialRecipes) {
      setRecipes(initialRecipes);
    } else {
      fetchRecipes();
    }
  }, [fetchRecipes, initialRecipes]);

  const inCategory = useMemo(
    () =>
      mainCategory
        ? recipes.filter((r) => r.categories?.mainCategory === mainCategory)
        : recipes,
    [recipes, mainCategory]
  );

  const visible = activeSub
    ? inCategory.filter((r) => r.categories?.subCategory === activeSub)
    : inCategory;

  const handleRecipeLike = async (recipe) => {
    if (!user?._id) {
      toast.info("צריך להתחבר כדי להוסיף לרשימה");
      return;
    }

    try {
      await axios.post(
        `${API_SERVER_URL}/user/likeRecipe`,
        { userId: user._id, recipeId: recipe._id },
        { headers: authHeaders() }
      );
      setLikedIds((prev) => [...prev, recipe._id]);
      toast.success("המתכון הוסף למועדפים בהצלחה!");
    } catch (err) {
      toast.error(err.response?.data?.message || "לא הצלחנו להוסיף למועדפים. נסו שוב.");
      console.error(err);
    }
  };

  const deleteRecipe = async () => {
    const recipeId = itemToDelete._id;
    setItemToDelete(null);
    try {
      await axios.delete(`${API_SERVER_URL}/recipe/${recipeId}`);
      toast.success("המתכון נמחק בהצלחה!");
      setRecipes((prev) => prev.filter((recipe) => recipe._id !== recipeId));
    } catch (error) {
      console.error("שגיאה במחיקת המתכון:", error.response?.data || error.message);
      toast.error(`שגיאה: ${error.response?.data?.message || error.message}`);
    }
  };

  if (loading) return <Loader />;

  if (failed) {
    return (
      <div className="shell pb-20">
        <EmptyState title="לא הצלחנו לטעון את המתכונים">
          <button type="button" onClick={fetchRecipes} className="btn btn-primary">
            לנסות שוב
          </button>
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="shell pb-20">
      <div className="mb-8 flex flex-wrap gap-2" role="group" aria-label="סינון לפי סוג מנה">
        {[["", "הכול"], ...Object.entries(SUB_CATEGORIES)].map(([key, label]) => (
          <button
            key={key}
            type="button"
            aria-pressed={activeSub === key}
            onClick={() => setActiveSub(key)}
            className={cn(
              "btn px-4",
              activeSub === key ? "btn-yolk border border-yolk" : "btn-plain"
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <EmptyState title="עדיין אין כאן מתכונים" />
      ) : (
        <RecipeGrid>
          {visible.map((recipe) => {
            const isLiked = likedIds.includes(recipe._id);
            return (
              <RecipeTile
                key={recipe._id}
                recipe={recipe}
                action={
                  <button
                    type="button"
                    onClick={() => handleRecipeLike(recipe)}
                    aria-label={`הוספת ${recipe.title} למועדפים`}
                    className="flex size-11 items-center justify-center rounded-full bg-white shadow-md transition-colors hover:text-meat"
                  >
                    <Heart size={22} className={cn(isLiked && "fill-meat text-meat")} />
                  </button>
                }
                footer={
                  user?.role === "admin" && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => navigate(`/editRecipe/${recipe._id}`)}
                        className="btn btn-plain flex-1"
                      >
                        <Pencil size={18} aria-hidden="true" /> עריכה
                      </button>
                      <button
                        type="button"
                        onClick={() => setItemToDelete(recipe)}
                        className="btn btn-plain flex-1 text-meat"
                      >
                        <Trash2 size={18} aria-hidden="true" /> מחיקה
                      </button>
                    </div>
                  )
                }
              />
            );
          })}
        </RecipeGrid>
      )}

      {itemToDelete && (
        <ConfirmDialog
          title={`למחוק את המתכון "${itemToDelete.title}"?`}
          confirmLabel="מחיקה"
          onConfirm={deleteRecipe}
          onCancel={() => setItemToDelete(null)}
        />
      )}
    </div>
  );
};

export default RecipeCard;
