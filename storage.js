export const STORAGE_KEYS = {
  stats: 'neon-pulse:stats:v2',
  leaderboard: 'neon-pulse:leaderboard:v1',
  skins: 'neon-pulse:skins:v1',
  themes: 'neon-pulse:themes:v1',
  prefs: 'neon-pulse:prefs:v1'
};

const DEFAULT_STATS = {
  bestByKey: {},
  bestScore: 0,
  maxCombo: 0,
  bestPerfectStreak: 0,
  totalPerfects: 0,
  gamesPlayed: 0,
  timeAttackFinished: 0,
  feverTriggers: 0,
  bossesDefeated: 0,
  bossRushBestWave: 0,
  dailyStreak: 0,
  dailyLastCompletedDate: null,
  dailyCompletedCount: 0,
  dailyBestByDate: {}
};

const DEFAULT_PREFS = {
  initials: 'ACE',
  musicMuted: false,
  sfxMuted: false,
  musicVol: 0.55,
  sfxVol: 0.8,
  musicStyle: 'outrun',
  reducedFlash: false,
  highContrast: false,
  colorblindCues: false
};

function safeRead(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function safeWrite(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function scoreKey(mode, difficulty) {
  return `${mode}:${difficulty}`;
}

export function getTodayDateKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getYesterdayDateKey() {
  const now = new Date();
  now.setDate(now.getDate() - 1);
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function loadStats() {
  const raw = safeRead(STORAGE_KEYS.stats, {});
  const v1 = safeRead('neon-pulse:stats:v1', null);
  const bestByKey = { ...(raw.bestByKey || {}) };
  if (v1 && v1.bestByDiff) {
    for (const [diff, val] of Object.entries(v1.bestByDiff)) {
      const k = scoreKey('classic', diff);
      if ((Number(val) || 0) > (bestByKey[k] || 0)) {
        bestByKey[k] = Number(val) || 0;
      }
    }
  }
  const bestFromKeys = Math.max(0, ...Object.values(bestByKey).map((v) => Number(v) || 0));
  return {
    bestByKey,
    bestScore: Math.max(Number(raw.bestScore) || 0, bestFromKeys),
    maxCombo: Math.max(Number(raw.maxCombo) || 0, Number(v1?.maxCombo) || 0),
    bestPerfectStreak: Number(raw.bestPerfectStreak) || 0,
    totalPerfects: Number(raw.totalPerfects) || 0,
    gamesPlayed: Math.max(Number(raw.gamesPlayed) || 0, Number(v1?.gamesPlayed) || 0),
    timeAttackFinished: Number(raw.timeAttackFinished) || 0,
    feverTriggers: Number(raw.feverTriggers) || 0,
    bossesDefeated: Number(raw.bossesDefeated) || 0,
    bossRushBestWave: Number(raw.bossRushBestWave) || 0,
    dailyStreak: Number(raw.dailyStreak) || 0,
    dailyLastCompletedDate: typeof raw.dailyLastCompletedDate === 'string' ? raw.dailyLastCompletedDate : null,
    dailyCompletedCount: Number(raw.dailyCompletedCount) || 0,
    dailyBestByDate: raw.dailyBestByDate && typeof raw.dailyBestByDate === 'object' ? { ...raw.dailyBestByDate } : {}
  };
}

export function saveStats(stats) {
  return safeWrite(STORAGE_KEYS.stats, stats);
}

export function loadLeaderboard() {
  const list = safeRead(STORAGE_KEYS.leaderboard, []);
  if (!Array.isArray(list)) return [];
  return list
    .filter((entry) => entry && typeof entry.score === 'number')
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);
}

export function qualifiesForLeaderboard(score, list) {
  if (score <= 0) return false;
  if (list.length < 10) return true;
  return score > list[list.length - 1].score;
}

export function addLeaderboardEntry(entry) {
  const cleanInitials = String(entry.initials || 'ACE')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 3) || 'ACE';

  const record = {
    id: `lb-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    initials: cleanInitials,
    score: Math.round(entry.score),
    mode: entry.mode,
    difficulty: entry.difficulty,
    maxCombo: entry.maxCombo,
    accuracy: entry.accuracy,
    date: new Date().toISOString().slice(0, 10)
  };

  const merged = [...loadLeaderboard(), record]
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);
  safeWrite(STORAGE_KEYS.leaderboard, merged);
  return { list: merged, savedId: record.id };
}

export function clearLeaderboard() {
  safeWrite(STORAGE_KEYS.leaderboard, []);
}

export function loadSkinState() {
  const raw = safeRead(STORAGE_KEYS.skins, {});
  const unlocked = Array.isArray(raw.unlocked) ? raw.unlocked : [];
  if (!unlocked.includes('classic')) unlocked.unshift('classic');
  return {
    equipped: typeof raw.equipped === 'string' && unlocked.includes(raw.equipped)
      ? raw.equipped
      : 'classic',
    unlocked: Array.from(new Set(unlocked))
  };
}

export function saveSkinState(skinState) {
  return safeWrite(STORAGE_KEYS.skins, skinState);
}

export function loadThemeState() {
  const raw = safeRead(STORAGE_KEYS.themes, {});
  const unlocked = Array.isArray(raw.unlocked) ? raw.unlocked : [];
  if (!unlocked.includes('grid-classic')) unlocked.unshift('grid-classic');
  return {
    equipped: typeof raw.equipped === 'string' && unlocked.includes(raw.equipped)
      ? raw.equipped
      : 'grid-classic',
    unlocked: Array.from(new Set(unlocked))
  };
}

export function saveThemeState(themeState) {
  return safeWrite(STORAGE_KEYS.themes, themeState);
}

export function loadPrefs() {
  const raw = safeRead(STORAGE_KEYS.prefs, {});
  const validStyle = ['outrun', 'midnight', 'hyperdrive'].includes(raw.musicStyle)
    ? raw.musicStyle
    : DEFAULT_PREFS.musicStyle;
  return {
    initials: typeof raw.initials === 'string'
      ? raw.initials.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3) || 'ACE'
      : DEFAULT_PREFS.initials,
    musicMuted: Boolean(raw.musicMuted),
    sfxMuted: Boolean(raw.sfxMuted),
    musicVol: typeof raw.musicVol === 'number' ? raw.musicVol : DEFAULT_PREFS.musicVol,
    sfxVol: typeof raw.sfxVol === 'number' ? raw.sfxVol : DEFAULT_PREFS.sfxVol,
    musicStyle: validStyle,
    reducedFlash: Boolean(raw.reducedFlash),
    highContrast: Boolean(raw.highContrast),
    colorblindCues: Boolean(raw.colorblindCues)
  };
}

export function savePrefs(prefs) {
  return safeWrite(STORAGE_KEYS.prefs, prefs);
}

export function getDefaultStats() {
  return { ...DEFAULT_STATS, bestByKey: {}, dailyBestByDate: {} };
}
