import { useMemo } from "react";
import InteractiveBentoGallery from "../components/ui/gallery/Gallery";
import { useRecipes } from "../api/recipes.js";
import Loader from "../components/Loader.jsx";

const Home = () => {
  const { recipes, loading, error, retry } = useRecipes();

  // מיפוי המתכונים המומלצים למבנה של הגלריה
  const mediaItems = useMemo(
    () =>
      recipes
        .filter((recipe) => recipe.favorites === true)
        .map((recipe) => ({
          id: recipe._id,
          type: "image",
          title: recipe.title,
          desc: recipe.description || "מתכון ללא תיאור",
          url: recipe.imageUrl,
          span: "md:col-span-2 md:row-span-2 sm:col-span-2 sm:row-span-2",
        })),
    [recipes]
  );

  if (loading) {
    return <Loader isLoading={true} />;
  }

  if (error) {
    return (
      <div className="text-center p-10">
        <h1>לא הצלחנו לטעון את המתכונים.</h1>
        <button className="mt-4 underline cursor-pointer" onClick={retry}>
          נסו שוב
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen overflow-y-auto">
      {mediaItems.length > 0 ? (
        <InteractiveBentoGallery
          // הגלריה מעתיקה את הפריטים פעם אחת, אז בונים אותה מחדש כשהם משתנים
          key={mediaItems.map((item) => item.id).join()}
          mediaItems={mediaItems}
          title="מהמומלצים שלנו"
          description="מאחלים הנאה מכל מתכון 😊"
        />
      ) : (
        <div className="text-center p-10">
          <h1>עדיין אין מתכונים מומלצים</h1>
        </div>
      )}
    </div>
  );
};

export default Home;
