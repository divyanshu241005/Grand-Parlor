import { useEffect, useState } from 'react';
import { Globe2, Wifi, WifiOff, Cpu, X } from 'lucide-react';
import { GAME_CATALOG, GAME_BY_ID, type GameId } from '../games/catalog';
import type { LobbyStats } from '../hooks/useMultiplayer';
import { GameThumbnail } from './GameThumbnails';

interface OnlineLobbyProps {
  connected: boolean;
  stats: LobbyStats;
  queuedGame: GameId | null;
  playerName: string;
  onJoinQueue: (gameId: GameId) => void;
  onLeaveQueue: () => void;
  onPlayOffline: (gameId: GameId) => void;
}

export function OnlineLobby({
  connected,
  stats,
  queuedGame,
  playerName,
  onJoinQueue,
  onLeaveQueue,
  onPlayOffline,
}: OnlineLobbyProps) {
  const [waitSec, setWaitSec] = useState(0);

  useEffect(() => {
    if (!queuedGame) {
      setWaitSec(0);
      return;
    }
    const id = window.setInterval(() => setWaitSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [queuedGame]);

  return (
    <section className="max-w-6xl mx-auto py-4 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[#2C333D]">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#F5F1E8] tracking-tight">
            Online Matchmaking Lobby
          </h1>
          <p className="mt-1.5 text-sm text-[#A8B0BA]">
            Pair with a random online player over real-time WebSockets as <span className="text-[#F5F1E8] font-medium">{playerName}</span>, or jump straight into offline play against the computer.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-xs text-[#A8B0BA] font-mono tabular-nums">
          <span className="inline-flex items-center gap-1.5">
            {connected ? (
              <Wifi className="w-4 h-4 text-[#3E8E68]" />
            ) : (
              <WifiOff className="w-4 h-4 text-[#E07A5F]" />
            )}
            {connected ? 'Live Server Connected' : 'Reconnecting...'}
          </span>
          <span aria-hidden="true">·</span>
          <span>{stats.onlinePlayers} online now</span>
          <span aria-hidden="true">·</span>
          <span>{stats.activeMatches} active tables</span>
        </div>
      </div>

      {queuedGame && (
        <div
          role="status"
          className="bg-[#1B2A23] border border-[#3E8E68]/60 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="space-y-1">
            <p className="text-base font-semibold text-[#F5F1E8]">
              Searching for a random opponent in {GAME_BY_ID[queuedGame].name}
            </p>
            <p className="text-xs text-[#B7D4C3] font-mono tabular-nums">
              In live queue · Elapsed {waitSec}s · Open this app in another tab or device to match immediately.
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                const g = queuedGame;
                onLeaveQueue();
                onPlayOffline(g);
              }}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#D4A359] text-[#16191D] text-xs font-semibold hover:bg-[#E0B572] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Cpu className="w-4 h-4" />
              Play Offline AI Instead
            </button>
            <button
              type="button"
              onClick={onLeaveQueue}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[#2C333D] bg-[#16191D] text-xs font-medium text-[#E5E0D5] hover:text-white inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <X className="w-4 h-4" />
              Cancel Search
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {GAME_CATALOG.map((game) => {
          const waiting = stats.queueCounts[game.id] ?? 0;
          const isQueuedHere = queuedGame === game.id;
          return (
            <div
              key={game.id}
              className="bg-[#1D2127] border border-[#2C333D] rounded-2xl p-4 flex flex-col justify-between gap-4"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-20 h-14 rounded-xl overflow-hidden border border-[#2C333D] shrink-0">
                  <GameThumbnail gameId={game.id} />
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-base font-semibold text-[#F5F1E8] truncate">
                    {game.name}
                  </h2>
                  <p className="text-xs text-[#8D96A3] mt-0.5 truncate">
                    {game.onlineLabel} · {waiting > 0 ? `${waiting} waiting` : 'Open queue'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!connected}
                  onClick={() => (isQueuedHere ? onLeaveQueue() : onJoinQueue(game.id))}
                  className={`flex-1 min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                    isQueuedHere
                      ? 'bg-[#6F2320] text-[#FADBD8] hover:bg-[#8C2F2B]'
                      : 'bg-[#D4A359] text-[#16191D] hover:bg-[#E0B572] disabled:opacity-50'
                  }`}
                >
                  <Globe2 className="w-3.5 h-3.5" />
                  {isQueuedHere ? 'Leave Queue' : 'Find Random Match'}
                </button>
                <button
                  type="button"
                  onClick={() => onPlayOffline(game.id)}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#2C333D] bg-[#16191D] text-xs font-medium text-[#E5E0D5] hover:border-[#D4A359] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <Cpu className="w-3.5 h-3.5" />
                  Offline
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
