export type BgPlayer = 1 | 2;
// Player 1 (Ivory) moves from 23 -> 0 (bears off at -1)
// Player 2 (Walnut) moves from 0 -> 23 (bears off at 24)
export interface BgPoint {
  player: BgPlayer | null;
  count: number;
}

export interface BgMove {
  from: number | 'bar';
  to: number | 'off';
  die: number;
}

export interface BackgammonState {
  points: BgPoint[]; // 0..23
  bar: { 1: number; 2: number };
  off: { 1: number; 2: number };
  turn: BgPlayer;
  dice: number[];
  remainingDice: number[];
  winner: BgPlayer | null;
  statusText: string;
}

export function createInitialBackgammonState(): BackgammonState {
  const points: BgPoint[] = Array.from({ length: 24 }, () => ({ player: null, count: 0 }));
  // Standard backgammon setup
  points[23] = { player: 1, count: 2 };
  points[12] = { player: 1, count: 5 };
  points[7] = { player: 1, count: 3 };
  points[5] = { player: 1, count: 5 };

  points[0] = { player: 2, count: 2 };
  points[11] = { player: 2, count: 5 };
  points[16] = { player: 2, count: 3 };
  points[18] = { player: 2, count: 5 };

  return {
    points,
    bar: { 1: 0, 2: 0 },
    off: { 1: 0, 2: 0 },
    turn: 1,
    dice: [],
    remainingDice: [],
    winner: null,
    statusText: 'Ivory to roll dice',
  };
}

function allInHomeBoard(state: BackgammonState, p: BgPlayer): boolean {
  if (state.bar[p] > 0) return false;
  for (let i = 0; i < 24; i++) {
    if (state.points[i].player !== p || state.points[i].count === 0) continue;
    if (p === 1 && i > 5) return false;
    if (p === 2 && i < 18) return false;
  }
  return true;
}

function canLandOn(points: BgPoint[], idx: number, p: BgPlayer): boolean {
  if (idx < 0 || idx > 23) return false;
  const pt = points[idx];
  return pt.player === null || pt.player === p || pt.count <= 1;
}

export function getBackgammonLegalMoves(state: BackgammonState): BgMove[] {
  if (state.winner || state.remainingDice.length === 0) return [];
  const p = state.turn;
  const uniqueDice = Array.from(new Set(state.remainingDice));
  const moves: BgMove[] = [];

  // Must re-enter from bar first
  if (state.bar[p] > 0) {
    for (const die of uniqueDice) {
      const target = p === 1 ? 24 - die : die - 1;
      if (canLandOn(state.points, target, p)) {
        moves.push({ from: 'bar', to: target, die });
      }
    }
    return moves;
  }

  const canBearOff = allInHomeBoard(state, p);
  for (let i = 0; i < 24; i++) {
    if (state.points[i].player !== p || state.points[i].count === 0) continue;
    for (const die of uniqueDice) {
      const target = p === 1 ? i - die : i + die;
      if (target >= 0 && target <= 23) {
        if (canLandOn(state.points, target, p)) {
          moves.push({ from: i, to: target, die });
        }
      } else if (canBearOff) {
        // Exact bear off, or overshoot if no checker further back
        const exact = (p === 1 && target === -1) || (p === 2 && target === 24);
        let hasFurther = false;
        if (p === 1) {
          for (let k = i + 1; k <= 5; k++) if (state.points[k].player === 1 && state.points[k].count > 0) hasFurther = true;
        } else {
          for (let k = 18; k < i; k++) if (state.points[k].player === 2 && state.points[k].count > 0) hasFurther = true;
        }
        if (exact || !hasFurther) {
          moves.push({ from: i, to: 'off', die });
        }
      }
    }
  }
  return moves;
}

