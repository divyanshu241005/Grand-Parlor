export type SudokuDifficulty = 'easy' | 'medium' | 'hard';

export interface SudokuState {
  difficulty: SudokuDifficulty;
  puzzle: number[];   // 81 cells, 0 = empty, >0 = fixed clue
  solution: number[]; // 81 solved digits
  values: number[];   // current player values
  notes: number[][];  // pencil notes per cell
  mistakes: number;
  hintsUsed: number;
  solved: boolean;
  progressPct: number;
}

const PRESETS: Record<SudokuDifficulty, { puzzle: string; solution: string }[]> = {
  easy: [
    {
      puzzle:
        '530070000600195000098000060800060003400803001700020006060000280000419005000080079',
      solution:
        '534678912672195348198342567859761423426853791713924856961537284287419635345286179',
    },
    {
      puzzle:
        '004050000900734600003021049035090480090000030076010920310970200009182003000060100',
      solution:
        '284659317951734682673821549135297486892465731476318925318976254569182743724563198',
    },
  ],
  medium: [
    {
      puzzle:
        '000260701680070090190004500820100040004602900050003028009300074040050036703018000',
      solution:
        '435269781682571493197834562826195347374682915951743628519326874248957136763418259',
    },
  ],
  hard: [
    {
      puzzle:
        '020608000580009700000040000370000500600000004008000013000020000009800036000306090',
      solution:
        '123678945584239761967145328372461589691583274458792613836924157219857436745316892',
    },
  ],
};

function computeProgress(values: number[], solution: number[]): number {
  let correct = 0;
  for (let i = 0; i < 81; i++) {
    if (values[i] === solution[i]) correct++;
  }
  return Math.round((correct / 81) * 100);
}

export function createSudokuState(difficulty: SudokuDifficulty = 'easy', variantIdx = 0): SudokuState {
  const list = PRESETS[difficulty];
  const preset = list[variantIdx % list.length];
  const puzzle = preset.puzzle.split('').map(Number);
  const solution = preset.solution.split('').map(Number);
  return {
    difficulty,
    puzzle,
    solution,
    values: [...puzzle],
    notes: Array.from({ length: 81 }, () => []),
    mistakes: 0,
    hintsUsed: 0,
    solved: false,
    progressPct: computeProgress(puzzle, solution),
  };
}

export function getSudokuConflicts(values: number[]): Set<number> {
  const bad = new Set<number>();
  for (let i = 0; i < 81; i++) {
    const val = values[i];
    if (val === 0) continue;
    const r = Math.floor(i / 9);
    const c = i % 9;
    const br = Math.floor(r / 3) * 3;
    const bc = Math.floor(c / 3) * 3;
    for (let j = 0; j < 81; j++) {
      if (i === j || values[j] !== val) continue;
      const jr = Math.floor(j / 9);
      const jc = j % 9;
      if (jr === r || jc === c || (jr >= br && jr < br + 3 && jc >= bc && jc < bc + 3)) {
        bad.add(i);
        bad.add(j);
      }
    }
  }
  return bad;
}

export function setSudokuCell(state: SudokuState, idx: number, digit: number, noteMode = false): SudokuState {
  if (state.solved || state.puzzle[idx] !== 0) return state;

  if (noteMode && digit > 0) {
    const notes = state.notes.map((arr, i) => {
      if (i !== idx) return arr;
      return arr.includes(digit) ? arr.filter((n) => n !== digit) : [...arr, digit].sort();
    });
    return { ...state, notes };
  }

  const values = [...state.values];
  values[idx] = digit;
  const notes = state.notes.map((arr, i) => (i === idx ? [] : arr));
  const mistakeInc = digit !== 0 && digit !== state.solution[idx] ? 1 : 0;
  const solved = values.every((v, i) => v === state.solution[i]);

  return {
    ...state,
    values,
    notes,
    mistakes: state.mistakes + mistakeInc,
    solved,
    progressPct: computeProgress(values, state.solution),
  };
}

export function applySudokuHint(state: SudokuState, preferredIdx?: number | null): SudokuState {
  if (state.solved) return state;
  let target =
    preferredIdx != null && state.values[preferredIdx] !== state.solution[preferredIdx]
      ? preferredIdx
      : state.values.findIndex((v, i) => v !== state.solution[i]);
  if (target === -1) return state;

  const values = [...state.values];
  values[target] = state.solution[target];
  const solved = values.every((v, i) => v === state.solution[i]);
  return {
    ...state,
    values,
    hintsUsed: state.hintsUsed + 1,
    solved,
    progressPct: computeProgress(values, state.solution),
  };
}
