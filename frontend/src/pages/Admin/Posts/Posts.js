import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  getAllPosts,
  approvePost,
  rejectPost,
} from "../../../services/AdminPostService";
import "./posts.css";

export default function PostsList() {
  const navigate = useNavigate();

  const [allPosts, setAllPosts] = useState([]);

  const [q, setQ] = useState("");
  const [approvalFilter, setApprovalFilter] = useState(""); // Pending | Approved | Rejected | ""
  const [page, setPage] = useState(1);

  const [updatingId, setUpdatingId] = useState(null);

  const pageSize = 10;
  const fetchSize = 2000;

  /* ================= LABEL ================= */
  const approvalLabel = (st) => {
    if (st === "Pending") return "Chờ duyệt";
    if (st === "Approved") return "Đã duyệt";
    if (st === "Rejected") return "Bị từ chối";
    return st || "—";
  };

  /* ================= AUTH CHECK + FETCH ================= */
  useEffect(() => {
    const token = localStorage.getItem("accessToken");
    const userRaw = localStorage.getItem("currentUser");

    if (!token || !userRaw) {
      alert("Bạn chưa đăng nhập.");
      navigate("/login");
      return;
    }

    try {
      const user = JSON.parse(userRaw);
      const rawRole = user?.role?.name || user?.role || user?.roles?.[0] || "";
      const role = String(rawRole).toUpperCase();

      if (!role.includes("ADMIN")) {
        alert("Bạn không có quyền truy cập trang admin.");
        navigate("/nhatot");
        return;
      }
    } catch {
      navigate("/login");
      return;
    }

    fetchPosts();
    // eslint-disable-next-line
  }, []);

  useEffect(() => {
    setPage(1);
  }, [approvalFilter]);

  /* ================= FETCH POSTS ================= */
  const fetchPosts = async () => {
    try {
      const data = await getAllPosts({
        q,
        page: 1,
        pageSize: fetchSize,
      });

      const results = data?.results || [];
      setAllPosts(results);
      setPage(1);
    } catch (err) {
      console.error("FETCH POSTS ERROR:", err);

      const status = err?.response?.status;
      const detail =
        err?.response?.data?.detail ||
        err?.response?.data?.error ||
        err?.message;

      alert(
        `Lỗi khi tải danh sách bài đăng${
          status ? ` (${status})` : ""
        }: ${detail}`
      );
    }
  };

  /* ================= LOCAL UPDATE ================= */
  const updateLocalApproval = (postId, nextApprovalStatus) => {
    setAllPosts((prev) =>
      prev.map((p) =>
        p.id === postId ? { ...p, approval_status: nextApprovalStatus } : p
      )
    );
  };

  /* ================= APPROVE ================= */
  const handleApprove = async (postId) => {
    if (!window.confirm("Duyệt bài đăng này?")) return;

    try {
      setUpdatingId(postId);
      updateLocalApproval(postId, "Approved");
      await approvePost(postId);
    } catch (err) {
      console.error("APPROVE ERROR:", err);
      fetchPosts();

      const status = err?.response?.status;
      const backendMsg =
        err?.response?.data?.detail ||
        err?.response?.data?.error ||
        err?.response?.data?.message ||
        "";

      let userMsg = "Duyệt bài thất bại.";

      if (status === 401) {
        userMsg = "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.";
        navigate("/login");
      } else if (status === 403) {
        userMsg = "Bạn không có quyền duyệt bài đăng này.";
      } else if (status === 404) {
        userMsg = "Bài đăng không tồn tại hoặc đã bị xóa.";
      } else if (status === 400) {
        userMsg = backendMsg || "Không thể duyệt bài ở trạng thái hiện tại.";
      } else if (status >= 500) {
        userMsg = "Lỗi hệ thống. Vui lòng thử lại sau.";
      } else if (!status) {
        userMsg = "Không thể kết nối tới server.";
      }

      alert(userMsg);
    } finally {
      setUpdatingId(null);
    }
  };

  /* ================= REJECT ================= */
  const handleReject = async (postId) => {
    if (!window.confirm("Từ chối bài đăng này?")) return;

    try {
      setUpdatingId(postId);
      updateLocalApproval(postId, "Rejected");
      await rejectPost(postId);
    } catch (err) {
      console.error("REJECT ERROR:", err);
      fetchPosts();

      const status = err?.response?.status;
      let userMsg = "Từ chối bài thất bại.";

      if (status === 401) {
        userMsg = "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.";
        navigate("/login");
      } else if (status === 403) {
        userMsg = "Bạn không có quyền từ chối bài đăng này.";
      } else if (status === 404) {
        userMsg = "Bài đăng không tồn tại.";
      } else if (status === 400) {
        userMsg = "Không thể từ chối bài ở trạng thái hiện tại.";
      } else if (status >= 500) {
        userMsg = "Lỗi hệ thống. Vui lòng thử lại.";
      }

      alert(userMsg);
    } finally {
      setUpdatingId(null);
    }
  };

  /* ================= FILTER + PAGINATION ================= */
  const filteredPosts = useMemo(() => {
    let arr = Array.isArray(allPosts) ? allPosts : [];
    if (approvalFilter) {
      arr = arr.filter((p) => String(p.approval_status) === approvalFilter);
    }
    return arr;
  }, [allPosts, approvalFilter]);

  const total = filteredPosts.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  const pagePosts = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredPosts.slice(start, start + pageSize);
  }, [filteredPosts, page, pageSize]);

  useEffect(() => {
    if (page > totalPages) setPage(1);
  }, [totalPages, page]);

  /* ================= RENDER ================= */
  return (
    <div className="posts-page">
      <h2>Tất cả tin đăng</h2>

      {/* SEARCH + FILTER */}
      <div className="admin-users-search" style={{ display: "flex", gap: 8 }}>
        <input
          type="text"
          placeholder="Tìm theo tiêu đề..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />

        <select
          value={approvalFilter}
          onChange={(e) => setApprovalFilter(e.target.value)}
        >
          <option value="">Tất cả trạng thái duyệt</option>
          <option value="Pending">Chờ duyệt</option>
          <option value="Approved">Đã duyệt</option>
          <option value="Rejected">Bị từ chối</option>
        </select>

        <button onClick={fetchPosts}>Tìm</button>
      </div>

      {/* TABLE */}
      <table className="post-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Tiêu đề</th>
            <th>Ngày tạo</th>
            <th>Trạng thái duyệt</th>
            <th>Người đăng</th>
            <th>Hành động</th>
          </tr>
        </thead>

        <tbody>
          {pagePosts.length === 0 ? (
            <tr>
              <td colSpan="6">Không có dữ liệu</td>
            </tr>
          ) : (
            pagePosts.map((p) => {
              const isPending = p.approval_status === "Pending";
              const isUpdating = updatingId === p.id;

              return (
                <tr key={p.id}>
                  <td>{p.id}</td>
                  <td>{p.title}</td>
                  <td>
                    {p.created_at
                      ? new Date(p.created_at).toLocaleDateString("vi-VN")
                      : "-"}
                  </td>
                  <td>{approvalLabel(p.approval_status)}</td>
                  <td>{p.owner_is_agent ? "AGENT" : "MEMBER"}</td>
                  <td>
                    {isPending ? (
                      <>
                        <button
                          className="btn-publish"
                          disabled={isUpdating}
                          onClick={() => handleApprove(p.id)}
                        >
                          {isUpdating ? "Đang xử lý..." : "Duyệt"}
                        </button>

                        <button
                          className="btn-archive"
                          disabled={isUpdating}
                          onClick={() => handleReject(p.id)}
                        >
                          {isUpdating ? "Đang xử lý..." : "Từ chối"}
                        </button>
                      </>
                    ) : (
                      <button className="btn-hide" disabled>
                        {approvalLabel(p.approval_status)}
                      </button>
                    )}

                    <Link to={`/admin/posts/${p.id}`} className="btn-view">
                      Xem
                    </Link>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>

      {/* PAGINATION */}
      <div className="admin-users-pagination">
        <button
          disabled={page <= 1}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
        >
          ◀
        </button>

        <span>
          Trang {page} / {totalPages} (Tổng: {total})
        </span>

        <button
          disabled={page >= totalPages}
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
        >
          ▶
        </button>
      </div>
    </div>
  );
}
