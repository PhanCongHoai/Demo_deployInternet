import React, { useState, useEffect } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { Heart, MessageCircle, Bell, User } from "lucide-react";
import "../styles/header.css";
import AccountModal from "./AccountModal";
import NotificationModal from "./NotificationModal";

/* ===== ĐỌC USER TỪ LOCAL STORAGE ===== */
function getHeaderUserInfo() {
  const accessToken =
    localStorage.getItem("accessToken") || localStorage.getItem("token");

  const isLoggedIn = !!accessToken;

  let currentUser = null;
  try {
    currentUser = JSON.parse(localStorage.getItem("currentUser") || "null");
  } catch {
    currentUser = null;
  }

  // ✅ CHỈ DÙNG USERNAME
  const displayName = (
    currentUser?.username ||
    currentUser?.full_name ||
    currentUser?.email ||
    ""
  ).trim();

  const avatarUrl =
    currentUser?.anh_dai_dien?.trim() || currentUser?.avatarUrl?.trim() || "";

  return { isLoggedIn, displayName, avatarUrl };
}

export default function NhatotHeader() {
  const navigate = useNavigate();

  /* =================================================
     🔥 FIX QUAN TRỌNG NHẤT
     ĐỌC LOCALSTORAGE NGAY LÚC RENDER ĐẦU
  ================================================= */
  const [userInfo, setUserInfo] = useState(() => getHeaderUserInfo());

  const { isLoggedIn, displayName, avatarUrl } = userInfo;

  const initial = displayName ? displayName.charAt(0).toUpperCase() : "?";

  /* ===== MODAL ===== */
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [isAccModalOpen, setIsAccModalOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);

  /* =================================================
     🔥 CHỈ ĐỂ SYNC KHI CÓ THAY ĐỔI SAU ĐÓ (LOGOUT, UPDATE)
  ================================================= */
  useEffect(() => {
    const syncUser = () => {
      setUserInfo(getHeaderUserInfo());
    };

    window.addEventListener("profile-changed", syncUser);
    window.addEventListener("storage", syncUser);

    return () => {
      window.removeEventListener("profile-changed", syncUser);
      window.removeEventListener("storage", syncUser);
    };
  }, []);

  /* ===== REQUIRE LOGIN ===== */
  const requireLogin = (callback) => {
    if (!isLoggedIn) {
      setShowLoginModal(true);
      return;
    }
    callback();
  };

  return (
    <>
      {/* ===== HEADER ===== */}
      <header className="mk-header-fixed" role="banner">
        <div className="mk-container mk-header-row">
          {/* LEFT */}
          <div className="mk-left mk-left-edge">
            <NavLink to="/nhatot" className="mk-logo">
              <img src="/Img/logo.png" alt="Nhà Tốt" className="mk-logo-img" />
            </NavLink>
          </div>

          {/* RIGHT */}
          <div className="mk-right mk-right-edge">
            <button
              className="mk-icon-pill"
              onClick={() => requireLogin(() => navigate("/yeu-thich"))}
            >
              <Heart />
            </button>

            <button
              className="mk-icon-pill"
              onClick={() => requireLogin(() => navigate("/tin-nhan"))}
            >
              <MessageCircle />
            </button>

            <button
              className="mk-icon-pill mk-bell"
              onClick={() => requireLogin(() => setIsNotifOpen(true))}
            >
              <Bell />
              <span className="mk-badge-count">3</span>
            </button>

            <button
              className="mk-chip"
              onClick={() => requireLogin(() => navigate("/quan-ly-tin"))}
            >
              Quản lý tin
            </button>

            <button
              className="mk-chip mk-post"
              onClick={() => requireLogin(() => navigate("/dang-tin"))}
            >
              Đăng tin
            </button>

            {/* ===== AVATAR / LOGO CÁ NHÂN ===== */}
            <button
              className="mk-avatar"
              onClick={() =>
                isLoggedIn ? setIsAccModalOpen(true) : setShowLoginModal(true)
              }
            >
              {!isLoggedIn ? (
                <User size={20} />
              ) : avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={displayName}
                  className="mk-avatar-img"
                />
              ) : (
                <span className="mk-avatar-initial">{initial}</span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* ===== ACCOUNT MODAL ===== */}
      <AccountModal
        open={isAccModalOpen}
        onClose={() => setIsAccModalOpen(false)}
        isLoggedIn={isLoggedIn}
        userName={displayName}
        userAvatar={avatarUrl}
      />

      {/* ===== LOGIN MODAL ===== */}
      {showLoginModal && (
        <div className="login-modal-backdrop">
          <div className="login-modal">
            <h3>Đăng nhập để tiếp tục</h3>
            <p>Bạn cần đăng nhập để sử dụng chức năng này.</p>
            <div className="login-modal-actions">
              <button
                className="btn-primary"
                onClick={() => {
                  setShowLoginModal(false);
                  navigate("/login");
                }}
              >
                Đăng nhập
              </button>
              <button
                className="btn-ghost"
                onClick={() => setShowLoginModal(false)}
              >
                Để sau
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===== NOTIFICATION MODAL ===== */}
      <NotificationModal
        open={isNotifOpen}
        onClose={() => setIsNotifOpen(false)}
      />
    </>
  );
}
