// src/components/FormDat.jsx
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

const MEMBERSHIP_TX_KEY = "membershipTransactions";
const ONE_MONTH_MS = 30 * 24 * 60 * 60 * 1000;
const POSTS_KEY = "posts";
const DRAFT_MEDIA_KEY = "postDraftMedia";

/* ===== LẤY USER HIỆN TẠI ===== */
function getCurrentUserId() {
  try {
    const currentUser = JSON.parse(
      localStorage.getItem("currentUser") || "null"
    );
    if (!currentUser) return null;
    return currentUser.id || currentUser.phone || null;
  } catch {
    return null;
  }
}

/* ===== TÌM GÓI HỘI VIÊN ACTIVE MỚI NHẤT CỦA USER ===== */
function getUserActiveMembership(userId) {
  if (!userId) return null;

  try {
    const raw = localStorage.getItem(MEMBERSHIP_TX_KEY) || "[]";
    const list = JSON.parse(raw);
    const now = Date.now();

    const active = list.filter((tx) => {
      if (tx.status !== "SUCCESS") return false;

      const txUserId = tx.userId || tx.ownerId || null;
      if (txUserId !== userId) return false;

      const createdMs = new Date(tx.createdAt).getTime();
      if (!createdMs || Number.isNaN(createdMs)) return false;

      const durationMs =
        typeof tx.durationMs === "number" && tx.durationMs > 0
          ? tx.durationMs
          : ONE_MONTH_MS;

      return createdMs + durationMs > now;
    });

    if (!active.length) return null;

    active.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    const latest = active[0];

    let priorityLevel = 1;
    const durationMs =
      typeof latest.durationMs === "number" && latest.durationMs > 0
        ? latest.durationMs
        : ONE_MONTH_MS;

    if (durationMs >= 3 * ONE_MONTH_MS) priorityLevel = 2;

    return {
      planId: latest.planId || null,
      priorityLevel,
      durationMs,
      isMember: true,
    };
  } catch {
    return null;
  }
}

/* ===== đếm số post trong ngày của user (fallback) ===== */
function getTodayPostCountFallback(userId) {
  try {
    const raw = localStorage.getItem(POSTS_KEY) || "[]";
    const list = JSON.parse(raw);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const start = today.getTime();
    const end = start + 24 * 60 * 60 * 1000;
    return list.filter((p) => {
      const createdMs = p.createdAt ? new Date(p.createdAt).getTime() : NaN;
      if (!createdMs || Number.isNaN(createdMs)) return false;
      const ownerMatch = userId ? p.ownerId === userId : true;
      return ownerMatch && createdMs >= start && createdMs < end;
    }).length;
  } catch {
    return 0;
  }
}

