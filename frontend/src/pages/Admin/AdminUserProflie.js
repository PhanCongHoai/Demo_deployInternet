import React, { useEffect, useState } from "react";
import axios from "axios";
import "./AdminUserProfile.css";

const API_BASE_URL = process.env.REACT_APP_API_BASE_URL;

export default function AdminUserDetail({ userId, onClose }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) return;
    fetchUser();
    // eslint-disable-next-line
  }, [userId]);

  const fetchUser = async () => {
    try {
      const token = localStorage.getItem("accessToken");

      const res = await axios.get(`${API_BASE_URL}/api/accounts/users`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      // 🔥 LẤY ĐÚNG USER THEO userId
      const foundUser = res.data.find((u) => String(u.id) === String(userId));

      if (!foundUser) {
        onClose();
        return;
      }

      setUser(foundUser);
    } catch (err) {
      console.error(err);
      onClose();
    } finally {
      setLoading(false);
    }
  };

  if (loading || !user) return null;

  const avatarLetter = (user.username || "?").charAt(0).toUpperCase();

  return (
    <>
      {/* BACKDROP TRONG SUỐT – KHÔNG CHE UI */}
      <div className="admin-panel-backdrop" />

      {/* PANEL NHỎ – FLOATING */}
      <div className="admin-user-panel">
        {/* ❌ CLOSE */}
        <button
          className="admin-panel-close"
          onClick={onClose}
          aria-label="Đóng"
        >
          ✕
        </button>

        {/* AVATAR */}
        <div className="admin-avatar small">{avatarLetter}</div>

        {/* USERNAME */}
        <h3 className="admin-username">{user.username}</h3>

        {/* INFO */}
        <div className="admin-info">
          <p>
            <span className="label">ID</span>
            <span>{user.id}</span>
          </p>

          <p>
            <span className="label">Email</span>
            <span>{user.email || "—"}</span>
          </p>

          <p>
            <span className="label">SĐT</span>
            <span>{user.so_dien_thoai || "—"}</span>
          </p>

          <p>
            <span className="label">Địa chỉ</span>
            <span>{user.address || "—"}</span>
          </p>

          <p>
            <span className="label">Giới tính</span>
            <span>
              {user.gioi_tinh
                ? user.gioi_tinh === "nam"
                  ? "Nam"
                  : user.gioi_tinh === "nu"
                  ? "Nữ"
                  : "Khác"
                : "—"}
            </span>
          </p>

          <p>
            <span className="label">Trạng thái</span>
            <span
              className={user.is_active ? "status-active" : "status-blocked"}
            >
              {user.is_active ? "Hoạt động" : "Bị khóa"}
            </span>
          </p>
        </div>
      </div>
    </>
  );
}
