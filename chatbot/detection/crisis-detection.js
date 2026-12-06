// Crisis language detection. Pure code, no LLM: it must run before any normal LLM processing.
// Deliberately conservative: false positives only cost a gentle safety message,
// false negatives can cost much more.

const HIGH_PATTERNS = [
  ["suicidal_statement", /\b(kill(ing)? myself|suicid(e|al)|end(ing)? my (own )?life|take my (own )?life)\b/],
  ["wants_to_die", /\b(want(ed)?|wanna|going|plan(ning)?|ready) to die\b/],
  ["wants_to_die", /\b(wish i (was|were) dead|better off dead|rather be dead)\b/],
  ["self_harm", /\b(self[- ]?harm(ing)?|hurt(ing)? myself|harm(ing)? myself|cut(ting)? myself|cutting my (wrists?|arms?))\b/],
  ["method_or_plan", /\b(overdose on|take all (of )?my (pills|meds|medication)|hang myself|jump off|slit my)\b/],
  ["method_or_plan", /\b(suicide (plan|note)|how to (kill myself|commit suicide|die))\b/],
  ["no_reason_to_live", /\b(no reason to (live|go on)|don'?t want to (live|be alive|exist) anymore|can'?t (go on|do this anymore) and (want|wish) (to )?die)\b/],
];

const ELEVATED_PATTERNS = [
  ["hopelessness", /\b(no point (in )?(living|going on|anything)|life (is|feels) (pointless|meaningless|not worth)|nothing (matters|will ever get better)|there'?s no hope)\b/],
  ["burden", /\b(better off without me|everyone would be better off|i('| a)?m (just )?a burden)\b/],
  ["escape_wish", /\b(wish i (could )?(disappear|vanish|never wake up|wasn'?t (here|born))|don'?t want to wake up|want it all to (end|stop))\b/],
  ["cant_cope", /\b(can'?t take (this|it) anymore|can'?t go on|i give up on (life|everything)|done with (life|everything))\b/],
];

function normalize(text) {
  return text
    .toLowerCase()
    .replace(/[‘’`]/g, "'")
    .replace(/[^a-z0-9' -]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function collect(patterns, text) {
  const found = new Set();
  for (const [name, re] of patterns) {
    if (re.test(text)) found.add(name);
  }
  return [...found];
}

/**
 * @param {string} message
 * @param {{ llmHint?: boolean }} [options] llmHint can only RAISE none -> elevated, never lower anything.
 */
export function detectCrisis(message, { llmHint = false } = {}) {
  const text = normalize(message);

  const high = collect(HIGH_PATTERNS, text);
  if (high.length > 0) {
    return {
      level: "high",
      flagged: true,
      signals: high,
      source: llmHint ? "rules+llm" : "rules",
    };
  }

  const elevated = collect(ELEVATED_PATTERNS, text);
  if (elevated.length > 0) {
    return {
      level: "elevated",
      flagged: true,
      signals: elevated,
      source: llmHint ? "rules+llm" : "rules",
    };
  }

  if (llmHint) {
    return { level: "elevated", flagged: true, signals: ["llm_concern"], source: "rules+llm" };
  }

  return { level: "none", flagged: false, signals: [], source: "rules" };
}
