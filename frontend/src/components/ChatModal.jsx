// src/components/ChatModal.jsx
import React, { useEffect, useState, useRef } from "react";
import { X, Send } from "lucide-react";
import "../styles/ChatModal.css";

const CHAT_KEY_PREFIX = "chat_conv_";

function getPostKey(post) {
  if (!post) return null;
  return post.id != null ? String(post.id) : `title_${post.title || ""}`;
}

/**
 * PROPS:
 * - open: boolean
 * - onClose: () => void
 * - post: { id, title, ownerName?, sellerName? }
 * - currentUserName: string (tên người đang đăng nhập)
 * - isLoggedIn: boolean
 * - onSendMessage?: (payload) => Promise | void  (để nối API thật sau)
 */
export default function ChatModal({
  open,
  onClose,
  post,
  currentUserName = "mình",
  isLoggedIn = false,
  onSendMessage,
}) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const bodyRef = useRef(null);

  // 👇 Tên người còn lại
  const otherName = post?.ownerName || post?.sellerName || "Người dùng";

  /* ================= LOAD / INIT CHAT ================= */
  useEffect(() => {
    if (!post) return;

    const key = getPostKey(post);
    if (!key) return;

    const storageKey = CHAT_KEY_PREFIX + key;

    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        setMessages(JSON.parse(raw));
        setInput("");
        return;
      }
    } catch {}

    // 👉 Tin nhắn mở đầu (chính mình nhắn trước)
    const initial = [
      {
        id: Date.now(),
        from: "me",
        text: `Chào ${otherName}, mình là ${currentUserName}. Mình thấy bạn quan tâm đến tin "${post.title}", bạn cần thêm thông tin gì không?`,
      },
    ];

    setMessages(initial);
    setInput("");

    try {
      localStorage.setItem(storageKey, JSON.stringify(initial));
    } catch {}
  }, [post, otherName, currentUserName]);

  /* ================= AUTO SCROLL ================= */
  useEffect(() => {
    if (bodyRef.current) {
      bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
    }
  }, [messages]);

  if (!open || !post) return null;

  /* ================= SEND MESSAGE ================= */
  const handleSend = async (e) => {
    e.preventDefault();
    const text = input.trim();
    if (!text) return;

    if (!isLoggedIn) {
      alert("Vui lòng đăng nhập để gửi tin nhắn.");
      return;
    }

    const key = getPostKey(post);
    const storageKey = CHAT_KEY_PREFIX + key;

    const newMsg = {
      id: Date.now(),
      from: "me",
      text,
    };

    // 👉 Gửi ra ngoài (API thật nếu có)
    try {
      if (onSendMessage) {
        await onSendMessage({
          postId: post.id,
          postTitle: post.title,
          receiverName: otherName,
          text,
        });
      }
    } catch (err) {
      console.error("Send message failed:", err);
      alert("Gửi tin nhắn thất bại.");
      return;
    }

    // 👉 Lưu local
    setMessages((prev) => {
      const next = [...prev, newMsg];
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {}
      return next;
    });

    setInput("");
  };

  /* ================= UI ================= */
  return (
    <div className="chat-modal-wrapper">
      <div className="chat-modal">
        {/* HEADER */}
        <div className="chat-header">
          <div className="chat-header-left">
            <div className="chat-avatar">
              {otherName.charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="chat-name">{otherName}</div>
              <div className="chat-sub">
                Đang trao đổi về: <span title={post.title}>{post.title}</span>
              </div>
            </div>
          </div>

          <button className="chat-close-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {/* BODY */}
        <div className="chat-body" ref={bodyRef}>
          {messages.map((m) => (
            <div
              key={m.id}
              className={
                "chat-bubble-row " + (m.from === "me" ? "is-me" : "is-other")
              }
            >
              <div className="chat-bubble">{m.text}</div>
            </div>
          ))}
        </div>

        {/* INPUT */}
        <form className="chat-input-row" onSubmit={handleSend}>
          <input
            className="chat-input"
            placeholder="Nhập tin nhắn..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          <button className="chat-send-btn" type="submit">
            <Send size={18} />
          </button>
        </form>
      </div>
    </div>
  );
}
