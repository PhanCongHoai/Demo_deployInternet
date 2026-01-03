// src/components/TypeSelect.jsx
import React, { useEffect, useRef, useState } from "react";
import { ChevronDown, Building2 } from "lucide-react";

export default function TypeSelect({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const panelId = "estate-type-panel";

  // ✅ value = category_id (NUMBER)
  const OPTIONS = [
    { label: "Tất cả bất động sản", value: "" },
    { label: "Căn hộ/Chung cư", value: 1 },
    { label: "Nhà ở", value: 2 },
    { label: "Đất", value: 3 },
    { label: "Văn phòng, Mặt bằng kinh doanh", value: 4 },
    { label: "Phòng trọ, Nhà trọ", value: 5 },
    { label: "Bất động sản khác", value: 6 },
  ];

  useEffect(() => {
    const onDocClick = (e) => {
      if (!wrapRef.current) return;
      if (!wrapRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const handleSelect = (opt) => {
    onChange?.(opt.value); // 👈 TRẢ category_id
    setOpen(false);
  };

  const currentOption =
    OPTIONS.find((opt) => opt.value === value) || OPTIONS[0];

  return (
    <div className="mk-select-wrap mk-type-wrap" ref={wrapRef}>
      <button
        type="button"
        className="mk-select mk-select-cat"
        onClick={() => setOpen((v) => !v)}
      >
        <Building2 size={18} />
        <span className="mk-label">{currentOption.label}</span>
        <ChevronDown size={18} />
      </button>

      {open && (
        <div id={panelId} className="mk-panel">
          <ul>
            {OPTIONS.map((opt) => (
              <li key={opt.value}>
                <button type="button" onClick={() => handleSelect(opt)}>
                  {opt.label}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