export function rollBackgammonDice(state: BackgammonState, forced?: [number, number]): BackgammonState {
  if (state.winner || state.remainingDice.length > 0) return state;
  const d1 = forced ? forced[0] : Math.floor(Math.random() * 6) + 1;
  const d2 = forced ? forced[1] : Math.floor(Math.random() * 6) + 1;
  const remainingDice = d1 === d2 ? [d1, d1, d1, d1] : [d1, d2];
  const next: BackgammonState = {
    ...state,
    dice: [d1, d2],
    remainingDice,
    statusText: `${state.turn === 1 ? 'Ivory' : 'Walnut'} rolled ${d1}–${d2}${d1 === d2 ? ' (Doubles!)' : ''}`,
  };
  if (getBackgammonLegalMoves(next).length === 0) {
    const opp: BgPlayer = state.turn === 1 ? 2 : 1;
    return {
      ...next,
      turn: opp,
      remainingDice: [],
      statusText: `${state.turn === 1 ? 'Ivory' : 'Walnut'} rolled ${d1}–${d2} (blocked) — ${opp === 1 ? 'Ivory' : 'Walnut'} rolls`,
    };
  }
  return next;
}

export function applyBackgammonMove(state: BackgammonState, move: BgMove): BackgammonState {
  const p = state.turn;
  const opp: BgPlayer = p === 1 ? 2 : 1;
  const points = state.points.map((pt) => ({ ...pt }));
  const bar = { ...state.bar };
  const off = { ...state.off };

  if (move.from === 'bar') {
    bar[p] -= 1;
  } else {
    points[move.from].count -= 1;
    if (points[move.from].count === 0) points[move.from].player = null;
  }

  if (move.to === 'off') {
    off[p] += 1;
  } else {
    const dest = points[move.to];
    if (dest.player === opp && dest.count === 1) {
      bar[opp] += 1;
      dest.player = p;
      dest.count = 1;
    } else {
      dest.player = p;
      dest.count += 1;
    }
  }

  const remainingDice = [...state.remainingDice];
  const dIdx = remainingDice.indexOf(move.die);
  if (dIdx !== -1) remainingDice.splice(dIdx, 1);

  if (off[p] === 15) {
    return {
      ...state,
      points,
      bar,
      off,
      remainingDice: [],
      winner: p,
      statusText: `${p === 1 ? 'Ivory' : 'Walnut'} bore off all 15 checkers and won!`,
    };
  }

  const mid: BackgammonState = { ...state, points, bar, off, remainingDice };
  if (remainingDice.length === 0 || getBackgammonLegalMoves(mid).length === 0) {
    return {
      ...mid,
      turn: opp,
      remainingDice: [],
      statusText: `${opp === 1 ? 'Ivory' : 'Walnut'} to roll dice`,
    };
  }
  return {
    ...mid,
    statusText: `${p === 1 ? 'Ivory' : 'Walnut'} — ${remainingDice.length} die move${remainingDice.length > 1 ? 's' : ''} left`,
  };
}

export function chooseBackgammonAIMove(state: BackgammonState): BgMove | null {
  const moves = getBackgammonLegalMoves(state);
  if (moves.length === 0) return null;
  const p = state.turn;
  const opp: BgPlayer = p === 1 ? 2 : 1;
  let best = moves[0];
  let bestScore = -Infinity;
  for (const m of moves) {
    let score = 0;
    if (m.to === 'off') score += 90;
    else {
      const dest = state.points[m.to];
      if (dest.player === opp && dest.count === 1) score += 55; // hit blot
      if (dest.player === p && dest.count === 1) score += 35;   // make safe point
      if (dest.player === p && dest.count >= 2) score += 12;
      score += p === 2 ? m.to * 1.4 : (23 - m.to) * 1.4;
    }
    if (m.from === 'bar') score += 40;
    score += Math.random() * 4;
    if (score > bestScore) {
      bestScore = score;
      best = m;
    }
  }
  return best;
}

export function getPipCounts(state: BackgammonState): { 1: number; 2: number } {
  let p1 = state.bar[1] * 25;
  let p2 = state.bar[2] * 25;
  for (let i = 0; i < 24; i++) {
    if (state.points[i].player === 1) p1 += state.points[i].count * (i + 1);
    if (state.points[i].player === 2) p2 += state.points[i].count * (24 - i);
  }
  return { 1: p1, 2: p2 };
}
