// src/components/ChatbotWidget.jsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import "../styles/Chatbot.css";

function safeId() {
  return Math.random().toString(16).slice(2) + Date.now().toString(16);
}

function pickAnswer(data) {
  if (!data) return "";
  if (typeof data === "string") return data;

  return (
    data.answer ||
    data.reply ||
    data.response ||
    data.message ||
    data.text ||
    (typeof data.result === "string" ? data.result : "") ||
    JSON.stringify(data)
  );
}

// Bắt URL có protocol hoặc không, bao gồm localhost/127.0.0.1
const URL_RE =
  /((?:https?:\/\/)?(?:localhost|127\.0\.0\.1)(?::\d+)?\/[^\s]+|(?:https?:\/\/)?(?:www\.)?[a-z0-9.-]+\.[a-z]{2,}(?:\/[^\s]*)?)/gi;

function stripTrailingPunct(s) {
  // bỏ dấu câu dính cuối URL: "...,)" "...."
  const m = s.match(/^(.*?)([)\],.!?;:]+)?$/);
  return { core: (m?.[1] ?? s) || s, punct: m?.[2] ?? "" };
}

function normalizeToPostLink(rawUrl) {
  const { core, punct } = stripTrailingPunct((rawUrl || "").trim());

  // Match /tin/<id> hoặc /post/<id> từ bất kỳ domain nào
  const idMatch = core.match(/\/(?:tin|post)\/([A-Za-z0-9_-]+)/i);
  if (idMatch) {
    const id = idMatch[1];
    const to = `/post/${id}`;
    const label =
      (typeof window !== "undefined" ? window.location.origin : "") + to;
    return { kind: "internal", to, label, punct };
  }

  // Không phải link tin đăng → giữ nguyên, thêm protocol nếu thiếu
  const hasProtocol = /^https?:\/\//i.test(core);
  const href = hasProtocol ? core : `https://${core}`;
  return { kind: "external", href, label: core, punct };
}

function renderRichText(text) {
  const value = String(text ?? "");
  const lines = value.split("\n");

  return lines.map((line, lineIdx) => {
    const parts = [];
    let last = 0;

    line.replace(URL_RE, (match, _g1, offset) => {
      if (offset > last) {
        parts.push({ type: "text", value: line.slice(last, offset) });
      }
      parts.push({ type: "link", value: match });
      last = offset + match.length;
      return match;
    });

    if (last < line.length) {
      parts.push({ type: "text", value: line.slice(last) });
    }

    return (
      <React.Fragment key={`line-${lineIdx}`}>
        {parts.map((p, i) => {
          if (p.type === "text")
            return <React.Fragment key={i}>{p.value}</React.Fragment>;

          const link = normalizeToPostLink(p.value);

          if (link.kind === "internal") {
            return (
              <React.Fragment key={i}>
                <Link className="cb-a" to={link.to}>
                  {link.label}
                </Link>
                {link.punct}
              </React.Fragment>
            );
          }

          return (
            <React.Fragment key={i}>
              <a
                className="cb-a"
                href={link.href}
                target="_blank"
                rel="noreferrer noopener"
              >
                {link.label}
              </a>
              {link.punct}
            </React.Fragment>
          );
        })}
        {lineIdx < lines.length - 1 ? <br /> : null}
      </React.Fragment>
    );
  });
}

export default function ChatbotWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState("");

  const [messages, setMessages] = useState(() => {
    try {
      const raw = localStorage.getItem("chat_history_v1");
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const listRef = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem("chat_history_v1", JSON.stringify(messages));
    } catch {}
  }, [messages]);

  useEffect(() => {
    if (!open) return;
    setTimeout(() => {
      listRef.current?.scrollTo({
        top: listRef.current.scrollHeight,
        behavior: "smooth",
      });
    }, 50);
  }, [open]);

  useEffect(() => {
    setTimeout(() => {
      listRef.current?.scrollTo({
        top: listRef.current.scrollHeight,
        behavior: "smooth",
      });
    }, 50);
  }, [messages.length]);

  const hasAny = messages.length > 0;

  const suggestions = useMemo(
    () => [
      "Có tin nào ở Quận 7 không?",
      "Tìm căn hộ 1PN khoảng 1.5 tỷ",
      "Tin mới đăng hôm nay",
      "Hướng dẫn đăng tin đúng chuẩn",
    ],
    []
  );

  async function send(text) {
    const content = (text || "").trim();
    if (!content || sending) return;

    setErr("");
    setSending(true);

    const userMsg = {
      id: safeId(),
      role: "user",
      text: content,
      ts: Date.now(),
    };
    setMessages((prev) => [...prev, userMsg]);

    try {
      const res = await api.post("/api/chatbot/", {
        question: content,
        message: content,
      });

      const answer =
        pickAnswer(res?.data) || "Mình chưa có câu trả lời phù hợp.";
      const botMsg = {
        id: safeId(),
        role: "bot",
        text: answer,
        ts: Date.now(),
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (e) {
      const msg =
        e?.response?.data?.detail ||
        e?.response?.data?.error ||
        e?.message ||
        "Chatbot lỗi, thử lại giúp mình nhé.";
      setErr(msg);
      setMessages((prev) => [
        ...prev,
        { id: safeId(), role: "bot", text: `❌ ${msg}`, ts: Date.now() },
      ]);
    } finally {
      setSending(false);
    }
  }

  function onSubmit(e) {
    e.preventDefault();
    const text = input;
    setInput(""); // clear ngay khi bấm gửi
    send(text);
  }

  function clearChat() {
    setMessages([]);
    setErr("");
    try {
      localStorage.removeItem("chat_history_v1");
    } catch {}
  }

  return (
    <>
      <button
        className="cb-fab"
        onClick={() => setOpen((v) => !v)}
        type="button"
        aria-label="Chatbot"
      >
        {open ? "×" : "💬"}
      </button>

      {open && (
        <div className="cb-panel" role="dialog" aria-label="Chatbot panel">
          <div className="cb-head">
            <div className="cb-title">
              <div className="cb-dot" />
              Trợ lý Chatbot
            </div>

            <div className="cb-actions">
              <button type="button" className="cb-link" onClick={clearChat}>
                Xoá
              </button>
              <button
                type="button"
                className="cb-link"
                onClick={() => setOpen(false)}
              >
                Đóng
              </button>
            </div>
          </div>

          <div className="cb-body" ref={listRef}>
            {!hasAny ? (
              <div className="cb-empty">
                <div className="cb-empty-title">
                  Hỏi mình về tin đăng, giá, khu vực…
                </div>
                <div className="cb-suggest">
                  {suggestions.map((s) => (
                    <button
                      key={s}
                      type="button"
                      className="cb-chip"
                      onClick={() => send(s)}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {messages.map((m) => (
              <div
                key={m.id}
                className={`cb-msg ${
                  m.role === "user" ? "cb-msg--user" : "cb-msg--bot"
                }`}
              >
                <div className="cb-bubble">
                  {m.role === "bot" ? renderRichText(m.text) : m.text}
                </div>
              </div>
            ))}

            {sending ? (
              <div className="cb-msg cb-msg--bot">
                <div className="cb-bubble">Đang trả lời…</div>
              </div>
            ) : null}
          </div>

          {err ? <div className="cb-error">{err}</div> : null}

          <form className="cb-form" onSubmit={onSubmit}>
            <input
              className="cb-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Nhập câu hỏi…"
            />
            <button
              className="cb-send"
              type="submit"
              disabled={sending || !input.trim()}
            >
              Gửi
            </button>
          </form>
        </div>
      )}
    </>
  );
}
