// src/pages/RegisterNewAccount.jsx
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import "../styles/Login.css";
import "../styles/RegisterNewAccount.css";
import LoginFooter from "../components/LoginFooter";

/* ================= MODAL ================= */
function RegModal({ open, message, onClose }) {
  if (!open) return null;
  return (
    <div className="reg-modal-backdrop">
      <div className="reg-modal">
        <h3>Thông báo</h3>
        <p>{message}</p>
        <button type="button" className="reg-modal-btn" onClick={onClose}>
          Đã hiểu
        </button>
      </div>
    </div>
  );
}

/* ================= PAGE ================= */
export default function RegisterNewAccount() {
  const navigate = useNavigate();

  /* ===== STATE ===== */
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [agree, setAgree] = useState(true);

  /* 👁️ show / hide password */
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  /* errors */
  const [usernameError, setUsernameError] = useState("");
  const [emailError, setEmailError] = useState("");
  const [passError, setPassError] = useState("");
  const [confirmError, setConfirmError] = useState("");

  /* modal */
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMsg, setModalMsg] = useState("");

  /* ===== PASSWORD RULES ===== */
  const lengthOk = password.length >= 8 && password.length <= 32;
  const upperOk = /[A-Z]/.test(password);
  const lowerOk = /[a-z]/.test(password);
  const digitOk = /\d/.test(password);
  const allRuleOk = lengthOk && upperOk && lowerOk && digitOk;

  const showPasswordHints = password.length > 0;

  const handleBack = () => navigate(-1);

  /* ===== VALIDATE ===== */
  const validate = () => {
    let valid = true;
    setUsernameError("");
    setEmailError("");
    setPassError("");
    setConfirmError("");

    if (!username.trim()) {
      setUsernameError("Vui lòng nhập Username.");
      valid = false;
    }

    if (!email.trim()) {
      setEmailError("Vui lòng nhập Email.");
      valid = false;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setEmailError("Email không hợp lệ.");
      valid = false;
    }

    if (!password) {
      setPassError("Vui lòng nhập mật khẩu.");
      valid = false;
    } else if (!allRuleOk) {
      setPassError("Mật khẩu chưa đáp ứng đủ các điều kiện bên dưới.");
      valid = false;
    }

    if (!confirmPassword) {
      setConfirmError("Vui lòng nhập lại mật khẩu.");
      valid = false;
    } else if (password !== confirmPassword) {
      setConfirmError("Mật khẩu nhập lại không khớp.");
      valid = false;
    }

    if (!agree) {
      setModalMsg("Bạn cần đồng ý Điều khoản sử dụng và Chính sách bảo mật.");
      setModalOpen(true);
      valid = false;
    }

    return valid;
  };

  /* ===== SUBMIT ===== */
  const handleSubmit = async () => {
    if (!validate()) return;

    const payload = {
      username: username.trim(),
      email: email.trim(),
      password,
      confirm_password: confirmPassword,
    };

    try {
      await axios.post("http://localhost:8000/api/accounts/signup/", payload, {
        headers: { "Content-Type": "application/json" },
      });

      setModalMsg("Đăng ký thành công! Hãy đăng nhập.");
      setModalOpen(true);
    } catch (err) {
      const data = err?.response?.data;

      if (data?.username) setUsernameError(data.username[0]);
      if (data?.email) setEmailError(data.email[0]);
      if (data?.password) setPassError(data.password[0]);
      if (data?.confirm_password) setConfirmError(data.confirm_password[0]);

      if (!data) {
        setModalMsg("Không thể kết nối server. Vui lòng thử lại.");
        setModalOpen(true);
      }
    }
  };

  const handleCloseModal = () => {
    setModalOpen(false);
    if (modalMsg.startsWith("Đăng ký thành công")) {
      navigate("/login", { replace: true });
    }
  };

  return (
    <div className="nt-login-page">
      <img className="nt-bg-img" src="/Img/allbackground1.jpg" alt="" />

      <div className="nt-login-container reg-container">
        <div className="reg-main">
          {/* HEADER */}
          <div className="reg-header">
            <button type="button" className="reg-back-btn" onClick={handleBack}>
              ←
            </button>
            <h1 className="reg-title">Đăng ký tài khoản mới</h1>
          </div>

          <p className="reg-sub">Nhập thông tin để đăng ký</p>

          {/* FORM */}
          <div className="reg-form">
            {/* USERNAME */}
            <div className="reg-field">
              <div
                className={
                  "reg-input-row" + (usernameError ? " reg-input-error" : "")
                }
              >
                <input
                  type="text"
                  placeholder="Username *"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
              </div>
              {usernameError && (
                <div className="reg-error-text">{usernameError}</div>
              )}
            </div>

            {/* EMAIL */}
            <div className="reg-field">
              <div
                className={
                  "reg-input-row" + (emailError ? " reg-input-error" : "")
                }
              >
                <input
                  type="email"
                  placeholder="Email *"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              {emailError && <div className="reg-error-text">{emailError}</div>}
            </div>

            {/* PASSWORD */}
            <div className="reg-field">
              <div
                className={
                  "reg-input-row" + (passError ? " reg-input-error" : "")
                }
                style={{ position: "relative" }}
              >
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Mật khẩu *"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <span
                  onClick={() => setShowPassword(!showPassword)}
                  style={{ cursor: "pointer", marginLeft: 10 }}
                >
                  {showPassword ? "🙈" : "👁️"}
                </span>
              </div>
              {passError && <div className="reg-error-text">{passError}</div>}
            </div>

            {/* PASSWORD SUGGESTIONS */}
            {showPasswordHints && (
              <>
                <div className="reg-rules-grid">
                  <p className={`reg-rule ${lengthOk ? "ok" : ""}`}>
                    Giới hạn từ 8–32 ký tự
                  </p>
                  <p className={`reg-rule ${upperOk ? "ok" : ""}`}>
                    Có ít nhất 1 ký tự IN HOA (A–Z)
                  </p>
                  <p className={`reg-rule ${lowerOk ? "ok" : ""}`}>
                    Có ít nhất 1 ký tự thường (a–z)
                  </p>
                  <p className={`reg-rule ${digitOk ? "ok" : ""}`}>
                    Có ít nhất 1 chữ số (0–9)
                  </p>
                </div>

                <div
                  style={{
                    fontSize: 13,
                    fontWeight: 500,
                    color: allRuleOk ? "#16a34a" : "#9ca3af",
                  }}
                >
                  {allRuleOk
                    ? "✔ Mật khẩu hợp lệ"
                    : "Mật khẩu cần đáp ứng tất cả điều kiện trên"}
                </div>
              </>
            )}

            {/* CONFIRM PASSWORD */}
            <div className="reg-field">
              <div
                className={
                  "reg-input-row" + (confirmError ? " reg-input-error" : "")
                }
              >
                <input
                  type={showConfirm ? "text" : "password"}
                  placeholder="Nhập lại mật khẩu *"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
                <span
                  onClick={() => setShowConfirm(!showConfirm)}
                  style={{ cursor: "pointer", marginLeft: 10 }}
                >
                  {showConfirm ? "🙈" : "👁️"}
                </span>
              </div>
              {confirmError && (
                <div className="reg-error-text">{confirmError}</div>
              )}
            </div>

            {/* TERMS */}
            <label className="reg-terms">
              <span className="reg-checkbox-wrap">
                <input
                  type="checkbox"
                  checked={agree}
                  onChange={(e) => setAgree(e.target.checked)}
                />
                <span className="reg-checkbox-custom" />
              </span>
              <span className="reg-terms-text">
                Bằng việc Đăng Ký, bạn đã đọc và đồng ý với{" "}
                <a href="#">Điều khoản sử dụng</a> và{" "}
                <a href="#">Chính sách bảo mật</a>
              </span>
            </label>

            {/* SUBMIT */}
            <button type="button" className="reg-submit" onClick={handleSubmit}>
              Tiếp tục
            </button>
          </div>
        </div>

        <LoginFooter />
      </div>

      <RegModal
        open={modalOpen}
        message={modalMsg}
        onClose={handleCloseModal}
      />
    </div>
  );
}
