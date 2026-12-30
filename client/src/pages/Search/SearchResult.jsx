import { Link, useLocation } from "react-router-dom";
import RecipeCard from "../../components/RecipeCard.jsx";
import PageTitle from "../../components/layout/PageTitle.jsx";
import EmptyState from "../../components/EmptyState.jsx";

const SearchResult = () => {
  const location = useLocation();
  const { data, query } = location.state || {}; // קבלת הנתונים מה-location

  return (
    <>
      <PageTitle>{query ? `תוצאות עבור "${query}"` : "תוצאות החיפוש"}</PageTitle>
      {!data || data.length === 0 ? (
        <div className="shell pb-20">
          <EmptyState title="לא נמצאו מתכונים">
            <Link to="/AllRecipes" className="btn btn-primary">
              לכל המתכונים
            </Link>
          </EmptyState>
        </div>
      ) : (
        <RecipeCard key={location.key} initialRecipes={data} />
      )}
    </>
  );
};

export default SearchResult;
