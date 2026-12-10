import { useEffect, useMemo, useRef, useState } from 'react';
import type { GameBoardProps } from './BoardProps';
import {
  createSudokuState,
  setSudokuCell,
  applySudokuHint,
  getSudokuConflicts,
  type SudokuDifficulty,
  type SudokuState,
} from '../../games/engines/sudoku';
import {
  createInitialFourInRowState,
  applyFourInRowMove,
  chooseFourInRowAIMove,
  getDropRow,
  type FourInRowState,
} from '../../games/engines/fourInRow';
import {
  createInitialDotsState,
  applyDotsMove,
  chooseDotsAIMove,
  type DotsAndBoxesState,
} from '../../games/engines/dotsAndBoxes';
import {
  createInitialTicTacToeState,
  applyTicTacToeMove,
  chooseTicTacToeAIMove,
  type TicTacToeState,
} from '../../games/engines/ticTacToe';
import { playCapture, playInvalid, playVictory, playWoodClick } from '../../games/sound';

// ============================================================================
// 5. SUDOKU BOARD (Solo Offline OR Live Online Solve Race)
// ============================================================================
export function SudokuBoard({
  mode,
  opponentName,
  remoteState,
  onSyncState,
  onFinish,
  resetKey,
}: GameBoardProps) {
  const [difficulty, setDifficulty] = useState<SudokuDifficulty>('easy');
  const [state, setState] = useState<SudokuState>(() => createSudokuState('easy', 0));
  const [selected, setSelected] = useState<number | null>(null);
  const [noteMode, setNoteMode] = useState(false);
  const [rivalProgress, setRivalProgress] = useState(0);
  const finishedRef = useRef(false);

  useEffect(() => {
    setState(createSudokuState(difficulty, resetKey));
    setSelected(null);
    setRivalProgress(0);
    finishedRef.current = false;
  }, [resetKey, difficulty]);

  useEffect(() => {
    if (mode === 'online' && remoteState && typeof remoteState === 'object') {
      const data = remoteState as { progressPct?: number; solved?: boolean };
      if (typeof data.progressPct === 'number') setRivalProgress(data.progressPct);
      if (data.solved && !finishedRef.current) {
        finishedRef.current = true;
        onFinish('loss', `${opponentName} finished the Sudoku puzzle first!`);
      }
    }
  }, [mode, remoteState, opponentName, onFinish]);

  useEffect(() => {
    if (state.solved && !finishedRef.current) {
      finishedRef.current = true;
      playVictory();
      onFinish('win', `Sudoku solved cleanly (${state.mistakes} mistakes, ${state.hintsUsed} hints)!`);
    }
  }, [state.solved, state.mistakes, state.hintsUsed, onFinish]);

  const conflicts = useMemo(() => getSudokuConflicts(state.values), [state.values]);

  function handleDigit(digit: number) {
    if (selected === null || state.solved) return;
    const next = setSudokuCell(state, selected, digit, noteMode);
    if (next.mistakes > state.mistakes) playInvalid();
    else playWoodClick();
    setState(next);
    if (mode === 'online') {
      onSyncState({ progressPct: next.progressPct, solved: next.solved });
    }
  }

  function handleHint() {
    const next = applySudokuHint(state, selected);
    playCapture();
    setState(next);
    if (mode === 'online') {
      onSyncState({ progressPct: next.progressPct, solved: next.solved });
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-7 flex flex-col items-center">
        <div className="w-full max-w-[490px] aspect-square bg-[#F5F1E8] rounded-xl overflow-hidden border-4 border-[#4A3525] shadow-2xl grid grid-cols-9 grid-rows-9">
          {state.values.map((val, idx) => {
            const r = Math.floor(idx / 9);
            const c = idx % 9;
            const fixed = state.puzzle[idx] !== 0;
            const isSel = selected === idx;
            const isConflict = conflicts.has(idx);
            const notes = state.notes[idx];
            return (
              <button
                key={idx}
                type="button"
                onClick={() => setSelected(idx)}
                aria-label={`Sudoku row ${r + 1} col ${c + 1} ${val || 'empty'}`}
                className={`relative flex items-center justify-center font-mono text-lg sm:text-xl tabular-nums border-[#CBD5E1] ${
                  c % 3 === 2 && c !== 8 ? 'border-r-2 border-r-[#1E293B]' : 'border-r'
                } ${
                  r % 3 === 2 && r !== 8 ? 'border-b-2 border-b-[#1E293B]' : 'border-b'
                } ${
                  isSel
                    ? 'bg-[#D4A359]/45'
                    : isConflict
                    ? 'bg-[#FADBD8]'
                    : fixed
                    ? 'bg-[#EBE4D5]'
                    : 'bg-[#F9F6EE] hover:bg-[#EFE8D8]'
                }`}
              >
                {val > 0 ? (
                  <span
                    className={
                      isConflict
                        ? 'text-[#B91C1C] font-bold'
                        : fixed
                        ? 'text-[#16191D] font-bold'
                        : 'text-[#1D5B79] font-semibold'
                    }
                  >
                    {val}
                  </span>
                ) : notes.length > 0 ? (
                  <span className="grid grid-cols-3 text-[9px] leading-tight text-[#64748B] w-full px-0.5">
                    {notes.slice(0, 6).map((n) => (
                      <span key={n}>{n}</span>
                    ))}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      <aside className="lg:col-span-5 bg-[#1D2127] border border-[#2C333D] rounded-2xl p-5 space-y-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs text-[#8D96A3]">Progress</p>
            <p className="font-mono text-2xl font-semibold text-[#F5F1E8] tabular-nums">
              {state.progressPct}%
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-[#16191D] rounded-xl">
            {(['easy', 'medium', 'hard'] as SudokuDifficulty[]).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDifficulty(d)}
                className={`min-h-[38px] px-3 text-xs font-medium rounded-lg capitalize transition-colors ${
                  difficulty === d ? 'bg-[#D4A359] text-[#16191D]' : 'text-[#A8B0BA] hover:text-white'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        {mode === 'online' && (
          <div className="p-3 rounded-xl bg-[#16191D] border border-[#2C333D]">
            <div className="flex justify-between text-xs text-[#A8B0BA] mb-1">
              <span>{opponentName} Progress</span>
              <span className="font-mono tabular-nums">{rivalProgress}%</span>
            </div>
            <div className="h-2 bg-[#262C34] rounded-full overflow-hidden">
              <div className="h-full bg-[#3E8E68]" style={{ width: `${rivalProgress}%` }} />
            </div>
          </div>
        )}

        <div className="grid grid-cols-5 gap-2">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => handleDigit(n)}
              className="min-h-[48px] rounded-xl bg-[#16191D] border border-[#2C333D] hover:border-[#D4A359] font-mono text-lg font-semibold text-[#F5F1E8]"
            >
              {n}
            </button>
          ))}
          <button
            type="button"
            onClick={() => handleDigit(0)}
            className="min-h-[48px] rounded-xl bg-[#16191D] border border-[#2C333D] hover:border-[#E07A5F] text-xs font-medium text-[#E07A5F]"
          >
            Clear
          </button>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setNoteMode((v) => !v)}
            className={`flex-1 min-h-[44px] rounded-xl border text-xs font-semibold transition-colors ${
              noteMode
                ? 'bg-[#D4A359] text-[#16191D] border-[#D4A359]'
                : 'bg-[#16191D] text-[#E5E0D5] border-[#2C333D]'
            }`}
          >
            Pencil Notes: {noteMode ? 'On' : 'Off'}
          </button>
          <button
            type="button"
            onClick={handleHint}
            className="flex-1 min-h-[44px] rounded-xl bg-[#0F5132] text-[#F5F1E8] text-xs font-semibold hover:bg-[#146C43] transition-colors"
          >
            Reveal Hint ({state.hintsUsed})
          </button>
        </div>

        <p className="text-xs text-[#8D96A3] font-mono tabular-nums">
          Mistakes: {state.mistakes} · Tap any editable square then choose a digit.
        </p>
      </aside>
    </div>
  );
}

// ============================================================================
// 6. FOUR IN A ROW BOARD
// ============================================================================
export function FourInRowBoard({
  mode,
  playerSlot,
  opponentName,
  remoteState,
  onSyncState,
  onFinish,
  resetKey,
}: GameBoardProps) {
  const [state, setState] = useState<FourInRowState>(createInitialFourInRowState);
  const finishedRef = useRef(false);

  const myDisc: 1 | 2 = mode === 'offline' ? 1 : playerSlot;
  const isMyTurn = !state.winner && state.turn === myDisc;

  useEffect(() => {
    setState(createInitialFourInRowState());
    finishedRef.current = false;
  }, [resetKey]);

  useEffect(() => {
    if (mode === 'online' && remoteState) setState(remoteState as FourInRowState);
  }, [mode, remoteState]);

  useEffect(() => {
    if (state.winner && !finishedRef.current) {
      finishedRef.current = true;
      playVictory();
      const outcome = state.winner === 'draw' ? 'draw' : state.winner === myDisc ? 'win' : 'loss';
      onFinish(
        outcome,
        state.winner === 'draw' ? 'Board full — Draw!' : `${state.winner === 1 ? 'Gold' : 'Crimson'} connected four!`
      );
    }
  }, [state.winner, myDisc, onFinish]);

  useEffect(() => {
    if (mode !== 'offline' || state.winner || state.turn !== 2) return;
    const t = window.setTimeout(() => {
      const col = chooseFourInRowAIMove(state);
      if (col !== -1) {
        playWoodClick();
        setState((prev) => applyFourInRowMove(prev, col));
      }
    }, 480);
    return () => window.clearTimeout(t);
  }, [mode, state]);

  function drop(col: number) {
    if (!isMyTurn || getDropRow(state.grid, col) === -1) return;
    const next = applyFourInRowMove(state, col);
    playWoodClick();
    setState(next);
    if (mode === 'online') onSyncState(next);
  }

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <div className="flex items-center justify-between bg-[#1D2127] border border-[#2C333D] rounded-xl px-4 py-3">
        <span className="font-display text-base font-semibold text-[#F5F1E8]">
          {state.winner
            ? state.winner === 'draw'
              ? 'Draw Game'
              : `${state.winner === 1 ? 'Gold' : 'Crimson'} Wins`
            : `${state.turn === 1 ? 'Gold' : 'Crimson'} to drop`}
        </span>
        <span className="text-xs text-[#A8B0BA]">
          You: {myDisc === 1 ? 'Gold' : 'Crimson'} vs {opponentName}
        </span>
      </div>

      <div className="bg-[#1C3B5E] border-4 border-[#3D5A80] rounded-2xl p-3 sm:p-4 shadow-2xl">
        <div className="grid grid-cols-7 gap-2 mb-2">
          {[0, 1, 2, 3, 4, 5, 6].map((col) => (
            <button
              key={col}
              type="button"
              disabled={!isMyTurn || getDropRow(state.grid, col) === -1}
              onClick={() => drop(col)}
              aria-label={`Drop disc in column ${col + 1}`}
              className="min-h-[40px] rounded-lg bg-[#162D47] hover:bg-[#D4A359] hover:text-[#16191D] disabled:opacity-35 text-xs font-mono font-semibold text-[#E5E0D5] transition-colors"
            >
              ↓ {col + 1}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-2">
          {state.grid.map((row, r) =>
            row.map((cell, c) => {
              const isWin = state.winningCells.some(([wr, wc]) => wr === r && wc === c);
              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  onClick={() => drop(c)}
                  aria-label={`Column ${c + 1} row ${r + 1}`}
                  className="aspect-square rounded-full bg-[#111822] flex items-center justify-center p-1"
                >
                  {cell !== null && (
                    <span
                      className={`w-full h-full rounded-full shadow-inner transition-transform ${
                        cell === 1 ? 'bg-[#D4A359]' : 'bg-[#C84B31]'
                      } ${isWin ? 'ring-4 ring-[#F5F1E8]' : ''}`}
                    />
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 7. DOTS AND BOXES BOARD
// ============================================================================
export function DotsAndBoxesBoard({
  mode,
  playerSlot,
  opponentName,
  remoteState,
  onSyncState,
  onFinish,
  resetKey,
}: GameBoardProps) {
  const [state, setState] = useState<DotsAndBoxesState>(() => createInitialDotsState(4));
  const finishedRef = useRef(false);

  const myPlayer: 1 | 2 = mode === 'offline' ? 1 : playerSlot;
  const isMyTurn = !state.winner && state.turn === myPlayer;

  useEffect(() => {
    setState(createInitialDotsState(4));
    finishedRef.current = false;
  }, [resetKey]);

  useEffect(() => {
    if (mode === 'online' && remoteState) setState(remoteState as DotsAndBoxesState);
  }, [mode, remoteState]);

  useEffect(() => {
    if (state.winner && !finishedRef.current) {
      finishedRef.current = true;
      playVictory();
      const outcome = state.winner === 'draw' ? 'draw' : state.winner === myPlayer ? 'win' : 'loss';
      onFinish(outcome, `Final Score ${state.scores[1]} – ${state.scores[2]}`);
    }
  }, [state.winner, state.scores, myPlayer, onFinish]);

  useEffect(() => {
    if (mode !== 'offline' || state.winner || state.turn !== 2) return;
    const t = window.setTimeout(() => {
      const m = chooseDotsAIMove(state);
      if (m) {
        const next = applyDotsMove(state, m);
        if (next.scores[2] > state.scores[2]) playCapture();
        else playWoodClick();
        setState(next);
      }
    }, 480);
    return () => window.clearTimeout(t);
  }, [mode, state]);

  function claimEdge(orientation: 'h' | 'v', r: number, c: number) {
    if (!isMyTurn) return;
    const next = applyDotsMove(state, { orientation, r, c });
    if (next !== state) {
      if (next.scores[myPlayer] > state.scores[myPlayer]) playCapture();
      else playWoodClick();
      setState(next);
      if (mode === 'online') onSyncState(next);
    }
  }

  const gap = 74;
  const pad = 28;
  const viewSize = pad * 2 + state.size * gap;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-8 flex flex-col items-center">
        <div className="w-full max-w-[460px] aspect-square bg-[#1D2127] border border-[#2C333D] rounded-2xl p-4 shadow-2xl">
          <svg viewBox={`0 0 ${viewSize} ${viewSize}`} className="w-full h-full">
            {/* Claimed boxes */}
            {state.boxes.map((row, r) =>
              row.map((owner, c) =>
                owner ? (
                  <g key={`box-${r}-${c}`}>
                    <rect
                      x={pad + c * gap + 6}
                      y={pad + r * gap + 6}
                      width={gap - 12}
                      height={gap - 12}
                      rx={8}
                      fill={owner === 1 ? '#D4A359' : '#6BA3BE'}
                      fillOpacity={0.28}
                    />
                    <text
                      x={pad + c * gap + gap / 2}
                      y={pad + r * gap + gap / 2 + 6}
                      textAnchor="middle"
                      fontSize="18"
                      fontWeight="700"
                      fill={owner === 1 ? '#D4A359' : '#6BA3BE'}
                    >
                      {owner === 1 ? 'P1' : 'P2'}
                    </text>
                  </g>
                ) : null
              )
            )}

            {/* Horizontal edges */}
            {state.hEdges.map((row, r) =>
              row.map((owner, c) => (
                <g
                  key={`h-${r}-${c}`}
                  role="button"
                  tabIndex={0}
                  aria-label={`Horizontal edge row ${r + 1} col ${c + 1}`}
                  onClick={() => claimEdge('h', r, c)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      claimEdge('h', r, c);
                    }
                  }}
                  className={owner ? '' : 'cursor-pointer'}
                >
                  <rect
                    x={pad + c * gap + 8}
                    y={pad + r * gap - 12}
                    width={gap - 16}
                    height={24}
                    fill="transparent"
                  />
                  <line
                    x1={pad + c * gap + 6}
                    y1={pad + r * gap}
                    x2={pad + (c + 1) * gap - 6}
                    y2={pad + r * gap}
                    stroke={owner === 1 ? '#D4A359' : owner === 2 ? '#6BA3BE' : '#353E4B'}
                    strokeWidth={owner ? 7 : 4}
                    strokeLinecap="round"
                  />
                </g>
              ))
            )}

            {/* Vertical edges */}
            {state.vEdges.map((row, r) =>
              row.map((owner, c) => (
                <g
                  key={`v-${r}-${c}`}
                  role="button"
                  tabIndex={0}
                  aria-label={`Vertical edge row ${r + 1} col ${c + 1}`}
                  onClick={() => claimEdge('v', r, c)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      claimEdge('v', r, c);
                    }
                  }}
                  className={owner ? '' : 'cursor-pointer'}
                >
                  <rect
                    x={pad + c * gap - 12}
                    y={pad + r * gap + 8}
                    width={24}
                    height={gap - 16}
                    fill="transparent"
                  />
                  <line
                    x1={pad + c * gap}
                    y1={pad + r * gap + 6}
                    x2={pad + c * gap}
                    y2={pad + (r + 1) * gap - 6}
                    stroke={owner === 1 ? '#D4A359' : owner === 2 ? '#6BA3BE' : '#353E4B'}
                    strokeWidth={owner ? 7 : 4}
                    strokeLinecap="round"
                  />
                </g>
              ))
            )}

            {/* Dots */}
            {Array.from({ length: state.size + 1 }).map((_, r) =>
              Array.from({ length: state.size + 1 }).map((__, c) => (
                <circle
                  key={`dot-${r}-${c}`}
                  cx={pad + c * gap}
                  cy={pad + r * gap}
                  r={6}
                  fill="#F5F1E8"
                />
              ))
            )}
          </svg>
        </div>
      </div>

      <aside className="lg:col-span-4 bg-[#1D2127] border border-[#2C333D] rounded-2xl p-5 space-y-4">
        <div>
          <p className="text-xs text-[#8D96A3]">Territory Turn</p>
          <p className="mt-1 font-display text-lg font-semibold text-[#F5F1E8]">
            {state.winner
              ? 'All 16 boxes claimed'
              : `${state.turn === 1 ? 'Gold (P1)' : 'Slate Blue (P2)'} to draw a line`}
          </p>
          <p className="text-xs text-[#A8B0BA] mt-1">
            Completing the fourth side of a box grants an extra turn vs {opponentName}.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[#2C333D] font-mono tabular-nums">
          <div className="p-3 rounded-xl bg-[#16191D]">
            <span className="text-xs text-[#D4A359] block">Gold Boxes</span>
            <span className="text-2xl font-semibold text-[#F5F1E8]">{state.scores[1]}</span>
          </div>
          <div className="p-3 rounded-xl bg-[#16191D]">
            <span className="text-xs text-[#6BA3BE] block">Blue Boxes</span>
            <span className="text-2xl font-semibold text-[#F5F1E8]">{state.scores[2]}</span>
          </div>
        </div>
      </aside>
    </div>
  );
}

// ============================================================================
// 8. TIC TAC TOE BOARD (3x3 & 4x4)
// ============================================================================
export function TicTacToeBoard({
  mode,
  playerSlot,
  opponentName,
  remoteState,
  onSyncState,
  onFinish,
  resetKey,
}: GameBoardProps) {
  const [gridSize, setGridSize] = useState<3 | 4>(3);
  const [aiDifficulty, setAiDifficulty] = useState<'hard' | 'casual'>('hard');
  const [state, setState] = useState<TicTacToeState>(() => createInitialTicTacToeState(3));
  const finishedRef = useRef(false);

  const myMark = mode === 'offline' ? 'X' : playerSlot === 1 ? 'X' : 'O';
  const isMyTurn = !state.winner && state.turn === myMark;

  useEffect(() => {
    setState(createInitialTicTacToeState(gridSize));
    finishedRef.current = false;
  }, [resetKey, gridSize]);

  useEffect(() => {
    if (mode === 'online' && remoteState) setState(remoteState as TicTacToeState);
  }, [mode, remoteState]);

  useEffect(() => {
    if (state.winner && !finishedRef.current) {
      finishedRef.current = true;
      playVictory();
      const outcome = state.winner === 'draw' ? 'draw' : state.winner === myMark ? 'win' : 'loss';
      onFinish(
        outcome,
        state.winner === 'draw' ? 'Stalemate draw!' : `Player ${state.winner} completed the line!`
      );
    }
  }, [state.winner, myMark, onFinish]);

  useEffect(() => {
    if (mode !== 'offline' || state.winner || state.turn !== 'O') return;
    const t = window.setTimeout(() => {
      const idx = chooseTicTacToeAIMove(state, aiDifficulty);
      if (idx !== -1) {
        playWoodClick();
        setState((prev) => applyTicTacToeMove(prev, idx));
      }
    }, 420);
    return () => window.clearTimeout(t);
  }, [mode, state, aiDifficulty]);

  function handleCell(idx: number) {
    if (!isMyTurn || state.cells[idx] !== null) return;
    const next = applyTicTacToeMove(state, idx);
    playWoodClick();
    setState(next);
    if (mode === 'online') onSyncState(next);
  }

  return (
    <div className="max-w-lg mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#1D2127] border border-[#2C333D] rounded-xl px-4 py-3">
        <div>
          <p className="font-display text-base font-semibold text-[#F5F1E8]">
            {state.winner
              ? state.winner === 'draw'
                ? 'Draw Match'
                : `${state.winner} Wins!`
              : `${state.turn} to move`}
          </p>
          <p className="text-xs text-[#A8B0BA]">You play {myMark} vs {opponentName}</p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex p-1 bg-[#16191D] rounded-lg">
            {([3, 4] as const).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => setGridSize(sz)}
                className={`px-2.5 py-1 text-xs font-mono rounded-md ${
                  gridSize === sz ? 'bg-[#D4A359] text-[#16191D] font-semibold' : 'text-[#A8B0BA]'
                }`}
              >
                {sz}×{sz}
              </button>
            ))}
          </div>
          {mode === 'offline' && (
            <button
              type="button"
              onClick={() => setAiDifficulty((d) => (d === 'hard' ? 'casual' : 'hard'))}
              className="px-3 py-1.5 rounded-lg border border-[#2C333D] bg-[#16191D] text-xs text-[#E5E0D5]"
            >
              AI: {aiDifficulty === 'hard' ? 'Master' : 'Casual'}
            </button>
          )}
        </div>
      </div>

      <div
        className={`aspect-square w-full max-w-[400px] mx-auto grid gap-3 p-4 rounded-2xl bg-[#1D2127] border border-[#2C333D] shadow-2xl ${
          state.size === 3 ? 'grid-cols-3' : 'grid-cols-4'
        }`}
      >
        {state.cells.map((mark, idx) => {
          const isWin = state.winningLine.includes(idx);
          return (
            <button
              key={idx}
              type="button"
              onClick={() => handleCell(idx)}
              aria-label={`Tic Tac Toe cell ${idx + 1} ${mark ?? 'empty'}`}
              className={`rounded-xl border flex items-center justify-center font-display font-bold transition-colors ${
                state.size === 3 ? 'text-5xl' : 'text-3xl'
              } ${
                isWin
                  ? 'bg-[#0F5132]/50 border-[#3E8E68]'
                  : 'bg-[#16191D] border-[#2C333D] hover:border-[#D4A359]'
              } ${mark === 'X' ? 'text-[#D4A359]' : 'text-[#6BA3BE]'}`}
            >
              {mark ?? ''}
            </button>
          );
        })}
      </div>
    </div>
  );
}
