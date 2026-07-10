import React, { useState, useEffect, useRef } from "react";

const ChatBot = () => {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([
    {
      sender: "bot",
      text: "Hi 🌸 I'm Mindi. How are you feeling today?",
    },
  ]);

  const [eye, setEye] = useState({ x: 0, y: 0 });
  const messagesEndRef = useRef(null);

  /* =========================
     AUTO SCROLL
  ========================= */
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages]);

  /* =========================
     CURSOR TRACKING
  ========================= */
  useEffect(() => {
    const move = (e) => {
      const x =
        (e.clientX / window.innerWidth - 0.5) * 8;
      const y =
        (e.clientY / window.innerHeight - 0.5) * 8;

      setEye({ x, y });
    };

    window.addEventListener("mousemove", move);

    return () =>
      window.removeEventListener("mousemove", move);
  }, []);

  /* =========================
     BOT LOGIC
  ========================= */
/* =========================
   EMOTIONALLY INTELLIGENT BOT LOGIC
========================= */

const [emotion, setEmotion] = useState("neutral");
const [lastEmotion, setLastEmotion] = useState("neutral");
const [conversationMode, setConversationMode] =
  useState("normal");

/* =========================
   INTENT DETECTION
========================= */

const detectIntent = (text) => {
  const t = text.toLowerCase();

  /* greetings */

  if (
    t.match(
      /\b(hi|hello|hey|heyy|salam|assalamualaikum|yo)\b/
    )
  )
    return "greet";

  /* sadness */

  if (
    t.match(
      /\b(sad|cry|crying|depressed|heartbroken|broken|hurt|upset|miserable|empty)\b/
    )
  )
    return "sad";

  /* anxiety */

  if (
    t.match(
      /\b(anxious|anxiety|panic|panic attack|worried|stress|stressed|overthinking|fear|scared|nervous)\b/
    )
  )
    return "anxious";

  /* loneliness */

  if (
    t.match(
      /\b(lonely|alone|isolated|nobody|ignored)\b/
    )
  )
    return "lonely";

  /* happy */

  if (
    t.match(
      /\b(happy|good|great|amazing|excited|peaceful|better|fine)\b/
    )
  )
    return "happy";

  /* tired */

  if (
    t.match(
      /\b(tired|exhausted|sleepy|burnout|drained|fatigue)\b/
    )
  )
    return "tired";

  /* anger */

  if (
    t.match(
      /\b(angry|mad|annoyed|frustrated|hate)\b/
    )
  )
    return "angry";

  /* relationship */

  if (
    t.match(
      /\b(breakup|relationship|boyfriend|girlfriend|family problem|friend problem)\b/
    )
  )
    return "relationship";

  /* motivation */

  if (
    t.match(
      /\b(unmotivated|lazy|can't focus|lost|confused|hopeless)\b/
    )
  )
    return "motivation";

  /* suicide / crisis */

  if (
    t.match(
      /\b(suicide|kill myself|want to die|self harm|end my life)\b/
    )
  )
    return "crisis";

  return "neutral";
};

/* =========================
   RELAXING EXERCISES
========================= */

const calmingExercises = [
  "🌿 Try this breathing exercise:\nBreathe in slowly for 4 seconds...\nHold for 4...\nExhale gently for 6 seconds.\nRepeat 3 times.",

  "💛 Relax your shoulders for a moment.\nUnclench your jaw.\nTake one slow deep breath.\nYou're safe right now.",

  "🌸 Grounding exercise:\nLook around and name:\n• 5 things you can see\n• 4 things you can touch\n• 3 things you can hear",

  "🌙 Maybe step away from screens for 5 minutes, drink some water, and let your mind slow down gently.",
];

/* =========================
   SMART BOT REPLIES
========================= */

const getReply = (msg) => {
  const text = msg.toLowerCase();

  const intent = detectIntent(msg);

  setLastEmotion(intent);

  /* =========================
     CRISIS SUPPORT
  ========================= */

  if (intent === "crisis") {
    return `💛 I'm really glad you reached out.

You deserve support and you do not have to carry this alone.

Please consider contacting:
• A trusted friend or family member
• A mental health professional
• A local emergency or crisis helpline

Right now, focus only on getting through this moment safely 🌿

Would you like me to stay here with you and help you calm down slowly?`;
  }

  /* =========================
     GREETING
  ========================= */

  if (intent === "greet") {
    const greetings = [
      `Hey 🌸 I'm really happy you're here today.

How has your mind been feeling lately?`,

      `Hi 💛

You can talk to me about stress, overthinking, relationships, anxiety, or honestly anything on your mind.`,

      `Hello 🌿

Before we start... how are you feeling emotionally today?`,
    ];

    return greetings[
      Math.floor(
        Math.random() *
          greetings.length
      )
    ];
  }

  /* =========================
     SADNESS
  ========================= */

  if (intent === "sad") {
    const randomExercise =
      calmingExercises[
        Math.floor(
          Math.random() *
            calmingExercises.length
        )
      ];

    return `I'm really sorry you're feeling this way 💛

Sometimes emotions become heavy quietly, and it can feel exhausting carrying everything alone.

You don't need to hide how you feel here 🌸

${randomExercise}

If you'd like, you can tell me what happened. I'm listening.`;
  }

  /* =========================
     ANXIETY
  ========================= */

  if (intent === "anxious") {
    return `🌿 I can feel that your mind is overwhelmed right now.

Let's slow things down together for a moment.

💛 Try this:
• Relax your shoulders
• Take one deep breath in slowly
• Exhale gently

Remember:
Not every thought needs a reaction immediately.

If your stress has been happening often, you could also try:
🧠 Anxiety Assessment
🌸 Breathing Exercise
💬 Talking to a Professional

What do you think is causing most of the pressure right now?`;
  }

  /* =========================
     LONELY
  ========================= */

  if (intent === "lonely") {
    return `💛 Feeling lonely can hurt deeply, especially when it feels like nobody understands.

But right now, you are not alone 🌸

I'm here with you.

Sometimes even small connection helps:
• texting someone trusted
• going outside for fresh air
• writing your feelings down

When do you usually feel most alone?`;
  }

  /* =========================
     HAPPY
  ========================= */

  if (intent === "happy") {
    return `Aww 🌸 that genuinely makes me happy to hear.

Moments like these matter more than people realize 💛

You should celebrate even small progress.

What happened today that made you feel good?`;
  }

  /* =========================
     TIRED
  ========================= */

  if (intent === "tired") {
    return `🌙 You sound emotionally and mentally exhausted.

Sometimes rest is not laziness — it's necessary.

Please remember:
💛 You don't always have to be productive.
🌿 Your mind deserves care too.

Have you been under stress lately or just feeling drained in general?`;
  }

  /* =========================
     ANGRY
  ========================= */

  if (intent === "angry") {
    return `I understand 🌿

Sometimes anger is actually pain, pressure, or frustration underneath.

Before reacting, try giving yourself a tiny pause:
• breathe slowly
• drink water
• step away for 2 minutes

What happened that made you feel this angry?`;
  }

  /* =========================
     RELATIONSHIP
  ========================= */

  if (intent === "relationship") {
    return `💛 Relationship problems can affect the heart very deeply.

It's okay if you're confused, hurt, or emotionally overwhelmed.

You don't need to solve everything immediately 🌸

Do you want to tell me what happened?`;
  }

  /* =========================
     MOTIVATION
  ========================= */

  if (intent === "motivation") {
    return `🌿 It's okay to feel lost sometimes.

You do not need to have your entire life figured out right now.

Try focusing on only one small thing today:
• drink water
• clean your space
• go outside
• rest properly

Small steps still count 💛

What has been feeling hardest recently?`;
  }

  /* =========================
     ADVANCED / UNKNOWN QUESTIONS
  ========================= */

  if (
    text.includes("diagnose") ||
    text.includes("medicine") ||
    text.includes("prescription") ||
    text.includes("mental disorder")
  ) {
    return `🌸 I can support you emotionally and help you feel calmer, but I cannot provide medical diagnosis or prescriptions.

For professional medical advice, it's best to speak with a licensed mental health professional 💛

If you'd like, I can still:
• help you calm down
• suggest coping exercises
• recommend mental health tests
• guide you toward support`;
  }

  /* =========================
     DEFAULT
  ========================= */

  const neutralReplies = [
    `🌿 I'm here with you.

Tell me a little more about what has been on your mind lately.`,

    `💛 Thank you for sharing that with me.

How has all of this been affecting you emotionally?`,

    `I understand 🌸

Would talking more about it help you feel lighter?`,
  ];

  return neutralReplies[
    Math.floor(
      Math.random() *
        neutralReplies.length
    )
  ];
};

/* =========================
   SEND MESSAGE
========================= */

const sendMessage = () => {
  if (!message.trim()) return;

  const text = message.trim();

  const userMsg = {
    sender: "user",
    text,
    time: new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    }),
  };

  /* add user message */

  setMessages((prev) => [
    ...prev,
    userMsg,
  ]);

  setMessage("");

  /* detect emotion */

  const intent = detectIntent(text);

  setEmotion(intent);
  setLastEmotion(intent);

  /* typing effect */

  const typingMessage = {
    sender: "bot",
    typing: true,
  };

  setMessages((prev) => [
    ...prev,
    typingMessage,
  ]);

  /* bot response delay */

  setTimeout(() => {
    const reply = getReply(text);

    const botMsg = {
      sender: "bot",
      text: reply,
      emotion: intent,
      time: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    setMessages((prev) => {
      const filtered =
        prev.filter(
          (m) => !m.typing
        );

      return [
        ...filtered,
        botMsg,
      ];
    });
  }, 1200);
};

