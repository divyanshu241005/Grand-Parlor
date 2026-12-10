import { useEffect, useMemo, useRef, useState } from 'react';
import type { GameBoardProps } from './BoardProps';
import {
  createInitialChessState,
  getLegalChessMoves,
  applyChessMove,
  chooseChessAIMove,
  getChessMaterialCount,
  type ChessState,
  type ChessPiece,
} from '../../games/engines/chess';
import {
  createInitialCheckersState,
  getCheckersLegalMoves,
  applyCheckersMove,
  chooseCheckersAIMove,
  countCheckersPieces,
  type CheckersState,
} from '../../games/engines/checkers';
import {
  createInitialReversiState,
  getReversiValidMoves,
  applyReversiMove,
  chooseReversiAIMove,
  countReversiDiscs,
  type ReversiState,
} from '../../games/engines/reversi';
import {
  createInitialMorrisState,
  clickMorrisNode,
  chooseMorrisAIStep,
  getMorrisValidTargets,
  getRemovableNodes,
  countMorrisPieces,
  MORRIS_COORDS,
  type MorrisState,
} from '../../games/engines/nineMensMorris';
import { playCapture, playVictory, playWoodClick } from '../../games/sound';

const CHESS_GLYPHS: Record<string, string> = {
  wp: '♙', wn: '♘', wb: '♗', wr: '♖', wq: '♕', wk: '♔',
  bp: '♟', bn: '♞', bb: '♝', br: '♜', bq: '♛', bk: '♚',
};

function pieceGlyph(p: ChessPiece): string {
  return CHESS_GLYPHS[`${p.color}${p.type}`] ?? '';
}

