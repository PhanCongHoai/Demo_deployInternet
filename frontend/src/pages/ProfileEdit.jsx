// src/pages/ProfileEdit.jsx
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/ProfileEdit.css";
import NhatotHeader from "../components/header";
import LocationSelect from "../components/LocationSelect";

/* ============================================================
   API SERVICE
============================================================ */
async function updateProfileAPI(payload) {
  const token = localStorage.getItem("accessToken");

  const res = await fetch("http://localhost:8000/api/accounts/profile/update", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Cập nhật hồ sơ thất bại");
  }

  return res.json();
}

/* ============================================================
   MODAL THÔNG BÁO
============================================================ */
function NotifyModal({ open, message, onClose }) {
  if (!open) return null;

  return (
    <div className="pf-modal-backdrop">
      <div className="pf-modal">
        <h3 className="pf-modal-title">Thông báo</h3>
        <p className="pf-modal-message">{message}</p>
        <div className="pf-modal-actions">
          <button className="pf-btn-primary" onClick={onClose}>
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   MODAL XÁC NHẬN XOÁ ĐỊA CHỈ
============================================================ */
function ConfirmDeleteModal({ open, onConfirm, onCancel }) {
  if (!open) return null;

  return (
    <div className="pf-modal-backdrop">
      <div className="pf-modal">
        <h3 className="pf-modal-title">Xoá địa chỉ?</h3>
        <p className="pf-modal-message">
          Bạn có chắc muốn xoá địa chỉ này không?
        </p>
        <div className="pf-modal-actions">
          <button className="pf-btn-ghost" onClick={onCancel}>
            Hủy
          </button>
          <button className="pf-btn-primary" onClick={onConfirm}>
            Xoá
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   PROFILE EDIT PAGE
============================================================ */
export default function ProfileEdit() {
  const navigate = useNavigate();
  const isLoggedIn = !!localStorage.getItem("accessToken");

  useEffect(() => {
    if (!isLoggedIn) navigate("/login");
  }, [isLoggedIn, navigate]);

  const [activeTab, setActiveTab] = useState("info");
  const [currentUser, setCurrentUser] = useState(null);

  /* ================= FORM ================= */
  const [form, setForm] = useState({
    name: "",
    phone: "",
    intro: "",
  });

  /* ================= ADDRESS (TỐI ĐA 5) ================= */
  const [addressList, setAddressList] = useState(["", "", "", "", ""]);
  const [activeAddressIndex, setActiveAddressIndex] = useState(null);

  /* ================= MODALS ================= */
  const [notify, setNotify] = useState({ open: false, message: "" });
  const [shouldNavigateProfile, setShouldNavigateProfile] = useState(false);
  const [deleteModal, setDeleteModal] = useState({ open: false, index: null });

  /* ============================================================
     LOAD USER
  ============================================================ */
  useEffect(() => {
    let storedUser = null;
    try {
      storedUser = JSON.parse(localStorage.getItem("currentUser") || "null");
    } catch {
      storedUser = null;
    }

    setCurrentUser(storedUser);

    setForm({
      name: storedUser?.name || "",
      phone: storedUser?.phone || "",
      intro: storedUser?.profileIntro || "",
    });

    const saved = storedUser?.profileProvinces || [];
    const padded = Array.from({ length: 5 }, (_, i) => saved[i] || "");
    setAddressList(padded);
  }, []);

  /* ============================================================
     CHANGE FORM FIELD
  ============================================================ */
  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  /* ============================================================
     CHANGE ADDRESS (CHỐNG TRÙNG)
  ============================================================ */
  const handleAddressChange = (index, provinceLabel) => {
    const value = provinceLabel === "Tất cả" ? "" : provinceLabel;

    setAddressList((prev) => {
      if (value && prev.some((p, i) => i !== index && p === value)) {
        setNotify({
          open: true,
          message:
            "Địa chỉ này đã được chọn ở ô khác. Vui lòng chọn tỉnh/thành khác.",
        });
        return prev;
      }

      const next = [...prev];
      next[index] = value;

      if (!value) {
        for (let i = index + 1; i < 5; i++) next[i] = "";
      }
      return next;
    });
  };

  const handleRemoveAddress = (index) => {
    setAddressList((prev) => {
      const compact = prev.filter((_, i) => i !== index);
      const nonEmpty = compact.filter((p) => p);
      return Array.from({ length: 5 }, (_, i) => nonEmpty[i] || "");
    });

    setActiveAddressIndex((prev) =>
      prev === index ? null : prev > index ? prev - 1 : prev
    );
  };

  const confirmRemove = () => {
    if (deleteModal.index != null) {
      handleRemoveAddress(deleteModal.index);
    }
    setDeleteModal({ open: false, index: null });
  };

  /* ============================================================
     SUBMIT PROFILE → API
  ============================================================ */
  const handleSubmitProfile = async (e) => {
    e.preventDefault();

    const payload = {
      username: form.name.trim(),
      phone: form.phone.trim(),
      address: addressList.filter(Boolean).join(", "),
      bio: form.intro.trim(),
      avatar: currentUser?.avatar || "",
    };

    try {
      await updateProfileAPI(payload);

      const nextUser = {
        ...currentUser,
        name: payload.username,
        phone: payload.phone,
        profileIntro: payload.bio,
        profileProvinces: addressList.filter(Boolean),
      };

      localStorage.setItem("currentUser", JSON.stringify(nextUser));
      localStorage.setItem("accountName", payload.username);
      localStorage.setItem("accountPhone", payload.phone);

      setCurrentUser(nextUser);

      window.dispatchEvent(new Event("profile-changed"));

      setShouldNavigateProfile(true);
      setNotify({
        open: true,
        message: "Cập nhật thông tin cá nhân thành công!",
      });
    } catch (err) {
      setNotify({
        open: true,
        message: err.message || "Có lỗi xảy ra khi cập nhật hồ sơ.",
      });
    }
  };

  /* ============================================================
     CLOSE NOTIFY
  ============================================================ */
  const handleCloseNotify = () => {
    setNotify({ open: false, message: "" });
    if (shouldNavigateProfile) {
      navigate("/trang-ca-nhan");
    }
  };

  /* ============================================================
     UI
  ============================================================ */
  return (
    <div className="nhatot">
      <NhatotHeader />

      <main className="pf-page" style={{ paddingTop: 88 }}>
        <div className="pf-inner">
          <h1 className="pf-title">Thông tin cá nhân</h1>

          <div className="pf-layout">
            <aside className="pf-sidebar">
              <button
                className={`pf-menu-item ${
                  activeTab === "info" ? "pf-menu-item--active" : ""
                }`}
                onClick={() => setActiveTab("info")}
              >
                Thông tin cá nhân
              </button>
            </aside>

            <section className="pf-content">
              <form className="pf-card" onSubmit={handleSubmitProfile}>
                <h2 className="pf-card-title">Hồ sơ cá nhân</h2>

                <div className="pf-field">
                  <label className="pf-label">Họ và tên *</label>
                  <input
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    className="pf-input"
                    required
                  />
                </div>

                <div className="pf-field">
                  <label className="pf-label">Số điện thoại *</label>
                  <input
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    className="pf-input"
                    required
                  />
                </div>

                <div className="pf-field">
                  <label className="pf-label">Giới thiệu</label>
                  <textarea
                    name="intro"
                    value={form.intro}
                    onChange={handleChange}
                    className="pf-input pf-textarea"
                    rows={3}
                  />
                </div>

                <div className="pf-field">
                  <label className="pf-label">Địa chỉ (tối đa 5)</label>
                  {addressList.map((val, idx) => {
                    if (idx > 0 && !addressList[idx - 1]) return null;

                    return (
                      <div key={idx} className="pf-address-row">
                        <LocationSelect
                          value={val || "Tất cả"}
                          onChange={(province) =>
                            handleAddressChange(idx, province)
                          }
                          onOpenChange={(isOpen) =>
                            setActiveAddressIndex(isOpen ? idx : null)
                          }
                        />
                        {val && (
                          <button
                            type="button"
                            className="pf-address-remove"
                            onClick={() =>
                              setDeleteModal({ open: true, index: idx })
                            }
                          >
                            Xóa
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="pf-actions">
                  <button className="pf-btn-primary">Lưu thay đổi</button>
                </div>
              </form>
            </section>
          </div>
        </div>
      </main>

      <NotifyModal
        open={notify.open}
        message={notify.message}
        onClose={handleCloseNotify}
      />

      <ConfirmDeleteModal
        open={deleteModal.open}
        onCancel={() => setDeleteModal({ open: false, index: null })}
        onConfirm={confirmRemove}
      />
    </div>
  );
}