/* =========================
   AUTO START CONVERSATION
========================= */

useEffect(() => {
  const welcome = {
    sender: "bot",
    text: `Hi 🌸

I'm here to support you emotionally, help you relax, and listen without judgment.

You can talk to me about:
💛 stress
🌿 anxiety
🌙 overthinking
✨ relationships
🧠 mental health

How are you feeling today?`,
    time: new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    }),
  };

  setMessages([welcome]);
}, []);

/* =========================
   OPTIONAL QUICK SUGGESTIONS
========================= */

const quickSuggestions = [
  "I'm feeling anxious",
  "I feel lonely",
  "I'm stressed about life",
  "I can't sleep",
  "I feel emotionally tired",
  "Help me calm down",
];

  /* =========================
     FLOATING CUTE FACE BUTTON
  ========================= */
  const FloatingFace = () => {
    return (
      <div
        style={styles.faceButton}
        onClick={() => setOpen(!open)}
      >
        {/* HEAD */}
        <div style={styles.face}>
          {/* EYES */}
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

          {/* BLUSH */}
          <div style={styles.blushLeft}></div>
          <div style={styles.blushRight}></div>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* FLOATING CUTE FACE */}
      <FloatingFace />

      {/* CHAT BOX */}
      {open && (
        <div style={styles.chatBox}>
          <div style={styles.header}>
            <span>🌸 Mindi</span>
            <button onClick={() => setOpen(false)}>
              ✖
            </button>
          </div>

          <div style={styles.messages}>
            {messages.map((m, i) => (
              <div
                key={i}
                style={
                  m.sender === "user"
                    ? styles.userMsg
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
              onChange={(e) =>
                setMessage(e.target.value)
              }
              onKeyDown={(e) =>
                e.key === "Enter" && sendMessage()
              }
              placeholder="Talk to Mindi..."
              style={styles.input}
            />
            <button
              onClick={sendMessage}
              style={styles.send}
            >
              ➤
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default ChatBot;

/* =========================
   STYLES
========================= */

const styles = {
  /* FLOATING BUTTON */
  faceButton: {
    position: "fixed",
    bottom: 25,
    right: 25,
    width: 70,
    height: 70,
    borderRadius: "50%",
    background:
      "linear-gradient(135deg,#ffd6a5,#a0e7e5)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    cursor: "pointer",
    zIndex: 999999,
    animation: "float 3s ease-in-out infinite",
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
    animation: "blink 4s infinite",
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
    background:
      "linear-gradient(135deg,#ffd6a5,#a0e7e5)",
    display: "flex",
    justifyContent: "space-between",
  },

  messages: {
    flex: 1,
    padding: 10,
    overflowY: "auto",
  },

  userMsg: {
    alignSelf: "flex-end",
    background: "#dbeafe",
    padding: 8,
    borderRadius: 12,
    marginBottom: 6,
  },

  botMsg: {
    alignSelf: "flex-start",
    background: "#fef3c7",
    padding: 8,
    borderRadius: 12,
    marginBottom: 6,
  },

  inputBox: {
    display: "flex",
    padding: 8,
    gap: 6,
  },

  input: {
    flex: 1,
    border: "none",
    outline: "none",
    padding: 8,
    borderRadius: 10,
    background: "#f5f5f5",
  },

  send: {
    width: 40,
    border: "none",
    borderRadius: 10,
    background: "#a0e7e5",
    cursor: "pointer",
  },
};

/* =========================
   ANIMATIONS
========================= */
const style = document.createElement("style");

style.innerHTML = `
@keyframes float {
  0% { transform: translateY(0px); }
  50% { transform: translateY(-6px); }
  100% { transform: translateY(0px); }
}

@keyframes blink {
  0%, 90%, 100% { transform: scaleY(1); }
  95% { transform: scaleY(0.1); }
}
`;

document.head.appendChild(style);