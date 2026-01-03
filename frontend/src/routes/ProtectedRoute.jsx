// src/routes/ProtectedRoute.jsx
import React from "react";
import { Navigate, Outlet } from "react-router-dom";
import { isLoggedIn } from "../services/authStorage";

export default function ProtectedRoute({ redirectTo = "/login" }) {
  if (!isLoggedIn()) return <Navigate to={redirectTo} replace />;
  return <Outlet />;
}
