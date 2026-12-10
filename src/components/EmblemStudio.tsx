import { useMemo, useState } from 'react';
import DOMPurify from 'dompurify';
import {
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  Download,
  Check,
  Layers,
  Wand2,
} from 'lucide-react';
import {
  STARTER_CREST_PRESETS,
  parseLayeredSvg,
  serializeLayeredSvg,
  toggleSvgLayerVisibility,
  reorderSvgLayer,
  updateSvgLayerText,
  updateSvgLayerFill,
  type ParsedSvgDocument,
} from '../utils/svgLayers';
import { generateLayeredSvg } from '../services/api';

interface EmblemStudioProps {
  onEquipEmblem: (svgMarkup: string) => void;
  equippedSvg: string | null;
}

const SWATCHES = ['#0F5132', '#D4A359', '#F5F1E8', '#C84B31', '#2E5A88', '#6F2320', '#172420', '#5BA4CF'];

export function EmblemStudio({ onEquipEmblem, equippedSvg }: EmblemStudioProps) {
  const [doc, setDoc] = useState<ParsedSvgDocument>(() =>
    parseLayeredSvg(equippedSvg || STARTER_CREST_PRESETS[0].svg)
  );
  const [prompt, setPrompt] = useState('');
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const [previewPng, setPreviewPng] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const rawSvg = useMemo(() => serializeLayeredSvg(doc), [doc]);
  const sanitizedSvg = useMemo(
    () => DOMPurify.sanitize(rawSvg, { USE_PROFILES: { svg: true } }),
    [rawSvg]
  );

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    if (!prompt.trim()) return;
    setGenError(null);
    setSavedNotice(null);
    setGenerating(true);
    try {
      const res = await generateLayeredSvg(prompt.trim());
      const clean = DOMPurify.sanitize(res.svg, { USE_PROFILES: { svg: true } });
      setDoc(parseLayeredSvg(clean));
      setPreviewPng(res.previewDataUrl);
      setSavedNotice('Layered SVG generated with Nano Banana 3. Toggle layers or edit text below.');
    } catch (err: unknown) {
      setGenError(err instanceof Error ? err.message : 'Unable to generate layered SVG.');
    } finally {
      setGenerating(false);
    }
  }

  function handleExportSvg() {
    const blob = new Blob([sanitizedSvg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'grand-parlor-crest.svg';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setSavedNotice('Exported editable .svg file.');
  }

  function handleEquip() {
    onEquipEmblem(sanitizedSvg);
    setSavedNotice('Equipped as your player crest.');
  }

  return (
    <section className="max-w-6xl mx-auto py-4">
      <div className="mb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#F5F1E8] tracking-tight">
            Editable Crest & Layer Studio
          </h1>
          <p className="mt-1.5 text-sm text-[#A8B0BA] max-w-2xl">
            Generate layered SVG player crests with Nano Banana 3 or customize any tabletop emblem below—toggle and reorder layers, edit titles live, restyle colors, and export crisp SVG files.
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleExportSvg}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-[#2C333D] bg-[#1D2127] text-sm font-medium text-[#F5F1E8] hover:border-[#D4A359] inline-flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Export .svg
          </button>
          <button
            type="button"
            onClick={handleEquip}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#D4A359] text-[#16191D] text-sm font-semibold hover:bg-[#E0B572] inline-flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            <Check className="w-4 h-4" />
            Equip Crest
          </button>
        </div>
      </div>

      {/* Nano Banana 3 Generation Prompt Bar */}
      <form
        onSubmit={handleGenerate}
        className="mb-6 bg-[#1D2127] border border-[#2C333D] rounded-2xl p-4 flex flex-col sm:flex-row gap-3"
      >
        <label htmlFor="nb3-prompt" className="sr-only">
          Describe an editable layered SVG emblem
        </label>
        <input
          id="nb3-prompt"
          type="text"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Describe a layered crest (e.g., Golden chess rook with emerald wreath and 'KNIGHT CLUB' banner)"
          className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-[#16191D] border border-[#2C333D] text-sm text-[#F5F1E8] placeholder:text-[#6B7480] focus:outline-none focus:border-[#D4A359]"
        />
        <button
          type="submit"
          disabled={generating || prompt.trim().length < 3}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0F5132] text-[#F5F1E8] border border-[#3E8E68]/60 text-sm font-semibold hover:bg-[#146C43] disabled:opacity-50 inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
        >
          <Wand2 className="w-4 h-4" />
          {generating ? 'Generating Layers...' : 'Generate Layered SVG'}
        </button>
      </form>

      {genError && (
        <div
          role="alert"
          className="mb-5 px-4 py-3 rounded-xl bg-[#6F2320]/40 border border-[#C84B31]/60 text-sm text-[#FADBD8]"
        >
          {genError}
        </div>
      )}

      {savedNotice && (
        <div
          role="status"
          className="mb-5 px-4 py-3 rounded-xl bg-[#0F5132]/30 border border-[#3E8E68]/50 text-sm text-[#D8F3DC]"
        >
          {savedNotice}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Live SVG Stage */}
        <div className="lg:col-span-5 bg-[#1D2127] border border-[#2C333D] rounded-2xl p-6 flex flex-col items-center">
          <div
            data-testid="editable-svg-canvas"
            className="w-full max-w-[320px] aspect-square rounded-2xl bg-[#13161A] border border-[#2C333D] p-4 flex items-center justify-center overflow-hidden [&>svg]:w-full [&>svg]:h-full"
            dangerouslySetInnerHTML={{ __html: sanitizedSvg }}
          />

          {previewPng && (
            <div className="mt-4 w-full flex items-center gap-3 pt-4 border-t border-[#2C333D]">
              <img
                src={previewPng}
                alt="Nano Banana 3 raster preview"
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-lg object-cover border border-[#2C333D]"
              />
              <p className="text-xs text-[#A8B0BA]">
                Reference render returned alongside editable vector layers.
              </p>
            </div>
          )}

          <div className="mt-6 w-full pt-4 border-t border-[#2C333D]">
            <p className="text-xs font-medium text-[#A8B0BA] mb-2.5">Starter Layered Templates</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-2">
              {STARTER_CREST_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setDoc(parseLayeredSvg(preset.svg));
                    setPreviewPng(null);
                    setGenError(null);
                    setSavedNotice(`Loaded ${preset.name}.`);
                  }}
                  className="min-h-[44px] px-3.5 py-2 text-left rounded-xl bg-[#16191D] border border-[#2C333D] hover:border-[#D4A359] text-xs font-medium text-[#E5E0D5] transition-colors"
                >
                  {preset.name}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Interactive Layer Inspector */}
        <div className="lg:col-span-7 bg-[#1D2127] border border-[#2C333D] rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#D4A359]" />
              <h2 className="font-display text-lg font-semibold text-[#F5F1E8]">
                SVG Layers ({doc.layers.length})
              </h2>
            </div>
            <span className="text-xs text-[#8D96A3]">Top to bottom render order</span>
          </div>

          {doc.layers.length === 0 ? (
            <p className="text-sm text-[#A8B0BA] py-6">
              No grouped layers found in this SVG. Select a starter template or generate a new layered emblem.
            </p>
          ) : (
            <div className="space-y-3">
              {doc.layers.map((layer, index) => (
                <div
                  key={layer.id}
                  className="p-4 rounded-xl bg-[#16191D] border border-[#2C333D] space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#F5F1E8] truncate">
                        {index + 1}. {layer.label}
                      </p>
                      <p className="text-xs font-mono text-[#8D96A3] truncate">
                        &lt;g id=&quot;{layer.id}&quot;&gt; · {layer.visible ? 'Visible' : 'Hidden'}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        aria-label={`Move ${layer.label} up`}
                        disabled={index === 0}
                        onClick={() => setDoc((d) => reorderSvgLayer(d, layer.id, 'up'))}
                        className="min-w-[40px] min-h-[40px] rounded-lg border border-[#2C333D] bg-[#1D2127] text-[#E5E0D5] hover:border-[#D4A359] disabled:opacity-35 flex items-center justify-center"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Move ${layer.label} down`}
                        disabled={index === doc.layers.length - 1}
                        onClick={() => setDoc((d) => reorderSvgLayer(d, layer.id, 'down'))}
                        className="min-w-[40px] min-h-[40px] rounded-lg border border-[#2C333D] bg-[#1D2127] text-[#E5E0D5] hover:border-[#D4A359] disabled:opacity-35 flex items-center justify-center"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={`${layer.visible ? 'Hide' : 'Show'} ${layer.label}`}
                        onClick={() => setDoc((d) => toggleSvgLayerVisibility(d, layer.id))}
                        className={`min-w-[40px] min-h-[40px] rounded-lg border flex items-center justify-center transition-colors ${
                          layer.visible
                            ? 'border-[#3E8E68]/60 bg-[#0F5132]/30 text-[#D8F3DC]'
                            : 'border-[#2C333D] bg-[#1D2127] text-[#8D96A3]'
                        }`}
                      >
                        {layer.visible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Color Restyling */}
                  <div className="flex flex-wrap items-center gap-2">
                    <label
                      htmlFor={`color-${layer.id}`}
                      className="text-xs text-[#A8B0BA] mr-1"
                    >
                      Fill Color:
                    </label>
                    <input
                      id={`color-${layer.id}`}
                      type="color"
                      value={/^#[0-9a-fA-F]{6}$/.test(layer.fill) ? layer.fill : '#D4A359'}
                      onChange={(e) => setDoc((d) => updateSvgLayerFill(d, layer.id, e.target.value))}
                      className="w-8 h-8 rounded cursor-pointer bg-transparent border border-[#2C333D]"
                    />
                    {SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        aria-label={`Set ${layer.label} color to ${hex}`}
                        onClick={() => setDoc((d) => updateSvgLayerFill(d, layer.id, hex))}
                        className="w-6 h-6 rounded-md border border-white/20 transition-transform hover:scale-110"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>

                  {/* Live Text Copy Editing */}
                  {layer.textContent !== null && (
                    <div>
                      <label
                        htmlFor={`text-${layer.id}`}
                        className="block text-xs text-[#A8B0BA] mb-1"
                      >
                        Layer Text Copy
                      </label>
                      <input
                        id={`text-${layer.id}`}
                        type="text"
                        maxLength={40}
                        value={layer.textContent}
                        onChange={(e) => setDoc((d) => updateSvgLayerText(d, layer.id, e.target.value))}
                        className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[#1D2127] border border-[#2C333D] text-sm text-[#F5F1E8] focus:outline-none focus:border-[#D4A359]"
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
