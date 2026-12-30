import { cn } from "../../lib/utils.js";
import { MAIN_CATEGORIES } from "../../lib/recipeLabels.js";

const CategoryTag = ({ category, className }) => {
  const main = MAIN_CATEGORIES[category];
  if (!main) return null;
  return (
    <span className={cn("rounded-lg px-2.5 py-1 text-sm font-semibold text-white", main.bg, className)}>
      {main.label}
    </span>
  );
};

export default CategoryTag;
