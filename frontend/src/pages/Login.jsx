// src/pages/Login.jsx
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/Login.css";
import "../styles/LoginPassword.css"; // dùng modal + style quên MK

import LoginHeader from "../components/LoginHeader";
import LoginFooter from "../components/LoginFooter";

import { useAuth } from "../context/AuthContext";

/* ================================
   API BASE
================================ */
const API_BASE = process.env.REACT_APP_API_BASE_URL || "";
const apiUrl = (path) => (API_BASE ? `${API_BASE}${path}` : path);

/* ================================
   HELPER
================================ */
function isValidEmail(email) {
  const v = (email || "").trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
}

/* ================================
   LOGIN BODY
================================ */
function buildLoginBody(identifier, password) {
  const raw = (identifier || "").trim();
  const pwd = password || "";

  const cleanedPhone = raw.replace(/\s+/g, "");
  const isPhone = /^\+?\d{8,15}$/.test(cleanedPhone);

  if (raw.includes("@")) return { email: raw, password: pwd };
  if (isPhone) return { phone: cleanedPhone, password: pwd };
  return { username: raw, password: pwd };
}

/* ================================
   STATUS MODAL (dùng chung)
================================ */
function StatusModal({ open, success, message, onClose }) {
  if (!open) return null;
  return (
    <div className="lp-modal-backdrop">
      <div className="lp-modal">
        <h3>{success ? "Thành công" : "Thất bại"}</h3>
        <p>{message}</p>
        <button className="lp-modal-btn" onClick={onClose}>
          Đã hiểu
        </button>
      </div>
    </div>
  );
}

/* ================================
   FORGOT PASSWORD MODAL
================================ */
function ForgotPasswordModal({ open, onClose }) {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(null); // { success, message }

  if (!open) return null;

  const handleSendLink = async () => {
    const em = email.trim().toLowerCase();

    if (!isValidEmail(em)) {
      setStatus({ success: false, message: "Email không hợp lệ." });
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(apiUrl("/api/accounts/password/forgot/"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: em }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(
          data?.detail || data?.message || "Gửi yêu cầu thất bại."
        );
      }

      setStatus({
        success: true,
        message:
          data?.message ||
          "Nếu email tồn tại, hệ thống đã gửi link đặt lại mật khẩu.",
      });
    } catch (e) {
      setStatus({ success: false, message: e.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="lp-modal-backdrop">
      <div className="lp-modal">
        <h3>Quên mật khẩu</h3>

        {!status ? (
          <>
            <input
              type="email"
              placeholder="Nhập email đăng ký"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={loading}
              style={{ width: "100%", marginBottom: 12 }}
            />

            <button
              className="lp-submit"
              onClick={handleSendLink}
              disabled={loading}
            >
              {loading ? "Đang gửi..." : "Gửi link đặt lại mật khẩu"}
            </button>
          </>
        ) : (
          <>
            <p
              style={{
                color: status.success ? "green" : "crimson",
                marginBottom: 12,
              }}
            >
              {status.message}
            </p>
            <button className="lp-submit" onClick={onClose}>
              Đóng
            </button>
          </>
        )}
      </div>
    </div>
  );
}

/* ================================
   MAIN LOGIN
================================ */
export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errMsg, setErrMsg] = useState("");

  const [showForgot, setShowForgot] = useState(false);

  /* ================================
     SUBMIT LOGIN
  ================================ */
  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrMsg("");

    if (!identifier.trim() || !password) {
      setErrMsg("Vui lòng nhập tài khoản và mật khẩu.");
      return;
    }

    setLoading(true);
    try {
      const body = buildLoginBody(identifier, password);
      const loggedUser = await login(body);

      localStorage.setItem("currentUser", JSON.stringify(loggedUser));
      if (loggedUser?.accessToken) {
        localStorage.setItem("accessToken", loggedUser.accessToken);
      }

      const rawRole =
        loggedUser?.role?.name ||
        loggedUser?.role ||
        loggedUser?.roles?.[0] ||
        "";

      const role = String(rawRole).toUpperCase();

      if (role.includes("ADMIN")) {
        navigate("/admin/dashboard", { replace: true });
      } else {
        navigate("/nhatot", { replace: true });
      }
    } catch (err) {
      const msg =
        err?.response?.data?.detail ||
        err?.response?.data?.message ||
        "Đăng nhập thất bại.";
      setErrMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  /* ================================
     JSX
  ================================ */
  return (
    <div className="nt-login-page">
      <img className="nt-bg-img" src="/Img/allbackground1.jpg" alt="" />

      <div className="nt-login-container">
        <LoginHeader />

        <form onSubmit={handleSubmit}>
          <div className="nt-login-phone-area">
            <input
              type="text"
              placeholder="Username / Email / Số điện thoại"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              disabled={loading}
              className="nt-phone-input"
            />

            <input
              type="password"
              placeholder="Mật khẩu"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
              className="nt-phone-input"
            />

            {errMsg && (
              <div style={{ color: "crimson", marginTop: 8 }}>{errMsg}</div>
            )}

            <button className="nt-btn-primary" type="submit" disabled={loading}>
              {loading ? "Đang đăng nhập..." : "Đăng nhập"}
            </button>

            {/* 🔹 QUÊN MẬT KHẨU */}
            <button
              type="button"
              className="lp-forgot-link"
              onClick={() => setShowForgot(true)}
              disabled={loading}
            >
              Quên mật khẩu?
            </button>
          </div>
        </form>

        <LoginFooter />
      </div>

      {/* MODAL QUÊN MẬT KHẨU */}
      <ForgotPasswordModal
        open={showForgot}
        onClose={() => setShowForgot(false)}
      />
    </div>
  );
}
