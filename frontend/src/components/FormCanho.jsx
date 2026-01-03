// src/components/FormCanho.jsx
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getCurrentUserId, checkDailyQuota } from "../services/quotaService";

const ONE_MONTH_MS = 30 * 24 * 60 * 60 * 1000;

/** ================== API CONFIG ================== */
const API_BASE = process.env.REACT_APP_API_BASE_URL || ""; // vd: "http://127.0.0.1:8000" hoặc "" nếu dùng proxy
const POSTS_CREATE_API_PATH = "/api/listings/posts"; // ✅ có "/" cuối để tránh 301 redirect khi POST

const buildApiUrl = (path) => (API_BASE ? `${API_BASE}${path}` : path);

function getAuthToken() {
  const candidates = ["accessToken", "access", "token", "jwt", "access_token"];
  for (const k of candidates) {
    const v = localStorage.getItem(k);
    if (v) return v;
  }
  try {
    const cu = JSON.parse(localStorage.getItem("currentUser") || "null");
    if (cu?.access) return cu.access;
    if (cu?.token) return cu.token;
    if (cu?.accessToken) return cu.accessToken;
  } catch {}
  return null;
}

function toNumberOrNull(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

/** ================== LOCATION (public/locations) ================== */
const PUBLIC_URL = (process.env.PUBLIC_URL || "").replace(/\/$/, "");
const assetUrl = (p) => `${PUBLIC_URL}${p.startsWith("/") ? p : `/${p}`}`;

const padLeft = (s, n) => String(s).padStart(n, "0");
const uniq = (arr) => Array.from(new Set(arr.filter(Boolean)));

function pickArray(raw) {
  if (Array.isArray(raw)) return raw;
  if (!raw || typeof raw !== "object") return [];
  if (Array.isArray(raw.data)) return raw.data;
  if (Array.isArray(raw.results)) return raw.results;
  if (Array.isArray(raw.items)) return raw.items;
  return Object.values(raw);
}

function normalizeLocList(raw) {
  const arr = pickArray(raw);
  return arr
    .map((x) => {
      const code =
        x?.code ?? x?.id ?? x?.value ?? x?.ma ?? x?.Ma ?? x?.Code ?? null;
      const name =
        x?.name ??
        x?.ten ??
        x?.full_name ??
        x?.name_with_type ??
        x?.path_with_type ??
        x?.label ??
        null;

      if (code == null || !name) return null;
      return { code: String(code), name: String(name) };
    })
    .filter(Boolean)
    .sort((a, b) => a.name.localeCompare(b.name, "vi"));
}

async function fetchJsonFirstOk(urls) {
  let lastErr = null;
  for (const url of urls) {
    try {
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) {
        lastErr = new Error(`HTTP ${res.status} @ ${url}`);
        continue;
      }
      return await res.json();
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr || new Error("Location file not found");
}

/** ================== MODAL ================== */
function SimpleModal({
  open,
  title,
  message,
  primaryLabel,
  onPrimary,
  secondaryLabel,
  onSecondary,
}) {
  if (!open) return null;
  return (
    <div className="reg-modal-backdrop" style={backdropStyle}>
      <div className="reg-modal" style={modalStyle}>
        {title && <h3 style={{ marginTop: 0 }}>{title}</h3>}
        <p style={{ whiteSpace: "pre-wrap" }}>{message}</p>

        <div
          style={{
            display: "flex",
            gap: 10,
            justifyContent: "flex-end",
            marginTop: 12,
          }}
        >
          {secondaryLabel && (
            <button
              type="button"
              onClick={onSecondary}
              style={secondaryBtnStyle}
            >
              {secondaryLabel}
            </button>
          )}
          {primaryLabel && (
            <button type="button" onClick={onPrimary} style={primaryBtnStyle}>
              {primaryLabel}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

const backdropStyle = {
  position: "fixed",
  inset: 0,
  background: "rgba(0,0,0,0.4)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  zIndex: 1000,
};
const modalStyle = {
  width: "min(520px, 92vw)",
  background: "#fff",
  borderRadius: 12,
  padding: 20,
  boxShadow: "0 12px 40px rgba(0,0,0,0.12)",
};
const primaryBtnStyle = {
  background: "#0f172a",
  color: "#fff",
  border: "none",
  padding: "8px 14px",
  borderRadius: 8,
  cursor: "pointer",
};
const secondaryBtnStyle = {
  background: "#f3f4f6",
  color: "#111827",
  border: "none",
  padding: "8px 14px",
  borderRadius: 8,
  cursor: "pointer",
};

// ✅ nhận thêm categoryId, postTypeId, mediaFiles (File[])
export default function FormCanho({
  estateType,
  categoryId,
  postTypeId,
  mediaFiles = [],
}) {
  const navigate = useNavigate();
  const isRent = estateType === "Cho thuê";

  // ===== Form state =====
  const [form, setForm] = useState({
    tieuDe: "",
    moTa: "",

    tinhTP: "",
    quanHuyen: "",
    phuongXa: "",
    duong: "",

    soPhongNgu: "",
    soPhongVS: "",
    tangSo: "",
    huong: "",
    phapLy: "",
    noiThat: "",

    dienTich: "",
    gia: "",
  });

  const [errors, setErrors] = useState({});

  // ===== Modal state =====
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTitle, setModalTitle] = useState("");
  const [modalMessage, setModalMessage] = useState("");
  const [modalPrimaryLabel, setModalPrimaryLabel] = useState("Đóng");
  const [modalSecondaryLabel, setModalSecondaryLabel] = useState(null);
  const [onModalPrimary, setOnModalPrimary] = useState(
    () => () => setModalOpen(false)
  );
  const [onModalSecondary, setOnModalSecondary] = useState(
    () => () => setModalOpen(false)
  );
  const [busy, setBusy] = useState(false);

  function openModal(opts = {}) {
    setModalTitle(opts.title || "Thông báo");
    setModalMessage(opts.message || "");
    setModalPrimaryLabel(opts.primaryLabel || "Đóng");
    setModalSecondaryLabel(opts.secondaryLabel || null);
    setOnModalPrimary(() => opts.onPrimary || (() => setModalOpen(false)));
    setOnModalSecondary(() => opts.onSecondary || (() => setModalOpen(false)));
    setModalOpen(true);
  }
  function closeModal() {
    setModalOpen(false);
  }

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  /** ================== LOCATION STATE ================== */
  const [provinces, setProvinces] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [wards, setWards] = useState([]);

  const [provinceCode, setProvinceCode] = useState("");
  const [districtCode, setDistrictCode] = useState("");
  const [wardCode, setWardCode] = useState("");

  const provinceObj = useMemo(
    () =>
      provinces.find((p) => String(p.code) === String(provinceCode)) || null,
    [provinces, provinceCode]
  );
  const districtObj = useMemo(
    () =>
      districts.find((d) => String(d.code) === String(districtCode)) || null,
    [districts, districtCode]
  );
  const wardObj = useMemo(
    () => wards.find((w) => String(w.code) === String(wardCode)) || null,
    [wards, wardCode]
  );

  useEffect(() => {
    (async () => {
      try {
        const data = await fetchJsonFirstOk([
          assetUrl("/locations/provinces.json"),
          "/locations/provinces.json",
        ]);
        const list = normalizeLocList(data);
        setProvinces(list);

        const hcm =
          list.find((p) => p.name.toLowerCase().includes("hồ chí minh")) ||
          list.find((p) => p.name.toLowerCase().includes("ho chi minh"));
        if (hcm) {
          setProvinceCode(hcm.code);
          setForm((prev) => ({ ...prev, tinhTP: hcm.name }));
        }
      } catch (e) {
        console.error("Load provinces failed:", e);
        setProvinces([]);
      }
    })();
  }, []);

  useEffect(() => {
    (async () => {
      if (!provinceCode) {
        setDistricts([]);
        setDistrictCode("");
        setWards([]);
        setWardCode("");
        setForm((prev) => ({ ...prev, quanHuyen: "", phuongXa: "" }));
        return;
      }

      setDistricts([]);
      setDistrictCode("");
      setWards([]);
      setWardCode("");
      setForm((prev) => ({
        ...prev,
        tinhTP: provinceObj?.name || prev.tinhTP,
        quanHuyen: "",
        phuongXa: "",
      }));

      const codeList = uniq([
        String(provinceCode),
        padLeft(provinceCode, 2),
        padLeft(provinceCode, 3),
        padLeft(provinceCode, 4),
        padLeft(provinceCode, 5),
      ]);

      const urls = codeList.map((c) =>
        assetUrl(`/locations/districts/${c}.json`)
      );
      const urlsFallback = codeList.map(
        (c) => `/locations/districts/${c}.json`
      );

      try {
        const data = await fetchJsonFirstOk([...urls, ...urlsFallback]);
        setDistricts(normalizeLocList(data));
      } catch (e) {
        console.error("Load districts failed:", e);
        setDistricts([]);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [provinceCode]);

  useEffect(() => {
    (async () => {
      if (!districtCode) {
        setWards([]);
        setWardCode("");
        setForm((prev) => ({ ...prev, phuongXa: "" }));
        return;
      }

      setWards([]);
      setWardCode("");
      setForm((prev) => ({
        ...prev,
        quanHuyen: districtObj?.name || prev.quanHuyen,
        phuongXa: "",
      }));

      const codeList = uniq([
        String(districtCode),
        padLeft(districtCode, 3),
        padLeft(districtCode, 4),
        padLeft(districtCode, 5),
      ]);

      const urls = codeList.map((c) => assetUrl(`/locations/wards/${c}.json`));
      const urlsFallback = codeList.map((c) => `/locations/wards/${c}.json`);

      try {
        const data = await fetchJsonFirstOk([...urls, ...urlsFallback]);
        setWards(normalizeLocList(data));
      } catch (e) {
        console.error("Load wards failed:", e);
        setWards([]);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [districtCode]);

  useEffect(() => {
    if (wardObj?.name) {
      setForm((prev) => ({ ...prev, phuongXa: wardObj.name }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wardCode]);

  /** ================== VALIDATION ================== */
  function validate() {
    const next = {};

    if (!form.tieuDe.trim()) next.tieuDe = "Vui lòng nhập tiêu đề tin";
    if (!form.moTa.trim()) next.moTa = "Vui lòng nhập mô tả";

    if (!provinceCode) next.tinhTP = "Vui lòng chọn Tỉnh/TP";
    if (!districtCode) next.quanHuyen = "Vui lòng chọn Quận/Huyện";
    if (!wardCode) next.phuongXa = "Vui lòng chọn Phường/Xã";
    if (!form.duong.trim()) next.duong = "Vui lòng nhập Đường";

    if (!form.dienTich) next.dienTich = "Vui lòng nhập diện tích";
    if (!form.gia) next.gia = "Vui lòng nhập giá";

    setErrors(next);
    return Object.keys(next).length === 0;
  }

  /** ================== ✅ API: CREATE POST ================== */
  async function apiCreatePost() {
    const token = getAuthToken();
    if (!token) {
      openModal({
        title: "Chưa đăng nhập",
        message: "Bạn cần đăng nhập để đăng tin.",
        primaryLabel: "Đăng nhập",
        onPrimary: () => {
          closeModal();
          navigate("/login");
        },
        secondaryLabel: "Đóng",
        onSecondary: () => closeModal(),
      });
      return null;
    }

    // ✅ dùng id từ PostCreate truyền xuống (fallback theo logic cũ nếu thiếu)
    const category_id = Number.isFinite(Number(categoryId))
      ? Number(categoryId)
      : 1;
    const post_type_id = Number.isFinite(Number(postTypeId))
      ? Number(postTypeId)
      : isRent
      ? 2
      : 1;

    const address_json = {
      province: form.tinhTP,
      district: form.quanHuyen,
      ward: form.phuongXa,
      street: form.duong,
      full: [form.duong, form.phuongXa, form.quanHuyen, form.tinhTP]
        .map((s) => (s || "").trim())
        .filter(Boolean)
        .join(", "),
    };

    const location_json = {
      province_code: provinceCode || null,
      district_code: districtCode || null,
      ward_code: wardCode || null,
      lat: null,
      lng: null,
    };

    const details_json = {
      bedrooms: toNumberOrNull(form.soPhongNgu),
      bathrooms: toNumberOrNull(form.soPhongVS),
      floors: toNumberOrNull(form.tangSo),
      direction: form.huong || null,
      legal: form.phapLy || null,
      furniture: form.noiThat || null,
    };

    const other_info_json = {};

    const fd = new FormData();
    fd.append("title", form.tieuDe || "");
    fd.append("description", form.moTa || "");

    fd.append("address", JSON.stringify(address_json));
    fd.append("location", JSON.stringify(location_json));
    fd.append("details", JSON.stringify(details_json));
    fd.append("other_info", JSON.stringify(other_info_json));

    fd.append("area", String(form.dienTich));
    fd.append("price", String(form.gia));
    fd.append("post_type_id", String(post_type_id));
    fd.append("category_id", String(category_id));

    // ✅ append ảnh từ PostCreate (chỉ lấy image/*)
    const imgs = Array.isArray(mediaFiles) ? mediaFiles : [];
    const imageFiles = imgs.filter(
      (f) => f && typeof f.type === "string" && f.type.startsWith("image/")
    );
    imageFiles.forEach((f) => fd.append("images", f, f.name));

    const res = await fetch(buildApiUrl(POSTS_CREATE_API_PATH), {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: fd,
    });

    let data = null;
    try {
      data = await res.json();
    } catch {
      data = null;
    }

    if (!res.ok) {
      const msg =
        data?.detail ||
        data?.message ||
        (typeof data === "string" ? data : null) ||
        `Đăng tin thất bại (HTTP ${res.status})`;
      openModal({
        title: "Không đăng tin được",
        message: msg,
        primaryLabel: "Đóng",
        onPrimary: () => closeModal(),
      });
      return null;
    }

    if (data && typeof data === "object" && data.ok === 0) {
      openModal({
        title: "Không đăng tin được",
        message: data.message || data.error || "Có lỗi khi tạo bài đăng.",
        primaryLabel: "Đóng",
        onPrimary: () => closeModal(),
      });
      return null;
    }

    return data;
  }

  /** ================== SUBMIT ================== */
  async function handleSubmit() {
    if (busy) return;
    if (!validate()) return;

    setBusy(true);

    try {
      let ownerId = null;
      try {
        ownerId = getCurrentUserId();
        if (ownerId instanceof Promise) ownerId = await ownerId;
      } catch {
        ownerId = null;
      }

      try {
        const qc = await Promise.resolve(checkDailyQuota(ownerId));
        if (qc && qc.allowed === false) {
          openModal({
            title: "Hết lượt đăng hôm nay",
            message: qc.message || "Bạn đã dùng hết lượt đăng hôm nay.",
            primaryLabel: "Đóng",
            onPrimary: () => closeModal(),
            secondaryLabel:
              qc.reason === "non-member" ? "Đăng ký hội viên" : null,
            onSecondary:
              qc.reason === "non-member"
                ? () => {
                    closeModal();
                    navigate(qc.membershipLink || "/membership");
                  }
                : null,
          });
          setBusy(false);
          return;
        }
      } catch {}

      const created = await apiCreatePost();
      if (!created) {
        setBusy(false);
        return;
      }

      // ✅ clear draft media (UI giữ nguyên)
      try {
        localStorage.removeItem("postDraftMedia");
      } catch {}
      try {
        window.dispatchEvent(new Event("post:draft-clear"));
      } catch {}
      try {
        window.dispatchEvent(
          new CustomEvent("post:created", { detail: { ownerId } })
        );
      } catch {}

      const newId = created?.id;
      if (newId) {
        navigate(`/post/${newId}`);
      } else {
        openModal({
          title: "Đăng tin thành công",
          message: "Bài đăng đã được tạo.",
          primaryLabel: "Đóng",
          onPrimary: () => closeModal(),
        });
      }
    } catch (err) {
      console.error(err);
      openModal({
        title: "Lỗi",
        message: "Có lỗi khi đăng tin. Vui lòng thử lại.",
        primaryLabel: "Đóng",
        onPrimary: () => closeModal(),
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {/* ===== Đăng tin ===== */}
      <section className="pct-section">
        <h3 className="pct-section-title">Đăng tin</h3>

        <div className="pct-field">
          <label className="pct-label">
            Tiêu đề <span className="pct-required">*</span>
          </label>
          <input
            className="pct-input"
            type="text"
            name="tieuDe"
            value={form.tieuDe}
            onChange={handleChange}
            placeholder="Ví dụ: Chung cư mini trung tâm..."
          />
          {errors.tieuDe && <div className="pct-error">{errors.tieuDe}</div>}
        </div>

        <div className="pct-field">
          <label className="pct-label">
            Mô tả <span className="pct-required">*</span>
          </label>
          <textarea
            className="pct-textarea"
            rows={4}
            name="moTa"
            value={form.moTa}
            onChange={handleChange}
            placeholder="Nhập mô tả..."
          />
          {errors.moTa && <div className="pct-error">{errors.moTa}</div>}
        </div>
      </section>

      {/* ===== Địa chỉ ===== */}
      <section className="pct-section">
        <h3 className="pct-section-title">Địa chỉ</h3>

        <div className="pct-field">
          <label className="pct-label">
            Tỉnh/TP <span className="pct-required">*</span>
          </label>
          <select
            className="pct-input"
            value={provinceCode}
            onChange={(e) => {
              const code = e.target.value;
              setProvinceCode(code);
              const p = provinces.find((x) => x.code === code);
              setForm((prev) => ({
                ...prev,
                tinhTP: p?.name || "",
                quanHuyen: "",
                phuongXa: "",
              }));
            }}
          >
            <option value="">Chọn tỉnh/thành</option>
            {provinces.map((p) => (
              <option key={p.code} value={p.code}>
                {p.name}
              </option>
            ))}
          </select>
          {errors.tinhTP && <div className="pct-error">{errors.tinhTP}</div>}
        </div>

        <div className="pct-field">
          <label className="pct-label">
            Quận/Huyện <span className="pct-required">*</span>
          </label>
          <select
            className="pct-input"
            value={districtCode}
            disabled={!provinceCode}
            onChange={(e) => {
              const code = e.target.value;
              setDistrictCode(code);
              const d = districts.find((x) => x.code === code);
              setForm((prev) => ({
                ...prev,
                quanHuyen: d?.name || "",
                phuongXa: "",
              }));
            }}
          >
            <option value="">
              {provinceCode ? "Chọn quận/huyện" : "Chọn tỉnh trước"}
            </option>
            {districts.map((d) => (
              <option key={d.code} value={d.code}>
                {d.name}
              </option>
            ))}
          </select>
          {errors.quanHuyen && (
            <div className="pct-error">{errors.quanHuyen}</div>
          )}
        </div>

        <div className="pct-field">
          <label className="pct-label">
            Phường/Xã <span className="pct-required">*</span>
          </label>
          <select
            className="pct-input"
            value={wardCode}
            disabled={!districtCode}
            onChange={(e) => {
              const code = e.target.value;
              setWardCode(code);
              const w = wards.find((x) => x.code === code);
              setForm((prev) => ({ ...prev, phuongXa: w?.name || "" }));
            }}
          >
            <option value="">
              {districtCode ? "Chọn phường/xã" : "Chọn huyện trước"}
            </option>
            {wards.map((w) => (
              <option key={w.code} value={w.code}>
                {w.name}
              </option>
            ))}
          </select>
          {errors.phuongXa && (
            <div className="pct-error">{errors.phuongXa}</div>
          )}
        </div>

        <div className="pct-field">
          <label className="pct-label">
            Đường <span className="pct-required">*</span>
          </label>
          <input
            className="pct-input"
            type="text"
            name="duong"
            value={form.duong}
            onChange={handleChange}
            placeholder="VD: Nguyễn Văn Linh"
          />
          {errors.duong && <div className="pct-error">{errors.duong}</div>}
        </div>
      </section>

      {/* ===== Chi tiết ===== */}
      <section className="pct-section">
        <h3 className="pct-section-title">Chi tiết</h3>

        <div className="pct-field-row">
          <div className="pct-field">
            <label className="pct-label">Số phòng ngủ</label>
            <input
              className="pct-input"
              type="text"
              name="soPhongNgu"
              value={form.soPhongNgu}
              onChange={handleChange}
              placeholder="VD: 2"
            />
          </div>

          <div className="pct-field">
            <label className="pct-label">Số phòng vệ sinh</label>
            <input
              className="pct-input"
              type="text"
              name="soPhongVS"
              value={form.soPhongVS}
              onChange={handleChange}
              placeholder="VD: 1"
            />
          </div>

          <div className="pct-field">
            <label className="pct-label">Tầng</label>
            <input
              className="pct-input"
              type="text"
              name="tangSo"
              value={form.tangSo}
              onChange={handleChange}
              placeholder="VD: 12"
            />
          </div>
        </div>

        <div className="pct-field">
          <label className="pct-label">Hướng</label>
          <select
            className="pct-input"
            name="huong"
            value={form.huong}
            onChange={handleChange}
          >
            <option value="">Chọn</option>
            <option>Đông</option>
            <option>Tây</option>
            <option>Nam</option>
            <option>Bắc</option>
            <option>Đông Nam</option>
            <option>Đông Bắc</option>
            <option>Tây Nam</option>
            <option>Tây Bắc</option>
          </select>
        </div>

        <div className="pct-field">
          <label className="pct-label">Giấy tờ pháp lý</label>
          <select
            className="pct-input"
            name="phapLy"
            value={form.phapLy}
            onChange={handleChange}
          >
            <option value="">Chọn</option>
            <option>Sổ hồng</option>
            <option>Hợp đồng mua bán</option>
            <option>Giấy tờ khác</option>
          </select>
        </div>

        <div className="pct-field">
          <label className="pct-label">Nội thất</label>
          <select
            className="pct-input"
            name="noiThat"
            value={form.noiThat}
            onChange={handleChange}
          >
            <option value="">Chọn</option>
            <option>Hoàn thiện cơ bản</option>
            <option>Đầy đủ nội thất</option>
            <option>Chưa có nội thất</option>
          </select>
        </div>
      </section>

      {/* ===== Giá & diện tích ===== */}
      <section className="pct-section">
        <h3 className="pct-section-title">Giá &amp; diện tích</h3>

        <div className="pct-field-row">
          <div className="pct-field">
            <label className="pct-label">
              Diện tích (m²) <span className="pct-required">*</span>
            </label>
            <input
              className="pct-input"
              type="number"
              min="0"
              name="dienTich"
              value={form.dienTich}
              onChange={handleChange}
              placeholder="VD: 35"
            />
            {errors.dienTich && (
              <div className="pct-error">{errors.dienTich}</div>
            )}
          </div>

          <div className="pct-field">
            <label className="pct-label">
              {isRent ? "Giá thuê (VND/tháng)" : "Giá bán (VND)"}{" "}
              <span className="pct-required">*</span>
            </label>
            <input
              className="pct-input"
              type="number"
              min="0"
              name="gia"
              value={form.gia}
              onChange={handleChange}
              placeholder="VD: 1500000000"
            />
            {errors.gia && <div className="pct-error">{errors.gia}</div>}
          </div>
        </div>
      </section>

      {/* ===== Nút hành động ===== */}
      <div className="pct-actions-row" style={{ marginTop: 12 }}>
        <button
          type="button"
          className="pct-btn pct-btn-primary"
          onClick={handleSubmit}
          disabled={busy}
        >
          {busy ? "Đang đăng..." : isRent ? "Đăng tin cho thuê" : "Đăng tin"}
        </button>
      </div>

      <SimpleModal
        open={modalOpen}
        title={modalTitle}
        message={modalMessage}
        primaryLabel={modalPrimaryLabel}
        onPrimary={onModalPrimary}
        secondaryLabel={modalSecondaryLabel}
        onSecondary={onModalSecondary}
      />
    </>
  );
}
