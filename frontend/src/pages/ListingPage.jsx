// src/pages/ListingPage.jsx
import React from "react";
import { useSearchParams } from "react-router-dom";
import "../styles/ListingPage.css";

import NhatotHeader from "../components/header";
import Footer from "../components/footer";
import SalePostSlider from "../components/UserListPost/ListPost";

export default function ListingPage() {
  const [searchParams] = useSearchParams();

  const filters = {
    q: searchParams.get("q") || "",
    province: searchParams.get("province") || "",
    category: searchParams.get("category") || "",
  };

  return (
    <div className="lp-page nhatot">
      <NhatotHeader />
      <SalePostSlider filters={filters} />
      <Footer />
    </div>
  );
}
