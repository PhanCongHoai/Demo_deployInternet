// src/utils/jwt.js
function base64UrlDecode(str) {
  const pad = "=".repeat((4 - (str.length % 4)) % 4);
  const base64 = (str + pad).replace(/-/g, "+").replace(/_/g, "/");
  return decodeURIComponent(
    atob(base64)
      .split("")
      .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
      .join("")
  );
}

export function parseJwt(token) {
  try {
    const [, payload] = token.split(".");
    if (!payload) return null;
    return JSON.parse(base64UrlDecode(payload));
  } catch {
    return null;
  }
}

export function getJwtExpMs(token) {
  const p = parseJwt(token);
  if (!p?.exp) return null;
  return p.exp * 1000;
}

export function isJwtExpired(token, skewMs = 10_000) {
  const expMs = getJwtExpMs(token);
  if (!expMs) return true;
  return Date.now() + skewMs >= expMs;
}
