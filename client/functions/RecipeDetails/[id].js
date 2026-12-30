/* global HTMLRewriter */
// תצוגה מקדימה של קישור למתכון (וואטסאפ, פייסבוק וכו').
// האפליקציות האלה לא מריצות JavaScript, ולכן התגיות נכתבות כאן, לתוך ה-HTML שנשלח.

const toImageUrl = (value, base) => {
  try {
    const url = new URL(value, base);
    return ["http:", "https:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
};

const findRecipe = async (env, id) => {
  try {
    return await env.DB.prepare("SELECT title, description, image_url FROM recipes WHERE id = ?")
      .bind(id)
      .first();
  } catch (error) {
    // התצוגה המקדימה לא אמורה להפיל את העמוד
    console.error(error);
    return null;
  }
};

export const onRequestGet = async ({ request, env, params }) => {
  const url = new URL(request.url);
  const [page, recipe] = await Promise.all([
    env.ASSETS.fetch(new URL("/", url)),
    findRecipe(env, params.id),
  ]);
  if (!recipe) return page;

  const image = toImageUrl(recipe.image_url, url);
  const tags = {
    "og:type": "article",
    "og:title": recipe.title,
    "og:description": recipe.description,
    ...(image && { "og:image": image, "og:image:alt": recipe.title }),
  };

  const response = new HTMLRewriter()
    .on('meta[property^="og:"]', {
      element(element) {
        const property = element.getAttribute("property");
        // המידות והסוג ב-index.html שייכים לתמונה הכללית של האתר
        if (tags[property]) element.setAttribute("content", tags[property]);
        else if (image && property.startsWith("og:image:")) element.remove();
      },
    })
    .on('meta[name="description"]', {
      element(element) {
        element.setAttribute("content", recipe.description);
      },
    })
    .transform(new Response(page.body, page));
  // ה-ETag שייך לקובץ המקורי ולא משתנה כשהמתכון נערך
  response.headers.delete("ETag");
  return response;
};
