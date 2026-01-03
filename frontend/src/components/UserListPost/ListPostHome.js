import React, { useEffect, useMemo, useState } from "react";
import { MapPin, Image as ImageIcon, ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import "./ListPost.css";

/* ===== CATEGORY LIST (MAP ĐÚNG DB) ===== */
const CATEGORY_LIST = [
  { id: 1, name: "Căn hộ/Chung cư" },
  { id: 2, name: "Nhà riêng" },
  { id: 3, name: "Phòng trọ" },
  { id: 4, name: "Đất nền" },
  { id: 5, name: "Văn phòng" },
  { id: 6, name: "Mặt bằng kinh doanh" },
];

/* ===== IMAGE HELPER ===== */
const getImageUrl = (post) => {
  if (!post?.images || post.images.length === 0) {
    return "/Img/no-image.jpg";
  }
  const url = post.images[0]?.image_url;
  return url && url.startsWith("http") ? url : "/Img/no-image.jpg";
};

export default function SalePostSlider() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeCategoryId, setActiveCategoryId] = useState(null);

  const navigate = useNavigate();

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
     FILTER THEO CATEGORY_ID
  ===================================================== */
  const filteredPosts = useMemo(() => {
    if (!activeCategoryId) return posts;
    return posts.filter((p) => p.category_id === activeCategoryId);
  }, [posts, activeCategoryId]);

  /* ===== FORMAT ===== */
  const formatPrice = (price) => {
    if (!price) return "";
    if (price >= 1_000_000_000)
      return `${(price / 1_000_000_000).toFixed(1)} tỷ`;
    return `${(price / 1_000_000).toFixed(0)} triệu`;
  };

  const formatDate = (v) =>
    v ? new Date(v.replace(" ", "T")).toLocaleDateString("vi-VN") : "";

  if (loading) {
    return <p style={{ padding: 12 }}>Đang tải dữ liệu…</p>;
  }

  return (
    <section className="sale-slider">
      {/* ===== HEADER ===== */}
      <div className="sale-slider__head">
        <h3>Tin bất động sản mới đăng</h3>
      </div>

      {/* ===== CATEGORY FILTER ===== */}
      <div className="sale-filter">
        {CATEGORY_LIST.map((c) => (
          <button
            key={c.id}
            className={`sale-filter__btn ${
              activeCategoryId === c.id ? "active" : ""
            }`}
            onClick={() =>
              setActiveCategoryId(activeCategoryId === c.id ? null : c.id)
            }
          >
            {c.name}
          </button>
        ))}
      </div>

      {/* ===== LIST ===== */}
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
          <div className="sale-empty">
            😕 Không có bài đăng thuộc danh mục này
          </div>
        )}
      </div>

      {/* ===== FOOTER ===== */}
      <div className="sale-slider__footer">
        <button onClick={() => navigate("/listing")}>
          Xem thêm tin <ChevronRight size={18} />
        </button>
      </div>
    </section>
  );
}
