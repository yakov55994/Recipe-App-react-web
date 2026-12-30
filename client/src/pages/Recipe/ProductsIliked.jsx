import { useEffect, useState } from "react";
import { API_SERVER_URL } from "../../api/api.js";
import axios from "axios";
import { useAuth } from "../../context/AuthContext.jsx";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { HeartOff } from "lucide-react";
import Loader from "../../components/Loader.jsx";
import EmptyState from "../../components/EmptyState.jsx";
import ConfirmDialog from "../../components/ConfirmDialog.jsx";
import PageTitle from "../../components/layout/PageTitle.jsx";
import RecipeTile, { RecipeGrid } from "../../components/recipe/RecipeTile.jsx";

const ProductsIliked = () => {
  const [favorites, setFavorites] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [itemToDelete, setItemToDelete] = useState(null);

  const { user } = useAuth();

  useEffect(() => {
    if (!user?._id) {
      setLoading(false);
      return;
    }

    const fetchFavorites = async () => {
      try {
        setLoading(true);
        const response = await axios.get(
          `${API_SERVER_URL}/user/${user._id}/favorites`,
          {
            headers: {
              Authorization: `Bearer ${localStorage.getItem("token")}`,
            },
          }
        );
        setFavorites(response.data);
      } catch (err) {
        setError(err.response?.data?.message || "שגיאה בטעינת המועדפים");
      } finally {
        setLoading(false);
      }
    };

    fetchFavorites();
  }, [user]);

  const handleDeleteFavorite = async () => {
    if (!itemToDelete) return;
    
    try {
      await axios.delete(
        `${API_SERVER_URL}/user/${user._id}/favorites/${itemToDelete._id}`,
        {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        }
      );

      setFavorites(favorites.filter((fav) => fav._id !== itemToDelete._id));
      toast.success("המתכון הוסר מהמועדפים בהצלחה!");
      setItemToDelete(null);
    } catch (error) {
      console.error(
        "❌ שגיאה במחיקת המתכון:",
        error.response?.data || error.message
      );
      toast.error(
        `❌ שגיאה: ${error.response?.data?.message || error.message}`
      );
    }
  };

  if (loading) return <Loader />;

  return (
    <>
      <PageTitle>המתכונים שאהבתי</PageTitle>
      <div className="shell pb-20">
        {error ? (
          <EmptyState title={error} />
        ) : favorites.length === 0 ? (
          <EmptyState title="עדיין לא הוספתם מתכונים למועדפים">
            <Link to={user ? "/AllRecipes" : "/login"} className="btn btn-primary">
              {user ? "לכל המתכונים" : "התחברות"}
            </Link>
          </EmptyState>
        ) : (
          <RecipeGrid>
            {favorites.map((favorite) => (
              <RecipeTile
                key={favorite._id}
                recipe={favorite}
                footer={
                  <button
                    type="button"
                    onClick={() => setItemToDelete(favorite)}
                    className="btn btn-plain text-meat"
                  >
                    <HeartOff size={18} aria-hidden="true" /> הסרה מהרשימה
                  </button>
                }
              />
            ))}
          </RecipeGrid>
        )}
      </div>

      {itemToDelete && (
        <ConfirmDialog
          title={`להסיר את "${itemToDelete.title}" מהמועדפים?`}
          confirmLabel="הסרה"
          onConfirm={handleDeleteFavorite}
          onCancel={() => setItemToDelete(null)}
        />
      )}
    </>
  );
};

export default ProductsIliked;
