import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getAllUsers } from "../../services/adminListUserService";
import AdminUserDetail from "./AdminUserProflie";
import "./adminListUser.css";

export default function AdminUsers() {
  const navigate = useNavigate();

  const [users, setUsers] = useState([]);
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  // ✅ STATE ĐIỀU KHIỂN PANEL (PHẢI Ở TRONG COMPONENT)
  const [selectedUserId, setSelectedUserId] = useState(null);

  const pageSize = 10;

  /* ================= KIỂM TRA TOKEN + ROLE ================= */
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

    fetchUsers();
    // eslint-disable-next-line
  }, [page]);

  /* ================= FETCH USER LIST ================= */
  const fetchUsers = async () => {
    try {
      const res = await getAllUsers({
        q,
        page,
        pageSize,
      });

      setUsers(res.data.results || res.data || []);
      setTotal(res.data.count || res.data.length || 0);
    } catch (err) {
      console.error(err);
      alert("Lỗi khi tải danh sách người dùng");
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  /* ================= ACTIONS ================= */
  const handleViewUser = (userId) => {
    setSelectedUserId(userId); // ✅ KHÔNG navigate
  };

  const handleEditUser = (userId) => {
    navigate(`/admin/users/${userId}/edit`);
  };

  return (
    <div className="admin-users-page">
      <h2>Quản lý người dùng</h2>

      {/* SEARCH */}
      <div className="admin-users-search">
        <input
          type="text"
          placeholder="Tìm username hoặc email..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <button
          onClick={() => {
            setPage(1);
            fetchUsers();
          }}
        >
          Tìm
        </button>
      </div>

      {/* TABLE */}
      <table className="admin-users-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Username</th>
            <th>Email</th>
            <th>Hành động</th>
          </tr>
        </thead>

        <tbody>
          {users.length === 0 ? (
            <tr>
              <td colSpan="4">Không có dữ liệu</td>
            </tr>
          ) : (
            users.map((u) => (
              <tr key={u.id}>
                <td>{u.id}</td>
                <td>{u.username}</td>
                <td>{u.email}</td>
                <td>
                  <button
                    className="btn-view"
                    onClick={() => handleViewUser(u.id)}
                  >
                    Xem
                  </button>

                  <button
                    className="btn-edit"
                    onClick={() => handleEditUser(u.id)}
                  >
                    Sửa
                  </button>
                </td>
              </tr>
            ))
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
          Trang {page} / {totalPages}
        </span>

        <button
          disabled={page >= totalPages}
          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
        >
          ▶
        </button>
      </div>

      {/* ================= PANEL CHI TIẾT USER (CHỒNG LÊN) ================= */}
      {selectedUserId && (
        <AdminUserDetail
          userId={selectedUserId}
          onClose={() => setSelectedUserId(null)}
        />
      )}
    </div>
  );
}
