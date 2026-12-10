import { useEffect, useMemo, useRef, useState } from 'react';
import { Dices } from 'lucide-react';
import type { GameBoardProps } from './BoardProps';
import {
  createInitialSnakeLadderState,
  applySnakeLadderRoll,
  squareToGridCoords,
  LADDERS,
  SNAKES,
  type SnakeLadderState,
} from '../../games/engines/snakeAndLadder';
import {
  createInitialLudoState,
  rollLudoDice,
  moveLudoToken,
  getLudoMovableTokens,
  chooseLudoAIToken,
  tokenToGlobalTrack,
  SAFE_GLOBAL_INDICES,
  type LudoState,
} from '../../games/engines/ludo';
import {
  createInitialBackgammonState,
  rollBackgammonDice,
  getBackgammonLegalMoves,
  applyBackgammonMove,
  chooseBackgammonAIMove,
  getPipCounts,
  type BackgammonState,
} from '../../games/engines/backgammon';
import {
  CC_HOLES,
  createInitialChineseCheckersState,
  getChineseCheckersDestinations,
  applyChineseCheckersMove,
  chooseChineseCheckersAIMove,
  type ChineseCheckersState,
} from '../../games/engines/chineseCheckers';
import { playCapture, playDiceRoll, playVictory, playWoodClick } from '../../games/sound';

