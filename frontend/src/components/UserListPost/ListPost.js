// src/components/UserListPost/ListPost.jsx
import React, { useEffect, useMemo, useState } from "react";
import { Heart, MapPin, Image as ImageIcon, ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import "./ListPost.css";

/* ===== CATEGORY MAP (UI BUTTON) ===== */
const CATEGORY_MAP = [
  { id: 1, label: "Căn hộ/Chung cư" },
  { id: 2, label: "Đất nền" },
  { id: 3, label: "Mặt bằng kinh doanh" },
  { id: 4, label: "Nhà mặt tiền" },
  { id: 5, label: "Nhà riêng" },
  { id: 6, label: "Văn phòng" },
];

/* ===== IMAGE HELPER ===== */
const getImageUrl = (post) => {
  if (!post?.images || post.images.length === 0) {
    return "/Img/no-image.jpg";
  }
  const url = post.images[0]?.image_url;
  return url && url.startsWith("http") ? url : "/Img/no-image.jpg";
};

export default function SalePostSlider({ filters = {} }) {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState(null);

  const navigate = useNavigate();

  /* ===== FILTER TỪ URL ===== */
  const {
    q = "",
    province = "", // VD: "Thành phố Hồ Chí Minh"
    category = "", // category_id
  } = filters;

  /* =====================================================
     LOAD POSTS – CHỈ LẤY BÀI ĐÃ DUYỆT
  ===================================================== */
  useEffect(() => {
    const loadPosts = async () => {
      try {
        const res = await fetch("http://localhost:8000/api/listings/posts");
        const data = await res.json();

        const list = Array.isArray(data)
          ? data
          : Array.isArray(data?.results)
          ? data.results
          : [];

        const approvedPosts = list.filter(
          (p) =>
            p.post_status === "Published" && p.approval_status === "Approved"
        );

        setPosts(approvedPosts);
      } catch (err) {
        console.error("Lỗi load posts:", err);
      } finally {
        setLoading(false);
      }
    };

    loadPosts();
  }, []);

  /* =====================================================
     🔍 FILTER LOGIC – ĐÃ FIX CHẮC CHẮN
  ===================================================== */
  const filteredPosts = useMemo(() => {
    const keywordLower = q.toLowerCase().trim();
    const categoryIdFromSearch = category ? Number(category) : null;

    // ⭐ FIX CHÍNH Ở ĐÂY
    const filterProvince = province ? decodeURIComponent(province).trim() : "";

    return posts.filter((p) => {
      /* 1️⃣ KEYWORD */
      if (keywordLower && !p.title?.toLowerCase().includes(keywordLower)) {
        return false;
      }

      /* 2️⃣ PROVINCE – SO SÁNH SAU KHI TRIM */
      if (filterProvince) {
        const postProvince = p.address?.province?.trim();
        if (!postProvince || postProvince !== filterProvince) {
          return false;
        }
      }

      /* 3️⃣ CATEGORY TỪ SEARCH */
      if (categoryIdFromSearch && p.category_id !== categoryIdFromSearch) {
        return false;
      }

      /* 4️⃣ CATEGORY BUTTON */
      if (!categoryIdFromSearch && activeCategory) {
        if (p.category_id !== activeCategory) return false;
      }

      return true;
    });
  }, [posts, q, province, category, activeCategory]);

  /* ===== DEBUG ===== */
  console.log("FILTER province (raw):", province);
  console.log(
    "FILTER province (decoded):",
    province && decodeURIComponent(province)
  );
  console.log("POST province sample:", posts[0]?.address?.province);
  console.log("FILTERED:", filteredPosts.length);

  /* ===== FORMAT ===== */
  const formatPrice = (price) => {
    if (!price) return "";
    if (price >= 1_000_000_000)
      return `${(price / 1_000_000_000).toFixed(1)} tỷ`;
    return `${(price / 1_000_000).toFixed(0)} triệu`;
  };

  const formatDate = (v) =>
    v ? new Date(v.replace(" ", "T")).toLocaleDateString("vi-VN") : "";

  if (loading) return <p style={{ padding: 12 }}>Đang tải dữ liệu…</p>;

  return (
    <section className="sale-slider">
      <div className="sale-slider__head">
        <h3>Tin mua bán mới đăng</h3>

        <div className="sale-filter">
          {CATEGORY_MAP.map((c) => (
            <button
              key={c.id}
              className={`sale-filter__btn ${
                activeCategory === c.id ? "active" : ""
              }`}
              onClick={() =>
                setActiveCategory(activeCategory === c.id ? null : c.id)
              }
              disabled={!!category}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      <div className="sale-slider__row">
        {filteredPosts.length > 0 ? (
          filteredPosts.map((p) => (
            <div
              key={p.id}
              className="sale-card"
              onClick={() => navigate(`/post/${p.id}`)}
            >
              <div className="sale-card__img">
                <img src={getImageUrl(p)} alt={p.title} />
                <div className="sale-badge sale-time">
                  {formatDate(p.created_at)}
                </div>
                <div className="sale-badge sale-photos">
                  <ImageIcon size={14} /> {p.images?.length || 0}
                </div>
              </div>

              <div className="sale-card__body">
                <h4>{p.title}</h4>
                <div className="sale-price">{formatPrice(p.price)}</div>
                <div className="sale-loc">
                  <MapPin size={14} />
                  {p.address?.province}
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="sale-empty">😕 Không có bài đăng phù hợp bộ lọc</div>
        )}
      </div>

      <div className="sale-slider__footer">
        <button onClick={() => navigate("/listing")}>
          Xem thêm tin <ChevronRight size={18} />
        </button>
      </div>
    </section>
  );
}
