'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || '';
const POLL_INTERVAL_MS = 5 * 60 * 1000; // 5분

export interface AiUsageLimit {
  type: string;
  used_pct: number;
  window?: string | null;
  reset_at?: string | null;
  reset_after_h?: number | null;
}

export interface AiUsageCredits {
  has: boolean;
  balance: string;
  used_pct?: number | null;
  unlimited: boolean;
}

export interface AiUsageProvider {
  id: string;
  provider: string;
  enabled: boolean;
  plan?: string | null;
  tier?: string | null;
  limits: AiUsageLimit[];
  credits?: AiUsageCredits | null;
  error?: string | null;
}

export interface AiUsageSnapshot {
  last_updated: string | null;
  is_refreshing: boolean;
  providers: AiUsageProvider[];
}

interface UseAiUsageReturn {
  data: AiUsageSnapshot | null;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

export function useAiUsage(): UseAiUsageReturn {
  const [data, setData] = useState<AiUsageSnapshot | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const mountedRef = useRef(true);

  const fetchSnapshot = useCallback(async (force: boolean): Promise<void> => {
    const url = `${API_BASE}/api/ai-usage${force ? '/refresh' : ''}`;
    try {
      const res = await fetch(url, { method: force ? 'POST' : 'GET' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as AiUsageSnapshot;
      if (!mountedRef.current) return;
      setData(json);
      setError(null);
    } catch (e) {
      if (!mountedRef.current) return;
      setError(e instanceof Error ? e.message : String(e));
    }
  }, []);

  const refresh = useCallback(async (): Promise<void> => {
    setRefreshing(true);
    try {
      await fetchSnapshot(true);
    } finally {
      if (mountedRef.current) setRefreshing(false);
    }
  }, [fetchSnapshot]);

  useEffect(() => {
    mountedRef.current = true;
    (async () => {
      await fetchSnapshot(false);
      if (mountedRef.current) setLoading(false);
    })();
    const id = setInterval(() => {
      void fetchSnapshot(false);
    }, POLL_INTERVAL_MS);
    return () => {
      mountedRef.current = false;
      clearInterval(id);
    };
  }, [fetchSnapshot]);

  return { data, loading, refreshing, error, refresh };
}
