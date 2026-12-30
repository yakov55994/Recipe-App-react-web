import {
  createToken,
  hashPassword,
  hashResetToken,
  newResetToken,
  readToken,
  verifyPassword,
} from "../_lib/auth.js";
import { ownsEmail, readGoogleCredential } from "../_lib/google.js";
import { canSendMail, sendMail } from "../_lib/mail.js";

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

const RESET_SECONDS = 60 * 60;
const RESET_WAIT_SECONDS = 60;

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

const getUser = (env, id) => env.DB.prepare("SELECT * FROM users WHERE id = ?").bind(id).first();

const checkPassword = (password) => {
  if (typeof password !== "string" || password.length < 6 || password.length > 200) {
    throw new HttpError(400, "הסיסמה צריכה להיות באורך 6 תווים לפחות");
  }
  return password;
};

const requireUser = async ({ request, env }) => {
  const claims = await readToken(request, env.JWT_SECRET);
  const user = claims && (await getUser(env, claims._id));
  // איפוס סיסמה מעלה את token_version, וכל הכניסות הישנות מתבטלות
  if (!user || (claims.v ?? 0) !== (user.token_version ?? 0)) throw new HttpError(401, "צריך להתחבר מחדש");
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
  const password = checkPassword(body.password);
  const id = newId();
  // מי שנרשם הוא תמיד משתמש רגיל. מנהל מוגדר ישירות במסד
  const { meta } = await env.DB.prepare(
    `INSERT INTO users (id, username, first_name, last_name, email, password, confirm_send_mailing)
     VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING`
  )
    .bind(id, username, firstName, lastName, email, await hashPassword(password), body.confirmSendMailing ? 1 : 0)
    .run();
  if (!meta.changes) throw new HttpError(400, "שם המשתמש או המייל כבר קיימים");
  const user = await getUser(env, id);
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
  return { message: "Login successful", token: await createToken(user, env.JWT_SECRET), user: toUser(user) };
};

const createGoogleUser = async (env, claims, email) => {
  const localPart = email.split("@")[0].slice(0, 40);
  const firstName = (claims.given_name || claims.name || localPart).slice(0, 20);
  // אם שם המשתמש תפוס, מנסים שוב עם תוספת אקראית
  for (const username of [localPart, `${localPart}-${newId().slice(0, 6)}`]) {
    await env.DB.prepare(
      `INSERT INTO users (id, username, first_name, last_name, email, password, google_id)
       VALUES (?, ?, ?, ?, ?, '', ?) ON CONFLICT DO NOTHING`
    )
      .bind(newId(), username, firstName, (claims.family_name ?? "").slice(0, 20), email, claims.sub)
      .run();
    const user = await findGoogleUser(env, claims.sub);
    if (user) return user;
  }
  throw new HttpError(409, "לא הצלחנו לפתוח חשבון. נסו שוב");
};

const findGoogleUser = (env, googleId) =>
  env.DB.prepare("SELECT * FROM users WHERE google_id = ?").bind(googleId).first();

const googleLogin = async ({ request, env }) => {
  const { credential } = await readBody(request);
  const claims = await readGoogleCredential(credential);
  if (!claims) throw new HttpError(401, "הכניסה עם Google נכשלה. נסו שוב");

  const email = claims.email.toLowerCase();
  let user = await findGoogleUser(env, claims.sub);
  let passwordRemoved = false;
  if (!user) {
    const existing = await env.DB.prepare("SELECT id, google_id FROM users WHERE email = ?")
      .bind(email)
      .first();
    if (existing) {
      if (existing.google_id || !ownsEmail(claims)) {
        throw new HttpError(409, "כבר יש חשבון עם המייל הזה. היכנסו עם הסיסמה");
      }
      // בהרשמה רגילה לא בודקים שהמייל שייך לנרשם. לכן בחיבור ל-Google הסיסמה הישנה
      // והכניסות הישנות מתבטלות, כדי שמי שנרשם עם מייל של אחר לא יישאר בחשבון
      await env.DB.prepare(
        "UPDATE users SET google_id = ?, password = '', token_version = token_version + 1 WHERE id = ? AND google_id IS NULL"
      )
        .bind(claims.sub, existing.id)
        .run();
      user = await findGoogleUser(env, claims.sub);
      passwordRemoved = true;
    } else {
      user = await createGoogleUser(env, claims, email);
    }
  }
  return { token: await createToken(user, env.JWT_SECRET), user: toUser(user), passwordRemoved };
};