/* ===== Simple modal for messages ===== */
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
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.35)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000,
      }}
    >
      <div
        style={{
          width: "min(520px,92vw)",
          background: "#fff",
          borderRadius: 10,
          padding: 18,
          boxShadow: "0 12px 40px rgba(0,0,0,0.12)",
        }}
      >
        {title && <h3 style={{ marginTop: 0 }}>{title}</h3>}
        <div style={{ whiteSpace: "pre-wrap", marginTop: 6 }}>{message}</div>
        <div
          style={{
            display: "flex",
            gap: 8,
            justifyContent: "flex-end",
            marginTop: 12,
          }}
        >
          {secondaryLabel && (
            <button
              type="button"
              onClick={onSecondary}
              style={{
                background: "#f3f4f6",
                border: "none",
                padding: "8px 12px",
                borderRadius: 8,
              }}
            >
              {secondaryLabel}
            </button>
          )}
          {primaryLabel && (
            <button
              type="button"
              onClick={onPrimary}
              style={{
                background: "#0f172a",
                color: "#fff",
                border: "none",
                padding: "8px 12px",
                borderRadius: 8,
              }}
            >
              {primaryLabel}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/* ===== best-effort gọi decrementQuota nếu tồn tại ===== */
async function tryDecrementQuota(userId, amount = 1) {
  try {
    const globalSvc =
      typeof window !== "undefined" ? window.quotaService : null;
    let localSvc = null;
    try {
      // eslint-disable-next-line global-require
      localSvc = require("../services/quotaService");
    } catch {}
    const svc = globalSvc || localSvc;
    if (svc && typeof svc.decrementQuota === "function") {
      const maybe = svc.decrementQuota(userId, amount);
      if (maybe instanceof Promise) await maybe.catch(() => {});
    }
  } catch {
    // ignore
  }
}

/* ===== try checkDailyQuota if available (sync/async) ===== */
async function tryCheckDailyQuota(userId) {
  try {
    const globalSvc =
      typeof window !== "undefined" ? window.quotaService : null;
    let localSvc = null;
    try {
      // eslint-disable-next-line global-require
      localSvc = require("../services/quotaService");
    } catch {}
    const svc = globalSvc || localSvc;
    if (svc && typeof svc.checkDailyQuota === "function") {
      const maybe = svc.checkDailyQuota(userId);
      const result = maybe instanceof Promise ? await maybe : maybe;
      return result;
    }
  } catch {
    // ignore
  }

  // fallback: non-member -> 2/day, member ->5/day
  try {
    const membership = getUserActiveMembership(userId);
    const max = membership ? 5 : 2;
    const used = getTodayPostCountFallback(userId);
    const allowed = used < max;
    return {
      allowed,
      usedToday: used,
      maxPerDay: max,
      isMember: !!membership,
      reason: allowed ? null : membership ? "member-exhausted" : "non-member",
      message: allowed
        ? "Được phép đăng"
        : membership
        ? "Bạn đã dùng hết lượt đăng hôm nay."
        : "Bạn đã dùng hết lượt đăng hôm nay. Hãy đăng ký hội viên để tăng hạn mức.",
      membershipLink: "/membership",
    };
  } catch {
    return { allowed: true };
  }
}

/** ================== API CONFIG (giống FormCanho) ================== */
const API_BASE = process.env.REACT_APP_API_BASE_URL || "";
const POSTS_CREATE_API_PATH = "/api/listings/posts"; // giữ y chang FormCanho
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

/* ===== Component ===== */
// ✅ thêm categoryId, postTypeId, mediaFiles giống Canho
export default function FormDat({
  estateType,
  categoryId,
  postTypeId,
  mediaFiles = [],
}) {
  const navigate = useNavigate();
  const isRent = estateType === "Cho thuê";

  // form state
  const [form, setForm] = useState({
    projectName: "",
    address: "", // auto build
    phanKhu: "",
    maLo: "",
    landType: "",
    direction: "",
    legal: "",
    landArea: "",
    width: "",
    length: "",
    price: "",
    title: "",
    description: "",

    // địa chỉ giống FormCanho
    tinhTP: "",
    quanHuyen: "",
    phuongXa: "",
    duong: "",
  });

  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  // modal
  const [modalOpen, setModalOpen] = useState(false);
  const [modalOpts, setModalOpts] = useState({
    title: "",
    message: "",
    primaryLabel: "Đóng",
    secondaryLabel: null,
    onPrimary: null,
    onSecondary: null,
  });

  const openModal = (opts = {}) => {
    setModalOpts({
      title: opts.title || "Thông báo",
      message: opts.message || "",
      primaryLabel: opts.primaryLabel || "Đóng",
      secondaryLabel: opts.secondaryLabel || null,
      onPrimary: opts.onPrimary || (() => setModalOpen(false)),
      onSecondary: opts.onSecondary || (() => setModalOpen(false)),
    });
    setModalOpen(true);
  };
  const closeModal = () => setModalOpen(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  /** ================== LOCATION STATE (giống FormCanho) ================== */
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

  // load provinces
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

  // load districts
  useEffect(() => {
    (async () => {
      if (!provinceCode) {
        setDistricts([]);
        setDistrictCode("");
        setWards([]);
        setWardCode("");
        setForm((prev) => ({
          ...prev,
          tinhTP: "",
          quanHuyen: "",
          phuongXa: "",
        }));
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

  // load wards
  useEffect(() => {
    (async () => {
      if (!districtCode) {
        setWards([]);
        setWardCode("");
        setForm((prev) => ({ ...prev, quanHuyen: "", phuongXa: "" }));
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

  // auto build address full
  useEffect(() => {
    const full = [form.duong, form.phuongXa, form.quanHuyen, form.tinhTP]
      .map((s) => (s || "").trim())
      .filter(Boolean)
      .join(", ");
    setForm((prev) => ({ ...prev, address: full }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.duong, form.phuongXa, form.quanHuyen, form.tinhTP]);

  /** ================== VALIDATION ================== */
  const validate = () => {
    const next = {};

    if (!provinceCode) next.tinhTP = "Vui lòng chọn Tỉnh/TP";
    if (!districtCode) next.quanHuyen = "Vui lòng chọn Quận/Huyện";
    if (!wardCode) next.phuongXa = "Vui lòng chọn Phường/Xã";
    if (!form.duong.trim()) next.duong = "Vui lòng nhập Đường";

    if (!form.landType) next.landType = "Vui lòng chọn loại hình đất";
    if (!form.landArea) next.landArea = "Vui lòng nhập diện tích đất";
    if (!form.price) next.price = "Vui lòng nhập giá";
    if (!form.title.trim()) next.title = "Vui lòng nhập tiêu đề tin";
    if (!form.description.trim()) next.description = "Vui lòng nhập mô tả";

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  /** ================== ✅ API: CREATE POST (giống FormCanho) ================== */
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

    // ✅ dùng id từ PostCreate truyền xuống (fallback hợp lý cho Đất)
    const category_id = Number.isFinite(Number(categoryId))
      ? Number(categoryId)
      : 3;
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

    // ✅ details cho Đất (bạn có thể chỉnh mapping sau nếu BE yêu cầu khác)
    const details_json = {
      legal: form.legal || null,
      direction: form.direction || null,
      land_type: form.landType || null,
      width: toNumberOrNull(form.width),
      length: toNumberOrNull(form.length),
      project_name: form.projectName || null,
      phan_khu: form.phanKhu || null,
      ma_lo: form.maLo || null,
    };

    const other_info_json = {};

    const fd = new FormData();
    fd.append("title", form.title || "");
    fd.append("description", form.description || "");

    fd.append("address", JSON.stringify(address_json));
    fd.append("location", JSON.stringify(location_json));
    fd.append("details", JSON.stringify(details_json));
    fd.append("other_info", JSON.stringify(other_info_json));

    // ✅ area/price theo BE (giống Canho)
    fd.append("area", String(form.landArea));
    fd.append("price", String(form.price));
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
  const handleSubmit = async () => {
    if (busy) return;
    if (!validate()) return;

    setBusy(true);
    try {
      const ownerId =
        getCurrentUserId() || localStorage.getItem("accessToken") || "guest";

      // ✅ quota check giữ như form cũ
      const quota = await tryCheckDailyQuota(ownerId);
      if (!quota?.allowed) {
        if (quota?.reason === "non-member") {
          openModal({
            title: "Hết lượt đăng hôm nay",
            message:
              quota?.message ||
              "Bạn đã dùng hết lượt đăng hôm nay. Đăng ký hội viên để tăng hạn mức.",
            primaryLabel: "Đóng",
            onPrimary: () => closeModal(),
            secondaryLabel: "Đăng ký hội viên",
            onSecondary: () => {
              closeModal();
              navigate(quota?.membershipLink || "/membership");
            },
          });
          setBusy(false);
          return;
        }
        openModal({
          title: "Hết lượt đăng hôm nay",
          message: quota?.message || "Bạn đã dùng hết lượt đăng hôm nay.",
          primaryLabel: "Đóng",
          onPrimary: () => closeModal(),
        });
        setBusy(false);
        return;
      }

      const created = await apiCreatePost();
      if (!created) {
        setBusy(false);
        return;
      }

      // ✅ clear draft media + bắn event (giống Canho)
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

      // best-effort decrement quota (nếu bạn vẫn muốn giữ)
      await tryDecrementQuota(ownerId, 1);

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
      console.error("FormDat submit error", err);
      openModal({
        title: "Lỗi",
        message: "Có lỗi khi đăng tin. Vui lòng thử lại.",
        primaryLabel: "Đóng",
        onPrimary: () => closeModal(),
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="pct-card pct-form-card">
      {/* ========== ĐỊA CHỈ BĐS VÀ HÌNH ẢNH ========== */}
      <section className="pct-section">
        <h3 className="pct-section-title">Địa chỉ BĐS và Hình ảnh</h3>

        <div className="pct-field-col">
          <div className="pct-field">
            <label className="pct-label">Tên dự án đất nền</label>
            <input
              className="pct-input"
              type="text"
              name="projectName"
              value={form.projectName}
              onChange={handleChange}
              placeholder="Nhập tên dự án đất nền"
            />
          </div>

          <p className="pct-help-text">
            Không tìm thấy dự án cần đăng tin?{" "}
            <button type="button" className="pct-link-inline">
              Yêu cầu thêm dự án
            </button>
          </p>

          {/* ✅ Địa chỉ giống FormCanho */}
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
              placeholder="Số lô / đường (VD: 123 Nguyễn Văn Linh)"
            />
            {errors.duong && <div className="pct-error">{errors.duong}</div>}
          </div>

          <div className="pct-help-text" style={{ marginTop: 6 }}>
            Địa chỉ hiển thị: <b>{form.address || "—"}</b>
          </div>
        </div>
      </section>

      {/* ========== VỊ TRÍ BĐS ========== */}
      <section className="pct-section">
        <h3 className="pct-section-title">Vị trí BĐS</h3>

        <div className="pct-field-row">
          <div className="pct-field">
            <label className="pct-label">Tên phân khu</label>
            <input
              className="pct-input"
              type="text"
              name="phanKhu"
              value={form.phanKhu}
              onChange={handleChange}
              placeholder="VD: Phân khu A"
            />
          </div>
        </div>

        <div className="pct-field-row">
          <div className="pct-field">
            <label className="pct-label">Mã lô</label>
            <input
              className="pct-input"
              type="text"
              name="maLo"
              value={form.maLo}
              onChange={handleChange}
              placeholder="VD: Lô A12"
            />
          </div>
        </div>

        <label className="pct-checkbox">
          <input type="checkbox" />
          <span>Hiển thị mã lô trong tin rao</span>
        </label>
      </section>

      {/* ========== THÔNG TIN CHI TIẾT ========== */}
      <section className="pct-section">
        <h3 className="pct-section-title">Thông tin chi tiết</h3>

        <div className="pct-field-row">
          <div className="pct-field">
            <label className="pct-label">
              Loại hình đất <span className="pct-required">*</span>
            </label>
            <select
              className="pct-input"
              name="landType"
              value={form.landType}
              onChange={handleChange}
            >
              <option value="">Chọn loại hình</option>
              <option>Đất nền dự án</option>
              <option>Đất thổ cư</option>
              <option>Đất nông nghiệp</option>
              <option>Đất khác</option>
            </select>
            {errors.landType && (
              <div className="pct-error">{errors.landType}</div>
            )}
          </div>
        </div>

        <div className="pct-field-row">
          <div className="pct-field">
            <label className="pct-label">Hướng đất</label>
            <select
              className="pct-input"
              name="direction"
              value={form.direction}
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
        </div>
      </section>

      {/* ========== THÔNG TIN KHÁC ========== */}
      <section className="pct-section">
        <h3 className="pct-section-title">Thông tin khác</h3>

        <div className="pct-field-row">
          <div className="pct-field">
            <label className="pct-label">
              Giấy tờ pháp lý <span className="pct-required">*</span>
            </label>
            <select
              className="pct-input"
              name="legal"
              value={form.legal}
              onChange={handleChange}
            >
              <option value="">Chọn</option>
              <option>Sổ đỏ</option>
              <option>Sổ hồng</option>
              <option>Giấy tờ khác</option>
            </select>
          </div>
        </div>
      </section>

      {/* ========== DIỆN TÍCH & GIÁ ========== */}
      <section className="pct-section">
        <h3 className="pct-section-title">Diện tích &amp; giá</h3>

        <div className="pct-field-row">
          <div className="pct-field">
            <label className="pct-label">
              Diện tích đất <span className="pct-required">*</span>
            </label>
            <input
              className="pct-input"
              type="number"
              min="0"
              name="landArea"
              value={form.landArea}
              onChange={handleChange}
              placeholder="m²"
            />
            {errors.landArea && (
              <div className="pct-error">{errors.landArea}</div>
            )}
          </div>
        </div>

        <div className="pct-field-row">
          <div className="pct-field">
            <label className="pct-label">Chiều ngang</label>
            <input
              className="pct-input"
              type="number"
              min="0"
              name="width"
              value={form.width}
              onChange={handleChange}
              placeholder="m"
            />
          </div>

          <div className="pct-field">
            <label className="pct-label">Chiều dài</label>
            <input
              className="pct-input"
              type="number"
              min="0"
              name="length"
              value={form.length}
              onChange={handleChange}
              placeholder="m"
            />
          </div>
        </div>

        <div className="pct-field-row">
          <div className="pct-field">
            <label className="pct-label">
              {isRent ? "Giá thuê/tháng" : "Giá bán"}{" "}
              <span className="pct-required">*</span>
            </label>
            <input
              className="pct-input"
              type="number"
              min="0"
              name="price"
              value={form.price}
              onChange={handleChange}
              placeholder="VND"
            />
            {errors.price && <div className="pct-error">{errors.price}</div>}
          </div>
        </div>
      </section>

      {/* ========== TIÊU ĐỀ & MÔ TẢ CHI TIẾT ========== */}
      <section className="pct-section">
        <h3 className="pct-section-title">
          Tiêu đề tin đăng và Mô tả chi tiết
        </h3>

        <div className="pct-field-col">
          <div className="pct-field">
            <label className="pct-label">
              Tiêu đề tin đăng <span className="pct-required">*</span>
            </label>
            <input
              className="pct-input"
              type="text"
              name="title"
              value={form.title}
              onChange={handleChange}
              placeholder="Ví dụ: Bán đất 100m², thổ cư 50m², mặt tiền đường lớn..."
            />
            <div className="pct-help-text">{form.title.length}/70 kí tự</div>
            {errors.title && <div className="pct-error">{errors.title}</div>}
          </div>

          <div className="pct-field">
            <label className="pct-label">
              Mô tả chi tiết <span className="pct-required">*</span>
            </label>
            <textarea
              className="pct-textarea"
              rows={5}
              name="description"
              value={form.description}
              onChange={handleChange}
              placeholder="Nên có: loại đất, vị trí, diện tích, thổ cư, pháp lý, hạ tầng xung quanh..."
            />
            <div className="pct-help-text">
              {form.description.length}/1500 kí tự
            </div>
            {errors.description && (
              <div className="pct-error">{errors.description}</div>
            )}
          </div>
        </div>
      </section>

      {/* ========== NÚT ĐĂNG TIN ========== */}
      <div className="pct-actions-row">
        <button
          type="button"
          className="pct-btn pct-btn-primary"
          onClick={handleSubmit}
          disabled={busy}
        >
          {busy ? "Đang đăng..." : isRent ? "Đăng tin cho thuê" : "Đăng tin"}
        </button>
      </div>

      {/* Modal */}
      <SimpleModal
        open={modalOpen}
        title={modalOpts.title}
        message={modalOpts.message}
        primaryLabel={modalOpts.primaryLabel}
        onPrimary={modalOpts.onPrimary}
        secondaryLabel={modalOpts.secondaryLabel}
        onSecondary={modalOpts.onSecondary}
      />
    </div>
  );
}
