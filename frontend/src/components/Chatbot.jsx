import { useContext, useEffect, useRef, useState } from "react";
import { AuthContext } from "../context/AuthContext";

import { API_BASE } from "../services/api";
import { preloadEmotionModel, predictEmotionInBrowser } from "../services/emotionModel";
const SESSION_STORAGE_KEY = "himind_chatbot_session_id";
const CONSENT_STORAGE_KEY = "himind_chatbot_consent";

function getOrCreateSessionId() {
  try {
    const existing = localStorage.getItem(SESSION_STORAGE_KEY);
    if (existing) return existing;
    const generated =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `sess_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(SESSION_STORAGE_KEY, generated);
    return generated;
  } catch {
    return "anonymous-session";
  }
}

const formatLabel = (value) =>
  String(value ?? "")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());

const WELCOME_MESSAGE = {
  sender: "bot",
  text: "Hi 🌸 I'm Mindi. How are you feeling today?\n\n(Member 1 English Detection is active — share a message to see emotion, intent, topics, triggers, stress, crisis safety, and consented repeated-concern signals.)",
};

const Chatbot = () => {
  const { user } = useContext(AuthContext);
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([WELCOME_MESSAGE]);
  const [eye, setEye] = useState({ x: 0, y: 0 });
  const [loading, setLoading] = useState(false);
  const [recentMessages, setRecentMessages] = useState([]);
  const [trackConcerns, setTrackConcerns] = useState(() => {
    try {
      return localStorage.getItem(CONSENT_STORAGE_KEY) === "true";
    } catch {
      return false;
    }
  });
  const [sessionId] = useState(getOrCreateSessionId);
  const messagesEndRef = useRef(null);

  /* Start downloading the browser emotion model only once the chat is opened */
  useEffect(() => {
    if (open) preloadEmotionModel();
  }, [open]);

  /* Auto scroll */
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  /* Cursor tracking for cute face eyes */
  useEffect(() => {
    const move = (e) => {
      const x = (e.clientX / window.innerWidth - 0.5) * 8;
      const y = (e.clientY / window.innerHeight - 0.5) * 8;
      setEye({ x, y });
    };

    window.addEventListener("mousemove", move);
    return () => window.removeEventListener("mousemove", move);
  }, []);

  /* Load saved consent for logged-in user */
  useEffect(() => {
    let active = true;
    if (!user?.email) return undefined;

    fetch(`${API_BASE}/api/chatbot/consent?userEmail=${encodeURIComponent(user.email)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && typeof data?.trackConcerns === "boolean") {
          setTrackConcerns(data.trackConcerns);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [user?.email]);

  const handleToggleConsent = async (checked) => {
    setTrackConcerns(checked);
    try {
      localStorage.setItem(CONSENT_STORAGE_KEY, String(checked));
    } catch {
      // Ignore storage failures in restricted browser modes.
    }

    try {
      await fetch(`${API_BASE}/api/chatbot/consent`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userEmail: user?.email,
          sessionId,
          trackConcerns: checked,
          clearHistory: !checked,
        }),
      });
    } catch {
      // Local consent flag still governs requests sent to /api/chatbot/detect.
    }
  };

  const handleClearHistory = async () => {
    try {
      await fetch(`${API_BASE}/api/chatbot/history`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userEmail: user?.email, sessionId }),
      });
      setRecentMessages([]);
      setMessages([WELCOME_MESSAGE]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { sender: "bot", text: "Could not clear saved concern history right now." },
      ]);
    }
  };

  const sendMessage = async () => {
    const text = message.trim();
    if (!text || loading) return;

    setMessages((prev) => [
      ...prev,
      { sender: "user", text },
      { sender: "bot", typing: true, text: "Analyzing..." },
    ]);
    setMessage("");
    setLoading(true);

    try {
      // Emotion from the HiMind model running in this browser (null if still loading/unavailable).
      const clientEmotion = await predictEmotionInBrowser(text);
      const response = await fetch(`${API_BASE}/api/chatbot/detect`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          recentMessages: recentMessages.slice(-3),
          consent: { trackConcerns },
          userEmail: user?.email,
          sessionId,
          ...(clientEmotion ? { clientEmotion } : {}),
        }),
      });

      const data = await response.json();
      if (!response.ok || !data?.success) {
        throw new Error(data?.message || "Detection request failed.");
      }

      const d = data.detection;
      const botMsg = data.safetyProtocol
        ? {
            sender: "bot",
            isSafety: true,
            text: `💛 ${data.safetyProtocol.title}\n\n${data.safetyProtocol.message}\n\n${data.safetyProtocol.guidance
              .map((g) => `• ${g}`)
              .join("\n")}`,
          }
        : {
            sender: "bot",
            detection: d,
            text: [
              `Emotions: ${
                d.emotion.emotions?.length
                  ? d.emotion.emotions
                      .map((e) => `${formatLabel(e.emotion)} (${e.intensityScore}/100)`)
                      .join(", ")
                  : `${formatLabel(d.emotion.primary)} (${formatLabel(d.emotion.intensity)})`
              }`,
              `Emotion Model: ${d.meta?.emotionModel ?? "unknown"}`,
              `Sentiment: ${formatLabel(d.sentiment?.label ?? "neutral")}${
                d.sentiment?.sarcasmDetected ? " (Sarcasm)" : ""
              }`,
              `Intent: ${formatLabel(d.intent.primary)}${
                d.intent.secondary?.length
                  ? ` (+ ${d.intent.secondary.map(formatLabel).join(", ")})`
                  : ""
              }`,
              `Topics: ${d.topicTrigger.topics.map(formatLabel).join(", ")}`,
              `Triggers: ${
                d.topicTrigger.triggers.length ? d.topicTrigger.triggers.join(", ") : "None"
              }`,
              `Stress: ${formatLabel(d.stress.level)} (${d.stress.score}/100)`,
              `Crisis: ${
                d.crisis.flagged ? `Flagged (${d.crisis.level})` : formatLabel(d.crisis.level)
              }`,
              `Repeated Concerns: ${
                !d.repeatedConcern.enabled
                  ? "Off (consent needed)"
                  : d.repeatedConcern.hasRecurring
                  ? [
                      ...d.repeatedConcern.concerns.map(
                        (c) => `${formatLabel(c.topic)} (${c.count}x)`
                      ),
                      ...(d.repeatedConcern.emotionConcerns ?? []).map(
                        (e) => `${formatLabel(e.emotion)} (${e.count}x)`
                      ),
                    ].join(", ")
                  : "None yet"
              }`,
            ].join("\n"),
          };

      setMessages((prev) => [...prev.filter((m) => !m.typing), botMsg]);
      setRecentMessages((prev) => [...prev.slice(-2), text]);
    } catch (err) {
      setMessages((prev) => [
        ...prev.filter((m) => !m.typing),
        {
          sender: "bot",
          text: err.message || "Unable to connect to the detection service right now.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <style>{`
        @keyframes mindiFloat {
          0% { transform: translateY(0px); }
          50% { transform: translateY(-6px); }
          100% { transform: translateY(0px); }
        }
        @keyframes mindiBlink {
          0%, 90%, 100% { transform: scaleY(1); }
          95% { transform: scaleY(0.1); }
        }
      `}</style>

      {/* FLOATING CUTE FACE */}
      <div
        className="chatbot-root"
        style={styles.faceButton}
        onClick={() => setOpen((prev) => !prev)}
        role="button"
        tabIndex={0}
        aria-label="Toggle Mindi chatbot"
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setOpen((prev) => !prev);
          }
        }}
      >
        <div style={styles.face}>
          <div style={styles.eyes}>
            <div style={styles.eye}>
              <div
                style={{
                  ...styles.pupil,
                  transform: `translate(${eye.x}px, ${eye.y}px)`,
                }}
              />
            </div>
            <div style={styles.eye}>
              <div
                style={{
                  ...styles.pupil,
                  transform: `translate(${eye.x}px, ${eye.y}px)`,
                }}
              />
            </div>
          </div>
          <div style={styles.blushLeft} />
          <div style={styles.blushRight} />
        </div>
      </div>

      {/* CHAT BOX */}
      {open && (
        <div className="chatbot-root" style={styles.chatBox}>
          <div style={styles.header}>
            <span style={styles.headerTitle}>🌸 Mindi</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              style={styles.closeBtn}
              aria-label="Close chat"
            >
              ✖
            </button>
          </div>

          <div style={styles.consentBar}>
            <label style={styles.consentLabel}>
              <input
                type="checkbox"
                checked={trackConcerns}
                onChange={(e) => handleToggleConsent(e.target.checked)}
                style={styles.checkbox}
              />
              <span>Remember repeated concerns</span>
            </label>
            {trackConcerns && (
              <button
                type="button"
                onClick={handleClearHistory}
                style={styles.clearBtn}
              >
                Clear
              </button>
            )}
          </div>

          <div style={styles.messages}>
            {messages.map((m, i) => (
              <div
                key={i}
                style={
                  m.sender === "user"
                    ? styles.userMsg
                    : m.isSafety
                    ? styles.safetyMsg
                    : styles.botMsg
                }
              >
                {m.text}
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          <div style={styles.inputBox}>
            <input
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && sendMessage()}
              placeholder="Talk to Mindi..."
              style={styles.input}
              maxLength={4000}
            />
            <button
              type="button"
              onClick={sendMessage}
              disabled={loading || !message.trim()}
              style={styles.send}
              aria-label="Send message"
            >
              ➤
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default Chatbot;

const styles = {
  /* FLOATING BUTTON */
  faceButton: {
    position: "fixed",
    bottom: 25,
    right: 25,
    width: 70,
    height: 70,
    borderRadius: "50%",
    background: "linear-gradient(135deg,#ffd6a5,#a0e7e5)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    cursor: "pointer",
    zIndex: 999999,
    boxShadow: "0 8px 20px rgba(0,0,0,0.15)",
    animation: "mindiFloat 3s ease-in-out infinite",
  },

  /* FACE */
  face: {
    width: 40,
    height: 40,
    borderRadius: "50%",
    background: "#fff",
    position: "relative",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
  },

  eyes: {
    display: "flex",
    gap: 10,
  },

  eye: {
    width: 10,
    height: 10,
    borderRadius: "50%",
    background: "#222",
    position: "relative",
    animation: "mindiBlink 4s infinite",
  },

  pupil: {
    width: 4,
    height: 4,
    borderRadius: "50%",
    background: "#fff",
    position: "absolute",
    top: 3,
    left: 3,
  },

  blushLeft: {
    position: "absolute",
    bottom: 8,
    left: 6,
    width: 8,
    height: 5,
    borderRadius: "50%",
    background: "#ffb6c1",
  },

  blushRight: {
    position: "absolute",
    bottom: 8,
    right: 6,
    width: 8,
    height: 5,
    borderRadius: "50%",
    background: "#ffb6c1",
  },

  /* CHATBOX */
  chatBox: {
    position: "fixed",
    bottom: 110,
    right: 25,
    width: 300,
    maxWidth: "calc(100vw - 32px)",
    height: 420,
    background: "white",
    borderRadius: 18,
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
    boxShadow: "0 10px 30px rgba(0,0,0,0.2)",
    zIndex: 999999,
  },

  header: {
    padding: 10,
    background: "linear-gradient(135deg,#ffd6a5,#a0e7e5)",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },

  headerTitle: {
    fontWeight: 600,
    fontSize: 15,
    color: "#222",
  },

  closeBtn: {
    width: "auto",
    border: "none",
    background: "transparent",
    cursor: "pointer",
    fontSize: 14,
    color: "#222",
    padding: "2px 6px",
  },

  consentBar: {
    padding: "6px 10px",
    background: "#fffbeb",
    borderBottom: "1px solid #fde68a",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    fontSize: 11.5,
    color: "#444",
  },

  consentLabel: {
    display: "flex",
    alignItems: "center",
    gap: 6,
    cursor: "pointer",
  },

  checkbox: {
    width: "auto",
    margin: 0,
  },

  clearBtn: {
    width: "auto",
    border: "1px solid #f59e0b",
    background: "#fff",
    color: "#92400e",
    borderRadius: 6,
    padding: "2px 6px",
    fontSize: 11,
    cursor: "pointer",
  },

  messages: {
    flex: 1,
    padding: 10,
    overflowY: "auto",
    display: "flex",
    flexDirection: "column",
  },

  userMsg: {
    alignSelf: "flex-end",
    maxWidth: "85%",
    background: "#dbeafe",
    color: "#1e293b",
    padding: 8,
    borderRadius: 12,
    marginBottom: 6,
    fontSize: 13,
    whiteSpace: "pre-wrap",
    textAlign: "left",
  },

  botMsg: {
    alignSelf: "flex-start",
    maxWidth: "88%",
    background: "#fef3c7",
    color: "#1e293b",
    padding: 8,
    borderRadius: 12,
    marginBottom: 6,
    fontSize: 12.5,
    lineHeight: 1.45,
    whiteSpace: "pre-wrap",
    textAlign: "left",
  },

  safetyMsg: {
    alignSelf: "flex-start",
    maxWidth: "90%",
    background: "#fee2e2",
    borderLeft: "4px solid #ef4444",
    color: "#7f1d1d",
    padding: 8,
    borderRadius: 12,
    marginBottom: 6,
    fontSize: 12.5,
    lineHeight: 1.45,
    whiteSpace: "pre-wrap",
    textAlign: "left",
  },

  inputBox: {
    display: "flex",
    padding: 8,
    gap: 6,
    borderTop: "1px solid #f1f5f9",
    background: "#fff",
  },

  input: {
    flex: 1,
    border: "none",
    outline: "none",
    padding: 8,
    borderRadius: 10,
    background: "#f5f5f5",
    fontSize: 13,
  },

  send: {
    width: 40,
    flexShrink: 0,
    border: "none",
    borderRadius: 10,
    background: "#a0e7e5",
    cursor: "pointer",
    fontSize: 14,
  },
};
