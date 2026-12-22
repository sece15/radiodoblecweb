"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export interface RocolaRequest {
  id: string;
  title: string;
  artist: string;
  requester: string;
  dedication?: string;
  status: string;
  coins_paid?: number;
  created_at: string;
}

/**
 * Única fuente del ranking de la Rocola VIP (tabla vip_song_requests).
 * La usan Rocola VIP y /horarios para que nunca se contradigan.
 * isLoading es true hasta la primera respuesta: el estado vacío
 * («trono disponible») solo se muestra si la respuesta confirma 0 filas.
 */
export function useRocolaRanking(limit = 10, refreshMs = 6000) {
  const [requests, setRequests] = useState<RocolaRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const fetchRequests = async () => {
      if (!supabase) {
        if (!cancelled) setIsLoading(false);
        return;
      }
      try {
        const { data, error } = await supabase
          .from("vip_song_requests")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(limit);

        if (!cancelled && !error && data) {
          const sorted = [...(data as RocolaRequest[])].sort((a, b) => {
            const coinsA = a.coins_paid || (a.status === "interrupted_live" ? 2000 : 1000);
            const coinsB = b.coins_paid || (b.status === "interrupted_live" ? 2000 : 1000);
            if (coinsB !== coinsA) return coinsB - coinsA;
            return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
          });
          setRequests(sorted);
        }
      } catch (err) {
        console.warn("Error fetching rocola ranking:", err);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    void fetchRequests();
    const interval = setInterval(() => void fetchRequests(), refreshMs);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [limit, refreshMs]);

  return { requests, isLoading };
}
