import { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import { useNavigate, useParams } from "react-router-dom";
import { API_SERVER_URL } from "../../api/api";
import { invalidateRecipes } from "../../api/recipes.js";
import Loader from "../../components/Loader.jsx";
import EmptyState from "../../components/EmptyState.jsx";
import PageTitle from "../../components/layout/PageTitle.jsx";
import RecipeForm from "../../components/recipe/RecipeForm.jsx";

const EditRecipe = () => {
  const { recipeId } = useParams();
  const navigate = useNavigate();
  const [recipe, setRecipe] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const fetchRecipe = async () => {
      setRecipe(null);
      setFailed(false);
      try {
        const response = await axios.get(`${API_SERVER_URL}/recipe/${recipeId}`);
        setRecipe(response.data);
      } catch (error) {
        console.error("שגיאה בטעינת המתכון:", error.message);
        setFailed(true);
      }
    };

    fetchRecipe();
  }, [recipeId]);

  const updateRecipe = async (changes) => {
    try {
      await axios.put(`${API_SERVER_URL}/recipe/${recipeId}`, { ...recipe, ...changes });
      invalidateRecipes();
      toast.success("המתכון עודכן בהצלחה");
      navigate("/allRecipes");
    } catch (error) {
      toast.error(error.response?.data?.message || error.message);
    }
    return false;
  };

  return (
    <>
      <PageTitle>עדכון מתכון</PageTitle>
      {failed ? (
        <div className="shell pb-20">
          <EmptyState title="שגיאה בטעינת המתכון" />
        </div>
      ) : recipe ? (
        <RecipeForm key={recipe._id} recipe={recipe} submitLabel="שמירת השינויים" onSubmit={updateRecipe} />
      ) : (
        <Loader />
      )}
    </>
  );
};

export default EditRecipe;
