// src/pages/AgentDetail.jsx
import React, { useEffect, useState, useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { MapPin, Star, Phone, Share2 } from "lucide-react";

import Header from "../components/header";
import Footer from "../components/footer";
import "../styles/AgentDetail.css";

import { getAgentById } from "../services/mockAgentService";
import { getAgentReviews } from "../services/mockAgentReviewService";

const MOCK_LISTINGS = [
  {
    id: "lst1",
    title: "Nhà phố 4x16, full nội thất, Nam Sài Gòn",
    price: "7.500.000.000 đ",
    area: "64 m²",
    location: "Quận 7, TP.HCM",
    imageUrl: "/Img/demo/house-1.jpg",
  },
  {
    id: "lst2",
    title: "Nhà hẻm xe hơi, gần Lotte Mart Q7",
    price: "6.200.000.000 đ",
    area: "60 m²",
    location: "Quận 7, TP.HCM",
    imageUrl: "/Img/demo/house-2.jpg",
  },
  {
    id: "lst3",
    title: "Nhà mặt tiền kinh doanh, Tân Bình",
    price: "9.800.000.000 đ",
    area: "72 m²",
    location: "Quận Tân Bình, TP.HCM",
    imageUrl: "/Img/demo/house-3.jpg",
  },
];

function StarRow({ value }) {
  return (
    <div className="agd-star-row">
      {Array.from({ length: 5 }).map((_, idx) => (
        <Star
          key={idx}
          size={14}
          className={idx < value ? "agd-star-filled" : "agd-star-empty"}
        />
      ))}
    </div>
  );
}

/* ====== LẤY PROFILE CỦA MÔI GIỚI TỪ LOCALSTORAGE ======
   - mockUsers: danh sách user
   - match theo: id / userId / ownerId / phone / email
*/
function getProfileFromAgent(agent) {
  if (!agent) return null;

  let users = [];
  try {
    const raw = localStorage.getItem("mockUsers") || "[]";
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) users = parsed;
  } catch {
    users = [];
  }

  // thử match theo id hoặc phone
  const found =
    users.find(
      (u) =>
        u.id === agent.ownerId ||
        u.id === agent.userId ||
        u.userId === agent.ownerId ||
        u.phone === agent.phone ||
        u.phone === agent.ownerPhone
    ) || null;

  // nếu không thấy, có thể agent chính là currentUser
  if (!found) {
    try {
      const current = JSON.parse(localStorage.getItem("currentUser") || "null");
      if (current && (current.id === agent.ownerId || current.phone === agent.phone)) {
        return current;
      }
    } catch {
      // ignore
    }
  }

  return found;
}

