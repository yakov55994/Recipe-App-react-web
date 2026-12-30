import { useParams } from "react-router-dom";
import RecipeCard from "../components/RecipeCard.jsx";
import PageTitle from "../components/layout/PageTitle.jsx";
import { MAIN_CATEGORIES } from "../lib/recipeLabels.js";

const CategoryPage = () => {
  const { categoryName } = useParams();

  return (
    <>
      <PageTitle>{MAIN_CATEGORIES[categoryName]?.label ?? categoryName}</PageTitle>
      <RecipeCard mainCategory={categoryName} />
    </>
  );
};

export default CategoryPage;
