export const SKINS = [
  {
    id: 'classic',
    name: 'Classic Tube',
    requirement: 'Unlocked by default',
    description: 'The original glowing border and soft floor reflection.',
    className: 'skin-classic',
    check: () => true,
    progress: () => 'Unlocked'
  },
  {
    id: 'capsule',
    name: 'Chrome Capsule',
    requirement: 'Score 1,000+ in any run',
    description: 'Wide rounded pill tube with crisp double inner rim.',
    className: 'skin-capsule',
    check: (stats) => stats.bestScore >= 1000,
    progress: (stats) => `${Math.min(stats.bestScore, 1000).toLocaleString()} / 1,000`
  },
  {
    id: 'bevel',
    name: 'Cyber Bevel',
    requirement: 'Reach a 10x combo',
    description: 'Sharp angled arcade chassis with laser-cut corners.',
    className: 'skin-bevel',
    check: (stats) => stats.maxCombo >= 10,
    progress: (stats) => `${Math.min(stats.maxCombo, 10)} / 10 combo`
  },
  {
    id: 'prism',
    name: 'Prism Glass',
    requirement: 'Hit 15 total Perfects',
    description: 'Frosted translucent glass tube with bright rim flare.',
    className: 'skin-prism',
    check: (stats) => stats.totalPerfects >= 15,
    progress: (stats) => `${Math.min(stats.totalPerfects, 15)} / 15 perfects`
  },
  {
    id: 'diner',
    name: 'Retro Marquee',
    requirement: 'Score 3,000+ in any run',
    description: 'Double-rail vintage sign frame with warm spacing.',
    className: 'skin-diner',
    check: (stats) => stats.bestScore >= 3000,
    progress: (stats) => `${Math.min(stats.bestScore, 3000).toLocaleString()} / 3,000`
  },
  {
    id: 'wire',
    name: 'Laser Wire',
    requirement: 'Finish a Time Attack run',
    description: 'Ultra-thin precision wireframe edge with sharp glow.',
    className: 'skin-wire',
    check: (stats) => stats.timeAttackFinished >= 1,
    progress: (stats) => `${Math.min(stats.timeAttackFinished, 1)} / 1 run`
  },
  {
    id: 'starlight',
    name: 'Starlight Prism',
    requirement: 'Trigger Fever Mode twice',
    description: 'Spectrum shifting neon border with peak radiance.',
    className: 'skin-starlight',
    check: (stats) => stats.feverTriggers >= 2,
    progress: (stats) => `${Math.min(stats.feverTriggers, 2)} / 2 fevers`
  },
  {
    id: 'overlord',
    name: 'Crimson Overlord',
    requirement: 'Defeat 2 Bosses across runs',
    description: 'Heavy armored plasma bezel forged in Boss Overload.',
    className: 'skin-overlord',
    check: (stats) => stats.bossesDefeated >= 2,
    progress: (stats) => `${Math.min(stats.bossesDefeated || 0, 2)} / 2 bosses`
  },
  {
    id: 'solstice',
    name: 'Solar Daily',
    requirement: 'Complete 1 Daily Challenge',
    description: 'Gold-plated precision tube awarded for Daily clears.',
    className: 'skin-solstice',
    check: (stats) => stats.dailyCompletedCount >= 1,
    progress: (stats) => `${Math.min(stats.dailyCompletedCount || 0, 1)} / 1 daily`
  }
];

export function getSkinById(id) {
  return SKINS.find((skin) => skin.id === id) || SKINS[0];
}

export function evaluateNewUnlocks(stats, currentlyUnlocked) {
  const unlockedSet = new Set(currentlyUnlocked);
  const newlyUnlocked = [];
  for (const skin of SKINS) {
    if (!unlockedSet.has(skin.id) && skin.check(stats)) {
      unlockedSet.add(skin.id);
      newlyUnlocked.push(skin);
    }
  }
  return {
    unlocked: Array.from(unlockedSet),
    newlyUnlocked
  };
}
