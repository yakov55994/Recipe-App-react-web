import { useEffect, useState } from "react";
import axios from "axios";
import { Link, useParams } from "react-router-dom";
import { API_SERVER_URL } from "../../api/api.js";
import Loader from "../../components/Loader.jsx";
import EmptyState from "../../components/EmptyState.jsx";
import RecipeImage from "../../components/recipe/RecipeImage.jsx";
import CategoryTag from "../../components/recipe/CategoryTag.jsx";
import { DIFFICULTIES, SUB_CATEGORIES } from "../../lib/recipeLabels.js";

const toList = (value, separator) =>
  (Array.isArray(value) ? value : String(value ?? "").split(separator))
    .map((item) => item.trim())
    .filter(Boolean);

const RecipeDetails = () => {
  const { id } = useParams();
  const [recipe, setRecipe] = useState(null);
  const [creatorName, setCreatorName] = useState("אנונימי");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRecipe = async () => {
      setLoading(true);
      try {
        const response = await axios.get(`${API_SERVER_URL}/recipe/${id}`);
        setRecipe(response.data);

        // If the recipe has a user ID, fetch the user's details
        if (response.data.user) {
          try {
            // השרת מצרף את פרטי היוצר; בקשה נוספת רק מול שרת ישן
            const creator =
              response.data.creator ??
              (await axios.get(`${API_SERVER_URL}/user/${response.data.user}`)).data;
            setCreatorName(
              creator?.role === "admin"
                ? "מערכת האתר"
                : `${creator.firstName} ${creator.lastName}`
            );
          } catch (userError) {
            console.log("Error fetching creator details:", userError);
            setCreatorName("אנונימי");
          }
        }
      } catch (error) {
        console.log(error.message);
        setRecipe(null);
      } finally {
        setLoading(false);
      }
    };

    fetchRecipe();
  }, [id]);

  if (loading) return <Loader />;

  if (!recipe) {
    return (
      <div className="shell py-16">
        <EmptyState title="המתכון לא נמצא">
          <Link to="/AllRecipes" className="btn btn-primary">
            לכל המתכונים
          </Link>
        </EmptyState>
      </div>
    );
  }

  const ingredients = toList(recipe.ingredients, /(?<=\.)\s*|[\n,]/);
  const instructions = toList(recipe.instructions, /(?<=\.)\s*/);

  const facts = [
    ["הכנה", recipe.preparationTime && `${recipe.preparationTime} דקות`],
    ["בישול", recipe.cookingTime && `${recipe.cookingTime} דקות`],
    ["מנות", recipe.servings],
    ["רמת קושי", DIFFICULTIES[recipe.difficulty] ?? recipe.difficulty],
  ].filter(([, value]) => value);

  return (
    <article>
      <header className="bg-yolk">
        <div className="shell grid gap-8 py-8 md:grid-cols-2 md:items-center md:py-12">
          <div className="md:order-2">
            <RecipeImage recipe={recipe} className="aspect-[4/3] w-full rounded-3xl bg-white" />
          </div>
          <div>
            <p className="flex items-center gap-3 font-medium">
              <CategoryTag category={recipe.categories?.mainCategory} />
              {SUB_CATEGORIES[recipe.categories?.subCategory]}
            </p>
            <h1 className="mt-4 text-4xl font-black leading-tight sm:text-5xl">{recipe.title}</h1>
            <p className="mt-4 text-lg leading-relaxed">{recipe.description}</p>
            <p className="mt-4 font-medium">מאת: {creatorName}</p>
          </div>
        </div>
      </header>

      <dl className="bg-ink text-white">
        <div className="shell grid grid-cols-2 gap-x-6 gap-y-5 py-6 sm:grid-cols-4">
          {facts.map(([name, value]) => (
            <div key={name}>
              <dt className="text-sm">{name}</dt>
              <dd className="text-2xl font-bold text-yolk">{value}</dd>
            </div>
          ))}
        </div>
      </dl>

      <div className="shell grid gap-12 py-12 md:grid-cols-[2fr_3fr] lg:gap-20">
        <section>
          <h2 className="mb-4 text-3xl font-extrabold">מצרכים</h2>
          <ul>
            {ingredients.map((ingredient, index) => (
              <li key={index} className="border-b border-line">
                <label className="flex min-h-12 cursor-pointer items-center gap-3 py-2 text-lg">
                  <input type="checkbox" className="peer size-5 shrink-0 accent-pareve" />
                  <span className="peer-checked:text-soft peer-checked:line-through">{ingredient}</span>
                </label>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="mb-4 text-3xl font-extrabold">אופן ההכנה</h2>
          <ol className="space-y-6">
            {instructions.map((step, index) => (
              <li key={index} className="flex gap-4">
                <span
                  aria-hidden="true"
                  className="flex size-10 shrink-0 items-center justify-center rounded-full bg-yolk text-lg font-bold"
                >
                  {index + 1}
                </span>
                <p className="pt-1.5 text-lg leading-relaxed">{step}</p>
              </li>
            ))}
          </ol>
          <p className="mt-10 rounded-2xl bg-yolk-soft p-5">
            <strong>טיפ:</strong> טעמו בסוף ההכנה והתאימו את התיבול להעדפות שלכם.
          </p>
        </section>
      </div>
    </article>
  );
};

export default RecipeDetails;
