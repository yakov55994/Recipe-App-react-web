import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "sonner";
import { AuthProvider } from "./context/AuthContext.jsx";
import NavBar from "./pages/NavBar.jsx";
import Footer from "./components/layout/Footer.jsx";
import Home from "./pages/Home";
import Loader from "./components/Loader.jsx";

// כל עמוד נטען רק כשנכנסים אליו
const LoginPage = lazy(() => import("./pages/Auth/LoginPage.jsx"));
const SignUpPage = lazy(() => import("./pages/Auth/SignUpPage.jsx"));
const ForgotPasswordPage = lazy(() => import("./pages/Auth/ForgotPasswordPage.jsx"));
const ResetPasswordPage = lazy(() => import("./pages/Auth/ResetPasswordPage.jsx"));
const Recipes = lazy(() => import("./pages/Recipe/ViewRecipes.jsx"));
const PersonalArea = lazy(() => import("./pages/PersonalArea.jsx"));
const CreateRecipe = lazy(() => import("./pages/Recipe/CreateRecipe.jsx"));
const AllRecipes = lazy(() => import("./pages/Recipe/AllRecipes.jsx"));
const Search = lazy(() => import("./pages/Search/Search.jsx"));
const SearchResult = lazy(() => import("./pages/Search/SearchResult.jsx"));
const RecipeDetails = lazy(() => import("./pages/Recipe/RecipeDetails.jsx"));
const CategoryPage = lazy(() => import("./pages/CategoryPage.jsx"));
const AllDairy = lazy(() => import("./pages/Dairy/AllDairy.jsx"));
const AllFur = lazy(() => import("./pages/Fur/AllFure.jsx"));
const AllMeat = lazy(() => import("./pages/Meat/AllMeat.jsx"));
const ProductsIliked = lazy(() => import("./pages/Recipe/ProductsIliked.jsx"));
const DairyDishes = lazy(() => import("./pages/Dairy/DairyDishes.jsx"));
const FurDishes = lazy(() => import("./pages/Fur/FurDishes.jsx"));
const MeatDishes = lazy(() => import("./pages/Meat/MeatDishes.jsx"));
const DairyDesserts = lazy(() => import("./pages/Dairy/DairyDesserts.jsx"));
const FurDesserts = lazy(() => import("./pages/Fur/FurDesserts.jsx"));
const FurSoups = lazy(() => import("./pages/Fur/FurSoups.jsx"));
const MeatSoups = lazy(() => import("./pages/Meat/MeatSoups.jsx"));
const EditRecipe = lazy(() => import("./pages/Recipe/EditRecipe.jsx"));

export default function App() {
  return (
    <>
      <Toaster dir="rtl" position="top-center" richColors />
      <AuthProvider>
        <BrowserRouter>
          <NavBar />
          <main className="min-h-[70vh]">
          <Suspense fallback={<Loader />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/Search" element={<Search />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignUpPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/PersonalArea" element={<PersonalArea />} />
            <Route path="/AllDairy" element={<AllDairy />} />
            <Route path="/AllFur" element={<AllFur />} />
            <Route path="/AllMeat" element={<AllMeat />} />
            <Route path="/DairyDishes" element={<DairyDishes />} />
            <Route path="/FurDishes" element={<FurDishes />} />
            <Route path="/MeatDishes" element={<MeatDishes />} />
            <Route path="/FurDesserts" element={<FurDesserts />} />
            <Route path="/DairyDesserts" element={<DairyDesserts />} />
            <Route path="/FurSoups" element={<FurSoups />} />
            <Route path="/MeatSoups" element={<MeatSoups />} />
            <Route path="/CreateRecipe" element={<CreateRecipe />} />
            <Route path="/AllRecipes" element={<AllRecipes />} />
            <Route path="/Recipes" element={<Recipes />} />
            <Route path="/SearchResult" element={<SearchResult />} />
            {/* <Route
              path="/:category/RecipeDetails/:id"
              element={<RecipeDetails />}
            /> */}
            <Route path="/RecipeDetails/:id" element={<RecipeDetails />} />
            <Route path="/category/:categoryName" element={<CategoryPage />} />
            <Route path="/productsIliked" element={<ProductsIliked />} />
            <Route path="/editRecipe/:recipeId" element={<EditRecipe />} />
          </Routes>
          </Suspense>
          </main>

          <Footer />
        </BrowserRouter>
      </AuthProvider>
    </>
  );
}
