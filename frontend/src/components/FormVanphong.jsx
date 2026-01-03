// src/components/FormVanphong.jsx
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

  // fallback: non-member ->2/day, member ->5/day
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

/** ================== API CONFIG (GIỐNG FORM CANHO) ================== */
const API_BASE = process.env.REACT_APP_API_BASE_URL || "";
const POSTS_CREATE_API_PATH = "/api/listings/posts";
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

/** ================== LOCATION (public/locations) giống FormCanho ================== */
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

/**
 * ✅ Nhận props giống FormCanho để upload ảnh:
 * - categoryId
 * - postTypeId
 * - mediaFiles (File[])
 */
export default function FormVanphong({
  estateType,
  categoryId,
  postTypeId,
  mediaFiles = [],
}) {
  const navigate = useNavigate();
  const isRent = estateType === "Cho thuê";

  // ===== STATE FORM =====
  const [form, setForm] = useState({
    projectName: "",
    address: "", // auto build
    maCan: "",
    block: "",
    tang: "",
    officeType: "",
    direction: "",
    legal: "",
    interior: "",
    area: "",
    price: "",
    title: "",
    description: "",

    // ✅ địa chỉ dạng chọn tỉnh/huyện/xã + đường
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
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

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

  // set ward name
  useEffect(() => {
    if (wardObj?.name) setForm((prev) => ({ ...prev, phuongXa: wardObj.name }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wardCode]);

  // auto build full address
  useEffect(() => {
    const full = [form.duong, form.phuongXa, form.quanHuyen, form.tinhTP]
      .map((s) => (s || "").trim())
      .filter(Boolean)
      .join(", ");
    setForm((prev) => ({ ...prev, address: full }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.duong, form.phuongXa, form.quanHuyen, form.tinhTP]);

  const validate = () => {
    const next = {};

    // ✅ validate địa chỉ giống FormCanho
    if (!provinceCode) next.tinhTP = "Vui lòng chọn Tỉnh/TP";
    if (!districtCode) next.quanHuyen = "Vui lòng chọn Quận/Huyện";
    if (!wardCode) next.phuongXa = "Vui lòng chọn Phường/Xã";
    if (!form.duong.trim()) next.duong = "Vui lòng nhập Đường";

    if (!form.officeType) next.officeType = "Vui lòng chọn loại hình";
    if (!form.area) next.area = "Vui lòng nhập diện tích";
    if (!form.price) next.price = "Vui lòng nhập giá";
    if (!form.title.trim()) next.title = "Vui lòng nhập tiêu đề tin";
    if (!form.description.trim()) next.description = "Vui lòng nhập mô tả";

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  /** ================== ✅ API CREATE POST (GIỐNG CANHO) ================== */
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

    // ✅ bạn chỉnh fallback này theo BE nếu cần
    const category_id = Number.isFinite(Number(categoryId))
      ? Number(categoryId)
      : 4; // Văn phòng/Mặt bằng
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
      full: form.address,
    };

    const location_json = {
      province_code: provinceCode || null,
      district_code: districtCode || null,
      ward_code: wardCode || null,
      lat: null,
      lng: null,
    };

    const details_json = {
      legal: form.legal || null,
      floors: form.tang ? toNumberOrNull(form.tang) : null,
      bedrooms: null,
      bathrooms: null,
      direction: form.direction || null,
      interior: form.interior || null,
      office_type: form.officeType || null,
      block: form.block || null,
      ma_can: form.maCan || null,
      project_name: form.projectName || null,
    };

    const other_info_json = {};

    const fd = new FormData();
    fd.append("title", form.title || "");
    fd.append("description", form.description || "");

    fd.append("address", JSON.stringify(address_json));
    fd.append("location", JSON.stringify(location_json));
    fd.append("details", JSON.stringify(details_json));
    fd.append("other_info", JSON.stringify(other_info_json));

    fd.append("area", String(form.area || ""));
    fd.append("price", String(form.price || ""));
    fd.append("post_type_id", String(post_type_id));
    fd.append("category_id", String(category_id));

    // ✅ upload ảnh giống FormCanho
    const imageFiles = (Array.isArray(mediaFiles) ? mediaFiles : []).filter(
      (f) => f && typeof f.type === "string" && f.type.startsWith("image/")
    );
    imageFiles.forEach((f) => fd.append("images", f, f.name));

    const res = await fetch(buildApiUrl(POSTS_CREATE_API_PATH), {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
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

  const handleSubmit = async () => {
    if (busy) return;
    if (!validate()) return;

    setBusy(true);
    try {
      const ownerId =
        getCurrentUserId() || localStorage.getItem("accessToken") || "guest";

      // check quota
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

      // ✅ gọi API tạo bài đăng
      const created = await apiCreatePost();
      if (!created) {
        setBusy(false);
        return;
      }

      // decrement quota
      await tryDecrementQuota(ownerId, 1);

      // clear draft media
      try {
        localStorage.removeItem(DRAFT_MEDIA_KEY);
      } catch {}

      // dispatch event
      try {
        window.dispatchEvent(
          new CustomEvent("post:created", { detail: { ownerId } })
        );
      } catch {}

      const newId = created?.id;
      if (newId) navigate(`/post/${newId}`);
      else
        openModal({
          title: "Đăng tin thành công",
          message: "Bài đăng đã được tạo.",
          primaryLabel: "Đóng",
          onPrimary: () => closeModal(),
        });
    } catch (err) {
      console.error("FormVanphong submit error", err);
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
        <h3 className="pct-section-title">Tên toà nhà/khu dân cư/dự án</h3>

        <div className="pct-field-col">
          <div className="pct-field">
            <input
              type="text"
              className="pct-input"
              name="projectName"
              value={form.projectName}
              onChange={handleChange}
              placeholder="Nhập tên toà nhà, khu dân cư hoặc dự án"
            />
          </div>

          <p className="pct-help-text">
            Không tìm thấy dự án cần đăng tin?{" "}
            <button type="button" className="pct-link-inline">
              Yêu cầu thêm dự án
            </button>
          </p>

          {/* ✅ Thay input địa chỉ -> 3 select + đường */}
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
              type="text"
              className="pct-input"
              name="duong"
              value={form.duong}
              onChange={handleChange}
              placeholder="Số nhà / đường (VD: 12 Nguyễn Trãi)"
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
            <label className="pct-label">Mã căn</label>
            <input
              type="text"
              className="pct-input"
              name="maCan"
              value={form.maCan}
              onChange={handleChange}
              placeholder="VD: VP-12A"
            />
          </div>
        </div>

        <div className="pct-field-row">
          <div className="pct-field">
            <label className="pct-label">Block/Tháp</label>
            <input
              type="text"
              className="pct-input"
              name="block"
              value={form.block}
              onChange={handleChange}
              placeholder="VD: Tháp A"
            />
          </div>
        </div>

        <div className="pct-field-row">
          <div className="pct-field">
            <label className="pct-label">Tầng số</label>
            <input
              type="number"
              className="pct-input"
              min="0"
              name="tang"
              value={form.tang}
              onChange={handleChange}
              placeholder="VD: 5"
            />
          </div>
        </div>

        <label className="pct-checkbox">
          <input type="checkbox" />
          <span>Hiển thị mã căn hộ rao tin</span>
        </label>
      </section>

      {/* ========== THÔNG TIN CHI TIẾT ========== */}
      <section className="pct-section">
        <h3 className="pct-section-title">Thông tin chi tiết</h3>

        <div className="pct-field-row">
          <div className="pct-field">
            <label className="pct-label">
              Loại hình văn phòng <span className="pct-required">*</span>
            </label>
            <select
              className="pct-input"
              name="officeType"
              value={form.officeType}
              onChange={handleChange}
            >
              <option value="">Chọn loại hình</option>
              <option>Văn phòng</option>
              <option>Mặt bằng kinh doanh</option>
              <option>Shophouse</option>
              <option>Ki-ốt</option>
              <option>Loại khác</option>
            </select>
            {errors.officeType && (
              <div className="pct-error">{errors.officeType}</div>
            )}
          </div>
        </div>

        <div className="pct-field-row">
          <div className="pct-field">
            <label className="pct-label">Hướng cửa chính</label>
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
              <option>Hợp đồng thuê</option>
              <option>Giấy tờ khác</option>
            </select>
          </div>

          <div className="pct-field">
            <label className="pct-label">Tình trạng nội thất</label>
            <select
              className="pct-input"
              name="interior"
              value={form.interior}
              onChange={handleChange}
            >
              <option value="">Chọn</option>
              <option>Không nội thất</option>
              <option>Cơ bản</option>
              <option>Đầy đủ</option>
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
              Diện tích <span className="pct-required">*</span>
            </label>
            <input
              type="number"
              className="pct-input"
              min="0"
              name="area"
              value={form.area}
              onChange={handleChange}
              placeholder="m²"
            />
            {errors.area && <div className="pct-error">{errors.area}</div>}
          </div>
        </div>

        <div className="pct-field-row">
          <div className="pct-field">
            <label className="pct-label">
              {isRent ? "Giá thuê/tháng" : "Giá bán"}{" "}
              <span className="pct-required">*</span>
            </label>
            <input
              type="number"
              className="pct-input"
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
              type="text"
              className="pct-input"
              name="title"
              value={form.title}
              onChange={handleChange}
              placeholder="Ví dụ: Cho thuê mặt bằng kinh doanh 200m², mặt tiền đường lớn..."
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
              placeholder="Nên có: loại văn phòng/mặt bằng, vị trí, tiện ích, diện tích, pháp lý, nội thất..."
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

      {/* ========== ACTION BUTTON ========== */}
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
