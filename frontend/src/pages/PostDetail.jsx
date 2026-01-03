// src/pages/PostDetail.jsx
import React, { useState, useEffect } from "react";
import { useParams, useLocation } from "react-router-dom";
import {
  MessageCircle,
  Phone,
  MapPin,
  Home,
  Ruler,
  BedDouble,
  Bath,
} from "lucide-react";

import "../styles/PostDetail.css";
import NhatotHeader from "../components/header";
import Footer from "../components/footer";

/* ================= FORMAT GIÁ ================= */
function formatPrice(v) {
  if (v == null || v === "") return "Thỏa thuận";
  const num = Number(v);
  if (!Number.isFinite(num)) return "Thỏa thuận";

  if (num >= 1_000_000_000)
    return (num / 1_000_000_000).toFixed(2).replace(/\.00$/, "") + " tỷ";
  if (num >= 1_000_000) return (num / 1_000_000).toFixed(0) + " triệu";
  return num.toLocaleString("vi-VN") + " đ";
}

/* ================= FORMAT ĐỊA CHỈ ================= */
function formatAddress(address) {
  if (!address) return "";
  if (typeof address === "object") return address.full || "";
  if (typeof address === "string") return address;
  return "";
}

/* ================= NORMALIZE IMAGE ================= */
function normalizeMedia(post) {
  if (Array.isArray(post?.images) && post.images.length > 0) {
    return post.images.map((img, idx) => ({
      id: img.id ?? idx,
      src: img.image_url,
    }));
  }
  return [];
}

