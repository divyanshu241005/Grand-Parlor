import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  RotateCcw,
  Volume2,
  VolumeX,
  Pause,
  Play,
  Globe2,
  Cpu,
} from 'lucide-react';
import { GAME_BY_ID, type GameId } from '../games/catalog';
import { isSoundEnabled, setSoundEnabled } from '../games/sound';
import {
  ChessBoard,
  CheckersBoard,
  ReversiBoard,
  NineMensMorrisBoard,
} from './boards/ClassicStrategyBoards';
import {
  SudokuBoard,
  FourInRowBoard,
  DotsAndBoxesBoard,
  TicTacToeBoard,
} from './boards/GridPuzzleBoards';
import {
  SnakeAndLadderBoard,
  LudoBoard,
  BackgammonBoard,
  ChineseCheckersBoard,
} from './boards/DiceRaceBoards';
import { MonopolyBoard, ClueBoard } from './boards/ParlorClassicBoards';
import type { GameBoardProps } from './boards/BoardProps';

interface GameArenaProps {
  gameId: GameId;
  mode: 'offline' | 'online';
  playerSlot: 1 | 2;
  playerName: string;
  opponentName: string;
  opponentLeftMessage?: string;
  remoteState: unknown;
  onSyncState: (state: unknown) => void;
  onSwitchToOnline: () => void;
  onSwitchToOffline: () => void;
  onExit: () => void;
  onMatchRecorded: (gameId: GameId, outcome: 'win' | 'loss' | 'draw') => void;
}

