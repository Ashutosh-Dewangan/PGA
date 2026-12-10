export const MUSIC_CATEGORIES = [
  'Calm Your Mind',
  'Deep Focus',
  'Boost Your Mood',
  'Sleep & Relax',
  'Get Energised',
];

export const CATEGORY_DETAILS = {
  'Calm Your Mind': {
    subtitle: 'Gentle piano, breath-paced ambience, and soothing instrumentals',
    gradient: 'linear-gradient(135deg, #F4E7F8 0%, #C3C7F4 100%)',
    badgeClass: 'bg-[#F4E7F8] dark:bg-[#3A2F4B] text-[#5E4B70] dark:text-[#E3AADD]',
  },
  'Deep Focus': {
    subtitle: 'Steady, distraction-free soundscapes for study and deep work',
    gradient: 'linear-gradient(135deg, #C3C7F4 0%, #C8A8E9 100%)',
    badgeClass: 'bg-[#C3C7F4]/55 dark:bg-[#2F3354] text-[#3B4275] dark:text-[#D9DCFF]',
  },
  'Boost Your Mood': {
    subtitle: 'Warm, uplifting mixes to lighten heavy afternoons',
    gradient: 'linear-gradient(135deg, #F2DDDC 0%, #F6BCBA 100%)',
    badgeClass: 'bg-[#F6BCBA]/45 dark:bg-[#4F3239] text-[#7A2828] dark:text-[#FFD6D5]',
  },
  'Sleep & Relax': {
    subtitle: 'Slow evening melodies and quiet atmospheric soundscapes',
    gradient: 'linear-gradient(135deg, #E3AADD 0%, #C8A8E9 100%)',
    badgeClass: 'bg-[#E3AADD]/35 dark:bg-[#45304F] text-[#5C366B] dark:text-[#F4E7F8]',
  },
  'Get Energised': {
    subtitle: 'Momentum-building beats for workouts, chores, and fresh starts',
    gradient: 'linear-gradient(135deg, #F6BCBA 0%, #E3AADD 100%)',
    badgeClass: 'bg-[#F2DDDC] dark:bg-[#493241] text-[#6E3B4B] dark:text-[#F6BCBA]',
  },
};

