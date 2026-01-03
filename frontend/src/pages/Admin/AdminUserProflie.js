import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import "./AdminUserProfile.css";

export default function AdminUserDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchUser();
    // eslint-disable-next-line
  }, [id]);

  const fetchUser = async () => {
    try {
      const token = localStorage.getItem("accessToken");

      // 🔥 API trả về DANH SÁCH
      const res = await axios.get("http://localhost:8000/api/accounts/users", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      // 🔥 LỌC USER THEO ID
      const foundUser = res.data.find((u) => String(u.id) === String(id));

      if (!foundUser) {
        alert("Không tìm thấy tài khoản");
        navigate("/admin/users");
        return;
      }

      setUser(foundUser);
    } catch (err) {
      console.error(err);
      alert("Không lấy được thông tin tài khoản");
      navigate("/admin/users");
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="admin-user-loading">Đang tải...</div>;
  if (!user) return null;

  const avatarLetter = (user.username || "?").charAt(0).toUpperCase();

  return (
    <div className="admin-user-detail-page">
      <div className="admin-user-card">
        {/* AVATAR */}
        <div className="admin-avatar">{avatarLetter}</div>

        {/* NAME */}
        <h2 className="admin-username">{user.username}</h2>

        {/* INFO */}
        <div className="admin-info">
          <p>
            <span className="label">Username:</span>
            <span>{user.username}</span>
          </p>

          <p>
            <span className="label">Email:</span>
            <span>{user.email || "Chưa cung cấp"}</span>
          </p>

          <p>
            <span className="label">Số điện thoại:</span>
            <span>{user.so_dien_thoai || "Chưa cung cấp"}</span>
          </p>

          <p>
            <span className="label">Đã tham gia:</span>
            <span>
              {user.date_joined
                ? new Date(user.date_joined).toLocaleDateString("vi-VN")
                : "—"}
            </span>
          </p>

          <p>
            <span className="label">Trạng thái:</span>
            <span className="verified">
              {user.is_active ? "Hoạt động" : "Bị khóa"}
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}
