"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { RADIO_BANNERS, SHOW_SIDE_BANNERS } from "@/constants/banners";
import styles from "./ExploreView.module.css";
import { useAudio } from "@/hooks/useAudio";
import { useShallow } from "zustand/react/shallow";
import { RadioProgram } from "@/types/radio";
import { RadioVideosSection } from "./RadioVideosSection";
import { LiveNowBanner } from "./explore/LiveNowBanner";
import { SponsorsSlider } from "./explore/SponsorsSlider";
import { ProgramsListSection } from "./explore/ProgramsListSection";
import { ProgramGuideSection } from "./explore/ProgramGuideSection";
import { BottomBannersSection } from "./explore/BottomBannersSection";
import { CopyrightDisclaimer } from "./explore/CopyrightDisclaimer";
import { DjApplicationModal } from "./explore/DjApplicationModal";
import { ProgramRecordingsModal } from "./explore/ProgramRecordingsModal";
import { HostProfileModal } from "./explore/HostProfileModal";
import { getDriveStreamUrl, DriveFile } from "@/services/driveService";
import { formatFileSize, cleanFileName } from "@/lib/formatters";

interface ExploreViewProps {
  onNavigateToPlayer: (tab?: "player" | "chat") => void;
  filteredStyle?: string | null;
  isChatOpen?: boolean;
}

