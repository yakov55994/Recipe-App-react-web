import {
  createToken,
  hashPassword,
  isLegacyHash,
  readToken,
  verifyPassword,
} from "../_lib/auth.js";

// השרת של האפליקציה: רץ ב-Cloudflare Pages Functions, והנתונים ב-D1 (env.DB)

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const newId = () =>
  [...crypto.getRandomValues(new Uint8Array(12))]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");

const LIST_COLUMNS = `id, title, description, preparation_time, cooking_time, servings,
  image_url, difficulty, main_category, sub_category, favorites, created_at, updated_at`;

const toRecipe = (row) => ({
  _id: row.id,
  title: row.title,
  description: row.description,
  // ברשימות אין מרכיבים, הוראות ויוצר
  ...(row.ingredients && {
    ingredients: JSON.parse(row.ingredients),
    instructions: JSON.parse(row.instructions),
    user: row.user_id,
  }),
  preparationTime: row.preparation_time,
  cookingTime: row.cooking_time,
  servings: row.servings,
  imageUrl: row.image_url,
  difficulty: row.difficulty,
  categories: { mainCategory: row.main_category, subCategory: row.sub_category },
  favorites: Boolean(row.favorites),
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const toUser = (row) => ({
  _id: row.id,
  username: row.username,
  firstName: row.first_name,
  lastName: row.last_name,
  email: row.email,
  role: row.role,
  confirmSendMailing: Boolean(row.confirm_send_mailing),
});

const readBody = async (request) => {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") throw new HttpError(400, "בקשה לא תקינה");
  return body;
};

const text = (value, max) => {
  const result = typeof value === "string" ? value.trim() : "";
  if (!result || result.length > max) throw new HttpError(400, "יש שדה חסר או ארוך מדי");
  return result;
};

const oneOf = (value, options) => {
  if (!options.includes(value)) throw new HttpError(400, "ערך לא תקין באחד השדות");
  return value;
};

const positive = (value) => {
  const number = Number(value);
  if (!Number.isFinite(number) || number <= 0) throw new HttpError(400, "זמנים ומנות חייבים להיות מספר חיובי");
  return number;
};

const list = (value) => {
  const items = (Array.isArray(value) ? value : [value])
    .map((item) => String(item ?? "").trim())
    .filter(Boolean);
  if (!items.length) throw new HttpError(400, "חסרים מרכיבים או הוראות");
  return JSON.stringify(items);
};

const recipeValues = (body) => [
  text(body.title, 200),
  text(body.description, 1000),
  list(body.ingredients),
  list(body.instructions),
  positive(body.preparationTime),
  positive(body.cookingTime),
  positive(body.servings),
  text(body.imageUrl, 2000),
  oneOf(body.difficulty, ["Easy", "Medium", "Hard"]),
  oneOf(body.categories?.mainCategory, ["Dairy", "Fur", "Meat"]),
  oneOf(body.categories?.subCategory, ["Dishes", "Desserts", "Soups"]),
];

const requireUser = async ({ request, env }) => {
  const id = await readToken(request, env.JWT_SECRET);
  const user = id && (await env.DB.prepare("SELECT * FROM users WHERE id = ?").bind(id).first());
  if (!user) throw new HttpError(401, "צריך להתחבר מחדש");
  return user;
};

const requireSelf = async (context, userId) => {
  const user = await requireUser(context);
  if (user.id !== userId) throw new HttpError(403, "אין הרשאה לפעולה הזו");
  return user;
};

const requireAdmin = async (context) => {
  const user = await requireUser(context);
  if (user.role !== "admin") throw new HttpError(403, "הפעולה הזו פתוחה למנהלים בלבד");
  return user;
};

const getRecipe = async (env, id) => {
  const row = await env.DB.prepare("SELECT * FROM recipes WHERE id = ?").bind(id).first();
  if (!row) throw new HttpError(404, "המתכון לא נמצא");
  return row;
};

const listRecipes = async ({ env }) => {
  const { results } = await env.DB.prepare(
    `SELECT ${LIST_COLUMNS} FROM recipes ORDER BY created_at, id`
  ).all();
  return results.map(toRecipe);
};

const showRecipe = async ({ env }, id) => {
  const row = await getRecipe(env, id);
  const creator = await env.DB.prepare(
    "SELECT first_name AS firstName, last_name AS lastName, role FROM users WHERE id = ?"
  )
    .bind(row.user_id)
    .first();
  return { ...toRecipe(row), ...(creator && { creator }) };
};

const createRecipe = async (context) => {
  const user = await requireUser(context);
  const values = recipeValues(await readBody(context.request));
  const id = newId();
  const now = new Date().toISOString();
  await context.env.DB.prepare(
    `INSERT INTO recipes (title, description, ingredients, instructions, preparation_time,
       cooking_time, servings, image_url, difficulty, main_category, sub_category,
       id, user_id, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(...values, id, user.id, now, now)
    .run();
  return Response.json(toRecipe(await getRecipe(context.env, id)), { status: 201 });
};

const updateRecipe = async (context, id) => {
  await requireAdmin(context);
  const values = recipeValues(await readBody(context.request));
  await context.env.DB.prepare(
    `UPDATE recipes SET title = ?, description = ?, ingredients = ?, instructions = ?,
       preparation_time = ?, cooking_time = ?, servings = ?, image_url = ?, difficulty = ?,
       main_category = ?, sub_category = ?, updated_at = ?
     WHERE id = ?`
  )
    .bind(...values, new Date().toISOString(), id)
    .run();
  return toRecipe(await getRecipe(context.env, id));
};

const deleteRecipe = async (context, id) => {
  await requireAdmin(context);
  await getRecipe(context.env, id);
  await context.env.DB.batch([
    context.env.DB.prepare("DELETE FROM favorites WHERE recipe_id = ?").bind(id),
    context.env.DB.prepare("DELETE FROM recipes WHERE id = ?").bind(id),
  ]);
  return { message: "Recipe deleted successfully" };
};

const search = async ({ request, env }) => {
  const query = (new URL(request.url).searchParams.get("query") ?? "").trim();
  const { results } = await env.DB.prepare(
    `SELECT ${LIST_COLUMNS} FROM recipes WHERE instr(lower(title), lower(?)) > 0 ORDER BY created_at, id`
  )
    .bind(query)
    .all();
  return results.map(toRecipe);
};

const register = async ({ request, env }) => {
  const body = await readBody(request);
  const username = text(body.username, 50);
  const firstName = text(body.firstName, 20);
  const lastName = text(body.lastName, 20);
  const email = text(body.email, 200).toLowerCase();
  if (typeof body.password !== "string" || body.password.length < 6 || body.password.length > 200) {
    throw new HttpError(400, "הסיסמה צריכה להיות באורך 6 תווים לפחות");
  }
  const id = newId();
  // מי שנרשם הוא תמיד משתמש רגיל. מנהל מוגדר ישירות במסד
  const { meta } = await env.DB.prepare(
    `INSERT INTO users (id, username, first_name, last_name, email, password, confirm_send_mailing)
     VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING`
  )
    .bind(id, username, firstName, lastName, email, await hashPassword(body.password), body.confirmSendMailing ? 1 : 0)
    .run();
  if (!meta.changes) throw new HttpError(400, "שם המשתמש או המייל כבר קיימים");
  const user = await env.DB.prepare("SELECT * FROM users WHERE id = ?").bind(id).first();
  return Response.json(
    { message: "User registered successfully", user: toUser(user), token: await createToken(user, env.JWT_SECRET) },
    { status: 201 }
  );
};

const login = async ({ request, env }) => {
  const { email, password } = await readBody(request);
  const user = await env.DB.prepare("SELECT * FROM users WHERE email = ?")
    .bind(String(email ?? "").trim().toLowerCase())
    .first();
  if (!user || !(await verifyPassword(String(password ?? ""), user.password))) {
    throw new HttpError(400, "המייל או הסיסמה שגויים");
  }
  if (isLegacyHash(user.password)) {
    await env.DB.prepare("UPDATE users SET password = ? WHERE id = ?")
      .bind(await hashPassword(password), user.id)
      .run();
  }
  return { message: "Login successful", token: await createToken(user, env.JWT_SECRET), user: toUser(user) };
};

const showUser = async (context, id) => toUser(await requireSelf(context, id));

const listFavorites = async (context, userId) => {
  await requireSelf(context, userId);
  const { results } = await context.env.DB.prepare(
    `SELECT ${LIST_COLUMNS} FROM recipes WHERE id IN
       (SELECT recipe_id FROM favorites WHERE user_id = ?) ORDER BY created_at, id`
  )
    .bind(userId)
    .all();
  return results.map(toRecipe);
};

const likeRecipe = async (context) => {
  const { userId, recipeId } = await readBody(context.request);
  await requireSelf(context, userId);
  await getRecipe(context.env, String(recipeId));
  const { meta } = await context.env.DB.prepare(
    "INSERT INTO favorites (user_id, recipe_id) VALUES (?, ?) ON CONFLICT DO NOTHING"
  )
    .bind(userId, recipeId)
    .run();
  if (!meta.changes) throw new HttpError(400, "המתכון נמצא כבר ברשימת המועדפים");
  return { message: "Recipe added to favorites" };
};

const unlikeRecipe = async (context, userId, recipeId) => {
  await requireSelf(context, userId);
  await context.env.DB.prepare("DELETE FROM favorites WHERE user_id = ? AND recipe_id = ?")
    .bind(userId, recipeId)
    .run();
  return { message: "המתכון הוסר מהמועדפים" };
};

const routes = [
  ["GET", /^recipe$/, listRecipes],
  ["POST", /^recipe\/createRecipe$/, createRecipe],
  ["GET", /^recipe\/(\w+)$/, showRecipe],
  ["PUT", /^recipe\/(\w+)$/, updateRecipe],
  ["DELETE", /^recipe\/(\w+)$/, deleteRecipe],
  ["GET", /^search$/, search],
  ["POST", /^user\/register$/, register],
  ["POST", /^user\/login$/, login],
  ["POST", /^user\/likeRecipe$/, likeRecipe],
  ["GET", /^user\/(\w+)$/, showUser],
  ["GET", /^user\/(\w+)\/favorites$/, listFavorites],
  ["DELETE", /^user\/(\w+)\/favorites\/(\w+)$/, unlikeRecipe],
];

export const onRequest = async (context) => {
  const path = (context.params.path ?? []).join("/");
  try {
    for (const [method, pattern, handler] of routes) {
      const match = method === context.request.method && path.match(pattern);
      if (match) {
        const result = await handler(context, ...match.slice(1));
        return result instanceof Response ? result : Response.json(result);
      }
    }
    throw new HttpError(404, "Not found");
  } catch (error) {
    if (error instanceof HttpError) {
      return Response.json({ message: error.message }, { status: error.status });
    }
    console.error(error);
    return Response.json({ message: "שגיאה בשרת" }, { status: 500 });
  }
};
