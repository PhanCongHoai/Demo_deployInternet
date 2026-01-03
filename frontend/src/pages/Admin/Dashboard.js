import "./dashboard.css";

export default function Dashboard() {
  return (
    <div className="dashboard">
      <h2>Thống kê tổng quan (Super Admin)</h2>

      {/* ================= USER STATS ================= */}
      <div className="stats-grid">
        <div className="stat-card user">
          <h3>Tổng số user</h3>
          <p className="number">1,245</p>
          <span className="sub">+12 hôm nay</span>
        </div>

        <div className="stat-card user-new">
          <h3>User mới tuần này</h3>
          <p className="number">86</p>
          <span className="sub">7 ngày gần nhất</span>
        </div>

        <div className="stat-card vip">
          <h3>Tin VIP</h3>
          <p className="number">214</p>
        </div>

        <div className="stat-card normal">
          <h3>Tin thường</h3>
          <p className="number">1,032</p>
        </div>
      </div>

      {/* ================= POST STATUS ================= */}
      <h3 className="section-title">Trạng thái tin đăng</h3>
      <div className="stats-grid">
        <div className="stat-card waiting">
          <h3>Tin chờ duyệt</h3>
          <p className="number">12</p>
        </div>

        <div className="stat-card report">
          <h3>Tin bị báo cáo</h3>
          <p className="number">4</p>
        </div>

        <div className="stat-card active">
          <h3>Tin đang hiển thị</h3>
          <p className="number">87</p>
        </div>
      </div>

      {/* ================= CHART PLACEHOLDER ================= */}
      <h3 className="section-title">Lượt xem / Tương tác theo ngày</h3>
      <div className="chart-box">
        <p>📊 Biểu đồ lượt xem & tương tác (sẽ nối ChartJS / Recharts)</p>
      </div>
    </div>
  );
}
