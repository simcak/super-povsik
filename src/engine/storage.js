// Ukládání postupu a nastavení do prohlížeče (localStorage).
const KEY = 'superPovsik.v1';

function read() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {};
  } catch {
    return {};
  }
}

function write(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* soukromé okno apod. – hra funguje i bez ukládání */
  }
}

export const storage = {
  get muted() {
    return !!read().muted;
  },
  set muted(v) {
    write({ ...read(), muted: !!v });
  },
  levelResult(id) {
    return read().levels?.[id] || null;
  },
  saveLevelResult(id, coins, time) {
    const data = read();
    data.levels = data.levels || {};
    const prev = data.levels[id];
    data.levels[id] = {
      done: true,
      bestCoins: Math.max(coins, prev?.bestCoins || 0),
      bestTime: prev?.bestTime ? Math.min(prev.bestTime, time) : time,
    };
    write(data);
  },
};