const forgotPassword = async ({ request, env }) => {
  const email = text((await readBody(request)).email, 200).toLowerCase();
  if (!canSendMail(env)) throw new HttpError(503, "איפוס סיסמה עדיין לא זמין באתר");

  // אותה תשובה גם כשאין חשבון כזה
  const answer = { message: "אם יש חשבון עם המייל הזה, שלחנו אליו קישור לאיפוס" };
  const user = await env.DB.prepare("SELECT id, email FROM users WHERE email = ?").bind(email).first();
  if (!user) return answer;

  const token = newResetToken();
  const tokenHash = await hashResetToken(token);
  const now = Math.floor(Date.now() / 1000);
  // לכל היותר מייל אחד בדקה לכל משתמש
  const { meta } = await env.DB.prepare(
    `INSERT INTO password_resets (user_id, token_hash, expires_at) VALUES (?, ?, ?)
     ON CONFLICT (user_id) DO UPDATE SET token_hash = excluded.token_hash, expires_at = excluded.expires_at
     WHERE password_resets.expires_at <= ?`
  )
    .bind(user.id, tokenHash, now + RESET_SECONDS, now + RESET_SECONDS - RESET_WAIT_SECONDS)
    .run();
  if (!meta.changes) return answer;

  // הטוקן אחרי # לא נשלח לשרת ולא נשמר ביומנים
  const link = `${new URL(request.url).origin}/reset-password#${token}`;
  try {
    await sendMail(env, {
      to: user.email,
      subject: "איפוס הסיסמה שלך",
      html: `<div dir="rtl" style="font-family:Arial,sans-serif;font-size:16px;line-height:1.6">
        <p>קיבלנו בקשה לאפס את הסיסמה שלך באפליקציית המתכונים.</p>
        <p><a href="${link}">לבחירת סיסמה חדשה</a></p>
        <p>הקישור בתוקף לשעה אחת. אם לא ביקשת לאפס את הסיסמה, אפשר להתעלם מהמייל.</p>
      </div>`,
    });
  } catch (error) {
    console.error(error);
    await env.DB.prepare("DELETE FROM password_resets WHERE token_hash = ?").bind(tokenHash).run();
    throw new HttpError(502, "לא הצלחנו לשלוח את המייל. נסו שוב בעוד רגע");
  }
  return answer;
};

const resetPassword = async ({ request, env }) => {
  const body = await readBody(request);
  const password = await hashPassword(checkPassword(body.password));
  const reset = await env.DB.prepare(
    "DELETE FROM password_resets WHERE token_hash = ? AND expires_at > ? RETURNING user_id"
  )
    .bind(await hashResetToken(String(body.token ?? "")), Math.floor(Date.now() / 1000))
    .first();
  if (!reset) throw new HttpError(400, "הקישור לא תקין או שפג תוקפו. בקשו קישור חדש");
  await env.DB.prepare("UPDATE users SET password = ?, token_version = token_version + 1 WHERE id = ?")
    .bind(password, reset.user_id)
    .run();
  const user = await getUser(env, reset.user_id);
  return { token: await createToken(user, env.JWT_SECRET), user: toUser(user) };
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
  ["POST", /^user\/google$/, googleLogin],
  ["POST", /^user\/forgot-password$/, forgotPassword],
  ["POST", /^user\/reset-password$/, resetPassword],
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
