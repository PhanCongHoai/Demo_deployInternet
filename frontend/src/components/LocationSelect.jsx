import React, { useEffect, useMemo, useRef, useState } from "react";
import { MapPin, ChevronDown, ChevronLeft, Search, Check } from "lucide-react";
import "../styles/Home.css";
import "../styles/LocationSelect.css";

/**
 * label  : text HIỂN THỊ cho user
 * value  : GIÁ TRỊ CHUẨN DB (dùng để filter)
 */
const PROVINCES = [
  { label: "Tất cả", value: "" },

  { label: "An Giang", value: "Tỉnh An Giang" },
  { label: "Bà Rịa - Vũng Tàu", value: "Tỉnh Bà Rịa - Vũng Tàu" },
  { label: "Bạc Liêu", value: "Tỉnh Bạc Liêu" },
  { label: "Bắc Giang", value: "Tỉnh Bắc Giang" },
  { label: "Bắc Kạn", value: "Tỉnh Bắc Kạn" },
  { label: "Bắc Ninh", value: "Tỉnh Bắc Ninh" },
  { label: "Bến Tre", value: "Tỉnh Bến Tre" },
  { label: "Bình Dương", value: "Tỉnh Bình Dương" },
  { label: "Bình Định", value: "Tỉnh Bình Định" },
  { label: "Bình Phước", value: "Tỉnh Bình Phước" },
  { label: "Bình Thuận", value: "Tỉnh Bình Thuận" },
  { label: "Cà Mau", value: "Tỉnh Cà Mau" },
  { label: "Cao Bằng", value: "Tỉnh Cao Bằng" },

  { label: "Cần Thơ", value: "Thành phố Cần Thơ" },
  { label: "Đà Nẵng", value: "Thành phố Đà Nẵng" },
  { label: "Hà Nội", value: "Thành phố Hà Nội" },
  { label: "Hải Phòng", value: "Thành phố Hải Phòng" },
  { label: "TP Hồ Chí Minh", value: "Thành phố Hồ Chí Minh" },

  { label: "Đắk Lắk", value: "Tỉnh Đắk Lắk" },
  { label: "Đắk Nông", value: "Tỉnh Đắk Nông" },
  { label: "Điện Biên", value: "Tỉnh Điện Biên" },
  { label: "Đồng Nai", value: "Tỉnh Đồng Nai" },
  { label: "Đồng Tháp", value: "Tỉnh Đồng Tháp" },
  { label: "Gia Lai", value: "Tỉnh Gia Lai" },
  { label: "Hà Giang", value: "Tỉnh Hà Giang" },
  { label: "Hà Nam", value: "Tỉnh Hà Nam" },
  { label: "Hà Tĩnh", value: "Tỉnh Hà Tĩnh" },
  { label: "Hải Dương", value: "Tỉnh Hải Dương" },
  { label: "Hậu Giang", value: "Tỉnh Hậu Giang" },
  { label: "Hòa Bình", value: "Tỉnh Hòa Bình" },
  { label: "Hưng Yên", value: "Tỉnh Hưng Yên" },
  { label: "Khánh Hòa", value: "Tỉnh Khánh Hòa" },
  { label: "Kiên Giang", value: "Tỉnh Kiên Giang" },
  { label: "Kon Tum", value: "Tỉnh Kon Tum" },
  { label: "Lai Châu", value: "Tỉnh Lai Châu" },
  { label: "Lâm Đồng", value: "Tỉnh Lâm Đồng" },
  { label: "Lạng Sơn", value: "Tỉnh Lạng Sơn" },
  { label: "Lào Cai", value: "Tỉnh Lào Cai" },
  { label: "Long An", value: "Tỉnh Long An" },
  { label: "Nam Định", value: "Tỉnh Nam Định" },
  { label: "Nghệ An", value: "Tỉnh Nghệ An" },
  { label: "Ninh Bình", value: "Tỉnh Ninh Bình" },
  { label: "Ninh Thuận", value: "Tỉnh Ninh Thuận" },
  { label: "Phú Thọ", value: "Tỉnh Phú Thọ" },
  { label: "Phú Yên", value: "Tỉnh Phú Yên" },
  { label: "Quảng Bình", value: "Tỉnh Quảng Bình" },
  { label: "Quảng Nam", value: "Tỉnh Quảng Nam" },
  { label: "Quảng Ngãi", value: "Tỉnh Quảng Ngãi" },
  { label: "Quảng Ninh", value: "Tỉnh Quảng Ninh" },
  { label: "Quảng Trị", value: "Tỉnh Quảng Trị" },
  { label: "Sóc Trăng", value: "Tỉnh Sóc Trăng" },
  { label: "Sơn La", value: "Tỉnh Sơn La" },
  { label: "Tây Ninh", value: "Tỉnh Tây Ninh" },
  { label: "Thái Bình", value: "Tỉnh Thái Bình" },
  { label: "Thái Nguyên", value: "Tỉnh Thái Nguyên" },
  { label: "Thanh Hóa", value: "Tỉnh Thanh Hóa" },
  { label: "Thừa Thiên Huế", value: "Tỉnh Thừa Thiên Huế" },
  { label: "Tiền Giang", value: "Tỉnh Tiền Giang" },
  { label: "Trà Vinh", value: "Tỉnh Trà Vinh" },
  { label: "Tuyên Quang", value: "Tỉnh Tuyên Quang" },
  { label: "Vĩnh Long", value: "Tỉnh Vĩnh Long" },
  { label: "Vĩnh Phúc", value: "Tỉnh Vĩnh Phúc" },
  { label: "Yên Bái", value: "Tỉnh Yên Bái" },
];

const strip = (s = "") =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

export default function LocationSelect({ value = "", onChange }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const ref = useRef(null);

  const items = useMemo(
    () => PROVINCES.filter((p) => strip(p.label).includes(strip(q))),
    [q]
  );

  const current = PROVINCES.find((p) => p.value === value) || PROVINCES[0];

  useEffect(() => {
    const clickOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", clickOutside);
    return () => document.removeEventListener("mousedown", clickOutside);
  }, []);

  const select = (p) => {
    onChange?.(p.value); // 👈 TRẢ VALUE CHUẨN DB
    setOpen(false);
  };

  return (
    <div className="mk-select-wrap" ref={ref}>
      <button
        type="button"
        className={`mk-select mk-select-loc ${open ? "open" : ""}`}
        onClick={() => setOpen((v) => !v)}
      >
        <MapPin size={18} />
        <span>{current.label}</span>
        <ChevronDown size={18} />
      </button>

      {open && (
        <div className="mk-panel">
          <div className="mk-panel-search">
            <Search size={16} />
            <input
              placeholder="Tìm tỉnh thành"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              autoFocus
            />
          </div>

          <ul className="mk-radio-list">
            {items.map((p) => {
              const active = p.value === value;
              return (
                <li key={p.value}>
                  <button
                    type="button"
                    className={`mk-radio-item ${active ? "is-active" : ""}`}
                    onClick={() => select(p)}
                  >
                    <span>{p.label}</span>
                    {active && <Check size={14} />}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
