import { useMemo } from 'react';
import {
  Music2,
  Sparkles,
  ExternalLink,
  Check,
  Headphones,
  Compass,
  Play,
} from 'lucide-react';
import { useAppData } from '../../hooks/useAppContexts';
import {
  MUSIC_CATEGORIES,
  CATEGORY_DETAILS,
  getPlaylistsByCategory,
} from '../../data/playlists';
import {
  RECOMMENDATION_MOODS,
  RECOMMENDATION_ACTIVITIES,
  RECOMMENDATION_INTENTIONS,
  recommendPlaylists,
} from '../../utils/musicRecommendations';
import Card from '../common/Card';

export function MusicLibrarySection({
  showActivePlayer = true,
  showSectionHeading = true,
  onAfterSelectPlaylist,
}) {
  const {
    musicPrefs,
    selectedPlaylist,
    isMusicPlayerOpen,
    selectPlaylist,
    openMusicPlayer,
    selectMusicCategory,
    updateMusicRecommendationInputs,
  } = useAppData();

  const recommendation = useMemo(
    () =>
      recommendPlaylists({
        mood: musicPrefs.mood,
        activity: musicPrefs.activity,
        intention: musicPrefs.intention,
        limit: 3,
      }),
    [musicPrefs.mood, musicPrefs.activity, musicPrefs.intention]
  );

  const visiblePlaylists = useMemo(
    () => getPlaylistsByCategory(musicPrefs.selectedCategory),
    [musicPrefs.selectedCategory]
  );

  const handleChoosePlaylist = (playlistId) => {
    selectPlaylist(playlistId);
    if (onAfterSelectPlaylist) {
      onAfterSelectPlaylist(playlistId);
    }
  };

  return (
    <div className="space-y-5">
      {showSectionHeading && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold flex items-center gap-2 m-0 text-[#483957] dark:text-[#F4E7F8]">
              <Headphones size={20} className="text-[#76569A] dark:text-[#E3AADD]" />
              Curated Music &amp; Soundscapes
            </h2>
            <p className="text-xs text-[#6E5C7E] dark:text-[#C3B3CD] m-0 mt-0.5">
              Calm recommendations matched to how you feel — powered by official YouTube and Spotify embeds.
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-[#F4E7F8] dark:bg-[#3A2F4B] text-[11px] font-bold text-[#5E4B70] dark:text-[#E3AADD]">
            Active: {selectedPlaylist.title}
          </span>
        </div>
      )}

      {/* Synchronized Global Player Bar Status Card (avoids duplicate iframes across pages) */}
      {showActivePlayer && (
        <Card className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 text-[#483957] shadow-xs"
              style={{ background: selectedPlaylist.gradient }}
              aria-hidden="true"
            >
              <Music2 size={20} />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#F4E7F8] dark:bg-[#3A2F4B] text-[#5E4B70] dark:text-[#E3AADD]">
                  {selectedPlaylist.category}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#C3C7F4]/45 dark:bg-[#201B2B] text-[#3B4275] dark:text-[#D9DCFF]">
                  {selectedPlaylist.provider}
                </span>
                <span className="text-[10px] font-semibold text-[#8E7E98] dark:text-[#C3B3CD]">
                  {!selectedPlaylist.embedUrl
                    ? 'External link only (no in-app embed)'
                    : isMusicPlayerOpen
                    ? 'Active in Global Persistent Player'
                    : 'Ready for in-app embedded playback'}
                </span>
              </div>
              <h3 className="text-sm sm:text-base font-extrabold text-[#483957] dark:text-[#F4E7F8] m-0 truncate">
                {selectedPlaylist.title}
              </h3>
              <p className="text-xs text-[#6E5C7E] dark:text-[#C3B3CD] m-0 mt-0.5 line-clamp-1">
                {selectedPlaylist.description}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                openMusicPlayer(selectedPlaylist.id, { expand: true, tab: 'player' })
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#C8A8E9] to-[#E3AADD] text-[#3A274B] text-xs font-extrabold border-0 hover:brightness-95 transition shadow-xs"
            >
              <Play size={13} />
              {isMusicPlayerOpen ? 'Expand Player' : 'Open Global Player'}
            </button>
            <a
              href={selectedPlaylist.externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#F4E7F8] dark:bg-[#3A2F4B] text-xs font-bold text-[#5E4B70] dark:text-[#E3AADD] no-underline hover:brightness-95 transition"
            >
              Open in {selectedPlaylist.provider}
              <ExternalLink size={12} />
            </a>
          </div>
        </Card>
      )}

      {/* Smart Deterministic Recommendation Panel */}
      <Card gradient className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm sm:text-base font-extrabold flex items-center gap-2 m-0">
              <Sparkles size={16} className="text-[#76569A] dark:text-[#E3AADD]" />
              Smart Soundscape Finder
            </h3>
            <p className="text-xs text-[#6E5C7E] dark:text-[#C3B3CD] m-0 mt-0.5">
              Pick how you feel and what you are doing — suggestions update instantly on-device.
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-white/80 dark:bg-[#201B2B]/80 text-[11px] font-bold text-[#5E4B70] dark:text-[#E3AADD]">
            Suggested: {recommendation.primaryCategory}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label
              htmlFor="music-rec-mood"
              className="block text-xs font-extrabold mb-1"
            >
              How am I feeling?
            </label>
            <select
              id="music-rec-mood"
              value={musicPrefs.mood}
              onChange={(e) =>
                updateMusicRecommendationInputs({ mood: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-white/80 dark:border-[#C8A8E9]/25 bg-white/85 dark:bg-[#201B2B]/90 text-xs font-semibold outline-none focus:border-[#C8A8E9]"
            >
              {RECOMMENDATION_MOODS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="music-rec-activity"
              className="block text-xs font-extrabold mb-1"
            >
              What am I doing right now?
            </label>
            <select
              id="music-rec-activity"
              value={musicPrefs.activity}
              onChange={(e) =>
                updateMusicRecommendationInputs({ activity: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-white/80 dark:border-[#C8A8E9]/25 bg-white/85 dark:bg-[#201B2B]/90 text-xs font-semibold outline-none focus:border-[#C8A8E9]"
            >
              {RECOMMENDATION_ACTIVITIES.map((act) => (
                <option key={act.id} value={act.id}>
                  {act.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="music-rec-intention"
              className="block text-xs font-extrabold mb-1"
            >
              Intention (optional)
            </label>
            <select
              id="music-rec-intention"
              value={musicPrefs.intention}
              onChange={(e) =>
                updateMusicRecommendationInputs({ intention: e.target.value })
              }
              className="w-full px-3 py-2 rounded-xl border border-white/80 dark:border-[#C8A8E9]/25 bg-white/85 dark:bg-[#201B2B]/90 text-xs font-semibold outline-none focus:border-[#C8A8E9]"
            >
              {RECOMMENDATION_INTENTIONS.map((intent) => (
                <option key={intent.id || 'auto'} value={intent.id}>
                  {intent.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white/70 dark:bg-[#201B2B]/70 text-xs text-[#5E4B70] dark:text-[#D9CBE6]">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <Compass size={14} className="text-[#76569A] dark:text-[#E3AADD] shrink-0" />
            {recommendation.reason}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {recommendation.playlists.map((item) => {
            const isSelected = selectedPlaylist.id === item.id;
            return (
              <div
                key={`rec-${item.id}`}
                className={`rounded-xl p-3 border transition flex flex-col justify-between gap-2.5 ${
                  isSelected
                    ? 'bg-white dark:bg-[#2B2338] border-[#C8A8E9] ring-2 ring-[#C8A8E9]/50 shadow-xs'
                    : 'bg-white/75 dark:bg-[#201B2B]/80 border-white/80 dark:border-[#C8A8E9]/20'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1.5 mb-1">
                    <span className="text-[10px] font-extrabold text-[#76569A] dark:text-[#E3AADD]">
                      {item.category}
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#F4E7F8] dark:bg-[#3A2F4B]">
                      {item.provider}
                    </span>
                  </div>
                  <div className="text-xs font-extrabold text-[#483957] dark:text-[#F4E7F8] line-clamp-1">
                    {item.title}
                  </div>
                  <p className="text-[11px] text-[#6E5C7E] dark:text-[#C3B3CD] m-0 mt-1 line-clamp-2">
                    {item.description}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => handleChoosePlaylist(item.id)}
                    className={`flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold border-0 transition ${
                      isSelected
                        ? 'bg-[#C8A8E9] text-[#3A274B]'
                        : 'bg-[#F4E7F8] dark:bg-[#3A2F4B] text-[#483957] dark:text-[#F4E7F8] hover:brightness-95'
                    }`}
                  >
                    {isSelected ? (
                      <>
                        <Check size={12} /> Selected
                      </>
                    ) : (
                      'Load Playlist'
                    )}
                  </button>
                  <a
                    href={item.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Open ${item.title} in ${item.provider}`}
                    className="p-1.5 rounded-lg bg-[#F4E7F8]/80 dark:bg-[#3A2F4B] text-[#5E4B70] dark:text-[#E3AADD] hover:brightness-95 transition"
                  >
                    <ExternalLink size={13} />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Manual Category Browser */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm sm:text-base font-extrabold m-0">
              Browse Curated Categories
            </h3>
            <p className="text-xs text-[#8E7E98] dark:text-[#C3B3CD] m-0 mt-0.5">
              {CATEGORY_DETAILS[musicPrefs.selectedCategory]?.subtitle ||
                'Explore all curated YouTube and Spotify soundscapes across PGA.'}
            </p>
          </div>
          <span className="text-[11px] font-bold text-[#8E7E98] dark:text-[#C3B3CD]">
            {visiblePlaylists.length} playlist(s)
          </span>
        </div>

        <div
          role="tablist"
          aria-label="Curated music categories"
          className="flex flex-wrap gap-1.5"
        >
          {['All', ...MUSIC_CATEGORIES].map((cat) => {
            const active = musicPrefs.selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => selectMusicCategory(cat)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold border transition ${
                  active
                    ? 'bg-gradient-to-r from-[#C8A8E9] to-[#E3AADD] text-[#3A274B] border-transparent shadow-xs'
                    : 'bg-[#F4E7F8]/70 dark:bg-[#201B2B] border-[#C8A8E9]/25 text-[#5E4B70] dark:text-[#C3B3CD] hover:bg-[#F4E7F8]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {visiblePlaylists.length === 0 ? (
          <div className="py-8 text-center text-xs text-[#8E7E98] dark:text-[#C3B3CD]">
            No curated playlists found in this category.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {visiblePlaylists.map((playlist) => {
              const isSelected = selectedPlaylist.id === playlist.id;
              const categoryStyle = CATEGORY_DETAILS[playlist.category];

              return (
                <article
                  key={playlist.id}
                  className={`rounded-2xl p-4 border transition flex flex-col justify-between gap-3 ${
                    isSelected
                      ? 'bg-[#F4E7F8]/60 dark:bg-[#3A2F4B]/90 border-[#C8A8E9] ring-2 ring-[#C8A8E9]/45'
                      : 'bg-white/75 dark:bg-[#201B2B]/75 border-[#C8A8E9]/25 hover:border-[#C8A8E9]/60'
                  }`}
                >
                  <div className="space-y-2.5">
                    <div
                      className="h-20 rounded-xl p-3 flex items-end justify-between text-[#3A274B] shadow-inner"
                      style={{ background: playlist.gradient }}
                    >
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                          categoryStyle?.badgeClass || 'bg-white/80 text-[#3A274B]'
                        }`}
                      >
                        {playlist.category}
                      </span>
                      <div className="w-8 h-8 rounded-lg bg-white/70 flex items-center justify-center text-[#5E4B70]">
                        <Music2 size={16} />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#76569A] dark:text-[#E3AADD]">
                          {playlist.provider}
                        </span>
                        <span className="text-[10px] text-[#8E7E98] dark:text-[#C3B3CD]">
                          {playlist.embedUrl ? 'Embedded Player' : 'External Search'}
                        </span>
                      </div>
                      <h4 className="text-sm font-extrabold text-[#483957] dark:text-[#F4E7F8] m-0">
                        {playlist.title}
                      </h4>
                      <p className="text-xs text-[#6E5C7E] dark:text-[#C3B3CD] m-0 mt-1 leading-relaxed">
                        {playlist.description}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-1">
                      {playlist.tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-0.5 rounded-md bg-[#F2DDDC]/65 dark:bg-[#30273D] text-[10px] font-semibold"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-[#C8A8E9]/20">
                    <button
                      type="button"
                      onClick={() => handleChoosePlaylist(playlist.id)}
                      className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold border-0 transition ${
                        isSelected
                          ? 'bg-gradient-to-r from-[#C8A8E9] to-[#E3AADD] text-[#3A274B]'
                          : 'bg-[#F4E7F8] dark:bg-[#3A2F4B] text-[#483957] dark:text-[#F4E7F8] hover:brightness-95'
                      }`}
                    >
                      {isSelected ? (
                        <>
                          <Check size={14} /> Active Playlist
                        </>
                      ) : (
                        'Select Playlist'
                      )}
                    </button>

                    <a
                      href={playlist.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Open ${playlist.title} in ${playlist.provider}`}
                      className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-white/85 dark:bg-[#30273D] border border-[#C8A8E9]/30 text-xs font-bold text-[#6B4894] dark:text-[#E3AADD] no-underline hover:brightness-95 transition"
                    >
                      <ExternalLink size={13} />
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}

export default MusicLibrarySection;
