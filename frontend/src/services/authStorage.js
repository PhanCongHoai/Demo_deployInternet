// src/services/authStorage.js
const KEY = "auth_session_v1";

export function setSession(payload) {
  // payload: { user, roles, perms, is_agent, access, refresh }
  localStorage.setItem(KEY, JSON.stringify(payload));

  // (tuỳ chọn) giữ tương thích code cũ nếu đâu đó đang đọc
  if (payload?.access) localStorage.setItem("accessToken", payload.access);
  if (payload?.user) localStorage.setItem("currentUser", JSON.stringify(payload.user));
}

export function getSession() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "null");
  } catch {
    return null;
  }
}

export function clearSession() {
  localStorage.removeItem(KEY);
  localStorage.removeItem("accessToken");
  localStorage.removeItem("currentUser");
}

export function getAccessToken() {
  const s = getSession();
  return s?.access || localStorage.getItem("accessToken") || "";
}

export function getRefreshToken() {
  return getSession()?.refresh || "";
}

export function updateAccessToken(newAccess) {
  const s = getSession() || {};
  const next = { ...s, access: newAccess };
  setSession(next);
  return next;
}

export function updateSession(patch) {
  const s = getSession() || {};
  const next = { ...s, ...patch };
  setSession(next);
  return next;
}

export function hasPerm(code) {
  const perms = getSession()?.perms || [];
  return perms.includes(code);
}

export function hasRole(role) {
  const roles = getSession()?.roles || [];
  return roles.includes(role);
}

export function isLoggedIn() {
  return Boolean(getAccessToken());
}
