// src/pages/PostCreate.jsx
import React, { useState, useRef, useEffect } from "react";
import "../styles/PostCreate.css";

import Header from "../components/header";
import Footer from "../components/footer";

// 5 form component
import FormCanho from "../components/FormCanho";
import FormNhao from "../components/FormNhao";
import FormDat from "../components/FormDat";
import FormVanphong from "../components/FormVanphong";
import FormPhongtro from "../components/FormPhongtro";

// try to use quotaService if available
let quotaService = null;
try {
  // eslint-disable-next-line import/no-unresolved
  quotaService = require("../services/quotaService");
} catch (e) {
  quotaService = null;
}

/** =================== API CONFIG =================== */
const API_BASE = process.env.REACT_APP_API_BASE_URL || ""; // vd: "http://127.0.0.1:8000"
const buildApiUrl = (path) => (API_BASE ? `${API_BASE}${path}` : path);

const CATEGORIES_API_PATH = "/api/listings/categories/";
const POST_TYPES_API_PATH = "/api/listings/post-types/";

// fallback nếu API lỗi
const FALLBACK_CATEGORIES = [
  { id: 1, name: "Căn hộ/Chung cư" },
  { id: 2, name: "Nhà riêng" },
  { id: 3, name: "Đất nền" },
  { id: 4, name: "Văn phòng" },
  { id: 5, name: "Mặt bằng kinh doanh" },
  { id: 6, name: "Phòng trọ" },
];

const FALLBACK_POST_TYPES = [
  { id: 1, name: "Bán" },
  { id: 2, name: "Cho thuê" },
];

function normalizeSimpleList(raw) {
  const arr = Array.isArray(raw)
    ? raw
    : Array.isArray(raw?.results)
    ? raw.results
    : [];
  return arr
    .map((x) => {
      const id = x?.id ?? x?.pk ?? x?.value ?? null;
      const name = x?.name ?? x?.title ?? x?.label ?? "";
      if (!id || !name) return null;
      return { id: Number(id), name: String(name) };
    })
    .filter(Boolean);
}

function getPostTypeIdByEstateType(postTypes, estateType) {
  if (!Array.isArray(postTypes) || !postTypes.length) return null;
  const et = String(estateType || "").toLowerCase();

  if (et.includes("bán")) {
    const found =
      postTypes.find((x) => String(x.name).toLowerCase().includes("bán")) ||
      postTypes.find((x) => String(x.name).toLowerCase().includes("ban"));
    return found?.id ?? null;
  }

  if (et.includes("thuê")) {
    const found =
      postTypes.find((x) => String(x.name).toLowerCase().includes("thuê")) ||
      postTypes.find((x) => String(x.name).toLowerCase().includes("thue"));
    return found?.id ?? null;
  }

  return null;
}

/** =================== CŨ: constants =================== */
const PREFIX = "Bất động sản - ";

const POSTS_KEY = "posts";
const MEMBERSHIP_TX_KEY = "membershipTransactions";
const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const ONE_MONTH_MS = 30 * 24 * 60 * 60 * 1000;

