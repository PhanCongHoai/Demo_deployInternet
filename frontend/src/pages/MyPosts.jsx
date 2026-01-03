// src/pages/MyPosts.jsx
import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import Header from "../components/header";
import Footer from "../components/footer";
import Post from "../components/Post";
import "../styles/MyPosts.css";

/* ================= API ================= */
const API_BASE = "http://127.0.0.1:8000"; // 🔧 đổi theo BE của bạn
const PAGE_SIZE = 12;

function getToken() {
  return (
    localStorage.getItem("accessToken") ||
    localStorage.getItem("access_token") ||
    localStorage.getItem("token")
  );
}

function getAuthHeaders() {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function parseListResponse(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.list)) return data.list;
  return [];
}

function toIntOrNull(x) {
  const n = Number(x);
  return Number.isFinite(n) ? n : null;
}

// ✅ API: /api/listings/me/posts?category_id=&post_type_id=&sort=&page=&page_size=
async function apiGetMyPosts({
  page = 1,
  page_size = PAGE_SIZE,
  category_id = null,
  post_type_id = null,
  sort = "newest",
} = {}) {
  const params = new URLSearchParams();
  params.set("page", String(page));
  params.set("page_size", String(page_size));
  params.set("sort", sort);

  if (category_id !== null && category_id !== undefined && category_id !== "") {
    params.set("category_id", String(category_id));
  }
  if (
    post_type_id !== null &&
    post_type_id !== undefined &&
    post_type_id !== ""
  ) {
    params.set("post_type_id", String(post_type_id));
  }

  const res = await fetch(
    `${API_BASE}/api/listings/me/posts?${params.toString()}`,
    {
      method: "GET",
      headers: {
        Accept: "application/json",
        ...getAuthHeaders(),
      },
    }
  );

  if (!res.ok) throw new Error(`Fetch my posts failed: ${res.status}`);
  return res.json().catch(() => ({}));
}

async function apiGetCategories() {
  const res = await fetch(`${API_BASE}/api/listings/categories/`, {
    method: "GET",
    headers: { Accept: "application/json" },
  });
  if (!res.ok) throw new Error(`Fetch categories failed: ${res.status}`);
  const data = await res.json().catch(() => ({}));
  return parseListResponse(data);
}

async function apiGetPostTypes() {
  const res = await fetch(`${API_BASE}/api/listings/post-types/`, {
    method: "GET",
    headers: { Accept: "application/json" },
  });
  if (!res.ok) throw new Error(`Fetch post types failed: ${res.status}`);
  const data = await res.json().catch(() => ({}));
  return parseListResponse(data);
}

async function apiDeletePost(postId) {
  const res = await fetch(`${API_BASE}/api/listings/posts/${postId}`, {
    method: "DELETE",
    headers: {
      Accept: "application/json",
      ...getAuthHeaders(),
    },
  });
  if (!res.ok) throw new Error(`Delete failed: ${res.status}`);
  return res.json().catch(() => ({}));
}

