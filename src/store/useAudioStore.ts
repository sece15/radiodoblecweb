"use client";

import { create } from "zustand";
import type { LunaGreetingsController } from "@/hooks/useLunaGreetings";
import type { Station, RadioProgram, PastBroadcast, Song, Album, VipSongRequest } from "@/types/radio";
import type { UserProfile } from "@/types/user";
import type { ChatMessage, VoiceGreeting } from "@/types/chat";
import {
  INITIAL_STATIONS,
  INITIAL_PROGRAMS,
  INITIAL_PAST_BROADCASTS,
  INITIAL_ALBUMS,
  INITIAL_SONGS,
  DEFAULT_AVATAR,
  DEFAULT_STREAM,
  DEFAULT_BANNED_WORDS,
} from "@/constants";

export interface AudioStoreState {
  // Estado de Audio
  isPlaying: boolean;
  currentTrack: {
    title: string;
    album: string;
    artist: string;
    imageUrl: string;
    streamUrl: string;
    isLive: boolean;
    stationId?: string;
    vipRequester?: string;
    dedication?: string;
    isVipSong?: boolean;
  };
  progress: number;
  currentTime: number;
  totalTime: number;
  volume: number;
  isMuted: boolean;
  listenedSeconds: number;

  // Acciones de Audio
  playLiveStream: () => void;
  playStation: (station: Station) => void;
  playSong: (song: Song) => void;
  playPastBroadcast: (broadcast: PastBroadcast) => void;
  playRadar: () => void;
  togglePlayPause: () => void;
  toggleMute: () => void;
  seekToProgress: (progress: number) => void;
  seekBackMinutes: (minutes: number) => void;
  seekToLiveEdge: () => void;
  skipNext: () => void;
  skipPrevious: () => void;
  changeVolume: (volume: number) => void;

  // Datos de la Sala
  stations: Station[];
  programs: RadioProgram[];
  pastBroadcasts: PastBroadcast[];
  songs: Song[];
  albums: Album[];
  userProfile: UserProfile;
  playlistTracks: { id: number; title: string; artist: string; album: string; imageUrl: string }[];
  chatMessages: ChatMessage[];

  // Operaciones de BD Local
  toggleStationLike: (stationId: string) => void;
  toggleSongFavorite: (songId: string) => void;
  addCurrentTrackToPlaylist: () => void;
  deleteTrackFromPlaylist: (id: number) => void;
  saveProfile: (name: string, role: string, avatarUrl: string, hours: number, followers: string) => void | Promise<void>;
  updateUserRole: (newRole: string) => void;
  addAlbum: (name: string, artist: string, releaseYear: string, genre: string, imageUrl: string) => void;

  // Moderación y Chat
  isLiveChatModeActive: boolean;
  setLiveChatModeActive: (active: boolean) => void;
  isChatConnected: boolean;
  onlineChatUsers: number;
  sendChatMessage: (text: string) => void;
  lunaGreetings: LunaGreetingsController | null;
  bannedWords: string[];
  bannedUsers: Set<string>;
  deletedMessageIds: Set<number>;
  isSlowMode: boolean;
  isEmoteOnly: boolean;
  isLinksAllowed: boolean;
  isCurrentUserBanned: boolean;
  isModPanelVisible: boolean;
  setModPanelVisible: (visible: boolean) => void;
  toggleSlowMode: () => void;
  toggleEmoteOnly: () => void;
  toggleLinksAllowed: () => void;
  addBannedWord: (word: string) => void;
  removeBannedWord: (word: string) => void;
  banUser: (username: string) => void;
  unbanUser: (username: string) => void;
  deleteMessage: (messageId: number) => void;
  clearChat: () => void;

  // Gamificación: Puntos C (C-Puntos)
  puntosC: number;
  punkPoints: number;
  addPuntosC: (pts: number) => void;
  consumePuntosC: (pts: number) => boolean;
  addPunkPoints: (pts: number) => void;
  consumePunkPoints: (pts: number) => boolean;

  // Saludos de Voz en Cabina
  pendingVoiceGreetings: VoiceGreeting[];
  submitVoiceGreeting: (audioUrl: string, durationSeconds: number, transcript?: string) => VoiceGreeting | void;
  approveVoiceGreeting: (greetingId: string) => void;
  rejectVoiceGreeting: (greetingId: string) => void;

  // Rockola VIP / Jukebox Doble C
  vipQueue: VipSongRequest[];
  activeVipSong: VipSongRequest | null;
  requestVipSong: (req: Omit<VipSongRequest, "id" | "status" | "createdAt">, playImmediately?: boolean) => boolean;
  skipToNextVipSong: () => void;

