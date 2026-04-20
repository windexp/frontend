'use client';

import { useEffect, useRef, useState } from 'react';

export interface ProcessInfo {
  pid: number;
  name: string;
  cmdline: string;
  cpu_percent: number;
  mem_rss: number;
  read_bytes: number;
  write_bytes: number;
}

export interface CpuMetrics {
  total: number;
  per_core: number[];
  temp: number | null;
  load_1m: number;
  load_5m: number;
  load_15m: number;
}

export interface MemoryMetrics {
  percent: number;
  used_gb: number;
  total_gb: number;
  swap_percent: number;
}

export interface DiskMetrics {
  read_bps: number;
  write_bps: number;
}

export interface NetworkMetrics {
  rx_bps: number;
  tx_bps: number;
  rx_total: number;
  tx_total: number;
}

export interface MetricsData {
  timestamp: string;
  cpu: CpuMetrics;
  memory: MemoryMetrics;
  disk: DiskMetrics;
  network: NetworkMetrics;
  top_processes: ProcessInfo[];
}

export interface HistoryPoint {
  timestamp: string;
  cpu: number;
  memory: number;
}

type ConnectionStatus = 'connecting' | 'connected' | 'disconnected' | 'error';

interface WsMessage {
  type: string;
  timestamp: string;
  data: MetricsData;
  history?: HistoryPoint[];
}

interface UseMetricsSocketReturn {
  metrics: MetricsData | null;
  history: HistoryPoint[];
  status: ConnectionStatus;
}

const DEFAULT_URL =
  process.env.NEXT_PUBLIC_WS_URL ||
  (typeof window !== 'undefined'
    ? `${window.location.protocol === 'https:' ? 'wss' : 'ws'}://${window.location.host}/ws`
    : 'ws://localhost:8901/ws');

const MAX_BACKOFF_MS = 30_000;
const INITIAL_BACKOFF_MS = 1_000;

export function useMetricsSocket(url?: string): UseMetricsSocketReturn {
  const wsUrl = url ?? DEFAULT_URL;
  const [metrics, setMetrics] = useState<MetricsData | null>(null);
  const [history, setHistory] = useState<HistoryPoint[]>([]);
  const [status, setStatus] = useState<ConnectionStatus>('connecting');

  const wsRef = useRef<WebSocket | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const backoffRef = useRef<number>(INITIAL_BACKOFF_MS);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;

    function connect(): void {
      if (!mountedRef.current) return;
      setStatus('connecting');

      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        if (!mountedRef.current) return;
        backoffRef.current = INITIAL_BACKOFF_MS;
        setStatus('connected');
      };

      ws.onmessage = (event: MessageEvent<string>) => {
        if (!mountedRef.current) return;
        try {
          const msg = JSON.parse(event.data) as WsMessage;
          if (msg.type === 'metrics') {
            setMetrics(msg.data);
            if (msg.history && msg.history.length > 0) {
              setHistory(msg.history);
            } else {
              setHistory((prev) => {
                const next = [
                  ...prev,
                  {
                    timestamp: msg.data.timestamp,
                    cpu: msg.data.cpu.total,
                    memory: msg.data.memory.percent,
                  },
                ];
                return next.length > 17_280 ? next.slice(next.length - 17_280) : next;
              });
            }
          }
        } catch {
          // ignore malformed messages
        }
      };

      ws.onerror = () => {
        if (!mountedRef.current) return;
        setStatus('error');
      };

      ws.onclose = () => {
        if (!mountedRef.current) return;
        setStatus('disconnected');
        const delay = backoffRef.current;
        backoffRef.current = Math.min(delay * 2, MAX_BACKOFF_MS);
        timerRef.current = setTimeout(connect, delay);
      };
    }

    connect();

    return () => {
      mountedRef.current = false;
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      if (wsRef.current) {
        wsRef.current.onclose = null;
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [wsUrl]);

  return { metrics, history, status };
}
