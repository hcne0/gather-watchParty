export const CATEGORIES = [
  {
    id: 'all',
    label: 'All Activities',
    shortLabel: 'All',
    accent: 'var(--sys-hub)',
    description: 'Every live activity inside Gather.',
  },
  {
    id: 'multiplayer',
    label: 'Multiplayer Games',
    shortLabel: 'Multiplayer',
    accent: 'var(--sys-pink)',
    description: 'Turn-based games synced in your room.',
  },
  {
    id: 'watch',
    label: 'Watch Party',
    shortLabel: 'Watch Party',
    accent: 'var(--sys-watch)',
    description: 'Shared cloud browser for videos & tabs.',
  },
  {
    id: 'strategy',
    label: 'Strategy',
    shortLabel: 'Strategy',
    accent: 'var(--sys-strategy)',
    description: 'Outthink your friend four discs at a time.',
  },
  {
    id: 'casual',
    label: 'Casual Games',
    shortLabel: 'Casual',
    accent: 'var(--sys-casual)',
    description: 'Quick cards and tabletop classics.',
  },
]

export const ACTIVITIES = [
  {
    id: 'browser',
    title: 'Shared Browser',
    typeLabel: 'Watch Party',
    platformTag: 'Cloud VM',
    description: 'Watch movies, streams, or browse any site together inside one synced virtual browser.',
    playersLabel: 'Shared Screen',
    actionLabel: 'Open Browser',
    accent: 'var(--sys-watch)',
    image: '/art/watch-party.jpg',
    imageAlt: 'Dark cinema lounge with a floating widescreen screen casting blue and amber light',
    categories: ['all', 'watch'],
    keywords: ['watch', 'party', 'movie', 'browser', 'video', 'youtube', 'netflix', 'stream', 'hyperbeam', 'cloud'],
    minPlayers: 1,
    maxPlayers: null,
    kind: 'browser',
  },
  {
    id: 'connect4',
    title: 'Connect Four',
    typeLabel: 'Strategy',
    platformTag: '2P Board',
    description: 'Drop discs column by column and line up four in a row to win rounds and keep match scores.',
    playersLabel: '2 Players',
    actionLabel: 'Play',
    accent: 'var(--sys-strategy)',
    image: '/art/connect-four.jpg',
    imageAlt: 'Vertical Connect Four board with glowing coral and amber glass discs',
    categories: ['all', 'multiplayer', 'strategy'],
    keywords: ['connect', 'four', '4', 'strategy', 'board', 'disc', 'two player', 'multiplayer', 'match'],
    minPlayers: 2,
    maxPlayers: 2,
    kind: 'game',
  },
  {
    id: 'color-clash',
    title: 'Color Clash',
    typeLabel: 'Casual Games',
    platformTag: '2–8 Cards',
    description: 'Match colors or symbols, reverse turns, stack draws, and keep your hand hidden from rivals.',
    playersLabel: '2–8 Players',
    actionLabel: 'Play',
    accent: 'var(--sys-pink)',
    image: '/art/color-clash.jpg',
    imageAlt: 'Fanned matte-black playing cards edged in red, blue, green, and gold geometric shapes',
    categories: ['all', 'multiplayer', 'casual'],
    keywords: ['color', 'clash', 'card', 'uno', 'casual', 'wild', 'multiplayer', 'deck'],
    minPlayers: 2,
    maxPlayers: 8,
    kind: 'game',
  },
  {
    id: 'ludo',
    title: 'Ludo',
    typeLabel: 'Casual Games',
    platformTag: '2–4 Tabletop',
    description: 'Roll sixes to leave home, dodge opponents on safe stars, capture rivals, and finish first.',
    playersLabel: '2–4 Players',
    actionLabel: 'Play',
    accent: 'var(--sys-casual)',
    image: '/art/ludo.jpg',
    imageAlt: 'Isometric dark matte Ludo board with colored corner yards, tokens, and a die',
    categories: ['all', 'multiplayer', 'casual'],
    keywords: ['ludo', 'dice', 'board', 'tabletop', 'classic', 'casual', 'tokens', 'multiplayer'],
    minPlayers: 2,
    maxPlayers: 4,
    kind: 'game',
  },
]

export const COLLECTIONS = [
  {
    id: 'multiplayer',
    title: 'Multiplayer Games',
    categoryId: 'multiplayer',
    accent: 'var(--sys-hub)',
    subtitle: 'Server-validated matches synced live inside your room.',
    activityIds: ['connect4', 'color-clash', 'ludo'],
  },
  {
    id: 'strategy',
    title: 'Strategy Games',
    categoryId: 'strategy',
    accent: 'var(--sys-strategy)',
    subtitle: 'Head-to-head planning with persistent match scoring.',
    activityIds: ['connect4'],
  },
  {
    id: 'casual',
    title: 'Casual Games',
    categoryId: 'casual',
    accent: 'var(--sys-casual)',
    subtitle: 'Easy-to-pick-up cards and classic tabletop racing.',
    activityIds: ['color-clash', 'ludo'],
  },
  {
    id: 'watch',
    title: 'Watch Together',
    categoryId: 'watch',
    accent: 'var(--sys-watch)',
    subtitle: 'On-demand virtual browser created only when you launch it.',
    activityIds: ['browser'],
  },
]

export function getActivityStatus(activity, participantCount, joined) {
  if (!joined) {
    return { ready: true, label: activity.kind === 'browser' ? 'On-Demand' : 'Join to Play', tone: 'neutral' }
  }
  if (activity.kind === 'browser') {
    return { ready: true, label: 'On-Demand', tone: 'ready' }
  }
  if (participantCount < activity.minPlayers) {
    return { ready: false, label: `Needs ${activity.minPlayers}+`, tone: 'waiting' }
  }
  if (activity.id === 'ludo' && participantCount > 4) {
    return { ready: false, label: 'Max 4', tone: 'blocked' }
  }
  if (activity.id === 'connect4' && participantCount > 2) {
    return { ready: true, label: 'Ready · +Watch', tone: 'ready' }
  }
  return { ready: true, label: 'Ready', tone: 'ready' }
}

export function filterActivities({ category = 'all', query = '' }) {
  const q = String(query || '').trim().toLowerCase()
  return ACTIVITIES.filter((activity) => {
    if (!activity.categories.includes(category)) return false
    if (!q) return true
    const haystack = [
      activity.title,
      activity.typeLabel,
      activity.platformTag,
      activity.description,
      activity.playersLabel,
      ...activity.keywords,
    ]
      .join(' ')
      .toLowerCase()
    return haystack.includes(q)
  })
}