export default function MyPosts() {
  const navigate = useNavigate();
  const accessToken = getToken();

  // ====== filters / paging ======
  const [tradeTypeFilter, setTradeTypeFilter] = useState("all"); // post_type_id
  const [categoryFilter, setCategoryFilter] = useState("all"); // category_id
  const [timeSort, setTimeSort] = useState("newest"); // newest|oldest
  const [currentPage, setCurrentPage] = useState(1);

  // ====== data ======
  const [posts, setPosts] = useState([]);
  const [total, setTotal] = useState(0);

  // ====== loading/errors ======
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // ====== categories/postTypes ======
  const [categories, setCategories] = useState([]);
  const [catLoading, setCatLoading] = useState(false);
  const [catError, setCatError] = useState("");

  const [postTypes, setPostTypes] = useState([]);
  const [ptLoading, setPtLoading] = useState(false);
  const [ptError, setPtError] = useState("");

  // reset page when filter/sort changes
  useEffect(() => {
    setCurrentPage(1);
  }, [tradeTypeFilter, categoryFilter, timeSort]);

  const loadCategories = useCallback(async () => {
    try {
      setCatLoading(true);
      setCatError("");
      const cats = await apiGetCategories();
      setCategories(Array.isArray(cats) ? cats : []);
    } catch (e) {
      console.error(e);
      setCategories([]);
      setCatError("Không thể tải danh mục BĐS.");
    } finally {
      setCatLoading(false);
    }
  }, []);

  const loadPostTypes = useCallback(async () => {
    try {
      setPtLoading(true);
      setPtError("");
      const pts = await apiGetPostTypes();
      setPostTypes(Array.isArray(pts) ? pts : []);
    } catch (e) {
      console.error(e);
      setPostTypes([]);
      setPtError("Không thể tải hình thức (mua bán/cho thuê).");
    } finally {
      setPtLoading(false);
    }
  }, []);

  const loadPosts = useCallback(async () => {
    if (!accessToken) return;

    const category_id =
      categoryFilter !== "all" ? toIntOrNull(categoryFilter) : null;
    const post_type_id =
      tradeTypeFilter !== "all" ? toIntOrNull(tradeTypeFilter) : null;

    try {
      setLoading(true);
      setError("");

      const data = await apiGetMyPosts({
        page: currentPage,
        page_size: PAGE_SIZE,
        category_id,
        post_type_id,
        sort: timeSort,
      });

      const results = Array.isArray(data?.results)
        ? data.results
        : parseListResponse(data);
      const totalNum = Number.isFinite(Number(data?.total))
        ? Number(data.total)
        : results.length;

      setPosts(results);
      setTotal(totalNum);
    } catch (e) {
      console.error(e);
      setPosts([]);
      setTotal(0);
      setError("Không thể tải danh sách tin.");
    } finally {
      setLoading(false);
    }
  }, [accessToken, categoryFilter, tradeTypeFilter, timeSort, currentPage]);

  // init (when logged in)
  useEffect(() => {
    if (!accessToken) return;
    loadCategories();
    loadPostTypes();
  }, [accessToken, loadCategories, loadPostTypes]);

  // fetch posts when filter/page changes
  useEffect(() => {
    if (!accessToken) return;
    loadPosts();
  }, [accessToken, loadPosts]);

  // pagination derived from total
  const totalPages = Math.max(1, Math.ceil((total || 0) / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);

  useEffect(() => {
    // nếu totalPages giảm (do lọc/xóa), kéo page về hợp lệ
    if (currentPage !== safePage) setCurrentPage(safePage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [totalPages]);

  const goToPage = (p) => setCurrentPage(Math.max(1, Math.min(p, totalPages)));
  const handleView = (id) => navigate(`/post/${id}`);

  // ===== delete modal =====
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [showConfirm, setShowConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const handleAskDelete = (post) => {
    setDeleteTarget(post);
    setShowConfirm(true);
  };

  const handleCloseModal = () => {
    if (deleting) return;
    setShowConfirm(false);
    setDeleteTarget(null);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget?.id) return;

    try {
      setDeleting(true);
      await apiDeletePost(deleteTarget.id);

      // nếu đang ở trang mà chỉ còn 1 item -> xóa xong nên lùi trang (nếu có)
      if (posts.length === 1 && currentPage > 1) {
        setCurrentPage((p) => p - 1);
      } else {
        // reload trang hiện tại
        await loadPosts();
      }
      handleCloseModal();
    } catch (e) {
      console.error(e);
      alert("Xóa tin thất bại. Vui lòng thử lại.");
    } finally {
      setDeleting(false);
    }
  };

  if (!accessToken) {
    return (
      <div className="nhatot">
        <Header />
        <main className="myp-main">
          <div className="myp-inner">
            <h1 className="myp-title">Quản lý tin</h1>
            <p>Bạn cần đăng nhập để xem các tin đã đăng.</p>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="nhatot">
      <Header />

      <main className="myp-main">
        <div className="myp-inner">
          <h1 className="myp-title">Quản lý tin</h1>

          {/* FILTER CARD */}
          <div className="myp-filter-card">
            <h3 className="myp-filter-heading">Bộ lọc</h3>

            <div className="myp-filter-grid">
              <div className="myp-field">
                <span className="myp-label">Hình thức</span>
                <select
                  className="myp-select"
                  value={tradeTypeFilter}
                  onChange={(e) => setTradeTypeFilter(e.target.value)}
                >
                  <option value="all">Tất cả</option>
                  {postTypes.map((t) => (
                    <option key={t.id} value={String(t.id)}>
                      {t.name}
                    </option>
                  ))}
                </select>

                {ptLoading ? (
                  <small style={{ display: "block", marginTop: 6 }}>
                    Đang tải hình thức...
                  </small>
                ) : null}
                {!ptLoading && ptError ? (
                  <small
                    style={{ display: "block", marginTop: 6, color: "#b91c1c" }}
                  >
                    {ptError}
                  </small>
                ) : null}
              </div>

              <div className="myp-field">
                <span className="myp-label">Loại BĐS</span>
                <select
                  className="myp-select"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                >
                  <option value="all">Tất cả BĐS</option>
                  {categories.map((c) => (
                    <option key={c.id} value={String(c.id)}>
                      {c.name}
                    </option>
                  ))}
                </select>

                {catLoading ? (
                  <small style={{ display: "block", marginTop: 6 }}>
                    Đang tải danh mục...
                  </small>
                ) : null}
                {!catLoading && catError ? (
                  <small
                    style={{ display: "block", marginTop: 6, color: "#b91c1c" }}
                  >
                    {catError}
                  </small>
                ) : null}
              </div>

              <div className="myp-field">
                <span className="myp-label">Thời gian</span>
                <select
                  className="myp-select"
                  value={timeSort}
                  onChange={(e) => setTimeSort(e.target.value)}
                >
                  <option value="newest">Mới nhất</option>
                  <option value="oldest">Cũ nhất</option>
                </select>
              </div>
            </div>
          </div>

          {/* POSTS SECTION */}
          <section className="myp-posts-section">
            <div className="myp-posts-head">
              <h3>Danh sách tin</h3>
              <div className="myp-posts-sub">
                Tổng tin: <b>{total}</b> (Trang: <b>{safePage}</b>/
                <b>{totalPages}</b>)
              </div>
            </div>

            {loading && <p>Đang tải danh sách tin...</p>}
            {!loading && error && <p style={{ color: "#b91c1c" }}>{error}</p>}

            {!loading && !error && posts.length === 0 ? (
              <p>Bạn chưa có tin nào phù hợp.</p>
            ) : null}

            {!loading && !error && posts.length > 0 ? (
              <div className="myp-posts-grid mk-feed-grid">
                {posts.map((post) => (
                  <div className="myp-post-card-wrap" key={post.id}>
                    <Post item={post} onDelete={() => handleAskDelete(post)} />
                  </div>
                ))}
              </div>
            ) : null}
          </section>

          {/* PAGINATION */}
          {totalPages > 1 && (
            <div className="myp-pagination">
              <button
                type="button"
                className="myp-page-btn"
                disabled={safePage <= 1}
                onClick={() => goToPage(safePage - 1)}
              >
                ‹
              </button>

              {Array.from({ length: totalPages }).map((_, i) => {
                const p = i + 1;
                return (
                  <button
                    key={p}
                    type="button"
                    className={`myp-page-btn ${
                      p === safePage ? "myp-page-btn--active" : ""
                    }`}
                    onClick={() => goToPage(p)}
                  >
                    {p}
                  </button>
                );
              })}

              <button
                type="button"
                className="myp-page-btn"
                disabled={safePage >= totalPages}
                onClick={() => goToPage(safePage + 1)}
              >
                ›
              </button>
            </div>
          )}
        </div>
      </main>

      <Footer />

      {/* MODAL DELETE */}
      {showConfirm && (
        <div className="myp-modal-backdrop">
          <div className="myp-modal">
            <h3 className="myp-modal-title">Xóa tin đăng?</h3>
            <p className="myp-modal-text">
              {deleteTarget
                ? `Bạn có chắc chắn muốn xóa tin “${deleteTarget.title}”?`
                : "Bạn có chắc chắn muốn xóa tin này?"}
            </p>
            <div className="myp-modal-actions">
              <button
                className="myp-modal-btn"
                onClick={handleCloseModal}
                disabled={deleting}
              >
                Hủy
              </button>
              <button
                className="myp-modal-btn myp-modal-btn-danger"
                onClick={handleConfirmDelete}
                disabled={deleting}
              >
                {deleting ? "Đang xóa..." : "Xóa"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