// ---------- fallback helpers (only used if quotaService isn't provided) ----------
function getCurrentUserIdFallback() {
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

function getUserActiveMembershipFallback(userId) {
  if (!userId) return null;
  try {
    const raw = localStorage.getItem(MEMBERSHIP_TX_KEY) || "[]";
    const list = JSON.parse(raw);
    const now = Date.now();

    const active = list.filter((tx) => {
      if (seen(tx?.status) !== "SUCCESS") return false;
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
    active.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const latest = active[0];

    let priorityLevel = 1;
    const durationMs =
      typeof latest.durationMs === "number" && latest.durationMs > 0
        ? latest.durationMs
        : ONE_MONTH_MS;
    if (durationMs >= 3 * ONE_MONTH_MS) priorityLevel = 2;

    return { planId: latest.planId || null, priorityLevel, isMember: true };
  } catch {
    return null;
  }

  function seen(v) {
    return v == null ? "" : String(v);
  }
}

function getTodayPostCountFallback(userId) {
  try {
    const raw = localStorage.getItem(POSTS_KEY) || "[]";
    const list = JSON.parse(raw);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const start = today.getTime();
    const end = start + ONE_DAY_MS;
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

// ---------- Simple modal (inline) ----------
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
          <button type="button" onClick={onPrimary} style={primaryBtnStyle}>
            {primaryLabel || "Đóng"}
          </button>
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
  width: "min(560px, 92vw)",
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

// ---------- helper ----------
function getPureCategory(fullLabel) {
  if (!fullLabel) return "";
  return fullLabel.startsWith(PREFIX)
    ? fullLabel.slice(PREFIX.length).trim()
    : fullLabel;
}

// ---------- Component ----------
export default function PostCreate() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalPayload, setModalPayload] = useState({});

  const [category, setCategory] = useState(""); // label "Bất động sản - ..."
  const [estateType, setEstateType] = useState(""); // "Cần bán" | "Cho thuê"

  /** categoryId + postTypeId từ API */
  const [categoryId, setCategoryId] = useState(null);
  const [postTypeId, setPostTypeId] = useState(null);

  /** data từ API */
  const [apiCategories, setApiCategories] = useState(FALLBACK_CATEGORIES);
  const [apiPostTypes, setApiPostTypes] = useState(FALLBACK_POST_TYPES);

  // quota state: ✅ CHỈ HIỂN THỊ (KHÔNG CHẶN)
  const [hasMembershipFlag, setHasMembershipFlag] = useState(false);
  const [maxPerDay, setMaxPerDay] = useState(0);
  const [usedToday, setUsedToday] = useState(0);
  const [membershipLink, setMembershipLink] = useState("/membership");

  // media (giữ File để upload)
  const [media, setMedia] = useState([]);
  const fileInputRef = useRef(null);
  const MAX_FILES = 10;
  const MAX_SIZE_MB = 10;

  // ✅ chỉ lưu draft preview (id/type/src) – KHÔNG lưu File vào localStorage
  const persistDraftMedia = (items) => {
    try {
      const slim = (items || []).map(({ id, type, src }) => ({
        id,
        type,
        src,
      }));
      localStorage.setItem("postDraftMedia", JSON.stringify(slim));
    } catch {}
  };

  // ------ refreshQuota: ✅ CHỈ FETCH ĐỂ HIỂN THỊ, KHÔNG MODAL/CHẶN ------
  async function refreshQuota(userIdParam = null) {
    let userId = userIdParam;
    try {
      if (!userId) {
        if (
          quotaService &&
          typeof quotaService.getCurrentUserId === "function"
        ) {
          userId = quotaService.getCurrentUserId();
          if (userId instanceof Promise) userId = await userId;
        } else if (
          quotaService &&
          typeof quotaService.getCurrentUser === "function"
        ) {
          const u = quotaService.getCurrentUser();
          const user = u instanceof Promise ? await u : u;
          userId = user?.id || user?.phone || null;
        } else {
          userId = getCurrentUserIdFallback();
        }
      }
    } catch {
      userId = getCurrentUserIdFallback();
    }

    // ưu tiên quotaService nếu có (thường gọi BE)
    if (quotaService && typeof quotaService.checkDailyQuota === "function") {
      try {
        const maybe = quotaService.checkDailyQuota(userId);
        const q = maybe instanceof Promise ? await maybe : maybe;

        const used = typeof q?.usedToday === "number" ? q.usedToday : 0;
        const max =
          typeof q?.maxPerDay === "number" ? q.maxPerDay : q?.isMember ? 5 : 2;

        setUsedToday(used);
        setMaxPerDay(max);
        setHasMembershipFlag(!!q?.isMember);
        setMembershipLink(q?.membershipLink || "/membership");
        return;
      } catch {
        // fallback xuống local
      }
    }

    // fallback local (chỉ để hiển thị)
    const membership = getUserActiveMembershipFallback(userId);
    const hasMembership = !!membership;
    const max = hasMembership ? 5 : 2;
    const used = getTodayPostCountFallback(userId);

    setHasMembershipFlag(hasMembership);
    setMaxPerDay(max);
    setUsedToday(used);
    setMembershipLink("/membership");
  }

  /** LOAD API CATEGORIES + POST TYPES */
  useEffect(() => {
    const loadCats = async () => {
      try {
        const res = await fetch(buildApiUrl(CATEGORIES_API_PATH));
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        const list = normalizeSimpleList(data);
        if (list.length) setApiCategories(list);
      } catch {
        setApiCategories(FALLBACK_CATEGORIES);
      }
    };

    const loadPostTypes = async () => {
      try {
        const res = await fetch(buildApiUrl(POST_TYPES_API_PATH));
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        const list = normalizeSimpleList(data);
        if (list.length) setApiPostTypes(list);
      } catch {
        setApiPostTypes(FALLBACK_POST_TYPES);
      }
    };

    loadCats();
    loadPostTypes();
  }, []);

  /** khi estateType đổi -> map ra postTypeId theo list API */
  useEffect(() => {
    if (!estateType) {
      setPostTypeId(null);
      return;
    }
    const id = getPostTypeIdByEstateType(apiPostTypes, estateType);
    setPostTypeId(id);
  }, [estateType, apiPostTypes]);

  /** nếu category là Phòng trọ thì auto postType = Cho thuê */
  useEffect(() => {
    const pure = getPureCategory(category);
    if (!pure) return;
    if (pure !== "Phòng trọ") return;

    if (estateType !== "Cho thuê") setEstateType("Cho thuê");

    const rent =
      apiPostTypes.find((x) => String(x.name).toLowerCase().includes("thuê")) ||
      null;
    setPostTypeId(rent?.id ?? 2);
  }, [category, apiPostTypes]); // eslint-disable-line react-hooks/exhaustive-deps

  // on mount: load draft media + refreshQuota (chỉ hiển thị)
  useEffect(() => {
    let isMounted = true;

    const loadDraftMedia = () => {
      try {
        const raw = localStorage.getItem("postDraftMedia") || "[]";
        const list = JSON.parse(raw);
        const valid = (list || []).filter((m) => m && (m.src || m.type));
        if (isMounted) setMedia(valid);
      } catch {}
    };

    loadDraftMedia();
    refreshQuota();

    const onPostCreated = async () => {
      try {
        refreshQuota();
      } catch {}
    };
    window.addEventListener("post:created", onPostCreated);

    const onMembershipUpdated = async () => {
      try {
        refreshQuota();
      } catch {}
    };
    window.addEventListener("membership:updated", onMembershipUpdated);

    // clear draft media after submit success
    const onDraftClear = () => {
      setMedia((prev) => {
        try {
          (prev || []).forEach((m) => {
            if (m?.src && String(m.src).startsWith("blob:")) {
              try {
                URL.revokeObjectURL(m.src);
              } catch {}
            }
          });
        } catch {}
        return [];
      });
      try {
        localStorage.removeItem("postDraftMedia");
      } catch {}
    };
    window.addEventListener("post:draft-clear", onDraftClear);

    return () => {
      isMounted = false;
      window.removeEventListener("post:created", onPostCreated);
      window.removeEventListener("membership:updated", onMembershipUpdated);
      window.removeEventListener("post:draft-clear", onDraftClear);

      try {
        const raw = localStorage.getItem("postDraftMedia") || "[]";
        const list = JSON.parse(raw);
        (list || []).forEach((m) => {
          if (m && m.src && String(m.src).startsWith("blob:")) {
            try {
              URL.revokeObjectURL(m.src);
            } catch {}
          }
        });
      } catch {}
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ✅ FE KHÔNG CHẶN - chỉ hiển thị
  const remainingToday = Math.max((maxPerDay || 0) - (usedToday || 0), 0);

  // file handlers (KHÔNG CHẶN)
  const handleFilesChange = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    let slot = MAX_FILES - media.length;
    if (slot <= 0) {
      setModalPayload({
        title: "Giới hạn file",
        message: `Chỉ được tải tối đa ${MAX_FILES} ảnh/video.`,
        primaryLabel: "Đóng",
        primaryFn: () => setIsModalOpen(false),
      });
      setIsModalOpen(true);
      e.target.value = "";
      return;
    }

    const selected = files.slice(0, slot);
    const newItems = [];
    const skipped = [];

    selected.forEach((file) => {
      if (file.size > MAX_SIZE_MB * 1024 * 1024) {
        skipped.push(file.name || file.type || "file");
        return;
      }
      const url = URL.createObjectURL(file);
      newItems.push({
        id: Date.now() + Math.random(),
        type: file.type && file.type.startsWith("video") ? "video" : "image",
        src: url,
        file, // ✅ giữ File thật để submit
      });
    });

    if (!newItems.length) {
      if (skipped.length) {
        setModalPayload({
          title: "Một số file quá lớn",
          message: `Không thể tải lên các file sau (vượt quá ${MAX_SIZE_MB} MB):\n- ${skipped.join(
            "\n- "
          )}`,
          primaryLabel: "Đóng",
          primaryFn: () => setIsModalOpen(false),
        });
        setIsModalOpen(true);
      }
      e.target.value = "";
      return;
    }

    setMedia((prev) => {
      const next = [...prev, ...newItems];
      persistDraftMedia(next);
      return next;
    });

    if (skipped.length) {
      setModalPayload({
        title: "Một số file bị bỏ qua",
        message: `Một vài file không được thêm vì vượt giới hạn kích thước (${MAX_SIZE_MB} MB).`,
        primaryLabel: "Đóng",
        primaryFn: () => setIsModalOpen(false),
      });
      setIsModalOpen(true);
    }

    e.target.value = "";
  };

  const handleOpenFileDialog = () => {
    fileInputRef.current?.click();
  };

  const handleRemoveMedia = (id) => {
    setMedia((prev) => {
      const found = prev.find((m) => m.id === id);
      if (found && found.src && found.src.startsWith("blob:")) {
        try {
          URL.revokeObjectURL(found.src);
        } catch {}
      }

      const next = prev.filter((m) => m.id !== id);
      persistDraftMedia(next);
      return next;
    });
  };

  // category modal
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);

  const openCategoryModal = () => setIsCategoryModalOpen(true);
  const closeCategoryModal = () => setIsCategoryModalOpen(false);

  /** chọn category lấy từ API (label + id) */
  const handleSelectCategory = (item) => {
    setCategory(PREFIX + item.name);
    setCategoryId(item.id);

    // reset estateType khi đổi category
    setEstateType("");
    setPostTypeId(null);

    closeCategoryModal();
  };

  const pureCategory = getPureCategory(category);
  const hasCategory = Boolean(category);
  const hasEstateType = Boolean(estateType);
  const isPhongTro = pureCategory === "Phòng trọ";

  // ✅ File[] thật để truyền xuống form (upload)
  const mediaFiles = (media || []).map((m) => m?.file).filter(Boolean);

  const renderForm = () => {
    if (!hasCategory) return null;
    if (!isPhongTro && !hasEstateType) return null;

    const commonProps = {
      categoryLabel: category,
      categoryId,
      estateType, // "Cần bán" | "Cho thuê"
      postTypeId,
      mediaFiles,
    };

    switch (pureCategory) {
      case "Căn hộ/Chung cư":
        return <FormCanho {...commonProps} />;
      case "Nhà riêng":
        return <FormNhao {...commonProps} />;
      case "Đất nền":
        return <FormDat {...commonProps} />;
      case "Văn phòng":
        return <FormVanphong {...commonProps} />;
      case "Mặt bằng kinh doanh":
        return <FormVanphong {...commonProps} />;
      case "Phòng trọ":
        return <FormPhongtro {...commonProps} />;
      default:
        return null;
    }
  };

  // illustration text
  let illuTitle = "ĐĂNG NHANH - BÁN GỌN";
  let illuDesc = 'Chọn "danh mục tin đăng" để đăng tin';
  if (hasCategory && !isPhongTro) {
    illuTitle = "Chọn Cần bán hoặc Cho thuê";
    illuDesc = "để tiếp tục";
  } else if (hasCategory && isPhongTro) {
    illuTitle = "Đăng phòng trọ";
    illuDesc = "Điền các thông tin bên dưới để tiếp tục";
  }
  const showEstateType = hasCategory && !isPhongTro;

  return (
    <div className="nhatot">
      <div className="mk-page">
        <Header />

        <main className="pct-page">
          <div className="pct-container">
            {/* ✅ Banner chỉ để hiển thị, không chặn */}
            <div className="pct-limit-banner">
              <div className="pct-limit-main">
                {hasMembershipFlag ? (
                  <span>
                    Bạn đang là <strong>hội viên</strong>, mỗi ngày được đăng
                    tối đa <strong>{maxPerDay || 5} tin</strong>.
                  </span>
                ) : (
                  <span>
                    Bạn <strong>chưa đăng ký gói hội viên</strong>, mỗi ngày chỉ
                    được đăng tối đa <strong>{maxPerDay || 2} tin</strong>.
                  </span>
                )}
              </div>
              <div className="pct-limit-sub">
                Hôm nay bạn đã đăng <strong>{usedToday}</strong> /{" "}
                <strong>{maxPerDay || "—"}</strong> tin. Bạn còn có thể đăng
                thêm <strong>{remainingToday}</strong> tin.{" "}
                <button
                  type="button"
                  className="pct-link"
                  onClick={() => (window.location.href = membershipLink)}
                  style={{ marginLeft: 6 }}
                >
                  Nâng gói hội viên
                </button>
              </div>
            </div>

            {/* ✅ LUÔN HIỂN THỊ UI (KHÔNG CHẶN FE) */}
            <>
              <div className="pct-card">
                <div className="pct-header-row">
                  <div className="pct-title-wrap">
                    <h2 className="pct-title">Hình ảnh và Video sản phẩm</h2>
                    <p className="pct-subtitle">
                      Xem thêm về{" "}
                      <button type="button" className="pct-link">
                        Quy định đăng tin của Chợ Tốt
                      </button>
                    </p>
                  </div>

                  <div className="pct-category-wrap">
                    <label className="pct-label">
                      Danh Mục Tin Đăng <span className="pct-required">*</span>
                    </label>
                    <button
                      type="button"
                      className="pct-select"
                      onClick={openCategoryModal}
                    >
                      <span>{category || "Chọn danh mục tin đăng"}</span>
                      <span className="pct-chevron-down">▾</span>
                    </button>
                  </div>
                </div>

                <div className="pct-body-row">
                  <div className="pct-upload-card">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*,video/*"
                      multiple
                      hidden
                      onChange={handleFilesChange}
                    />

                    <div
                      className="pct-upload-dropzone"
                      onClick={handleOpenFileDialog}
                    >
                      <div className="pct-upload-inner">
                        <div className="pct-upload-icon">
                          <div className="pct-upload-icon-circle" />
                          <span className="pct-upload-plus">+</span>
                        </div>
                        <p className="pct-upload-text">
                          Thêm hình ảnh hoặc video
                        </p>
                        <p className="pct-upload-hint">
                          Hình có kích thước tối thiểu 240x240 – Tối đa 10 file
                        </p>

                        {media.length > 0 && (
                          <>
                            <p className="pct-upload-counter">
                              Đã chọn {media.length}/10 file
                            </p>

                            <div className="pct-upload-preview-grid">
                              {media.map((m) => (
                                <div key={m.id} className="pct-upload-thumb">
                                  <button
                                    type="button"
                                    className="pct-upload-thumb-remove"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleRemoveMedia(m.id);
                                    }}
                                  >
                                    ×
                                  </button>

                                  {m.type === "image" ? (
                                    <img src={m.src} alt="" />
                                  ) : (
                                    <video src={m.src} controls />
                                  )}
                                </div>
                              ))}
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="pct-right-col">
                    {showEstateType && (
                      <div className="pct-estate-type">
                        <label className="pct-label">
                          Danh mục bất động sản{" "}
                          <span className="pct-required">*</span>
                        </label>
                        <div className="pct-pill-group">
                          <button
                            type="button"
                            className={
                              "pct-pill" +
                              (estateType === "Cần bán"
                                ? " pct-pill--active"
                                : "")
                            }
                            onClick={() => setEstateType("Cần bán")}
                          >
                            Cần bán
                          </button>
                          <button
                            type="button"
                            className={
                              "pct-pill" +
                              (estateType === "Cho thuê"
                                ? " pct-pill--active"
                                : "")
                            }
                            onClick={() => setEstateType("Cho thuê")}
                          >
                            Cho thuê
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="pct-illu-wrap">
                      <div className="pct-illu-image-box">
                        <img
                          src="/Img/empty-category.svg"
                          alt="Lựa chọn loại bất động sản"
                          className="pct-illu-image"
                        />
                      </div>

                      <div className="pct-illu-text">
                        <h3>{illuTitle}</h3>
                        <p>{illuDesc}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="pct-card pct-form-card">{renderForm()}</div>
            </>
          </div>
        </main>

        <Footer />

        {/* category modal */}
        {isCategoryModalOpen && (
          <div className="pct-modal-backdrop" onClick={closeCategoryModal}>
            <div className="pct-modal" onClick={(e) => e.stopPropagation()}>
              <div className="pct-modal-header">
                <button
                  type="button"
                  className="pct-modal-back-btn"
                  onClick={closeCategoryModal}
                >
                  ←
                </button>
                <span className="pct-modal-title">
                  Chọn danh mục bất động sản
                </span>
              </div>

              <div className="pct-modal-body">
                <div className="pct-modal-section-title">CHỌN DANH MỤC</div>

                <div className="pct-modal-list">
                  {apiCategories.map((item) => (
                    <button
                      type="button"
                      key={`${item.id}-${item.name}`}
                      className="pct-modal-item"
                      onClick={() => handleSelectCategory(item)}
                    >
                      <span>{item.name}</span>
                      <span className="pct-modal-item-arrow">›</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* inline notification modal */}
        <SimpleModal
          open={isModalOpen}
          title={modalPayload.title}
          message={modalPayload.message}
          primaryLabel={modalPayload.primaryLabel}
          onPrimary={() => {
            setIsModalOpen(false);
            if (typeof modalPayload.primaryFn === "function")
              modalPayload.primaryFn();
          }}
          secondaryLabel={modalPayload.secondaryLabel}
          onSecondary={() => {
            if (typeof modalPayload.secondaryFn === "function")
              modalPayload.secondaryFn();
          }}
        />
      </div>
    </div>
  );
}
