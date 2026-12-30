import { useState } from "react";
import { CookingPot } from "lucide-react";
import { cn } from "../../lib/utils.js";

const RecipeImage = ({ recipe, className, ...props }) => {
  const [failedUrl, setFailedUrl] = useState(null);

  if (!recipe.imageUrl || failedUrl === recipe.imageUrl) {
    return (
      <div className={cn("flex items-center justify-center bg-yolk-soft", className)}>
        <CookingPot size={64} strokeWidth={1.25} aria-hidden="true" />
      </div>
    );
  }

  return (
    <img
      src={recipe.imageUrl}
      alt={recipe.title}
      onError={() => setFailedUrl(recipe.imageUrl)}
      className={cn("object-cover", className)}
      {...props}
    />
  );
};

export default RecipeImage;