/* ================= COMPONENT ================= */
export default function PostDetail() {
  const { id } = useParams();
  const locationHook = useLocation();

  const itemFromState = locationHook.state?.item || null;

  const [postFromApi, setPostFromApi] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const [showPhone, setShowPhone] = useState(false);

  /* ===== FETCH ===== */
  useEffect(() => {
    if (itemFromState) {
      setLoading(false);
      return;
    }

    fetch(`http://localhost:8000/api/listings/posts/${id}`)
      .then((res) => res.json())
      .then((data) => {
        setPostFromApi(data);
        setLoading(false);
      })
      .catch(() => {
        setPostFromApi(null);
        setLoading(false);
      });
  }, [id, itemFromState]);

  const rawPost = itemFromState || postFromApi;

  const post = rawPost
    ? {
        ...rawPost,
        landArea: rawPost.area,
        price: rawPost.price,
        bed: rawPost.details?.bedrooms,
        bath: rawPost.details?.bathrooms,
        direction: rawPost.details?.direction,
        address: rawPost.address,
      }
    : null;

  if (loading) {
    return (
      <div className="pd-page nhatot">
        <NhatotHeader />
        <div className="pd-container">Đang tải dữ liệu…</div>
        <Footer />
      </div>
    );
  }

  if (!post) {
    return (
      <div className="pd-page nhatot">
        <NhatotHeader />
        <div className="pd-container">Không tìm thấy tin đăng.</div>
        <Footer />
      </div>
    );
  }

  const mediaList = normalizeMedia(post);
  const activeImage = mediaList[activeIndex] || null;

  const descriptionLines =
    typeof post.description === "string"
      ? post.description.split(/\r?\n/).filter(Boolean)
      : [];

  const priceText = formatPrice(post.price);
  const pricePerM2Text =
    post.price && post.landArea
      ? `${(post.price / post.landArea / 1_000_000).toFixed(2)} triệu/m²`
      : "";

  const sellerPhone = post.seller?.phone || "0333221234";

  return (
    <div className="pd-page nhatot">
      <NhatotHeader />

      <div className="pd-container">
        {/* ================= LEFT ================= */}
        <div className="pd-left">
          {/* ================= GALLERY ================= */}
          <div className="pd-gallery">
            <div className="pd-gallery-main">
              {mediaList.length > 0 ? (
                <img
                  key={activeImage?.src}
                  src={activeImage?.src}
                  alt={post.title}
                  className="pd-main-media"
                  loading="lazy"
                  decoding="async"
                  onError={(e) => {
                    e.currentTarget.src = "/no-image.png";
                  }}
                />
              ) : (
                <div className="pd-no-image">Không có hình ảnh</div>
              )}

              {mediaList.length > 1 && (
                <>
                  <button
                    className="pd-gallery-arrow pd-gallery-arrow--left"
                    onClick={() =>
                      setActiveIndex(
                        activeIndex === 0
                          ? mediaList.length - 1
                          : activeIndex - 1
                      )
                    }
                  >
                    ‹
                  </button>
                  <button
                    className="pd-gallery-arrow pd-gallery-arrow--right"
                    onClick={() =>
                      setActiveIndex(
                        activeIndex === mediaList.length - 1
                          ? 0
                          : activeIndex + 1
                      )
                    }
                  >
                    ›
                  </button>
                </>
              )}
            </div>
          </div>

          {/* ================= HEADER ================= */}
          <section className="pd-card">
            <h1 className="pd-title">{post.title}</h1>
            <div className="pd-price">{priceText}</div>
            {pricePerM2Text && (
              <div className="pd-price-sub">{pricePerM2Text}</div>
            )}

            <div className="pd-tags-row">
              {post.landArea && (
                <div className="pd-tag">
                  <Ruler size={16} /> {post.landArea} m²
                </div>
              )}
              {post.bed && (
                <div className="pd-tag">
                  <BedDouble size={16} /> {post.bed} PN
                </div>
              )}
              {post.bath && (
                <div className="pd-tag">
                  <Bath size={16} /> {post.bath} WC
                </div>
              )}
              {post.direction && (
                <div className="pd-tag">
                  <Home size={16} /> Hướng {post.direction}
                </div>
              )}
            </div>

            {post.address && (
              <div className="pd-address">
                <MapPin size={16} />
                {formatAddress(post.address)}
              </div>
            )}
          </section>

          {/* ================= DESCRIPTION ================= */}
          <section className="pd-card">
            <h2 className="pd-section-title">Mô tả chi tiết</h2>
            <div className="pd-desc">
              {descriptionLines.length > 0
                ? descriptionLines.map((l, i) => <p key={i}>• {l}</p>)
                : "Chưa có mô tả chi tiết."}
            </div>
          </section>
        </div>

        {/* ================= RIGHT ================= */}
        <aside className="pd-right">
          <div className="pd-seller-card">
            <div className="pd-seller-header">
              <div className="pd-seller-avatar">T</div>
              <div>
                <div className="pd-seller-name">Tuấn Duy BDS</div>
                <div className="pd-seller-role">Môi Giới</div>
              </div>
            </div>

            <div className="pd-seller-status">
              <span className="dot" /> Đang hoạt động • Phản hồi ---
            </div>

            <div className="pd-seller-stats">
              <span>📄 5 tin đăng</span>
              <span>⏱ 2 tháng trên Nhà Tốt</span>
            </div>

            <div className="pd-seller-actions">
              <button className="pd-btn pd-btn-outline">
                <MessageCircle size={18} /> Chat
              </button>

              <button
                className="pd-btn pd-btn-primary"
                onClick={() => {
                  if (!showPhone) {
                    setShowPhone(true);
                  } else {
                    window.location.href = `tel:${sellerPhone}`;
                  }
                }}
              >
                <Phone size={18} />
                {showPhone
                  ? `Gọi ${sellerPhone.replace(
                      /(\d{4})(\d{3})(\d+)/,
                      "$1 $2 $3"
                    )}`
                  : `Hiện số ${sellerPhone.slice(0, 6)} ***`}
              </button>
            </div>

            <div className="pd-quick-chat">
              <span>Chat nhanh:</span>
              <button>Căn hộ này còn không ạ?</button>
              <button>Thời hạn thuê tối đa?</button>
            </div>
          </div>
        </aside>
      </div>

      <Footer />
    </div>
  );
}
