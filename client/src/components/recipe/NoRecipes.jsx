import { Link } from "react-router-dom";
import { Plus } from "lucide-react";
import EmptyState from "../EmptyState.jsx";
import { useAuth } from "../../context/AuthContext.jsx";

const NoRecipes = () => {
  const { user } = useAuth();

  return (
    <EmptyState title="עדיין אין כאן מתכונים">
      <p>{user ? "אפשר להוסיף את הראשון עכשיו." : "נכנסים לחשבון ומוסיפים את הראשון."}</p>
      <Link to={user ? "/CreateRecipe" : "/login"} className="btn btn-primary">
        {user && <Plus size={18} aria-hidden="true" />}
        {user ? "הוספת מתכון" : "התחברות"}
      </Link>
    </EmptyState>
  );
};

export default NoRecipes;
