import { Link } from "react-router-dom";
import axios from "axios";
import { toast } from "sonner";
import { API_SERVER_URL } from "../../api/api.js";
import { invalidateRecipes } from "../../api/recipes.js";
import { useAuth } from "../../context/AuthContext.jsx";
import PageTitle from "../../components/layout/PageTitle.jsx";
import EmptyState from "../../components/EmptyState.jsx";
import RecipeForm from "../../components/recipe/RecipeForm.jsx";

const CreateRecipe = () => {
  const { user } = useAuth();

  const createRecipe = async (recipeData) => {
    try {
      await axios.post(`${API_SERVER_URL}/recipe/createRecipe`, { ...recipeData, user });
      invalidateRecipes();
      toast.success("המתכון נוצר בהצלחה");
      return true;
    } catch (error) {
      toast.error(error.response?.data?.error || error.message);
      return false;
    }
  };

  return (
    <>
      <PageTitle>מתכון חדש</PageTitle>
      {user ? (
        <RecipeForm submitLabel="פרסום המתכון" onSubmit={createRecipe} />
      ) : (
        <div className="shell pb-20">
          <EmptyState title="כדי ליצור מתכון יש להיכנס לחשבון">
            <Link to="/login" className="btn btn-primary">
              התחברות
            </Link>
          </EmptyState>
        </div>
      )}
    </>
  );
};

export default CreateRecipe;
