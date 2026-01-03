// src/routes/PermRoute.jsx
import React from "react";
import { Navigate, Outlet } from "react-router-dom";
import { hasPerm, hasRole } from "../services/authStorage";

export default function PermRoute({
  anyPerm = [],
  anyRole = [],
  redirectTo = "/",
}) {
  const okPerm = anyPerm.length === 0 || anyPerm.some((p) => hasPerm(p));
  const okRole = anyRole.length === 0 || anyRole.some((r) => hasRole(r));

  if (!okPerm || !okRole) return <Navigate to={redirectTo} replace />;
  return <Outlet />;
}
