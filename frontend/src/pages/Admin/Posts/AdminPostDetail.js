import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import "./AdminPostDetail.css";

export default function AdminPostDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPost();
    // eslint-disable-next-line
  }, [id]);

  const fetchPost = async () => {
    try {
      const token = localStorage.getItem("accessToken");

      const res = await axios.get("http://localhost:8000/api/listings/posts", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      // ✅ FIX QUAN TRỌNG: xử lý cả array & pagination
      const list = Array.isArray(res.data) ? res.data : res.data.results || [];

      const foundPost = list.find((p) => String(p.id) === String(id));

      if (!foundPost) {
        alert("Không tìm thấy bài đăng");
        navigate("/admin/posts");
        return;
      }

      setPost(foundPost);
    } catch (err) {
      console.error("FETCH POST ERROR:", err);
      alert("Không lấy được thông tin bài đăng");
      navigate("/admin/posts");
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="admin-user-loading">Đang tải...</div>;
  if (!post) return null;

  const avatarLetter = (post.title || "?").charAt(0).toUpperCase();

  return (
    <div className="admin-user-detail-page">
      <div className="admin-user-card">
        {/* AVATAR */}
        <div className="admin-avatar">{avatarLetter}</div>

        {/* TITLE */}
        <h2 className="admin-username">{post.title}</h2>

        {/* INFO */}
        <div className="admin-info">
          <p>
            <span className="label">ID bài đăng:</span>
            <span>{post.id}</span>
          </p>

          <p>
            <span className="label">Giá:</span>
            <span>
              {post.price
                ? Number(post.price).toLocaleString("vi-VN") + " đ"
                : "—"}
            </span>
          </p>

          <p>
            <span className="label">Diện tích:</span>
            <span>{post.area || "—"} m²</span>
          </p>

          <p>
            <span className="label">Ngày tạo:</span>
            <span>
              {post.created_at
                ? new Date(post.created_at).toLocaleDateString("vi-VN")
                : "—"}
            </span>
          </p>

          <p>
            <span className="label">Trạng thái duyệt:</span>
            <span className="verified">{post.approval_status}</span>
          </p>

          <p>
            <span className="label">Trạng thái hiển thị:</span>
            <span>{post.post_status}</span>
          </p>

          <p>
            <span className="label">Người đăng:</span>
            <span>{post.owner_is_agent ? "Môi giới" : "Cá nhân"}</span>
          </p>

          <p>
            <span className="label">Loại BĐS:</span>
            <span>#{post.category_id}</span>
          </p>

          <p>
            <span className="label">Loại tin:</span>
            <span>#{post.post_type_id}</span>
          </p>
        </div>

        <button
          className="admin-edit-btn"
          onClick={() => navigate("/admin/posts")}
        >
          ← Quay lại danh sách
        </button>
      </div>
    </div>
  );
}
