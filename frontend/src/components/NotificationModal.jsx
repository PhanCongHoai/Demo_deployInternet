// src/components/NotificationModal.jsx
import React, { useEffect, useState } from "react";
import { X, MessageCircle } from "lucide-react";
import "../styles/NotificationModal.css";
import ChatModal from "./ChatModal";

/**
 * @props
 * - open: boolean
 * - onClose: function
 * - notifications: Array
 * - onRead: function(notificationId)
 */
export default function NotificationModal({
  open,
  onClose,
  notifications = [],
  onRead,
}) {
  const [list, setList] = useState([]);
  const [selected, setSelected] = useState(null);

  // Chat modal
  const [chatPost, setChatPost] = useState(null);
  const [isChatOpen, setIsChatOpen] = useState(false);

  // Khi mở modal → sync data từ props
  useEffect(() => {
    if (!open) return;
    setList(notifications || []);
    setSelected(null);
  }, [open, notifications]);

  // ❗ Không render gì khi đóng hết
  if (!open && !isChatOpen) return null;

  const handleSelect = (n) => {
    setSelected(n);

    // nếu chưa đọc → báo cho parent
    if (!n.isRead && typeof onRead === "function") {
      onRead(n.id);
    }

    // update UI local
    setList((prev) =>
      prev.map((item) => (item.id === n.id ? { ...item, isRead: true } : item))
    );
  };

  const handleChatNow = () => {
    if (!selected) return;

    setChatPost({
      id: selected.postId,
      title: selected.postTitle,
      sellerName: selected.actorName || "Người dùng",
    });

    setIsChatOpen(true);
    onClose?.();
  };

  return (
    <>
      {open && (
        <div className="notif-modal-backdrop">
          <div className="notif-modal">
            {/* HEADER */}
            <div className="notif-header">
              <h3>Thông báo</h3>
              <button className="notif-close" onClick={onClose}>
                <X size={20} />
              </button>
            </div>

            <div className="notif-body">
              {/* LIST */}
              <div className="notif-list">
                {list.length === 0 && (
                  <div className="notif-empty">Chưa có thông báo.</div>
                )}

                {list.map((n) => (
                  <div
                    key={n.id}
                    className={
                      "notif-item " +
                      (selected?.id === n.id ? "active " : "") +
                      (n.isRead ? "read" : "unread")
                    }
                    onClick={() => handleSelect(n)}
                  >
                    <div className="notif-item-text">{n.content}</div>
                    <div className="notif-item-time">
                      {new Date(n.createdAt).toLocaleString("vi-VN")}
                    </div>
                  </div>
                ))}
              </div>

              {/* DETAIL */}
              <div className="notif-detail">
                {!selected && <p>Chọn thông báo để xem chi tiết</p>}

                {selected && (
                  <>
                    <h4 className="notif-detail-title">
                      {selected.actorName} đã tương tác với bài viết
                    </h4>

                    <div className="notif-detail-meta">
                      <p>
                        <strong>Bài: </strong>
                        {selected.postTitle}
                      </p>
                      <p>
                        <strong>Thời gian: </strong>
                        {new Date(selected.createdAt).toLocaleString("vi-VN")}
                      </p>
                    </div>

                    <div className="notif-detail-actions">
                      <button className="btn-chat" onClick={handleChatNow}>
                        <MessageCircle size={18} />
                        Chat ngay
                      </button>

                      <a className="btn-view" href={`/post/${selected.postId}`}>
                        Xem bài đăng
                      </a>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CHAT MODAL */}
      <ChatModal
        open={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        post={chatPost}
      />
    </>
  );
}
