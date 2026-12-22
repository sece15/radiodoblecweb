"use client";

import { useEffect } from "react";
import { audioStore } from "@/store/useAudioStore";

const CUSTOM_ARTWORK_MAP: Record<string, string> = {};
const itunesArtworkCache = new Map<string, string>();
const DEFAULT_ARTWORK = "/RADIO.png";

function isGenericArtwork(url: string) {
  return (
    !url ||
    url.includes("default") ||
    url.includes("generic") ||
    url.includes("station") ||
    url.includes("googleusercontent.com")
  );
}

async function resolveArtwork(artist: string, title: string, artwork: string) {
  let artUrl = artwork;
  if (artUrl.startsWith("http://") && window.location.protocol === "https:") {
    artUrl = artUrl.replace("http://", "https://");
  }

  const customKey = `${artist} - ${title}`.toLowerCase().trim();
  if (CUSTOM_ARTWORK_MAP[customKey]) return CUSTOM_ARTWORK_MAP[customKey];
  if (itunesArtworkCache.has(customKey)) {
    return itunesArtworkCache.get(customKey) || artUrl;
  }

  // La portada de iTunes también aplica al AutoDJ, no solo cuando hay locutor en vivo.
  if (artist && title && isGenericArtwork(artUrl)) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3000);
      const response = await fetch(
        `https://itunes.apple.com/search?term=${encodeURIComponent(`${artist} ${title}`)}&entity=song&limit=1`,
        { signal: controller.signal }
      );
      clearTimeout(timeoutId);
      if (response.ok) {
        const data = await response.json();
        const found = data.results?.[0]?.artworkUrl100;
        if (typeof found === "string" && found) {
          artUrl = found.replace("100x100bb", "500x500bb");
          itunesArtworkCache.set(customKey, artUrl);
          return artUrl;
        }
      }
      itunesArtworkCache.set(customKey, "");
    } catch {
      itunesArtworkCache.set(customKey, "");
    }
  }

  return isGenericArtwork(artUrl) ? DEFAULT_ARTWORK : artUrl;
}

/**
 * Única fuente de verdad de "ahora suena": AzuraCast -> /api/radio/nowplaying -> Zustand.
 * Portada, barra inferior, reproductor expandido y Media Session leen el mismo estado.
 */
export const AzuraCastSync = () => {
  useEffect(() => {
    let cancelled = false;

    const pollMetadata = async () => {
      if (document.visibilityState === "hidden") return;

      try {
        const response = await fetch("/api/radio/nowplaying", { cache: "no-store" });
        if (!response.ok) throw new Error("Radio no disponible");

        const data = await response.json();
        const station = Array.isArray(data) ? data[0] : null;
        if (!station || cancelled) return;

        const isStreamerLive = Boolean(station.live?.is_live);
        const streamerName =
          typeof station.live?.streamer_name === "string" && station.live.streamer_name.trim()
            ? station.live.streamer_name.trim()
            : "RADIO DOBLE C ONLINE";
        const song = station.now_playing?.song ?? {};
        const title = typeof song.title === "string" ? song.title.trim() : "";
        const artist = typeof song.artist === "string" ? song.artist.trim() : "";
        const album = typeof song.album === "string" ? song.album.trim() : "";
        const rawArtwork = typeof song.art === "string" ? song.art : "";
        const liveTitle = title || "RADIO DOBLE C";
        const liveArtist = artist || streamerName;
        const liveAlbum = album || streamerName;
        const listeners = station.listeners?.current;
        const state = audioStore.getState();
        // Portada provisional inmediata: el metadato real se publica ya,
        // sin esperar la búsqueda de portada en iTunes (antes la portada
        // genérica se quedaba hasta pulsar play o hasta el siguiente poll).
        const provisionalImageUrl =
          rawArtwork && !isGenericArtwork(rawArtwork)
            ? rawArtwork.replace(/^http:\/\//, "https://")
            : state.liveImageUrl;

        audioStore.setState({
          isStreamerLive,
          liveShowName: streamerName,
          // liveTrackTitle conserva el formato combinado que usa el banner,
          // pero los campos estructurados son la fuente para el reproductor.
          liveTrackTitle: artist && title ? `${title} - ${artist}` : liveTitle,
          liveSongTitle: liveTitle,
          liveArtist,
          liveAlbum,
          liveImageUrl: provisionalImageUrl,
          liveStatusText: isStreamerLive ? "EN VIVO" : "ON AIR",
          listenersCount:
            typeof listeners === "number" && Number.isFinite(listeners) && listeners >= 0
              ? Math.floor(listeners)
              : state.listenersCount,
          // Si el oyente está en la señal en vivo, su pista es exactamente la de AzuraCast.
          // Si está en Rockola VIP o una grabación, no se pisa lo que está escuchando.
          currentTrack: state.currentTrack.isLive
            ? {
                ...state.currentTrack,
                title: liveTitle,
                artist: liveArtist,
                album: liveAlbum,
                imageUrl: provisionalImageUrl,
                isLive: true,
              }
            : state.currentTrack,
        });

        // Segunda pasada: portada definitiva (iTunes si la de AzuraCast es genérica).
        const imageUrl = await resolveArtwork(artist, title, rawArtwork);
        if (cancelled || imageUrl === provisionalImageUrl) return;
        const latest = audioStore.getState();
        // Solo aplicar si sigue sonando la misma pista.
        if (latest.liveSongTitle !== liveTitle || latest.liveArtist !== liveArtist) return;
        audioStore.setState({
          liveImageUrl: imageUrl,
          currentTrack: latest.currentTrack.isLive
            ? { ...latest.currentTrack, imageUrl }
            : latest.currentTrack,
        });
      } catch {
        // Ante un fallo temporal se conserva el último metadato válido:
        // nunca se reemplaza una canción real por textos genéricos.
      }
    };

    void pollMetadata();
    const metadataInterval = setInterval(() => void pollMetadata(), 10000);
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") void pollMetadata();
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      cancelled = true;
      clearInterval(metadataInterval);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  return null;
};
