import { MongoClient } from "mongodb";

// זמני: מעתיק את הנתונים מ-MongoDB (סוד MONGO_URL) ל-D1. נמחק אחרי ההעברה.
// רק קורא מ-MongoDB, לא דורס שורות קיימות, ומחזיר ספירות בלבד.
const LEVELS = ["Easy", "Medium", "Hard"];
const MAIN = ["Dairy", "Fur", "Meat"];
const SUB = ["Dishes", "Desserts", "Soups"];

const iso = (value) => {
  const date = new Date(value ?? 0);
  return Number.isNaN(date.getTime()) ? new Date(0).toISOString() : date.toISOString();
};

const HOST = "recipes.wgthh.mongodb.net";

// מתקן טעויות הדבקה נפוצות: רווחים, מרכאות, סוגריים סביב הסיסמה, או סיסמה בלבד
const buildUrl = (raw) => {
  const value = raw.trim().replace(/^MONGO_URL\s*=\s*/, "").replace(/^["'`]+|["'`]+$/g, "").trim();
  if (!value.includes("mongodb")) {
    return `mongodb+srv://import:${encodeURIComponent(value.replace(/^<|>$/g, ""))}@${HOST}/`;
  }
  const match = value.match(/^(mongodb(?:\+srv)?:\/\/)([^:/@]+):(.*)@([^@]+)$/s);
  if (!match) return value;
  const [, scheme, user, password, rest] = match;
  const clean = password.trim().replace(/^<|>$/g, "");
  let plain = clean;
  try {
    plain = decodeURIComponent(clean);
  } catch {
    // הסיסמה לא מקודדת
  }
  return `${scheme}${user}:${encodeURIComponent(plain)}@${rest.replace(/\s/g, "")}`;
};

export const onRequestPost = async ({ env }) => {
  if (!env.MONGO_URL) return Response.json({ message: "MONGO_URL is not set" }, { status: 503 });
  let client;
  try {
    client = new MongoClient(buildUrl(env.MONGO_URL), { maxPoolSize: 1, serverSelectionTimeoutMS: 10000 });
    await client.connect();
    const { databases } = await client.db().admin().listDatabases({ nameOnly: true });
    const found = [];
    for (const { name } of databases) {
      if (["admin", "local", "config"].includes(name)) continue;
      const db = client.db(name);
      found.push({
        name,
        recipes: await db.collection("recipes").countDocuments(),
        users: await db.collection("users").countDocuments(),
      });
    }
    const withRecipes = found.filter((db) => db.recipes > 0);
    if (withRecipes.length !== 1) return Response.json({ message: "Pick a database", found }, { status: 409 });

    const db = client.db(withRecipes[0].name);
    const recipes = await db.collection("recipes").find().toArray();
    const users = await db.collection("users").find().toArray();
    const skipped = [];
    const statements = [];

    for (const user of users) {
      if (!user.email || !user.username || !user.password) {
        skipped.push(`user ${user._id}`);
        continue;
      }
      const id = String(user._id);
      statements.push(
        env.DB.prepare(
          `INSERT INTO users (id, username, first_name, last_name, email, password, role, confirm_send_mailing)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING`
        ).bind(id, user.username, user.firstName ?? "", user.lastName ?? "", user.email.toLowerCase(),
          user.password, user.role === "admin" ? "admin" : "user", user.confirmSendMailing ? 1 : 0)
      );
      for (const favorite of user.favorites ?? []) {
        statements.push(
          env.DB.prepare("INSERT INTO favorites (user_id, recipe_id) VALUES (?, ?) ON CONFLICT DO NOTHING")
            .bind(id, String(favorite))
        );
      }
    }

    for (const recipe of recipes) {
      const { mainCategory, subCategory } = recipe.categories ?? {};
      if (!recipe.title || !LEVELS.includes(recipe.difficulty) || !MAIN.includes(mainCategory) || !SUB.includes(subCategory)) {
        skipped.push(`recipe ${recipe._id} ${recipe.title ?? ""}`);
        continue;
      }
      statements.push(
        env.DB.prepare(
          `INSERT INTO recipes (id, title, description, ingredients, instructions, preparation_time, cooking_time,
             servings, image_url, difficulty, main_category, sub_category, favorites, user_id, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING`
        ).bind(String(recipe._id), recipe.title, recipe.description ?? "",
          JSON.stringify([recipe.ingredients ?? []].flat()), JSON.stringify([recipe.instructions ?? []].flat()),
          recipe.preparationTime ?? 0, recipe.cookingTime ?? 0, recipe.servings ?? 0, recipe.imageUrl ?? "",
          recipe.difficulty, mainCategory, subCategory, recipe.favorites ? 1 : 0,
          recipe.user ? String(recipe.user) : null, iso(recipe.createdAt), iso(recipe.updatedAt))
      );
    }

    for (let i = 0; i < statements.length; i += 50) await env.DB.batch(statements.slice(i, i + 50));
    const stored = await env.DB.prepare(
      "SELECT (SELECT count(*) FROM recipes) recipes, (SELECT count(*) FROM users) users, (SELECT count(*) FROM favorites) favorites"
    ).first();
    return Response.json({ source: { recipes: recipes.length, users: users.length }, stored, skipped });
  } catch (error) {
    // בלי כתובת או סיסמה בתשובה
    console.error(error.name);
    return Response.json({ error: error.name, code: error.code ?? null,
      // תיאור מבנה הערך בלבד, בלי התוכן
      shape: { length: env.MONGO_URL.length, scheme: /^mongodb(\+srv)?:\/\//.test(env.MONGO_URL.trim()), host: env.MONGO_URL.includes(HOST), placeholder: env.MONGO_URL.includes("PASSWORD") },
      // שגיאות פענוח עלולות לצטט חלק מהכתובת, אז הטקסט מוחזר רק בשגיאות חיבור
      detail: /ServerSelection|MongoServerError|Network/.test(error.name) ? error.message : null,
      servers: [...(error.reason?.servers?.values() ?? [])].map((server) => `${server.type}: ${server.error?.message ?? "no error"} ${server.error?.cause?.message ?? ""}`) }, { status: 502 });
  } finally {
    await client?.close().catch(() => {});
  }
};
