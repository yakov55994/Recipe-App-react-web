export const MAIN_CATEGORIES = {
  Dairy: { label: "חלבי", url: "/AllDairy", bg: "bg-dairy", text: "text-dairy" },
  Fur: { label: "פרווה", url: "/AllFur", bg: "bg-pareve", text: "text-pareve" },
  Meat: { label: "בשרי", url: "/AllMeat", bg: "bg-meat", text: "text-meat" },
};

export const SUB_CATEGORIES = {
  Dishes: "מנות",
  Desserts: "קינוחים",
  Soups: "מרקים",
};

export const DIFFICULTIES = { Easy: "קל", Medium: "בינוני", Hard: "קשה" };

export const totalMinutes = (recipe) =>
  (Number(recipe.preparationTime) || 0) + (Number(recipe.cookingTime) || 0);
