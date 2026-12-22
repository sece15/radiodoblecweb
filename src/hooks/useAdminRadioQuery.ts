import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  adminDeleteQueueItem,
  adminEnqueueTrack,
  adminFetchPlaylists,
  adminFetchQueue,
  adminSearchMedia,
  adminSkipNext,
  adminUploadTrack,
  adminUploadVoiceNote,
  refreshNowPlayingState,
} from "@/services/adminRadioService";
import type {
  AdminMediaPage,
  AdminPlaylistsResponse,
  AdminQueueItem,
  AdminUploadResponse,
  AdminUploadTrackInput,
  AdminVoiceNoteInput,
  AdminVoiceNoteResponse,
} from "@/types/adminRadio";

export const ADMIN_PLAYLISTS_QUERY_KEY = ["admin_radio", "playlists"] as const;
export const ADMIN_MEDIA_QUERY_KEY = ["admin_radio", "media"] as const;
export const ADMIN_QUEUE_QUERY_KEY = ["admin_radio", "queue"] as const;
export const ADMIN_MEDIA_PAGE_SIZE = 50;

interface AdminMediaPageParam {
  offset: number;
  limit: number;
}

export function useAdminPlaylists(enabled: boolean) {
  return useQuery<AdminPlaylistsResponse>({
    queryKey: ADMIN_PLAYLISTS_QUERY_KEY,
    queryFn: adminFetchPlaylists,
    enabled,
    staleTime: 1000 * 60 * 5,
    retry: 1,
  });
}

/**
 * Biblioteca por bloques de 50 desde el servidor. Búsqueda y playlist también
 * se filtran en el servidor, así el navegador nunca recibe todo el catálogo.
 * Si una versión antigua del resolver ignorara `offset` y repitiera el primer
 * bloque, el siguiente pedido crece el `limit` como respaldo automático.
 */
export function useAdminMediaCatalog(
  enabled: boolean,
  searchQuery: string,
  playlistId: number | null
) {
  const q = searchQuery.trim();
  return useInfiniteQuery<AdminMediaPage, Error, { pages: AdminMediaPage[]; pageParams: AdminMediaPageParam[] }, readonly unknown[], AdminMediaPageParam>({
    queryKey: [...ADMIN_MEDIA_QUERY_KEY, "blocks", q.toLowerCase(), playlistId],
    enabled,
    staleTime: 1000 * 60 * 5,
    retry: 1,
    initialPageParam: { offset: 0, limit: ADMIN_MEDIA_PAGE_SIZE },
    queryFn: async ({ pageParam }) => {
      const data = await adminSearchMedia(q, playlistId, pageParam.limit, pageParam.offset);
      return {
        ...data,
        tracks: Array.isArray(data.tracks) ? data.tracks : [],
        requestedOffset: pageParam.offset,
        requestedLimit: pageParam.limit,
      };
    },
    getNextPageParam: (lastPage, allPages) => {
      const uniqueIds = new Set<string>();
      for (const page of allPages) {
        for (const track of page.tracks) uniqueIds.add(String(track.id));
      }
      const loadedUnique = uniqueIds.size;
      const total = typeof lastPage.total === "number" ? lastPage.total : loadedUnique;
      if (loadedUnique >= total || lastPage.tracks.length === 0) return undefined;

      // Respaldo: el servidor repitió canciones ya cargadas (no honró offset).
      // Se pide desde el inicio con un límite mayor para avanzar igualmente.
      const previousIds = new Set<string>();
      for (const page of allPages.slice(0, -1)) {
        for (const track of page.tracks) previousIds.add(String(track.id));
      }
      const repeatedWholePage =
        lastPage.requestedOffset > 0 &&
        lastPage.tracks.every((track) => previousIds.has(String(track.id)));
      if (repeatedWholePage) {
        return { offset: 0, limit: loadedUnique + ADMIN_MEDIA_PAGE_SIZE };
      }

      if (lastPage.requestedOffset === 0 && lastPage.requestedLimit > ADMIN_MEDIA_PAGE_SIZE) {
        return { offset: 0, limit: lastPage.requestedLimit + ADMIN_MEDIA_PAGE_SIZE };
      }

      const nextOffset =
        typeof lastPage.next_offset === "number"
          ? lastPage.next_offset
          : lastPage.requestedOffset + lastPage.tracks.length;
      return { offset: nextOffset, limit: ADMIN_MEDIA_PAGE_SIZE };
    },
  });
}

export function useAdminQueue(enabled: boolean) {
  return useQuery<AdminQueueItem[]>({
    queryKey: ADMIN_QUEUE_QUERY_KEY,
    queryFn: adminFetchQueue,
    enabled,
    staleTime: 1000 * 10,
    refetchInterval: enabled ? 15000 : false,
    retry: 1,
  });
}

export function useAdminSkipNext() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: adminSkipNext,
    onSuccess: async () => {
      await refreshNowPlayingState();
      void queryClient.invalidateQueries({ queryKey: ADMIN_QUEUE_QUERY_KEY });
      window.setTimeout(() => {
        void refreshNowPlayingState();
        void queryClient.invalidateQueries({ queryKey: ADMIN_QUEUE_QUERY_KEY });
      }, 1500);
    },
  });
}

export function useAdminEnqueueTrack() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (mediaId: string | number) => adminEnqueueTrack(mediaId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ADMIN_QUEUE_QUERY_KEY });
    },
  });
}

export function useAdminDeleteQueueItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (itemId: string | number) => adminDeleteQueueItem(itemId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ADMIN_QUEUE_QUERY_KEY });
    },
  });
}

export function useAdminUploadTrack() {
  const queryClient = useQueryClient();
  return useMutation<AdminUploadResponse, Error, AdminUploadTrackInput>({
    mutationFn: (input) => adminUploadTrack(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ADMIN_MEDIA_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: ADMIN_PLAYLISTS_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: ADMIN_QUEUE_QUERY_KEY });
    },
  });
}

export function useAdminVoiceNote() {
  const queryClient = useQueryClient();
  return useMutation<AdminVoiceNoteResponse, Error, AdminVoiceNoteInput>({
    mutationFn: (input) => adminUploadVoiceNote(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ADMIN_QUEUE_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: ADMIN_MEDIA_QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: ADMIN_PLAYLISTS_QUERY_KEY });
    },
  });
}
