// src/services/authApi.js
import axios from "axios";

const BASE_URL = process.env.REACT_APP_API_BASE_URL || "http://127.0.0.1:8000";

// ✅ Endpoint login thật của sư huynh
const LOGIN_PATH = "/api/accounts/login/";

// ✅ Auto thử các endpoint refresh hay gặp (sư huynh có thể chỉnh lại cho đúng 1 cái sau)
const REFRESH_CANDIDATES = [
  "/api/accounts/refresh/",
  "/api/accounts/token/refresh/",
  "/api/token/refresh/",
  "/api/accounts/jwt/refresh/",
];

const plain = axios.create({ baseURL: BASE_URL });

// body: tuỳ BE nhận gì thì FE gửi đúng cái đó (vd: {phone, password} hoặc {email, password})
export async function loginRequest(body) {
  const res = await plain.post(LOGIN_PATH, body);
  return res.data; // kỳ vọng trả { user, roles, perms, is_agent, access, refresh }
}

// refresh: thường body là { refresh: "<token>" }
export async function refreshRequest(refreshToken) {
  let lastErr = null;

  for (const path of REFRESH_CANDIDATES) {
    try {
      const res = await plain.post(path, { refresh: refreshToken });
      return res.data; // {access: "..."} hoặc full payload
    } catch (e) {
      lastErr = e;
    }
  }

  throw lastErr || new Error("Cannot refresh token");
}
