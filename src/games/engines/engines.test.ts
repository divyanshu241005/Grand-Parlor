import test from 'node:test';
import assert from 'node:assert/strict';

import {
  createInitialChessState,
  getLegalChessMoves,
  applyChessMove,
  chooseChessAIMove,
} from './chess';
import {
  createInitialCheckersState,
  getCheckersLegalMoves,
  applyCheckersMove,
} from './checkers';
import {
  createInitialReversiState,
  getReversiValidMoves,
  applyReversiMove,
  countReversiDiscs,
} from './reversi';
import {
  createInitialFourInRowState,
  applyFourInRowMove,
} from './fourInRow';
import {
  createInitialTicTacToeState,
  applyTicTacToeMove,
  chooseTicTacToeAIMove,
} from './ticTacToe';
import {
  createInitialDotsState,
  applyDotsMove,
} from './dotsAndBoxes';
import {
  createInitialMorrisState,
  clickMorrisNode,
  isPartOfMill,
} from './nineMensMorris';
import {
  createSudokuState,
  setSudokuCell,
  applySudokuHint,
  getSudokuConflicts,
} from './sudoku';
import {
  createInitialSnakeLadderState,
  applySnakeLadderRoll,
} from './snakeAndLadder';
import {
  createInitialLudoState,
  rollLudoDice,
  moveLudoToken,
} from './ludo';
import {
  createInitialMonopolyState,
  rollMonopolyDice,
  resolveMonopolyPurchase,
} from './monopoly';
import {
  createInitialClueState,
  makeClueSuggestion,
  makeClueAccusation,
} from './clue';
import {
  createInitialBackgammonState,
  rollBackgammonDice,
  getBackgammonLegalMoves,
  applyBackgammonMove,
} from './backgammon';
import {
  CC_HOLES,
  createInitialChineseCheckersState,
  getChineseCheckersDestinations,
  applyChineseCheckersMove,
} from './chineseCheckers';
import {
  STARTER_CREST_PRESETS,
  parseLayeredSvg,
  toggleSvgLayerVisibility,
  reorderSvgLayer,
  updateSvgLayerText,
  updateSvgLayerFill,
  serializeLayeredSvg,
} from '../../utils/svgLayers';

test('Chess: initial position has 20 legal moves and AI responds legally', () => {
  const s0 = createInitialChessState();
  const legal = getLegalChessMoves(s0);
  assert.equal(legal.length, 20);
  const e2e4 = legal.find((m) => m.from[0] === 6 && m.from[1] === 4 && m.to[0] === 4 && m.to[1] === 4);
  assert.ok(e2e4);
  const s1 = applyChessMove(s0, e2e4);
  assert.equal(s1.turn, 'b');
  const aiMove = chooseChessAIMove(s1);
  assert.ok(aiMove);
  const s2 = applyChessMove(s1, aiMove);
  assert.equal(s2.turn, 'w');
  assert.equal(s2.history.length, 2);
});

test('Checkers: initial position has 7 legal moves and applies step', () => {
  const s0 = createInitialCheckersState();
  const moves = getCheckersLegalMoves(s0);
  assert.equal(moves.length, 7);
  const s1 = applyCheckersMove(s0, moves[0]);
  assert.equal(s1.turn, 'black');
});

test('Reversi: opening black move flips a white disc to 4-1', () => {
  const s0 = createInitialReversiState();
  const valid = getReversiValidMoves(s0.board, 'black');
  assert.equal(valid.length, 4);
  const s1 = applyReversiMove(s0, valid[0][0], valid[0][1]);
  const counts = countReversiDiscs(s1.board);
  assert.equal(counts.black, 4);
  assert.equal(counts.white, 1);
});

test('Four in a Row: vertical connect-4 wins immediately', () => {
  let s = createInitialFourInRowState();
  for (let i = 0; i < 3; i++) {
    s = applyFourInRowMove(s, 0); // P1 col 0
    s = applyFourInRowMove(s, 1); // P2 col 1
  }
  s = applyFourInRowMove(s, 0); // P1 4th in col 0
  assert.equal(s.winner, 1);
  assert.equal(s.winningCells.length, 4);
});

test('Tic Tac Toe: minimax blocks immediate threat', () => {
  let s = createInitialTicTacToeState(3);
  s = applyTicTacToeMove(s, 0); // X
  s = applyTicTacToeMove(s, 4); // O center
  s = applyTicTacToeMove(s, 1); // X threatens index 2
  const aiMove = chooseTicTacToeAIMove(s, 'hard');
  assert.equal(aiMove, 2);
});

test('Dots and Boxes: completing 4th side scores a box and keeps turn', () => {
  let s = createInitialDotsState(4);
  s = applyDotsMove(s, { orientation: 'h', r: 0, c: 0 });
  s = applyDotsMove(s, { orientation: 'h', r: 1, c: 0 });
  s = applyDotsMove(s, { orientation: 'v', r: 0, c: 0 });
  const scorer = s.turn;
  s = applyDotsMove(s, { orientation: 'v', r: 0, c: 1 });
  assert.equal(s.scores[scorer], 1);
  assert.equal(s.turn, scorer);
});

