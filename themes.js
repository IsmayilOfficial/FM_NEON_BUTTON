export const ARENA_THEMES = [
  {
    id: 'grid-classic',
    name: 'Dynamic Arcade',
    requirement: 'Unlocked by default',
    description: 'Phase-shifting neon spectrum over a classic synthwave horizon grid.',
    gridStyle: 'classic',
    bg: '#32202b',
    neon: null,
    rgb: null,
    floorRgb: null,
    sunDisc: false,
    check: () => true,
    progress: () => 'Unlocked'
  },
  {
    id: 'sunset-horizon',
    name: 'Outrun Sunset',
    requirement: 'Score 1,500+ in any run',
    description: 'Sliced retro solar disc above a warm amber-magenta grid.',
    gridStyle: 'sunset',
    bg: '#1c0b1b',
    neon: '#ff7b39',
    rgb: '255, 123, 57',
    floorRgb: '255, 72, 140',
    sunDisc: true,
    check: (stats) => stats.bestScore >= 1500,
    progress: (stats) => `${Math.min(stats.bestScore, 1500).toLocaleString()} / 1,500`
  },
  {
    id: 'cyber-matrix',
    name: 'Cyber Matrix',
    requirement: 'Reach a 12x combo',
    description: 'Emerald circuit traces pulsing across a deep emerald floor.',
    gridStyle: 'circuit',
    bg: '#071713',
    neon: '#00f5a0',
    rgb: '0, 245, 160',
    floorRgb: '0, 245, 160',
    sunDisc: false,
    check: (stats) => stats.maxCombo >= 12,
    progress: (stats) => `${Math.min(stats.maxCombo, 12)} / 12 combo`
  },
  {
    id: 'midnight-velvet',
    name: 'Midnight Cobalt',
    requirement: 'Complete 1 Daily Challenge',
    description: 'Nocturnal indigo horizon with electric cobalt grid waves.',
    gridStyle: 'cobalt',
    bg: '#090e21',
    neon: '#38bdf8',
    rgb: '56, 189, 248',
    floorRgb: '96, 165, 250',
    sunDisc: false,
    check: (stats) => (stats.dailyCompletedCount || 0) >= 1,
    progress: (stats) => `${Math.min(stats.dailyCompletedCount || 0, 1)} / 1 daily`
  },
  {
    id: 'crimson-core',
    name: 'Crimson Reactor',
    requirement: 'Defeat 1 Boss Overload',
    description: 'High-stakes obsidian floor etched with ruby laser crossbeams.',
    gridStyle: 'crimson',
    bg: '#19080f',
    neon: '#ff3b5c',
    rgb: '255, 59, 92',
    floorRgb: '255, 59, 92',
    sunDisc: true,
    check: (stats) => (stats.bossesDefeated || 0) >= 1,
    progress: (stats) => `${Math.min(stats.bossesDefeated || 0, 1)} / 1 boss`
  },
  {
    id: 'prism-void',
    name: 'Prism Diamond',
    requirement: 'Clear Boss Wave 2 in Boss Rush',
    description: 'Diamond-mesh arena lattice bathed in ultraviolet aurora.',
    gridStyle: 'prism',
    bg: '#130b24',
    neon: '#e879f9',
    rgb: '232, 121, 249',
    floorRgb: '192, 132, 252',
    sunDisc: false,
    check: (stats) => (stats.bossRushBestWave || 0) >= 2,
    progress: (stats) => `${Math.min(stats.bossRushBestWave || 0, 2)} / 2 waves`
  }
];

export function getThemeById(id) {
  return ARENA_THEMES.find((theme) => theme.id === id) || ARENA_THEMES[0];
}

export function evaluateThemeUnlocks(stats, currentlyUnlocked) {
  const unlockedSet = new Set(currentlyUnlocked);
  const newlyUnlocked = [];
  for (const theme of ARENA_THEMES) {
    if (!unlockedSet.has(theme.id) && theme.check(stats)) {
      unlockedSet.add(theme.id);
      newlyUnlocked.push(theme);
    }
  }
  return {
    unlocked: Array.from(unlockedSet),
    newlyUnlocked
  };
}
