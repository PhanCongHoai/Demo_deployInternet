import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/header.css";
import "../styles/Messages.css";

import NhatotHeader from "../components/header";

/* ================== HELPERS ================== */

// key hội thoại: postId + 2 bên (không phân biệt chiều)
function getConversationKey(msg) {
  const postKey = msg.postId != null ? String(msg.postId) : "no-post";
  const a = (msg.senderName || "").trim();
  const b = (msg.receiverName || "").trim();
  return `${postKey}__${[a, b].sort().join("::")}`;
}

export default function Messages({
  currentUserName = "",
  onLoadMessages, // () => Promise<array>
  onSendMessage, // (payload) => Promise
}) {
  const navigate = useNavigate();

  const [rawMessages, setRawMessages] = useState([]);
  const [selectedConvId, setSelectedConvId] = useState(null);
  const [reply, setReply] = useState("");

  /* ================== AUTH CHECK (ĐÚNG CÁCH) ================== */
  useEffect(() => {
    const token = localStorage.getItem("accessToken");
    if (!token) {
      navigate("/login");
    }
  }, [navigate]);

  /* ================== LOAD MESSAGES ================== */
  useEffect(() => {
    async function load() {
      try {
        let data = [];

        // 👉 Backend thật (nếu có)
        if (onLoadMessages) {
          data = (await onLoadMessages()) || [];
        } else {
          // 👉 fallback localStorage (demo)
          const raw = localStorage.getItem("messages_demo");
          data = raw ? JSON.parse(raw) : [];
        }

        setRawMessages(data);

        if (data.length > 0) {
          setSelectedConvId(getConversationKey(data[0]));
        }
      } catch (err) {
        console.error("Load messages failed:", err);
      }
    }

    load();
  }, [onLoadMessages]);

  /* ================== PARTNER NAME ================== */
  function getPartnerName(msg) {
    if (!currentUserName) return msg.senderName || msg.receiverName;
    return msg.senderName === currentUserName
      ? msg.receiverName
      : msg.senderName;
  }

  /* ================== CONVERSATIONS (LEFT) ================== */
  const conversations = useMemo(() => {
    const map = new Map();

    rawMessages.forEach((m) => {
      const key = getConversationKey(m);
      const existing = map.get(key);

      if (!existing || (m.createdAt || 0) > existing.lastTime) {
        map.set(key, {
          id: key,
          postId: m.postId,
          postTitle: m.postTitle || "Bài đăng bất động sản",
          partnerName: getPartnerName(m) || "Người dùng",
          lastText: m.text || "",
          lastTime: m.createdAt || 0,
        });
      }
    });

    return Array.from(map.values()).sort(
      (a, b) => (b.lastTime || 0) - (a.lastTime || 0)
    );
  }, [rawMessages, currentUserName]);

  const selectedConversation =
    conversations.find((c) => c.id === selectedConvId) || null;

  /* ================== MESSAGES (RIGHT) ================== */
  const selectedMessages = useMemo(() => {
    if (!selectedConvId) return [];
    return rawMessages
      .filter((m) => getConversationKey(m) === selectedConvId)
      .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  }, [rawMessages, selectedConvId]);

  /* ================== SEND REPLY ================== */
  const handleReplySubmit = async (e) => {
    e.preventDefault();
    if (!reply.trim() || !selectedConversation) return;

    const payload = {
      postId: selectedConversation.postId,
      postTitle: selectedConversation.postTitle,
      receiverName: selectedConversation.partnerName,
      senderName: currentUserName,
      text: reply.trim(),
      createdAt: Date.now(),
    };

    try {
      if (onSendMessage) {
        await onSendMessage(payload);
      }

      // 👉 local update (demo)
      const next = [...rawMessages, payload];
      setRawMessages(next);
      localStorage.setItem("messages_demo", JSON.stringify(next));

      setReply("");
    } catch (err) {
      console.error("Send message failed:", err);
      alert("Gửi tin nhắn thất bại.");
    }
  };

  /* ================== UI ================== */
  return (
    <div className="nhatot">
      <NhatotHeader />

      <div className="msg-page">
        <main className="msg-main" style={{ paddingTop: 88 }}>
          <div className="msg-inner">
            <h1 className="msg-title">Hộp thư tin nhắn</h1>

            {conversations.length === 0 && (
              <div className="msg-empty">
                <p>Bạn chưa có tin nhắn nào.</p>
              </div>
            )}

            {conversations.length > 0 && (
              <div className="msg-layout">
                {/* LEFT */}
                <div className="msg-list">
                  {conversations.map((conv) => (
                    <button
                      key={conv.id}
                      className={
                        "msg-item" +
                        (conv.id === selectedConvId ? " msg-item--active" : "")
                      }
                      onClick={() => {
                        setSelectedConvId(conv.id);
                        setReply("");
                      }}
                    >
                      <div className="msg-item-top">
                        <span className="msg-sender">{conv.partnerName}</span>
                        <span className="msg-time">
                          {conv.lastTime
                            ? new Date(conv.lastTime).toLocaleString("vi-VN")
                            : ""}
                        </span>
                      </div>
                      <div className="msg-item-title">{conv.postTitle}</div>
                      <div className="msg-item-text">{conv.lastText}</div>
                    </button>
                  ))}
                </div>

                {/* RIGHT */}
                <div className="msg-detail">
                  {!selectedConversation && (
                    <div className="msg-detail-empty">
                      Chọn một hội thoại để xem chi tiết.
                    </div>
                  )}

                  {selectedConversation && (
                    <>
                      <div className="msg-detail-head">
                        <div className="msg-detail-sender">
                          {selectedConversation.partnerName}
                        </div>
                      </div>

                      <div className="msg-detail-conversation">
                        {selectedMessages.map((m, i) => {
                          const isMe = m.senderName === currentUserName;
                          return (
                            <div
                              key={i}
                              className={
                                "msg-chat-row " +
                                (isMe
                                  ? "msg-chat-row--me"
                                  : "msg-chat-row--other")
                              }
                            >
                              <div className="msg-chat-bubble">{m.text}</div>
                            </div>
                          );
                        })}
                      </div>

                      <form
                        className="msg-reply-row"
                        onSubmit={handleReplySubmit}
                      >
                        <input
                          className="msg-reply-input"
                          placeholder="Nhập tin nhắn..."
                          value={reply}
                          onChange={(e) => setReply(e.target.value)}
                        />
                        <button
                          className="msg-reply-btn"
                          type="submit"
                          disabled={!reply.trim()}
                        >
                          Gửi
                        </button>
                      </form>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