export const CURATED_PLAYLISTS = [
  // 1. Calm Your Mind
  {
    id: 'calm-peaceful-piano',
    title: 'Peaceful Piano',
    description: 'Soft solo piano pieces to slow racing thoughts and ease daily tension.',
    category: 'Calm Your Mind',
    tags: ['Calm', 'Piano', 'Mindfulness', 'Unwind'],
    provider: 'Spotify',
    externalUrl: 'https://open.spotify.com/playlist/37i9dQZF1DX4sWSpwq3LiO',
    embedUrl:
      'https://open.spotify.com/embed/playlist/37i9dQZF1DX4sWSpwq3LiO?utm_source=generator',
    gradient: 'linear-gradient(135deg, #F4E7F8 0%, #C3C7F4 100%)',
    durationNote: 'Spotify Editorial Playlist',
  },
  {
    id: 'calm-bansuri-ambient',
    title: 'Bansuri & Gentle Indian Classical Calm',
    description:
      'Search curated YouTube Music acoustic flute & meditative ragas for grounding breaks.',
    category: 'Calm Your Mind',
    tags: ['Bansuri', 'Breathing', 'Grounding', 'Calm'],
    provider: 'YouTube',
    externalUrl:
      'https://music.youtube.com/search?q=peaceful+bansuri+flute+meditation+instrumental',
    embedUrl: null,
    gradient: 'linear-gradient(135deg, #F2DDDC 0%, #C8A8E9 100%)',
    durationNote: 'YouTube Music Search',
  },
  {
    id: 'calm-acoustic-serenity',
    title: 'Ambient Relaxation',
    description:
      'Calming ambient textures and soft atmospheric pieces curated by Spotify.',
    category: 'Calm Your Mind',
    tags: ['Ambient', 'De-stress', 'Gentle', 'Reflection'],
    provider: 'Spotify',
    externalUrl: 'https://open.spotify.com/playlist/37i9dQZF1DX3Ogo9pFvBkY',
    embedUrl:
      'https://open.spotify.com/embed/playlist/37i9dQZF1DX3Ogo9pFvBkY?utm_source=generator',
    gradient: 'linear-gradient(135deg, #F4E7F8 0%, #E3AADD 100%)',
    durationNote: 'Spotify Editorial Playlist',
  },

  // 2. Deep Focus
  {
    id: 'focus-lofi-girl',
    title: 'Lofi Girl — Beats to Relax / Study To',
    description:
      'Continuous mellow lo-fi instrumental stream suited for Pomodoro study and coding blocks.',
    category: 'Deep Focus',
    tags: ['Study', 'Pomodoro', 'Lo-Fi', 'Work'],
    provider: 'YouTube',
    externalUrl: 'https://www.youtube.com/watch?v=jfKfPfyJRdk',
    embedUrl: 'https://www.youtube.com/embed/jfKfPfyJRdk?rel=0',
    gradient: 'linear-gradient(135deg, #C3C7F4 0%, #C8A8E9 100%)',
    durationNote: '24/7 YouTube Stream',
  },
  {
    id: 'focus-deep-focus-spotify',
    title: 'Deep Focus',
    description:
      'Ambient and post-classical textures curated to help keep your attention steady.',
    category: 'Deep Focus',
    tags: ['Deep Work', 'Ambient', 'Concentration'],
    provider: 'Spotify',
    externalUrl: 'https://open.spotify.com/playlist/37i9dQZF1DWZeKCadgRdKQ',
    embedUrl:
      'https://open.spotify.com/embed/playlist/37i9dQZF1DWZeKCadgRdKQ?utm_source=generator',
    gradient: 'linear-gradient(135deg, #C3C7F4 0%, #F4E7F8 100%)',
    durationNote: 'Spotify Editorial Playlist',
  },
  {
    id: 'focus-lofi-beats-spotify',
    title: 'Lofi Beats',
    description: 'Warm downtempo instrumentals for reading, planning, and structured sprints.',
    category: 'Deep Focus',
    tags: ['Lo-Fi', 'Planning', 'Study'],
    provider: 'Spotify',
    externalUrl: 'https://open.spotify.com/playlist/37i9dQZF1DWWQRwui0ExPn',
    embedUrl:
      'https://open.spotify.com/embed/playlist/37i9dQZF1DWWQRwui0ExPn?utm_source=generator',
    gradient: 'linear-gradient(135deg, #C8A8E9 0%, #F2DDDC 100%)',
    durationNote: 'Spotify Editorial Playlist',
  },

  // 3. Boost Your Mood
  {
    id: 'mood-booster-spotify',
    title: 'Mood Booster',
    description:
      'Upbeat, feel-good songs curated to brighten low-energy afternoons and lift your spirits.',
    category: 'Boost Your Mood',
    tags: ['Uplifting', 'Positive', 'Feel Good'],
    provider: 'Spotify',
    externalUrl: 'https://open.spotify.com/playlist/37i9dQZF1DX3rxVfibe1L0',
    embedUrl:
      'https://open.spotify.com/embed/playlist/37i9dQZF1DX3rxVfibe1L0?utm_source=generator',
    gradient: 'linear-gradient(135deg, #F2DDDC 0%, #F6BCBA 100%)',
    durationNote: 'Spotify Editorial Playlist',
  },
  {
    id: 'mood-feel-good-acoustic',
    title: 'Feel-Good Indie & Acoustic Mix',
    description:
      'Explore cheerful acoustic and indie playlists on YouTube Music for a warm reset.',
    category: 'Boost Your Mood',
    tags: ['Warm', 'Indie', 'Reset'],
    provider: 'YouTube',
    externalUrl:
      'https://music.youtube.com/search?q=feel+good+indie+acoustic+uplifting+playlist',
    embedUrl: null,
    gradient: 'linear-gradient(135deg, #F6BCBA 0%, #F4E7F8 100%)',
    durationNote: 'YouTube Music Search',
  },
  {
    id: 'mood-happy-classics',
    title: 'Happy Hits!',
    description:
      'Cheerful, high-spirit hits curated on Spotify to brighten your day.',
    category: 'Boost Your Mood',
    tags: ['Cheerful', 'Bright', 'Smile'],
    provider: 'Spotify',
    externalUrl: 'https://open.spotify.com/playlist/37i9dQZF1DXdPec7aLTmlC',
    embedUrl:
      'https://open.spotify.com/embed/playlist/37i9dQZF1DXdPec7aLTmlC?utm_source=generator',
    gradient: 'linear-gradient(135deg, #E3AADD 0%, #F6BCBA 100%)',
    durationNote: 'Spotify Editorial Playlist',
  },

  // 4. Sleep & Relax
  {
    id: 'sleep-spotify-editorial',
    title: 'Sleep',
    description:
      'Gentle, low-tempo ambient pieces crafted to help your mind unwind before rest.',
    category: 'Sleep & Relax',
    tags: ['Sleep', 'Night', 'Slow', 'Rest'],
    provider: 'Spotify',
    externalUrl: 'https://open.spotify.com/playlist/37i9dQZF1DWZd79rJ6a7lp',
    embedUrl:
      'https://open.spotify.com/embed/playlist/37i9dQZF1DWZd79rJ6a7lp?utm_source=generator',
    gradient: 'linear-gradient(135deg, #C8A8E9 0%, #C3C7F4 100%)',
    durationNote: 'Spotify Editorial Playlist',
  },
  {
    id: 'sleep-lofi-chill-yt',
    title: 'Lofi Girl — Beats to Sleep / Chill To',
    description:
      'Soft late-night chill instrumentals suited for journaling, screen wind-down, or rest.',
    category: 'Sleep & Relax',
    tags: ['Chill', 'Late Night', 'Journal'],
    provider: 'YouTube',
    externalUrl: 'https://www.youtube.com/watch?v=rUxyKA_-grg',
    embedUrl: 'https://www.youtube.com/embed/rUxyKA_-grg?rel=0',
    gradient: 'linear-gradient(135deg, #E3AADD 0%, #C3C7F4 100%)',
    durationNote: '24/7 YouTube Stream',
  },
  {
    id: 'sleep-monsoon-rain',
    title: 'Soft Monsoon Rain & Night Ambience',
    description:
      'Search gentle rain and quiet nature soundscapes on YouTube Music for bedtime.',
    category: 'Sleep & Relax',
    tags: ['Rain', 'Nature', 'Restful'],
    provider: 'YouTube',
    externalUrl:
      'https://music.youtube.com/search?q=gentle+monsoon+rain+sleep+ambient+sounds',
    embedUrl: null,
    gradient: 'linear-gradient(135deg, #F4E7F8 0%, #C8A8E9 100%)',
    durationNote: 'YouTube Music Search',
  },

  // 5. Get Energised
  {
    id: 'energy-beast-mode',
    title: 'Beast Mode',
    description:
      'High-tempo rhythmic tracks to power through movement, workouts, and active routines.',
    category: 'Get Energised',
    tags: ['Workout', 'Movement', 'High Energy'],
    provider: 'Spotify',
    externalUrl: 'https://open.spotify.com/playlist/37i9dQZF1DX76Wlfdnj7AP',
    embedUrl:
      'https://open.spotify.com/embed/playlist/37i9dQZF1DX76Wlfdnj7AP?utm_source=generator',
    gradient: 'linear-gradient(135deg, #F6BCBA 0%, #E3AADD 100%)',
    durationNote: 'Spotify Editorial Playlist',
  },
  {
    id: 'energy-gym-hits',
    title: 'Gym Hits',
    description:
      'Driving beats designed to keep pace during exercise, walks, or energetic sprints.',
    category: 'Get Energised',
    tags: ['Cardio', 'Active', 'Momentum'],
    provider: 'Spotify',
    externalUrl: 'https://open.spotify.com/playlist/37i9dQZF1DXdxcBWuJkbcy',
    embedUrl:
      'https://open.spotify.com/embed/playlist/37i9dQZF1DXdxcBWuJkbcy?utm_source=generator',
    gradient: 'linear-gradient(135deg, #E3AADD 0%, #F2DDDC 100%)',
    durationNote: 'Spotify Editorial Playlist',
  },
  {
    id: 'energy-morning-momentum',
    title: 'Lofi Girl Synthwave — Beats to Chill / Game To',
    description:
      'Steady retro-synth instrumental stream to build rhythm and upbeat momentum.',
    category: 'Get Energised',
    tags: ['Synthwave', 'Momentum', 'Upbeat'],
    provider: 'YouTube',
    externalUrl: 'https://www.youtube.com/watch?v=4xDzrJKXOOY',
    embedUrl: 'https://www.youtube.com/embed/4xDzrJKXOOY?rel=0',
    gradient: 'linear-gradient(135deg, #F6BCBA 0%, #C8A8E9 100%)',
    durationNote: '24/7 YouTube Stream',
  },
];

export const DEFAULT_PLAYLIST_ID = CURATED_PLAYLISTS[0].id;

export function getPlaylistById(playlistId) {
  return (
    CURATED_PLAYLISTS.find((item) => item.id === playlistId) || CURATED_PLAYLISTS[0]
  );
}

export function getPlaylistsByCategory(category) {
  if (!category || category === 'All') return CURATED_PLAYLISTS;
  return CURATED_PLAYLISTS.filter((item) => item.category === category);
}

export function getAdjacentPlaylist(currentId, step = 1) {
  if (CURATED_PLAYLISTS.length === 0) return null;
  const idx = CURATED_PLAYLISTS.findIndex((item) => item.id === currentId);
  const startIdx = idx === -1 ? 0 : idx;
  const nextIdx =
    (startIdx + step + CURATED_PLAYLISTS.length) % CURATED_PLAYLISTS.length;
  return CURATED_PLAYLISTS[nextIdx];
}
