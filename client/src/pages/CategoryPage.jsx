import React from "react";
import { useParams } from "react-router-dom";
import { useRecipes } from "../api/recipes.js";
import Loader from "../components/Loader.jsx";

const CategoryPage = () => {
  const { categoryName } = useParams(); // מקבל את שם הקטגוריה מתוך ה-URL
  const { recipes: allRecipes, loading: isLoading } = useRecipes();
  const recipes = allRecipes.filter(
    (recipe) => recipe.categories.mainCategory === categoryName
  );

  if (isLoading) {
    return <Loader isLoading={true} />;
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 px-4 sm:px-6 md:px-8">
      {recipes.map((recipe) => (
        <div
          key={recipe._id}
          className="max-w-sm bg-white border border-gray-200 rounded-lg shadow hover:shadow-lg transition-shadow duration-300"
        >
          <a href="#!">
            <img
              className="rounded-t-lg w-full h-48 object-cover cursor-pointer"
              src={recipe.imageUrl}
              alt={recipe.title}
              loading="lazy"
              decoding="async"
              // here you can add the click functionality to go to recipe details
            />
          </a>
          <div className="p-4">
            <h5 className="mb-2 text-lg font-bold text-gray-800">{recipe.title}</h5>
            <p className="text-gray-600 text-sm line-clamp-2">{recipe.description}</p>
            <p>#{recipe.categories.mainCategory} - {recipe.categories.subCategory}</p>
          </div>
        </div>
      ))}
    </div>
  );
};

export default CategoryPage;
