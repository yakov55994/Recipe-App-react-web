import axios from "axios";

// השרת רץ יחד עם האתר ב-Cloudflare Pages (client/functions/api)
export const API_SERVER_URL = "/api";

// כל בקשה לשרת נשלחת עם הכניסה של המשתמש, אם הוא מחובר
axios.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token && config.url?.startsWith(API_SERVER_URL)) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});
