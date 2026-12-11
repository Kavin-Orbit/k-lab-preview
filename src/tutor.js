// AI tutor (spec 4.9). Layer 1: provider-independent request builder (pure function, tested).
// Layer 2: adapters that hand the request to a provider. No paid API is used anywhere.

export const MODES = {
  concept: { label: 'Concept Explainer', rule: 'Explain the underlying concept at first-year undergraduate level, with a physical picture and one worked example. Keep the mathematics correct and state any approximations.' },
  derivation: { label: 'Derivation Assistant', rule: 'Walk me through the derivation step by step. State every assumption explicitly and say which physical law or mathematical identity each step uses.' },
  socratic: { label: 'Socratic Tutor', rule: 'Do NOT give me the final answer or the full solution. Ask me one guiding question at a time and give progressive hints only when I ask. Wait for my reply after each question.' },
  solver: { label: 'Problem Solver', rule: 'Identify the relevant principles, solve the problem completely, then check the result: units, limiting cases and order of magnitude.' }
};

/** Builds the tutoring request text. Pure and deterministic: same input → same text. */
export function buildRequest({ mode = 'concept', course = '', topic = '', context = [], question = '' }) {
  const m = MODES[mode] || MODES.concept;
  const lines = [
    `I am a first-year BSc (Honours) Physics student${course ? `. This relates to my course ${course}` : ''}${topic ? `, topic: ${topic}` : ''}.`,
    '',
    `Please act as my physics tutor in this mode: ${m.label}.`,
    m.rule,
    'Distinguish clearly between conceptual explanation, mathematical derivation and numerical results. Write mathematics in LaTeX.'
  ];
  if (context.length) { lines.push('', 'Context from the simulation I am using (K-Lab):'); for (const [k, v] of context) lines.push(`- ${k}: ${v}`); }
  lines.push('', `My question: ${question.trim() || '(I have not written a specific question yet. Start by asking me what I want to understand.)'}`);
  return lines.join('\n');
}

/** Copy text to the clipboard. Returns true on success. Must be called from a user tap/click. */
export async function copyText(text) {
  try { if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(text); return true; } } catch (e) { }
  try { // older fallback
    const ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, text.length); const ok = document.execCommand('copy'); ta.remove(); return ok;
  } catch (e) { return false; }
}

/** Adapters: each takes the request text. Keep provider-specific details here only. */
export const ADAPTERS = {
  claude: {
    label: 'Open in Claude',
    // Copies first (so pasting always works), then opens a new Claude chat with the text pre-filled where supported.
    async send(text) {
      const copied = await copyText(text);
      const q = encodeURIComponent(text);
      const url = q.length < 6000 ? `https://claude.ai/new?q=${q}` : 'https://claude.ai/new';
      window.open(url, '_blank', 'noopener');
      return { copied, prefilled: q.length < 6000 };
    }
  },
  copy: { label: 'Copy prompt', async send(text) { return { copied: await copyText(text) }; } }
};
