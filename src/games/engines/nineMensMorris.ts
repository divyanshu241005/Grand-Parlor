export type MorrisPlayer = 1 | 2;

export interface MorrisState {
  nodes: (MorrisPlayer | null)[]; // 24 nodes
  turn: MorrisPlayer;
  unplaced: { 1: number; 2: number };
  phase: 'place' | 'move' | 'remove';
  selectedNode: number | null;
  winner: MorrisPlayer | null;
  statusText: string;
}

// 24 classic positions (x, y in 0..6 grid coordinates for rendering)
export const MORRIS_COORDS: [number, number][] = [
  [0, 0], [3, 0], [6, 0], // 0, 1, 2 (outer top)
  [1, 1], [3, 1], [5, 1], // 3, 4, 5 (mid top)
  [2, 2], [3, 2], [4, 2], // 6, 7, 8 (inner top)
  [0, 3], [1, 3], [2, 3], // 9, 10, 11 (left mid)
  [4, 3], [5, 3], [6, 3], // 12, 13, 14 (right mid)
  [2, 4], [3, 4], [4, 4], // 15, 16, 17 (inner bot)
  [1, 5], [3, 5], [5, 5], // 18, 19, 20 (mid bot)
  [0, 6], [3, 6], [6, 6], // 21, 22, 23 (outer bot)
];

export const MORRIS_ADJ: number[][] = [
  [1, 9],          // 0
  [0, 2, 4],       // 1
  [1, 14],         // 2
  [4, 10],         // 3
  [1, 3, 5, 7],    // 4
  [4, 13],         // 5
  [7, 11],         // 6
  [4, 6, 8],       // 7
  [7, 12],         // 8
  [0, 10, 21],     // 9
  [3, 9, 11, 18],  // 10
  [6, 10, 15],     // 11
  [8, 13, 17],     // 12
  [5, 12, 14, 20], // 13
  [2, 13, 23],     // 14
  [11, 16],        // 15
  [15, 17, 19],    // 16
  [12, 16],        // 17
  [10, 19],        // 18
  [16, 18, 20, 22],// 19
  [13, 19],        // 20
  [9, 22],         // 21
  [19, 21, 23],    // 22
  [14, 22],        // 23
];

export const MORRIS_MILLS: [number, number, number][] = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [9, 10, 11], [12, 13, 14],
  [15, 16, 17], [18, 19, 20], [21, 22, 23],
  [0, 9, 21], [3, 10, 18], [6, 11, 15],
  [1, 4, 7], [16, 19, 22],
  [8, 12, 17], [5, 13, 20], [2, 14, 23],
];

export function createInitialMorrisState(): MorrisState {
  return {
    nodes: Array(24).fill(null),
    turn: 1,
    unplaced: { 1: 9, 2: 9 },
    phase: 'place',
    selectedNode: null,
    winner: null,
    statusText: 'Ivory: Place a stone (9 left)',
  };
}

export function isPartOfMill(nodes: (MorrisPlayer | null)[], index: number, player: MorrisPlayer): boolean {
  return MORRIS_MILLS.some(
    (line) => line.includes(index) && line.every((i) => nodes[i] === player)
  );
}

export function countMorrisPieces(nodes: (MorrisPlayer | null)[], player: MorrisPlayer): number {
  return nodes.filter((n) => n === player).length;
}

export function getRemovableNodes(nodes: (MorrisPlayer | null)[], opponent: MorrisPlayer): number[] {
  const oppNodes = nodes.map((n, i) => (n === opponent ? i : -1)).filter((i) => i !== -1);
  const nonMill = oppNodes.filter((i) => !isPartOfMill(nodes, i, opponent));
  return nonMill.length > 0 ? nonMill : oppNodes;
}

export function getMorrisValidTargets(state: MorrisState, fromIndex: number): number[] {
  const myCount = countMorrisPieces(state.nodes, state.turn);
  const canFly = state.unplaced[state.turn] === 0 && myCount === 3;
  if (canFly) {
    return state.nodes.map((n, i) => (n === null ? i : -1)).filter((i) => i !== -1);
  }
  return MORRIS_ADJ[fromIndex].filter((adj) => state.nodes[adj] === null);
}

function hasAnyMove(nodes: (MorrisPlayer | null)[], unplaced: number, player: MorrisPlayer): boolean {
  if (unplaced > 0) return nodes.some((n) => n === null);
  const count = countMorrisPieces(nodes, player);
  if (count < 3) return false;
  if (count === 3) return nodes.some((n) => n === null);
  for (let i = 0; i < 24; i++) {
    if (nodes[i] === player && MORRIS_ADJ[i].some((adj) => nodes[adj] === null)) return true;
  }
  return false;
}

