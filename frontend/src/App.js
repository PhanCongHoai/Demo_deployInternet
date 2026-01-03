import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

// ===== USER PAGES =====
import Home from "./pages/Home";
import HomeNhaTot from "./pages/HomeNhaTot";
import Login from "./pages/Login";
import RegisterNewAccount from "./pages/RegisterNewAccount";
import ForgotPassword from "./pages/ForgotPassword";
import Favorite from "./pages/Favorite";
import PostCreate from "./pages/PostCreate";
import PostDetail from "./pages/PostDetail";
import MyPosts from "./pages/MyPosts";
import ProfileEdit from "./pages/ProfileEdit";
import Messages from "./pages/Messages";
import ListingPage from "./pages/ListingPage";
import History from "./pages/History";
import ProfilePage from "./pages/ProfilePage";

// ===== ADMIN LAYOUT + PAGES =====
import LayoutAdmin from "./components/Admin/Layout/LayoutAdmin";
import Dashboard from "./pages/Admin/Dashboard";
import Users from "./pages/Admin/User";
import AdminUserProfile from "./pages/Admin/AdminUserProflie";
import Category from "./pages/Admin/Posts/category";
import Posts from "./pages/Admin/Posts/Posts";
import AdminPostDetail from "./pages/Admin/Posts/AdminPostDetail"; // 👈 THÊM
import ChatbotWidget from "./components/ChatBotWidget";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* ===================== ADMIN ROUTES ===================== */}
        <Route path="/admin" element={<LayoutAdmin />}>
          <Route path="dashboard" element={<Dashboard />} />

          {/* USERS */}
          <Route path="users" element={<Users />} />
          <Route path="users/:id" element={<AdminUserProfile />} />

          {/* POSTS */}
          <Route path="posts" element={<Posts />} />
          <Route path="posts/:id" element={<AdminPostDetail />} />

          {/* CATEGORY */}
          <Route path="category" element={<Category />} />
        </Route>

        {/* ===================== USER ROUTES ===================== */}
        <Route path="/" element={<Home />} />
        <Route path="/nhatot" element={<HomeNhaTot />} />
        <Route path="/login" element={<Login />} />
        <Route
          path="/reset-password"
          element={
            <Navigate
              to={`/forgot-password${window.location.search}`}
              replace
            />
          }
        />
        <Route path="/register-new" element={<RegisterNewAccount />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/yeu-thich" element={<Favorite />} />
        <Route path="/dang-tin" element={<PostCreate />} />
        <Route path="/post/:id" element={<PostDetail />} />
        <Route path="/chinh-sua-trang-ca-nhan" element={<ProfileEdit />} />
        <Route path="/quan-ly-tin" element={<MyPosts />} />
        <Route path="/tin-nhan" element={<Messages />} />
        <Route path="/listing" element={<ListingPage />} />
        <Route path="/lich-su-xem" element={<History />} />
      </Routes>
      {/* ✅ đặt ở đây để hiện mọi trang */}
      <ChatbotWidget />
    </BrowserRouter>
  );
}
