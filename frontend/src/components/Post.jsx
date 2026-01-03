import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Heart, Camera, Clock, MapPin, BedDouble, Ruler } from "lucide-react";
import "../styles/Post.css";

/* ================= FORMATTERS ================= */
function formatPriceVND(n) {
  if (n == null) return "";
  const num = Number(n);
  if (!Number.isFinite(num)) return "";
  if (num >= 1_000_000_000) return `${+(num / 1_000_000_000).toFixed(2)} tỷ`;
  if (num >= 1_000_000) return `${+(num / 1_000_000).toFixed(0)} tr`;
  return num.toLocaleString("vi-VN");
}

function formatPerM2(n) {
  if (!n) return null;
  const num = Number(n);
  if (!Number.isFinite(num)) return null;
  if (num >= 1_000_000) return `${Math.round(num / 1_000_000)} tr/m²`;
  return `${num.toLocaleString("vi-VN")} đ/m²`;
}

/* ================= FIX ẢNH (RẤT QUAN TRỌNG) ================= */
const API_BASE = process.env.REACT_APP_API_BASE_URL || "http://127.0.0.1:8000";

function getPrimaryImage(item) {
  if (!item) return "https://via.placeholder.com/400x300?text=No+Image";

  // 1. coverUrl (đã là full URL)
  if (item.coverUrl && typeof item.coverUrl === "string") {
    return item.coverUrl.startsWith("http")
      ? item.coverUrl
      : `${API_BASE}${item.coverUrl}`;
  }

  // 2. media array
  if (Array.isArray(item.media) && item.media.length > 0) {
    const src = item.media[0]?.src || item.media[0];
    if (typeof src === "string") {
      return src.startsWith("http") ? src : `${API_BASE}${src}`;
    }
  }

  // 3. images array (PHỔ BIẾN NHẤT)
  if (Array.isArray(item.images) && item.images.length > 0) {
    const img = item.images[0];

    // images = ["/media/abc.jpg"]
    if (typeof img === "string") {
      return img.startsWith("http") ? img : `${API_BASE}${img}`;
    }

    // images = [{ image_url: "/media/abc.jpg" }]
    if (img?.image_url) {
      return img.image_url.startsWith("http")
        ? img.image_url
        : `${API_BASE}${img.image_url}`;
    }
  }

  // fallback cuối
  return "https://via.placeholder.com/400x300?text=No+Image";
}

/* ================= API ================= */
function getAuthHeaders() {
  const token =
    localStorage.getItem("accessToken") ||
    localStorage.getItem("access_token") ||
    localStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function apiToggleFavorite(postId) {
  const res = await fetch(`${API_BASE}/api/engagement/favorites/toggle/`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify({ post_id: postId }),
  });
  if (!res.ok) throw new Error("Toggle favorite failed");
  return res.json().catch(() => ({}));
}

async function apiAddViewHistory(postId) {
  fetch(`${API_BASE}/api/view-history`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...getAuthHeaders() },
    body: JSON.stringify({ post_id: postId }),
  }).catch(() => {});
}

/* ================= FAVORITES CACHE ================= */
const FAV_CACHE_KEY = "fav_ids_cache";
const FAV_READY_KEY = "fav_cache_ready";

function readFavIdSet() {
  try {
    const raw = localStorage.getItem(FAV_CACHE_KEY);
    return new Set(raw ? JSON.parse(raw) : []);
  } catch {
    return new Set();
  }
}

function setFavoritedInCache(postId, liked) {
  const set = readFavIdSet();
  liked ? set.add(postId) : set.delete(postId);
  localStorage.setItem(FAV_CACHE_KEY, JSON.stringify([...set]));
  localStorage.setItem(FAV_READY_KEY, "1");
}

/* ================= COMPONENT ================= */
export default function Post({ item, onDelete }) {
  const navigate = useNavigate();
  const safeItem = item || {};
  const {
    id,
    post_id,
    title = "",
    timeAgo,
    photos = 0,
    price,
    pricePerM2,
    area,
    beds,
    location,
  } = safeItem;

  const postId = String(id ?? post_id ?? "");
  const primaryImage = getPrimaryImage(safeItem);

  const cacheReady = localStorage.getItem(FAV_READY_KEY) === "1";
  const initialLiked = cacheReady
    ? readFavIdSet().has(postId)
    : !!safeItem.is_favorited;

  const [liked, setLiked] = useState(initialLiked);

  useEffect(() => {
    const sync = () => {
      if (!postId) return;
      setLiked(readFavIdSet().has(postId));
    };
    window.addEventListener("favorites:changed", sync);
    return () => window.removeEventListener("favorites:changed", sync);
  }, [postId]);

  const handleLikeClick = async (e) => {
    e.stopPropagation();
    const next = !liked;
    setLiked(next);
    setFavoritedInCache(postId, next);
    window.dispatchEvent(new CustomEvent("favorites:changed"));

    try {
      const res = await apiToggleFavorite(postId);
      if (typeof res?.liked === "boolean") {
        setLiked(res.liked);
        setFavoritedInCache(postId, res.liked);
      }
    } catch {
      setLiked(!next);
      setFavoritedInCache(postId, !next);
    }
  };

  return (
    <div className="sale-card">
      {/* ===== IMAGE ===== */}
      <div
        className="sale-card__img"
        onClick={() => {
          apiAddViewHistory(postId);
          navigate(`/post/${postId}`);
        }}
      >
        <img
          src={primaryImage}
          alt={title}
          loading="lazy"
          onError={(e) => {
            e.currentTarget.src =
              "https://via.placeholder.com/400x300?text=No+Image";
          }}
        />

        <button className="sale-like" onClick={handleLikeClick}>
          <Heart size={18} fill={liked ? "currentColor" : "none"} />
        </button>

        {timeAgo && (
          <div className="sale-badge sale-time">
            <Clock size={14} /> {timeAgo}
          </div>
        )}

        {photos > 0 && (
          <div className="sale-badge sale-photos">
            <Camera size={14} /> {photos}
          </div>
        )}
      </div>

      {/* ===== BODY ===== */}
      <div className="sale-card__body">
        <h4 className="sale-title">{title}</h4>

        <div className="sale-meta">
          {beds && (
            <span>
              <BedDouble size={14} /> {beds} PN
            </span>
          )}
          {area && (
            <span>
              <Ruler size={14} /> {area} m²
            </span>
          )}
        </div>

        <div className="sale-price">
          <span className="price-main">{formatPriceVND(price)}</span>
          {pricePerM2 && (
            <span className="price-sub">{formatPerM2(pricePerM2)}</span>
          )}
        </div>

        {location && (
          <div className="sale-loc">
            <MapPin size={14} /> {location}
          </div>
        )}
      </div>

      {/* ===== ACTIONS ===== */}
      <div className="sale-card__actions">
        <button
          className="sale-btn view"
          onClick={() => navigate(`/post/${postId}`)}
        >
          Xem
        </button>

        <button className="sale-btn delete" onClick={() => onDelete?.(postId)}>
          Xóa
        </button>
      </div>
    </div>
  );
}