// ============================================================================
// 9. SNAKE AND LADDER BOARD
// ============================================================================
export function SnakeAndLadderBoard({
  mode,
  playerSlot,
  opponentName,
  remoteState,
  onSyncState,
  onFinish,
  resetKey,
}: GameBoardProps) {
  const [state, setState] = useState<SnakeLadderState>(createInitialSnakeLadderState);
  const finishedRef = useRef(false);

  const myPlayer: 1 | 2 = mode === 'offline' ? 1 : playerSlot;
  const isMyTurn = !state.winner && state.turn === myPlayer;

  useEffect(() => {
    setState(createInitialSnakeLadderState());
    finishedRef.current = false;
  }, [resetKey]);

  useEffect(() => {
    if (mode === 'online' && remoteState) setState(remoteState as SnakeLadderState);
  }, [mode, remoteState]);

  useEffect(() => {
    if (state.winner && !finishedRef.current) {
      finishedRef.current = true;
      playVictory();
      onFinish(state.winner === myPlayer ? 'win' : 'loss', state.lastEvent);
    }
  }, [state.winner, state.lastEvent, myPlayer, onFinish]);

  useEffect(() => {
    if (mode !== 'offline' || state.winner || state.turn !== 2) return;
    const t = window.setTimeout(() => {
      playDiceRoll();
      setState((prev) => applySnakeLadderRoll(prev));
    }, 680);
    return () => window.clearTimeout(t);
  }, [mode, state]);

  function roll() {
    if (!isMyTurn) return;
    playDiceRoll();
    const next = applySnakeLadderRoll(state);
    setState(next);
    if (mode === 'online') onSyncState(next);
  }

  const cells = useMemo(() => {
    const arr: { sq: number; row: number; col: number }[] = [];
    for (let sq = 1; sq <= 100; sq++) {
      const { row, col } = squareToGridCoords(sq);
      arr.push({ sq, row, col });
    }
    return arr;
  }, []);

  const toSvgCenter = (sq: number) => {
    const { row, col } = squareToGridCoords(sq);
    return { x: col * 50 + 25, y: row * 50 + 25 };
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-8 flex flex-col items-center">
        <div className="w-full max-w-[540px] aspect-square rounded-xl overflow-hidden border-4 border-[#4A3525] bg-[#1A261E] shadow-2xl relative">
          <svg viewBox="0 0 500 500" className="w-full h-full">
            {cells.map(({ sq, row, col }) => {
              const alt = (row + col) % 2 === 0;
              return (
                <g key={sq}>
                  <rect
                    x={col * 50}
                    y={row * 50}
                    width={50}
                    height={50}
                    fill={sq === 100 ? '#D4A359' : alt ? '#233429' : '#1B2820'}
                    stroke="#2F4638"
                    strokeWidth="1"
                  />
                  <text
                    x={col * 50 + 5}
                    y={row * 50 + 13}
                    fontSize="10"
                    fontFamily="JetBrains Mono, monospace"
                    fill={sq === 100 ? '#16191D' : '#94A89B'}
                    fontWeight={sq === 100 ? '700' : '500'}
                  >
                    {sq}
                  </text>
                </g>
              );
            })}

            {/* Ladders */}
            {Object.entries(LADDERS).map(([fromS, toS]) => {
              const a = toSvgCenter(Number(fromS));
              const b = toSvgCenter(toS);
              const dx = b.x - a.x;
              const dy = b.y - a.y;
              const len = Math.hypot(dx, dy) || 1;
              const nx = (-dy / len) * 5;
              const ny = (dx / len) * 5;
              return (
                <g key={`lad-${fromS}`} opacity={0.9}>
                  <line x1={a.x + nx} y1={a.y + ny} x2={b.x + nx} y2={b.y + ny} stroke="#D4A359" strokeWidth="3" />
                  <line x1={a.x - nx} y1={a.y - ny} x2={b.x - nx} y2={b.y - ny} stroke="#D4A359" strokeWidth="3" />
                  {[0.2, 0.4, 0.6, 0.8].map((t) => {
                    const rx = a.x + dx * t;
                    const ry = a.y + dy * t;
                    return (
                      <line
                        key={t}
                        x1={rx + nx}
                        y1={ry + ny}
                        x2={rx - nx}
                        y2={ry - ny}
                        stroke="#E7C986"
                        strokeWidth="2"
                      />
                    );
                  })}
                </g>
              );
            })}

            {/* Snakes */}
            {Object.entries(SNAKES).map(([fromS, toS]) => {
              const a = toSvgCenter(Number(fromS));
              const b = toSvgCenter(toS);
              const mx = (a.x + b.x) / 2 + 24;
              const my = (a.y + b.y) / 2 - 14;
              return (
                <g key={`snk-${fromS}`} opacity={0.9}>
                  <path
                    d={`M ${a.x} ${a.y} Q ${mx} ${my} ${b.x} ${b.y}`}
                    fill="none"
                    stroke="#C84B31"
                    strokeWidth="5"
                    strokeLinecap="round"
                  />
                  <circle cx={a.x} cy={a.y} r="5.5" fill="#E07A5F" />
                </g>
              );
            })}

            {/* Player Tokens */}
            {([1, 2] as const).map((p) => {
              const pos = toSvgCenter(state.positions[p]);
              const offset = p === 1 ? -8 : 8;
              return (
                <g key={`tok-${p}`}>
                  <circle
                    cx={pos.x + offset}
                    cy={pos.y + 8}
                    r={11}
                    fill={p === 1 ? '#D4A359' : '#C84B31'}
                    stroke="#F5F1E8"
                    strokeWidth="2.5"
                  />
                  <text
                    x={pos.x + offset}
                    y={pos.y + 12}
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="700"
                    fill="#16191D"
                  >
                    {p === 1 ? 'P1' : 'P2'}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      <aside className="lg:col-span-4 bg-[#1D2127] border border-[#2C333D] rounded-2xl p-5 space-y-4">
        <div>
          <p className="text-xs text-[#8D96A3]">Latest Event</p>
          <p className="mt-1 font-display text-base font-semibold text-[#F5F1E8]">{state.lastEvent}</p>
        </div>

        <button
          type="button"
          disabled={!isMyTurn}
          onClick={roll}
          className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#D4A359] text-[#16191D] font-semibold text-sm hover:bg-[#E0B572] disabled:opacity-45 inline-flex items-center justify-center gap-2 transition-colors"
        >
          <Dices className="w-5 h-5" />
          {isMyTurn ? 'Roll Die' : `${opponentName} rolling...`}
        </button>

        <div className="grid grid-cols-2 gap-3 font-mono tabular-nums">
          <div className="p-3 rounded-xl bg-[#16191D]">
            <span className="text-xs text-[#D4A359] block">Gold (You)</span>
            <span className="text-2xl font-semibold text-[#F5F1E8]">Sq {state.positions[1]}</span>
          </div>
          <div className="p-3 rounded-xl bg-[#16191D]">
            <span className="text-xs text-[#E07A5F] block">Crimson</span>
            <span className="text-2xl font-semibold text-[#F5F1E8]">Sq {state.positions[2]}</span>
          </div>
        </div>

        {state.history.length > 0 && (
          <div className="pt-3 border-t border-[#2C333D] space-y-1 max-h-36 overflow-y-auto text-xs text-[#A8B0BA]">
            {state.history.map((h, i) => (
              <p key={i}>{h}</p>
            ))}
          </div>
        )}
      </aside>
    </div>
  );
}

// ============================================================================
// 10. LUDO BOARD
// ============================================================================
// Perimeter 52-square classic cross coordinates on a 15x15 grid
const LUDO_MAIN_PATH: [number, number][] = [
  [6, 1], [6, 2], [6, 3], [6, 4], [6, 5],
  [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6],
  [0, 7], [0, 8],
  [1, 8], [2, 8], [3, 8], [4, 8], [5, 8],
  [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14],
  [7, 14], [8, 14],
  [8, 13], [8, 12], [8, 11], [8, 10], [8, 9],
  [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8],
  [14, 7], [14, 6],
  [13, 6], [12, 6], [11, 6], [10, 6], [9, 6],
  [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0],
  [7, 0], [6, 0],
];

function getLudoTokenCoords(player: 1 | 2, tokenIdx: number, progress: number): [number, number] {
  if (progress === -1) {
    // Base yard positions
    const p1Bases: [number, number][] = [[1.5, 1.5], [1.5, 3.5], [3.5, 1.5], [3.5, 3.5]];
    const p2Bases: [number, number][] = [[10.5, 10.5], [10.5, 12.5], [12.5, 10.5], [12.5, 12.5]];
    return player === 1 ? p1Bases[tokenIdx] : p2Bases[tokenIdx];
  }
  if (progress === 56) {
    return player === 1 ? [7, 6.4] : [7, 7.6];
  }
  if (progress >= 51) {
    const step = progress - 50; // 1..5
    return player === 1 ? [7, step] : [7, 14 - step];
  }
  const globalIdx = tokenToGlobalTrack(player, progress) ?? 0;
  return LUDO_MAIN_PATH[globalIdx];
}

export function LudoBoard({
  mode,
  playerSlot,
  opponentName,
  remoteState,
  onSyncState,
  onFinish,
  resetKey,
}: GameBoardProps) {
  const [state, setState] = useState<LudoState>(createInitialLudoState);
  const finishedRef = useRef(false);

  const myPlayer: 1 | 2 = mode === 'offline' ? 1 : playerSlot;
  const isMyTurn = !state.winner && state.turn === myPlayer;

  useEffect(() => {
    setState(createInitialLudoState());
    finishedRef.current = false;
  }, [resetKey]);

  useEffect(() => {
    if (mode === 'online' && remoteState) setState(remoteState as LudoState);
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
      if (state.phase === 'roll') {
        playDiceRoll();
        setState((prev) => rollLudoDice(prev));
      } else {
        const tok = chooseLudoAIToken(state);
        if (tok !== -1) {
          playWoodClick();
          setState((prev) => moveLudoToken(prev, tok));
        }
      }
    }, 580);
    return () => window.clearTimeout(t);
  }, [mode, state]);

  const movable = useMemo(() => (isMyTurn ? getLudoMovableTokens(state) : []), [isMyTurn, state]);

  function handleRoll() {
    if (!isMyTurn || state.phase !== 'roll') return;
    playDiceRoll();
    const next = rollLudoDice(state);
    setState(next);
    if (mode === 'online') onSyncState(next);
  }

  function handleSelectToken(idx: number) {
    if (!isMyTurn || !movable.includes(idx)) return;
    playCapture();
    const next = moveLudoToken(state, idx);
    setState(next);
    if (mode === 'online') onSyncState(next);
  }

  const cell = 32;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-8 flex flex-col items-center">
        <div className="w-full max-w-[500px] aspect-square rounded-xl overflow-hidden border-4 border-[#4A3525] bg-[#F5F1E8] shadow-2xl">
          <svg viewBox={`0 0 ${15 * cell} ${15 * cell}`} className="w-full h-full">
            {/* 4 Corner Yards */}
            <rect x={0} y={0} width={6 * cell} height={6 * cell} fill="#B93E2A" />
            <rect x={cell * 0.8} y={cell * 0.8} width={4.4 * cell} height={4.4 * cell} rx={12} fill="#F5F1E8" />
            <rect x={9 * cell} y={0} width={6 * cell} height={6 * cell} fill="#3E8E68" />
            <rect x={9.8 * cell} y={0.8 * cell} width={4.4 * cell} height={4.4 * cell} rx={12} fill="#F5F1E8" />
            <rect x={0} y={9 * cell} width={6 * cell} height={6 * cell} fill="#D4A359" />
            <rect x={0.8 * cell} y={9.8 * cell} width={4.4 * cell} height={4.4 * cell} rx={12} fill="#F5F1E8" />
            <rect x={9 * cell} y={9 * cell} width={6 * cell} height={6 * cell} fill="#2E5A88" />
            <rect x={9.8 * cell} y={9.8 * cell} width={4.4 * cell} height={4.4 * cell} rx={12} fill="#F5F1E8" />

            {/* Main Track Cells */}
            {LUDO_MAIN_PATH.map(([r, c], idx) => (
              <g key={idx}>
                <rect
                  x={c * cell}
                  y={r * cell}
                  width={cell}
                  height={cell}
                  fill={
                    idx === 0
                      ? '#B93E2A'
                      : idx === 26
                      ? '#2E5A88'
                      : SAFE_GLOBAL_INDICES.has(idx)
                      ? '#E7DFCE'
                      : '#FAF7F0'
                  }
                  stroke="#CBD5E1"
                  strokeWidth="1"
                />
                {SAFE_GLOBAL_INDICES.has(idx) && (
                  <text
                    x={c * cell + cell / 2}
                    y={r * cell + cell / 2 + 5}
                    textAnchor="middle"
                    fontSize="14"
                    fill={idx === 0 || idx === 26 ? '#F5F1E8' : '#A67B4B'}
                  >
                    ★
                  </text>
                )}
              </g>
            ))}

            {/* Home Stretches */}
            {[1, 2, 3, 4, 5].map((col) => (
              <rect key={`r-${col}`} x={col * cell} y={7 * cell} width={cell} height={cell} fill="#E7A196" stroke="#CBD5E1" />
            ))}
            {[9, 10, 11, 12, 13].map((col) => (
              <rect key={`b-${col}`} x={col * cell} y={7 * cell} width={cell} height={cell} fill="#95B8D8" stroke="#CBD5E1" />
            ))}

            {/* Center Home Star */}
            <rect x={6 * cell} y={6 * cell} width={3 * cell} height={3 * cell} fill="#1D2127" stroke="#D4A359" strokeWidth="2" />
            <polygon points={`${6 * cell},${6 * cell} ${7.5 * cell},${7.5 * cell} ${6 * cell},${9 * cell}`} fill="#B93E2A" />
            <polygon points={`${9 * cell},${6 * cell} ${7.5 * cell},${7.5 * cell} ${9 * cell},${9 * cell}`} fill="#2E5A88" />
            <polygon points={`${6 * cell},${6 * cell} ${9 * cell},${6 * cell} ${7.5 * cell},${7.5 * cell}`} fill="#3E8E68" />
            <polygon points={`${6 * cell},${9 * cell} ${9 * cell},${9 * cell} ${7.5 * cell},${7.5 * cell}`} fill="#D4A359" />

            {/* Tokens */}
            {([1, 2] as const).map((p) =>
              state.tokens[p].map((prog, idx) => {
                const [r, c] = getLudoTokenCoords(p, idx, prog);
                const cx = c * cell + cell / 2;
                const cy = r * cell + cell / 2;
                const canMove = isMyTurn && p === myPlayer && movable.includes(idx);
                return (
                  <g
                    key={`p${p}-t${idx}`}
                    role={canMove ? 'button' : undefined}
                    tabIndex={canMove ? 0 : undefined}
                    aria-label={`Player ${p} token ${idx + 1}`}
                    onClick={() => canMove && handleSelectToken(idx)}
                    className={canMove ? 'cursor-pointer' : ''}
                  >
                    {canMove && (
                      <circle cx={cx} cy={cy} r={14} fill="none" stroke="#16191D" strokeWidth="3" strokeDasharray="4 2" />
                    )}
                    <circle
                      cx={cx}
                      cy={cy}
                      r={10.5}
                      fill={p === 1 ? '#B93E2A' : '#2E5A88'}
                      stroke="#FFFFFF"
                      strokeWidth="2.5"
                    />
                    <text x={cx} y={cy + 3.5} textAnchor="middle" fontSize="9" fontWeight="700" fill="#FFFFFF">
                      {idx + 1}
                    </text>
                  </g>
                );
              })
            )}
          </svg>
        </div>
      </div>

      <aside className="lg:col-span-4 bg-[#1D2127] border border-[#2C333D] rounded-2xl p-5 space-y-4">
        <div>
          <p className="text-xs text-[#8D96A3]">Ludo Table</p>
          <p className="mt-1 font-display text-lg font-semibold text-[#F5F1E8]">{state.statusText}</p>
          <p className="text-xs text-[#A8B0BA] mt-1">
            Last roll: <span className="font-mono font-bold text-[#D4A359]">{state.dice ?? '—'}</span> · Playing vs {opponentName}
          </p>
        </div>

        <button
          type="button"
          disabled={!isMyTurn || state.phase !== 'roll'}
          onClick={handleRoll}
          className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#D4A359] text-[#16191D] font-semibold text-sm hover:bg-[#E0B572] disabled:opacity-45 inline-flex items-center justify-center gap-2 transition-colors"
        >
          <Dices className="w-5 h-5" />
          Roll Ludo Die
        </button>

        {isMyTurn && state.phase === 'move' && movable.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-[#2C333D]">
            <p className="text-xs text-[#A8B0BA]">Choose token to advance {state.dice} steps:</p>
            <div className="grid grid-cols-2 gap-2">
              {movable.map((idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSelectToken(idx)}
                  className="min-h-[44px] rounded-xl bg-[#16191D] border border-[#D4A359] text-xs font-semibold text-[#F5F1E8] hover:bg-[#262C34]"
                >
                  Token #{idx + 1} ({state.tokens[myPlayer][idx] === -1 ? 'Deploy' : `Sq ${state.tokens[myPlayer][idx]}`})
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[#2C333D] font-mono text-xs tabular-nums">
          <div className="p-3 rounded-xl bg-[#16191D]">
            <span className="text-[#E07A5F] block">Ruby Home</span>
            <span className="text-xl font-semibold text-[#F5F1E8]">
              {state.tokens[1].filter((v) => v === 56).length}/4
            </span>
          </div>
          <div className="p-3 rounded-xl bg-[#16191D]">
            <span className="text-[#6BA3BE] block">Sapphire Home</span>
            <span className="text-xl font-semibold text-[#F5F1E8]">
              {state.tokens[2].filter((v) => v === 56).length}/4
            </span>
          </div>
        </div>
      </aside>
    </div>
  );
}

// ============================================================================
// 11. BACKGAMMON BOARD
// ============================================================================
export function BackgammonBoard({
  mode,
  playerSlot,
  opponentName,
  remoteState,
  onSyncState,
  onFinish,
  resetKey,
}: GameBoardProps) {
  const [state, setState] = useState<BackgammonState>(createInitialBackgammonState);
  const [selectedFrom, setSelectedFrom] = useState<number | 'bar' | null>(null);
  const finishedRef = useRef(false);

  const myPlayer: 1 | 2 = mode === 'offline' ? 1 : playerSlot;
  const isMyTurn = !state.winner && state.turn === myPlayer;

  useEffect(() => {
    setState(createInitialBackgammonState());
    setSelectedFrom(null);
    finishedRef.current = false;
  }, [resetKey]);

  useEffect(() => {
    if (mode === 'online' && remoteState) {
      setState(remoteState as BackgammonState);
      setSelectedFrom(null);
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
    if (mode !== 'offline' || state.winner || state.turn !== 2) return;
    const t = window.setTimeout(() => {
      if (state.remainingDice.length === 0) {
        playDiceRoll();
        setState((prev) => rollBackgammonDice(prev));
      } else {
        const m = chooseBackgammonAIMove(state);
        if (m) {
          playWoodClick();
          setState((prev) => applyBackgammonMove(prev, m));
        }
      }
    }, 580);
    return () => window.clearTimeout(t);
  }, [mode, state]);

  const legalMoves = useMemo(() => (isMyTurn ? getBackgammonLegalMoves(state) : []), [isMyTurn, state]);
  const movesFromSel = useMemo(
    () => (selectedFrom !== null ? legalMoves.filter((m) => m.from === selectedFrom) : []),
    [legalMoves, selectedFrom]
  );
  const pips = useMemo(() => getPipCounts(state), [state]);

  function handleRoll() {
    if (!isMyTurn || state.remainingDice.length > 0) return;
    playDiceRoll();
    const next = rollBackgammonDice(state);
    setState(next);
    if (next.bar[myPlayer] > 0) setSelectedFrom('bar');
    if (mode === 'online') onSyncState(next);
  }

  function handlePointClick(ptIdx: number) {
    if (!isMyTurn || state.remainingDice.length === 0) return;
    const move = movesFromSel.find((m) => m.to === ptIdx);
    if (move) {
      const next = applyBackgammonMove(state, move);
      playCapture();
      setState(next);
      setSelectedFrom(next.bar[myPlayer] > 0 ? 'bar' : null);
      if (mode === 'online') onSyncState(next);
      return;
    }
    if (legalMoves.some((m) => m.from === ptIdx)) {
      setSelectedFrom(ptIdx);
      playWoodClick();
    }
  }

  function handleBearOff() {
    const move = movesFromSel.find((m) => m.to === 'off');
    if (!move) return;
    const next = applyBackgammonMove(state, move);
    playCapture();
    setState(next);
    setSelectedFrom(null);
    if (mode === 'online') onSyncState(next);
  }

  const topPoints = [12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23];
  const botPoints = [11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0];

  const renderPoint = (idx: number, isTop: boolean) => {
    const pt = state.points[idx];
    const isSel = selectedFrom === idx;
    const isTarget = movesFromSel.some((m) => m.to === idx);
    const hasMove = legalMoves.some((m) => m.from === idx);
    const shown = Math.min(pt.count, 5);

    return (
      <button
        key={idx}
        type="button"
        onClick={() => handlePointClick(idx)}
        aria-label={`Point ${idx + 1} (${pt.count} ${pt.player === 1 ? 'Ivory' : pt.player === 2 ? 'Walnut' : 'empty'})`}
        className={`relative h-36 sm:h-44 flex flex-col items-center ${
          isTop ? 'justify-start pt-1' : 'justify-end pb-1'
        } transition-colors ${isTarget ? 'bg-[#3E8E68]/30' : isSel ? 'bg-[#D4A359]/25' : ''}`}
      >
        <div
          aria-hidden="true"
          className={`absolute inset-x-0.5 ${isTop ? 'top-0' : 'bottom-0'} h-[84%] pointer-events-none`}
          style={{
            clipPath: isTop ? 'polygon(0 0, 100% 0, 50% 100%)' : 'polygon(50% 0, 100% 100%, 0 100%)',
            backgroundColor: idx % 2 === 0 ? '#8C3B2B' : '#C99A49',
            opacity: 0.72,
          }}
        />
        <div className={`relative z-10 flex flex-col ${isTop ? '' : 'flex-col-reverse'} items-center gap-0.5`}>
          {Array.from({ length: shown }).map((_, k) => (
            <span
              key={k}
              className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full border-2 flex items-center justify-center text-[10px] font-mono font-bold shadow ${
                pt.player === 1
                  ? 'bg-[#F5F1E8] border-[#A67B4B] text-[#16191D]'
                  : 'bg-[#261D17] border-[#D4A359] text-[#F5F1E8]'
              } ${hasMove && k === shown - 1 ? 'ring-2 ring-[#3E8E68]' : ''}`}
            >
              {k === shown - 1 && pt.count > 5 ? pt.count : ''}
            </span>
          ))}
        </div>
        <span className="sr-only">Point {idx + 1}</span>
      </button>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#1D2127] border border-[#2C333D] rounded-2xl p-4">
        <div>
          <p className="font-display text-lg font-semibold text-[#F5F1E8]">{state.statusText}</p>
          <p className="text-xs text-[#A8B0BA] font-mono tabular-nums">
            Ivory Pips: {pips[1]} (Off {state.off[1]}/15) · Walnut Pips: {pips[2]} (Off {state.off[2]}/15) · vs {opponentName}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {state.remainingDice.length > 0 && (
            <div className="flex items-center gap-1.5 font-mono text-sm">
              {state.remainingDice.map((d, i) => (
                <span key={i} className="w-8 h-8 rounded-lg bg-[#F5F1E8] text-[#16191D] font-bold flex items-center justify-center">
                  {d}
                </span>
              ))}
            </div>
          )}
          <button
            type="button"
            disabled={!isMyTurn || state.remainingDice.length > 0}
            onClick={handleRoll}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#D4A359] text-[#16191D] font-semibold text-sm hover:bg-[#E0B572] disabled:opacity-45 inline-flex items-center gap-2"
          >
            <Dices className="w-4 h-4" />
            Roll Dice
          </button>
          {movesFromSel.some((m) => m.to === 'off') && (
            <button
              type="button"
              onClick={handleBearOff}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0F5132] text-[#F5F1E8] font-semibold text-sm"
            >
              Bear Off Checker
            </button>
          )}
        </div>
      </div>

      {/* Backgammon Board Surface */}
      <div className="bg-[#0F4730] border-4 border-[#5C4430] rounded-2xl p-2 sm:p-3 shadow-2xl overflow-x-auto">
        <div className="min-w-[540px] space-y-3">
          <div className="grid grid-cols-13 gap-0.5">
            {topPoints.slice(0, 6).map((idx) => renderPoint(idx, true))}
            <button
              type="button"
              onClick={() => state.bar[myPlayer] > 0 && setSelectedFrom('bar')}
              className="bg-[#3B2A1E] rounded flex flex-col items-center justify-center text-[10px] font-mono text-[#D4A359]"
            >
              BAR
              <span>I:{state.bar[1]}</span>
              <span>W:{state.bar[2]}</span>
            </button>
            {topPoints.slice(6).map((idx) => renderPoint(idx, true))}
          </div>

          <div className="grid grid-cols-13 gap-0.5">
            {botPoints.slice(0, 6).map((idx) => renderPoint(idx, false))}
            <div className="bg-[#3B2A1E] rounded flex items-center justify-center text-[10px] font-mono text-[#A8B0BA]">
              OFF {state.off[1]}:{state.off[2]}
            </div>
            {botPoints.slice(6).map((idx) => renderPoint(idx, false))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 12. CHINESE CHECKERS (121-HOLE HEX STAR)
// ============================================================================
export function ChineseCheckersBoard({
  mode,
  playerSlot,
  opponentName,
  remoteState,
  onSyncState,
  onFinish,
  resetKey,
}: GameBoardProps) {
  const [state, setState] = useState<ChineseCheckersState>(createInitialChineseCheckersState);
  const [selected, setSelected] = useState<string | null>(null);
  const finishedRef = useRef(false);

  const myPlayer: 1 | 2 = mode === 'offline' ? 1 : playerSlot;
  const isMyTurn = !state.winner && state.turn === myPlayer;

  useEffect(() => {
    setState(createInitialChineseCheckersState());
    setSelected(null);
    finishedRef.current = false;
  }, [resetKey]);

  useEffect(() => {
    if (mode === 'online' && remoteState) {
      setState(remoteState as ChineseCheckersState);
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
    if (mode !== 'offline' || state.winner || state.turn !== 2) return;
    const t = window.setTimeout(() => {
      const m = chooseChineseCheckersAIMove(state);
      if (m) {
        playWoodClick();
        setState((prev) => applyChineseCheckersMove(prev, m.from, m.to));
      }
    }, 520);
    return () => window.clearTimeout(t);
  }, [mode, state]);

  const destinations = useMemo(() => {
    if (!selected || !isMyTurn) return new Set<string>();
    return new Set(getChineseCheckersDestinations(state.board, selected));
  }, [selected, isMyTurn, state.board]);

  function handleHoleClick(key: string) {
    if (!isMyTurn) return;
    if (selected && destinations.has(key)) {
      const next = applyChineseCheckersMove(state, selected, key);
      playCapture();
      setState(next);
      setSelected(null);
      if (mode === 'online') onSyncState(next);
      return;
    }
    if (state.board[key] === myPlayer) {
      setSelected(key);
      playWoodClick();
    } else {
      setSelected(null);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-8 flex flex-col items-center">
        <div className="w-full max-w-[540px] aspect-square bg-[#1E2524] border-4 border-[#4A3525] rounded-2xl p-3 shadow-2xl">
          <svg viewBox="-195 -205 390 410" className="w-full h-full">
            {CC_HOLES.map((hole) => {
              const marble = state.board[hole.key];
              const isSel = selected === hole.key;
              const isDest = destinations.has(hole.key);
              const baseFill =
                hole.zone === 'north'
                  ? '#3A2E20'
                  : hole.zone === 'south'
                  ? '#1A3529'
                  : '#273133';
              return (
                <g
                  key={hole.key}
                  role="button"
                  tabIndex={0}
                  aria-label={`Star hole ${hole.q},${hole.r}`}
                  onClick={() => handleHoleClick(hole.key)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleHoleClick(hole.key);
                    }
                  }}
                  className="cursor-pointer"
                >
                  <circle
                    cx={hole.x}
                    cy={hole.y}
                    r={10.5}
                    fill={
                      marble === 1
                        ? '#3E8E68'
                        : marble === 2
                        ? '#D4A359'
                        : isDest
                        ? '#6BA3BE'
                        : baseFill
                    }
                    stroke={
                      isSel
                        ? '#FFFFFF'
                        : isDest
                        ? '#F5F1E8'
                        : marble
                        ? '#F5F1E8'
                        : '#475569'
                    }
                    strokeWidth={isSel ? 3 : 1.5}
                  />
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      <aside className="lg:col-span-4 bg-[#1D2127] border border-[#2C333D] rounded-2xl p-5 space-y-4">
        <div>
          <p className="text-xs text-[#8D96A3]">Star Hop Progress</p>
          <p className="mt-1 font-display text-lg font-semibold text-[#F5F1E8]">{state.statusText}</p>
          <p className="text-xs text-[#A8B0BA] mt-1">
            Tap any of your Jade marbles to highlight single steps and multi-hop chain leaps across {opponentName}.
          </p>
        </div>
        <div className="p-3 rounded-xl bg-[#16191D] font-mono text-xs text-[#A8B0BA] tabular-nums">
          Total Turns Taken: <span className="text-[#F5F1E8] font-semibold">{state.moveCount}</span>
        </div>
      </aside>
    </div>
  );
}
