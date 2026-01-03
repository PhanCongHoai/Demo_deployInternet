import { Link, useLocation } from "react-router-dom";
import "./Sidebar.css";

export default function Sidebar() {
  const { pathname } = useLocation();

  return (
    <div className="sidebar">
      <h2 className="logo">ADMIN</h2>

      <ul>
        <li className={pathname === "/admin/dashboard" ? "active" : ""}>
          <Link to="/admin/dashboard">Dashboard</Link>
        </li>

        <li className={pathname.startsWith("/admin/users") ? "active" : ""}>
          <Link to="/admin/users">Quản lý User</Link>
        </li>

        <li className={pathname.startsWith("/admin/posts") ? "active" : ""}>
          <Link to="/admin/posts">Quản lý Bài đăng</Link>
        </li>

        <li
          className={pathname.startsWith("/admin/categories") ? "active" : ""}
        >
          <Link to="/admin/category">Quản lý Category</Link>
        </li>
      </ul>
    </div>
  );
}
