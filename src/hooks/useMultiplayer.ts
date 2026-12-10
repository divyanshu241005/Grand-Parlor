import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameId } from '../games/catalog';

export interface LobbyStats {
  onlinePlayers: number;
  activeMatches: number;
  queueCounts: Record<string, number>;
}

export interface OnlineMatchSession {
  roomId: string;
  gameId: GameId;
  slot: 1 | 2;
  opponentName: string;
  opponentLeftMessage?: string;
}

export function useMultiplayer(
  playerName: string,
  onMatchFound?: (match: OnlineMatchSession) => void,
  onRemoteState?: (payload: { roomId: string; gameId: GameId; state: unknown }) => void
) {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectRef = useRef<number | null>(null);
  const onMatchFoundRef = useRef(onMatchFound);
  const onRemoteStateRef = useRef(onRemoteState);
  onMatchFoundRef.current = onMatchFound;
  onRemoteStateRef.current = onRemoteState;

  const [connected, setConnected] = useState(false);
  const [stats, setStats] = useState<LobbyStats>({
    onlinePlayers: 0,
    activeMatches: 0,
    queueCounts: {},
  });
  const [queuedGame, setQueuedGame] = useState<GameId | null>(null);
  const [activeMatch, setActiveMatch] = useState<OnlineMatchSession | null>(null);

  const send = useCallback((payload: unknown) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }, []);

  useEffect(() => {
    let disposed = false;

    const connect = () => {
      if (disposed) return;
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${proto}//${window.location.host}/ws`;
      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => {
        if (disposed) return;
        setConnected(true);
        ws.send(JSON.stringify({ type: 'player:identify', playerName }));
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(String(event.data));
          if (msg.type === 'lobby:stats') {
            setStats({
              onlinePlayers: msg.onlinePlayers ?? 0,
              activeMatches: msg.activeMatches ?? 0,
              queueCounts: msg.queueCounts ?? {},
            });
          } else if (msg.type === 'queue:waiting') {
            setQueuedGame(msg.gameId as GameId);
          } else if (msg.type === 'queue:left') {
            setQueuedGame(null);
          } else if (msg.type === 'match:found') {
            setQueuedGame(null);
            const session: OnlineMatchSession = {
              roomId: msg.roomId,
              gameId: msg.gameId as GameId,
              slot: msg.slot as 1 | 2,
              opponentName: msg.opponentName,
            };
            setActiveMatch(session);
            onMatchFoundRef.current?.(session);
          } else if (msg.type === 'match:state') {
            onRemoteStateRef.current?.({
              roomId: msg.roomId,
              gameId: msg.gameId as GameId,
              state: msg.state,
            });
          } else if (msg.type === 'match:opponent_left') {
            setActiveMatch((prev) =>
              prev && prev.roomId === msg.roomId
                ? { ...prev, opponentLeftMessage: msg.message || 'Opponent disconnected.' }
                : prev
            );
          }
        } catch {
          // ignore malformed messages
        }
      };

      ws.onclose = () => {
        if (disposed) return;
        setConnected(false);
        setQueuedGame(null);
        reconnectRef.current = window.setTimeout(connect, 2500);
      };
    };

    connect();
    return () => {
      disposed = true;
      if (reconnectRef.current) window.clearTimeout(reconnectRef.current);
      wsRef.current?.close();
    };
  }, []);

  useEffect(() => {
    if (connected) {
      send({ type: 'player:identify', playerName });
    }
  }, [connected, playerName, send]);

  const joinQueue = useCallback(
    (gameId: GameId) => {
      send({ type: 'queue:join', gameId, playerName });
    },
    [playerName, send]
  );

  const leaveQueue = useCallback(() => {
    send({ type: 'queue:leave' });
    setQueuedGame(null);
  }, [send]);

  const syncMatchState = useCallback(
    (state: unknown) => {
      send({ type: 'match:sync', state });
    },
    [send]
  );

  const leaveMatch = useCallback(() => {
    send({ type: 'match:leave' });
    setActiveMatch(null);
  }, [send]);

  return {
    connected,
    stats,
    queuedGame,
    activeMatch,
    joinQueue,
    leaveQueue,
    syncMatchState,
    leaveMatch,
  };
}