export function GameArena({
  gameId,
  mode,
  playerSlot,
  playerName,
  opponentName,
  opponentLeftMessage,
  remoteState,
  onSyncState,
  onSwitchToOnline,
  onSwitchToOffline,
  onExit,
  onMatchRecorded,
}: GameArenaProps) {
  const meta = GAME_BY_ID[gameId];
  const [muted, setMuted] = useState(!isSoundEnabled());
  const [paused, setPaused] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const [result, setResult] = useState<{ outcome: 'win' | 'loss' | 'draw'; summary: string } | null>(null);

  useEffect(() => {
    document.body.dataset.state = result ? 'gameover' : paused ? 'paused' : 'playing';
    return () => {
      document.body.dataset.state = 'title';
    };
  }, [paused, result]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || (e.key.toLowerCase() === 'p' && document.activeElement?.tagName !== 'INPUT')) {
        if (!result) setPaused((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [result]);

  const handleFinish = useCallback(
    (outcome: 'win' | 'loss' | 'draw', summary: string) => {
      setResult({ outcome, summary });
      onMatchRecorded(gameId, outcome);
    },
    [gameId, onMatchRecorded]
  );

  function handleRestart() {
    setResult(null);
    setPaused(false);
    setResetKey((k) => k + 1);
  }

  function toggleAudio() {
    const nextMuted = !muted;
    setMuted(nextMuted);
    setSoundEnabled(!nextMuted);
  }

  const sharedProps: GameBoardProps = {
    mode,
    playerSlot,
    playerName,
    opponentName,
    remoteState,
    onSyncState,
    onFinish: handleFinish,
    resetKey,
  };

  const renderBoard = () => {
    switch (gameId) {
      case 'chess':
        return <ChessBoard {...sharedProps} />;
      case 'checkers':
        return <CheckersBoard {...sharedProps} />;
      case 'reversi':
        return <ReversiBoard {...sharedProps} />;
      case 'nine_mens_morris':
        return <NineMensMorrisBoard {...sharedProps} />;
      case 'sudoku':
        return <SudokuBoard {...sharedProps} />;
      case 'four_in_row':
        return <FourInRowBoard {...sharedProps} />;
      case 'dots_and_boxes':
        return <DotsAndBoxesBoard {...sharedProps} />;
      case 'tic_tac_toe':
        return <TicTacToeBoard {...sharedProps} />;
      case 'snake_and_ladder':
        return <SnakeAndLadderBoard {...sharedProps} />;
      case 'ludo':
        return <LudoBoard {...sharedProps} />;
      case 'backgammon':
        return <BackgammonBoard {...sharedProps} />;
      case 'chinese_checkers':
        return <ChineseCheckersBoard {...sharedProps} />;
      case 'monopoly':
        return <MonopolyBoard {...sharedProps} />;
      case 'clue':
        return <ClueBoard {...sharedProps} />;
    }
  };

  return (
    <div className="min-h-screen bg-[#16191D] text-[#F5F1E8] flex flex-col">
      {/* Compact Game Shell Bar */}
      <div className="sticky top-0 z-30 bg-[#16191D]/95 border-b border-[#2C333D] px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onExit}
            aria-label="Back to Games Vault"
            className="min-w-[40px] min-h-[40px] rounded-xl border border-[#2C333D] bg-[#1D2127] hover:border-[#D4A359] flex items-center justify-center shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h1 className="font-display text-base sm:text-lg font-semibold text-[#F5F1E8] truncate">
              {meta.name}
            </h1>
            <p className="text-[11px] text-[#A8B0BA] truncate">
              {mode === 'online' ? `Online Match vs ${opponentName}` : 'Offline vs Computer'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {mode === 'offline' ? (
            <button
              type="button"
              onClick={onSwitchToOnline}
              className="hidden sm:inline-flex min-h-[40px] px-3 py-1.5 rounded-xl border border-[#2C333D] bg-[#1D2127] hover:border-[#D4A359] text-xs font-medium text-[#E5E0D5] items-center gap-1.5 whitespace-nowrap"
            >
              <Globe2 className="w-3.5 h-3.5 text-[#D4A359]" />
              Play Online
            </button>
          ) : (
            <button
              type="button"
              onClick={onSwitchToOffline}
              className="hidden sm:inline-flex min-h-[40px] px-3 py-1.5 rounded-xl border border-[#2C333D] bg-[#1D2127] hover:border-[#D4A359] text-xs font-medium text-[#E5E0D5] items-center gap-1.5 whitespace-nowrap"
            >
              <Cpu className="w-3.5 h-3.5 text-[#D4A359]" />
              Switch Offline
            </button>
          )}
          <button
            type="button"
            onClick={toggleAudio}
            aria-label={muted ? 'Unmute game audio' : 'Mute game audio'}
            className="min-w-[40px] min-h-[40px] rounded-xl border border-[#2C333D] bg-[#1D2127] hover:border-[#D4A359] flex items-center justify-center"
          >
            {muted ? <VolumeX className="w-4 h-4 text-[#8D96A3]" /> : <Volume2 className="w-4 h-4 text-[#D4A359]" />}
          </button>
          <button
            type="button"
            onClick={handleRestart}
            aria-label="Restart game"
            className="min-w-[40px] min-h-[40px] rounded-xl border border-[#2C333D] bg-[#1D2127] hover:border-[#D4A359] flex items-center justify-center"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setPaused((v) => !v)}
            aria-label="Pause game"
            className="min-w-[40px] min-h-[40px] rounded-xl border border-[#2C333D] bg-[#1D2127] hover:border-[#D4A359] flex items-center justify-center"
          >
            {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {opponentLeftMessage && (
        <div
          role="alert"
          className="max-w-6xl mx-auto w-full px-4 sm:px-6 pt-4"
        >
          <div className="px-4 py-3 rounded-xl bg-[#6F2320]/40 border border-[#C84B31]/60 text-sm text-[#FADBD8] flex flex-wrap items-center justify-between gap-3">
            <span>{opponentLeftMessage}</span>
            <button
              type="button"
              onClick={onSwitchToOffline}
              className="px-3 py-1.5 rounded-lg bg-[#D4A359] text-[#16191D] text-xs font-semibold"
            >
              Continue vs Computer
            </button>
          </div>
        </div>
      )}

      {/* Main Board Stage */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-5 sm:py-6">
        {renderBoard()}
      </main>

      {/* Pause Modal */}
      {paused && !result && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[#1D2127] border border-[#2C333D] rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-2xl font-semibold text-[#F5F1E8]">Match Paused</h2>
            <p className="text-sm text-[#A8B0BA]">{meta.rulesSummary}</p>
            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                onClick={() => setPaused(false)}
                className="w-full min-h-[46px] rounded-xl bg-[#D4A359] text-[#16191D] font-semibold text-sm hover:bg-[#E0B572]"
              >
                Resume Match
              </button>
              <button
                type="button"
                onClick={handleRestart}
                className="w-full min-h-[46px] rounded-xl bg-[#16191D] border border-[#2C333D] text-[#F5F1E8] font-medium text-sm hover:border-[#D4A359]"
              >
                Restart Table
              </button>
              <button
                type="button"
                onClick={onExit}
                className="w-full min-h-[46px] rounded-xl border border-[#2C333D] text-[#A8B0BA] text-sm hover:text-white"
              >
                Return to All 14 Games
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Victory / Game Over Modal */}
      {result && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[#1D2127] border border-[#D4A359]/60 rounded-2xl p-6 space-y-4 text-center">
            <p className="text-xs font-mono text-[#D4A359]">
              {result.outcome === 'win' ? 'VICTORY' : result.outcome === 'draw' ? 'DRAW' : 'MATCH COMPLETE'}
            </p>
            <h2 className="font-display text-2xl font-semibold text-[#F5F1E8]">
              {result.outcome === 'win'
                ? 'You Won the Table'
                : result.outcome === 'draw'
                ? 'Even Match'
                : `${opponentName} Prevailed`}
            </h2>
            <p className="text-sm text-[#A8B0BA]">{result.summary}</p>
            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                data-start="true"
                onClick={handleRestart}
                className="w-full min-h-[46px] rounded-xl bg-[#D4A359] text-[#16191D] font-semibold text-sm hover:bg-[#E0B572]"
              >
                Play Again
              </button>
              <button
                type="button"
                onClick={onExit}
                className="w-full min-h-[46px] rounded-xl bg-[#16191D] border border-[#2C333D] text-[#E5E0D5] text-sm hover:border-[#D4A359]"
              >
                Back to Games Vault
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
