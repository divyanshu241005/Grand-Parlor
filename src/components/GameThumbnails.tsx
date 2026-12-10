import type { GameId } from '../games/catalog';

export function GameThumbnail({ gameId }: { gameId: GameId }) {
  switch (gameId) {
    case 'chess':
      return (
        <svg viewBox="0 0 120 76" className="w-full h-full" aria-hidden="true">
          <rect width="120" height="76" fill="#1E2522" />
          {[0, 1, 2, 3].map((r) =>
            [0, 1, 2, 3, 4, 5].map((c) => (
              <rect
                key={`${r}-${c}`}
                x={12 + c * 16}
                y={6 + r * 16}
                width="16"
                height="16"
                fill={(r + c) % 2 === 0 ? '#E7DFCE' : '#5E422E'}
              />
            ))
          )}
          <path
            d="M52 58 H70 V53 H66 C65 44 71 35 67 26 C64 21 59 19 54 20 L51 17 L50 23 C45 26 43 31 44 35 L49 36 L47 40 C51 40 55 38 57 36 C56 43 51 48 51 53 H52 Z"
            fill="#16191D"
            stroke="#D4A359"
            strokeWidth="1.8"
          />
        </svg>
      );
    case 'sudoku':
      return (
        <svg viewBox="0 0 120 76" className="w-full h-full" aria-hidden="true">
          <rect width="120" height="76" fill="#1A2229" />
          <rect x="28" y="8" width="64" height="60" rx="4" fill="#F5F1E8" />
          {[1, 2].map((i) => (
            <g key={i}>
              <line x1={28 + i * 21.3} y1="8" x2={28 + i * 21.3} y2="68" stroke="#1A2229" strokeWidth="2" />
              <line x1="28" y1={8 + i * 20} x2="92" y2={8 + i * 20} stroke="#1A2229" strokeWidth="2" />
            </g>
          ))}
          <text x="38" y="23" fontSize="13" fontWeight="700" fill="#16191D" textAnchor="middle">5</text>
          <text x="60" y="23" fontSize="13" fontWeight="700" fill="#2E6F95" textAnchor="middle">3</text>
          <text x="81" y="43" fontSize="13" fontWeight="700" fill="#16191D" textAnchor="middle">9</text>
          <text x="38" y="62" fontSize="13" fontWeight="700" fill="#2E6F95" textAnchor="middle">8</text>
          <text x="60" y="43" fontSize="13" fontWeight="700" fill="#16191D" textAnchor="middle">7</text>
        </svg>
      );
    case 'monopoly':
      return (
        <svg viewBox="0 0 120 76" className="w-full h-full" aria-hidden="true">
          <rect width="120" height="76" fill="#143326" />
          <rect x="18" y="8" width="84" height="60" rx="4" fill="#1F4A37" stroke="#D4A359" strokeWidth="2" />
          <rect x="18" y="8" width="22" height="10" fill="#C84B31" />
          <rect x="44" y="8" width="22" height="10" fill="#D4A359" />
          <rect x="70" y="8" width="32" height="10" fill="#2E5A88" />
          <rect x="33" y="26" width="54" height="28" rx="3" fill="#122B20" stroke="#D4A359" strokeWidth="1" />
          <text x="60" y="44" fontSize="12" fontWeight="700" fill="#F5F1E8" textAnchor="middle">GO +$200</text>
        </svg>
      );
    case 'clue':
      return (
        <svg viewBox="0 0 120 76" className="w-full h-full" aria-hidden="true">
          <rect width="120" height="76" fill="#2A1B1C" />
          <rect x="16" y="10" width="88" height="56" rx="4" fill="#3B2527" stroke="#C96A5B" strokeWidth="1.5" />
          <circle cx="54" cy="36" r="15" fill="#F5F1E8" stroke="#D4A359" strokeWidth="3.5" />
          <line x1="65" y1="47" x2="80" y2="60" stroke="#D4A359" strokeWidth="5" strokeLinecap="round" />
          <text x="54" y="42" fontSize="18" fontWeight="700" fill="#6F2320" textAnchor="middle">?</text>
        </svg>
      );
    case 'ludo':
      return (
        <svg viewBox="0 0 120 76" className="w-full h-full" aria-hidden="true">
          <rect width="120" height="76" fill="#1B2127" />
          <rect x="26" y="6" width="68" height="64" rx="4" fill="#F5F1E8" />
          <rect x="28" y="8" width="24" height="24" rx="2" fill="#C84B31" />
          <rect x="68" y="8" width="24" height="24" rx="2" fill="#2E6F95" />
          <rect x="28" y="44" width="24" height="24" rx="2" fill="#3E8E68" />
          <rect x="68" y="44" width="24" height="24" rx="2" fill="#D4A359" />
          <polygon points="52,32 68,32 60,40" fill="#2E6F95" />
          <polygon points="52,44 68,44 60,36" fill="#D4A359" />
          <polygon points="52,32 52,44 60,38" fill="#C84B31" />
          <polygon points="68,32 68,44 60,38" fill="#3E8E68" />
        </svg>
      );
    case 'checkers':
      return (
        <svg viewBox="0 0 120 76" className="w-full h-full" aria-hidden="true">
          <rect width="120" height="76" fill="#231D1A" />
          {[0, 1, 2, 3].map((r) =>
            [0, 1, 2, 3, 4].map((c) => (
              <rect
                key={`${r}-${c}`}
                x={20 + c * 16}
                y={6 + r * 16}
                width="16"
                height="16"
                fill={(r + c) % 2 === 0 ? '#DFD3BE' : '#4D3324'}
              />
            ))
          )}
          <circle cx="44" cy="22" r="6" fill="#16191D" stroke="#D4A359" strokeWidth="1.5" />
          <circle cx="76" cy="22" r="6" fill="#16191D" stroke="#D4A359" strokeWidth="1.5" />
          <circle cx="60" cy="54" r="6" fill="#C84B31" stroke="#F5F1E8" strokeWidth="1.5" />
          <circle cx="92" cy="54" r="6" fill="#C84B31" stroke="#F5F1E8" strokeWidth="1.5" />
        </svg>
      );
    case 'four_in_row':
      return (
        <svg viewBox="0 0 120 76" className="w-full h-full" aria-hidden="true">
          <rect width="120" height="76" fill="#17202A" />
          <rect x="20" y="10" width="80" height="56" rx="6" fill="#24476E" stroke="#D4A359" strokeWidth="1.5" />
          {[0, 1, 2].map((r) =>
            [0, 1, 2, 3, 4].map((c) => {
              const fill =
                r === 2 && c >= 1 && c <= 4
                  ? '#D4A359'
                  : (r === 1 && (c === 1 || c === 3))
                  ? '#C84B31'
                  : '#16191D';
              return <circle key={`${r}-${c}`} cx={30 + c * 15} cy={22 + r * 16} r="5.5" fill={fill} />;
            })
          )}
        </svg>
      );
    case 'snake_and_ladder':
      return (
        <svg viewBox="0 0 120 76" className="w-full h-full" aria-hidden="true">
          <rect width="120" height="76" fill="#1A261E" />
          <rect x="20" y="8" width="80" height="60" rx="4" fill="#23372A" stroke="#537A5A" strokeWidth="1.5" />
          <line x1="36" y1="60" x2="54" y2="18" stroke="#D4A359" strokeWidth="2.5" />
          <line x1="44" y1="60" x2="62" y2="18" stroke="#D4A359" strokeWidth="2.5" />
          {[0, 1, 2, 3].map((i) => (
            <line key={i} x1={39 + i * 4} y1={52 - i * 10} x2={47 + i * 4} y2={52 - i * 10} stroke="#D4A359" strokeWidth="2" />
          ))}
          <path d="M84 18 C70 28 96 42 74 58" fill="none" stroke="#C84B31" strokeWidth="4" strokeLinecap="round" />
          <circle cx="84" cy="18" r="3.5" fill="#E07A5F" />
        </svg>
      );
    case 'dots_and_boxes':
      return (
        <svg viewBox="0 0 120 76" className="w-full h-full" aria-hidden="true">
          <rect width="120" height="76" fill="#192028" />
          <rect x="34" y="16" width="24" height="22" fill="#D4A359" fillOpacity="0.28" />
          <line x1="34" y1="16" x2="58" y2="16" stroke="#D4A359" strokeWidth="3" />
          <line x1="58" y1="16" x2="58" y2="38" stroke="#D4A359" strokeWidth="3" />
          <line x1="34" y1="38" x2="58" y2="38" stroke="#D4A359" strokeWidth="3" />
          <line x1="34" y1="16" x2="34" y2="38" stroke="#D4A359" strokeWidth="3" />
          <line x1="58" y1="38" x2="82" y2="38" stroke="#6BA3BE" strokeWidth="3" />
          <line x1="82" y1="38" x2="82" y2="60" stroke="#6BA3BE" strokeWidth="3" />
          {[16, 38, 60].map((y) =>
            [34, 58, 82].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="3.5" fill="#F5F1E8" />)
          )}
        </svg>
      );
    case 'tic_tac_toe':
      return (
        <svg viewBox="0 0 120 76" className="w-full h-full" aria-hidden="true">
          <rect width="120" height="76" fill="#1E2126" />
          <line x1="48" y1="12" x2="48" y2="64" stroke="#4B5563" strokeWidth="2.5" />
          <line x1="72" y1="12" x2="72" y2="64" stroke="#4B5563" strokeWidth="2.5" />
          <line x1="28" y1="29" x2="92" y2="29" stroke="#4B5563" strokeWidth="2.5" />
          <line x1="28" y1="47" x2="92" y2="47" stroke="#4B5563" strokeWidth="2.5" />
          <path d="M33 16 L43 25 M43 16 L33 25" stroke="#D4A359" strokeWidth="3" strokeLinecap="round" />
          <path d="M55 33 L65 43 M65 33 L55 43" stroke="#D4A359" strokeWidth="3" strokeLinecap="round" />
          <circle cx="82" cy="20" r="5" fill="none" stroke="#6BA3BE" strokeWidth="3" />
          <circle cx="38" cy="56" r="5" fill="none" stroke="#6BA3BE" strokeWidth="3" />
        </svg>
      );
    case 'backgammon':
      return (
        <svg viewBox="0 0 120 76" className="w-full h-full" aria-hidden="true">
          <rect width="120" height="76" fill="#2A1F17" />
          <rect x="14" y="8" width="92" height="60" rx="3" fill="#0F4730" stroke="#A67B4B" strokeWidth="3" />
          <line x1="60" y1="8" x2="60" y2="68" stroke="#A67B4B" strokeWidth="4" />
          {[0, 1, 2, 3].map((i) => (
            <g key={i}>
              <polygon
                points={`${18 + i * 10},10 ${28 + i * 10},10 ${23 + i * 10},34`}
                fill={i % 2 === 0 ? '#D4A359' : '#6E2E26'}
              />
              <polygon
                points={`${64 + i * 10},66 ${74 + i * 10},66 ${69 + i * 10},42`}
                fill={i % 2 === 0 ? '#6E2E26' : '#D4A359'}
              />
            </g>
          ))}
          <circle cx="23" cy="15" r="4" fill="#F5F1E8" />
          <circle cx="23" cy="23" r="4" fill="#F5F1E8" />
          <circle cx="69" cy="61" r="4" fill="#1C1917" stroke="#D4A359" strokeWidth="1" />
        </svg>
      );
    case 'chinese_checkers':
      return (
        <svg viewBox="0 0 120 76" className="w-full h-full" aria-hidden="true">
          <rect width="120" height="76" fill="#1A2322" />
          <polygon points="60,8 86,54 34,54" fill="#243835" stroke="#D4A359" strokeWidth="1.5" />
          <polygon points="60,68 86,22 34,22" fill="#243835" stroke="#D4A359" strokeWidth="1.5" />
          <circle cx="60" cy="17" r="3.2" fill="#D4A359" />
          <circle cx="56" cy="24" r="3.2" fill="#D4A359" />
          <circle cx="64" cy="24" r="3.2" fill="#D4A359" />
          <circle cx="60" cy="59" r="3.2" fill="#3E8E68" />
          <circle cx="56" cy="52" r="3.2" fill="#3E8E68" />
          <circle cx="64" cy="52" r="3.2" fill="#3E8E68" />
        </svg>
      );
    case 'reversi':
      return (
        <svg viewBox="0 0 120 76" className="w-full h-full" aria-hidden="true">
          <rect width="120" height="76" fill="#0F4730" />
          {[0, 1, 2, 3].map((i) => (
            <g key={i}>
              <line x1={28 + i * 21} y1="6" x2={28 + i * 21} y2="70" stroke="#1E6B4B" strokeWidth="1.5" />
              <line x1="28" y1={6 + i * 21} x2="91" y2={6 + i * 21} stroke="#1E6B4B" strokeWidth="1.5" />
            </g>
          ))}
          <circle cx="49" cy="27" r="7" fill="#F5F1E8" />
          <circle cx="70" cy="27" r="7" fill="#16191D" stroke="#475569" strokeWidth="1" />
          <circle cx="49" cy="48" r="7" fill="#16191D" stroke="#475569" strokeWidth="1" />
          <circle cx="70" cy="48" r="7" fill="#F5F1E8" />
        </svg>
      );
    case 'nine_mens_morris':
      return (
        <svg viewBox="0 0 120 76" className="w-full h-full" aria-hidden="true">
          <rect width="120" height="76" fill="#241E19" />
          <rect x="26" y="8" width="68" height="60" fill="none" stroke="#D4A359" strokeWidth="2" />
          <rect x="38" y="18" width="44" height="40" fill="none" stroke="#D4A359" strokeWidth="1.8" />
          <rect x="50" y="28" width="20" height="20" fill="none" stroke="#D4A359" strokeWidth="1.6" />
          <line x1="60" y1="8" x2="60" y2="28" stroke="#D4A359" strokeWidth="1.6" />
          <line x1="60" y1="48" x2="60" y2="68" stroke="#D4A359" strokeWidth="1.6" />
          <line x1="26" y1="38" x2="50" y2="38" stroke="#D4A359" strokeWidth="1.6" />
          <line x1="70" y1="38" x2="94" y2="38" stroke="#D4A359" strokeWidth="1.6" />
          <circle cx="26" cy="8" r="4" fill="#F5F1E8" />
          <circle cx="60" cy="8" r="4" fill="#F5F1E8" />
          <circle cx="94" cy="8" r="4" fill="#F5F1E8" />
          <circle cx="38" cy="58" r="4" fill="#16191D" stroke="#D4A359" strokeWidth="1.5" />
        </svg>
      );
  }
}
