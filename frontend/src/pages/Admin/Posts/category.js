import { useState } from "react";
import "./category.css";

const MOCK_CATEGORIES = [
  { id: 1, name: "Căn hộ", slug: "can-ho" },
  { id: 2, name: "Nhà riêng", slug: "nha-rieng" },
  { id: 3, name: "Đất nền", slug: "dat-nen" },
  { id: 4, name: "Phòng trọ", slug: "phong-tro" },
];

// ===== helper tạo slug =====
function toSlug(str) {
  return str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}

export default function AdminCategories() {
  const [categories, setCategories] = useState(MOCK_CATEGORIES);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");

  const handleNameChange = (e) => {
    const value = e.target.value;
    setName(value);
    setSlug(toSlug(value)); // tự động sinh slug
  };

  const handleAddCategory = () => {
    if (!name.trim()) {
      alert("Vui lòng nhập tên category");
      return;
    }

    if (!slug.trim()) {
      alert("Slug không được để trống");
      return;
    }

    const newCategory = {
      id: Date.now(),
      name: name.trim(),
      slug: slug.trim(),
    };

    setCategories([...categories, newCategory]);
    setName("");
    setSlug("");
  };

  return (
    <div className="admin-category-page">
      <h2>Quản lý Category</h2>

      {/* ===== ADD FORM ===== */}
      <div className="category-form">
        <input
          type="text"
          placeholder="Nhập tên category..."
          value={name}
          onChange={handleNameChange}
        />

        <input
          type="text"
          placeholder="Nhập slug (vd: can-ho)"
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
        />

        <button className="btn-add" onClick={handleAddCategory}>
          + Thêm Category
        </button>
      </div>

      {/* ===== TABLE ===== */}
      <table className="category-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Tên Category</th>
            <th>Slug</th>
            <th>Hành động</th>
          </tr>
        </thead>
        <tbody>
          {categories.length === 0 ? (
            <tr>
              <td colSpan="4">Chưa có category</td>
            </tr>
          ) : (
            categories.map((c) => (
              <tr key={c.id}>
                <td>{c.id}</td>
                <td>{c.name}</td>
                <td>{c.slug}</td>
                <td className="actions">
                  <button className="btn-edit">Sửa</button>
                  <button className="btn-delete">Xóa</button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
