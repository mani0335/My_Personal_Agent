/* ==========================================
   ARIA – Memory System (memory.js)
   Stores user data in localStorage
   ========================================== */

const Memory = (() => {
  const KEY = 'aria_memory';

  function load() {
    try {
      return JSON.parse(localStorage.getItem(KEY)) || {};
    } catch {
      return {};
    }
  }

  function save(data) {
    localStorage.setItem(KEY, JSON.stringify(data));
  }

  function get(key) {
    return load()[key];
  }

  function set(key, value) {
    const data = load();
    data[key] = value;
    save(data);
  }

  function getAll() {
    return load();
  }

  function clear() {
    localStorage.removeItem(KEY);
  }

  function toContextString() {
    const data = load();
    if (Object.keys(data).length === 0) return '';
    const lines = Object.entries(data).map(([k, v]) => `- ${k}: ${v}`);
    return `Remembered info about the user:\n${lines.join('\n')}`;
  }

  // === Parse user text for facts to remember ===
  function tryExtract(text) {
    const t = text.toLowerCase();
    const data = load();
    let extracted = null;

    const patterns = [
      { regex: /(?:save\s+)?my name (?:as|is)\s+([a-zA-Z\s]+?)(?:\s+and|\.|$)/i,  key: 'name',  label: 'name' },
      { regex: /my name is\s+([a-zA-Z\s]+?)(?:\s+and|\.|$)/i,          key: 'name',         label: 'name' },
      { regex: /i(?:'m| am)\s+([a-zA-Z]+)(?:\s+and|\s+from|\.|$)/i,    key: 'name',         label: 'name' },
      { regex: /call me\s+([a-zA-Z\s]+?)(?:\s+and|\.|$)/i,             key: 'name',         label: 'name' },
      { regex: /i(?:'m| am) (\d+) years? old/i,   key: 'age',          label: 'age' },
      { regex: /my age is\s+(\d+)/i,              key: 'age',          label: 'age' },
      { regex: /i live in\s+([a-zA-Z\s]+?)(?:\s+and|\.|$)/i,            key: 'location',     label: 'location' },
      { regex: /i(?:'m| am) from\s+([a-zA-Z\s]+?)(?:\s+and|\.|$)/i,    key: 'location',     label: 'location' },
      { regex: /i work (?:as|at)\s+(.+)/i,        key: 'job',          label: 'job' },
      { regex: /my job is\s+(.+)/i,               key: 'job',          label: 'job' },
      { regex: /i(?:'m| am) a\s+(.+)/i,           key: 'role',         label: 'role' },
      { regex: /i like\s+(.+)/i,                  key: 'likes',        label: 'likes' },
      { regex: /i love\s+(.+)/i,                  key: 'loves',        label: 'loves' },
      { regex: /my favorite\s+\w+ is\s+(.+)/i,   key: 'favorite',     label: 'favorite thing' },
      { regex: /remember that\s+(.+)/i,           key: 'note',         label: 'note' },
      { regex: /my email is\s+(\S+)/i,            key: 'email',        label: 'email' },
      { regex: /my phone is\s+(\S+)/i,            key: 'phone',        label: 'phone' },
    ];

    for (const p of patterns) {
      const match = text.match(p.regex);
      if (match) {
        const value = match[1].trim();
        data[p.key] = value;
        extracted = { key: p.key, value, label: p.label };
        break;
      }
    }

    if (extracted) save(data);
    return extracted;
  }

  // === Check for memory recall questions ===
  function tryRecall(text) {
    const t = text.toLowerCase();
    const data = load();

    if (/what(?:'s| is) my name/i.test(t)) {
      return data.name ? `Your name is ${data.name}!` : "I don't know your name yet. Tell me!";
    }
    if (/how old am i|what(?:'s| is) my age/i.test(t)) {
      return data.age ? `You are ${data.age} years old.` : "I don't know your age.";
    }
    if (/where do i live|where am i from/i.test(t)) {
      return data.location ? `You are from ${data.location}.` : "I haven't been told where you live.";
    }
    if (/what(?:'s| is) my job|what do i do/i.test(t)) {
      return (data.job || data.role)
        ? `You work as a ${data.job || data.role}.`
        : "I don't know your job yet.";
    }
    if (/what do i like/i.test(t)) {
      return data.likes ? `You like ${data.likes}.` : "You haven't told me what you like yet.";
    }
    if (/what do you remember|what do you know about me/i.test(t)) {
      const all = getAll();
      if (Object.keys(all).length === 0) return "You haven't told me anything about yourself yet!";
      const lines = Object.entries(all).map(([k, v]) => `• **${k}**: ${v}`);
      return `Here's what I remember about you:\n${lines.join('\n')}`;
    }
    return null;
  }

  return { get, set, getAll, clear, toContextString, tryExtract, tryRecall, load };
})();

// === Render memory panel ===
function renderMemoryPanel() {
  const list = document.getElementById('memory-list');
  if (!list) return;
  const data = Memory.getAll();
  const entries = Object.entries(data);

  if (entries.length === 0) {
    list.innerHTML = '<div style="color:var(--text-secondary);font-size:12px;text-align:center;padding:20px 0;">No memories yet. Tell me about yourself!</div>';
    return;
  }

  list.innerHTML = entries.map(([k, v]) =>
    `<div class="memory-item">
      <span class="mem-key">${k}</span>
      <span>${v}</span>
    </div>`
  ).join('');
}
