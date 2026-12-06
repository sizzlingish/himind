// Repeated concern detection. Only runs when the user has given consent.
// `history` holds previous detection results (topics + triggers), not raw message text.

const DAY_MS = 24 * 60 * 60 * 1000;

function withinWindow(entry, windowDays, now) {
  if (!entry.timestamp) return true;
  const t = new Date(entry.timestamp).getTime();
  if (Number.isNaN(t)) return true;
  return now - t <= windowDays * DAY_MS;
}

/**
 * @param {object} args
 * @param {boolean} args.consent
 * @param {Array<{topics: string[], triggers: string[], timestamp?: any}>} args.history previous messages' detections
 * @param {{topics: string[], triggers: string[]}} args.current detection for the current message
 * @param {number} [args.minOccurrences] count (including current message) needed to call a concern "repeated"
 * @param {number} [args.windowDays]
 */
export function detectRepeatedConcerns({
  consent,
  history = [],
  current,
  minOccurrences = 3,
  windowDays = 30,
  now = Date.now(),
}) {
  if (!consent) return { enabled: false, repeated: [] };

  const counts = new Map(); // key -> { type, name, count }
  const bump = (type, name) => {
    if (!name || name === "other") return;
    const key = `${type}:${name.toLowerCase()}`;
    const row = counts.get(key) || { type, name: name.toLowerCase(), count: 0 };
    row.count += 1;
    counts.set(key, row);
  };

  const entries = [
    ...history.filter((h) => withinWindow(h, windowDays, now)),
    { topics: current.topics, triggers: current.triggers },
  ];

  for (const entry of entries) {
    // one count per message per concern, even if listed twice
    for (const t of new Set(entry.topics || [])) bump("topic", t);
    for (const t of new Set((entry.triggers || []).map((x) => x.toLowerCase()))) bump("trigger", t);
  }

  const repeated = [...counts.values()]
    .filter((r) => r.count >= minOccurrences)
    .sort((a, b) => b.count - a.count);

  return { enabled: true, repeated };
}
