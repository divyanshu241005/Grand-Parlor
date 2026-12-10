export type GameId =
  | 'chess'
  | 'sudoku'
  | 'monopoly'
  | 'clue'
  | 'ludo'
  | 'checkers'
  | 'four_in_row'
  | 'snake_and_ladder'
  | 'dots_and_boxes'
  | 'tic_tac_toe'
  | 'backgammon'
  | 'chinese_checkers'
  | 'reversi'
  | 'nine_mens_morris';

export type GameCategory = 'all' | 'strategy' | 'board' | 'dice' | 'puzzle';

export interface GameMeta {
  id: GameId;
  name: string;
  subtitle: string;
  category: Exclude<GameCategory, 'all'>;
  players: string;
  duration: string;
  difficulty: 'Classic' | 'Tactical' | 'Family' | 'Logic';
  accent: string;
  rulesSummary: string;
  onlineLabel: string;
}

export const GAME_CATALOG: GameMeta[] = [
  {
    id: 'chess',
    name: 'Chess',
    subtitle: 'Full 8×8 rules, castling, promotion & tactical AI',
    category: 'strategy',
    players: '2 Players',
    duration: '10–25 min',
    difficulty: 'Tactical',
    accent: '#D4A359',
    rulesSummary: 'Checkmate the opposing king using legal piece movements, castling, en passant, and pawn promotion.',
    onlineLabel: '1v1 Rated Board',
  },
  {
    id: 'sudoku',
    name: 'Sudoku',
    subtitle: '9×9 logic grids with pencil notes, hints & online race',
    category: 'puzzle',
    players: 'Solo / Race',
    duration: '6–15 min',
    difficulty: 'Logic',
    accent: '#6BA3BE',
    rulesSummary: 'Fill every row, column, and 3×3 box with digits 1–9 without repeats. Race online or solve offline.',
    onlineLabel: 'Live Solve Race',
  },
  {
    id: 'monopoly',
    name: 'Monopoly',
    subtitle: 'Property trading, rent, houses & Chance cards',
    category: 'board',
    players: '2 Players',
    duration: '12–25 min',
    difficulty: 'Family',
    accent: '#4F9D69',
    rulesSummary: 'Roll dice, buy avenues and railroads, collect rent, develop color sets, and bankrupt your rival.',
    onlineLabel: '1v1 Tycoon Table',
  },
  {
    id: 'clue',
    name: 'Clue (Cluedo)',
    subtitle: 'Mansion deduction, refutations & detective notebook',
    category: 'board',
    players: '2 Players',
    duration: '8–18 min',
    difficulty: 'Logic',
    accent: '#C96A5B',
    rulesSummary: 'Enter mansion rooms, test suspect-weapon theories against opponent cards, and solve the hidden envelope.',
    onlineLabel: '1v1 Mystery Table',
  },
  {
    id: 'ludo',
    name: 'Ludo',
    subtitle: 'Cross-track race, safe stars & token captures',
    category: 'dice',
    players: '2 Players',
    duration: '8–15 min',
    difficulty: 'Family',
    accent: '#E07A5F',
    rulesSummary: 'Roll a 6 to launch tokens from yard, capture rival pawns on open squares, and race all four home.',
    onlineLabel: '1v1 Parlor Race',
  },
  {
    id: 'checkers',
    name: 'Checkers',
    subtitle: 'Forced jumps, multi-capture chains & king crowns',
    category: 'strategy',
    players: '2 Players',
    duration: '6–12 min',
    difficulty: 'Classic',
    accent: '#C47D4E',
    rulesSummary: 'Advance diagonally across dark squares, chain mandatory jumps, crown kings, and clear all enemy pieces.',
    onlineLabel: '1v1 Draughts',
  },
  {
    id: 'four_in_row',
    name: 'Four in a Row',
    subtitle: '7×6 vertical gravity connect with smart minimax AI',
    category: 'strategy',
    players: '2 Players',
    duration: '3–6 min',
    difficulty: 'Classic',
    accent: '#D96B52',
    rulesSummary: 'Drop discs into seven columns to connect four horizontally, vertically, or diagonally before your rival.',
    onlineLabel: '1v1 Quick Drop',
  },
  {
    id: 'snake_and_ladder',
    name: 'Snake & Ladder',
    subtitle: '100-square climb with serpents, ladders & exact finish',
    category: 'dice',
    players: '2 Players',
    duration: '4–8 min',
    difficulty: 'Family',
    accent: '#68A36D',
    rulesSummary: 'Roll the die from square 1 to 100. Climb ladders for leaps ahead and avoid slipping down snakes.',
    onlineLabel: '1v1 Climb Duel',
  },
  {
    id: 'dots_and_boxes',
    name: 'Dots & Boxes',
    subtitle: 'Chain territory captures & bonus-turn traps',
    category: 'puzzle',
    players: '2 Players',
    duration: '4–8 min',
    difficulty: 'Classic',
    accent: '#7A9EC2',
    rulesSummary: 'Claim edges between dots. Completing the fourth side of a square scores a point and grants another turn.',
    onlineLabel: '1v1 Territory',
  },
  {
    id: 'tic_tac_toe',
    name: 'Tic Tac Toe',
    subtitle: '3×3 & 4×4 grids with unbeatable minimax computer',
    category: 'puzzle',
    players: '2 Players',
    duration: '1–3 min',
    difficulty: 'Classic',
    accent: '#D4A359',
    rulesSummary: 'Align three marks in a row on the 3×3 grid (or four on the 4×4 grid) before your opponent does.',
    onlineLabel: '1v1 Blitz',
  },
  {
    id: 'backgammon',
    name: 'Backgammon',
    subtitle: '24-point race, blots, bar re-entry & bearing off',
    category: 'dice',
    players: '2 Players',
    duration: '10–20 min',
    difficulty: 'Tactical',
    accent: '#C9985A',
    rulesSummary: 'Race 15 checkers around the 24 points using two dice, hit exposed blots, and bear off first.',
    onlineLabel: '1v1 Backgammon',
  },
  {
    id: 'chinese_checkers',
    name: 'Chinese Checkers',
    subtitle: '121-hole hexagonal star with multi-hop chain jumps',
    category: 'board',
    players: '2 Players',
    duration: '10–18 min',
    difficulty: 'Tactical',
    accent: '#59A68B',
    rulesSummary: 'Move or leap across consecutive marbles across the star board to fill your opposing home triangle.',
    onlineLabel: '1v1 Star Hop',
  },
  {
    id: 'reversi',
    name: 'Reversi',
    subtitle: '8×8 flanking disc flips & corner control AI',
    category: 'strategy',
    players: '2 Players',
    duration: '6–12 min',
    difficulty: 'Tactical',
    accent: '#3E8E68',
    rulesSummary: 'Outflank opponent discs in any of eight directions to flip them to your color. Highest count wins.',
    onlineLabel: '1v1 Reversi',
  },
  {
    id: 'nine_mens_morris',
    name: "Nine Men's Morris",
    subtitle: 'Place, slide, fly & form mills to remove enemy stones',
    category: 'strategy',
    players: '2 Players',
    duration: '7–14 min',
    difficulty: 'Tactical',
    accent: '#B98C5E',
    rulesSummary: 'Align three stones in a mill to capture an opponent piece across placement, sliding, and flying phases.',
    onlineLabel: '1v1 Mill Duel',
  },
];

export const GAME_BY_ID: Record<GameId, GameMeta> = GAME_CATALOG.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<GameId, GameMeta>
);

export const CATEGORY_LABELS: Record<GameCategory, string> = {
  all: 'All 14 Games',
  strategy: 'Strategy',
  board: 'Classic Boards',
  dice: 'Dice & Race',
  puzzle: 'Logic & Grid',
};
