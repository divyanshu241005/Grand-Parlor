export interface SvgLayerInfo {
  id: string;
  label: string;
  visible: boolean;
  fill: string;
  textContent: string | null;
}

export interface SvgPreset {
  id: string;
  name: string;
  promptHint: string;
  svg: string;
}

export const STARTER_CREST_PRESETS: SvgPreset[] = [
  {
    id: 'royal-knight',
    name: 'Grandmaster Knight Crest',
    promptHint: 'Royal chess knight emblem with gold laurel wreath and dark emerald shield',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320" width="320" height="320">
  <g id="layer-backdrop" data-layer-name="Velvet Backdrop">
    <rect x="12" y="12" width="296" height="296" rx="44" fill="#172420" stroke="#D4A359" stroke-width="3"/>
    <circle cx="160" cy="148" r="98" fill="#1F362E"/>
  </g>
  <g id="layer-shield" data-layer-name="Heraldic Shield">
    <path d="M160 44 L236 74 V152 C236 202 200 238 160 256 C120 238 84 202 84 152 V74 Z" fill="#0F5132" stroke="#D4A359" stroke-width="5"/>
  </g>
  <g id="layer-piece" data-layer-name="Knight Silhouette">
    <path d="M132 198 H192 V182 H182 C180 156 196 132 186 106 C178 90 162 84 148 86 L138 76 L136 94 C122 104 116 118 118 130 L132 132 L126 144 C138 144 148 140 154 134 C150 154 136 168 136 182 H132 Z" fill="#F5F1E8"/>
  </g>
  <g id="layer-ribbon" data-layer-name="Banner Ribbon">
    <rect x="64" y="232" width="192" height="40" rx="8" fill="#D4A359"/>
    <text x="160" y="258" text-anchor="middle" font-family="Georgia, serif" font-size="18" font-weight="700" fill="#16191D">GRAND PARLOR</text>
  </g>
</svg>`,
  },
  {
    id: 'parlor-dice',
    name: 'Emerald Dice Guild',
    promptHint: 'Vintage ivory tabletop dice badge with brass geometric border',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320" width="320" height="320">
  <g id="layer-ring" data-layer-name="Outer Brass Ring">
    <circle cx="160" cy="160" r="144" fill="#1D2127" stroke="#D4A359" stroke-width="6"/>
    <circle cx="160" cy="160" r="126" fill="none" stroke="#33413B" stroke-width="2"/>
  </g>
  <g id="layer-die-back" data-layer-name="Accent Diamond">
    <polygon points="160,42 262,160 160,278 58,160" fill="#0F5132" stroke="#D4A359" stroke-width="3"/>
  </g>
  <g id="layer-die-face" data-layer-name="Ivory Die">
    <rect x="112" y="96" width="96" height="96" rx="18" fill="#F5F1E8" stroke="#16191D" stroke-width="4"/>
    <circle cx="136" cy="120" r="7" fill="#16191D"/>
    <circle cx="184" cy="120" r="7" fill="#16191D"/>
    <circle cx="160" cy="144" r="7" fill="#C84B31"/>
    <circle cx="136" cy="168" r="7" fill="#16191D"/>
    <circle cx="184" cy="168" r="7" fill="#16191D"/>
  </g>
  <g id="layer-title" data-layer-name="Club Title">
    <text x="160" y="236" text-anchor="middle" font-family="Georgia, serif" font-size="20" font-weight="700" fill="#F5F1E8">HIGH ROLLER</text>
  </g>
</svg>`,
  },
  {
    id: 'detective-lens',
    name: 'Mansion Detective Seal',
    promptHint: 'Classic mystery magnifier seal with crimson wax stamp and gold stars',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320" width="320" height="320">
  <g id="layer-wax" data-layer-name="Crimson Wax Base">
    <circle cx="160" cy="160" r="138" fill="#6F2320" stroke="#D4A359" stroke-width="5"/>
    <circle cx="160" cy="160" r="118" fill="#8C2F2B"/>
  </g>
  <g id="layer-glass" data-layer-name="Magnifying Glass">
    <circle cx="148" cy="136" r="46" fill="#F5F1E8" stroke="#D4A359" stroke-width="8"/>
    <line x1="182" y1="170" x2="222" y2="210" stroke="#D4A359" stroke-width="14" stroke-linecap="round"/>
  </g>
  <g id="layer-clue-mark" data-layer-name="Mystery Emblem">
    <text x="148" y="152" text-anchor="middle" font-family="Georgia, serif" font-size="48" font-weight="700" fill="#6F2320">?</text>
  </g>
  <g id="layer-banner" data-layer-name="Detective Caption">
    <text x="160" y="254" text-anchor="middle" font-family="Georgia, serif" font-size="18" font-weight="700" fill="#F5F1E8">CLUE MASTER</text>
  </g>
</svg>`,
  },
];

// Pure string-safe helpers for inspecting & editing top-level <g> layers cleanly in both Node tests & browser DOM!
export interface ParsedSvgDocument {
  openTag: string;
  defsAndPrefix: string;
  layers: {
    id: string;
    label: string;
    visible: boolean;
    fill: string;
    textContent: string | null;
    raw: string;
  }[];
  suffix: string;
}

function extractTopLevelGroups(inner: string): { prefix: string; groups: string[]; suffix: string } {
  const groups: string[] = [];
  let idx = 0;
  let prefix = '';
  let lastEnd = 0;

  while (idx < inner.length) {
    const start = inner.indexOf('<g', idx);
    if (start === -1) break;
    const nextChar = inner[start + 2];
    if (nextChar !== ' ' && nextChar !== '>' && nextChar !== '\n' && nextChar !== '\t') {
      idx = start + 2;
      continue;
    }
    if (groups.length === 0) {
      prefix = inner.slice(0, start);
    }
    // Walk matching nested <g>...</g>
    let depth = 0;
    let pos = start;
    while (pos < inner.length) {
      const nextOpen = inner.indexOf('<g', pos);
      const nextClose = inner.indexOf('</g>', pos);
      if (nextClose === -1) break;
      if (
        nextOpen !== -1 &&
        nextOpen < nextClose &&
        [' ', '>', '\n', '\t'].includes(inner[nextOpen + 2] ?? '')
      ) {
        depth++;
        pos = nextOpen + 2;
      } else {
        depth--;
        pos = nextClose + 4;
        if (depth === 0) {
          groups.push(inner.slice(start, pos));
          lastEnd = pos;
          idx = pos;
          break;
        }
      }
    }
    if (depth !== 0) break;
  }

  const suffix = groups.length > 0 ? inner.slice(lastEnd) : inner;
  return { prefix, groups, suffix };
}

export function parseLayeredSvg(svgMarkup: string): ParsedSvgDocument {
  const trimmed = svgMarkup.trim();
  const openMatch = trimmed.match(/<svg\b[^>]*>/i);
  const closeIdx = trimmed.lastIndexOf('</svg>');
  if (!openMatch || closeIdx === -1) {
    return {
      openTag: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320">',
      defsAndPrefix: '',
      layers: [],
      suffix: trimmed,
    };
  }
  const openTag = openMatch[0];
  const inner = trimmed.slice(openMatch.index! + openTag.length, closeIdx);
  const { prefix, groups, suffix } = extractTopLevelGroups(inner);

  const layers = groups.map((raw, i) => {
    const idMatch = raw.match(/\bid="([^"]+)"/i);
    const nameMatch = raw.match(/\bdata-layer-name="([^"]+)"/i);
    const hidden = /\bdisplay\s*=\s*"none"/i.test(raw) || /display:\s*none/i.test(raw);
    const fillMatch = raw.match(/\bfill="(#[0-9a-fA-F]{3,8})"/);
    const textMatch = raw.match(/<text\b[^>]*>([\s\S]*?)<\/text>/i);
    const id = idMatch?.[1] || `layer-${i + 1}`;
    const label =
      nameMatch?.[1] ||
      id
        .replace(/^layer[-_]?/i, '')
        .replace(/[-_]+/g, ' ')
        .replace(/\b\w/g, (ch) => ch.toUpperCase()) ||
      `Layer ${i + 1}`;
    return {
      id,
      label,
      visible: !hidden,
      fill: fillMatch?.[1] ?? '#D4A359',
      textContent: textMatch ? textMatch[1].trim() : null,
      raw,
    };
  });

  return { openTag, defsAndPrefix: prefix, layers, suffix };
}

export function serializeLayeredSvg(doc: ParsedSvgDocument): string {
  const body = doc.layers
    .map((layer) => {
      let g = layer.raw;
      // Apply visibility
      g = g.replace(/\sdisplay="none"/gi, '');
      if (!layer.visible) {
        g = g.replace(/^<g\b/i, '<g display="none"');
      }
      return g;
    })
    .join('\n  ');
  return `${doc.openTag}\n${doc.defsAndPrefix}\n  ${body}\n${doc.suffix}\n</svg>`;
}

export function toggleSvgLayerVisibility(doc: ParsedSvgDocument, layerId: string): ParsedSvgDocument {
  return {
    ...doc,
    layers: doc.layers.map((l) => (l.id === layerId ? { ...l, visible: !l.visible } : l)),
  };
}

export function reorderSvgLayer(
  doc: ParsedSvgDocument,
  layerId: string,
  direction: 'up' | 'down'
): ParsedSvgDocument {
  const idx = doc.layers.findIndex((l) => l.id === layerId);
  if (idx === -1) return doc;
  const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
  if (swapIdx < 0 || swapIdx >= doc.layers.length) return doc;
  const next = [...doc.layers];
  [next[idx], next[swapIdx]] = [next[swapIdx], next[idx]];
  return { ...doc, layers: next };
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function updateSvgLayerText(
  doc: ParsedSvgDocument,
  layerId: string,
  newText: string
): ParsedSvgDocument {
  const safe = escapeXml(newText.slice(0, 40));
  return {
    ...doc,
    layers: doc.layers.map((l) => {
      if (l.id !== layerId || l.textContent === null) return l;
      const updatedRaw = l.raw.replace(
        /(<text\b[^>]*>)([\s\S]*?)(<\/text>)/i,
        `$1${safe}$3`
      );
      return { ...l, textContent: newText.slice(0, 40), raw: updatedRaw };
    }),
  };
}

export function updateSvgLayerFill(
  doc: ParsedSvgDocument,
  layerId: string,
  hexColor: string
): ParsedSvgDocument {
  if (!/^#[0-9a-fA-F]{6}$/.test(hexColor)) return doc;
  return {
    ...doc,
    layers: doc.layers.map((l) => {
      if (l.id !== layerId) return l;
      const updatedRaw = l.raw.replace(/\bfill="(#[0-9a-fA-F]{3,8})"/, `fill="${hexColor}"`);
      return { ...l, fill: hexColor, raw: updatedRaw };
    }),
  };
}
