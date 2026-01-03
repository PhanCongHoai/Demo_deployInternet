// src/pages/HomeNhaTot.jsx
import React, { useRef, useState, useEffect } from "react";
import { Search } from "lucide-react";
import { NavLink, useNavigate } from "react-router-dom";
import "../styles/HomeNhaTot.css";

import TypeSelect from "../components/TypeSelect";
import Footer from "../components/footer";
import NhatotHeader from "../components/header";

// ✅ LIST POST (homepage – không filter)
import SalePostSlider from "../components/UserListPost/ListPostHome";

export default function HomeNhaTot() {
  /* =====================================================
     SEARCH STATE
  ===================================================== */
  const [keyword, setKeyword] = useState("");
  const [estateType, setEstateType] = useState(""); // category_id

  const navigate = useNavigate();

  /* =====================================================
     HERO HEIGHT
  ===================================================== */
  const heroRef = useRef(null);
  useEffect(() => {
    const setTop = () => {
      const h = heroRef.current?.offsetHeight || 300;
      document.documentElement.style.setProperty("--hero-bottom", `${h}px`);
    };
    setTop();
    window.addEventListener("resize", setTop);
    return () => window.removeEventListener("resize", setTop);
  }, []);

  /* =====================================================
     🔍 SEARCH SUBMIT
     - keyword  → q
     - category → category_id
  ===================================================== */
  const handleSearchSubmit = (e) => {
    e.preventDefault();

    const params = new URLSearchParams();

    if (keyword.trim()) {
      params.set("q", keyword.trim());
    }

    if (estateType !== "" && estateType !== null) {
      params.set("category", estateType);
    }

    navigate(`/listing?${params.toString()}`);
  };

  return (
    <div className="mk-page nhatot">
      {/* ===== FIXED BACKGROUND ===== */}
      <div
        className="mk-fixed-bg"
        aria-hidden="true"
        style={{ backgroundImage: "url(/Img/allbackground1.jpg)" }}
      />

      <NhatotHeader />

      {/* =====================================================
         HERO
      ===================================================== */}
      <section
        ref={heroRef}
        className="mk-hero"
        style={{
          backgroundImage:
            "linear-gradient(90deg,#ff7a00,#ffa43a 60%,#ffbb66), url(/Img/allbackground2.jpg)",
        }}
      >
        <img className="mk-bg-decor" src="/Img/Background1.png" alt="" />

        <div className="mk-container" style={{ paddingBottom: 12 }}>
          <h1 className="mk-hero-title">"Nhà" mới toanh. Khám phá nhanh!</h1>
        </div>

        {/* ===== SEARCH BAR ===== */}
        <section className="mk-search-wrap">
          <div className="mk-container">
            <form className="mk-search-grid" onSubmit={handleSearchSubmit}>
              {/* KEYWORD */}
              <div className="mk-input">
                <Search size={18} />
                <input
                  placeholder="Tìm bất động sản…"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                />
              </div>

              {/* CATEGORY */}
              <TypeSelect value={estateType} onChange={setEstateType} />

              <button className="mk-btn-search" type="submit">
                Tìm nhà
              </button>
            </form>
          </div>
        </section>
      </section>

      {/* =====================================================
         CATEGORY NAV (KHÔNG LIÊN QUAN SEARCH)
      ===================================================== */}
      <section className="mk-cats">
        <div className="mk-container">
          <div className="mk-cats-card">
            <NavLink className="mk-cat" to="/listing/mua-ban">
              <img src="/Img/Muaban.png" alt="" />
              <span>Mua bán</span>
            </NavLink>

            <NavLink className="mk-cat" to="/listing/cho-thue">
              <img src="/Img/Chothue.png" alt="" />
              <span>Cho thuê</span>
            </NavLink>

            <NavLink className="mk-cat" to="/du-an">
              <img src="/Img/Duan.png" alt="" />
              <span>Dự án</span>
            </NavLink>

            <NavLink className="mk-cat" to="/moi-gioi">
              <img src="/Img/Moigioi.png" alt="" />
              <span>Môi giới</span>
            </NavLink>
          </div>
        </div>
      </section>

      {/* =====================================================
         LIST POST (HOME – KHÔNG FILTER)
      ===================================================== */}
      <SalePostSlider />

      {/* =====================================================
         APP PROMO
      ===================================================== */}
      <section className="mk-app-hero">
        <div className="mk-container mk-app-hero__grid">
          <div className="mk-app-hero__text">
            <h2>Mua thì hời, bán thì lời</h2>
            <p>Tải app ngay!</p>

            <div className="mk-app-hero__badges">
              <a href="#">
                <img src="/Img/appstore.webp" alt="App Store" />
              </a>
              <a href="#">
                <img src="/Img/googleplay.webp" alt="Google Play" />
              </a>
            </div>
          </div>

          <div className="mk-app-hero__art">
            <img src="/Img/Background3.png" alt="" />
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