  // Autenticación y Transmisión en Vivo
  isAuthenticated: boolean;
  refreshProfile: () => Promise<number | null>;
  signOut: () => void;
  signInWithGoogle: () => void;
  isStreamerLive: boolean;
  liveShowName: string;
  liveTrackTitle: string;
  liveSongTitle: string;
  liveArtist: string;
  liveAlbum: string;
  liveImageUrl: string;
  liveStatusText: string;
  listenersCount: number;
  activeTheme: string;
  selectTheme: (themeName: string) => void;

  // Auspiciadores & Pedidos Modal
  isSponsorModalOpen: boolean;
  setIsSponsorModalOpen: (open: boolean) => void;
  activeSponsorSlug: string;
  setActiveSponsorSlug: (slug: string) => void;
}

const noop = () => {};

export const initialStoreState: AudioStoreState = {
  isSponsorModalOpen: false,
  setIsSponsorModalOpen: noop,
  activeSponsorSlug: "pizzas",
  setActiveSponsorSlug: noop,
  isPlaying: false,
  puntosC: 2,
  punkPoints: 2,
  addPuntosC: noop,
  consumePuntosC: () => true,
  addPunkPoints: noop,
  consumePunkPoints: () => true,
  pendingVoiceGreetings: [],
  submitVoiceGreeting: noop,
  approveVoiceGreeting: noop,
  rejectVoiceGreeting: noop,
  vipQueue: [],
  activeVipSong: null,
  requestVipSong: () => true,
  skipToNextVipSong: noop,
  currentTrack: {
    title: "RADIO DOBLE C",
    album: "RADIO DOBLE C ONLINE",
    artist: "Capitán Doble C",
    imageUrl: "/RADIO.png",
    streamUrl: DEFAULT_STREAM,
    isLive: true,
  },
  progress: 1.0,
  currentTime: 0,
  totalTime: 1,
  volume: 1.0,
  isMuted: false,
  listenedSeconds: 5400,

  playLiveStream: noop,
  playStation: noop,
  playSong: noop,
  playPastBroadcast: noop,
  playRadar: noop,
  togglePlayPause: noop,
  toggleMute: noop,
  seekToProgress: noop,
  seekBackMinutes: noop,
  seekToLiveEdge: noop,
  skipNext: noop,
  skipPrevious: noop,
  changeVolume: noop,

  stations: INITIAL_STATIONS,
  programs: INITIAL_PROGRAMS,
  pastBroadcasts: INITIAL_PAST_BROADCASTS,
  songs: INITIAL_SONGS,
  albums: INITIAL_ALBUMS,
  userProfile: {
    name: "PETER ARKWALL",
    role: "RADIO EXPLORER / VINYL JUNKIE",
    avatarUrl: DEFAULT_AVATAR,
    stashHours: 124,
    followersCount: "1.2K",
  },
  playlistTracks: [],
  chatMessages: [],

  toggleStationLike: noop,
  toggleSongFavorite: noop,
  addCurrentTrackToPlaylist: noop,
  deleteTrackFromPlaylist: noop,
  saveProfile: noop,
  updateUserRole: noop,
  addAlbum: noop,

  isLiveChatModeActive: false,
  setLiveChatModeActive: noop,
  isChatConnected: false,
  onlineChatUsers: 0,
  sendChatMessage: noop,
  lunaGreetings: null,
  bannedWords: DEFAULT_BANNED_WORDS,
  bannedUsers: new Set(),
  deletedMessageIds: new Set(),
  isSlowMode: false,
  isEmoteOnly: false,
  isLinksAllowed: true,
  isCurrentUserBanned: false,
  isModPanelVisible: false,
  setModPanelVisible: noop,
  toggleSlowMode: noop,
  toggleEmoteOnly: noop,
  toggleLinksAllowed: noop,
  addBannedWord: noop,
  removeBannedWord: noop,
  banUser: noop,
  unbanUser: noop,
  deleteMessage: noop,
  clearChat: noop,

  isAuthenticated: false,
  refreshProfile: async () => null,
  signOut: noop,
  signInWithGoogle: noop,
  isStreamerLive: false,
  liveShowName: "RADIO DOBLE C ONLINE",
  liveTrackTitle: "RADIO DOBLE C - SEÑAL EN VIVO",
  liveSongTitle: "RADIO DOBLE C",
  liveArtist: "Capitán Doble C",
  liveAlbum: "RADIO DOBLE C ONLINE",
  liveImageUrl: "/RADIO.png",
  liveStatusText: "ON AIR",
  listenersCount: 0,
  activeTheme: "PUNK_NEON",
  selectTheme: noop,
};

export const useAudioStore = create<AudioStoreState>(() => ({
  ...initialStoreState,
}));

export const audioStore = useAudioStore;
