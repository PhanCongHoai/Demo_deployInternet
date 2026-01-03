import React, { useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "../styles/Login.css";
import "../styles/LoginPassword.css"; // dùng lại style kiểu bạn
import LoginFooter from "../components/LoginFooter";

const API_BASE = process.env.REACT_APP_API_BASE_URL || "";
const apiUrl = (path) => (API_BASE ? `${API_BASE}${path}` : path);

function isValidEmail(email) {
  const v = (email || "").trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
}

// Modal status giống file bạn
function StatusModal({ open, success, message, onClose }) {
  if (!open) return null;
  return (
    <div className="lp-modal-backdrop">
      <div className="lp-modal">
        <h3>{success ? "Thành công" : "Thất bại"}</h3>
        <p>{message}</p>
        <button type="button" className="lp-modal-btn" onClick={onClose}>
          Đã hiểu
        </button>
      </div>
    </div>
  );
}

export default function ForgotPassword() {
  const navigate = useNavigate();
  const location = useLocation();

  const params = useMemo(
    () => new URLSearchParams(location.search),
    [location]
  );
  const token = params.get("token") || "";
  const uid = params.get("uid") || "";

  const isResetMode = !!token; // có token thì hiện form đặt lại mật khẩu

  // ====== state chung ======
  const [loading, setLoading] = useState(false);

  // ====== mode: request link ======
  const [email, setEmail] = useState("");

  // ====== mode: reset password ======
  const [newPwd, setNewPwd] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");

  // ====== modal ======
  const [statusOpen, setStatusOpen] = useState(false);
  const [statusSuccess, setStatusSuccess] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");

  const handleBack = () => navigate(-1);

  const openModal = (success, message) => {
    setStatusSuccess(success);
    setStatusMessage(message);
    setStatusOpen(true);
  };

  const handleCloseModal = () => {
    const ok = statusSuccess;
    setStatusOpen(false);

    // UX: nếu reset thành công thì về login
    if (ok && isResetMode) {
      navigate("/login", { replace: true });
    }
  };

  // =========================
  // 1) GỬI LINK RESET QUA EMAIL
  // =========================
  const handleSendLink = async () => {
    const em = email.trim().toLowerCase();

    if (!isValidEmail(em)) {
      openModal(false, "Vui lòng nhập email hợp lệ.");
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
        const serverMsg =
          data?.detail || data?.message || "Gửi yêu cầu thất bại.";
        throw new Error(serverMsg);
      }

      openModal(
        true,
        data?.message ||
          "Nếu email tồn tại, hệ thống đã gửi link đặt lại mật khẩu. Vui lòng kiểm tra hộp thư."
      );
    } catch (e) {
      openModal(false, e?.message || "Có lỗi xảy ra.");
    } finally {
      setLoading(false);
    }
  };

  // =========================
  // 2) ĐẶT LẠI MẬT KHẨU
  // =========================
  const handleResetPassword = async () => {
    if (!token) {
      openModal(false, "Link không hợp lệ (thiếu token).");
      return;
    }

    if (!newPwd.trim() || newPwd.length < 6) {
      openModal(false, "Mật khẩu mới tối thiểu 6 ký tự.");
      return;
    }

    if (newPwd !== confirmPwd) {
      openModal(false, "Xác nhận mật khẩu không khớp.");
      return;
    }

    setLoading(true);
    try {
      // Gửi payload linh hoạt (để hợp nhiều backend):
      // - có uid thì kèm uid
      // - gửi cả password & new_password (backend parse cái nào cũng được)
      const payload = {
        token,
        ...(uid ? { uid } : {}),
        password: newPwd,
        new_password: newPwd,
      };

      const res = await fetch(apiUrl("/api/accounts/password/reset/"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        const serverMsg =
          data?.detail || data?.message || "Đặt lại mật khẩu thất bại.";
        throw new Error(serverMsg);
      }

      openModal(
        true,
        data?.message ||
          "Đổi mật khẩu thành công. Bạn có thể đăng nhập bằng mật khẩu mới."
      );
      setNewPwd("");
      setConfirmPwd("");
    } catch (e) {
      openModal(false, e?.message || "Có lỗi xảy ra.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="nt-login-page">
      <img className="nt-bg-img" src="/Img/allbackground1.jpg" alt="" />

      <div className="nt-login-container lp-container">
        <div className="lp-main">
          {/* HEADER */}
          <div className="lp-header">
            <button type="button" className="lp-back-btn" onClick={handleBack}>
              ←
            </button>

            <h1 className="lp-title">
              {isResetMode ? "Đặt lại mật khẩu" : "Quên mật khẩu"}
            </h1>
          </div>

          {/* SUB TITLE */}
          {!isResetMode ? (
            <p className="lp-sub">
              Nhập email để nhận link đặt lại mật khẩu qua mail.
            </p>
          ) : (
            <p className="lp-sub">
              Nhập mật khẩu mới để hoàn tất việc đặt lại mật khẩu.
            </p>
          )}

          {/* FORM */}
          <div className="lp-form">
            {!isResetMode ? (
              <>
                <div className="lp-input-row">
                  <input
                    type="email"
                    placeholder="Email *"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={loading}
                  />
                </div>

                <button
                  type="button"
                  className="lp-submit"
                  onClick={handleSendLink}
                  disabled={loading}
                >
                  {loading ? "Đang gửi..." : "Gửi link đặt lại mật khẩu"}
                </button>

                <button
                  type="button"
                  className="lp-forgot-link"
                  onClick={() => navigate("/login")}
                  disabled={loading}
                >
                  Về trang đăng nhập
                </button>
              </>
            ) : (
              <>
                {/* nếu thiếu token (link lỗi) */}
                {!token && (
                  <div style={{ color: "crimson", marginBottom: 10 }}>
                    Link reset không hợp lệ (thiếu token).
                  </div>
                )}

                <div className="lp-input-row">
                  <input
                    type="password"
                    placeholder="Mật khẩu mới *"
                    value={newPwd}
                    onChange={(e) => setNewPwd(e.target.value)}
                    disabled={loading || !token}
                  />
                </div>

                <div className="lp-input-row">
                  <input
                    type="password"
                    placeholder="Nhập lại mật khẩu mới *"
                    value={confirmPwd}
                    onChange={(e) => setConfirmPwd(e.target.value)}
                    disabled={loading || !token}
                  />
                </div>

                <button
                  type="button"
                  className="lp-submit"
                  onClick={handleResetPassword}
                  disabled={loading || !token}
                >
                  {loading ? "Đang cập nhật..." : "Xác nhận đổi mật khẩu"}
                </button>

                <button
                  type="button"
                  className="lp-forgot-link"
                  onClick={() => navigate("/login")}
                  disabled={loading}
                >
                  Về trang đăng nhập
                </button>
              </>
            )}
          </div>
        </div>

        <LoginFooter />
      </div>

      {/* Modal */}
      <StatusModal
        open={statusOpen}
        success={statusSuccess}
        message={statusMessage}
        onClose={handleCloseModal}
      />
    </div>
  );
}
