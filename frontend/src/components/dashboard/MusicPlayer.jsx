import { Music2, Play, ExternalLink, Library, Headphones } from 'lucide-react';
import { useAppData } from '../../hooks/useAppContexts';

export function MusicPlayer() {
  const { selectedPlaylist, isMusicPlayerOpen, openMusicPlayer } = useAppData();

  const hasEmbed = Boolean(selectedPlaylist.embedUrl);

  return (
    <section
      aria-label="Dashboard Music Widget"
      className="panel music-panel justify-between text-[#3A274B]"
    >
      <div className="w-full flex items-center justify-between gap-2">
        <h3 className="!mb-0 text-[#3A274B]">
          <Music2 size={18} /> Curated Music
        </h3>
        <span className="px-2 py-0.5 rounded-full bg-white/75 text-[10px] font-extrabold text-[#5E4B70] shrink-0">
          {selectedPlaylist.provider}
        </span>
      </div>

      <div
        className="album-art shadow-xs border border-white/70 transition-transform duration-300 hover:scale-[1.03]"
        style={{ background: selectedPlaylist.gradient }}
      >
        <Headphones size={38} className="text-[#483957]" />
      </div>

      <div className="music-info w-full px-1">
        <strong className="truncate text-[#3A274B] text-[13px]">
          {selectedPlaylist.title}
        </strong>
        <span className="!text-[#5E4B70] font-semibold truncate">
          {selectedPlaylist.category}
        </span>
      </div>

      <div className="w-full flex items-center gap-2 pt-2">
        {hasEmbed ? (
          <button
            type="button"
            onClick={() =>
              openMusicPlayer(selectedPlaylist.id, { expand: true, tab: 'player' })
            }
            aria-label={`Play ${selectedPlaylist.title} in PGA`}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#483957] text-white text-[11px] font-extrabold border-0 hover:brightness-110 transition shadow-xs"
          >
            <Play size={13} />
            {isMusicPlayerOpen ? 'Player' : 'Play'}
          </button>
        ) : (
          <button
            type="button"
            onClick={() =>
              openMusicPlayer(selectedPlaylist.id, { expand: true, tab: 'player' })
            }
            aria-label={`Open info for ${selectedPlaylist.title}`}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#483957] text-white text-[11px] font-extrabold border-0 hover:brightness-110 transition shadow-xs"
          >
            <ExternalLink size={13} />
            Details
          </button>
        )}

        <button
          type="button"
          onClick={() =>
            openMusicPlayer(selectedPlaylist.id, { expand: true, tab: 'browse' })
          }
          aria-label="Browse Music"
          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white/85 text-[#3A274B] text-[11px] font-extrabold border border-white/90 hover:bg-white transition shadow-xs"
        >
          <Library size={13} />
          Browse Music
        </button>
      </div>
    </section>
  );
}

export default MusicPlayer;