function finalizeTurn(
  nodes: (MorrisPlayer | null)[],
  unplaced: { 1: number; 2: number },
  current: MorrisPlayer
): MorrisState {
  const next: MorrisPlayer = current === 1 ? 2 : 1;
  const oppOnBoard = countMorrisPieces(nodes, next);
  if (unplaced[next] === 0 && (oppOnBoard < 3 || !hasAnyMove(nodes, 0, next))) {
    return {
      nodes,
      turn: next,
      unplaced,
      phase: 'move',
      selectedNode: null,
      winner: current,
      statusText: `${current === 1 ? 'Ivory' : 'Obsidian'} wins the match`,
    };
  }
  const nextPhase = unplaced[next] > 0 ? 'place' : 'move';
  const label = next === 1 ? 'Ivory' : 'Obsidian';
  const action =
    nextPhase === 'place'
      ? `Place a stone (${unplaced[next]} left)`
      : countMorrisPieces(nodes, next) === 3
      ? 'Fly any stone to an open node'
      : 'Slide a stone to an adjacent node';
  return {
    nodes,
    turn: next,
    unplaced,
    phase: nextPhase,
    selectedNode: null,
    winner: null,
    statusText: `${label}: ${action}`,
  };
}

export function clickMorrisNode(state: MorrisState, index: number): MorrisState {
  if (state.winner) return state;
  const opp: MorrisPlayer = state.turn === 1 ? 2 : 1;

  if (state.phase === 'remove') {
    const removable = getRemovableNodes(state.nodes, opp);
    if (!removable.includes(index)) return state;
    const nodes = [...state.nodes];
    nodes[index] = null;
    return finalizeTurn(nodes, state.unplaced, state.turn);
  }

  if (state.phase === 'place') {
    if (state.nodes[index] !== null) return state;
    const nodes = [...state.nodes];
    nodes[index] = state.turn;
    const unplaced = { ...state.unplaced, [state.turn]: state.unplaced[state.turn] - 1 };
    if (isPartOfMill(nodes, index, state.turn) && getRemovableNodes(nodes, opp).length > 0) {
      return {
        nodes,
        turn: state.turn,
        unplaced,
        phase: 'remove',
        selectedNode: null,
        winner: null,
        statusText: `${state.turn === 1 ? 'Ivory' : 'Obsidian'} formed a Mill — remove an enemy stone`,
      };
    }
    return finalizeTurn(nodes, unplaced, state.turn);
  }

  // Move / Fly phase
  if (state.nodes[index] === state.turn) {
    return { ...state, selectedNode: index };
  }
  if (state.selectedNode !== null && state.nodes[index] === null) {
    const targets = getMorrisValidTargets(state, state.selectedNode);
    if (!targets.includes(index)) return state;
    const nodes = [...state.nodes];
    nodes[state.selectedNode] = null;
    nodes[index] = state.turn;
    if (isPartOfMill(nodes, index, state.turn) && getRemovableNodes(nodes, opp).length > 0) {
      return {
        nodes,
        turn: state.turn,
        unplaced: state.unplaced,
        phase: 'remove',
        selectedNode: null,
        winner: null,
        statusText: `${state.turn === 1 ? 'Ivory' : 'Obsidian'} formed a Mill — remove an enemy stone`,
      };
    }
    return finalizeTurn(nodes, state.unplaced, state.turn);
  }
  return state;
}

export function chooseMorrisAIStep(state: MorrisState): MorrisState {
  if (state.winner) return state;
  const ai = state.turn;
  const opp: MorrisPlayer = ai === 1 ? 2 : 1;

  if (state.phase === 'remove') {
    const removable = getRemovableNodes(state.nodes, opp);
    if (removable.length === 0) return state;
    // Prefer removing a piece that threatens a mill
    const target = removable[Math.floor(Math.random() * removable.length)];
    return clickMorrisNode(state, target);
  }

  if (state.phase === 'place') {
    const empty = state.nodes.map((n, i) => (n === null ? i : -1)).filter((i) => i !== -1);
    // 1. Complete own mill
    for (const i of empty) {
      const test = [...state.nodes];
      test[i] = ai;
      if (isPartOfMill(test, i, ai)) return clickMorrisNode(state, i);
    }
    // 2. Block opponent mill
    for (const i of empty) {
      const test = [...state.nodes];
      test[i] = opp;
      if (isPartOfMill(test, i, opp)) return clickMorrisNode(state, i);
    }
    // 3. Prefer 4-way intersections (4, 10, 13, 19)
    const hubs = [4, 10, 13, 19].filter((i) => state.nodes[i] === null);
    const pick = hubs.length > 0 ? hubs[Math.floor(Math.random() * hubs.length)] : empty[Math.floor(Math.random() * empty.length)];
    return clickMorrisNode(state, pick);
  }

  // Move / Fly phase
  const myNodes = state.nodes.map((n, i) => (n === ai ? i : -1)).filter((i) => i !== -1);
  const candidates: [number, number][] = [];
  for (const from of myNodes) {
    for (const to of getMorrisValidTargets(state, from)) {
      candidates.push([from, to]);
    }
  }
  if (candidates.length === 0) return state;

  for (const [from, to] of candidates) {
    const test = [...state.nodes];
    test[from] = null;
    test[to] = ai;
    if (isPartOfMill(test, to, ai)) {
      return clickMorrisNode(clickMorrisNode(state, from), to);
    }
  }
  const [from, to] = candidates[Math.floor(Math.random() * candidates.length)];
  return clickMorrisNode(clickMorrisNode(state, from), to);
}