// ============================================================================
// 1. CHESS BOARD
// ============================================================================
export function ChessBoard({
  mode,
  playerSlot,
  opponentName,
  remoteState,
  onSyncState,
  onFinish,
  resetKey,
}: GameBoardProps) {
  const [state, setState] = useState<ChessState>(createInitialChessState);
  const [selected, setSelected] = useState<[number, number] | null>(null);
  const finishedRef = useRef(false);

  const myColor = mode === 'offline' ? 'w' : playerSlot === 1 ? 'w' : 'b';
  const isMyTurn = !state.winner && state.turn === myColor;

  useEffect(() => {
    setState(createInitialChessState());
    setSelected(null);
    finishedRef.current = false;
  }, [resetKey]);

  useEffect(() => {
    if (mode === 'online' && remoteState) {
      setState(remoteState as ChessState);
      setSelected(null);
    }
  }, [mode, remoteState]);

  useEffect(() => {
    if (state.winner && !finishedRef.current) {
      finishedRef.current = true;
      playVictory();
      const outcome = state.winner === 'draw' ? 'draw' : state.winner === myColor ? 'win' : 'loss';
      onFinish(outcome, state.statusText);
    }
  }, [state.winner, state.statusText, myColor, onFinish]);

  useEffect(() => {
    if (mode !== 'offline' || state.winner || state.turn !== 'b') return;
    const t = window.setTimeout(() => {
      const aiMove = chooseChessAIMove(state);
      if (aiMove) {
        if (aiMove.captured) playCapture();
        else playWoodClick();
        setState((prev) => applyChessMove(prev, aiMove));
      }
    }, 520);
    return () => window.clearTimeout(t);
  }, [mode, state]);

  const legalForSelected = useMemo(() => {
    if (!selected || !isMyTurn) return [];
    return getLegalChessMoves(state, selected);
  }, [selected, isMyTurn, state]);

  const material = useMemo(() => getChessMaterialCount(state.board), [state.board]);

  function handleSquareClick(r: number, c: number) {
    if (!isMyTurn) return;
    const targetMove = legalForSelected.find((m) => m.to[0] === r && m.to[1] === c);
    if (targetMove) {
      const next = applyChessMove(state, targetMove);
      if (targetMove.captured) playCapture();
      else playWoodClick();
      setState(next);
      setSelected(null);
      if (mode === 'online') onSyncState(next);
      return;
    }
    const piece = state.board[r][c];
    if (piece && piece.color === myColor) {
      setSelected([r, c]);
      playWoodClick();
    } else {
      setSelected(null);
    }
  }

  const rows = myColor === 'w' ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0];
  const cols = myColor === 'w' ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-8 flex flex-col items-center">
        <div
          data-testid="chess-board"
          className="w-full max-w-[560px] aspect-square rounded-xl overflow-hidden border-4 border-[#4A3525] shadow-2xl grid grid-cols-8 grid-rows-8"
        >
          {rows.map((r) =>
            cols.map((c) => {
              const piece = state.board[r][c];
              const isLight = (r + c) % 2 === 0;
              const isSel = selected?.[0] === r && selected?.[1] === c;
              const isLegal = legalForSelected.some((m) => m.to[0] === r && m.to[1] === c);
              const isLast =
                (state.lastMove?.from[0] === r && state.lastMove?.from[1] === c) ||
                (state.lastMove?.to[0] === r && state.lastMove?.to[1] === c);
              const fileLabel = 'abcdefgh'[c];
              const rankLabel = String(8 - r);
              const pieceLabel = piece ? `${piece.color === 'w' ? 'White' : 'Black'} ${piece.type}` : 'empty';

              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  onClick={() => handleSquareClick(r, c)}
                  aria-label={`Square ${fileLabel}${rankLabel} ${pieceLabel}`}
                  className={`relative flex items-center justify-center select-none transition-colors focus-visible:outline-2 focus-visible:outline-[#D4A359] ${
                    isSel
                      ? 'bg-[#C99A49]'
                      : isLast
                      ? isLight
                        ? 'bg-[#DFC98E]'
                        : 'bg-[#9E7C41]'
                      : isLight
                      ? 'bg-[#EAE0CE]'
                      : 'bg-[#6F4E37]'
                  }`}
                >
                  {piece && (
                    <span
                      className={`text-3xl sm:text-4xl leading-none drop-shadow ${
                        piece.color === 'w'
                          ? 'text-[#FFFDF8] [text-shadow:0_1px_2px_rgba(0,0,0,0.85)]'
                          : 'text-[#141619] [text-shadow:0_1px_1px_rgba(255,255,255,0.28)]'
                      }`}
                    >
                      {pieceGlyph(piece)}
                    </span>
                  )}
                  {isLegal && (
                    <span
                      aria-hidden="true"
                      className={`absolute rounded-full pointer-events-none ${
                        piece
                          ? 'inset-1 border-[3px] border-[#0F5132]'
                          : 'w-3 h-3 bg-[#0F5132]/75'
                      }`}
                    />
                  )}
                  {c === cols[0] && (
                    <span className={`absolute top-0.5 left-1 text-[10px] font-mono ${isLight ? 'text-[#6F4E37]' : 'text-[#EAE0CE]/80'}`}>
                      {rankLabel}
                    </span>
                  )}
                  {r === rows[7] && (
                    <span className={`absolute bottom-0.5 right-1 text-[10px] font-mono ${isLight ? 'text-[#6F4E37]' : 'text-[#EAE0CE]/80'}`}>
                      {fileLabel}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>

      <aside className="lg:col-span-4 bg-[#1D2127] border border-[#2C333D] rounded-2xl p-5 space-y-4">
        <div>
          <p className="text-xs text-[#8D96A3]">Current Status</p>
          <p className="mt-1 font-display text-lg font-semibold text-[#F5F1E8]" data-testid="chess-status">
            {state.statusText}
          </p>
          <p className="text-xs text-[#A8B0BA] mt-1">
            You play {myColor === 'w' ? 'White' : 'Black'} vs {opponentName}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[#2C333D] font-mono tabular-nums">
          <div className="p-3 rounded-xl bg-[#16191D]">
            <span className="text-xs text-[#8D96A3] block">White Material</span>
            <span className="text-lg font-semibold text-[#F5F1E8]">{material.w}</span>
          </div>
          <div className="p-3 rounded-xl bg-[#16191D]">
            <span className="text-xs text-[#8D96A3] block">Black Material</span>
            <span className="text-lg font-semibold text-[#F5F1E8]">{material.b}</span>
          </div>
        </div>

        <div className="pt-3 border-t border-[#2C333D]">
          <p className="text-xs font-medium text-[#A8B0BA] mb-2">
            Move Log ({state.history.length})
          </p>
          <div className="max-h-48 overflow-y-auto bg-[#16191D] rounded-xl p-3 font-mono text-xs text-[#D5CFC2] tabular-nums">
            {state.history.length === 0 ? (
              <span className="text-[#6B7480]">Tap any White piece to highlight legal squares.</span>
            ) : (
              <div className="grid grid-cols-2 gap-y-1 gap-x-3">
                {state.history.map((m, idx) => (
                  <div key={idx}>
                    {idx % 2 === 0 ? `${Math.floor(idx / 2) + 1}. ` : ''}
                    {m}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}

// ============================================================================
// 2. CHECKERS BOARD
// ============================================================================
export function CheckersBoard({
  mode,
  playerSlot,
  opponentName,
  remoteState,
  onSyncState,
  onFinish,
  resetKey,
}: GameBoardProps) {
  const [state, setState] = useState<CheckersState>(createInitialCheckersState);
  const [selected, setSelected] = useState<[number, number] | null>(null);
  const finishedRef = useRef(false);

  const myPlayer = mode === 'offline' ? 'red' : playerSlot === 1 ? 'red' : 'black';
  const isMyTurn = !state.winner && state.turn === myPlayer;

  useEffect(() => {
    setState(createInitialCheckersState());
    setSelected(null);
    finishedRef.current = false;
  }, [resetKey]);

  useEffect(() => {
    if (mode === 'online' && remoteState) {
      setState(remoteState as CheckersState);
      setSelected(null);
    }
  }, [mode, remoteState]);

  useEffect(() => {
    if (state.winner && !finishedRef.current) {
      finishedRef.current = true;
      playVictory();
      onFinish(state.winner === myPlayer ? 'win' : 'loss', state.statusText);
    }
  }, [state.winner, state.statusText, myPlayer, onFinish]);

  useEffect(() => {
    if (mode !== 'offline' || state.winner || state.turn !== 'black') return;
    const t = window.setTimeout(() => {
      const m = chooseCheckersAIMove(state);
      if (m) {
        if (m.captured) playCapture();
        else playWoodClick();
        setState((prev) => applyCheckersMove(prev, m));
      }
    }, 520);
    return () => window.clearTimeout(t);
  }, [mode, state]);

  const legalMoves = useMemo(() => (isMyTurn ? getCheckersLegalMoves(state) : []), [isMyTurn, state]);
  const selectedMoves = useMemo(
    () =>
      selected
        ? legalMoves.filter((m) => m.from[0] === selected[0] && m.from[1] === selected[1])
        : [],
    [legalMoves, selected]
  );
  const counts = useMemo(() => countCheckersPieces(state.board), [state.board]);

  function handleCell(r: number, c: number) {
    if (!isMyTurn) return;
    const move = selectedMoves.find((m) => m.to[0] === r && m.to[1] === c);
    if (move) {
      const next = applyCheckersMove(state, move);
      if (move.captured) playCapture();
      else playWoodClick();
      setState(next);
      setSelected(next.mustContinueFrom);
      if (mode === 'online') onSyncState(next);
      return;
    }
    const piece = state.board[r][c];
    if (piece && piece.player === myPlayer && legalMoves.some((m) => m.from[0] === r && m.from[1] === c)) {
      setSelected([r, c]);
      playWoodClick();
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-8 flex flex-col items-center">
        <div className="w-full max-w-[540px] aspect-square rounded-xl overflow-hidden border-4 border-[#4A3525] shadow-2xl grid grid-cols-8 grid-rows-8">
          {state.board.map((row, r) =>
            row.map((piece, c) => {
              const dark = (r + c) % 2 === 1;
              const isSel = selected?.[0] === r && selected?.[1] === c;
              const isTarget = selectedMoves.some((m) => m.to[0] === r && m.to[1] === c);
              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  onClick={() => handleCell(r, c)}
                  aria-label={`Checkers cell ${r + 1},${c + 1}`}
                  className={`relative flex items-center justify-center ${
                    isSel
                      ? 'bg-[#B8893D]'
                      : dark
                      ? 'bg-[#4E3424]'
                      : 'bg-[#E3D7C3]'
                  }`}
                >
                  {piece && (
                    <span
                      className={`w-[74%] h-[74%] rounded-full flex items-center justify-center font-bold text-sm shadow-md border-2 ${
                        piece.player === 'red'
                          ? 'bg-[#B93E2A] border-[#F3B9A6] text-[#F5F1E8]'
                          : 'bg-[#1A1D22] border-[#D4A359] text-[#D4A359]'
                      }`}
                    >
                      {piece.king ? '♔' : ''}
                    </span>
                  )}
                  {isTarget && (
                    <span className="w-4 h-4 rounded-full bg-[#3E8E68] ring-2 ring-white/70" />
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>

      <aside className="lg:col-span-4 bg-[#1D2127] border border-[#2C333D] rounded-2xl p-5 space-y-4">
        <div>
          <p className="text-xs text-[#8D96A3]">Turn Status</p>
          <p className="mt-1 font-display text-lg font-semibold text-[#F5F1E8]">{state.statusText}</p>
          <p className="text-xs text-[#A8B0BA] mt-1">Forced capture & multi-jump chains active vs {opponentName}.</p>
        </div>
        <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[#2C333D] font-mono tabular-nums">
          <div className="p-3 rounded-xl bg-[#16191D]">
            <span className="text-xs text-[#E07A5F] block">Red Pieces</span>
            <span className="text-2xl font-semibold text-[#F5F1E8]">{counts.red}</span>
          </div>
          <div className="p-3 rounded-xl bg-[#16191D]">
            <span className="text-xs text-[#D4A359] block">Black Pieces</span>
            <span className="text-2xl font-semibold text-[#F5F1E8]">{counts.black}</span>
          </div>
        </div>
      </aside>
    </div>
  );
}

// ============================================================================
// 3. REVERSI (OTHELLO) BOARD
// ============================================================================
export function ReversiBoard({
  mode,
  playerSlot,
  opponentName,
  remoteState,
  onSyncState,
  onFinish,
  resetKey,
}: GameBoardProps) {
  const [state, setState] = useState<ReversiState>(createInitialReversiState);
  const finishedRef = useRef(false);

  const myDisc = mode === 'offline' ? 'black' : playerSlot === 1 ? 'black' : 'white';
  const isMyTurn = !state.winner && state.turn === myDisc;

  useEffect(() => {
    setState(createInitialReversiState());
    finishedRef.current = false;
  }, [resetKey]);

  useEffect(() => {
    if (mode === 'online' && remoteState) setState(remoteState as ReversiState);
  }, [mode, remoteState]);

  useEffect(() => {
    if (state.winner && !finishedRef.current) {
      finishedRef.current = true;
      playVictory();
      const outcome = state.winner === 'draw' ? 'draw' : state.winner === myDisc ? 'win' : 'loss';
      onFinish(outcome, state.statusText);
    }
  }, [state.winner, state.statusText, myDisc, onFinish]);

  useEffect(() => {
    if (mode !== 'offline' || state.winner || state.turn !== 'white') return;
    const t = window.setTimeout(() => {
      const m = chooseReversiAIMove(state);
      if (m) {
        playWoodClick();
        setState((prev) => applyReversiMove(prev, m[0], m[1]));
      }
    }, 520);
    return () => window.clearTimeout(t);
  }, [mode, state]);

  const validSet = useMemo(() => {
    if (!isMyTurn) return new Set<string>();
    return new Set(getReversiValidMoves(state.board, myDisc).map(([r, c]) => `${r},${c}`));
  }, [isMyTurn, state.board, myDisc]);

  const counts = useMemo(() => countReversiDiscs(state.board), [state.board]);

  function handlePlace(r: number, c: number) {
    if (!isMyTurn || !validSet.has(`${r},${c}`)) return;
    const next = applyReversiMove(state, r, c);
    playCapture();
    setState(next);
    if (mode === 'online') onSyncState(next);
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-8 flex flex-col items-center">
        <div className="w-full max-w-[540px] aspect-square rounded-xl p-2 bg-[#0B3B25] border-4 border-[#4A3525] shadow-2xl grid grid-cols-8 grid-rows-8 gap-1">
          {state.board.map((row, r) =>
            row.map((disc, c) => {
              const valid = validSet.has(`${r},${c}`);
              const isLast = state.lastMove?.[0] === r && state.lastMove?.[1] === c;
              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  onClick={() => handlePlace(r, c)}
                  aria-label={`Reversi row ${r + 1} col ${c + 1}`}
                  className={`rounded-md bg-[#125B3A] flex items-center justify-center relative transition-colors ${
                    valid ? 'hover:bg-[#1A734B] cursor-pointer' : 'cursor-default'
                  }`}
                >
                  {disc && (
                    <span
                      className={`w-[78%] h-[78%] rounded-full shadow-md transition-transform ${
                        disc === 'black'
                          ? 'bg-[#14171C] border border-[#475569]'
                          : 'bg-[#F5F1E8] border border-[#CBD5E1]'
                      } ${isLast ? 'ring-2 ring-[#D4A359]' : ''}`}
                    />
                  )}
                  {!disc && valid && (
                    <span className="w-3 h-3 rounded-full bg-[#D4A359]/80" />
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>

      <aside className="lg:col-span-4 bg-[#1D2127] border border-[#2C333D] rounded-2xl p-5 space-y-4">
        <div>
          <p className="text-xs text-[#8D96A3]">Match Status</p>
          <p className="mt-1 font-display text-lg font-semibold text-[#F5F1E8]">{state.statusText}</p>
          <p className="text-xs text-[#A8B0BA] mt-1">Outflank {opponentName} on highlighted felt squares.</p>
        </div>
        <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[#2C333D] font-mono tabular-nums">
          <div className="p-3 rounded-xl bg-[#16191D]">
            <span className="text-xs text-[#A8B0BA] block">Black Discs</span>
            <span className="text-2xl font-semibold text-[#F5F1E8]">{counts.black}</span>
          </div>
          <div className="p-3 rounded-xl bg-[#16191D]">
            <span className="text-xs text-[#A8B0BA] block">White Discs</span>
            <span className="text-2xl font-semibold text-[#F5F1E8]">{counts.white}</span>
          </div>
        </div>
      </aside>
    </div>
  );
}

// ============================================================================
// 4. NINE MEN'S MORRIS BOARD
// ============================================================================
const MORRIS_LINES: [number, number][] = [
  [0, 2], [2, 23], [23, 21], [21, 0],
  [3, 5], [5, 20], [20, 18], [18, 3],
  [6, 8], [8, 17], [17, 15], [15, 6],
  [1, 7], [16, 22], [9, 11], [12, 14],
];

export function NineMensMorrisBoard({
  mode,
  playerSlot,
  opponentName,
  remoteState,
  onSyncState,
  onFinish,
  resetKey,
}: GameBoardProps) {
  const [state, setState] = useState<MorrisState>(createInitialMorrisState);
  const finishedRef = useRef(false);

  const myPlayer: 1 | 2 = mode === 'offline' ? 1 : playerSlot;
  const isMyTurn = !state.winner && state.turn === myPlayer;

  useEffect(() => {
    setState(createInitialMorrisState());
    finishedRef.current = false;
  }, [resetKey]);

  useEffect(() => {
    if (mode === 'online' && remoteState) setState(remoteState as MorrisState);
  }, [mode, remoteState]);

  useEffect(() => {
    if (state.winner && !finishedRef.current) {
      finishedRef.current = true;
      playVictory();
      onFinish(state.winner === myPlayer ? 'win' : 'loss', state.statusText);
    }
  }, [state.winner, state.statusText, myPlayer, onFinish]);

  useEffect(() => {
    if (mode !== 'offline' || state.winner || state.turn !== 2) return;
    const t = window.setTimeout(() => {
      playWoodClick();
      setState((prev) => chooseMorrisAIStep(prev));
    }, 550);
    return () => window.clearTimeout(t);
  }, [mode, state]);

  const validTargets = useMemo(() => {
    if (!isMyTurn) return new Set<number>();
    if (state.phase === 'remove') return new Set(getRemovableNodes(state.nodes, myPlayer === 1 ? 2 : 1));
    if (state.phase === 'move' && state.selectedNode !== null) {
      return new Set(getMorrisValidTargets(state, state.selectedNode));
    }
    return new Set<number>();
  }, [isMyTurn, state, myPlayer]);

  function handleNodeClick(idx: number) {
    if (!isMyTurn) return;
    const next = clickMorrisNode(state, idx);
    if (next !== state) {
      if (state.phase === 'remove') playCapture();
      else playWoodClick();
      setState(next);
      if (mode === 'online') onSyncState(next);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-8 flex flex-col items-center">
        <div className="w-full max-w-[520px] aspect-square bg-[#241C16] border-4 border-[#5C4430] rounded-2xl p-4 sm:p-6 shadow-2xl relative">
          <svg viewBox="-35 -35 370 370" className="w-full h-full">
            {MORRIS_LINES.map(([a, b], i) => (
              <line
                key={i}
                x1={MORRIS_COORDS[a][0] * 50}
                y1={MORRIS_COORDS[a][1] * 50}
                x2={MORRIS_COORDS[b][0] * 50}
                y2={MORRIS_COORDS[b][1] * 50}
                stroke="#C99A49"
                strokeWidth="4"
              />
            ))}
            {MORRIS_COORDS.map(([gx, gy], idx) => {
              const cx = gx * 50;
              const cy = gy * 50;
              const occupant = state.nodes[idx];
              const isSel = state.selectedNode === idx;
              const isHighlight = validTargets.has(idx);
              return (
                <g
                  key={idx}
                  role="button"
                  tabIndex={0}
                  aria-label={`Morris node ${idx + 1} ${occupant ? (occupant === 1 ? 'Ivory' : 'Obsidian') : 'empty'}`}
                  onClick={() => handleNodeClick(idx)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleNodeClick(idx);
                    }
                  }}
                  className="cursor-pointer"
                >
                  <circle cx={cx} cy={cy} r={22} fill="transparent" />
                  <circle
                    cx={cx}
                    cy={cy}
                    r={occupant ? 17 : 8}
                    fill={
                      occupant === 1
                        ? '#F5F1E8'
                        : occupant === 2
                        ? '#171A1F'
                        : isHighlight
                        ? '#3E8E68'
                        : '#8B6B4A'
                    }
                    stroke={
                      isSel
                        ? '#D4A359'
                        : isHighlight
                        ? '#E07A5F'
                        : occupant
                        ? '#D4A359'
                        : '#C99A49'
                    }
                    strokeWidth={isSel || isHighlight ? 4 : 2}
                  />
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      <aside className="lg:col-span-4 bg-[#1D2127] border border-[#2C333D] rounded-2xl p-5 space-y-4">
        <div>
          <p className="text-xs text-[#8D96A3]">Current Phase · {state.phase}</p>
          <p className="mt-1 font-display text-lg font-semibold text-[#F5F1E8]">{state.statusText}</p>
          <p className="text-xs text-[#A8B0BA] mt-1">
            Form rows of three (Mills) to capture stones from {opponentName}.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[#2C333D] font-mono tabular-nums">
          <div className="p-3 rounded-xl bg-[#16191D]">
            <span className="text-xs text-[#A8B0BA] block">Ivory On Board</span>
            <span className="text-xl font-semibold text-[#F5F1E8]">
              {countMorrisPieces(state.nodes, 1)}{' '}
              <span className="text-xs text-[#8D96A3]">(+{state.unplaced[1]} left)</span>
            </span>
          </div>
          <div className="p-3 rounded-xl bg-[#16191D]">
            <span className="text-xs text-[#A8B0BA] block">Obsidian On Board</span>
            <span className="text-xl font-semibold text-[#F5F1E8]">
              {countMorrisPieces(state.nodes, 2)}{' '}
              <span className="text-xs text-[#8D96A3]">(+{state.unplaced[2]} left)</span>
            </span>
          </div>
        </div>
      </aside>
    </div>
  );
}
