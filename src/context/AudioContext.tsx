"use client";

import { useState, useEffect, useRef, ReactNode, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import type { Subscription, Session } from "@supabase/supabase-js";
import Hls from "hls.js";
import type {
  Station,
  RadioProgram,
  PastBroadcast,
  Song,
  Album,
  VipSongRequest,
  CurrentTrack,
} from "@/types/radio";
import type { UserProfile } from "@/types/user";
import {
  INITIAL_STATIONS,
  INITIAL_PROGRAMS,
  INITIAL_PAST_BROADCASTS,
  INITIAL_ALBUMS,
  INITIAL_SONGS,
  DEFAULT_AVATAR,
  DEFAULT_STREAM,
  DEFAULT_FALLBACK_STREAM,
  HLS_URL,
} from "@/constants";
import { useLocalStorage, useLocalStorageToggle } from "@/hooks/useLocalStorage";
import { useMediaSession } from "@/hooks/useMediaSession";
import { isVip } from "@/lib/permissions";
import { useStore } from "zustand";
import { audioStore } from "@/store/useAudioStore";

const setCurrentTrack = (track: CurrentTrack) => {
  audioStore.setState({ currentTrack: track });
};

export const AudioProvider = ({ children }: { children: ReactNode }) => {
  // Referencia de Audio y Cargador HLS
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);

  // Estados
  const [isPlaying, setIsPlaying] = useState(false);
  // currentTrack vive solo en Zustand: AzuraCastSync, AudioProvider y la UI
  // comparten exactamente el mismo objeto, sin copias locales que se pisen.
  const currentTrack = useStore(audioStore, (state) => state.currentTrack);

  const liveTickerRef = useRef(1);
  const [volume, setVolume] = useState(1.0);
  const [isMuted, setIsMuted] = useState(false);

  // Datos iniciales de la sala
  const [stations, toggleStationLike] = useLocalStorageToggle<Station>("liked_stations", INITIAL_STATIONS, "isLiked");
  const [programs] = useState<RadioProgram[]>(INITIAL_PROGRAMS);
  const [pastBroadcasts] = useState<PastBroadcast[]>(INITIAL_PAST_BROADCASTS);
  const [songs, toggleSongFavorite] = useLocalStorageToggle<Song>("fav_songs", INITIAL_SONGS, "isFavorite");
  const [albums, setAlbums] = useLocalStorage<Album[]>("custom_albums", INITIAL_ALBUMS);
  const [playlistTracks, setPlaylistTracks] = useLocalStorage<{ id: number; title: string; artist: string; album: string; imageUrl: string }[]>("playlist_tracks", []);

  // Perfil de Usuario
  const [userProfile, setUserProfile] = useLocalStorage<UserProfile>("user_profile", {
    name: "PETER ARKWALL",
    role: "RADIO EXPLORER / VINYL JUNKIE",
    avatarUrl: DEFAULT_AVATAR,
    stashHours: 124,
    followersCount: "1.2K",
  });

  // Tiempo real sintonizado en segundos
  const [listenedSeconds, setListenedSeconds] = useLocalStorage<number>("doblec_listened_seconds", 4800);
  const setListenedSecondsRef = useRef(setListenedSeconds);
  useEffect(() => {
    setListenedSecondsRef.current = setListenedSeconds;
  }, [setListenedSeconds]);

  // Gamificación: Puntos C (C-Puntos) sincronizados con el servidor
  const [puntosC, setPuntosC] = useLocalStorage<number>("doblec_puntos_c", 2);

  // Rockola VIP: Cola de canciones en espera y canción activa
  const [vipQueue, setVipQueue] = useState<VipSongRequest[]>([]);
  const [activeVipSong, setActiveVipSong] = useState<VipSongRequest | null>(null);
  const vipQueueRef = useRef<VipSongRequest[]>([]);

  useEffect(() => {
    vipQueueRef.current = vipQueue;
  }, [vipQueue]);

  // Estados de Autenticación Supabase
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const authenticatedUserIdRef = useRef<string | null>(null);

  const refreshProfile = useCallback(async (): Promise<number | null> => {
    if (!supabase) return null;
    try {
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      const userId = session?.user.id;
      if (sessionError || !userId || authenticatedUserIdRef.current !== userId) return null;
      const { data, error } = await supabase.from("profiles")
        .select("role,username,full_name,avatar_url,puntos_c").eq("id", userId).single();
      if (error || !data || authenticatedUserIdRef.current !== userId ||
          typeof data.puntos_c !== "number" || !Number.isFinite(data.puntos_c)) return null;
      setPuntosC(data.puntos_c);
      setUserProfile(prev => prev.id === userId ? {
        ...prev,
        name: (data.full_name || data.username || prev.name).toUpperCase(),
        role: data.role || prev.role,
        avatarUrl: data.avatar_url || prev.avatarUrl,
      } : prev);
      return data.puntos_c;
    } catch { return null; }
  }, [setPuntosC, setUserProfile]);

  // Estados Globales de Auspiciadores & Pedidos Modal
  const [isSponsorModalOpen, setIsSponsorModalOpen] = useState(false);
  const [activeSponsorSlug, setActiveSponsorSlug] = useState<string>("pizzas");

  // Configuración de Tema Visual
  const [activeTheme, setActiveTheme] = useLocalStorage<string>("selected_theme", "PUNK_NEON");

  // Recompensa diaria protegida: Reclamo único por día validado en el servidor
  const hasClaimedDailyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!supabase || !isAuthenticated) {
      hasClaimedDailyRef.current = null;
      return;
    }

    const client = supabase;
    const todayStr = new Date().toISOString().slice(0, 10);
    if (hasClaimedDailyRef.current === todayStr) {
      return;
    }

    // Comprobar si ya se validó el reclamo en esta sesión hoy
    const sessionKey = "doblec_last_daily_claim_check";
    if (typeof window !== "undefined" && sessionStorage.getItem(sessionKey) === todayStr) {
      hasClaimedDailyRef.current = todayStr;
      return;
    }

    hasClaimedDailyRef.current = todayStr;

    const claimDailyReward = async () => {
      try {
        const { data: claimRes } = await client.rpc("claim_daily_coin");
        if (typeof window !== "undefined") {
          sessionStorage.setItem(sessionKey, todayStr);
        }
        if (claimRes?.coins !== undefined) {
          setPuntosC(claimRes.coins);
        }
      } catch (err) {
        console.warn("[ANTI-CHEAT] Error al validar recompensa diaria:", err);
      }
    };

    claimDailyReward();
  }, [isAuthenticated, setPuntosC]);



  // 1. Inicializar elemento de Audio al montar el componente
  useEffect(() => {
    if (typeof window !== "undefined") {
      audioRef.current = new Audio();
      audioRef.current.volume = volume;
    }

    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = "";
        audioRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sincronizar el atributo data-theme del elemento HTML principal
  useEffect(() => {
    if (typeof window !== "undefined") {
      document.documentElement.setAttribute("data-theme", activeTheme);
    }
  }, [activeTheme]);

  // Contador de tiempo de sintonía real (Métricas de escucha limpias, actualiza Zustand directamente)
  useEffect(() => {
    const progressInterval = setInterval(() => {
      if (audioRef.current && !audioRef.current.paused) {
        setListenedSecondsRef.current((prev) => {
          const next = (prev || 0) + 1;
          audioStore.setState({ listenedSeconds: next });
          return next;
        });

        if (currentTrack.isLive) {
          liveTickerRef.current += 1;
          const nextTotal = liveTickerRef.current;
          audioStore.setState({
            currentTime: nextTotal,
            totalTime: nextTotal,
            progress: 1.0,
          });
        } else {
          const curr = Math.floor(audioRef.current.currentTime);
          const dur = Math.floor(audioRef.current.duration) || 1;
          audioStore.setState({
            currentTime: curr,
            totalTime: dur,
            progress: dur > 0 ? curr / dur : 0,
          });
        }
      }
    }, 1000);

    return () => {
      clearInterval(progressInterval);
    };
  }, [currentTrack.isLive]);

  // Sincronización de Autenticación Supabase y Conexión de Chat
  useEffect(() => {
    let subscription: Subscription | null = null;

    const handleAuthMessage = (event: MessageEvent) => {
      const origin = event.origin;
      const isAllowed =
        origin === window.location.origin ||
        origin.endsWith("radiodoblec.com") ||
        origin.endsWith("vercel.app") ||
        origin.startsWith("http://localhost:") ||
        origin.startsWith("http://127.0.0.1:");

      if (!isAllowed) return;

      if (event.data?.type === "SUPABASE_AUTH_SUCCESS" && event.data?.session) {
        const session = event.data.session;
        if (supabase) {
          supabase.auth.setSession({
            access_token: session.access_token,
            refresh_token: session.refresh_token,
          });
        }
      }
    };
    window.addEventListener("message", handleAuthMessage);

    const syncUserSession = async (session: Session | null) => {
      authenticatedUserIdRef.current = session?.user.id ?? null;
      if (session && session.user) {
        setIsAuthenticated(true);
        if (typeof window !== "undefined" && session.provider_token) {
          sessionStorage.setItem("google_provider_token", session.provider_token);
          localStorage.setItem("google_provider_token", session.provider_token);
        }
        const meta = session.user.user_metadata || {};
        const fallbackName = meta.full_name || session.user.email?.split("@")[0] || "Oyente";
        const fallbackAvatar = meta.avatar_url || `https://api.dicebear.com/7.x/bottts/png?seed=${fallbackName}`;

        let dbRole = "OYENTE";
        let dbName = fallbackName;
        let dbAvatar = fallbackAvatar;

        if (supabase) {
          try {
            const { data, error } = await supabase
              .from("profiles")
              .select("role, username, full_name, avatar_url, puntos_c")
              .eq("id", session.user.id)
              .single();

            if (!error && data) {
              if (data.role) dbRole = data.role;
              if (data.full_name || data.username) dbName = data.full_name || data.username;
              if (data.avatar_url) dbAvatar = data.avatar_url;
              if (data.puntos_c !== undefined && data.puntos_c !== null) {
                setPuntosC(data.puntos_c);
              }
            }
          } catch (e) {
            console.error("Error reading profile data from Supabase:", e);
          }
        }

        setUserProfile((prev) => {
          const updated = {
            ...prev,
            id: session.user.id,
            name: dbName.toUpperCase(),
            avatarUrl: dbAvatar,
            role: dbRole,
          };
          if (typeof window !== "undefined") {
            localStorage.setItem("user_profile", JSON.stringify(updated));
          }
          return updated;
        });
      } else {
        setIsAuthenticated(false);
        setUserProfile({
          name: "PETER ARKWALL",
          role: "RADIO EXPLORER / VINYL JUNKIE",
          avatarUrl: DEFAULT_AVATAR,
          stashHours: 124,
          followersCount: "1.2K",
        });
        if (typeof window !== "undefined") {
          localStorage.removeItem("user_profile");
          sessionStorage.removeItem("google_provider_token");
          localStorage.removeItem("google_provider_token");
        }
      }
    };

    if (supabase) {
      const client = supabase;
      client.auth.getSession().then(({ data: { session } }) => {
        syncUserSession(session);
      });

      const { data } = client.auth.onAuthStateChange((event, session) => {
        if (event === "SIGNED_IN" || event === "INITIAL_SESSION" || event === "TOKEN_REFRESHED" || event === "USER_UPDATED") {
          syncUserSession(session);
        } else if (event === "SIGNED_OUT") {
          syncUserSession(null);
        }
      });
      subscription = data.subscription;
    }

    return () => {
      if (subscription) {
        subscription.unsubscribe();
      }
      window.removeEventListener("message", handleAuthMessage);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Implementación de reproducción de audio
  // Implementación de reproducción de audio optimizada con HLS.js + Fallback nativo
  const playUrl = useCallback((url: string) => {
    if (!audioRef.current) return;

    audioStore.setState({ currentTime: 0, progress: 0 });
    audioRef.current.muted = isMuted;

    // Destruir instancia previa de HLS si existía para liberar memoria y workers
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    const isHlsStream = url.includes(".m3u8") || url === DEFAULT_STREAM;

    if (isHlsStream) {
      const hlsSource = url.includes(".m3u8") ? url : HLS_URL;

      if (Hls.isSupported()) {
        // Para Chrome, Android, Firefox, Edge: HLS ligero (~49KB cada 4s) con caché en Cloudflare
        const hls = new Hls({
          enableWorker: true,
          lowLatencyMode: true,
          backBufferLength: 60,
        });

        hlsRef.current = hls;
        hls.loadSource(hlsSource);
        hls.attachMedia(audioRef.current);

        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          if (audioRef.current) {
            audioRef.current.muted = isMuted;
            audioRef.current.play().catch((err) => console.warn("Playback error on MANIFEST_PARSED:", err));
            setIsPlaying(true);
          }
        });

        let networkRetries = 0;
        hls.on(Hls.Events.ERROR, (_event, data) => {
          if (data.fatal) {
            console.warn("[HLS] Error fatal detectado:", data.type);
            switch (data.type) {
              case Hls.ErrorTypes.NETWORK_ERROR:
                networkRetries++;
                if (networkRetries <= 2) {
                  console.warn(`[HLS] Reintento de red (${networkRetries}/2)...`);
                  hls.startLoad();
                } else {
                  console.warn("[HLS] Múltiples fallos de red en HLS, conmutando de inmediato a Fallback AAC...");
                  hls.destroy();
                  hlsRef.current = null;
                  if (audioRef.current) {
                    audioRef.current.src = DEFAULT_FALLBACK_STREAM;
                    audioRef.current.muted = isMuted;
                    audioRef.current.play().catch((e) => console.warn("Fallback play error:", e));
                    setIsPlaying(true);
                  }
                }
                break;
              case Hls.ErrorTypes.MEDIA_ERROR:
                console.warn("[HLS] Recuperando error de decodificación...");
                hls.recoverMediaError();
                break;
              default:
                console.warn("[HLS] Error irrecuperable en HLS, activando fallback tradicional...");
                hls.destroy();
                hlsRef.current = null;
                if (audioRef.current) {
                  audioRef.current.src = DEFAULT_FALLBACK_STREAM;
                  audioRef.current.muted = isMuted;
                  audioRef.current.play().catch((e) => console.warn("Fallback play error:", e));
                  setIsPlaying(true);
                }
                break;
            }
          }
        });
      } else if (audioRef.current.canPlayType("application/vnd.apple.mpegurl")) {
        // Para Safari en iPhone / Mac / iPad (soporte nativo HLS de Apple)
        audioRef.current.src = hlsSource;
        audioRef.current.muted = isMuted;
        audioRef.current.play().catch((err) => console.warn("Safari native HLS playback error:", err));
        setIsPlaying(true);
      } else {
        // Fallback tradicional en navegadores antiguos sin soporte HLS
        audioRef.current.src = DEFAULT_FALLBACK_STREAM;
        audioRef.current.muted = isMuted;
        audioRef.current.play().catch((err) => console.warn("Legacy fallback playback error:", err));
        setIsPlaying(true);
      }
    } else {
      // Audio estándar para canciones VIP a la carta / grabaciones
      audioRef.current.src = url;
      audioRef.current.load();
      audioRef.current.muted = isMuted;
      audioRef.current.play().catch((err) => console.warn("Standard audio playback error:", err));
      setIsPlaying(true);
    }
  }, [isMuted]);

  const playLiveStream = useCallback(() => {
    const state = audioStore.getState();
    const track: CurrentTrack = {
      title: state.liveSongTitle || "RADIO DOBLE C",
      album: state.liveAlbum || state.liveShowName || "RADIO DOBLE C ONLINE",
      artist: state.liveArtist || "Capitán Doble C",
      imageUrl: state.liveImageUrl || "/RADIO.png",
      streamUrl: DEFAULT_STREAM,
      isLive: true,
    };
    setCurrentTrack(track);
    liveTickerRef.current = 1;
    audioStore.setState({ totalTime: 1, currentTime: 0, progress: 1.0 });
    playUrl(track.streamUrl);
  }, [playUrl]);

  // Al terminar una canción: reproducir siguiente tema de la Rockola VIP o volver a la radio en vivo
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleEnded = () => {
      if (vipQueueRef.current.length > 0) {
        const nextVip = vipQueueRef.current[0];
        setVipQueue((prev) => prev.slice(1));
        setActiveVipSong(nextVip);

        const track: CurrentTrack = {
          title: nextVip.title,
          artist: nextVip.artist,
          album: nextVip.dedication ? `⭐ DEDICADO: "${nextVip.dedication}"` : "⭐ ROCKOLA VIP DOBLE C",
          imageUrl: nextVip.coverUrl || "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=500&auto=format&fit=crop",
          streamUrl: nextVip.audioUrl,
          isLive: false,
          isVipSong: true,
          vipRequester: nextVip.requestedBy,
          dedication: nextVip.dedication,
        };
        setCurrentTrack(track);
        playUrl(track.streamUrl);

        audioStore.getState().sendChatMessage(
          `⭐ ¡AL AIRE EN LA ROCKOLA VIP! ${nextVip.requestedBy} puso: "${nextVip.title} - ${nextVip.artist}"${nextVip.dedication ? ` (Dedicatoria: "${nextVip.dedication}")` : ""} 🎶📻`
        );
        return;
      }

      setActiveVipSong(null);
      if (!currentTrack.isLive) {
        playLiveStream();
      }
    };

    audio.addEventListener("ended", handleEnded);
    return () => {
      audio.removeEventListener("ended", handleEnded);
    };
  }, [currentTrack.isLive, playLiveStream, playUrl]);

  const requestVipSong = useCallback(
    (
      req: Omit<VipSongRequest, "id" | "status" | "createdAt">,
      playImmediately: boolean = true
    ): boolean => {
      const newReq: VipSongRequest = {
        ...req,
        id: "vip-song-" + Date.now(),
        status: playImmediately ? "playing" : "queued",
        createdAt: new Date().toISOString(),
      };

      if (playImmediately) {
        setActiveVipSong(newReq);
        const track: CurrentTrack = {
          title: req.title,
          artist: req.artist,
          album: req.dedication ? `⭐ DEDICADO: "${req.dedication}"` : "⭐ ROCKOLA VIP DOBLE C",
          imageUrl: req.coverUrl || "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=500&auto=format&fit=crop",
          streamUrl: req.audioUrl,
          isLive: false,
          isVipSong: true,
          vipRequester: req.requestedBy,
          dedication: req.dedication,
        };
        setCurrentTrack(track);
        playUrl(track.streamUrl);

        audioStore.getState().sendChatMessage(
          `⭐ ¡AL AIRE AHORA EN LA ROCKOLA VIP! ${req.requestedBy} puso: "${req.title} - ${req.artist}"${
            req.dedication ? ` (Dedicatoria: "${req.dedication}")` : ""
          } 🎶📻`
        );
      } else {
        setVipQueue((prev) => [...prev, newReq]);
        audioStore.getState().sendChatMessage(
          `⭐ ${req.requestedBy} encoló en la Rockola VIP: "${req.title} - ${req.artist}". ¡Sonará al terminar el tema actual! ⚡`
        );
      }
      return true;
    },
    [playUrl]
  );

  const skipToNextVipSong = useCallback(() => {
    if (vipQueueRef.current.length > 0) {
      const nextVip = vipQueueRef.current[0];
      setVipQueue((prev) => prev.slice(1));
      setActiveVipSong(nextVip);

      const track: CurrentTrack = {
        title: nextVip.title,
        artist: nextVip.artist,
        album: nextVip.dedication ? `⭐ DEDICADO: "${nextVip.dedication}"` : "⭐ ROCKOLA VIP DOBLE C",
        imageUrl: nextVip.coverUrl || "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=500&auto=format&fit=crop",
        streamUrl: nextVip.audioUrl,
        isLive: false,
        isVipSong: true,
        vipRequester: nextVip.requestedBy,
        dedication: nextVip.dedication,
      };
      setCurrentTrack(track);
      playUrl(track.streamUrl);

      audioStore.getState().sendChatMessage(
        `⭐ ¡AL AIRE EN LA ROCKOLA VIP! ${nextVip.requestedBy} puso: "${nextVip.title} - ${nextVip.artist}"${nextVip.dedication ? ` (Dedicatoria: "${nextVip.dedication}")` : ""} 🎶📻`
      );
    }
  }, [playUrl]);

  // Controles del reproductor (Opción 2: Reconexión Live Edge garantizada)
  const togglePlayPause = useCallback(() => {
    if (!audioRef.current) return;

    if (isPlaying) {
      if (!currentTrack.isLive) {
        // Al pausar una canción o emisión a la carta, vuelve automáticamente a la radio online de AzuraCast
        playLiveStream();
        return;
      } else {
        // Al pausar la radio en vivo: detenemos descarga y limpiamos el buffer para ahorrar datos y batería
        audioRef.current.pause();
        if (hlsRef.current) {
          hlsRef.current.destroy();
          hlsRef.current = null;
        }
        audioRef.current.src = "";
      }
      setIsPlaying(false);
    } else {
      if (currentTrack.isLive) {
        // Al despausar la radio en vivo: reconectamos de inmediato al momento exacto en vivo sin buffer viejo
        playUrl(currentTrack.streamUrl);
      } else {
        if (!audioRef.current.src || audioRef.current.src === window.location.href) {
          playUrl(currentTrack.streamUrl);
        } else {
          audioRef.current.play().catch((err) => {
            console.warn("Autoplay blocked, re-requesting stream:", err);
            playUrl(currentTrack.streamUrl);
          });
        }
      }
      setIsPlaying(true);
    }
  }, [isPlaying, currentTrack, playUrl, playLiveStream]);

  const toggleMute = useCallback(() => {
    if (!audioRef.current) return;
    const nextMute = !isMuted;
    setIsMuted(nextMute);
    audioRef.current.muted = !isPlaying ? true : nextMute;
  }, [isMuted, isPlaying]);

  const changeVolume = useCallback((v: number) => {
    if (!audioRef.current) return;
    const cleanV = Math.max(0, Math.min(1, v));
    setVolume(cleanV);
    audioRef.current.volume = cleanV;
    if (cleanV > 0 && isMuted) {
      setIsMuted(false);
      if (isPlaying) {
        audioRef.current.muted = false;
      }
    }
  }, [isMuted, isPlaying]);

  const seekToProgress = useCallback((prg: number) => {
    if (!audioRef.current) return;
    const dur = Math.floor(audioRef.current.duration) || liveTickerRef.current || 1;
    const target = prg * dur;
    audioStore.setState({ currentTime: Math.floor(target), progress: prg });

    if (currentTrack.isLive) {
      if (hlsRef.current) {
        audioRef.current.currentTime = target;
      }
    } else {
      audioRef.current.currentTime = target;
    }
  }, [currentTrack.isLive]);

  const seekBackMinutes = useCallback((minutes: number) => {
    if (!audioRef.current) return;
    const target = Math.max(0, audioRef.current.currentTime - minutes * 60);
    audioRef.current.currentTime = target;
    const dur = Math.floor(audioRef.current.duration) || liveTickerRef.current || 1;
    audioStore.setState({
      currentTime: Math.floor(target),
      progress: dur > 0 ? target / dur : 0,
    });
  }, []);

  const seekToLiveEdge = useCallback(() => {
    if (!audioRef.current || !currentTrack.isLive) return;
    playUrl(currentTrack.streamUrl);
    audioStore.setState({ currentTime: liveTickerRef.current, progress: 1.0 });
  }, [currentTrack.isLive, currentTrack.streamUrl, playUrl]);

  const playStation = useCallback((station: Station) => {
    // Todas las tarjetas sintonizan la misma señal: se conserva el metadato real
    // de AzuraCast y solo se recuerda qué programa eligió el oyente.
    const state = audioStore.getState();
    const track: CurrentTrack = {
      title: state.liveSongTitle || "RADIO DOBLE C",
      album: state.liveAlbum || state.liveShowName || "RADIO DOBLE C ONLINE",
      artist: state.liveArtist || "Capitán Doble C",
      imageUrl: state.liveImageUrl || "/RADIO.png",
      streamUrl: DEFAULT_STREAM,
      isLive: true,
      stationId: station.id,
    };
    setCurrentTrack(track);
    liveTickerRef.current = 1;
    audioStore.setState({ totalTime: 1, currentTime: 0, progress: 1.0 });
    playUrl(track.streamUrl);
  }, [playUrl]);

  const playSong = useCallback((song: Song) => {
    const isPremiumUser = isVip(userProfile.role);

    if (!isPremiumUser) {
      alert("⭐ Función Premium: Solo los usuarios VIP o Staff de la radio pueden elegir canciones a la carta. ¡Sigue disfrutando la señal en vivo! 📻");
      return;
    }

    const track = {
      title: song.title,
      album: song.albumName,
      artist: song.artist,
      imageUrl: song.imageUrl,
      streamUrl: song.streamUrl,
      isLive: false,
    };
    setCurrentTrack(track);
    audioStore.setState({ totalTime: song.durationSeconds, currentTime: 0, progress: 0 });
    playUrl(track.streamUrl);
  }, [userProfile.role, playUrl]);

  const playPastBroadcast = useCallback((broadcast: PastBroadcast) => {
    const isPremiumUser = isVip(userProfile.role);

    if (!isPremiumUser) {
      alert("⭐ Función Premium: Solo los usuarios VIP o Staff de la radio pueden escuchar emisiones pasadas a la carta. ¡Sigue disfrutando la señal en vivo! 📻");
      return;
    }

    const track = {
      title: broadcast.title,
      album: `Emisión del ${broadcast.date}`,
      artist: "Doble C Grabaciones",
      imageUrl: "https://images.unsplash.com/photo-1610116306796-6ebd3051c330?q=80&w=300",
      streamUrl: broadcast.audioUrl,
      isLive: false,
    };
    setCurrentTrack(track);

    const parts = broadcast.duration.split(":");
    let dur = 1800;
    try {
      if (parts.length === 3) {
        dur = parseInt(parts[0]) * 3600 + parseInt(parts[1]) * 60 + parseInt(parts[2]);
      } else if (parts.length === 2) {
        dur = parseInt(parts[0]) * 60 + parseInt(parts[1]);
      }
    } catch { }
    audioStore.setState({ totalTime: dur, currentTime: 0, progress: 0 });
    playUrl(track.streamUrl);
  }, [userProfile.role, playUrl]);

  const playRadar = useCallback(() => {
    if (stations.length > 0) {
      const rand = stations[Math.floor(Math.random() * stations.length)];
      playStation(rand);
    }
  }, [stations, playStation]);

  const skipNext = useCallback(() => {
    // En vivo no existe "siguiente canción": el botón se deshabilita en la UI
    // y esta función nunca finge un cambio de programa sobre el mismo stream.
    if (currentTrack.isLive) return;
    if (vipQueueRef.current.length > 0) {
      skipToNextVipSong();
      return;
    }
    setActiveVipSong(null);
    playLiveStream();
  }, [currentTrack.isLive, playLiveStream, skipToNextVipSong]);

  const skipPrevious = useCallback(() => {
    if (currentTrack.isLive || !audioRef.current) return;
    audioRef.current.currentTime = 0;
    audioStore.setState({ currentTime: 0, progress: 0 });
    if (audioRef.current.paused) {
      void audioRef.current.play().catch(() => playUrl(currentTrack.streamUrl));
      setIsPlaying(true);
    }
  }, [currentTrack.isLive, currentTrack.streamUrl, playUrl]);

  // Sincronizar widget de MediaSession nativo
  useMediaSession({ currentTrack, isPlaying, togglePlayPause });

  const addCurrentTrackToPlaylist = useCallback(() => {
    setPlaylistTracks((prev) => {
      const id = Date.now();
      const track = {
        id,
        title: currentTrack.title,
        artist: currentTrack.artist || "Radio Doble C Guest",
        album: currentTrack.album,
        imageUrl: currentTrack.imageUrl,
      };
      return [...prev, track];
    });
  }, [currentTrack, setPlaylistTracks]);

  const deleteTrackFromPlaylist = useCallback((id: number) => {
    setPlaylistTracks((prev) => prev.filter((t) => t.id !== id));
  }, [setPlaylistTracks]);

  const saveProfile = useCallback(
    async (name: string, bio: string, avatarUrl: string, hours: number, followers: string) => {
      const trimmedName = name.trim();
      if (!trimmedName) return;

      const upperName = trimmedName.toUpperCase();
      const updatedProfile: UserProfile = {
        name: upperName,
        role: userProfile.role, // Seguridad: el rol real se preserva y no puede autoelevarse
        bio: bio.trim(),
        avatarUrl,
        stashHours: hours,
        followersCount: followers,
      };

      setUserProfile(updatedProfile);
      if (typeof window !== "undefined") {
        localStorage.setItem("user_profile", JSON.stringify(updatedProfile));
      }

      if (supabase) {
        try {
          const { data: { session } } = await supabase.auth.getSession();
          if (session?.user) {
            // 1. Update Supabase Auth user_metadata
            await supabase.auth.updateUser({
              data: { full_name: trimmedName },
            });

            // 2. Update Supabase public.profiles table (Seguridad: role NO es editable por el usuario)
            const updatePayload = {
              full_name: trimmedName,
              username: trimmedName.toLowerCase().replace(/\s+/g, "_"),
              avatar_url: avatarUrl,
              updated_at: new Date().toISOString(),
            };

            const { error: profileError } = await supabase
              .from("profiles")
              .update(updatePayload)
              .eq("id", session.user.id);

            if (profileError) {
              console.error("Error al actualizar la tabla profiles en Supabase:", profileError);
            }

          }
        } catch (err) {
          console.error("Error al guardar el perfil en Supabase:", err);
        }
      }
    },
    [userProfile.role, setUserProfile]
  );

  const addAlbum = useCallback((name: string, artist: string, releaseYear: string, genre: string, imageUrl: string) => {
    const newAlbum: Album = {
      id: `album-${Date.now()}`,
      name,
      artist,
      releaseYear,
      genre,
      imageUrl: imageUrl || "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300&q=80",
    };
    setAlbums((prev) => [...prev, newAlbum]);
  }, [setAlbums]);

  const updateUserRole = useCallback((newRole: string) => {
    if (process.env.NODE_ENV !== "development") {
      console.warn("🛡️ No puedes cambiar tu rol en producción.");
      return;
    }
    setUserProfile((prev) => ({ ...prev, role: newRole }));
  }, [setUserProfile]);

  const addPuntosC = useCallback((pts: number) => {
    setPuntosC((prev) => (prev || 0) + pts);
  }, [setPuntosC]);

  const consumePuntosC = useCallback((pts: number) => {
    const normRole = (userProfile.role || "").toUpperCase();
    if (normRole.includes("ADMIN")) {
      return true; // Administradores tienen acceso ilimitado
    }
    if ((puntosC || 0) >= pts) {
      setPuntosC((prev) => Math.max(0, (prev || 0) - pts));
      if (supabase && isAuthenticated) {
        Promise.resolve(supabase.rpc("consume_c_coins", { pts }))
          .then(({ data: res }) => {
            if (res && typeof res === "object" && "coins" in res && typeof (res as Record<string, unknown>).coins === "number") {
              setPuntosC((res as Record<string, unknown>).coins as number);
            }
          })
          .catch((err) => console.warn("[ANTI-CHEAT] Error al sincronizar consumo en BD:", err));
      }
      return true;
    }
    return false;
  }, [puntosC, setPuntosC, userProfile.role, isAuthenticated]);

  const selectTheme = useCallback((themeName: string) => {
    setActiveTheme(themeName);
  }, [setActiveTheme]);

  const signOut = useCallback(async () => {
    if (typeof window !== "undefined") {
      sessionStorage.removeItem("google_provider_token");
      localStorage.removeItem("google_provider_token");
    }
    if (supabase) {
      await supabase.auth.signOut();
    }
  }, []);

  const signInWithGoogle = useCallback(async () => {
    if (supabase) {
      const client = supabase;
      const { data, error } = await client.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: window.location.origin,
          skipBrowserRedirect: true,
          scopes: "https://www.googleapis.com/auth/youtube.readonly",
          queryParams: {
            access_type: "offline",
            prompt: "consent",
          },
        },
      });

      if (error) {
        console.error("Auth error:", error);
        alert("Error al iniciar sesión con Google");
        return;
      }

      if (data?.url) {
        const width = 500;
        const height = 600;
        const left = window.screenX + (window.outerWidth - width) / 2;
        const top = window.screenY + (window.outerHeight - height) / 2;

        const popup = window.open(
          data.url,
          "Google Sign-In - Radio Doble C",
          `width=${width},height=${height},left=${left},top=${top},status=no,menubar=no,toolbar=no`
        );

        if (!popup) {
          alert("Por favor permite las ventanas emergentes (popups) en tu navegador para iniciar sesión.");
          return;
        }

        const interval = setInterval(() => {
          if (popup.closed) {
            clearInterval(interval);
            return;
          }
          client.auth.getSession().then(({ data: { session } }) => {
            if (session) {
              if (typeof window !== "undefined" && session.provider_token) {
                sessionStorage.setItem("google_provider_token", session.provider_token);
                localStorage.setItem("google_provider_token", session.provider_token);
              }
              popup.close();
              clearInterval(interval);
            }
          });
        }, 1000);
      }
    }
  }, []);

  // 1. Acciones globales (registradas de forma estable en el store)
  useEffect(() => {
    queueMicrotask(() => {
      audioStore.setState({
        playLiveStream,
        playStation,
        playSong,
        playPastBroadcast,
        playRadar,
        togglePlayPause,
        toggleMute,
        seekToProgress,
        seekBackMinutes,
        seekToLiveEdge,
        skipNext,
        skipPrevious,
        changeVolume,
        toggleStationLike,
        toggleSongFavorite,
        addCurrentTrackToPlaylist,
        deleteTrackFromPlaylist,
        saveProfile,
        updateUserRole,
        addAlbum,
        addPuntosC,
        consumePuntosC,
        addPunkPoints: addPuntosC,
        consumePunkPoints: consumePuntosC,
        requestVipSong,
        skipToNextVipSong,
        refreshProfile,
        signOut,
        signInWithGoogle,
        selectTheme,
        setIsSponsorModalOpen,
        setActiveSponsorSlug,
      });
    });
  }, [
    playLiveStream,
    playStation,
    playSong,
    playPastBroadcast,
    playRadar,
    togglePlayPause,
    toggleMute,
    seekToProgress,
    seekBackMinutes,
    seekToLiveEdge,
    skipNext,
    skipPrevious,
    changeVolume,
    toggleStationLike,
    toggleSongFavorite,
    addCurrentTrackToPlaylist,
    deleteTrackFromPlaylist,
    saveProfile,
    updateUserRole,
    addAlbum,
    addPuntosC,
    consumePuntosC,
    requestVipSong,
    skipToNextVipSong,
    refreshProfile,
    signOut,
    signInWithGoogle,
    selectTheme,
    setIsSponsorModalOpen,
    setActiveSponsorSlug,
  ]);

  // 2. Estado de reproducción de audio
  useEffect(() => {
    queueMicrotask(() => {
      audioStore.setState({
        isPlaying,
        volume,
        isMuted,
      });
    });
  }, [isPlaying, volume, isMuted]);


  // 5. Usuario, sesión y puntos
  useEffect(() => {
    queueMicrotask(() => {
      audioStore.setState({
        isAuthenticated,
        userProfile,
        puntosC,
        punkPoints: puntosC,
        listenedSeconds,
      });
    });
  }, [isAuthenticated, userProfile, puntosC, listenedSeconds]);

  // 6. Colecciones y cola VIP
  useEffect(() => {
    queueMicrotask(() => {
      audioStore.setState({
        stations,
        programs,
        pastBroadcasts,
        songs,
        albums,
        playlistTracks,
        vipQueue,
        activeVipSong,
      });
    });
  }, [stations, programs, pastBroadcasts, songs, albums, playlistTracks, vipQueue, activeVipSong]);

  // 7. Configuración de tema y auspiciadores
  useEffect(() => {
    queueMicrotask(() => {
      audioStore.setState({
        activeTheme,
        isSponsorModalOpen,
        activeSponsorSlug,
      });
    });
  }, [activeTheme, isSponsorModalOpen, activeSponsorSlug]);

  return <>{children}</>;
};
