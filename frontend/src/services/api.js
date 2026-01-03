// src/services/api.js
import axios from "axios";
import { getAccessToken, getRefreshToken, clearSession, updateAccessToken, updateSession } from "./authStorage";
import { refreshRequest } from "./authApi";
import { isJwtExpired } from "../utils/jwt";

const BASE_URL = process.env.REACT_APP_API_BASE_URL || "http://localhost:8000";

const api = axios.create({
  baseURL: BASE_URL,
});

// ===== Request: gắn Bearer token =====
api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ===== Refresh queue để tránh spam refresh đồng thời =====
let isRefreshing = false;
let pendingQueue = [];

function resolveQueue(error, newAccessToken) {
  pendingQueue.forEach(({ resolve, reject }) => {
    if (error) reject(error);
    else resolve(newAccessToken);
  });
  pendingQueue = [];
}

async function refreshAccessToken() {
  const refresh = getRefreshToken();
  if (!refresh) throw new Error("NO_REFRESH_TOKEN");

  const data = await refreshRequest(refresh);

  // BE có thể trả { access: "..." } hoặc trả full payload
  if (data?.access) {
    updateAccessToken(data.access);
    return data.access;
  }

  // Nếu BE trả full payload
  if (data?.user && data?.access) {
    updateSession(data);
    return data.access;
  }

  throw new Error("INVALID_REFRESH_RESPONSE");
}

// ===== Response: nếu 401 thì refresh + retry =====
api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const original = err.config;
    const status = err.response?.status;

    if (status !== 401 || original?._retry) {
      return Promise.reject(err);
    }

    original._retry = true;

    // Nếu access chưa hết hạn mà vẫn 401 => có thể token invalid/blacklist -> logout
    const access = getAccessToken();
    if (access && !isJwtExpired(access) && !getRefreshToken()) {
      clearSession();
      window.location.href = "/login";
      return Promise.reject(err);
    }

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        pendingQueue.push({
          resolve: (newToken) => {
            original.headers.Authorization = `Bearer ${newToken}`;
            resolve(api(original));
          },
          reject,
        });
      });
    }

    isRefreshing = true;

    try {
      const newToken = await refreshAccessToken();
      resolveQueue(null, newToken);

      original.headers.Authorization = `Bearer ${newToken}`;
      return api(original);
    } catch (e) {
      resolveQueue(e, null);
      clearSession();
      window.location.href = "/login";
      return Promise.reject(e);
    } finally {
      isRefreshing = false;
    }
  }
);

export default api;
