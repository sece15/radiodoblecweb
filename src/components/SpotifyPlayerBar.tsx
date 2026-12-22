import { useRef, MouseEvent, TouchEvent, useState } from "react";
import { useAudio } from "@/hooks/useAudio";
import { useShallow } from "zustand/react/shallow";
import { Play, Pause, Volume2, VolumeX, MessageSquare, SkipBack, SkipForward, Sliders } from "lucide-react";
import { StudioToolsModal } from "@/components/tools/StudioToolsModal";
import { formatProgressTime, formatTotalTime } from "@/lib/audioFormatters";
import { RadioImage } from "@/components/common/RadioImage";

interface SpotifyPlayerBarProps {
  isChatOpen: boolean;
  onToggleChat: () => void;
  onExpand: () => void;
}

export const SpotifyPlayerBar = ({
  isChatOpen,
  onToggleChat,
  onExpand,
}: SpotifyPlayerBarProps) => {
  const {
    isPlaying,
    currentTrack,
    progress,
    currentTime,
    totalTime,
    volume,
    isMuted,
    togglePlayPause,
    toggleMute,
    seekToProgress,
    seekToLiveEdge,
    skipNext,
    skipPrevious,
    changeVolume,
    listenersCount,
    isStreamerLive,
  } = useAudio(
    useShallow((s) => ({
      isPlaying: s.isPlaying,
      currentTrack: s.currentTrack,
      progress: s.progress,
      currentTime: s.currentTime,
      totalTime: s.totalTime,
      volume: s.volume,
      isMuted: s.isMuted,
      togglePlayPause: s.togglePlayPause,
      toggleMute: s.toggleMute,
      seekToProgress: s.seekToProgress,
      seekToLiveEdge: s.seekToLiveEdge,
      skipNext: s.skipNext,
      skipPrevious: s.skipPrevious,
      changeVolume: s.changeVolume,
      listenersCount: s.listenersCount,
      isStreamerLive: s.isStreamerLive,
    }))
  );

  const [isStudioModalOpen, setIsStudioModalOpen] = useState(false);
  const progressTrackRef = useRef<HTMLDivElement>(null);

  const progressTime = formatProgressTime(currentTrack.isLive, progress, currentTime, totalTime);
  const totalTimeStr = formatTotalTime(currentTrack.isLive, totalTime);

  // Click & Drag Progress seek
  const handleProgressAction = (e: MouseEvent<HTMLDivElement> | TouchEvent<HTMLDivElement>) => {
    if (!progressTrackRef.current) return;
    const rect = progressTrackRef.current.getBoundingClientRect();
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
    const clickX = clientX - rect.left;
    const newProgress = Math.max(0, Math.min(1, clickX / rect.width));
    seekToProgress(newProgress);
  };

  return (
    <div className="spotify-player-bar">
      {/* Cerritos de nieve acumulándose encima del reproductor y cayendo al llenarse */}
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          bottom: "100%",
          left: 0,
          right: 0,
          height: "28px",
          pointerEvents: "none",
          zIndex: 1002,
          overflow: "visible",
          display: "flex",
          alignItems: "flex-end",
        }}
      >
        {[
          { delay: "0s", dur: "18s" },
          { delay: "0.4s", dur: "18s" },
          { delay: "0.2s", dur: "18s" },
        ].map((chunk, idx) => (
          <svg
            key={idx}
            viewBox="0 0 400 32"
            preserveAspectRatio="none"
            style={{
              width: "33.34%",
              height: "26px",
              display: "block",
              transformOrigin: "center bottom",
              animation: `snow-mounds-cycle ${chunk.dur} ease-in-out ${chunk.delay} infinite`,
              filter: "drop-shadow(0 -1px 2px rgba(56, 189, 248, 0.45)) drop-shadow(0 2px 3px rgba(0,0,0,0.25))",
            }}
          >
            <path
              d="M0 32 C22 10, 48 6, 76 22 C104 4, 146 2, 178 20 C206 6, 242 4, 272 21 C302 5, 342 8, 372 22 C384 14, 394 18, 400 32 Z"
              fill="#FFFFFF"
              stroke="#BAE6FD"
              strokeWidth="1.8"
            />
          </svg>
        ))}
      </div>

      {/* 1. LEFT: Track details & Thumbnail */}
      <div
        className="player-bar-left"
        style={{
          display: "flex",
          alignItems: "center",
          width: "25%",
          minWidth: "180px",
        }}
      >
        {/* 1. VINILO GIRATORIO REDONDO (Puro disco de vinilo, sin efecto de botón) */}
        <div
          onClick={onExpand}
          title="Abrir reproductor"
          style={{
            width: "46px",
            height: "46px",
            borderRadius: "50%",
            background: "radial-gradient(circle, #2a2a2a 0%, #111111 40%, #1e1e1e 65%, #080808 100%)",
            border: "1.5px solid #111111",
            boxShadow: "0 2px 8px rgba(0,0,0,0.35)",
            marginRight: "12px",
            cursor: "pointer",
            flexShrink: 0,
            position: "relative",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            animation: "spin 5s linear infinite",
            animationPlayState: isPlaying ? "running" : "paused",
          }}
        >
          {/* Surcos de vinilo (grooves) */}
          <div
            style={{
              position: "absolute",
              width: "40px",
              height: "40px",
              borderRadius: "50%",
              border: "1px solid rgba(255, 255, 255, 0.12)",
              pointerEvents: "none",
            }}
          />
          <div
            style={{
              position: "absolute",
              width: "32px",
              height: "32px",
              borderRadius: "50%",
              border: "1px solid rgba(255, 255, 255, 0.08)",
              pointerEvents: "none",
            }}
          />

          {/* Pegatina circular central del vinilo con la carátula/logo */}
          <div
            style={{
              width: "24px",
              height: "24px",
              borderRadius: "50%",
              border: "1.5px solid #000000",
              overflow: "hidden",
              position: "relative",
              backgroundColor: "white",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 0 4px rgba(0,0,0,0.5)",
              zIndex: 1,
            }}
          >
            <RadioImage
              src={currentTrack.imageUrl}
              fallbackSrc="/RADIO.png"
              alt="Track"
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
              }}
            />
          </div>

          {/* Agujero central del vinilo */}
          <div
            style={{
              position: "absolute",
              width: "6px",
              height: "6px",
              backgroundColor: "var(--background)",
              border: "1.5px solid var(--primary)",
              borderRadius: "50%",
              zIndex: 3,
              pointerEvents: "none",
            }}
          />
        </div>

        <div style={{ minWidth: 0, overflow: "hidden" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <h4
              onClick={onExpand}
              style={{
                fontSize: "0.85rem",
                fontWeight: 900,
                textTransform: "uppercase",
                color: "var(--primary)",
                cursor: "pointer",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                margin: 0,
              }}
            >
              {currentTrack.title}
            </h4>

            {currentTrack.isVipSong && (
              <span
                style={{
                  backgroundColor: "#FFB000",
                  color: "black",
                  border: "1.5px solid var(--primary)",
                  padding: "1px 5px",
                  fontSize: "0.55rem",
                  fontWeight: 900,
                  flexShrink: 0,
                  boxShadow: "1px 1px 0px var(--primary)",
                }}
                title={currentTrack.dedication ? `Dedicatoria: "${currentTrack.dedication}"` : `Pedido VIP de ${currentTrack.vipRequester}`}
              >
                👑 VIP: {currentTrack.vipRequester}
              </span>
            )}
          </div>
          <p
            style={{
              fontSize: "0.7rem",
              fontWeight: "bold",
              color: "var(--secondary)",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
              margin: "2px 0 0 0",
            }}
          >
            {currentTrack.artist}
            {currentTrack.isLive && isStreamerLive && (
              <span style={{ fontWeight: 900 }}>
                {" · 👥 "}{listenersCount} {listenersCount === 1 ? "oyente" : "oyentes"}
              </span>
            )}
          </p>
        </div>

        {/* Small live pulsing status dot */}
        {currentTrack.isLive && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              marginLeft: "10px",
            }}
          >
            <div
              className="pulse-dot"
              style={{
                width: "6px",
                height: "6px",
                backgroundColor: progress >= 0.95 ? "#BA1A1A" : "var(--primary-container)",
                borderRadius: "50%",
                border: "1px solid var(--primary)",
              }}
            ></div>
          </div>
        )}
      </div>

      {/* 2. CENTER: Playback Controls & Progress Timeline */}
      <div
        className="player-bar-center"
        style={{
          flex: 1,
          maxWidth: "600px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "8px",
          padding: "0 16px",
        }}
      >
        {/* Playback Buttons */}
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <button
            onClick={skipPrevious}
            disabled={currentTrack.isLive}
            aria-label={currentTrack.isLive ? "Anterior no disponible en la señal en vivo" : "Reiniciar canción"}
            title={currentTrack.isLive ? "En vivo no se puede retroceder de canción" : "Reiniciar canción"}
            style={{
              background: "none",
              border: "none",
              cursor: currentTrack.isLive ? "not-allowed" : "pointer",
              color: "var(--primary)",
              opacity: currentTrack.isLive ? 0.35 : 1,
            }}
          >
            <SkipBack size={18} />
          </button>

          <button
            onClick={togglePlayPause}
            aria-label={isPlaying ? "Pausar reproducción" : "Iniciar reproducción"}
            className="neo-button"
            style={{
              width: "40px",
              height: "40px",
              borderRadius: "50%",
              backgroundColor: "var(--primary-container)",
              color: "var(--on-primary-container)",
              boxShadow: "2px 2px 0px var(--primary)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: 0,
            }}
          >
            {isPlaying ? (
              <Pause size={18} style={{ fill: "var(--on-primary-container)", color: "var(--on-primary-container)" }} />
            ) : (
              <Play size={18} style={{ fill: "var(--on-primary-container)", color: "var(--on-primary-container)", marginLeft: "2px" }} />
            )}
          </button>

          <button
            onClick={skipNext}
            disabled={currentTrack.isLive}
            aria-label={currentTrack.isLive ? "Siguiente no disponible en la señal en vivo" : "Siguiente canción"}
            title={currentTrack.isLive ? "En vivo no se puede saltar de canción" : "Siguiente canción"}
            style={{
              background: "none",
              border: "none",
              cursor: currentTrack.isLive ? "not-allowed" : "pointer",
              color: "var(--primary)",
              opacity: currentTrack.isLive ? 0.35 : 1,
            }}
          >
            <SkipForward size={18} />
          </button>

          {/* VIVO Catch-up button (Sticker style) */}
          {currentTrack.isLive && progress < 0.95 && (
            <button
              onClick={seekToLiveEdge}
              className="neo-button"
              style={{
                backgroundColor: "var(--error)",
                color: "white",
                fontSize: "0.55rem",
                fontWeight: 900,
                padding: "2px 6px",
                boxShadow: "2px 2px 0px var(--primary)",
                border: "2.5px solid var(--primary)",
                cursor: "pointer",
                transform: "rotate(-2deg)",
                marginLeft: "8px",
              }}
            >
              AL VIVO ⚡
            </button>
          )}
        </div>

        {/* Progress seekbar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            width: "100%",
            gap: "10px",
          }}
        >
          <span style={{ fontSize: "0.65rem", fontWeight: "bold", width: "35px", textAlign: "right" }}>
            {progressTime}
          </span>

          <div
            ref={progressTrackRef}
            onClick={handleProgressAction}
            className="spotify-slider-track"
          >
            <div className="spotify-slider-fill" style={{ width: `${progress * 100}%` }}></div>
            <div className="spotify-slider-thumb" style={{ left: `calc(${progress * 100}% - 5px)` }}></div>
          </div>

          <span style={{ fontSize: "0.65rem", fontWeight: "bold", width: "35px", textAlign: "left" }}>
            {totalTimeStr}
          </span>
        </div>
      </div>

      {/* 3. RIGHT: Volume slider & Chat toggle */}
      <div
        className="player-bar-right"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "flex-end",
          width: "25%",
          gap: "16px",
          minWidth: "220px",
        }}
      >
        {/* Logo next to volume icon */}
        <img
          src="/RADIO-2026.png"
          alt="Radio 2026"
          style={{
            height: "48px",
            width: "48px",
            objectFit: "contain",
            flexShrink: 0,
            marginLeft: "16px",
            marginRight: "auto",
          }}
        />

        {/* Mute button */}
        <button
          onClick={toggleMute}
          style={{
            background: "none",
            border: "none",
            cursor: "pointer",
            color: "var(--primary)",
          }}
        >
          {isMuted || volume === 0 ? <VolumeX size={18} /> : <Volume2 size={18} />}
        </button>

        {/* Volume range slider */}
        <input
          type="range"
          min="0"
          max="1"
          step="0.05"
          value={isMuted ? 0 : volume}
          onChange={(e) => changeVolume(parseFloat(e.target.value))}
          style={{
            width: "80px",
            cursor: "pointer",
            accentColor: "var(--primary-container)",
            height: "4px",
            border: "1px solid var(--primary)",
            borderRadius: "2px",
            backgroundColor: "rgba(0,0,0,0.1)",
          }}
        />

        {/* Studio FX & Tools button */}
        <button
          onClick={() => setIsStudioModalOpen(true)}
          className="neo-button"
          style={{
            padding: "6px 10px",
            backgroundColor: "var(--primary-container)",
            color: "var(--on-primary-container)",
            boxShadow: "2.5px 2.5px 0px var(--primary)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
          }}
          title="Herramientas (Apagado automático y Saludos al Aire)"
        >
          <Sliders size={16} />
        </button>

        {/* Chat toggle button */}
        <button
          onClick={onToggleChat}
          className="neo-button"
          style={{
            padding: "6px 10px",
            backgroundColor: isChatOpen ? "var(--primary-container)" : "var(--card-bg)",
            color: isChatOpen ? "var(--on-primary-container)" : "var(--on-background)",
            transform: isChatOpen ? "translate(1px, 1px)" : "none",
            boxShadow: isChatOpen ? "1px 1px 0px var(--primary)" : "3px 3px 0px var(--primary)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
          }}
          title="Abrir Chat en Vivo"
        >
          <MessageSquare size={16} />
        </button>
      </div>

      {/* Studio & Tools Modal */}
      <StudioToolsModal
        isOpen={isStudioModalOpen}
        onClose={() => setIsStudioModalOpen(false)}
      />
    </div>
  );
};
