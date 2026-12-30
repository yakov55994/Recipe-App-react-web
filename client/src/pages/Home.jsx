import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { ArrowLeft } from "lucide-react";
import { API_SERVER_URL } from "../api/api.js";
import Loader from "../components/Loader.jsx";
import EmptyState from "../components/EmptyState.jsx";
import RecipeTile, { RecipeGrid } from "../components/recipe/RecipeTile.jsx";
import Search from "./Search/Search.jsx";
import { MAIN_CATEGORIES } from "../lib/recipeLabels.js";
import { cn } from "../lib/utils.js";
import heroSoup from "../assets/images/hero-soup.webp";

const Home = () => {
  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const fetchFavorites = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const response = await axios.get(`${API_SERVER_URL}/recipe`);
      setRecipes(response.data.filter((recipe) => recipe.favorites === true));
    } catch (error) {
      console.error("Error fetching favorite recipes:", error);
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFavorites();
  }, [fetchFavorites]);

  return (
    <>
      <section className="overflow-hidden bg-yolk">
        <div className="shell grid items-center md:min-h-[30rem] md:grid-cols-2">
          <div className="relative z-10 py-10 md:py-16">
            <h1 className="text-5xl font-black leading-none sm:text-6xl lg:text-7xl">
              מה מבשלים היום?
            </h1>
            <p className="mt-5 max-w-md text-lg sm:text-xl">
              מתכונים ביתיים, חלביים, בשריים ופרווה, עם כל המצרכים והשלבים.
            </p>
            <Search large className="mt-8 max-w-md" />
          </div>
          <div className="relative h-56 md:h-full">
            <img
              src={heroSoup}
              alt="קערת מרק ירקות עם שמיר"
              width="860"
              height="1010"
              fetchPriority="high"
              className="absolute left-1/2 top-0 w-[24rem] max-w-none -translate-x-1/2 drop-shadow-2xl md:left-auto md:right-8 md:top-1/2 md:w-[36rem] md:-translate-y-1/2 md:translate-x-0"
            />
          </div>
        </div>
      </section>

      <nav aria-label="קטגוריות" className="grid grid-cols-3">
        {Object.values(MAIN_CATEGORIES).map(({ label, url, bg }) => (
          <Link
            key={url}
            to={url}
            className={cn(
              "group flex min-h-20 items-center justify-center gap-3 text-xl font-bold text-white sm:min-h-28 sm:text-3xl",
              bg
            )}
          >
            {label}
            <ArrowLeft
              aria-hidden="true"
              className="hidden transition-transform group-hover:-translate-x-2 sm:block"
            />
          </Link>
        ))}
      </nav>

      <section className="pt-14">
        <div className="shell mb-8 flex flex-wrap items-end justify-between gap-4">
          <h2 className="text-3xl font-extrabold sm:text-4xl">מהמומלצים שלנו</h2>
          <Link to="/AllRecipes" className="btn btn-plain">
            לכל המתכונים
          </Link>
        </div>

        {loading ? (
          <Loader />
        ) : (
          <div className="shell pb-20">
            {failed ? (
              <EmptyState title="לא הצלחנו לטעון את המתכונים">
                <button type="button" onClick={fetchFavorites} className="btn btn-primary">
                  לנסות שוב
                </button>
              </EmptyState>
            ) : recipes.length === 0 ? (
              <EmptyState title="עדיין אין מתכונים מומלצים" />
            ) : (
              <RecipeGrid>
                {recipes.map((recipe) => (
                  <RecipeTile key={recipe._id} recipe={recipe} />
                ))}
              </RecipeGrid>
            )}
          </div>
        )}
      </section>
    </>
  );
};

export default Home;