export const ExploreView = ({ onNavigateToPlayer, filteredStyle, isChatOpen = false }: ExploreViewProps) => {
  const featuredBanner = RADIO_BANNERS[0];
  const bannerRef = useRef<HTMLElement>(null);
  const leftBannerRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!SHOW_SIDE_BANNERS) return;
    const banner = bannerRef.current;
    const leftBanner = leftBannerRef.current;
    const content = contentRef.current;
    const viewport = content?.closest<HTMLElement>("[data-radio-content]");
    const player = document.querySelector<HTMLElement>(".spotify-player-bar");
    if (!banner || !leftBanner || !content || !viewport) return;
    const update = () => {
      const bounds = viewport.getBoundingClientRect();
      const contentBounds = content.getBoundingClientRect();
      let bottom = Math.min(bounds.bottom, player?.getBoundingClientRect().top ?? window.innerHeight);
      const sponsorTitle = content.querySelector<HTMLElement>(".sponsors-title");
      if (isChatOpen && sponsorTitle) bottom = Math.min(bottom, sponsorTitle.getBoundingClientRect().bottom + viewport.scrollTop + 24);
      const centerWidth = isChatOpen ? 520 : content.getBoundingClientRect().width;
      for (const element of [banner, leftBanner]) {
        element.style.setProperty("--banner-top", `${bounds.top}px`);
        element.style.setProperty("--banner-static-top", `${bounds.top - contentBounds.top - viewport.scrollTop}px`);
        element.style.setProperty("--banner-static-left", `${bounds.left - contentBounds.left}px`);
        element.style.setProperty("--banner-static-right", `${contentBounds.right - bounds.right}px`);
        element.style.setProperty("--banner-right", `${window.innerWidth - bounds.right}px`);
        element.style.setProperty("--banner-left", `${bounds.left}px`);
        element.style.setProperty("--banner-width", `${Math.max(0, (bounds.width - centerWidth) / 2)}px`);
        element.style.setProperty("--banner-height", `${Math.max(0, bottom - bounds.top)}px`);
      }
    };
    const observer = new ResizeObserver(update);
    observer.observe(viewport);
    observer.observe(content);
    if (player) observer.observe(player);
    window.addEventListener("resize", update);
    update();
    return () => { observer.disconnect(); window.removeEventListener("resize", update); };
  }, [isChatOpen]);
  const {
    stations,
    programs,
    playPastBroadcast,
    playRadar,
    toggleStationLike,
    currentTrack,
    isPlaying,
    togglePlayPause,
    playLiveStream,
    liveShowName,
    liveTrackTitle,
    liveStatusText,
    listenersCount,
    isStreamerLive,
  } = useAudio(
    useShallow((s) => ({
      stations: s.stations,
      programs: s.programs,
      playPastBroadcast: s.playPastBroadcast,
      playRadar: s.playRadar,
      toggleStationLike: s.toggleStationLike,
      currentTrack: s.currentTrack,
      isPlaying: s.isPlaying,
      togglePlayPause: s.togglePlayPause,
      playLiveStream: s.playLiveStream,
      liveShowName: s.liveShowName,
      liveTrackTitle: s.liveTrackTitle,
      liveStatusText: s.liveStatusText,
      listenersCount: s.listenersCount,
      isStreamerLive: s.isStreamerLive,
    }))
  );

  const [selectedStyle, setSelectedStyle] = useState<string>(filteredStyle || "TODOS");
  const [prevFilteredStyle, setPrevFilteredStyle] = useState<string | null | undefined>(filteredStyle);

  if (filteredStyle !== prevFilteredStyle) {
    setPrevFilteredStyle(filteredStyle);
    setSelectedStyle(filteredStyle || "TODOS");
  }

  // Modals state
  const [selectedHostProgram, setSelectedHostProgram] = useState<RadioProgram | null>(null);
  const [selectedProgram, setSelectedProgram] = useState<RadioProgram | null>(null);
  const [isDjModalOpen, setDjModalOpen] = useState(false);

  // Play past broadcast from Drive
  const handlePlayRecording = (file: DriveFile, programTitle: string) => {
    const streamUrl = getDriveStreamUrl(file.id);
    const isCurrent = currentTrack.streamUrl === streamUrl;

    if (isCurrent) {
      togglePlayPause();
      return;
    }

    playPastBroadcast({
      id: file.id,
      programId: "program_recording",
      title: cleanFileName(file.name),
      date: `Emisión de ${programTitle}`,
      duration: formatFileSize(file.size),
      audioUrl: streamUrl,
    });
  };

  // Filter stations based on selected style
  const filteredStations = stations.filter((station) => {
    if (selectedStyle === "TODOS") return true;
    const sStyle = station.style.toUpperCase();
    const selStyle = selectedStyle.toUpperCase();
    return sStyle === selStyle || sStyle.includes(selStyle) || selStyle.includes(sStyle);
  });

  const handleShareStation = (stationName: string) => {
    alert(`Enlace de sintonización copiado para: ${stationName} 📻`);
  };

  return (
    <div className={`${styles.frame} ${isChatOpen ? styles.chatOpen : ""}`}>
    <div
      ref={contentRef}
      className={styles.explore}
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "24px",
        padding: "82px 16px 160px 16px",
        width: "100%",
        maxWidth: "768px",
        margin: "0 auto",
      }}
    >
      <div className={styles.heroLayout}>
        <div className={styles.radioColumn}>
          {/* 1. LIVE NOW BANNER */}
          <LiveNowBanner
            liveShowName={liveShowName}
            liveTrackTitle={liveTrackTitle}
            liveStatusText={liveStatusText}
            listenersCount={listenersCount}
            isStreamerLive={isStreamerLive}
            onPlayLive={playLiveStream}
            onNavigateToPlayer={onNavigateToPlayer}
          />
          {/* 2. SPONSOR & PARTNER LOGOS */}
          <SponsorsSlider />
        </div>
        {/* BANNERS LATERALES (COSTADOS IZQUIERDO Y DERECHO)
            Actualmente ocultos a petición.
            Para reactivarlos o cambiarlos en el futuro:
            1. Cambiar SHOW_SIDE_BANNERS = true en '@/constants/banners'
            2. Ajustar o añadir imágenes en RADIO_BANNERS
        */}
        {SHOW_SIDE_BANNERS && (["left", "right"] as const).map((side) => (
          <aside
            key={side}
            ref={side === "left" ? leftBannerRef : bannerRef}
            className={`${styles.eventBanner} ${side === "left" ? styles.leftBanner : ""}`}
            aria-label={`Evento destacado ${side === "left" ? "izquierdo" : "derecho"}`}
          >
            <a
              href={featuredBanner.src}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Ampliar afiche de ${featuredBanner.title} (abre en otra pestaña)`}
            >
              <Image
                src={featuredBanner.src}
                alt={featuredBanner.alt}
                width={featuredBanner.width}
                height={featuredBanner.height}
                sizes="(max-width: 768px) calc(90vw - 29px), (min-width: 1232px) calc((100vw - 768px) / 2), 663px"
                className={styles.eventImage}
              />
            </a>
          </aside>
        ))}
      </div>

      {/* AVISO DE VACACIONES */}
      <section
        aria-label="Aviso de vacaciones de Radio Doble C"
        style={{
          background: "#CCFF00",
          color: "#000",
          border: "3px solid #000",
          boxShadow: "6px 6px 0 #000",
          padding: "14px 18px",
          fontWeight: 900,
          lineHeight: 1.5,
          textAlign: "center",
        }}
      >
        Estamos de vacaciones en diciembre: suena AutoDJ 24/7. Volvemos en enero de 2027 con
        Hits and Beats y Lado C.
      </section>

      {/* 3. PROGRAMAS DOBLE C */}
      <ProgramsListSection
        stations={filteredStations}
        programs={programs}
        isPlaying={isPlaying}
        currentStationId={currentTrack.stationId}
        onSelectHostProgram={setSelectedHostProgram}
        onToggleLike={toggleStationLike}
        onShare={handleShareStation}
      />

      {/* 4. GUIA DE PROGRAMAS */}
      <ProgramGuideSection
        programs={programs}
        onOpenProgram={setSelectedProgram}
      />

      {/* 5. VIDEOS, ENTREVISTAS & SESIONES */}
      <RadioVideosSection />

      {/* 6. BOTTOM BANNERS (RADAR & DJ RECRUITMENT) */}
      <BottomBannersSection
        onPlayRadar={playRadar}
        onNavigateToPlayer={onNavigateToPlayer}
        onOpenDjModal={() => setDjModalOpen(true)}
      />

      <nav aria-label="Información de Radio Doble C" style={{ display: "flex", flexWrap: "wrap", gap: 16, padding: "18px 4px", fontWeight: 800 }}>
        <Link href="/radio-online-peru">Radio online de Perú y Sudamérica</Link>
        <Link href="/programas">Programas de Radio Doble C</Link>
        <Link href="/horarios">Horarios en hora de Perú</Link>
      </nav>

      {/* 7. AVISO LEGAL */}
      <CopyrightDisclaimer />

      {/* MODAL 1: DJ POSTULATION */}
      <DjApplicationModal
        isOpen={isDjModalOpen}
        onClose={() => setDjModalOpen(false)}
      />

      {/* MODAL 2: PROGRAM RECORDINGS (DRIVE) */}
      <ProgramRecordingsModal
        program={selectedProgram}
        isPlaying={isPlaying}
        currentTrackStreamUrl={currentTrack.streamUrl}
        onClose={() => setSelectedProgram(null)}
        onPlayRecording={handlePlayRecording}
      />

      {/* MODAL 3: HOST & SHOW PROFILE */}
      <HostProfileModal
        program={selectedHostProgram}
        onClose={() => setSelectedHostProgram(null)}
      />
    </div>
    </div>
  );
};
