import Sidebar from "../Sidebar/Sidebar";
import { Outlet } from "react-router-dom";
import "./Layout.css";

export default function LayoutAdmin() {
  return (
    <div className="layout">
      <Sidebar />

      <div className="content-area">
        <div className="content">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
