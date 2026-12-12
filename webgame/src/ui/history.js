const KEY = 'bb_history_v0361';
export const loadHistory = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };
export const saveHistory = (g) => { const h = loadHistory(); h.push(g); localStorage.setItem(KEY, JSON.stringify(h)); };
export const setHistory = (h) => localStorage.setItem(KEY, JSON.stringify(h));
export const download = (name, text, type = 'application/json') => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
