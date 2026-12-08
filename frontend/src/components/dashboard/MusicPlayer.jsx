import { useState, useEffect } from 'react';
import {
  Music2,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
} from 'lucide-react';

const TRACKS = [
  { title: 'Peaceful Moments', subtitle: 'Relaxing Instrumental', duration: 180 },
  { title: 'Monsoon Lo-Fi', subtitle: 'Soft Rain & Keys', duration: 210 },
  { title: 'Morning Flute Calm', subtitle: 'Gentle Bansuri Ambient', duration: 195 },
  { title: 'Evening Deep Focus', subtitle: 'Warm Pastel Synth', duration: 240 },
];

export function MusicPlayer() {
  const [trackIndex, setTrackIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(35);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState(false);

  const track = TRACKS[trackIndex];

  useEffect(() => {
    if (!playing) return undefined;
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          if (repeat) return 0;
          setTrackIndex((idx) =>
            shuffle
              ? Math.floor(Math.random() * TRACKS.length)
              : (idx + 1) % TRACKS.length
          );
          return 0;
        }
        return prev + 1;
      });
    }, 600);
    return () => clearInterval(interval);
  }, [playing, repeat, shuffle]);

  const handleNext = () => {
    setProgress(0);
    setTrackIndex((idx) =>
      shuffle ? Math.floor(Math.random() * TRACKS.length) : (idx + 1) % TRACKS.length
    );
  };

  const handlePrev = () => {
    setProgress(0);
    setTrackIndex((idx) => (idx - 1 + TRACKS.length) % TRACKS.length);
  };

  return (
    <section className="panel music-panel justify-between">
      <h3 className="w-full">
        <Music2 size={18} /> Now Playing
      </h3>

      <div className={`album-art transition-transform duration-300 ${playing ? 'scale-105' : ''}`}>
        <Music2 size={40} />
      </div>

      <div className="music-info">
        <strong>{track.title}</strong>
        <span>{track.subtitle}</span>
      </div>

      <div className="music-progress" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
        <span style={{ width: `${progress}%`, transition: 'width 0.3s linear' }} />
      </div>

      <div className="music-controls">
        <button
          type="button"
          onClick={() => setShuffle((s) => !s)}
          aria-label="Toggle shuffle"
          className={`!bg-transparent !text-[#765B8A] ${shuffle ? '!bg-white/60' : ''}`}
          title="Shuffle"
        >
          <Shuffle size={16} />
        </button>
        <button
          type="button"
          onClick={handlePrev}
          aria-label="Previous track"
          className="!bg-transparent !text-[#765B8A]"
        >
          <SkipBack size={19} />
        </button>
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          aria-label={playing ? 'Pause music' : 'Play music'}
        >
          {playing ? <Pause size={17} /> : <Play size={17} />}
        </button>
        <button
          type="button"
          onClick={handleNext}
          aria-label="Next track"
          className="!bg-transparent !text-[#765B8A]"
        >
          <SkipForward size={19} />
        </button>
        <button
          type="button"
          onClick={() => setRepeat((r) => !r)}
          aria-label="Toggle repeat"
          className={`!bg-transparent !text-[#765B8A] ${repeat ? '!bg-white/60' : ''}`}
          title="Repeat"
        >
          <Repeat size={16} />
        </button>
      </div>
    </section>
  );
}

export default MusicPlayer;