test("Nine Men's Morris: forming a mill triggers remove phase", () => {
  let s = createInitialMorrisState();
  s = clickMorrisNode(s, 0); // P1
  s = clickMorrisNode(s, 3); // P2
  s = clickMorrisNode(s, 1); // P1
  s = clickMorrisNode(s, 4); // P2
  s = clickMorrisNode(s, 2); // P1 completes 0-1-2 mill!
  assert.equal(isPartOfMill(s.nodes, 2, 1), true);
  assert.equal(s.phase, 'remove');
  assert.equal(s.turn, 1);
});

test('Sudoku: detects conflicts and hints solve cells', () => {
  let s = createSudokuState('easy');
  const emptyIdx = s.puzzle.findIndex((v) => v === 0);
  const wrongVal = s.solution[emptyIdx] === 9 ? 1 : 9;
  const sBad = setSudokuCell(s, emptyIdx, wrongVal);
  assert.ok(sBad.mistakes >= 1);
  // Put duplicate 5 in row 0 (cell 0 is 5)
  const sDup = setSudokuCell(s, 2, 5);
  assert.ok(getSudokuConflicts(sDup.values).has(2));
  const sHint = applySudokuHint(s, emptyIdx);
  assert.equal(sHint.values[emptyIdx], s.solution[emptyIdx]);
});

test('Snake and Ladder: climbs ladder from 1 -> 4 -> 25', () => {
  const s0 = createInitialSnakeLadderState();
  const s1 = applySnakeLadderRoll(s0, 3);
  assert.equal(s1.positions[1], 25);
});

test('Ludo: rolling 6 deploys token and grants bonus roll', () => {
  const s0 = createInitialLudoState();
  const s1 = rollLudoDice(s0, 6);
  assert.equal(s1.phase, 'move');
  const s2 = moveLudoToken(s1, 0);
  assert.equal(s2.tokens[1][0], 0);
  assert.equal(s2.turn, 1); // bonus turn
});

test('Monopoly: roll onto Mediterranean Ave and buy deducts cash', () => {
  const s0 = createInitialMonopolyState();
  const s1 = rollMonopolyDice(s0, [1, 0]);
  assert.equal(s1.players[1].position, 1);
  assert.equal(s1.phase, 'decision');
  const s2 = resolveMonopolyPurchase(s1, true);
  assert.equal(s2.owners[1], 1);
  assert.equal(s2.players[1].cash, 1140);
});

test('Clue: exact accusation solves mystery and wins', () => {
  const s0 = createInitialClueState(42);
  const s1 = makeClueSuggestion(s0, s0.envelope.suspect, s0.envelope.weapon, s0.envelope.room);
  assert.equal(s1.history[0].refutedBy, null);
  const s2 = makeClueAccusation(
    { ...s0, turn: 1 },
    s0.envelope.suspect,
    s0.envelope.weapon,
    s0.envelope.room
  );
  assert.equal(s2.winner, 1);
});

test('Backgammon: rolling dice produces legal moves and applies move cleanly', () => {
  const s0 = createInitialBackgammonState();
  const s1 = rollBackgammonDice(s0, [3, 1]);
  const moves = getBackgammonLegalMoves(s1);
  assert.ok(moves.length > 0);
  const s2 = applyBackgammonMove(s1, moves[0]);
  assert.equal(s2.remainingDice.length, 1);
});

test('Chinese Checkers: 121-hole star board supports step and multi-hop moves', () => {
  assert.equal(CC_HOLES.length, 121);
  const s0 = createInitialChineseCheckersState();
  // Find a south-front marble at r=5
  const frontMarble = Object.keys(s0.board).find(
    (k) => s0.board[k] === 1 && getChineseCheckersDestinations(s0.board, k).length > 0
  );
  assert.ok(frontMarble);
  const dests = getChineseCheckersDestinations(s0.board, frontMarble);
  const s1 = applyChineseCheckersMove(s0, frontMarble, dests[0]);
  assert.equal(s1.turn, 2);
});

test('Editable SVG Layers: parse, toggle, reorder, edit text, recolor, serialize', () => {
  const doc0 = parseLayeredSvg(STARTER_CREST_PRESETS[0].svg);
  assert.equal(doc0.layers.length, 4);
  const doc1 = toggleSvgLayerVisibility(doc0, 'layer-backdrop');
  assert.equal(doc1.layers[0].visible, false);
  const doc2 = reorderSvgLayer(doc1, 'layer-shield', 'up');
  assert.equal(doc2.layers[0].id, 'layer-shield');
  const doc3 = updateSvgLayerText(doc2, 'layer-ribbon', 'ROYAL CLUB');
  assert.equal(doc3.layers.find((l) => l.id === 'layer-ribbon')?.textContent, 'ROYAL CLUB');
  const doc4 = updateSvgLayerFill(doc3, 'layer-shield', '#224466');
  const out = serializeLayeredSvg(doc4);
  assert.ok(out.includes('ROYAL CLUB'));
  assert.ok(out.includes('#224466'));
  assert.ok(out.includes('display="none"'));
});
