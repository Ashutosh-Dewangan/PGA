import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  ExternalLink,
  Music2,
  Loader2,
  AlertCircle,
  RefreshCw,
  Headphones,
} from 'lucide-react';
import Button from '../common/Button';

function buildEmbedUrl(playlist) {
  if (!playlist?.embedUrl) return '';
  if (playlist.provider !== 'YouTube') return playlist.embedUrl;

  try {
    const parsed = new URL(playlist.embedUrl);
    if (!parsed.searchParams.has('enablejsapi')) {
      parsed.searchParams.set('enablejsapi', '1');
    }
    if (typeof window !== 'undefined' && window.location?.origin) {
      parsed.searchParams.set('origin', window.location.origin);
    }
    return parsed.toString();
  } catch {
    return playlist.embedUrl;
  }
}

export function EmbeddedMusicPlayer({
  playlist,
  compact = false,
  className = '',
  onControllerChange,
}) {
  const [reloadNonce, setReloadNonce] = useState(0);
  const iframeRef = useRef(null);
  const embedSrc = useMemo(() => buildEmbedUrl(playlist), [playlist]);
  const embedKey = embedSrc ? `${playlist.id}:${reloadNonce}` : '';

  const [embedState, setEmbedState] = useState({
    key: '',
    status: 'idle',
  });

  const [ytPlayback, setYtPlayback] = useState({
    key: '',
    state: 'unconfirmed',
  });

  // Fallback timer clears loading overlay asynchronously if third-party iframe never fires onLoad
  useEffect(() => {
    if (!embedKey) return undefined;
    const timeoutId = setTimeout(() => {
      setEmbedState((prev) =>
        prev.key === embedKey ? prev : { key: embedKey, status: 'loaded' }
      );
    }, 6500);

    return () => clearTimeout(timeoutId);
  }, [embedKey]);

  const sendYouTubeCommand = useCallback((func) => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return false;
    try {
      win.postMessage(
        JSON.stringify({ event: 'command', func, args: [] }),
        'https://www.youtube.com'
      );
      return true;
    } catch {
      return false;
    }
  }, []);

  // Listen strictly to official YouTube iframe messages for confirmed playback status
  useEffect(() => {
    if (!embedKey || playlist?.provider !== 'YouTube') return undefined;

    const handleMessage = (event) => {
      if (
        event.origin !== 'https://www.youtube.com' &&
        event.origin !== 'https://www.youtube-nocookie.com'
      ) {
        return;
      }

      let payload;
      try {
        payload =
          typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
      } catch {
        return;
      }

      if (!payload || typeof payload !== 'object') return;
      if (payload.id && payload.id !== embedKey) return;

      const rawState =
        payload.event === 'onStateChange'
          ? payload.info
          : payload.event === 'infoDelivery'
          ? payload.info?.playerState
          : undefined;

      if (typeof rawState !== 'number') return;

      const mapped =
        rawState === 1
          ? 'playing'
          : rawState === 2
          ? 'paused'
          : rawState === 3
          ? 'buffering'
          : rawState === 0
          ? 'ended'
          : 'unconfirmed';

      setYtPlayback({ key: embedKey, state: mapped });
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [embedKey, playlist?.provider]);

  const isYouTube = playlist?.provider === 'YouTube';
  const hasEmbed = Boolean(embedSrc);
  const effectiveStatus = !hasEmbed
    ? 'no-embed'
    : embedState.key === embedKey
    ? embedState.status
    : 'loading';
  const showEmbedError = effectiveStatus === 'error';

  const confirmedYtState =
    isYouTube && hasEmbed && !showEmbedError && ytPlayback.key === embedKey
      ? ytPlayback.state
      : 'unconfirmed';

  // Report genuinely supported controls & confirmed playback state to GlobalMusicPlayer
  useEffect(() => {
    if (!onControllerChange) return;

    if (isYouTube && hasEmbed && !showEmbedError) {
      onControllerChange({
        playlistId: playlist.id,
        provider: playlist.provider,
        supportsRemotePlayPause: true,
        confirmedState: confirmedYtState,
        play: () => sendYouTubeCommand('playVideo'),
        pause: () => sendYouTubeCommand('pauseVideo'),
      });
    } else {
      onControllerChange({
        playlistId: playlist?.id || null,
        provider: playlist?.provider || '',
        supportsRemotePlayPause: false,
        confirmedState: 'unconfirmed',
        play: null,
        pause: null,
      });
    }
  }, [
    onControllerChange,
    playlist?.id,
    playlist?.provider,
    isYouTube,
    hasEmbed,
    showEmbedError,
    confirmedYtState,
    sendYouTubeCommand,
  ]);

  if (!playlist) {
    return (
      <div
        className={`rounded-2xl border border-[#C8A8E9]/25 bg-white/75 dark:bg-[#2B2338]/90 p-6 text-center ${className}`}
      >
        <Headphones
          size={24}
          className="mx-auto mb-2 text-[#76569A] dark:text-[#E3AADD]"
        />
        <p className="text-xs font-bold text-[#6E5C7E] dark:text-[#C3B3CD] m-0">
          Select a curated playlist to load its official player or destination link.
        </p>
      </div>
    );
  }

  const handleIframeLoad = () => {
    setEmbedState({ key: embedKey, status: 'loaded' });
    if (isYouTube && iframeRef.current?.contentWindow) {
      try {
        iframeRef.current.contentWindow.postMessage(
          JSON.stringify({ event: 'listening', id: embedKey, channel: 'widget' }),
          'https://www.youtube.com'
        );
      } catch {
        // Ignore cross-origin postMessage readiness errors
      }
    }
  };

  return (
    <div
      className={`rounded-2xl border border-white/80 dark:border-[#C8A8E9]/25 bg-white/85 dark:bg-[#30273D]/95 p-4 shadow-[0_5px_18px_rgba(91,65,112,0.09)] space-y-3.5 ${className}`}
    >
      {/* Playlist Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 text-[#483957] shadow-xs"
            style={{ background: playlist.gradient }}
            aria-hidden="true"
          >
            <Music2 size={20} />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 mb-1">
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#F4E7F8] dark:bg-[#3A2F4B] text-[#5E4B70] dark:text-[#E3AADD]">
                {playlist.category}
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#C3C7F4]/45 dark:bg-[#201B2B] text-[#3B4275] dark:text-[#D9DCFF]">
                {playlist.provider}
              </span>
              {playlist.durationNote && (
                <span className="text-[10px] font-semibold text-[#8E7E98] dark:text-[#C3B3CD]">
                  {playlist.durationNote}
                </span>
              )}
            </div>
            <h4 className="text-sm sm:text-base font-extrabold text-[#483957] dark:text-[#F4E7F8] m-0 truncate">
              {playlist.title}
            </h4>
            <p className="text-xs text-[#6E5C7E] dark:text-[#C3B3CD] m-0 mt-0.5 leading-relaxed">
              {playlist.description}
            </p>
          </div>
        </div>

        <a
          href={playlist.externalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#C8A8E9] to-[#E3AADD] text-[#3A274B] text-xs font-extrabold no-underline hover:brightness-95 transition shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8A8E9]"
        >
          Open in {playlist.provider}
          <ExternalLink size={13} />
        </a>
      </div>

      {/* Tags */}
      {Array.isArray(playlist.tags) && playlist.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {playlist.tags.map((tag) => (
            <span
              key={tag}
              className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#F4E7F8]/80 dark:bg-[#201B2B] text-[#5E4B70] dark:text-[#C3B3CD]"
            >
              #{tag}
            </span>
          ))}
        </div>
      )}

      {/* Official Iframe Embed OR Honest External Fallback */}
      {!hasEmbed || showEmbedError ? (
        <div
          className="rounded-xl p-5 border border-[#C8A8E9]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          style={{ background: playlist.gradient }}
        >
          <div className="space-y-1 text-[#3A274B]">
            <div className="flex items-center gap-1.5 text-xs font-extrabold">
              <AlertCircle size={15} />
              <span>
                {showEmbedError
                  ? `The ${playlist.provider} embedded player could not load in this browser.`
                  : 'Playback unavailable inside PGA for this playlist.'}
              </span>
            </div>
            <p className="text-xs text-[#483957]/90 m-0 leading-relaxed max-w-xl">
              {showEmbedError
                ? `Browser privacy settings, ad blockers, or network restrictions may block embedded players. Open directly on ${playlist.provider} or retry loading the embed.`
                : `This curated entry links directly to an official ${playlist.provider} search page instead of an embedded stream. You can optionally open it in ${playlist.provider}.`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {showEmbedError && hasEmbed && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setReloadNonce((n) => n + 1)}
              >
                <RefreshCw size={13} /> Retry Embed
              </Button>
            )}
            <a
              href={playlist.externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/90 text-[#3A274B] text-xs font-extrabold no-underline hover:bg-white shadow-xs transition"
            >
              Open in {playlist.provider}
              <ExternalLink size={13} />
            </a>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <div
            className={`relative w-full overflow-hidden rounded-xl border border-[#C8A8E9]/25 bg-[#F4E7F8]/60 dark:bg-[#201B2B] ${
              isYouTube
                ? compact
                  ? 'aspect-video max-h-[220px]'
                  : 'aspect-video max-h-[340px]'
                : compact
                ? 'h-[152px]'
                : 'h-[352px]'
            }`}
          >
            {effectiveStatus === 'loading' && (
              <div
                role="status"
                aria-live="polite"
                className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-[#F4E7F8]/90 dark:bg-[#201B2B]/90 backdrop-blur-xs text-xs font-semibold text-[#5E4B70] dark:text-[#C3B3CD]"
              >
                <Loader2
                  size={20}
                  className="animate-spin text-[#76569A] dark:text-[#E3AADD]"
                />
                <span>Loading official {playlist.provider} player...</span>
              </div>
            )}

            <iframe
              ref={iframeRef}
              key={embedKey}
              src={embedSrc}
              title={`${playlist.title} — ${playlist.provider} player`}
              className="w-full h-full border-0"
              loading="lazy"
              allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
              allowFullScreen={isYouTube}
              onLoad={handleIframeLoad}
              onError={() => setEmbedState({ key: embedKey, status: 'error' })}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#8E7E98] dark:text-[#C3B3CD]">
            <span>
              {isYouTube
                ? 'YouTube player loaded. Use Play/Pause inside the embed or supported mini-player controls.'
                : 'Spotify embed controls playback directly inside the frame (browser/Spotify login may be needed for full tracks).'}
            </span>
            <button
              type="button"
              onClick={() => setEmbedState({ key: embedKey, status: 'error' })}
              className="font-bold text-[#76569A] dark:text-[#E3AADD] hover:underline bg-transparent border-0 p-0"
            >
              Embed blocked? Use external link
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default EmbeddedMusicPlayer;
