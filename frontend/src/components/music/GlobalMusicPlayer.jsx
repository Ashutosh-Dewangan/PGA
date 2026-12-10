import { useState, useEffect } from 'react';
import {
  Music2,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  ChevronUp,
  ChevronDown,
  X,
  Library,
  Headphones,
} from 'lucide-react';
import { useAppData } from '../../hooks/useAppContexts';
import EmbeddedMusicPlayer from './EmbeddedMusicPlayer';
import MusicLibrarySection from './MusicLibrarySection';

export function GlobalMusicPlayer() {
  const {
    selectedPlaylist,
    isMusicPlayerOpen,
    isMusicPlayerExpanded,
    musicExpandedTab,
    setMusicPlayerExpanded,
    closeMusicPlayer,
    playNextPlaylist,
    playPreviousPlaylist,
  } = useAppData();

  const [controller, setController] = useState({
    playlistId: null,
    provider: '',
    supportsRemotePlayPause: false,
    confirmedState: 'unconfirmed',
    play: null,
    pause: null,
  });

  // Escape minimizes expanded sheet to compact mini-player without interrupting playback
  useEffect(() => {
    if (!isMusicPlayerOpen || !isMusicPlayerExpanded) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setMusicPlayerExpanded(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isMusicPlayerOpen, isMusicPlayerExpanded, setMusicPlayerExpanded]);

  if (!isMusicPlayerOpen || !selectedPlaylist) {
    return null;
  }

  const isSamePlaylistCtrl = controller.playlistId === selectedPlaylist.id;
  const canPlayPause = isSamePlaylistCtrl && controller.supportsRemotePlayPause;
  const confirmedState = isSamePlaylistCtrl
    ? controller.confirmedState
    : 'unconfirmed';
  const isConfirmedPlaying = confirmedState === 'playing';

  const statusLabel = !selectedPlaylist.embedUrl
    ? 'External link only'
    : confirmedState === 'playing'
    ? 'Playing'
    : confirmedState === 'paused'
    ? 'Paused'
    : confirmedState === 'buffering'
    ? 'Buffering...'
    : 'Embed ready';

  const handleTogglePlayPause = () => {
    if (!canPlayPause) return;
    if (isConfirmedPlaying) {
      controller.pause?.();
    } else {
      controller.play?.();
    }
  };

  return (
    <>
      {/* Backdrop shown only when expanded */}
      {isMusicPlayerExpanded && (
        <div
          aria-hidden="true"
          onClick={() => setMusicPlayerExpanded(false)}
          className="fixed inset-0 z-30 bg-[#201B2B]/40 backdrop-blur-xs transition-opacity"
        />
      )}

      {/* Persistent Global Player Container (single iframe stays mounted across route changes) */}
      <aside
        aria-label="Global Music Player"
        className="fixed bottom-3 left-3 right-3 md:left-[92px] md:right-6 z-40 pointer-events-none flex flex-col items-center"
      >
        <div className="w-full max-w-5xl pointer-events-auto flex flex-col gap-2">
          {/* Expanded Panel Wrapper: hidden via height/opacity when collapsed so iframe never unmounts */}
          <section
            role={isMusicPlayerExpanded ? 'dialog' : undefined}
            aria-modal={isMusicPlayerExpanded ? 'true' : undefined}
            aria-label="Expanded Music Player"
            aria-hidden={!isMusicPlayerExpanded}
            className={
              isMusicPlayerExpanded
                ? 'rounded-2xl bg-white/95 dark:bg-[#2B2338]/98 border border-[#C8A8E9]/40 shadow-2xl p-4 sm:p-5 max-h-[76vh] overflow-y-auto backdrop-blur-md space-y-4'
                : 'h-0 overflow-hidden opacity-0 pointer-events-none'
            }
          >
            {isMusicPlayerExpanded && (
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#C8A8E9]/20">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setMusicPlayerExpanded(true, 'player')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold border-0 transition ${
                      musicExpandedTab === 'player'
                        ? 'bg-gradient-to-r from-[#C8A8E9] to-[#E3AADD] text-[#3A274B]'
                        : 'bg-[#F4E7F8] dark:bg-[#3A2F4B] text-[#5E4B70] dark:text-[#C3B3CD]'
                    }`}
                  >
                    <Headphones size={14} />{' '}
                    {selectedPlaylist.embedUrl ? 'Embedded Player' : 'Playlist Details'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMusicPlayerExpanded(true, 'browse')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold border-0 transition ${
                      musicExpandedTab === 'browse'
                        ? 'bg-gradient-to-r from-[#C8A8E9] to-[#E3AADD] text-[#3A274B]'
                        : 'bg-[#F4E7F8] dark:bg-[#3A2F4B] text-[#5E4B70] dark:text-[#C3B3CD]'
                    }`}
                  >
                    <Library size={14} /> Browse Playlists &amp; Finder
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setMusicPlayerExpanded(false)}
                    aria-label="Minimize expanded player"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#F4E7F8] dark:bg-[#3A2F4B] text-xs font-bold text-[#483957] dark:text-[#F4E7F8] border-0"
                  >
                    <ChevronDown size={14} /> Minimize
                  </button>
                  <button
                    type="button"
                    onClick={closeMusicPlayer}
                    aria-label="Close expanded player"
                    className="p-1.5 rounded-xl text-[#8E7E98] hover:text-[#483957] dark:hover:text-white hover:bg-[#F2DDDC]/60 bg-transparent border-0"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>
            )}

            {/* Single persistent EmbeddedMusicPlayer (stays mounted even when viewing Browse tab or minimized) */}
            <div
              className={
                isMusicPlayerExpanded && musicExpandedTab === 'player'
                  ? 'block'
                  : 'h-0 overflow-hidden opacity-0 pointer-events-none'
              }
            >
              <EmbeddedMusicPlayer
                playlist={selectedPlaylist}
                onControllerChange={setController}
              />
            </div>

            {isMusicPlayerExpanded && musicExpandedTab === 'browse' && (
              <MusicLibrarySection
                showActivePlayer={false}
                showSectionHeading={false}
                onAfterSelectPlaylist={() =>
                  setMusicPlayerExpanded(true, 'player')
                }
              />
            )}
          </section>

          {/* Compact Persistent Mini-Player Bar */}
          <div
            role="region"
            aria-label="Persistent Music Mini-Player"
            className="rounded-2xl bg-white/95 dark:bg-[#2B2338]/95 border border-[#C8A8E9]/40 shadow-[0_10px_28px_rgba(91,65,112,0.16)] px-3 py-2.5 sm:px-4 flex items-center justify-between gap-2 sm:gap-3 backdrop-blur-md"
          >
            {/* Left Info Area (opens Expanded Player on click) */}
            <button
              type="button"
              onClick={() =>
                setMusicPlayerExpanded(!isMusicPlayerExpanded, 'player')
              }
              aria-label={
                isMusicPlayerExpanded
                  ? `Minimize ${selectedPlaylist.title}`
                  : `Expand ${selectedPlaylist.title}`
              }
              className="flex items-center gap-2.5 min-w-0 flex-1 text-left bg-transparent border-0 p-0 group"
            >
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-[#483957] shadow-xs group-hover:scale-[1.03] transition"
                style={{ background: selectedPlaylist.gradient }}
                aria-hidden="true"
              >
                <Music2 size={18} />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs sm:text-sm font-extrabold text-[#483957] dark:text-[#F4E7F8] truncate">
                    {selectedPlaylist.title}
                  </span>
                  <span className="hidden sm:inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#C3C7F4]/45 dark:bg-[#3A2F4B] text-[#3B4275] dark:text-[#D9DCFF] shrink-0">
                    {selectedPlaylist.provider}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] text-[#6E5C7E] dark:text-[#C3B3CD] truncate">
                  <span className="truncate font-semibold">
                    {selectedPlaylist.category}
                  </span>
                  <span>·</span>
                  <span className="font-bold text-[#76569A] dark:text-[#E3AADD] shrink-0">
                    {statusLabel}
                  </span>
                </div>
              </div>
            </button>

            {/* Mini-Player Controls */}
            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
              <button
                type="button"
                onClick={playPreviousPlaylist}
                aria-label="Previous playlist"
                title="Previous playlist"
                className="w-8 h-8 rounded-xl bg-[#F4E7F8]/80 dark:bg-[#3A2F4B] text-[#483957] dark:text-[#F4E7F8] flex items-center justify-center border-0 hover:brightness-95 transition"
              >
                <SkipBack size={15} />
              </button>

              {canPlayPause ? (
                <button
                  type="button"
                  onClick={handleTogglePlayPause}
                  aria-label={
                    isConfirmedPlaying ? 'Pause playback' : 'Play YouTube track'
                  }
                  title={
                    isConfirmedPlaying ? 'Pause YouTube' : 'Play YouTube'
                  }
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-r from-[#C8A8E9] to-[#E3AADD] text-[#3A274B] flex items-center justify-center border-0 hover:brightness-95 transition shadow-xs"
                >
                  {isConfirmedPlaying ? <Pause size={15} /> : <Play size={15} />}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setMusicPlayerExpanded(true, 'player')}
                  aria-label="Open player controls"
                  title={
                    selectedPlaylist.embedUrl
                      ? 'Playback controlled inside Spotify embed'
                      : 'Open external link panel'
                  }
                  className="hidden sm:inline-flex items-center gap-1 px-2.5 h-8 rounded-xl bg-[#F4E7F8] dark:bg-[#3A2F4B] text-[10px] font-extrabold text-[#5E4B70] dark:text-[#E3AADD] border-0 hover:brightness-95 transition"
                >
                  {selectedPlaylist.embedUrl ? 'Embed Controls' : 'Open Link'}
                </button>
              )}

              <button
                type="button"
                onClick={playNextPlaylist}
                aria-label="Next playlist"
                title="Next playlist"
                className="w-8 h-8 rounded-xl bg-[#F4E7F8]/80 dark:bg-[#3A2F4B] text-[#483957] dark:text-[#F4E7F8] flex items-center justify-center border-0 hover:brightness-95 transition"
              >
                <SkipForward size={15} />
              </button>

              <button
                type="button"
                onClick={() =>
                  setMusicPlayerExpanded(!isMusicPlayerExpanded, 'player')
                }
                aria-label={
                  isMusicPlayerExpanded
                    ? 'Minimize music player'
                    : 'Expand music player'
                }
                title={isMusicPlayerExpanded ? 'Minimize' : 'Expand player'}
                className="w-8 h-8 rounded-xl bg-[#C3C7F4]/50 dark:bg-[#3D3559] text-[#3B4275] dark:text-[#F4E7F8] flex items-center justify-center border-0 hover:brightness-95 transition"
              >
                {isMusicPlayerExpanded ? (
                  <ChevronDown size={16} />
                ) : (
                  <ChevronUp size={16} />
                )}
              </button>

              <button
                type="button"
                onClick={closeMusicPlayer}
                aria-label="Close music player"
                title="Close player"
                className="w-8 h-8 rounded-xl bg-[#F2DDDC]/70 dark:bg-[#493241] text-[#7A2828] dark:text-[#F6BCBA] flex items-center justify-center border-0 hover:brightness-95 transition"
              >
                <X size={15} />
              </button>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}

export default GlobalMusicPlayer;
