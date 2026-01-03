// src/pages/LoginUserPass.jsx
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function buildLoginBody(identifier, password) {
  const raw = (identifier || "").trim();
  const pwd = password || "";

  // phone: 8-15 digits (cho VN + quốc tế), cho phép + và khoảng trắng
  const cleanedPhone = raw.replace(/\s+/g, "");
  const isPhone = /^\+?\d{8,15}$/.test(cleanedPhone);

  if (raw.includes("@")) return { email: raw, password: pwd };
  if (isPhone) return { phone: cleanedPhone, password: pwd };

  return { username: raw, password: pwd }; // fallback
}

export default function LoginUserPass() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errMsg, setErrMsg] = useState("");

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
      await login(body); // -> gọi /api/accounts/login/ và lưu session

      navigate("/", { replace: true });
    } catch (err) {
      console.error(err);
      const msg =
        err?.response?.data?.detail ||
        err?.response?.data?.message ||
        "Đăng nhập thất bại. Kiểm tra user/pass hoặc format body BE yêu cầu.";
      setErrMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 420, margin: "40px auto", padding: 16 }}>
      <h2 style={{ marginBottom: 12 }}>Đăng nhập (test user/pass)</h2>

      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: 10 }}>
          <label>Tài khoản (username / email / phone)</label>
          <input
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="vd: khach4 hoặc Trananhdung4@gmail.com hoặc 0909..."
            style={{ width: "100%", padding: 10, marginTop: 6 }}
            disabled={loading}
          />
        </div>

        <div style={{ marginBottom: 10 }}>
          <label>Mật khẩu</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Nhập mật khẩu"
            style={{ width: "100%", padding: 10, marginTop: 6 }}
            disabled={loading}
          />
        </div>

        {errMsg ? (
          <div style={{ margin: "10px 0", color: "crimson" }}>{errMsg}</div>
        ) : null}

        <button
          type="submit"
          disabled={loading}
          style={{ width: "100%", padding: 12, cursor: "pointer" }}
        >
          {loading ? "Đang đăng nhập..." : "Đăng nhập"}
        </button>
      </form>
    </div>
  );
}
