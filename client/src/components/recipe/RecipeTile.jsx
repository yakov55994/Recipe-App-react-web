import { Link } from "react-router-dom";
import { Clock } from "lucide-react";
import RecipeImage from "./RecipeImage.jsx";
import CategoryTag from "./CategoryTag.jsx";
import { DIFFICULTIES, totalMinutes } from "../../lib/recipeLabels.js";

/* כרטיס מתכון. action מוצג על התמונה, footer מתחת לטקסט */
const RecipeTile = ({ recipe, action, footer }) => {
  const minutes = totalMinutes(recipe);

  return (
    <article className="group relative flex flex-col">
      <div className="relative overflow-hidden rounded-2xl">
        <RecipeImage
          recipe={recipe}
          loading="lazy"
          decoding="async"
          className="aspect-[4/3] w-full transition-transform duration-500 group-hover:scale-105"
        />
        <CategoryTag category={recipe.categories?.mainCategory} className="absolute start-3 top-3" />
      </div>
      <h3 className="mt-4 text-xl font-bold leading-snug">
        <Link
          to={`/RecipeDetails/${recipe._id}`}
          className="after:absolute after:inset-0 after:rounded-2xl group-hover:underline"
        >
          {recipe.title}
        </Link>
      </h3>
      <p className="mt-1 line-clamp-2 text-soft">{recipe.description}</p>
      <p className="mt-2 flex items-center gap-4 text-sm font-medium">
        {minutes > 0 && (
          <span className="flex items-center gap-1.5">
            <Clock size={16} aria-hidden="true" /> {minutes} דקות
          </span>
        )}
        {recipe.difficulty && <span>{DIFFICULTIES[recipe.difficulty] ?? recipe.difficulty}</span>}
      </p>
      {action && <div className="absolute end-3 top-3 z-10">{action}</div>}
      {footer && <div className="relative z-10 mt-4">{footer}</div>}
    </article>
  );
};

export const RecipeGrid = ({ children }) => (
  <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">{children}</div>
);

export default RecipeTile;
