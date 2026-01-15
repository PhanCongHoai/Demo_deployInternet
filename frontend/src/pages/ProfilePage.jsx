import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import "../styles/ProfilePage.css";
import NhatotHeader from "../components/header";

import { CalendarDays, ShieldCheck, MapPin, User, Mail } from "lucide-react";

const JOIN_KEY = "profile_join_date";
const API_BASE_URL = process.env.REACT_APP_API_BASE_URL;

function getJoinDate() {
  let join = localStorage.getItem(JOIN_KEY);
  if (!join) {
    join = new Date().toISOString();
    localStorage.setItem(JOIN_KEY, join);
  }
  return new Date(join);
}

function formatJoinDuration(joinDate) {
  const now = new Date();
  const days = Math.max(
    0,
    Math.floor((now - joinDate) / (1000 * 60 * 60 * 24))
  );
  const months = Math.floor(days / 30);
  const remain = days % 30;

  if (months === 0) return `${days} ngày`;
  return `${months} tháng ${remain} ngày`;
}

export default function ProfilePage() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [joinDate] = useState(getJoinDate);

  useEffect(() => {
    const token = localStorage.getItem("accessToken");

    if (!token) {
      navigate("/login", { replace: true });
      return;
    }

    axios
      .get(`${API_BASE_URL}/api/accounts/profile`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      .then((res) => {
        setUser(res.data);
        localStorage.setItem("currentUser", JSON.stringify(res.data));
        window.dispatchEvent(new Event("profile-changed"));
      })
      .catch(() => navigate("/login", { replace: true }))
      .finally(() => setLoading(false));
  }, [navigate]);

  if (loading) {
    return (
      <div className="nhatot">
        <NhatotHeader />
        <main className="profile-main">
          <p className="profile-loading">Đang tải thông tin...</p>
        </main>
      </div>
    );
  }

  if (!user) return null;

  const displayName = user.username || "Người dùng";
  const initialChar = displayName.charAt(0).toUpperCase();

  const hasPhone = !!user.so_dien_thoai;
  const hasEmail = !!user.email;

  return (
    <div className="nhatot">
      <NhatotHeader />

      <main className="profile-main">
        <div className="profile-container">
          <section className="profile-card">
            {/* ===== CLOSE BUTTON ===== */}
            <button
              className="profile-close-btn"
              type="button"
              onClick={() => navigate(-1)}
              aria-label="Đóng"
            >
              ✕
            </button>

            {/* ===== AVATAR ===== */}
            <div className="profile-avatar-wrap">
              {user.anh_dai_dien ? (
                <img
                  src={user.anh_dai_dien}
                  alt={displayName}
                  className="profile-avatar-img"
                />
              ) : (
                <div className="profile-avatar-fallback">{initialChar}</div>
              )}
            </div>

            {/* ===== BODY ===== */}
            <div className="profile-body">
              <h1 className="profile-name">{displayName}</h1>

              <p className="profile-bio">
                {user.bio || "Chưa có thông tin giới thiệu."}
              </p>

              <div className="profile-row">
                <User size={16} />
                <span>
                  Username: <strong>{user.username}</strong>
                </span>
              </div>

              <div className="profile-row">
                <Mail size={16} />
                <span>
                  Email: <strong>{user.email}</strong>
                </span>
              </div>

              <div className="profile-row">
                <CalendarDays size={16} />
                <span>
                  Đã tham gia: <strong>{formatJoinDuration(joinDate)}</strong>
                </span>
              </div>

              {(hasPhone || hasEmail) && (
                <div className="profile-row">
                  <ShieldCheck size={16} />
                  <span>
                    Đã xác thực:
                    {hasEmail && <span className="profile-badge">Email</span>}
                    {hasPhone && <span className="profile-badge">SĐT</span>}
                  </span>
                </div>
              )}

              <div className="profile-row">
                <MapPin size={16} />
                <span>
                  Địa chỉ: <strong>{user.address || "Chưa cung cấp"}</strong>
                </span>
              </div>

              <button
                className="profile-edit-btn"
                type="button"
                onClick={() => navigate("/chinh-sua-trang-ca-nhan")}
              >
                Chỉnh sửa trang cá nhân
              </button>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