export default function AgentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [agent, setAgent] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [ownerProfile, setOwnerProfile] = useState(null); // ⭐ profile từ trang cá nhân

  useEffect(() => {
    getAgentById(id).then((a) => {
      setAgent(a);
      setOwnerProfile(getProfileFromAgent(a));
    });
    getAgentReviews(id).then(setReviews);
  }, [id]);

  // ===== TÍNH ĐIỂM TRUNG BÌNH & SỐ LƯỢNG ĐÁNH GIÁ =====
  const avgRating = useMemo(() => {
    if (!agent) return 0;
    if (!reviews.length) {
      return typeof agent.rating === "number"
        ? agent.rating.toFixed(1)
        : agent.rating || 0;
    }
    const sum = reviews.reduce((acc, r) => acc + (r.rating || 0), 0);
    return (sum / reviews.length).toFixed(1);
  }, [reviews, agent]);

  const ratingCount = useMemo(() => {
    if (reviews.length) return reviews.length;
    return agent?.ratingCount || 0;
  }, [reviews, agent]);

  // 3 đánh giá mới nhất
  const latestReviews = useMemo(() => reviews.slice(0, 3), [reviews]);

  if (!agent) {
    return (
      <div className="nhatot">
        <div className="mk-page">
          <Header />
          <div className="agd-page">
            <p style={{ padding: 24 }}>Đang tải thông tin môi giới...</p>
          </div>
          <Footer />
        </div>
      </div>
    );
  }

  const handleViewAllListings = () => {
    navigate(`/moi-gioi/${agent.id}/tin-dang`);
  };

  const handleViewAllReviews = () => {
    navigate(`/moi-gioi/${agent.id}/danh-gia`);
  };

  const responseRate = agent.responseRate ?? 0;

  // ⭐ LẤY GIỚI THIỆU & KHU VỰC TỪ TRANG CÁ NHÂN (nếu có)
  const introText =
    ownerProfile?.profileIntro?.trim() || agent.desc || "Chưa có giới thiệu";

  const areaChips =
    Array.isArray(ownerProfile?.profileProvinces) &&
    ownerProfile.profileProvinces.length > 0
      ? ownerProfile.profileProvinces
      : agent.area
      ? [agent.area]
      : [];

  return (
    <div className="nhatot">
      <div className="mk-page">
        <Header />

        <div className="agd-page">
          <div className="agd-main">
            {/* ================= HERO ================ */}
            <section className="agd-hero-card">
              <div className="agd-hero-banner">
                <img src={agent.bannerUrl} alt={agent.name} />
              </div>

              <div className="agd-hero-bottom">
                <div className="agd-hero-left">
                  <div className="agd-hero-avatar-wrap">
                    <img
                      src={agent.avatarUrl}
                      alt={agent.name}
                      onError={(e) => {
                        e.target.src =
                          "https://ui-avatars.com/api/?background=fff&color=ff7a00&name=" +
                          encodeURIComponent(agent.name);
                      }}
                    />
                  </div>

                  <div className="agd-hero-info">
                    <div className="agd-hero-name-row">
                      <h1 className="agd-hero-name">{agent.name}</h1>
                      {agent.badge && (
                        <span className="agd-hero-cert-badge">
                          <span className="agd-hero-cert-dot" />
                          {agent.badge}
                        </span>
                      )}
                    </div>

                    <div className="agd-hero-status-row">
                      <span className="agd-status-dot" />
                      <span>Đang hoạt động</span>

                      <span className="agd-dot-sep">•</span>
                      <span>
                        Tỷ lệ phản hồi:{" "}
                        <strong>
                          {Math.round(responseRate * 100) / 100}%
                        </strong>{" "}
                        (trong ~1 phút)
                      </span>

                      <span className="agd-dot-sep">•</span>
                      <span>
                        Người theo dõi:{" "}
                        <button type="button" className="agd-link-inline">
                          {agent.followers}
                        </button>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="agd-hero-actions">
                  <button className="agd-hero-ghost-btn">
                    <Share2 size={16} />
                    Chia sẻ
                  </button>
                  <button className="agd-hero-ghost-btn">+ Theo dõi</button>
                  <button className="agd-hero-chip-btn">Chat</button>

                  <button className="agd-hero-main-btn">
                    <Phone size={18} />
                    Liên hệ
                  </button>
                </div>
              </div>
            </section>

            {/* ================= STATS ================ */}
            <section className="agd-stats-row">
              <div className="agd-stat-card">
                <p className="agd-stat-label">Thời gian hoạt động</p>
                <p className="agd-stat-value">{agent.yearsActive} năm</p>
                <p className="agd-stat-sub">Tính từ tin đăng đầu tiên</p>
              </div>

              <div className="agd-stat-card">
                <p className="agd-stat-label">Tin hiện có</p>
                <p className="agd-stat-value">{agent.postsCount} tin</p>
                <button
                  className="agd-stat-link"
                  onClick={handleViewAllListings}
                >
                  Xem tất cả
                </button>
              </div>

              <div className="agd-stat-card">
                <p className="agd-stat-label">Đánh giá</p>
                <p className="agd-stat-value">
                  {avgRating}
                  <Star size={18} className="agd-stat-star-icon" />
                </p>
                <p className="agd-stat-sub">{ratingCount} đánh giá</p>
              </div>
            </section>

            {/* ================= MAIN LAYOUT 2 CỘT ================ */}
            <section className="agd-layout">
              {/* LEFT COLUMN */}
              <div className="agd-left-col">
                {/* Giới thiệu */}
                <div className="agd-card">
                  <h2 className="agd-section-title">Giới thiệu</h2>
                  <div className="agd-about-text">
                    <p>- {introText}</p>
                  </div>
                </div>

                {/* Khu vực hoạt động */}
                <div className="agd-card">
                  <h2 className="agd-section-title">Khu vực hoạt động</h2>
                  <div className="agd-area-block">
                    <MapPin size={18} />
                    <div>
                      {areaChips.length === 0 ? (
                        <p>Chưa cập nhật</p>
                      ) : (
                        areaChips.map((area) => (
                          <p key={area}>{area}</p>
                        ))
                      )}
                    </div>
                  </div>
                </div>

                {/* Tin đăng */}
                <div className="agd-card">
                  <div className="agd-card-header">
                    <h2 className="agd-section-title">
                      Tất cả tin đăng ({agent.postsCount})
                    </h2>
                  </div>

                  <div className="agd-listings-grid">
                    {MOCK_LISTINGS.map((lst) => (
                      <div key={lst.id} className="agd-listing-card">
                        <div className="agd-listing-img-wrap">
                          <img src={lst.imageUrl} alt={lst.title} />
                        </div>
                        <h3 className="agd-listing-title">{lst.title}</h3>
                        <p className="agd-listing-price">{lst.price}</p>
                        <p className="agd-listing-meta">
                          {lst.area} • {lst.location}
                        </p>
                      </div>
                    ))}
                  </div>

                  <button
                    className="agd-outline-pill-btn agd-outline-pill-full"
                    onClick={handleViewAllListings}
                  >
                    Xem tất cả tin đăng
                  </button>
                </div>
              </div>

              {/* RIGHT COLUMN – REVIEW */}
              <aside className="agd-right-col">
                <div className="agd-card">
                  <div className="agd-card-header">
                    <h2 className="agd-section-title">
                      Đánh giá từ khách hàng ({ratingCount})
                    </h2>

                    <div className="agd-rating-summary">
                      <span className="agd-rating-score-main">
                        {avgRating}
                      </span>
                      <Star size={18} className="agd-stat-star-icon" />
                      <span className="agd-rating-count-main">
                        ({ratingCount} đánh giá)
                      </span>
                    </div>
                  </div>

                  <div className="agd-review-list">
                    {latestReviews.map((rv) => (
                      <div key={rv.id} className="agd-review-item">
                        <div className="agd-review-header">
                          <div className="agd-review-avatar">
                            {rv.name.charAt(0).toUpperCase()}
                          </div>

                          <div className="agd-review-head-text">
                            <div className="agd-review-name">{rv.name}</div>
                            <div className="agd-review-meta-row">
                              <StarRow value={rv.rating} />
                              <span className="agd-review-time">
                                {rv.timeAgo}
                              </span>
                            </div>
                          </div>
                        </div>

                        <p className="agd-review-content">{rv.content}</p>

                        {rv.tags && rv.tags.length > 0 && (
                          <div className="agd-review-tags">
                            {rv.tags.map((tag, idx) => (
                              <span key={idx} className="agd-tag-pill">
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}

                    {latestReviews.length === 0 && (
                      <p className="agd-review-empty">
                        Chưa có đánh giá nào cho môi giới này.
                      </p>
                    )}
                  </div>

                  <button
                    className="agd-outline-pill-btn agd-outline-pill-full"
                    onClick={handleViewAllReviews}
                  >
                    Xem tất cả đánh giá ({ratingCount})
                  </button>
                </div>
              </aside>
            </section>
          </div>
        </div>

        <Footer />
      </div>
    </div>
  );
}
