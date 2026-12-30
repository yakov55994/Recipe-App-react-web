import { useId, useState } from "react";
import { toast } from "sonner";
import { DIFFICULTIES, MAIN_CATEGORIES, SUB_CATEGORIES } from "../../lib/recipeLabels.js";

const EMPTY = {
  title: "",
  description: "",
  ingredients: "",
  instructions: "",
  preparationTime: "",
  cookingTime: "",
  servings: "",
  difficulty: "",
  mainCategory: "",
  subCategory: "",
  imageUrl: "",
};

const REQUIRED = [
  ["title", "אנא הכנס שם למתכון"],
  ["description", "אנא הכנס תיאור"],
  ["ingredients", "אנא הכנס רכיבים"],
  ["instructions", "אנא הכנס הוראות הכנה"],
  ["preparationTime", "אנא הכנס זמן הכנה"],
  ["cookingTime", "אנא הכנס זמן בישול"],
  ["servings", "אנא הכנס כמות מנות"],
  ["difficulty", "אנא הכנס רמת קושי"],
  ["mainCategory", "אנא הכנס קטגוריה ראשית"],
  ["subCategory", "אנא הכנס קטגוריה משנית"],
  ["imageUrl", "אנא הכנס קישור לתמונה"],
];

const toText = (value) => (Array.isArray(value) ? value.join("\n") : value ?? "");

const fromRecipe = (recipe) =>
  recipe
    ? {
        ...EMPTY,
        ...Object.fromEntries(Object.keys(EMPTY).map((key) => [key, recipe[key] ?? ""])),
        ingredients: toText(recipe.ingredients),
        instructions: toText(recipe.instructions),
        mainCategory: recipe.categories?.mainCategory ?? "",
        subCategory: recipe.categories?.subCategory ?? "",
      }
    : EMPTY;

const toLines = (text) =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

/* onSubmit מקבל את נתוני המתכון ומחזיר true אם יש לאפס את הטופס */
const RecipeForm = ({ recipe, submitLabel, onSubmit }) => {
  const [form, setForm] = useState(() => fromRecipe(recipe));
  const [isSaving, setIsSaving] = useState(false);
  const formId = useId();

  const field = (name) => ({
    id: `${formId}-${name}`,
    name,
    value: form[name],
    onChange: (e) => setForm((prev) => ({ ...prev, [name]: e.target.value })),
    className: "field",
  });

  const label = (name, text) => (
    <label htmlFor={`${formId}-${name}`} className="label">
      {text}
    </label>
  );

  const select = (name, text, options) => (
    <div>
      {label(name, text)}
      <select {...field(name)}>
        <option value="">בחירה</option>
        {options.map(([value, optionLabel]) => (
          <option key={value} value={value}>
            {optionLabel}
          </option>
        ))}
      </select>
    </div>
  );

  const number = (name, text, placeholder) => (
    <div>
      {label(name, text)}
      <input type="number" min="1" inputMode="numeric" placeholder={placeholder} {...field(name)} />
    </div>
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    const missing = REQUIRED.find(([name]) => String(form[name]).trim() === "");
    if (missing) {
      toast.error(missing[1]);
      document.getElementById(`${formId}-${missing[0]}`)?.focus();
      return;
    }

    const { mainCategory, subCategory, ...rest } = form;
    setIsSaving(true);
    try {
      const shouldReset = await onSubmit({
        ...rest,
        ingredients: toLines(form.ingredients),
        instructions: toLines(form.instructions),
        preparationTime: Number(form.preparationTime),
        cookingTime: Number(form.cookingTime),
        servings: Number(form.servings),
        categories: { mainCategory, subCategory },
      });
      if (shouldReset) setForm(EMPTY);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="shell max-w-3xl space-y-10 pb-20">
      <section className="space-y-5">
        <h2 className="text-2xl font-bold">על המתכון</h2>
        <div>
          {label("title", "שם המתכון")}
          <input type="text" maxLength={200} placeholder="לדוגמה: פשטידת גבינות" {...field("title")} />
        </div>
        <div>
          {label("description", "תיאור קצר")}
          <textarea rows={3} maxLength={1000} {...field("description")} />
        </div>
        <div>
          {label("imageUrl", "קישור לתמונה")}
          <input type="url" dir="ltr" placeholder="https://example.com/image.jpg" {...field("imageUrl")} />
        </div>
        <div className="grid gap-5 sm:grid-cols-3">
          {select(
            "mainCategory",
            "קטגוריה ראשית",
            Object.entries(MAIN_CATEGORIES).map(([key, { label: text }]) => [key, text])
          )}
          {select("subCategory", "קטגוריה משנית", Object.entries(SUB_CATEGORIES))}
          {select("difficulty", "רמת קושי", Object.entries(DIFFICULTIES))}
        </div>
        <div className="grid gap-5 sm:grid-cols-3">
          {number("preparationTime", "זמן הכנה (בדקות)", "30")}
          {number("cookingTime", "זמן בישול (בדקות)", "45")}
          {number("servings", "מספר מנות", "4")}
        </div>
      </section>

      <section className="space-y-5">
        <h2 className="text-2xl font-bold">מצרכים והכנה</h2>
        <div>
          {label("ingredients", "מצרכים, כל מצרך בשורה נפרדת")}
          <textarea rows={7} placeholder={"3 ביצים\n2 כפות קמח"} {...field("ingredients")} />
        </div>
        <div>
          {label("instructions", "הוראות הכנה, כל שלב בשורה נפרדת")}
          <textarea
            rows={7}
            placeholder={"מחממים תנור ל-180 מעלות\nמערבבים את כל החומרים בקערה"}
            {...field("instructions")}
          />
        </div>
      </section>

      <button type="submit" disabled={isSaving} className="btn btn-primary min-h-13 w-full text-lg sm:w-auto sm:px-12">
        {isSaving ? "שומר…" : submitLabel}
      </button>
    </form>
  );
};

export default RecipeForm;
